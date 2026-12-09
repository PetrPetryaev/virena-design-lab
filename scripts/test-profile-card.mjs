import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.TEST_URL||'http://127.0.0.1:5174/';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('?tab=components&component='+encodeURIComponent('Virena / Profile section'),base).href);
  const card=page.locator('.application-catalog .profile-card');
  await card.locator('header').getByRole('heading',{name:'Личные данные',exact:true}).waitFor();
  await card.locator('footer').getByRole('button',{name:'Сохранить',exact:true}).waitFor();
  const gaps=await card.evaluate(node=>{
   const header=node.querySelector('header').getBoundingClientRect();
   const body=node.querySelector(':scope > p').getBoundingClientRect();
   const footer=node.querySelector('footer').getBoundingClientRect();
   return {body:body.top-header.bottom,footer:footer.top-body.bottom};
  });
  assert.equal(gaps.body,20);
  assert.equal(gaps.footer,16);

  await page.goto(new URL('?tab=cabinet&page=profile&member=partner&profileTab=personal&gumloop=1',base).href);
  await page.getByRole('button',{name:'Изменить фото',exact:true}).click();
  const menu=page.locator('.profile-avatar-edit').getByRole('menu');
  await menu.getByRole('button',{name:'Загрузить фото',exact:true}).waitFor();
  await menu.getByRole('button',{name:'Удалить фото',exact:true}).waitFor();

  await page.goto(new URL('?tab=store&page=account-data',base).href);
  const personal=page.locator('#store-account-panel .profile-card').filter({has:page.getByRole('heading',{name:'Личные данные',exact:true})});
  await personal.locator('header').waitFor();
  await personal.locator('footer').getByRole('button',{name:'Сохранить',exact:true}).waitFor();
  assert.equal(await personal.locator('footer').evaluate(node=>getComputedStyle(node).marginTop),'24px');

  await page.goto(new URL('?tab=store&page=account-contacts',base).href);
  await page.locator('.profile-contact-card > header').first().waitFor();
  await page.goto(new URL('?tab=cabinet&page=finances',base).href);
  const wallet=page.locator('.fd-wallet > header');
  await wallet.getByRole('heading',{name:'Доступно к выводу',exact:true}).waitFor();
  assert.equal(await wallet.locator('.profile-card-heading-actions').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS ProfileCard regions and consumers at '+width+'px');
  await page.close();
 }
}finally{
 await browser.close();
}
