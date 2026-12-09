// CHN Sync Bridge. Prepend const APPLY = true to apply the matches from a dry run.
if (figma.fileKey ? figma.fileKey !== 'lsRChqWaDILGitU0fIsDaU' : figma.root.name !== 'Virena · Web Design System') throw Error('Wrong document');
const apply = typeof APPLY !== 'undefined' && APPLY === true;
const result = [];
function scan(parent) {
  if (!parent.children || parent.type === 'INSTANCE' || parent.visible === false ||
      parent.name.includes('Архив')) return;
  const children = parent.children;
  for (const [index, layer] of children.entries()) {
    if (layer.type !== 'FRAME' || layer.name !== 'Text' || layer.children.length ||
        !layer.visible || layer.isMask || layer.opacity !== 1 || layer.fills.length !== 1) continue;
    const paint = layer.fills[0];
    if (paint.type !== 'SOLID' || paint.opacity !== 1 || paint.visible === false ||
        Math.min(paint.color.r, paint.color.g, paint.color.b) < .98) continue;
    const sameBounds = other => Math.abs(other.x - layer.x) < 1 && Math.abs(other.y - layer.y) < 1 &&
      Math.abs(other.width - layer.width) < 1 && Math.abs(other.height - layer.height) < 1;
    const prior = children.slice(0, index).filter(c => c.visible);
    const images = prior.filter(c => Array.isArray(c.fills) && c.fills.some(p => p.type === 'IMAGE' && p.visible !== false));
    const coversParent = Math.abs(layer.x) < 1 && Math.abs(layer.y) < 1 &&
      Math.abs(layer.width - parent.width) < 1 && Math.abs(layer.height - parent.height) < 1;
    const coversPhoto = layer.width > 40 && layer.height > 40 && images.some(sameBounds);
    const coversContent = coversParent && layer.width >= 80 && layer.height >= 48 &&
      prior.some(c => c.type === 'TEXT' || c.type === 'INSTANCE' || c.children?.length) &&
      (JSON.stringify(parent.fills) === JSON.stringify(layer.fills) ||
       (parent.name === 'CategoryPromo' && images.some(c => c.name === 'AssetImage')));
    if (!coversPhoto && !coversContent) continue;
    result.push([layer.id, parent.name, coversPhoto ? 'photo' : 'content']);
    if (apply) layer.fills = [];
  }
  children.forEach(scan);
}
const pages = typeof PAGES !== 'undefined' ? PAGES : ['1:2','1:3','6:2341','6:3066','6:3067','2:131'];
for (const id of pages) {
  const page = await figma.getNodeByIdAsync(id);
  if (page?.type !== 'PAGE') throw Error('Unknown page ' + id);
  await page.loadAsync();
  scan(page);
}
return result;
