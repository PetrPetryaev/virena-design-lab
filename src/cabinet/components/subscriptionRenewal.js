import {isSubscription,subscriptionOffers} from '../../storePrices.js';

const titles={pulse:'Virena Pulse','a-scan':'A-Scan',biocard:'BioCard'};
const reviewScenarios=['subscriptions','subscriptions-renewed','subscriptions-not-renewed'];

function addPeriod(start,period,quantity){
 const end=new Date(start);
 if(period==='day'){
  end.setUTCDate(end.getUTCDate()+quantity);
 }else{
  const day=end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth()+quantity*(period==='year'?12:1));
  const lastDay=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();
  end.setUTCDate(Math.min(day,lastDay));
 }
 return end.getTime();
}

export function subscriptionsForCell(orders,cell,scenario,now=Date.now()){
 const subscriptions=new Map();
 const fixtures=reviewScenarios.includes(scenario)?[{
  status:'paid',date:new Date(now-86400000).toISOString(),cellId:cell.id,
  items:['pulse','a-scan','biocard'].map(productId=>({productId,quantity:1})),
 }]:[];
 for(const order of [...orders,...fixtures].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))){
  if(!['paid','partial'].includes(order.status))continue;
  const recipient=order.recipient?.id||order.cellId||(cell.isMain?cell.id:null);
  if(recipient!==cell.id)continue;
  const paidAt=Date.parse(order.date);
  if(!Number.isFinite(paidAt))continue;
  for(const item of order.items){
   if(!isSubscription(item.productId))continue;
   const quantity=item.quantity-(item.returnedAt?(item.returnedQuantity??item.quantity):0);
   if(!Number.isSafeInteger(quantity)||quantity<=0)continue;
   const {family,period}=subscriptionOffers[item.productId];
   const previous=subscriptions.get(family);
   const end=addPeriod(Math.max(paidAt,previous?.end??paidAt),period,quantity);
   if(Number.isFinite(end))subscriptions.set(family,{family,name:titles[family],sku:item.productId,end});
  }
 }
 return [...subscriptions.values()];
}

export function renewalRestriction({blocked,inheritance}){
 if(inheritance)return 'Автопродление приостановлено на время оформления наследства.';
 if(blocked)return 'Автопродление приостановлено из-за ограничений аккаунта.';
 return '';
}

// Review outcomes use isolated fixtures. The live result and account debits come from the billing service.
export function subscriptionRenewalEvent(scenario){
 const renewed=scenario==='subscriptions-renewed';
 if(!renewed&&scenario!=='subscriptions-not-renewed')return null;
 return {
  id:renewed?'subscription-renewed:pulse':'subscription-not-renewed:pulse',
  key:'system',target:'finances',instant:'2026-11-05T14:06:00+03:00',
  title:renewed?'Подписка продлена':'Подписка не продлена',
  description:renewed?'Virena Pulse · ещё месяц доступа.':'Virena Pulse · не удалось оплатить продление. Подписку можно продлить вручную.',
  enTitle:renewed?'Subscription renewed':'Subscription not renewed',
  enDescription:renewed?'Virena Pulse · one more month of access.':'Payment for Virena Pulse failed. You can renew the subscription manually.',
 };
}
