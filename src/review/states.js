import cabinet from './cabinet.js';
import commerce from './commerce.js';

function issueStates(issue) {
 const urls=new Set();
 return [...cabinet(issue), ...commerce(issue)].filter(state=>{
  if(urls.has(state.url))return false;
  urls.add(state.url);
  return true;
 });
}

// Each checkpoint opens the same screen as its owning task.
export function statesFor(issue) {
 const states=issueStates(issue);
 if(issue.id!=='TES-737')return states;
 const checkout=commerce({id:'TES-765'});
 const partner=cabinet({id:'TES-745'});
 const checkpoints=[
  ['catalog','Сохранить товар сердечком','?tab=store&page=shop'],
  ['product','Изменить выбор на странице Balance','?tab=store&page=shop&product=balance'],
  ['wishlist','Открыть список, убрать товар и вернуть его','?tab=store&page=account-wishlist'],
  ['cart','Перенести товар из корзины в список желаний',checkout.find(s=>s.id==='cart-wishlist').url],
  ['address','Проверить адреса в профиле',states.find(s=>s.id==='addresses').url],
  ['delivery','Выбрать адрес при оформлении',checkout.find(s=>s.id==='address-book').url],
  ['orders','Открыть неоплаченный заказ',states.find(s=>s.id==='unpaid').url],
  ['payment','Перейти из истории к оплате',checkout.find(s=>s.id==='order-payment').url],
  ['gift','Указать адрес для подарка в БЦ',cabinet({id:'TES-746'}).find(s=>s.id==='gift').url],
  ['profile','Проверить вкладки профиля покупателя',states.find(s=>s.id==='data').url],
  ['partner','Проверить подтверждение телефона в БЦ',partner.find(s=>s.id==='verify-phone').url],
  ['deletion','Проверить отзыв заявки на удаление',partner.find(s=>s.id==='deletion-pending').url],
 ];
 return [...states,...checkpoints.map(([key,action,url],index)=>({
  id:'flow-'+key,section:'Связанные задачи · маршрут ревью',label:`${index+1}/${checkpoints.length} · ${action}`,url,
 }))];
}
