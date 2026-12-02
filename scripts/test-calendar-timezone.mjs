import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.BASE_URL||'http://127.0.0.1:5187/';
const eventTitle='Вебинар по продукту';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [timezoneId,date,start,end,offset] of [
  ['Asia/Yekaterinburg','2026-12-06','22:00','23:30','UTC+5'],
  ['Asia/Tokyo','2026-12-07','02:00','03:30','UTC+9'],
 ]){
  const page=await browser.newPage({timezoneId,viewport:{width:1440,height:1000}});
  await page.clock.setFixedTime(new Date('2026-12-01T18:00:00Z'));
  await page.goto(new URL('?tab=cabinet&page=calendar&event=product-webinar',base).href);
  const dialog=page.getByRole('dialog',{name:eventTitle});
  const details=await dialog.locator('.cal-detail-when').innerText();
  assert.ok(details.includes(Number(date.slice(-2))+' декабря'));
  assert.ok(details.includes(start+'–'+end));
  assert.ok(details.includes(offset));
  await page.keyboard.press('Escape');
  const grid=page.locator('#calendar-content');
  const monthEvent=grid.locator('.fc-daygrid-day[data-date="'+date+'"] .fc-event').filter({hasText:eventTitle});
  assert.ok((await monthEvent.innerText()).includes(start));
  await page.getByRole('tab',{name:'День',exact:true}).click();
  assert.equal(await grid.locator('.fc-timegrid-col[data-date]').getAttribute('data-date'),date);
  assert.ok((await grid.locator('.fc-timegrid-event').filter({hasText:eventTitle}).innerText()).includes(start));
  await page.getByRole('tab',{name:'Список',exact:true}).click();
  assert.ok((await grid.locator('.fc-list-event').filter({hasText:eventTitle}).innerText()).includes(start));
  await page.getByRole('button',{name:'Сегодня',exact:true}).click();
  const expectedToday=timezoneId==='Asia/Tokyo'?2:1;
  await page.locator('.cal-mini-grid [aria-current=date][aria-pressed=true]').waitFor();
  assert.equal((await page.locator('.cal-mini-grid [aria-current=date]').innerText()).trim(),String(expectedToday));
  await page.close();
  console.log('PASS event card, grid, list and local day',timezoneId);
 }
}finally{await browser.close();}
