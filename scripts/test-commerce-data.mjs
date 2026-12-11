import {subscriptionsForCell,renewalRestriction} from '../src/cabinet/components/subscriptionRenewal.js';
import {partnerPackages,packageReward} from '../src/cabinet/components/packageData.js';
import {profileInitialData} from '../src/cabinet/components/profileData.js';
import {subscriptionOffers,demoPrices,linePoints,formatPoints} from '../src/storePrices.js';
import assert from 'node:assert/strict';
import {changeQuantity,goodsTotal,checkoutErrors,checkoutPayerCell,checkoutQuote,createDemoOrder,deliveryDates,deliveryMapAddress,emptyCheckout,exampleDeliverySlots,exampleShowrooms,fulfillmentDetails} from '../src/cabinet/components/commerceData.js';

const products=[{id:'training',name:'Обучающий бот',category:'online',price:29,description:'Обучение'}];
const lines=[{productId:'training',quantity:1}],draft={...emptyCheckout(),payment:'external'};
assert.deepEqual(checkoutErrors(draft,false),{});
const invalid={...draft,address:'',payment:'invalid'};
assert.ok(checkoutErrors(invalid,true,'delivery').address);
assert.equal(checkoutErrors(invalid,true,'delivery').payment,undefined);
assert.ok(checkoutErrors(invalid,true,'payment').payment);
assert.equal(checkoutErrors(invalid,true,'payment').address,undefined);
assert.deepEqual(checkoutErrors({...draft,recipient:''},false),{});
for(const payment of ['external','balance']){
 const order=createDemoOrder(lines,products,{...draft,payment,useBonus:true,bonusAmount:'1,25',saveCard:true},'DEMO');
 assert.equal(order.useBonus,true);
 assert.equal(order.paymentChoice,payment==='external'?'external-bonus':'balance');
 assert.equal(order.saveCard,payment==='external');
 assert.deepEqual(order.payments,[]);
}
const legacy=createDemoOrder(lines,products,{...draft,bonusAmount:undefined,useBonus:undefined,payment:'external-bonus'},'LEGACY');
assert.equal(legacy.paymentChoice,'external-bonus');
assert.equal(legacy.useBonus,true);
const legacyDisabled=createDemoOrder(lines,products,{...draft,payment:'external-bonus',useBonus:false},'LEGACY-OFF');
assert.equal(legacyDisabled.paymentChoice,'external');
assert.equal(legacyDisabled.useBonus,false);
assert.equal(emptyCheckout().saveCard,false);
assert.equal(emptyCheckout().payment,'');
assert.equal(checkoutErrors(emptyCheckout(),false,'payment').payment,'Выберите способ оплаты');
assert.equal(emptyCheckout().payerCell,'');
assert.equal(emptyCheckout().recipientChosen,false);
assert.equal(checkoutPayerCell(emptyCheckout(),'cells-three'),undefined);
assert.equal(checkoutPayerCell({payerCell:''}).id,'3000115');
assert.equal(checkoutPayerCell({payerCell:''},'cells-two'),undefined);
assert.equal(checkoutPayerCell({payerCell:'3000115'}).id,'3000115');
assert.equal(checkoutPayerCell({payerCell:'3000098'}).id,'3000115');
assert.equal(checkoutPayerCell({payerCell:'3000098'},'cells-two'),undefined);
assert.deepEqual(checkoutQuote(lines,products,{...draft,useBonus:true,bonusAmount:undefined}),{
 goodsCents:2900,physical:false,deliveryCents:0,taxCents:0,bonusCapCents:1450,bonusCents:1450,payableCents:1450,
});
for(const [bonusAmount,expected] of [['',0],['0',0],['10,25',1025],['100',1450],['-2',0],['1.234',0]]){
 assert.equal(checkoutQuote(lines,products,{...draft,useBonus:true,bonusAmount}).bonusCents,expected);
}
assert.equal(createDemoOrder(lines,products,{...draft,useBonus:true,bonusAmount:''},'ZERO').paymentChoice,'external');
const physicalProducts=[{id:'expert',price:demoPrices.expert,category:'device'}];
const physicalLines=[{productId:'expert',quantity:1}];
const courierQuote=checkoutQuote(physicalLines,physicalProducts,{...draft,useBonus:true,bonusAmount:undefined});
assert.equal(courierQuote.deliveryCents,990);
assert.equal(courierQuote.taxCents,0);
assert.equal(courierQuote.bonusCents,2500);
assert.equal(courierQuote.payableCents,178490);
assert.equal(checkoutQuote(physicalLines,physicalProducts,{...draft,fulfillment:'showroom'}).payableCents,180000);
const courierOrder=createDemoOrder(physicalLines,physicalProducts,{...draft,useBonus:true,bonusAmount:undefined},'COURIER');
assert.deepEqual(courierOrder.quote,courierQuote);
assert.equal(courierOrder.taxCents,0);
assert.equal(courierOrder.includedTaxCents,0);
const addressDetails={entrance:'2',floor:'4',comment:'Уточнить при звонке'};
assert.deepEqual(createDemoOrder(physicalLines,physicalProducts,{...draft,addressDetails},'ADDRESS').delivery.addressDetails,addressDetails);
assert.equal(createDemoOrder(physicalLines,physicalProducts,{...draft,addressDetails,fulfillment:'showroom'},'PICKUP').delivery.addressDetails,undefined);
const friday=new Date(2026,10,27);
const [first,second,third]=deliveryDates(friday).map(day=>day.key);
assert.deepEqual([first,second,third],['2026-12-01','2026-12-02','2026-12-03']);
const selected={...draft,deliveryDate:first,deliverySlot:exampleDeliverySlots[0]};
assert.deepEqual(checkoutErrors(selected,true,'all',friday),{});
assert.ok(checkoutErrors({...selected,deliveryDate:'2026-11-25'},true,'delivery',friday).deliveryDate);
assert.ok(checkoutErrors({...selected,deliverySlot:'00:00'},true,'delivery',friday).deliverySlot);
assert.ok(checkoutErrors({...selected,deliveryOther:true},true,'delivery',friday).deliveryName);
const pickup={...selected,fulfillment:'showroom',showroom:exampleShowrooms[0],deliveryOther:true,deliveryName:'Другой адресат',deliveryPhone:'+7 999 555 22 33'};
assert.deepEqual(checkoutErrors(pickup,true,'all',friday),{});
assert.deepEqual(fulfillmentDetails(pickup),{pickup:true,method:'Самовывоз',address:exampleShowrooms[0],schedule:'',name:draft.recipient,phone:profileInitialData.contacts.phone});
assert.ok(checkoutErrors({...pickup,pickupOther:true,pickupName:'Анна'},true,'all',friday).pickupPhone);
assert.ok(checkoutErrors({...selected,deliveryOther:true,deliveryName:'Анна',deliveryPhone:'+7999999999999999999'},true,'all',friday).deliveryPhone);
assert.equal(deliveryMapAddress({country:'Россия',city:'Москва',address:'Тестовая улица, 5 кв. 8',postal:'123456'}),'Россия, Москва, Тестовая улица, 5');
assert.equal(deliveryMapAddress({country:'Россия',city:'Москва',address:'Тестовая улица, 5, стр. 8, кв. 2',postal:'123456'}),'Россия, Москва, Тестовая улица, 5, стр. 8');
console.log('PASS checkout choices, fulfillment dates and branches, and legacy payment draft');

