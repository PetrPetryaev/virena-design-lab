import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.TEST_URL || 'http://127.0.0.1:5187/';
const routes = [
  ['participants', 'Найти участника'],
  ['invitations', 'Найти приглашённого'],
  ['orders', 'Номер заказа или продукт'],
  ['finances&financeView=history', 'Логин или номер заказа'],
  ['shop', 'Найти продукт'],
  ['news', 'Поиск новостей'],
  ['offers'],
];

const browser = await chromium.launch({channel: 'chrome'});
const errors = [];
try {
  for (const width of [1440, 768, 390, 375]) {
    const page = await browser.newPage({viewport: {width, height: 900}});
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    for (const [route, label] of routes) {
      await page.goto(base + '?tab=cabinet&page=' + route);
      const toolbar = page.locator('.shared-catalog-toolbar');
      await toolbar.waitFor();
      console.log(width, route);
      if (label) {
        const search = toolbar.locator('.expanding-search-frame');
        const trigger = search.getByRole('button');
        const input = search.getByRole('searchbox', {name: label, exact: true});
        await trigger.waitFor();
        const height = locator => locator.evaluate(el => el.getBoundingClientRect().height);
        assert.equal(await height(trigger), 40);
        for (const close of ['button', 'Escape']) {
          await trigger.click();
          assert.equal(await input.evaluate(el => el === document.activeElement), true);
          assert.equal(await height(search), 40);
          await input.fill('toolbar-qa');
          if (close === 'button') await search.getByRole('button', {name: 'Закрыть поиск'}).click();
          else await input.press('Escape');
          await trigger.waitFor();
          assert.equal(await search.getAttribute('data-open'), 'false');
          assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
        }
        await trigger.click();
        assert.equal(await input.inputValue(), '');
        await input.press('Escape');
      }
      if (route === 'participants') {
        const openFilters = toolbar.getByRole('button', {name: 'Фильтры', exact: true});
        await openFilters.click();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('checkbox', {name: 'Левая нога', exact: true}).click();
        await page.keyboard.press('Escape');
        await dialog.waitFor({state: 'hidden'});
        assert.equal(await page.locator('.ds-filter-chips').count(), 0);
        await openFilters.click();
        await dialog.getByRole('checkbox', {name: 'Левая нога', exact: true}).click();
        await dialog.getByRole('button', {name: 'Показать результаты'}).click();
        const chips = page.locator('.ds-filter-chips');
        await chips.waitFor();
        const panel = await toolbar.boundingBox();
        assert.equal(Math.round((await chips.boundingBox()).y - panel.y - panel.height), 16);
        await chips.getByRole('button', {name: 'Сбросить фильтры'}).click();
        await chips.waitFor({state: 'hidden'});
      }
      assert.deepEqual(await toolbar.evaluate(el => [getComputedStyle(el).paddingTop, getComputedStyle(el).paddingBottom]), ['8px', '8px']);
      const gap = await toolbar.evaluate(el => {
        const block = el.closest('.catalog-toolbar-block');
        let results = block.nextElementSibling;
        while (results && !results.getClientRects().length) results = results.nextElementSibling;
        return results ? results.getBoundingClientRect().top - block.getBoundingClientRect().bottom : null;
      });
      assert.equal(Math.round(gap), 16, route + ' controls to results at ' + width + ' px: ' + gap);
      assert.ok(await toolbar.evaluate(el => el.getBoundingClientRect().right <= innerWidth + 1));
      assert.ok(await page.locator('.cab-main').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS');
} finally {
  await browser.close();
}
