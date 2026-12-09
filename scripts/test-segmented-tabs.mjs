import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const app=process.env.TEST_URL||'http://127.0.0.1:5174/';
const auth=process.env.AUTH_TEST_URL||'http://127.0.0.1:5198/';
const browser=await chromium.launch({channel:'chrome'});
const component=encodeURIComponent('Auth / Flow tabs');
try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('?tab=components&component='+component,app).href);
  const example=page.locator('.tabs-surface-example[data-surface=page]');
  const tabs=example.getByRole('tablist');
  const attention=tabs.getByRole('tab',{name:/Приглашённые, которым нужно напомнить/});
  const login=tabs.getByRole('tab',{name:'Вход',exact:true});
  await attention.waitFor();
  const siblings=await attention.evaluate(button=>{
   const label=document.createRange();
   label.selectNodeContents(button.querySelector('.segmented-label'));
   const center=rect=>rect.top+rect.height/2;
   return [label.getBoundingClientRect(),...Array.from(button.querySelectorAll('.segmented-count,.segmented-badge')).map(node=>node.getBoundingClientRect())].map(center);
  });
  assert.ok(siblings.every(y=>Math.abs(y-siblings[0])<=2),'label, number and badge share one center');
  await login.focus();
  await page.keyboard.press('End');
  assert.equal(await attention.getAttribute('aria-selected'),'true');
  await page.waitForFunction(()=>document.activeElement?.id==='catalog-page-attention');
  await example.getByLabel('Счётчик',{exact:true}).uncheck();
  assert.equal(await attention.locator('.segmented-count').count(),0);
  await example.getByLabel('Красный бейдж',{exact:true}).uncheck();
  assert.equal(await attention.locator('.segmented-badge').count(),0);
  await example.getByLabel('Отключить третью вкладку',{exact:true}).check();
  assert.ok(await attention.isDisabled());
  await login.focus();
  await page.keyboard.press('End');
  assert.equal(await tabs.getByRole('tab',{name:'Регистрация',exact:true}).getAttribute('aria-selected'),'true');
  await example.getByLabel('Третья вкладка',{exact:true}).uncheck();
  assert.equal(await attention.count(),0);
  await example.getByLabel('Третья вкладка',{exact:true}).check();
  await example.getByLabel('Отключить третью вкладку',{exact:true}).uncheck();
  await example.getByLabel('Красный бейдж',{exact:true}).check();
  await example.getByLabel('Счётчик',{exact:true}).check();
  const fits=await tabs.evaluate(track=>track.getBoundingClientRect().right<=track.closest('.tabs-surface-example').getBoundingClientRect().right);
  assert.ok(fits,'long tabs stay inside the review panel');
  await attention.click();
  const badgeFits=await attention.locator('.segmented-badge').evaluate(badge=>{
   const badgeRect=badge.getBoundingClientRect();
   const track=badge.closest('[role=tablist]').getBoundingClientRect();
   return badgeRect.left>=track.left-1&&badgeRect.right<=track.right+1;
  });
  assert.ok(badgeFits,'the selected tab shows the badge even when its label is long');
  if(process.env.TABS_SCREENSHOT_DIR){
   await example.screenshot({path:process.env.TABS_SCREENSHOT_DIR+'/tabs-'+width+'.png'});
  }

  for(const url of [new URL('?tab=flows&screen=login',app),new URL('login',auth)]){
   await page.goto(url.href);
   const flow=page.locator('.auth-form').getByRole('tablist');
   await flow.getByRole('tab',{name:'Вход',exact:true}).focus();
   await page.keyboard.press('ArrowRight');
   assert.equal(await flow.getByRole('tab',{name:'Регистрация',exact:true}).getAttribute('aria-selected'),'true');
  }
  await page.goto(new URL('?tab=cabinet&page=offers&member=partner',app).href);
  const offers=page.locator('.offers').getByRole('tab',{name:/Действующие.*Новых акций: \d+/});
  await offers.locator('.segmented-badge').waitFor();
  assert.match(await offers.locator('.segmented-badge-description').textContent(),/^Новых акций: \d+$/);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS tab options, keyboard and production consumers at '+width+'px');
 }
}finally{await browser.close();}
