import {previousScreens,todoStates} from './todo.js';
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
export function statesFor(issue, flow) {
 if(issue.id==='TES-744' && flow==='finance'){
  const finance=(id,label,params={})=>({id,label,url:'?'+new URLSearchParams({tab:'cabinet',page:'finances',...params})});
  const identity=cabinet({id:'TES-733'});
  const steps=[
   finance('overview','Посмотреть остатки и начисления'),
   finance('october','Сверить ближайшую выплату и расчёт бинара',{financeScenario:'october-close'}),
   finance('status','Посмотреть влияние возврата на статус',{financeScenario:'status-return'}),
   finance('accounts','Раскрыть операцию и выгрузить выборку',{financeView:'history',financeScenario:'account-history'}),
   finance('points','Посмотреть закрытие циклов и сгорание баллов',{financeView:'history',financeTab:'points'}),
   finance('transfer','Перевести средства участнику',{financeScenario:'review-transfer'}),
   ...['before-withdrawal','verification-documents','verification-rejected','verification-retry','verification-approved'].map(id=>identity.find(state=>state.id===id)),
   finance('withdraw','Оформить заявку на вывод',{financeScenario:'review-withdraw',intent:'withdraw'}),
   finance('recall','Отозвать принятую заявку',{financeView:'history',financeTab:'requests',financeScenario:'request-accepted'}),
   finance('locked','Проверить ограничение после пяти попыток',{financeScenario:'password-locked'}),
   finance('debt','Проверить действия при задолженности',{financeScenario:'debt'}),
   finance('client','Проверить доступные клиенту счета',{member:'client'}),
  ];
  return steps.map((step,index)=>({...step,label:(index+1)+'/'+steps.length+' · '+step.label}));
 }
 const id=Number(issue.id.slice(4));
 const previous=previousScreens[id];
 const states=[...(todoStates[id]||[]),...issueStates(previous?{id:'TES-'+previous}:issue)];
 if([261,343,479,739,744,788].includes(id)){
  const identity=cabinet({id:'TES-733'}).map(state=>({...state,section:'Проверка личности перед выводом'}));
  const identityUrls=new Set(identity.map(state=>state.url));
  return [...states.filter(state=>!identityUrls.has(state.url)),...identity];
 }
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
