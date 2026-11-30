import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = new URL(process.env.TEST_URL || 'http://127.0.0.1:5174/');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const open = query => page.goto(new URL(query, base).href);
    const heading = name => page.getByRole('heading', { name, exact: true }).waitFor();
    const action = page.locator('.offer-primary-action');
    await open('?offer=expert-week&lang=ru&ref=VR-100024');
    await heading('Неделя Expert');
    assert.equal(await page.locator('.lab-settings,.cabinet').count(), 0);
    const russianCover = await page.locator('.offers-cover-image').getAttribute('src');
    await page.getByRole('link', { name: 'EN', exact: true }).click();
    await heading('Expert Week');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(new URL(page.url()).searchParams.get('ref'), 'VR-100024');
    const englishCover = page.locator('.offers-cover-image');
    assert.notEqual(await englishCover.getAttribute('src'), russianCover);
    assert.ok(await englishCover.evaluate(image => image.decode().then(() => image.naturalWidth > 0)));
    const file = page.locator('a[download]');
    const download = await page.request.get(new URL(await file.getAttribute('href'), page.url()).href);
    assert.ok(download.ok());
    assert.match(await download.text(), /One bundle per partner/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await action.click();
    await heading('Expert');
    const product = new URL(page.url());
    assert.equal(product.pathname, base.pathname);
    assert.equal(product.searchParams.get('ref'), 'VR-100024');
    assert.equal(product.searchParams.get('product'), 'expert');
    await open('?offer=expert-week&ref=invalid');
    await heading('Неделя Expert');
    assert.equal(new URL(await action.getAttribute('href')).searchParams.has('ref'), false);
    await open('?offer=balance-week&lang=en');
    await heading('Balance Week');
    assert.equal(await action.count(), 0);
    await open('?offer=water-week&lang=en');
    await heading('Water Week');
    await page.getByText('This offer has ended').waitFor();
    assert.equal(await page.locator('.offer-terms,.offer-primary-action').count(), 0);
    for (const id of ['partner-start', 'unknown', '']) {
      await open('?offer=' + id);
      await heading('Акция не найдена');
      assert.equal(await page.locator('.cabinet,.offer-primary-action,a[download]').count(), 0);
    }
    await open('?tab=cabinet&page=offers');
    await page.locator('.cabinet .offers').waitFor();
    assert.equal(await page.locator('.offer-public').count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', width, 'public offer, locale, referral CTA, attachments, upcoming/archived/missing, cabinet');
  }
} finally { await browser.close(); }
