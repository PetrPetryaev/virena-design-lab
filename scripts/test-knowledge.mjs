import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.TEST_URL || 'http://127.0.0.1:5187/';
const browser = await chromium.launch({channel:'chrome'});
try {
  for (const width of [390,1720]) {
    const page = await browser.newPage({viewport:{width,height:1000}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(new URL('/?tab=cabinet&page=knowledge',base).href);
    const rows=page.locator('.kb-group').first().locator('.kb-row');
    const dividers=()=>rows.evaluateAll(items=>items.slice(1,4).map(el=>getComputedStyle(el,'::after').opacity));
    await rows.nth(1).hover();
    assert.deepEqual(await dividers(),['0','0','1']);
    await page.mouse.move(0,0);
    await rows.nth(2).focus();
    assert.deepEqual(await dividers(),['1','0','0']);
    await rows.first().click();
    const drawer = page.getByRole('dialog');
    const listPosition = () => rows.first().evaluate(el => el.getBoundingClientRect().top);
    const listTop = await listPosition();
    for (const label of ['Следующая статья','Предыдущая статья']) {
      await drawer.getByRole('button',{name:label}).click();
      assert.equal(await page.locator('.cab-main.has-page-skeleton').count(),0,'Article navigation must leave the list visible');
      assert.equal(await listPosition(),listTop);
    }
    await page.keyboard.press('Escape');
    await drawer.waitFor({state:'hidden'});
    await page.getByRole('tab',{name:'Продукты',exact:true}).click();
    await page.getByRole('button',{name:'Найти статью'}).click();
    const search = page.getByRole('searchbox',{name:'Найти статью'});
    await search.fill('Expert');
    await page.locator('.kb-row').first().click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await search.fill('неттакойстатьи');
    await page.getByRole('button',{name:'Сбросить поиск'}).click();
    const groups=await page.locator('.kb-group').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()));
    assert.equal(groups.length,2);
    assert.ok(groups[1].top>=groups[0].bottom && groups[1].left===groups[0].left,'Knowledge topics form a vertical list');
    assert.ok(await page.locator('.cab-main').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.goto(new URL('/?tab=cabinet&page=orders&intent=order:100245',base).href);
    const order = page.getByRole('dialog');
    await order.getByRole('button',{name:'Virena Expert',exact:true}).click();
    await page.getByRole('dialog').getByRole('heading',{name:/Expert/}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('intent'),'article:expert');
    await page.goBack();
    await page.getByRole('dialog').getByRole('heading',{name:/100245/}).waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS knowledge',width);
  }
} finally { await browser.close(); }
