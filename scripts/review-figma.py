"""Local visual review of the Virena web registry. Requires Python 3, CHN Sync Bridge
and ImageMagick. See --help. The bridge command only reads the named document.
"""
import argparse
import base64
import hashlib
import html
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import quote

REPO = Path(__file__).resolve().parents[1]
FILE_NAME = 'Virena · Web Design System'
CAPTURE = """
if (figma.root.name !== 'Virena · Web Design System') throw Error('Wrong document');
const result = [];
for (const id of IDS) {
  const node = await figma.getNodeByIdAsync(id);
  if (!node || node.width !== 1440) throw Error('Missing desktop frame ' + id);
  const jpg = await node.exportAsync({format: 'JPG', constraint: {type: 'WIDTH', value: 360}});
  result.push([id, figma.base64Encode(jpg)]);
}
return result;
"""


def read(path):
    return json.loads(path.read_text())


def atomic(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(data)
    os.replace(temp.name, path)


def registry():
    screens = read(REPO / 'design-system-screens.json')
    scenarios = read(REPO / 'design-system-scenarios.json')
    rows = screens['screens'] + scenarios['cabinet']['states'] + scenarios['marketplace']['states']
    ids = {row['nodeId'] for row in rows}
    if len(ids) != len(rows) or screens['fileKey'] != scenarios['fileKey']:
        raise ValueError('Screen registry contains duplicate ids or different file keys')
    return screens['fileKey'], rows


def run_bridge(bridge, code):
    with tempfile.NamedTemporaryFile(suffix='.js', mode='w') as script:
        script.write(code)
        script.flush()
        result = subprocess.run([sys.executable, bridge, script.name, '--file', FILE_NAME],
                                capture_output=True)
    if result.returncode:
        detail = (result.stderr or result.stdout).decode(errors='replace').strip()
        raise RuntimeError(f'Figma bridge: {detail[-800:]}')
    return json.loads(result.stdout)


def audit_links(bridge, ids, out):
    code = (REPO / 'scripts/audit-figma-links.js').read_text()
    checkpoint = out / 'links.partial.json'
    checked = read(checkpoint) if checkpoint.exists() else {}
    pending = set(ids) | {row[5] for layers in checked.values() for row in layers if row[5]}
    pending.difference_update(checked)
    while pending:
        batch = sorted(pending)[:12]
        data = run_bridge(bridge, 'if(figma.root.name !== ' + json.dumps(FILE_NAME) +
                          ') throw Error("Wrong file"); const IDS=' + json.dumps(batch) + ';\n' + code)
        if data['source'] != batch or data['missing']:
            raise ValueError(f'Missing component roots in {batch}')
        checked.update({node: [] for node in batch})
        for row in data['rows']:
            checked[row[0]].append(row)
            if row[5] and row[5] not in checked:
                pending.add(row[5])
        pending.difference_update(batch)
        atomic(checkpoint, json.dumps(checked, ensure_ascii=False).encode())
    checkpoint.replace(out / 'links.json')


def affected_screens(layers, inventory, screen_ids):
    parents = {}
    for root, records in inventory.items():
        for _, layer, _, _, _, master in records:
            parents.setdefault(layer, set()).add(root)
            if master:
                parents.setdefault(master, set()).add(root)
    unknown = set(layers) - set(parents) - set(inventory)
    if unknown:
        raise ValueError(f'Unknown layer or master in saved inventory: {sorted(unknown)}')
    visited = set()
    pending = set(layers)
    while pending:
        node = pending.pop()
        visited.add(node)
        pending.update(parents.get(node, set()) - visited)
    return [root for root in screen_ids if root in visited]


def capture(bridge, ids, target):
    entries = run_bridge(bridge, CAPTURE.replace('IDS', json.dumps(ids)))
    if not isinstance(entries, list) or [item[0] for item in entries] != ids:
        raise ValueError(f'Unexpected bridge response for {ids}')
    for node, encoded in entries:
        image = base64.b64decode(encoded, validate=True)
        if not image.startswith(b'\xff\xd8') or not image.endswith(b'\xff\xd9'):
            raise ValueError(f'Invalid image for {node}')
        atomic(target / (node.replace(':', '-') + '.jpg'), image)


def pixel_difference(a, b):
    # Use a common scale; keep the aspect ratio and top alignment to expose missing content.
    def sample(path):
        return subprocess.check_output(['magick', str(path), '-colorspace', 'sRGB', '-background',
                                        'white', '-alpha', 'remove', '-resize', '90x300',
                                        '-gravity', 'NorthWest', '-extent', '90x300',
                                        '-depth', '8', 'rgb:-'])
    left, right = sample(a), sample(b)
    if len(left) != 90 * 300 * 3 or len(left) != len(right):
        raise ValueError('Invalid image sample')
    return round(100 * sum(abs(x - y) for x, y in zip(left, right)) / (len(left) * 255), 3)


def report(out, file_key, rows):
    previous_path = out / 'review.json'
    previous = {r['nodeId']: r for r in read(previous_path)['screens']} if previous_path.exists() else {}
    results = []
    for row in rows:
        node = row['nodeId']
        filename = node.replace(':', '-') + '.jpg'
        figma, web = out / 'figma' / filename, out / 'web' / filename
        old = previous.get(node, {})
        entry = dict(nodeId=node, name=row['name'], route=row['route'])
        for label, path in [('figma', figma), ('web', web)]:
            entry[label] = hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None
        entry['changed'] = bool(old) and any(entry[k] != old.get(k) for k in ('figma', 'web'))
        entry['difference'] = None
        if entry['figma'] and entry['web']:
            if old.get('difference') is not None and not entry['changed']:
                entry['difference'] = old['difference']
            else:
                entry['difference'] = pixel_difference(figma, web)
        results.append(entry)
    ranked = sorted(results, key=lambda r: (r['difference'] is None, r['difference'] or 0), reverse=True)
    links = out / 'links.json'
    checked = read(links) if links.exists() else {}
    cards = []
    for r in ranked:
        nid = r['nodeId'].replace(':', '-')
        images = ''.join(f'<figure><figcaption>{key}</figcaption><img loading="lazy" src="{key}/{quote(nid)}.jpg"></figure>'
                         if r[key] else f'<p>Нет изображения {key}</p>' for key in ('figma', 'web'))
        score = 'Нет пары' if r['difference'] is None else f"Разница {r['difference']}%"
        rows_here = checked.get(r['nodeId'], [])
        layers = []
        labels = {'linked': 'Экземпляр', 'wrapped': 'Фрейм с экземпляром', 'candidate': 'Проверить'}
        for _, node, name, status, reason, _ in rows_here:
            status = 'wrapped' if reason == 'instance inside host' else status
            if status in labels:
                layer_id = quote(node.replace(':', '-'))
                layers.append(f'<li>{labels[status]} · <a href="https://www.figma.com/design/{file_key}?node-id={layer_id}">{html.escape(name)}</a></li>')
        details = ('<details><summary>Слои этого экрана</summary><ul>' + ''.join(layers) + '</ul></details>') if layers else ''
        cards.append(f'<article data-changed="{int(r["changed"])}"><h2><a href="https://www.figma.com/design/{file_key}?node-id={quote(nid)}">'
                     f'{html.escape(r["name"])}</a></h2><p>{score}</p>{details}<section>{images}</section></article>')
    page = '''<!doctype html><html lang="ru"><meta charset="utf-8"><title>Сверка экранов Virena</title>
<style>body{font:16px system-ui;margin:24px;background:#f2f3f5}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,630px),1fr));gap:20px}article{background:white;padding:16px;border-radius:16px}h2{font-size:16px}section{display:flex;align-items:flex-start;gap:8px}figure{margin:0;width:50%}img{width:100%;height:auto}label{display:block;margin:16px 0}body:has(input:checked) [data-changed="0"]{display:none}</style>
<h1>Сверка экранов Virena</h1><p>Сначала кадры без пары, далее по убыванию разницы изображений. Процент служит для очередности просмотра.</p>
<label><input type="checkbox"> Только изменившиеся с предыдущего отчёта</label><main>''' + ''.join(cards) + '</main></html>'
    if checked:
        groups = {}
        direct = wrapped = 0
        for layers in checked.values():
            for root, node, name, status, reason, _ in layers:
                if reason == 'instance inside host':
                    wrapped += 1
                    groups.setdefault((name, 'экземпляр внутри обычного фрейма'), []).append((root, node))
                elif status == 'linked':
                    direct += 1
                elif status == 'candidate':
                    groups.setdefault((name, reason), []).append((root, node))
        items = []
        for (name, reason), nodes in sorted(groups.items(), key=lambda kv: -len(kv[1])):
            layer_links = ' · '.join(
                f'<a href="https://www.figma.com/design/{file_key}?node-id={quote(node.replace(":", "-"))}">{html.escape(node)}</a>'
                for root, node in nodes)
            items.append(f'<li><details><summary>{html.escape(name)} · {len(nodes)} · {html.escape(reason)}</summary>'
                         f'<p>{layer_links}</p></details></li>')
        summary = f'<details><summary>Компоненты · {direct} прямых экземпляров · {wrapped} фреймов с экземпляром внутри · {len(groups)} групп для проверки</summary><ul>'
        page = page.replace('<label>', summary + ''.join(items) + '</ul></details><label>', 1)
    atomic(out / 'index.html', page.encode())
    atomic(previous_path, json.dumps({'fileKey': file_key, 'screens': results}, ensure_ascii=False, indent=2).encode())
    return sum(r['difference'] is not None for r in results)


def main():
    parser = argparse.ArgumentParser(description=__doc__, epilog='First run capture-review-web.mjs for web baselines. On repeat, export again to detect edits. --report-only reads existing images; it does not verify freshness.')
    parser.add_argument('output', type=Path)
    parser.add_argument('--bridge', type=Path, default=REPO.parent / 'chn-design-system/tools/figma_exec.py')
    parser.add_argument('--report-only', action='store_true')
    parser.add_argument('--links', action='store_true', help='Audit all screens and reachable nested masters using the local bridge.')
    parser.add_argument('--affected', action='append', help='Export frames that depend on this saved layer or master id. Requires links.json; repeatable.')
    parser.add_argument('--node', action='append', help='Re-export just this frame (repeatable); report still covers registry.')
    args = parser.parse_args()
    if not shutil.which('magick'):
        parser.error('ImageMagick (magick) required')
    key, rows = registry()
    out = args.output.resolve()
    target = out / 'figma'
    target.mkdir(parents=True, exist_ok=True)
    ids = [r['nodeId'] for r in rows]
    if args.node and set(args.node) - set(ids):
        parser.error('Unknown frame id')
    if not args.report_only:
        selected = list(args.node or [])
        if args.affected:
            inventory = out / 'links.json'
            if not inventory.exists():
                parser.error('--affected requires a completed --links audit in the output directory')
            selected.extend(affected_screens(args.affected, read(inventory), ids))
        selected = list(dict.fromkeys(selected)) if args.node or args.affected else ids
        checkpoint = out / 'capture.partial.json'
        progress = read(checkpoint) if checkpoint.exists() else {}
        start = progress.get('next', 0) if progress.get('ids') == selected else 0
        for pos in range(start, len(selected), 8):
            batch = selected[pos:pos + 8]
            capture(args.bridge, batch, target)
            atomic(checkpoint, json.dumps({'ids': selected, 'next': pos + len(batch)}).encode())
        checkpoint.unlink(missing_ok=True)
    if args.links:
        audit_links(args.bridge, ids, out)
    compared = report(out, key, rows)
    print(f'{compared}/{len(rows)} image pairs. {out / "index.html"}')
    return int(compared != len(rows))


if __name__ == '__main__':
    sys.exit(main())
