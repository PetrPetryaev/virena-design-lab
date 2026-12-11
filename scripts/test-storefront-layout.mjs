import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
const base=process.env.BASE_URL||'http://127.0.0.1:5237/';
const box=async el=>Object.values(await el.boundingBox()).map(Math.round);
try {
 for(const width of [390,1440,320,768,375]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:width===320?'reduce':'no-preference'});
  page.setDefaultTimeout(6000);
  await page.goto(new URL('?tab=store&page=shop&marketReview=1',base).href);
  const cookie=page.locator('.market-cookie');
  await cookie.getByRole('button',{name:'Понятно'}).click();
  await page.reload();
  await page.locator('.store-feature').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await cookie.count(),0);
  for(const section of ['.market-featured','.store-grid']){
   const card=page.locator(section+' .store-catalog-card').filter({has:page.getByRole('heading',{name:'Подробнее: Expert'})});
   const add=card.getByRole('button',{name:'В корзину: Expert'});
   await add.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   const inCard=control=>control.evaluate(el=>{
    const card=el.closest('.store-catalog-card').getBoundingClientRect(), rect=el.getBoundingClientRect();
    return [rect.x-card.x,rect.y-card.y,rect.width,rect.height,card.height].map(Math.round);
   });
   const from=await inCard(add);
   assert.equal(from[3],width<768?40:44);
   await add.click();
   assert.equal(await add.getAttribute('aria-busy'),'true');
   const group=card.locator('.quantity-control');
   await group.waitFor();
   const row=card.locator('.store-card-cart');
   await row.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished)));
   const current=await inCard(group);
   assert.deepEqual(current.slice(3),from.slice(3));
   assert.equal(current[1],from[1]);
   assert.ok(await row.locator('.store-product-price').isVisible());
   const cart=card.getByRole('button',{name:'Открыть корзину: Expert'});
   assert.ok(await cart.isVisible());
   assert.ok(await row.evaluate(el=>[el,...el.children].every(child=>child.scrollWidth<=child.clientWidth+1)));
   const cartBox=await inCard(cart);
   assert.equal(cartBox[2],cartBox[3]);
   assert.equal(cartBox[0]+cartBox[2],from[0]+from[2]);
   assert.ok(Math.abs(cartBox[0]-current[0]-current[2])<=8);
   assert.equal((await box(cart.locator('.motion-surface')))[2],cartBox[2]);
   for(const button of await group.getByRole('button').all()){
    const [,,w,h]=await box(button);
    assert.equal(w,h);
    assert.equal(h,from[3]-8);
   }
   for(const [action,n] of [['Увеличить',2],['Увеличить',3],['Уменьшить',2],['Уменьшить',1],['Уменьшить',0]]){
    const step=group.getByRole('button',{name:new RegExp(action)});
    await step.click();
    if(action==='Уменьшить')assert.equal(await step.getAttribute('aria-busy'),'true');
    if(n)await group.getByLabel('Количество Expert: '+n,{exact:true}).waitFor();
    else await add.waitFor();
   }
   assert.deepEqual(await inCard(add),from);
  }
  for(const key of ['devices','nutrition','online']){
   const banner=page.locator('.store-departments [data-category="'+key+'"]');
   await banner.click();
   assert.equal(await banner.getAttribute('aria-current'),'page');
   await banner.click();
   assert.equal(new URL(page.url()).searchParams.has('category'),false);
   assert.equal(await page.locator('.store-departments [aria-current]').count(),0);
  }
  const pulse=page.locator('.store-grid .store-catalog-card').filter({has:page.getByRole('link',{name:'Подробнее: Virena Pulse',exact:true})});
  assert.match(await pulse.getByRole('button',{name:/В корзину: Virena Pulse/}).innerText(),/50/);
  assert.equal(await page.locator('.store-grid a[href*="product=pulse-"]').count(),0);
  for(const category of ['all','devices','nutrition','online']){
   if(category!=='all')await page.goto(new URL('?tab=store&page=shop&marketReview=1&category='+category,base).href);
   const hero=page.locator('.store-feature'),dots=hero.locator('nav button');
   await hero.waitFor();
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1&&a.effect.getTiming().duration<1000).map(a=>a.finished))});
   await hero.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   const geometry=()=>hero.evaluate(el=>[el,el.querySelector('a'),el.querySelector('nav'),el.nextElementSibling].map(node=>{
    const rect=node.getBoundingClientRect();
    return [rect.x,rect.y+window.scrollY,rect.width,rect.height].map(Math.round);
   }));
   const original=await geometry();
   for(const dot of await dots.all()){
    await dot.click();
    assert.equal(await dot.getAttribute('aria-pressed'),'true');
    assert.deepEqual(await geometry(),original);
    assert.equal(await dot.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
    const slide=hero.locator('article[aria-hidden=false]');
    assert.ok((await hero.locator('a').getAttribute('aria-label')).includes(await slide.locator('h2').innerText()));
    assert.ok((await box(slide.locator('p')))[1]+(await box(slide.locator('p')))[3]<=(await box(hero.locator('a')))[1]-8);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  console.log(width,'OK');await page.close();
 }
}finally{await browser.close();}
