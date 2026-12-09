import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
try {
 for(const width of [390,1343]){
  const page=await browser.newPage({viewport:{width,height:844},permissions:['clipboard-read','clipboard-write']});
  for(const [point,expected,intent] of [['sadovaya',3],['mira',1],['moscow-service',1,'service'],['showrooms-1',0]]){
   const url=new URL(process.env.TEST_URL||'http://127.0.0.1:5187/');
   url.search=new URLSearchParams({tab:'cabinet',page:'locations',point,view:'map'});
   if(intent)url.searchParams.set('intent',intent);
   await page.goto(url.href);
   const details=page.locator(width===390?'.locations-point-sheet[open]':'.locations-card[data-active=true]');
   await details.waitFor();
   const contacts=details.getByRole('region',{name:'Контакты точки'});
   assert.equal(await contacts.getByRole('link').count(),expected);
   if(point==='sadovaya'){
    await details.getByRole('button',{name:'Скопировать адрес'}).click();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Россия, Москва, ул. Садовая, 5');
    assert.equal(await details.getByRole('button',{name:'Поделиться точкой'}).count(),1);
    assert.equal(await contacts.getByRole('link',{name:/Позвонить/}).getAttribute('href'),'tel:+12025550142');
    assert.equal(await contacts.getByRole('link',{name:/WhatsApp/}).getAttribute('href'),'https://wa.me/12025550142');
    assert.equal(await contacts.getByRole('link',{name:/@/}).getAttribute('href'),'mailto:sadovaya@example.com');
    await contacts.getByRole('button',{name:'Скопировать номер'}).click();
    await page.getByRole('status').filter({hasText:'Номер скопирован'}).waitFor();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'+12025550142');
   }
  }
  console.log(width+' px: contact variants and clipboard passed');await page.close();
 }
} finally {await browser.close();}
