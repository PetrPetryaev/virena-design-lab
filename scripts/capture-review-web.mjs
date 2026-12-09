import {cabinetReviewStyle,isFixtureOrigin,prepareFixtureRoute} from '../src/review/fixtureReplay.js';
import {stateAction,prepareStateAction} from '../src/review/stateActions.js';
// node scripts/capture-review-web.mjs OUT [--base http://127.0.0.1:5237] [--ids 200:4297,214:486] [--resume]
import assert from 'node:assert/strict';
import {appendFile, mkdir, readFile, rename, stat, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';

const {positionals, values} = parseArgs({
  allowPositionals: true,
  options: {base: {type: 'string', default: 'http://127.0.0.1:5237'}, ids: {type: 'string'}, 'full-resolution': {type: 'boolean'}, resume: {type: 'boolean'}},
});
assert.equal(positionals.length, 1, 'Pass the capture directory as OUT');
const dir = resolve(positionals[0]);
const origin = new URL(values.base);
assert.ok(isFixtureOrigin(origin), 'Use a local preview for fixture actions');
const load = async name => JSON.parse(await readFile(new URL('../' + name, import.meta.url), 'utf8'));
const screens = await load('design-system-screens.json');
const scenarios = await load('design-system-scenarios.json');
const rows = [...screens.screens, ...[scenarios.cabinet, scenarios.marketplace].flatMap(group =>
  group.states.map(state => ({...state, pageId: group.pageId})))];
assert.equal(new Set(rows.map(row => row.nodeId)).size, rows.length, 'Duplicate node ID');
const ids = values.ids && new Set(values.ids.split(','));
const jobs = rows.filter(row => !ids || ids.has(row.nodeId));
assert.ok(jobs.length && (!ids || jobs.length === ids.size), 'Unknown or empty node selection');
await mkdir(join(dir, 'web'), {recursive: true});
const logFile = join(dir, 'web-routes.jsonl');
if (!ids && !values.resume) await writeFile(logFile, '');
const prior = new Map();
if (values.resume) {
  const records = await readFile(logFile, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return '';
  });
  for (const line of records.trim().split('\n').filter(Boolean)) {
    const record = JSON.parse(line);
    prior.set(record.id, record);
  }
}

