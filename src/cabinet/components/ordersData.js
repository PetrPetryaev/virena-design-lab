import {addressLine} from './addressBook.js';
import {currentCellId,exampleRecipient,orderCell} from './commerceData.js';
import {demoPrices,linePoints} from '../../storePrices.js';
import {formatUserTime} from '../../userTime.js';
// Synthetic demonstration purchases. Prices, BV, payments and addresses are not production data.
export const ORDER_AS_OF='2026-11-06';
const item=(id,productId,name,quantity,unitCents,bv,extra={})=>({id,productId,name,description:'Покупка',quantity,unitCents,discountCents:0,bv,...extra});
export const returnedQuantity=line=>line.returnedAt?(line.returnedQuantity??line.quantity):0;
export function orderTotals(order){
 const goodsCents=order.items.reduce((s,i)=>s+i.quantity*i.unitCents,0);
 const discountCents=order.items.reduce((s,i)=>s+i.discountCents,0);
 const bv=order.items.reduce((s,i)=>s+i.bv,0);
 const refunded=order.items.filter(i=>i.returnedAt);
 const refundCents=refunded.reduce((s,i)=>s+Math.round((i.quantity*i.unitCents-i.discountCents)*returnedQuantity(i)/i.quantity),0);
 const refundBV=refunded.reduce((s,i)=>s+i.bv*returnedQuantity(i)/i.quantity,0);
 return {goodsCents,discountCents,paidCents:goodsCents-discountCents+order.deliveryCents+order.taxCents,bv,refundCents,refundBV,netGoodsCents:goodsCents-discountCents-refundCents,netBV:bv-refundBV};
}
const catalogItem=(id,productId,name,quantity,extra={})=>{
 const price=demoPrices[productId]*100;
 const discount=extra.discountCents??0;
 const points=linePoints({productId,quantity});
 return item(id,productId,name,quantity,price,points*(quantity*price-discount)/(quantity*price),extra);
};
const delivery={method:'Курьерская доставка',deliveredAt:'2026-11-09T15:00:00+03:00',recipient:'Анна Соколова',address:'Германия, Берлин, Musterstraße 1, кв. 8, 10115'};
function make(id,date,status,partnerLabel,items,{splitPayments=[],...extra}={}){
 const order={id,date,status,partnerLabel,items,deliveryCents:0,taxCents:0,receiptId:id,...extra};
 if(!order.payments){
  const rest=orderTotals(order).paidCents-splitPayments.reduce((sum,payment)=>sum+payment.amountCents,0);
  order.payments=[{label:'Банковская карта •• 4242',amountCents:rest},...splitPayments];
 }
 return order;
}
const base=[
 make('100245','2026-11-06T10:35:00+03:00','paid','Статус Стандарт',[
 catalogItem('1','expert','Virena Expert',1,{description:'Устройство · белый',discountCents:10000}),
 catalogItem('2','bio-life','BioLife',2,{description:'Питание · 30 саше'}),
 catalogItem('3','balance','Balance',1,{description:'Прибор Virena · базовый комплект'}),
 catalogItem('4','beauty','Beauty',1,{description:'Прибор Virena · базовый комплект'}),
 item('5',null,'Подарок: дорожная косметичка',1,0,0,{gift:true,description:'Подарок к заказу'})
 ],{deliveryCents:1200,taxCents:0,delivery,splitPayments:[{label:'Банковская карта •• 5555',amountCents:50000}]}),
 make('100244','2026-11-04T09:10:00+03:00','paid','',[
 catalogItem('1','pulse','Virena Pulse · месяц',1,{description:'Подписка · 04.11–03.12.2026'})
 ]),
 make('100231','2026-10-28T16:45:00+03:00','partial','',[
 catalogItem('1','bio-life','BioLife',2,{returnedAt:'2026-11-03T14:00:00+03:00',returnedQuantity:1,description:'Питание · 30 саше'}),
 catalogItem('2','balance','Balance',1,{description:'Прибор Virena · базовый комплект',discountCents:4000})
 ],{deliveryCents:900,delivery:{...delivery,deliveredAt:'2026-10-30T12:00:00+03:00'},splitPayments:[{label:'Балансовый счёт',amountCents:10000},{label:'Оплата бонусным счётом',amountCents:3000}],
 refunds:[{label:'На банковскую карту',amountCents:demoPrices['bio-life']*100-5000},{label:'На балансовый счёт',amountCents:2000},{label:'На бонусный счёт',amountCents:3000}]}),
 make('100198','2026-09-15T12:20:00+03:00','cancelled','',[
 catalogItem('1','beauty','Beauty',1,{bv:0,description:'Прибор Virena · базовый комплект'})
 ],{payments:[]}),
 make('98007','2025-12-01T11:05:00+03:00','returned','Статус пересчитан возвратом',[
 catalogItem('1','expert','Virena Expert',1,{returnedAt:'2025-12-10T15:00:00+03:00',description:'Устройство · белый'})
 ],{delivery:{...delivery,deliveredAt:'2025-12-03T12:00:00+03:00'},payments:[{label:'Банковская карта',amountCents:170000},{label:'Оплата бонусным счётом',amountCents:10000}],
 retainedCents:2000,companyBonusCents:10000,refunds:[{label:'На банковскую карту',amountCents:168000}]}),
 make('97001','2025-06-18T18:00:00+03:00','paid','',[
 catalogItem('1','bio-life','BioLife',1,{description:'Питание · 30 саше'})
 ],{deliveryCents:700,delivery:{...delivery,method:'Самовывоз',address:'Шоу-рум · Берлин',deliveredAt:'2025-06-20T14:00:00+03:00'}})
];
const giftOrder=make('746001','2026-10-12T10:00:00+03:00','gift-address','',[
 item('1','bio-life','BioLife',1,0,0,{gift:true,description:'Подарок к акции'})
],{gift:true,payments:[]});
const giftAddressKey='virena:VR-100024:gift-address:'+giftOrder.id;
export function saveGiftDelivery(address,persist=true){
 const delivery={method:'Курьерская доставка',recipient:address.recipient,address:addressLine(address),status:'Ожидает отправки'};
 if(persist)sessionStorage.setItem(giftAddressKey,JSON.stringify(delivery));
 return delivery;
}
function currentGift(){
 let delivery;
 try{delivery=JSON.parse(sessionStorage.getItem(giftAddressKey));}catch{}
 return delivery?.recipient&&delivery?.address?{...giftOrder,status:'gift-placed',delivery:{method:'Курьерская доставка',recipient:delivery.recipient,address:delivery.address,status:'Ожидает отправки'}}:giftOrder;
}
const unpaid=[
 make('737001','2026-11-06T12:15:00+03:00','awaiting','',[catalogItem('1','a-scan','A-Scan · год',1,{description:'Онлайн-сервис A-Scan'})],{payments:[]}),
 make('737002','2026-11-05T16:30:00+03:00','unavailable','',[catalogItem('1','beauty','Beauty',1,{bv:0})],{payments:[],reason:'Цена товара изменилась.'})
];
export const awaitsPayment=order=>order.status==='awaiting'||order.status==='unavailable';
export function ordersForCell(orders,cell){
 const main=!cell||cell.isMain||cell.role==='main';
 const viewer=cell?.id??orderCell().id;
 return orders.filter(order=>{
  if(order.cellId===viewer||order.payerCellId===viewer)return true;
  // Older purchases are stored in the signed-in account’s own session.
  return main&&!order.payerCellId;
 });
}

