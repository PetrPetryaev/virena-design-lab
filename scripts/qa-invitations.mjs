import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const url=new URL(process.env.TEST_URL||'http://127.0.0.1:5187/');
url.searchParams.set('tab','cabinet');
url.searchParams.set('page','invitations');
url.searchParams.set('inviteReview','1');
const browser=await chromium.launch({channel:'chrome'});
const out='temp-outputs/invitations';
await mkdir(out,{recursive:true});
try {
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},reducedMotion:'reduce'});
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(5000);
  await p.clock.setFixedTime(new Date('2026-11-05T12:00:00+03:00'));
  p.on('pageerror',e=>errors.push(e.message));
  const btn=(root,name)=>root.getByRole('button',{name,exact:true});
  const rows=p.locator('#invitations-results .ds-table-row').filter({has:p.locator('.member-table-person')});
  const person=login=>rows.and(p.locator('[data-row-key='+JSON.stringify(login)+']')).locator('.member-table-person');
  const card=p.getByRole('dialog').filter({hasText:'Карточка приглашённого'});
  const close=async dialog=>{await btn(dialog,dialog===card?'Закрыть информацию об участнике':'Закрыть окно').click();await dialog.waitFor({state:'hidden'});};
  const tabs=p.getByRole('tablist',{name:'Этапы приглашения'});
  const setCase=async(label,value)=>{
   const settings=btn(p,'Настройки витрины');
   await settings.click();
   await p.getByLabel(label,{exact:true}).selectOption(value);
   await settings.click();
  };
  const scenario=value=>setCase('Состояние приглашений',value);
  const owner=value=>setCase('Владелец приглашений',value);
  await p.goto(url.href);await rows.first().waitFor();
  assert.equal(await tabs.getByRole('tab').count(),12);
  assert.equal(await rows.count(),17);
  assert.equal(await p.locator('#invitations-tab-all .segmented-count').innerText(),'17');
  await p.locator('#invitations-tab-attention').click();assert.equal(await rows.count(),7);
  assert.match(await rows.first().innerText(),/Ирина Васильева/);
  const reasons=await rows.locator('[data-column=status] .inv-attention-title').allTextContents();
  assert.equal(reasons.length,7);assert.ok(reasons.every(Boolean));assert.equal(reasons[0],'Ожидается первая оплата');
  await person('irina_demo').click();assert.match(await card.innerText(),/Удалится через 2 дн/);await btn(card,'Напомнить').click();
  const reminder=p.getByRole('dialog',{name:'Напомнить от компании',exact:true});
  await btn(reminder,'Просмотреть').click();
  const preview=p.getByRole('dialog',{name:'Текст напоминания'});assert.match(await preview.innerText(),/Письмо не отправляется/);
  await close(preview);assert.ok(await btn(card,'Напомнить').isEnabled());await close(card);
  await person('pavel_demo').click();assert.ok(await card.getByRole('button',{name:/^Отправлено/}).isDisabled());
  assert.match(await card.innerText(),/Следующее напоминание/);await close(card);
  await p.locator('#invitations-tab-all').click();
  await btn(p,'Найти приглашённого').click();const search=p.getByRole('searchbox',{name:'Найти приглашённого'});
  await search.fill('anna_m');assert.equal(await rows.count(),1);
  await person('anna_m').click();const note=card.getByLabel('Личная заметка');
  await note.fill('Проверочная заметка');await note.press('Tab');await close(card);
  await person('anna_m').click();assert.equal(await note.inputValue(),'Проверочная заметка');
  await btn(card,'Показать в дереве').click();await p.locator('.genealogy-root').waitFor();
  assert.match(await p.locator('.genealogy-root').innerText(),/anna_m/);
  await btn(p,'В таблицу').click();await person('anna_m').waitFor();assert.equal(await search.inputValue(),'anna_m');
  await search.fill('');await search.press('Escape');
  await btn(p,'Фильтры').click();const filters=p.getByRole('dialog',{name:'Фильтры приглашений'});
  if(url.searchParams.get('gumloop')==='1'){
   await btn(filters,'Состояние').click();
   const option=filters.getByRole('checkbox',{name:'Состояние: Деактивирован',exact:true});
   assert.ok(await option.isVisible());
   await option.check();
   const values=filters.getByRole('searchbox',{name:'Поиск значений: Состояние',exact:true});
   await values.fill('нет такого состояния');
   assert.equal(await option.count(),0);
   await values.press('Escape');
   assert.equal(await values.inputValue(),'');
   assert.ok(await option.isChecked());
   await option.uncheck();
  }
  for(const [group,value] of [['Нога','Левая нога'],['Статус','Профи']]){
   await btn(filters,group).click();
   await filters.getByRole('checkbox',{name:group+': '+value,exact:true}).click();
  }
  await btn(filters,'Показать результаты · 2').click();assert.equal(await rows.count(),2);
  await btn(p,'Сбросить фильтры').click();
  for(const value of ['newcomer','client','deactivated']){
   await owner(value);assert.equal(await rows.count(),0);await p.getByRole('heading',{name:'Нужна активность'}).waitFor();
  }
  for(const [value,title] of [['partner-no-package','У вас пока нет статуса'],['grace','Продлите активность'],['frozen','Аккаунт заморожен']]){
   await owner(value);assert.ok((await p.locator('.inv-shared-banner').innerText()).includes(title));
   if(value==='frozen')assert.ok(await btn(p,'Пригласить').isDisabled());
  }
  await owner('partner');
  await scenario('error');await p.getByRole('alert').waitFor();await btn(p,'Обновить').click();assert.equal(await rows.count(),17);
  await scenario('loading');await p.locator('.cab-main.has-page-skeleton[aria-busy=true] .page-skeleton-layer').waitFor();
  await scenario('empty');await p.getByRole('heading',{name:'Пока нет лично приглашённых'}).waitFor();
  await scenario('single');assert.equal(await rows.count(),1);
  await scenario('deleted');await person('irina_demo').click();await btn(card,'Обновить список').click();assert.equal(await rows.count(),16);
  await scenario('action-error');await person('denis_demo').click();await btn(card,'Напомнить').click();await btn(reminder,'Просмотреть').click();
  await btn(preview,'Зафиксировать напоминание').click();
  assert.match(await preview.getByRole('alert').innerText(),/Не удалось/);await close(preview);await close(card);
  await scenario('long');assert.ok(await p.locator('.cab-main').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await rows.first().locator('.member-table-person').click();assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.screenshot({path:out+'/drawer-'+width+'.png'});await close(card);
  await scenario('ready');await p.screenshot({path:out+'/list-'+width+'.png'});
  await scenario('many');if(width===390){await p.locator('.inv-pagination').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelectorAll('.member-table-person').length>25);}else{assert.equal(await rows.count(),25);await btn(p,'Следующая страница').click();assert.equal(await rows.count(),25);}
  assert.deepEqual(errors,[]);console.log('PASS TES-342',width);await context.close();
 }
} finally {await browser.close();}
