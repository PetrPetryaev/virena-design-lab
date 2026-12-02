import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser = await chromium.launch({channel:'chrome'});
try {
 const page = await browser.newPage({timezoneId:'Asia/Yekaterinburg'});
 await page.clock.setFixedTime(new Date('2026-12-02T10:34:25Z'));
 const url = 'http://localhost:5174/?tab=cabinet&page=overview&member=partner';
 const errors = [];
 page.on('pageerror',error => errors.push(error.message));
 for (const width of [320,390,768,1440]) {
  await page.setViewportSize({width,height:900});
  await page.goto(url);
  const clock=page.locator('.cab-clock');
  await clock.waitFor();
  assert.equal(await clock.innerText(),'Время: 15:34:25 (Екатеринбург, UTC+5)');
  await page.locator('.pd-event').first().waitFor();
  await clock.scrollIntoViewIfNeeded();
  const settings=page.getByRole('button',{name:'Настройки витрины'});
  const timeBox=await clock.boundingBox(),buttonBox=await settings.boundingBox();
  const copyright=await page.locator('.cab-footer>span').first().boundingBox();
  for(const item of [timeBox,copyright]){
   assert.ok(item.x+item.width<=buttonBox.x || buttonBox.x+buttonBox.width<=item.x ||
    item.y+item.height<=buttonBox.y || buttonBox.y+buttonBox.height<=item.y);
  }
  await settings.click();
  const panel=page.getByRole('region',{name:'Настройки витрины'});
  await panel.waitFor();
  const panelBox=await panel.boundingBox();
  assert.ok(panelBox.x>=0 && panelBox.x+panelBox.width<=width);
  await page.keyboard.press('Escape');
  assert.equal(await settings.getAttribute('aria-expanded'),'false');
  const events = page.locator('.pd-event:visible');
  const initial = await events.count();
  const expand = page.getByRole('button',{name:'Показать все',exact:true});
  if (await expand.count()) {
   assert.equal(initial,4);
   await expand.click();
   assert.ok(await events.count()>initial);
  } else assert.ok(initial>0 && initial<=10);
  await page.getByRole('tab',{name:'Карьера',exact:true}).click();
  assert.equal(await events.count(),1);
  assert.equal(await expand.count(),0);
  console.log(width,initial);
 }
 await page.clock.setFixedTime(new Date('2026-12-02T10:34:26Z'));
 await page.waitForFunction(()=>document.querySelector('.cab-clock')?.textContent.includes('15:34:26'));
 assert.deepEqual(errors,[]);
} finally { await browser.close(); }