// Three receipts from the first-purchase scenario reviewed in TES-258.
export function partnerTriangleHistory(){
 const paymentGroupId='100287',payerCellId='3000115',date='2026-12-09T12:00:00Z';
 const activity=()=>item('activity',null,'Активность',1,12000,0,{noStatus:true,description:'Годовая активность'});
 return [
  ['100287','main','3000115',[activity(),catalogItem('bio-life','bio-life','BioLife',2),catalogItem('biocard','biocard','BioCard · месяц',1)]],
  ['100288','left','3000123',[activity()]],
  ['100289','right','3000124',[activity()]],
 ].map(([id,cellRole,cellId,items])=>make(id,date,'paid','',items,{
  cellId,cellRole,payerCellId,paymentGroupId,receiptId:null,recipient:{id:cellId},
  ...(cellRole==='main'?{deliveryCents:2000,delivery:{method:'Доставка',address:'Болгария'}}:{}),
 }));
}
// The local account keeps each removed order across visits within this browser tab.
const removalKey=id=>'virena:VR-100024:removed-order:'+id;
export function isOrderRemoved(id){
 try{return sessionStorage.getItem(removalKey(id))==='1';}catch{return false;}
}
export function removeUnpaidOrder(order){
 if(!awaitsPayment(order))return false;
 sessionStorage.setItem(removalKey(order.id),'1');
 return true;
}
const clone=value=>JSON.parse(JSON.stringify(value));
export function readSessionOrders(raw){
 const orders=JSON.parse(raw??'[]');
 return Array.isArray(orders)?orders.filter(order=>
  order?.demo===true&&(['demo','paid','pending'].includes(order.status)||(order.paymentGroupId&&['awaiting','unavailable'].includes(order.status)))&&typeof order.id==='string'&&/^\d+$/.test(order.id)&&
  Number.isSafeInteger(Number(order.id))&&Number(order.id)>=300001&&Number.isFinite(Date.parse(order.date))&&Array.isArray(order.payments)&&
  Number.isSafeInteger(order.deliveryCents)&&Number.isSafeInteger(order.taxCents)&&
  typeof order.quote?.physical==='boolean'&&['goodsCents','deliveryCents','taxCents','bonusCents','payableCents'].every(key=>Number.isSafeInteger(order.quote[key]))&&
  Array.isArray(order.items)&&order.items.length>0&&order.items.every(item=>
   typeof item?.name==='string'&&[item.quantity,item.unitCents,item.discountCents].every(Number.isSafeInteger)&&Number.isFinite(item.bv)&&item.bv>=0)).map(order=>({
   ...order,
   items:order.items.map(item=>item.productId==='pulse-topup'?{...item,productId:null,name:'Архивная операция',description:'',bv:0,noStatus:true}:item),
   ...(order.cellId?{cellId:currentCellId(order.cellId)}:{}),
   ...(order.recipient?.id?{recipient:{...order.recipient,id:currentCellId(order.recipient.id)}}:{}),
  })):[];
}
export function ordersFor(scenario='ready',marketplace=false,review=false){
 if(scenario==='refund')return clone(base.filter(order=>order.status==='partial'||order.status==='returned'));
 if(scenario==='triangle')return partnerTriangleHistory();
 if(scenario==='on-behalf-recipient')return [{...clone(base[0]),id:'746011',receiptId:null,recipient:orderCell()}];
 if(scenario==='special')return [make('746010','2026-11-05T10:00:00+03:00','paid','',[
  item('1',null,'Активность',1,12000,0,{noStatus:true,description:'Годовая активность'}),
  item('2',null,'Пополнение балансового счёта',1,5000,0,{description:'Операция по счёту'}),
  catalogItem('3','biocard','BioCard · месяц',2,{description:'Подписка на два месяца'}),
  catalogItem('4','pulse','Virena Pulse · месяц',1,{description:'Подписка на месяц'})
 ])];
 if(scenario==='on-behalf')return [{...clone(base[0]),id:'746011',receiptId:null,recipient:exampleRecipient}];

 if(scenario==='gift')return clone([review?giftOrder:currentGift()]);
 if(scenario==='cancelled')return clone(base.filter(order=>order.status==='cancelled'));
 if(scenario==='unpaid')return clone(unpaid);
 if(scenario==='empty')return [];
 if(scenario==='single')return clone(base.slice(0,1));
 if(scenario==='many')return Array.from({length:25},(_,i)=>{const o=clone(base[i%base.length]);o.id=String(200025-i);o.receiptId=o.id;o.date=`2026-${i<6?'11':'10'}-${String(i<6?6-i:31-(i-6)).padStart(2,'0')}T10:00:00+03:00`;for(const line of o.items)if(line.returnedAt)line.returnedAt=o.date;return o;});
 if(scenario==='long'){const o=clone(base[0]);o.id='100246';o.receiptId=o.id;o.items[0].name='Virena Expert · профессиональный комплект для домашнего использования с расширенным набором аксессуаров';o.items[0].description='комплект устройства с дополнительными принадлежностями, инструкция и защитный футляр';o.delivery.recipient='Александра Константиновна Соколова';o.delivery.address='Германия, Берлин, Straße des Siebzehnten Juni 123, корпус 4, квартира 567, 10623';return [o,...clone(base.slice(1))];}
 return clone([...(marketplace?unpaid:[]),...base,review?giftOrder:currentGift()]);
}
// Filters use the same business day as the order timestamp.
const businessDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
export function periodOrders(orders,period='all',range={}){
 const year=Number(ORDER_AS_OF.slice(0,4));
 const from=period==='year'?`${year}-01-01`:period==='previous'?`${year-1}-01-01`:period==='custom'?(range.from||range.start||'0000-01-01'):'0000-01-01';
 const to=period==='year'?`${year}-12-31`:period==='previous'?`${year-1}-12-31`:period==='custom'?(range.to||range.end||'9999-12-31'):'9999-12-31';
 return orders.filter(order=>{const day=businessDay.format(new Date(order.date));return day>=from&&day<=to;});
}
export function filterOrders(orders,{query='',status='all'}={}){
 const needle=query.trim().toLocaleLowerCase('ru-RU');
 return orders.filter(o=>(status==='all'||(status==='refund'?['partial','returned'].includes(o.status):o.status===status))&&(!needle||[o.id,...o.items.map(i=>i.name)].join(' ').toLocaleLowerCase('ru-RU').includes(needle)));
}
export function summarizeOrders(orders){return orders.filter(o=>!o.demo&&['paid','partial','returned'].includes(o.status)).reduce((s,o)=>{const t=orderTotals(o);return {count:s.count+(o.items.some(i=>returnedQuantity(i)<i.quantity)?1:0),goodsCents:s.goodsCents+t.netGoodsCents,bv:s.bv+t.netBV};},{count:0,goodsCents:0,bv:0});}
export const orderDate=iso=>formatUserTime(iso,{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})+' GMT+3';
