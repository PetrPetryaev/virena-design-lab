import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=new URL(process.env.TEST_URL||'https://petrpetryaev.github.io/virena-design-lab/');
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.stack||error.message));
  const button=name=>page.getByRole('button',{name,exact:true});
  const open=route=>page.goto(new URL(route,base).href);
  const urlMatches=(key,value)=>page.waitForURL(url=>url.searchParams.get(key)===value);
  const signIn=async()=>{
   await open('auth/login/');
   await page.locator('.auth-form[aria-busy=false]').waitFor();
   await page.getByLabel('Email, телефон или логин',{exact:true}).fill('reviewer@example.test');
   await page.getByLabel('Пароль',{exact:true}).fill('Review2027');
   await button('Войти').click();
  };
  await signIn();
  if(process.env.CHECK_HANDOFF==='1'){
   await page.waitForURL('**/auth/complete/');
   await page.getByRole('heading',{name:'Вход выполнен'}).waitFor();
  }else{
   await urlMatches('page','overview');
   await page.locator('.overview[data-member=partner]').waitFor();
  }
  if(process.env.CHECK_HANDOFF==='1')await open('?tab=cabinet&page=overview&member=partner');
  const overview=page.locator('.overview[data-member=partner]');
  await overview.getByText('Александра Соколова',{exact:true}).waitFor();
  await overview.getByRole('link',{name:'Александра Соколова',exact:true}).click();
  await urlMatches('page','profile');
  const tabs=page.getByRole('tablist',{name:'Разделы профиля'});
  const tab=name=>tabs.getByRole('tab',{name,exact:true});
  for(const name of ['Личные данные','Контакты','Безопасность','Реквизиты','Наследник','Настройки']){
   await tab(name).click();
   assert.equal(await tab(name).getAttribute('aria-selected'),'true');
  }
  await tab('Личные данные').click();
  await page.getByLabel('Логин *',{exact:true}).fill('review-user');
  await tab('Контакты').click();
  const unsaved=page.getByRole('dialog');
  await unsaved.getByRole('heading',{name:'Сохранить изменения?'}).waitFor();
  await unsaved.getByRole('button',{name:'Не сохранять'}).click();
  assert.equal(await tab('Контакты').getAttribute('aria-selected'),'true');
  assert.equal(await button('Изменить телефон').count(),0);
  assert.equal(await button('Изменить email').count(),0);
  if(width===390)await button('Открыть меню').click();
  await page.getByRole('navigation',{name:'Основная навигация'}).getByText('Бинарное дерево',{exact:true}).click();
  await urlMatches('page','genealogy');
  const root=page.locator('.genealogy-root');
  const rootLogin='.genealogy-root .genealogy-identity span';
  const initial=await page.locator(rootLogin).first().innerText();
  await root.getByRole('button',{name:/Подробная информация:|Информация об участнике/}).click();
  await page.getByRole('dialog').waitFor();
  await button('Закрыть информацию об участнике').click();
  if(width===390)await page.getByRole('navigation',{name:'Ветви выбранной ячейки'}).getByRole('button',{name:/Левая ветвь/}).click();
  else await button('Внизу слева').click();
  await page.waitForFunction(({selector,initial})=>{
   const current=document.querySelector(selector)?.textContent;
   return current&&current!==initial;
  },{selector:rootLogin,initial});
  if(process.env.CHECK_HANDOFF!=='1'){
   for(const [label,route,heading] of [
    ['Перейти в магазин','shop',null],
    ['Оплатить активность','shop','Годовая активность'],
   ]){
    await open('auth/welcome/');
    await page.locator('.auth-form[aria-busy=false]').waitFor();
    await button(label).click();
    await urlMatches('page',route);
    if(heading)await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    else{
     await page.waitForURL(url=>url.searchParams.get('tab')==='store');
     await page.getByRole('heading',{name:'Все продукты',exact:true}).waitFor();
    }
   }
   await signIn();
   await urlMatches('page','overview');
   await page.locator('.overview[data-member=partner]').waitFor();
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+' px: '+(process.env.CHECK_HANDOFF==='1'?'auth handoff, profile and tree':'login → overview → profile → tree, welcome CTA and repeat login'));
 }
}finally{
 await browser.close();
}