const subscriptions=Object.entries(subscriptionOffers).map(([id,{price}])=>({id,name:id,category:'online',price}));
for(const {id,price} of subscriptions){
 const lines=changeQuantity([],id,3);
 assert.equal(lines[0].quantity,3);
 assert.equal(goodsTotal(lines,subscriptions),price*300);
 assert.equal(checkoutQuote(lines,subscriptions,draft).physical,false);
 assert.equal(createDemoOrder(lines,subscriptions,draft,'order').items[0].unitCents,price*100);
 assert.equal(linePoints(lines[0]),price*45/100);
}
assert.equal(linePoints({productId:'a-scan'}),55.35);
assert.equal(linePoints({productId:'activity'}),null);
assert.equal(formatPoints(linePoints({productId:'water'})),'82,5 балла');
assert.equal(linePoints({productId:'bio-life',quantity:2})+linePoints({productId:'pulse-day',quantity:2}),22.5);
assert.equal(linePoints({productId:'nutrition-duo'}),linePoints({productId:'bio-life'})+linePoints({productId:'more-life'}));

const cell={id:'3000115',isMain:true};
const paid={date:'2026-01-31T00:00:00Z',cellId:cell.id,status:'paid',items:[{productId:'pulse',quantity:1}]};
const renewals=subscriptionsForCell([
 paid,{...paid,status:'pending'},{...paid,recipient:{id:'3000123'}},
 {...paid,items:[{productId:'pulse-day',quantity:2}]},
],cell,'ready');
assert.equal(renewals.length,1);
assert.equal(renewals[0].end,Date.parse('2026-03-02T00:00:00Z'));
assert.ok(renewalRestriction({blocked:true}));
assert.ok(renewalRestriction({inheritance:true}));
const master=partnerPackages.find(p=>p.code==='master');
assert.equal(master.threshold,909);
assert.equal(packageReward(master,1200,.15),13635);
console.log('PASS subscription periods, recipient, renewal restrictions and Master cap');
