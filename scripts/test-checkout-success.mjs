import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
const base=process.env.VIRENA_QA_URL||'http://127.0.0.1:5174/';
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(12000);
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const button=(name,region=page)=>region.getByRole('button',{name,exact:true});
const dialog=id=>page.getByRole('dialog',{name:'Заказ № '+id});
async function confirmOrder(physical=false,scenario='payment-paid'){
 await page.goto(base+'?tab=store&page=checkout&checkoutScenario='+scenario);
 const apply=()=>button('Применить',page.locator('.checkout-stage-actions')).click();
 await apply();
 if(physical){
  await page.getByRole('tab',{name:'Забрать в шоу-руме'}).click();
  await page.getByRole('radio',{name:/Садовая/}).click();
  await apply();
 }
 await page.getByRole('radio',{name:/Банковская карта/}).check();
 await button('Перейти к оплате',page.locator('.checkout-stage-actions')).click();
 await button('Заполнить тестовой картой').click();
 await page.getByRole('checkbox',{name:'Я принимаю условия продажи'}).check();
 await page.getByRole('button',{name:/^Оплатить /}).click();
 const heading=page.getByRole('heading',{name:scenario==='payment-pending'?'Ожидаем подтверждения оплаты':'Оплата прошла'});
 await heading.waitFor();
 return (await page.getByText(/^Заказ № \d+$/).textContent()).match(/\d+$/)[0];
}

try{
 const first=await confirmOrder();
 const firstConfirmation=page.url();
 await page.reload();
 await page.getByText('Заказ № '+first,{exact:true}).waitFor();
 await page.getByRole('heading',{name:'Оплата прошла'}).waitFor();
 await page.getByText('Программное обеспечение · доставка не нужна',{exact:true}).waitFor();
 await page.getByRole('heading',{name:'Аккаунт получателя'}).waitFor();
 const firstTotal=await page.locator('.checkout-subtotal dd').innerText();
 assert.ok(await page.locator('.checkout-success-products li img').count()>0);
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('virena-checkout-cart')).length),0);
 await button('Мои покупки').click();
 const firstPurchases=page.url();
 await dialog(first).waitFor();
 await page.reload();
 await dialog(first).getByText('Оплачен',{exact:true}).waitFor();
 assert.equal(await dialog(first).locator('.order-total dd').innerText(),firstTotal);
 await page.keyboard.press('Escape');
 await dialog(first).waitFor({state:'hidden'});
 assert.equal(new URL(page.url()).searchParams.has('intent'),false);

 await page.setViewportSize({width:320,height:900});
 await page.goto(base+'?tab=store&page=shop&product=expert');
 await page.locator('.store-purchase-area').getByRole('button',{name:'В корзину: Expert',exact:true}).click();
 await page.locator('.store-purchase-area').getByRole('group',{name:'Количество Expert',exact:true}).waitFor();
 const second=await confirmOrder(true);
 const secondConfirmation=page.url();
 await page.locator('.checkout-receipt').getByText(/Садовая/).waitFor();
 assert.notEqual(second,first);
 assert.ok(await page.locator('.checkout-confirmation').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await button('Мои покупки').click();
 await dialog(second).getByText(/Садовая/).waitFor();
 await page.keyboard.press('Escape');
 await dialog(second).waitFor({state:'hidden'});
 await button('Открыть заказ '+first).waitFor();
 await button('Открыть заказ '+second).waitFor();
 await page.goto(base+'?tab=store&page=shop');
 await button('Меню профиля').click();
 await page.getByRole('menuitem',{name:'Мои покупки'}).click();
 await button('Открыть заказ '+second).waitFor();

 await page.goto(firstPurchases);
 await dialog(first).waitFor();
 await page.goto(firstConfirmation);
 await page.getByText('Заказ № '+first,{exact:true}).waitFor();
 await page.goto(base+'?tab=store&page=confirmation&intent=order:909090');
 await page.getByRole('heading',{name:'Нет подтверждённого заказа'}).waitFor();
 await page.evaluate(()=>sessionStorage.setItem('virena-checkout-cart',JSON.stringify([{productId:'a-scan',quantity:1}])));
 const pendingId=await confirmOrder(false,'payment-pending');
 const pendingHeading=page.getByRole('heading',{name:'Ожидаем подтверждения оплаты'});
 await page.reload();
 await pendingHeading.waitFor();
 await button('Мои покупки').click();
 await dialog(pendingId).getByText('В обработке',{exact:true}).waitFor();
 await button('Статус оплаты',dialog(pendingId)).click();
 await pendingHeading.waitFor();
 await page.goto(base+'?tab=store&page=checkout');
 await pendingHeading.waitFor();
 assert.equal(await page.getByRole('button',{name:'Перейти к оплате'}).count(),0);
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('virena-checkout-orders')).length),3);
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('virena-checkout-cart')).length),1);

 await page.goto(secondConfirmation);
 await button('Меню профиля').click();
 await page.getByRole('menuitem',{name:'Выйти'}).click();
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('virena-checkout-orders')),null);
 await page.goto(firstConfirmation);
 await page.getByRole('heading',{name:'Нет подтверждённого заказа'}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS two unique orders, refresh and direct links, drawer dismissal, mobile geometry, missing order and sign-out cleanup.');
}finally{await browser.close();}