function measure() {
  const visible = element => element.getBoundingClientRect().height > 0;
  const scrollers = [...document.querySelectorAll('.cab-main,.cab-body,.cabinet,.profile-content')].filter(n =>
    ['auto', 'scroll'].includes(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 4);
  const extents = scrollers.map(n => n.getBoundingClientRect().top + n.scrollHeight);
  return {
    extent: Math.ceil(Math.max(900, document.scrollingElement.scrollHeight, ...extents)),
    dialog: [...document.querySelectorAll('[role=dialog],dialog[open]')].filter(visible).length,
    headings: [...document.querySelectorAll('h1,h2')].filter(visible).slice(0, 7).map(n => n.innerText),
    textLength: document.body.innerText.trim().length,
    failedImages: [...document.images].filter(n => visible(n) && !n.naturalWidth).length,
    url: location.pathname + location.search,
  };
}

async function capture(browser, row) {
  const file = join(dir, 'web', row.nodeId.replace(':', '-') + '.jpg');
  const previous = prior.get(row.nodeId);
  if (previous?.route === row.route && !previous.error && (await stat(file).catch(() => null))?.size) return;
  const context = await browser.newContext({
    viewport: {width: 1440, height: 900}, deviceScaleFactor: values['full-resolution'] ? 1 : 0.25, timezoneId: 'Asia/Yekaterinburg',
  });
  const report = {id: row.nodeId, name: row.name, route: row.route, action: row.action, pageId: row.pageId};
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const url = cabinetReviewStyle(new URL(row.route, origin));
    assert.equal(url.origin, origin.origin);
    report.stateAction = stateAction(url.searchParams);
    prepareStateAction(url.searchParams, report.stateAction);
    prepareFixtureRoute(url);
    const response = await page.goto(url.href, {waitUntil: 'domcontentloaded'});
    report.status = response.status();
    assert.ok(response.ok(), 'Route returned HTTP ' + report.status);
    if (url.pathname.startsWith('/auth/') && !url.pathname.startsWith('/auth/emails/')) {
      const busy = url.searchParams.get('scenario') === 'loading';
      await page.locator('.auth-form[aria-busy="' + busy + '"]').waitFor();
    }
    if (row.action || report.stateAction) await page.evaluate(async ({route, hasAction, stateAction}) => {
      const {replayFixture} = await import('/src/review/fixtureReplay.js');
      await replayFixture(document, route, {hasAction, stateAction});
    }, {route: url.href, hasAction: Boolean(row.action), stateAction: report.stateAction});
    await page.waitForFunction(() => document.body.innerText.trim().length > 0);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(350);
    if (url.searchParams.get('overviewScenario') !== 'loading') {
      await page.locator('.overview-page-skeleton').waitFor({state: 'hidden'});
    }
    const before = await page.evaluate(measure);
    // Modal backgrounds stay locked at the desktop viewport. Expose the whole scrollable tree on plain routes.
    if (!before.dialog) await page.evaluate(() => {
      for (const panel of document.querySelectorAll('.genealogy-viewport')) {
        const board = panel.querySelector('.genealogy-board-space');
        const tree = panel.closest('.visual-tree');
        if (tree && board && board.offsetHeight > panel.clientHeight) {
          tree.style.minHeight = (tree.offsetHeight + board.offsetHeight - panel.clientHeight) + 'px';
        }
      }
    });
    const {extent} = await page.evaluate(measure);
    report.height = before.dialog ? 900 : extent;
    await page.setViewportSize({width: 1440, height: report.height});
    if (!before.dialog) {
      // A video capped by viewport height grows once after the page expands.
      const expanded = await page.evaluate(measure);
      if (expanded.extent > report.height + 1) {
        report.height = expanded.extent;
        await page.setViewportSize({width: 1440, height: report.height});
      }
    }
    await page.mouse.move(1, 1);
    if (await page.locator('video').count()) {
      await page.waitForFunction(() => [...document.querySelectorAll('video')].every(v => v.readyState >= 2 || v.error),
        null, {timeout: 4000}).catch(() => {});
      await page.waitForTimeout(500);
    }
    await page.evaluate(async () => {
      for (const image of document.images) image.loading = 'eager';
      await Promise.race([Promise.all([...document.images].map(img => img.decode().catch(() => {}))),
        new Promise(done => setTimeout(done, 2000))]);
    });
    const mapTiles = page.locator('canvas.leaflet-tile');
    if (await mapTiles.count()) {
      await page.waitForFunction(() => [...document.querySelectorAll('canvas.leaflet-tile')]
        .every(tile => tile.classList.contains('leaflet-tile-loaded')), null, {timeout: 8000}).catch(() => {});
      report.mapTiles = await mapTiles.count();
      report.loadedMapTiles = await page.locator('canvas.leaflet-tile-loaded').count();
    }
    if (url.searchParams.has('product')) {
      await page.waitForTimeout(180);
      report.stickyPurchaseVisible = await page.locator('.store-product-sticky').isVisible();
    }
    Object.assign(report, await page.evaluate(measure));
    const result = await page.screenshot({type: 'jpeg', quality: values['full-resolution'] ? 82 : 90, animations: 'disabled'});
    await writeFile(file + '.partial', result);
    await rename(file + '.partial', file);
  } catch (error) {
    report.error = String(error).split('\n').slice(0, 3).join(' ');
    console.error(row.nodeId, report.error);
    process.exitCode = 1;
  } finally {
    await context.close();
    await appendFile(logFile, JSON.stringify(report) + '\n');
  }
}

const browser = await chromium.launch({channel: 'chrome'});
try {
  await Promise.all(Array.from({length: Math.min(5, jobs.length)}, async () => {
    while (jobs.length) await capture(browser, jobs.shift());
  }));
} finally {
  await browser.close();
}

const records = (await readFile(logFile, 'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
const latest = new Map(records.map(record => [record.id, record]));
const states = rows.map(row => latest.get(row.nodeId) || {id: row.nodeId, route: row.route, pending: true});
const summary = {
  total: states.length,
  captured: states.filter(row => !row.pending && !row.error).length,
  failed: states.filter(row => row.error).length,
  pending: states.filter(row => row.pending).length,
  states,
};
await writeFile(join(dir, 'web-status.json'), JSON.stringify(summary, null, 2) + '\n');
