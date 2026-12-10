import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const root = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const base = new URL('tasks/?flow=continuous&scope=marketplace', root).href;
const browser = await chromium.launch({channel: 'chrome'});
const critical = [
 ['Результаты поиска «сон»', /сон/i],
 ['Поиск без результатов', /ничего не нашлось/i],
 ['Пустая корзина', /В корзине пока пусто/i],
 ['Корзина с товаром', /Expert/i],
 ['Покупатель физического товара', /^Получение$/],
 ['Заказов пока нет', /^Заказов пока нет$/],
 ['Оплаченный заказ · подробности', /100245/],
 ['Платёж отклонён · повтор оплаты', /Оплата не прошла/],
 ['Неверный код из SMS', /Проверьте код и попробуйте ещё раз/],
];
try {
 for (const width of (process.env.WIDTH ? [Number(process.env.WIDTH)] : [1440, 390])) {
  const context = await browser.newContext({viewport: {width, height: 900}});
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(base);
  const select = page.getByLabel('Состояние экрана');
  const options = await select.locator('option').evaluateAll(os => os.map(o => ({value:o.value, text:o.textContent})));
  for (const [name] of critical) assert.ok(options.some(option => option.text.endsWith(' · ' + name)), name);
  let checked = 0;
  for (const [i, option] of options.entries()) {
   try {
    if (process.env.FROM && i + 1 < Number(process.env.FROM)) continue;
    if (process.env.CRITICAL && !critical.some(([name]) => option.text.endsWith(name))) continue;
    await select.selectOption(option.value);
    const title = await page.locator('h2').innerText();
    const url = page.url();
    const other = options[(i + Math.floor(options.length / 2)) % options.length];
    await select.selectOption(other.value);
    const cold = await context.newPage();
    await cold.goto(url);
    assert.equal(await cold.getByLabel('Состояние экрана').inputValue(), option.value);
    assert.equal(await cold.locator('h2').innerText(), title);
    await cold.reload();
    assert.equal(await cold.getByLabel('Состояние экрана').inputValue(), option.value);
    assert.equal(await cold.locator('h2').innerText(), title);
    const frame = cold.locator('iframe');
    await cold.waitForFunction(() => document.querySelector('iframe')?.contentDocument?.querySelector('#root')?.textContent?.trim());
    assert.equal(await frame.contentFrame().locator('body').evaluate(() => innerWidth), width === 390 ? 390 : 1440);
    const expected = critical.find(([name]) => title === name);
    if (expected) await frame.contentFrame().locator('body').getByText(expected[1]).locator('visible=true').first().waitFor();
    await cold.close();
    await page.goto(url);
    if (i < options.length - 1) {
     await page.getByRole('button',{name:'Дальше →'}).click();
     assert.equal(await select.inputValue(),options[i+1].value);
     await page.getByRole('button',{name:'← Назад'}).click();
     assert.equal(await select.inputValue(),option.value);
    }
    checked++;
   } catch (error) { throw new Error(`${width}px, ${option.text}: ${error.message}`, {cause:error}); }
  }
  console.log(`${width}px: ${checked} states passed`);
  await context.close();
 }
} finally { await browser.close(); }
