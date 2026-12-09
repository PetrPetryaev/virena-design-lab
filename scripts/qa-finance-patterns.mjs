import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base=process.env.TEST_URL||'http://127.0.0.1:5174';
const url=view=>{const u=new URL(base);u.searchParams.set('tab','cabinet');u.searchParams.set('page','finances');u.searchParams.set('financeView',view);return u.href;};
// Evaluate the actual source expressions for states that fixtures cannot select directly.
const source=await readFile(new URL('../src/cabinet/components/FinanceIncome.jsx',import.meta.url),'utf8');
const expression=name=>source.match(new RegExp('const '+name+'=([^;]+);'))?.[1];
const tone=new Function('comparison','return '+expression('trendTone'));
const label=new Function('comparison','return '+expression('comparisonLabel'));
for(const [value,expectedTone,expectedLabel] of [[null,'','Нет данных для сравнения'],[0,'','Без изменений'],[12,'is-up','+12%'],[-8,'is-down','−8%']]){assert.equal(tone(value),expectedTone);assert.equal(label(value),expectedLabel);}
assert.match(source,/trendTone&&<Shared.Icon/);
assert.match(source,/comparison===0\?'finance-muted'/);
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try{
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url('history'));await page.getByRole('tab',{name:'Баллы',exact:true}).click();
  const rows=page.locator('#finance-history-results .ds-table-body>.ds-table-row');await rows.first().waitFor();const initialRows=await rows.count();assert.ok(initialRows>0);
  await page.getByRole('button',{name:'Фильтры',exact:true}).click();
  await page.getByRole('combobox',{name:'Нога',exact:true}).click();await page.getByRole('option',{name:'Правая нога',exact:true}).click();
  await page.getByRole('checkbox',{name:'Сгорает за 30 дней',exact:true}).click();await page.getByRole('button',{name:'Показать результаты',exact:true}).click();
  await page.getByRole('heading',{name:'Баллов по этим условиям нет',exact:true}).waitFor();assert.equal(await rows.count(),0);
  await page.locator('#finance-history-results').getByRole('button',{name:'Сбросить фильтры',exact:true}).click();await rows.first().waitFor();assert.equal(await rows.count(),initialRows);
  assert.equal(await page.getByRole('button',{name:/^Фильтры ·/}).count(),0);
  await page.goto(url('overview'));
  const change=page.locator('.finance-income-change');await change.waitFor();assert.match(await change.innerText(),/[+−]\d+%/);
  await page.getByRole('tab',{name:'Всё',exact:true}).click();assert.equal(await change.count(),0);
  const status=page.locator('.fd-status-card');
  assert.match(await status.textContent(),/693\s*€\s*\/\s*103,95 балла/);
  const nextStatus=status.locator('.finance-metric-highlight');
  assert.match(await nextStatus.textContent(),/До статуса «Профи»407\s*€/);
  const upgrade=status.locator('details').filter({hasText:'Доплаты до более высоких статусов'});
  assert.equal(await upgrade.evaluate(el=>el.open),false);
  await upgrade.locator('summary').press('Enter');
  assert.equal(await upgrade.evaluate(el=>el.open),true);
  await upgrade.getByText('Подписка Virena Pulse не учитывается в сумме покупок для статуса.').waitFor();
  await upgrade.locator('summary').press('Space');assert.equal(await upgrade.evaluate(el=>el.open),false);
  await status.getByRole('button',{name:/Недополучено в октябре: .*166,05 балла/}).click();
  await page.getByRole('button',{name:/Срезано потолком/}).first().waitFor();
  await page.getByText('Срезано потолком засчёта',{exact:true}).waitFor();
  await page.goto(url('overview')+'&financeScenario=october-close');
  if(viewport.width<=768){
   const next=page.locator('.fd-next-payment');
   await next.waitFor();
   assert.match(await next.textContent(),/01\.11 станет доступно\s+1\s475\s*€/);
   await next.click();
  }
  await page.locator('.fd-pending-total-label').waitFor();
  assert.match(await page.locator('.fd-pending-total-label').textContent(),/1\s475,00\s*€/);
  const binary=page.locator('.fd-binary');
  const stats=binary.locator('details');
  assert.equal(await stats.evaluate(el=>el.open),false);
  await stats.locator('summary').click();
  await stats.getByText('за 27.10, выполнен 28.10 в 09:40 GMT+3',{exact:true}).waitFor();
  await stats.getByText('14',{exact:true}).waitFor();
  await page.getByRole('button',{name:'210 баллов левой ноги 01.12 сгорят'}).click();
  await page.getByText('partner_2',{exact:true}).waitFor();
  await page.goto(url('overview'));
  await page.getByRole('button',{name:'Заявка на вывод',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'Заявка на вывод',exact:true});await dialog.waitFor();
  // Padding belongs to the modal, not the backdrop.
  const box=await dialog.boundingBox();await page.mouse.click(box.x+box.width-5,box.y+box.height/2);assert.equal(await dialog.isVisible(),true);
  const point=box.y>1?{x:viewport.width/2,y:Math.max(0,box.y/2)}:box.x>1?{x:box.x/2,y:viewport.height/2}:null;
  assert.ok(point,'Modal must leave a backdrop area for outside-dismiss test');await page.mouse.click(point.x,point.y);await dialog.waitFor({state:'hidden'});
  // Reopen and verify explicit close too.
  await page.getByRole('button',{name:'Заявка на вывод',exact:true}).first().click();await dialog.getByRole('button',{name:'Закрыть окно',exact:true}).click();await dialog.waitFor({state:'hidden'});
  await page.locator('.fd-binary').scrollIntoViewIfNeeded();
  if(viewport.width===390){
   const sticky=page.locator('.finance-sticky');
   await sticky.getByRole('button',{name:'Заявка на вывод',exact:true}).click();
   await dialog.waitFor();
   assert.equal(await sticky.isVisible(),false);
  }else assert.equal(await page.locator('.finance-sticky').isVisible(),false);
  await page.goto(url('overview')+'&financeScenario=debt');
  const wallet=page.locator('.fd-wallet'),debt=wallet.locator('.fd-wallet-debt');
  await debt.getByText('Вывод недоступен, пока на счёте минус',{exact:true}).waitFor();
  assert.match(await debt.innerText(),/Текущая задолженность\s*[−-]54,00\s*€/);
  assert.match(await debt.innerText(),/Погашено в счёт задолженности\s*18,00\s*€/);
  assert.match(await wallet.getByTestId('available').textContent(),/0,00\s*€/);
  await wallet.getByRole('button',{name:'Реквизиты',exact:true}).waitFor();
  await wallet.getByRole('button',{name:'Пополнить. Балансовый счёт',exact:true}).waitFor();
  await wallet.getByRole('button',{name:'Пополнить. Счёт Virena Pulse',exact:true}).waitFor();
  assert.ok(await wallet.evaluate(el=>el.scrollWidth<=el.clientWidth));
  assert.equal(await page.getByRole('button',{name:'Заявка на вывод',exact:true}).count(),0);
  assert.equal(await page.getByRole('button',{name:'Перевод',exact:true}).count(),0);
  await page.goto(url('overview')+'&member=deactivated&financeScenario=account-history');
  await page.getByText('Счёт Virena Pulse',{exact:true}).waitFor();
  assert.equal(await page.getByText('Карта для автосписаний',{exact:true}).count(),0);
  await page.goto(url('overview')+'&member=frozen&financeScenario=verification');
  const banner=page.locator('.finances .inv-shared-banner');
  await banner.getByText(/Аккаунт заморожен с 04\.11/).waitFor();
  await page.goto(url('overview')+'&financeScenario=expiring');
  await banner.getByRole('button',{name:'Скрыть напоминание на 7 дней',exact:true}).click();
  await page.reload();
  await page.getByRole('button',{name:'Заявка на вывод',exact:true}).waitFor();
  assert.equal(await banner.count(),0);
  assert.deepEqual(errors,[]);results.push({viewport,pointsReset:true,withdrawInsideStable:true,withdrawOutsideDismiss:true,walletStates:true,errors});await page.close();
 }
 console.log(JSON.stringify({comparisonStates:4,results},null,2));
}finally{await browser.close();}
