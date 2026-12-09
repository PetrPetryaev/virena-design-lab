// Run with node scripts/test-review-figma.mjs. No Figma connection required.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source = await readFile(new URL('./repair-figma-overlays.js', import.meta.url), 'utf8');
const run = Object.getPrototypeOf(async function () {}).constructor('figma', 'APPLY', source);
const white = [{type: 'SOLID', color: {r: 1, g: 1, b: 1}, opacity: 1}];
const box = {type: 'FRAME', visible: true, opacity: 1, name: 'Text', x: 0, y: 0, width: 100, height: 100};
const image = {...box, name: 'AssetImage', fills: [{type: 'IMAGE'}], children: []};
const overlay = {...box, id: 'overlay', fills: white, children: []};
const legitimate = {...overlay, id: 'short', height: 12};
const parent = {...box, name: 'Product', fills: [], children: [image, overlay, legitimate]};
const page = {id: '1:2', name: 'test', type: 'PAGE', children: [parent], loadAsync: async () => {}};
const figma = {fileKey: 'lsRChqWaDILGitU0fIsDaU', root: {}, getNodeByIdAsync: async id =>
  id === page.id ? page : {...page, children: []}};
assert.deepEqual(await run(figma, false), [['overlay', 'Product', 'photo']]);
assert.equal(overlay.fills, white);
await run(figma, true);
assert.deepEqual(await run(figma, true), []);
assert.equal(legitimate.fills, white);
await assert.rejects(run({...figma, fileKey: 'another-file'}, true), /Wrong document/);

const audit = await readFile(new URL('./audit-figma-links.js', import.meta.url), 'utf8');
const inspect = Object.getPrototypeOf(async function () {}).constructor('figma', 'IDS', audit);
const slot = {type: 'SLOT', children: [{type: 'FRAME', id: 'raw', name: 'Toggle', children: []}]};
const screen = {children: [{type: 'INSTANCE', id: 'card', children: [slot], getMainComponentAsync: async () => ({id: 'master'})}]};
const inspection = await inspect({getNodeByIdAsync: async () => screen}, ['screen']);
assert.deepEqual(inspection.rows.map(row => [row[1], row[3]]), [['card', 'linked'], ['raw', 'candidate']]);

const wrapped = {type: 'FRAME', id: 'host', children: screen.children};
const localCard = {type: 'FRAME', id: 'news', name: 'Card', children: []};
const more = await inspect({getNodeByIdAsync: async () => ({children: [wrapped, localCard]})}, ['screen']);
assert.deepEqual(more.rows.map(row => [row[1], row[3]]), [['host', 'wrapped'], ['card', 'linked'], ['raw', 'candidate'], ['news', 'candidate']]);
