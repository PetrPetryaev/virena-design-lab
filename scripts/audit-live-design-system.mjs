import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import screens from '../design-system-screens.json' with {type: 'json'};
import scenarios from '../design-system-scenarios.json' with {type: 'json'};
import {isFixtureOrigin, prepareFixtureRoute} from '../src/review/fixtureReplay.js';
import {prepareStateAction, stateAction} from '../src/review/stateActions.js';

const origin = new URL(process.env.TEST_URL || 'http://127.0.0.1:5237');
assert.ok(isFixtureOrigin(origin), 'Fixture actions require a local preview');
const allRows = [...screens.screens, ...scenarios.cabinet.states, ...scenarios.marketplace.states];
assert.equal(new Set(allRows.map(row => row.nodeId)).size, allRows.length);
const selected = process.env.AUDIT_IDS && new Set(process.env.AUDIT_IDS.split(','));
const rows = selected ? allRows.filter(row => selected.has(row.nodeId)) : allRows;
assert.ok(rows.length && (!selected || rows.length === selected.size), 'Unknown or empty state selection');
const jobs = rows.flatMap(row => [1440, 390].map(width => ({row, width})));

function measure() {
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const sizes = [.75, .875, 1, 1.25].map(ratio => ratio * rootSize);
  const fonts = {};
  const offScale = {};
  const cardActions = new Map();
  const outside = [];
  const scrolls = [];
  const viewport = document.documentElement.clientWidth;
  const label = element => element.tagName.toLowerCase() + [...element.classList].slice(0, 3).map(value => '.' + value).join('');
  const text = value => value.replace(/\s+/g, ' ').trim().slice(0, 100);
  const isVisible = element => element.checkVisibility({opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: false});
  const cards = 'article,[data-ui=Card],.profile-card,.overview-notice,.overview-card,.overview-option,.market-banner,.network-notice,.pd-overview-card,.partner-overview-card,.finance-card,.wallet-card,.store-card,.cab-card,.location-card,.learning-card,.support-card,.news-card,.offers-card,.card';
  for (const element of document.body.querySelectorAll('*')) {
    const inSvg = element.closest('svg');
    if (!isVisible(element) || (inSvg && !element.matches('text,tspan'))) continue;
    const css = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const directText = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join(' ');
    const inputText = element.matches('input:not([type=checkbox],[type=radio],[type=hidden]),textarea,select')
      ? element.value || element.placeholder : '';
    const sample = text(directText || inputText || '');
    if (sample) {
      const size = parseFloat(css.fontSize);
      fonts[size] = (fonts[size] || 0) + 1;
      if (!sizes.includes(size)) {
        offScale[size] ||= {};
        const key = label(element);
        offScale[size][key] ||= {count: 0, sample};
        offScale[size][key].count++;
      }
    }
    if (!inSvg && rect.width && (rect.left < -2 || rect.right > viewport + 2)) {
      let ancestor = element.parentElement;
      for (; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
        if (getComputedStyle(ancestor).overflowX !== 'visible') break;
      }
      if (!ancestor || ancestor === document.body) {
        outside.push({element: label(element), left: Math.round(rect.left), right: Math.round(rect.right), sample});
      }
    }
    if (element.clientWidth && element.scrollWidth - element.clientWidth > 2 && ['auto', 'scroll'].includes(css.overflowX)) {
      scrolls.push({element: label(element), excess: element.scrollWidth - element.clientWidth});
    }
    if (!element.matches('a[href],button,[role=button]') || !element.closest(cards)) continue;
    const name = text(element.getAttribute('aria-label') || element.innerText || '');
    if (!name) continue;
    const card = element.closest(cards);
    const shared = element.closest('[data-ui=Button]');
    const variant = shared ? [...shared.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join(' ') : label(element);
    const surface = shared?.querySelector(':scope > .motion-surface');
    const chrome = surface ? getComputedStyle(surface) : css;
    const style = [element.tagName, css.fontSize, css.fontWeight, css.color, chrome.backgroundColor, css.textDecorationLine, chrome.borderRadius].join(' | ');
    const target = element.getAttribute('href');
    const item = {name, target, card: label(card), variant, style};
    const key = JSON.stringify(item);
    if (!cardActions.has(key)) cardActions.set(key, {...item, count: 0});
    cardActions.get(key).count++;
  }
  return {
    title: document.title,
    pendingLayers: document.querySelectorAll('.page-skeleton-layer,.overview-page-skeleton').length,
    headings: [...document.querySelectorAll('h1,h2')].filter(isVisible).slice(0, 5).map(element => text(element.innerText)),
    fonts, offScale, documentOverflow: Math.max(0, document.scrollingElement.scrollWidth - viewport),
    outside: outside.slice(0, 12), outsideCount: outside.length, scrolls, cardActions: [...cardActions.values()],
  };
}

const browser = await chromium.launch({channel: 'chrome'});
const records = [];
try {
  await Promise.all(Array.from({length: 8}, async (_, worker) => {
    const width = worker % 2 ? 390 : 1440;
    const context = await browser.newContext({viewport: {width, height: 900}, timezoneId: 'Asia/Yekaterinburg'});
    try {
      // Keep the HTTP cache warm while each fixture starts with fresh app storage.
      await context.addInitScript(expectedOrigin => {
        if (location.origin === expectedOrigin) localStorage.clear();
      }, origin.origin);
      for (let index = worker; index < jobs.length; index += 8) {
        const {row} = jobs[index];
        const page = await context.newPage();
        const record = {id: row.nodeId, name: row.name, route: row.route, width, archived: Boolean(row.archived), errors: []};
        page.on('pageerror', error => record.errors.push(error.message));
        try {
          await context.clearCookies();
          const url = new URL(row.route, origin);
          assert.equal(url.origin, origin.origin);
          const action = stateAction(url.searchParams);
          prepareStateAction(url.searchParams, action);
          prepareFixtureRoute(url);
          const response = await page.goto(url.href, {waitUntil: 'domcontentloaded', timeout: 20000});
          assert.ok(response?.ok(), 'HTTP ' + response?.status());
          if (url.pathname.startsWith('/auth/') && !url.pathname.startsWith('/auth/emails/')) {
            await page.locator('.auth-form[aria-busy="' + (url.searchParams.get('scenario') === 'loading') + '"]').waitFor({timeout: 10000});
          }
          if (row.action || action) await page.evaluate(async ({route, hasAction, action}) => {
            const {replayFixture} = await import('/src/review/fixtureReplay.js');
            await replayFixture(document, route, {hasAction, stateAction: action});
          }, {route: url.href, hasAction: Boolean(row.action), action});
          await page.waitForFunction(() => document.body.innerText.trim().length > 0, null, {timeout: 10000});
          if (![...url.searchParams.values()].includes('loading')) {
            await page.locator('.overview-page-skeleton,.page-skeleton-layer').first().waitFor({state: 'hidden', timeout: 10000});
          }
          await page.evaluate(() => document.fonts.ready.then(() => true));
          Object.assign(record, await page.evaluate(measure));
          assert.ok(Object.keys(record.fonts).length, 'No visible text measured');
        } catch (error) {
          record.failure = String(error).split('\n')[0];
          console.error(record.id, width, record.failure);
        } finally {
          await page.close();
          records.push(record);
          if (records.length % 100 === 0) console.log(records.length + ' measurements');
        }
      }
    } finally {
      await context.close();
    }
  }));
  assert.equal(records.length, jobs.length, 'Every state must be measured at both widths');
  const out = process.argv[2] || '/tmp/virena-live-design-system.json';
  await writeFile(out, JSON.stringify({chrome: browser.version(), records}, null, 2) + '\n');
  const failures = records.filter(record => record.failure || record.errors.length).length;
  console.log(JSON.stringify({out, routes: rows.length, measurements: records.length, failures}));
  process.exitCode = Number(Boolean(failures));
} finally {
  await browser.close();
}
