"""Read-only replay of the approved Figma button migration checks. Requires CHN Sync Bridge."""
import argparse
import collections
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
FILE_NAME = 'Virena · Web Design System'


def verify(bridge, manifest):
    data = json.loads(manifest.read_text())
    rows = [dict(record, wrapper=old) for old, record in data['elements'].items() if record['status'] == 'applied']
    code = (REPO / 'scripts/unwrap-figma-buttons.js').read_text()
    results = []
    with tempfile.TemporaryDirectory() as directory:
        script = Path(directory) / 'check.js'
        for start in range(0, len(rows), 32):
            group = rows[start:start + 32]
            script.write_text('const MODE="verify",BATCH=' + json.dumps(group) + ';\n' + code)
            result = subprocess.run([sys.executable, str(bridge), str(script), '--file', FILE_NAME],
                                    check=True, capture_output=True, text=True)
            checked = json.loads(result.stdout)
            if not isinstance(checked, list) or len(checked) != len(group):
                raise RuntimeError('Incomplete Figma batch response')
            results.extend(checked)
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--bridge', type=Path, default=Path(os.environ.get(
        'FIGMA_EXEC', REPO.parent / 'chn-design-system/tools/figma_exec.py')))
    parser.add_argument('--manifest', type=Path, default=REPO / 'figma-button-instance-map.json')
    parser.add_argument('--output', type=Path, help='Optional JSON verification result')
    args = parser.parse_args()
    checked = verify(args.bridge, args.manifest)
    errors = [r for r in checked if r['status'] != 'verified']
    result = {'counts': dict(collections.Counter(r['status'] for r in checked)), 'errors': errors}
    if args.output:
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(bool(errors))
