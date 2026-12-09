import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.TEST_URL||'http://127.0.0.1:5187/';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const theme=width===390?'dark':'light';
  await page.addInitScript(t=>localStorage.setItem('virena-theme',t),theme);
  const go=route=>page.goto(new URL('?tab=store&page='+route,base).href);
  await go('shop');
  const heart=page.locator('.store-catalog .store-wish-heart button').and(page.getByRole('button',{name:/: Expert$/}));
  const heartStyle=()=>heart.locator('svg').evaluate(svg=>({color:getComputedStyle(svg).color,shadow:getComputedStyle(svg).filter,fill:getComputedStyle(svg.lastElementChild).fill}));
  assert.equal(await heart.locator('svg').evaluate(svg=>getComputedStyle(svg.firstElementChild).fill),'rgb(255, 255, 255)');
  assert.equal((await heart.locator('svg').boundingBox()).width,30);
  const outline=await heartStyle();
  await heart.click();
  const filled=await heartStyle();
  assert.equal(outline.fill,'none');
  assert.equal(outline.color,'rgb(154, 153, 151)');
  assert.equal(filled.fill,'rgb(240, 114, 73)');
  assert.equal(filled.shadow,outline.shadow);
  assert.equal(filled.shadow,'none');
  await heart.hover();
  assert.equal(await heart.evaluate(el=>getComputedStyle(el,'::before').content),'none');
  const surface=heart.locator('.motion-surface');
  await surface.evaluate(el=>Promise.all(el.getAnimations().map(animation=>animation.finished)));
  assert.equal(await surface.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.equal(await surface.evaluate(el=>getComputedStyle(el).backdropFilter),'none');
  await page.mouse.move(0,0);

  await heart.click();
  await surface.evaluate(el=>Promise.all(el.getAnimations().map(animation=>animation.finished)));
  assert.equal(await surface.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  await go('account-wishlist');
  const list=page.locator('.store-wishlist');
  const saved=list.getByRole('button',{name:'Убрать из списка желаний: Balance'});
  await saved.click();
  await page.getByRole('button',{name:'Вернуть',exact:true}).click();
  await saved.waitFor();
  await list.getByRole('button',{name:'Добавить всё в корзину'}).click();
  await page.getByText('Добавлено 2 товара').waitFor();
  const firstCard=await list.locator('.wish-mini-grid article').first().boundingBox();
  assert.ok(firstCard.width<300);
  await list.getByRole('tab',{name:'Таблица'}).click();
  const table=list.getByRole('table',{name:'Товары в списке желаний'});
  await table.getByRole('button',{name:'Убрать из списка желаний: Balance'}).click();
  await page.getByRole('button',{name:'Вернуть',exact:true}).click();
  await table.getByRole('link',{name:'Balance'}).waitFor();
  await go('cart');
  await page.locator('.cart-item').first().waitFor();
  assert.equal(await page.locator('.cart-item').count(),2);
  await go('account-wishlist&accountScenario=unavailable');
  assert.ok(await list.getByRole('button',{name:'Добавить всё в корзину'}).isDisabled());
  await list.getByRole('button',{name:'Убрать',exact:true}).click();
  await page.getByRole('button',{name:'Вернуть',exact:true}).click();
  await list.getByText('Товар больше не продаётся').waitFor();
  assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await go('account-wishlist&accountScenario=empty');
  const categories=list.locator('.wish-categories a');
  await categories.first().waitFor();
  assert.equal(await categories.count(),3);
  await categories.filter({hasText:'Питание'}).click();
  assert.equal(new URL(page.url()).searchParams.get('category'),'nutrition');
  await page.close();
 }
}finally{await browser.close();}
