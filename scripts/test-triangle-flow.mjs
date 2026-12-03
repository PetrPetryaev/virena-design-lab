import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
const base=process.env.VIRENA_QA_URL||'http://127.0.0.1:5191/';
const start=base+'?tab=cabinet&page=triangle&member=partner&triangleScenario=no-triangle-free';
const button=(page,name)=>page.getByRole('button',{name,exact:true});
try {
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(12000);
  console.log(`Starting ${width}px`);
  await page.goto(start);
  await button(page,'Перейти к первой покупке').click();
  console.log('Cart');
  await page.getByLabel('Строю треугольник').check();
  for(const [role,label] of [['left','левую'],['right','правую']]){
   if(width===390)await page.locator('.triangle-cart-tabs').getByRole('tab',{name:new RegExp(role==='left'?'Левая':'Правая')}).click();
   await page.locator('#triangle-cart-'+role).getByRole('button',{name:'+ Добавить товар'}).click();
   const picker=page.getByRole('dialog',{name:`Добавить в ${label} ячейку`});
   await picker.getByRole('button',{name:'Добавить: A-Scan'}).click();
   await picker.getByRole('button',{name:'Готово'}).click();
  }
  console.log('Products selected');
  await button(page,'Перейти к оформлению').click();
  await button(page,'Применить').click();
  await page.getByRole('radio',{name:/Банковская карта/}).check();
  await button(page,'Перейти к оплате').click();
  await button(page,'Заполнить тестовой картой').click();
  await page.getByRole('checkbox',{name:'Я принимаю условия продажи'}).check();
  await page.getByRole('button',{name:/^Оплатить /}).click();
  await page.getByRole('heading',{name:'Оплата прошла'}).waitFor();
  console.log('Paid');
  const saved=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('virena-checkout-orders:triangle:no-triangle-free')));
  assert.equal(saved.length,3);
  assert.deepEqual(saved.map(order=>order.cellRole).sort(),['left','main','right']);
  assert.equal(new Set(saved.map(order=>order.paymentGroupId)).size,1);
  assert.equal(new Set(saved.map(order=>order.cellId)).size,3);
  for(const order of saved)assert.equal(order.quote.goodsCents,order.cellRole==='main'?1900:13900);
  assert.equal(saved.reduce((sum,order)=>sum+order.quote.goodsCents,0),29700);
  await page.reload();
  await page.getByRole('heading',{name:'Оплата прошла'}).waitFor();
  assert.equal(await page.locator('.checkout-receipt').count(),3);
  await button(page,'Мои покупки').click();
  for(const order of saved)await page.getByRole('button',{name:'Открыть заказ '+order.id}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await page.goto(start);
  const left=saved.find(order=>order.cellRole==='left');
  await button(page,`Перейти в ячейку ${left.recipient.login}`).click();
  if(width===390)await button(page,'Открыть меню').click();
  await page.getByRole('button',{name:'Мои покупки',exact:true}).first().click();
  await page.getByRole('button',{name:'Открыть заказ '+left.id}).waitFor();
  for(const order of saved.filter(order=>order.cellRole!=='left'))assert.equal(await page.getByRole('button',{name:'Открыть заказ '+order.id}).count(),0);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log(`PASS triangle purchase ${width}px`);
 }
} finally { await browser.close(); }
