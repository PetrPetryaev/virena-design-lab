import {checkoutShowrooms} from '../showroomDirectory.js';
import {linePoints} from '../../storePrices.js';
import {validatePhoneNumber} from '../../phone-utils.js';
import {profileAccountBalances} from './profileAccountBalances.js';
import {profileInitialData} from './profileData.js';
// In-memory prototype only. Never produces a payment or a binary event.
export const profileDelivery=(location=profileInitialData.personal)=>{
 const {firstName,lastName}=profileInitialData.personal;
 return {recipient:location?firstName+' '+lastName:'',country:location?.country||'',city:location?.city||'',
  address:location?.address||'',postal:location?.postalCode||''};
};
export const emptyCheckout=location=>({recipientChosen:false,forOther:false,account:'',payerCell:'',recipientCell:null,fulfillment:'delivery',showroom:'',deliveryRate:exampleDeliveryRates[0],deliveryDate:'',deliverySlot:'',deliveryOther:false,deliveryName:'',deliveryPhone:'',pickupOther:false,pickupName:'',pickupPhone:'',...profileDelivery(location),addressMode:'profile',payment:'',bonusAmount:'',useBonus:false,saveCard:false});
const previousCellIds={'VR-100024':'3000115','VR-100025':'3000123','VR-100026':'3000124','VR-100081':'3000098'};
export const currentCellId=id=>previousCellIds[id]??id;
export const orderCell=()=>{const p=profileInitialData.personal;return {id:'3000115',name:p.firstName+' '+p.lastName,login:p.login};};
export function ownedOrderCells(scenario,guestAccount){
 if(guestAccount)return [{...guestAccount,position:'Основная'}];
 const main={...orderCell(),position:'Основная'};
 const left={...main,id:'3000123',login:main.login+'l',position:'Слева'};
 const right={...main,id:'3000124',login:main.login+'r',position:'Справа'};
 return scenario==='cells-three'?[main,left,right]:scenario==='cells-two'?[main,right]:[main];
}
export function checkoutPayerCell(draft,scenario){
 const cells=ownedOrderCells(scenario,draft.guestAccount);
 if(cells.length===1)return cells[0];
 return cells.find(cell=>cell.id===currentCellId(draft.payerCell));
}
export const exampleRecipient={id:'3000098',login:'anna.volkova',name:'Анна Волкова'};
export const exampleShowrooms=['Москва · ул. Садовая, 5','Москва · просп. Мира, 48'];
export const exampleDeliveryRates=['Курьером · 2–4 рабочих дня'];
export const exampleDeliverySlots=['10:00–14:00','14:00–18:00','18:00–22:00'];
// The fixture rate uses the second through fourth working days.
const dayKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export function deliveryDates(now=new Date()){
 const date=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const days=[];
 while(days.length<4){
  date.setDate(date.getDate()+1);
  if(date.getDay()%6!==0)days.push({key:dayKey(date),date:new Date(date)});
 }
 return days.slice(1);
}
export function deliverySlotsForDate(value,now=new Date()){
 const index=deliveryDates(now).findIndex(day=>day.key===value);
 const [morning,afternoon,evening]=exampleDeliverySlots;
 return [[morning,afternoon],[afternoon,evening],[morning,evening]][index]||[];
}
export const deliveryDateLabel=value=>new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long'}).format(new Date(value+'T12:00:00'));
export const deliveryAddress=draft=>[draft.country,draft.city,draft.address,draft.postal].map(part=>part?.trim()).filter(Boolean).join(', ');
export function deliveryMapAddress({country,city,address}){
 // The address field uses the order street, building, apartment. Only the building belongs on the map.
 const [street,building,extra]=(address||'').split(',').map(part=>part.trim());
 const buildingOnly=part=>part?.replace(/(?:^|\s+)(?:кв(?:артира)?|оф(?:ис)?|подъезд|этаж|apartment|apt|unit)\.?(?=\s|\d|$).*$/i,'');
 return [country,city,buildingOnly(street),buildingOnly(building),/^(?:стр(?:оение)?|корп(?:ус)?)\.?\s*\d+[а-яa-z]?$/i.test(extra||'')?extra:''].filter(Boolean).join(', ');
}
export function pickupContact(draft){
 const guest=draft.guestAccount;
 return {
  name:draft.pickupOther||draft.forOther?draft.pickupName||'':guest?draft.recipient||'':draft.recipient||orderCell().name,
  phone:draft.pickupOther||draft.forOther?draft.pickupPhone||'':guest?guest.phone||'':draft.pickupPhone||profileInitialData.contacts.phone,
 };
}
export function fulfillmentDetails(draft){
 const pickup=draft.fulfillment==='showroom';
 const prefix=pickup?'pickup':'delivery';
 const explicitReceiver=draft.forOther||draft[prefix+'Other'];
 return {
  pickup,
  method:pickup?'Самовывоз':'Курьером',
  address:pickup?draft.showroom:deliveryAddress(draft),
  schedule:!pickup&&draft.deliveryDate&&draft.deliverySlot?`${deliveryDateLabel(draft.deliveryDate)}, ${draft.deliverySlot}`:'',
  name:pickup?pickupContact(draft).name:explicitReceiver?draft[prefix+'Name']?.trim():draft.guestAccount?.name||orderCell().name,
  phone:pickup?pickupContact(draft).phone:explicitReceiver?draft[prefix+'Phone']?.trim():'',
  ...(!pickup&&draft.addressDetails?{addressDetails:draft.addressDetails}:{}),
 };
}
export function addressErrors(draft){
 const errors={};
 for(const [key,label] of Object.entries({country:'Укажите страну',city:'Укажите город',address:'Укажите адрес'})){
  if(!draft[key]?.trim())errors[key]=label;
 }
 return errors;
}
export function recipientError(value,scenario){
 const id=value.trim();
 if(!/^\d{7}$/.test(id))return 'Введите полный ID ячейки';
 if(ownedOrderCells(scenario).some(cell=>cell.id===id)||scenario==='recipient-own')return 'Это ваша ячейка. Выберите её в заказе на себя.';
 if(id!==exampleRecipient.id)return 'Ячейка с таким ID не найдена. Проверьте ID.';
 return ({
  'recipient-missing':'Ячейка с таким ID не найдена. Проверьте ID.',
  'recipient-unverified':'Получатель ещё не подтвердил email.',
  'recipient-blocked':'На этот аккаунт оформить заказ нельзя.',
  'recipient-rate-limit':'Слишком много попыток. Попробуйте через час.',
 })[scenario]||(scenario==='recipient-error'?'Не удалось проверить получателя. Попробуйте ещё раз.':'');
}
export function changeQuantity(lines,productId,quantity){
 if(!Number.isSafeInteger(quantity)||quantity<1)return lines;
 if(productId==='pulse-topup'||productId==='pulse')return lines;
 if(productId==='a-scan')quantity=1;
 return lines.some(l=>l.productId===productId)?lines.map(l=>l.productId===productId?{...l,quantity}:l):[...lines,{productId,quantity}];
}
export function unitPriceCents(line,product){
 if(line.productId==='pulse-topup')return Number.isSafeInteger(line.unitCents)&&line.unitCents>0?line.unitCents:0;
 return Math.round((product?.price||0)*100);
}
export const goodsTotal=(lines,products)=>lines.reduce((total,line)=>total+unitPriceCents(line,products.find(p=>p.id===line.productId))*line.quantity,0);
export const checkoutLinePoints=line=>Object.hasOwn(line,'bv')?line.bv:linePoints(line);
export function goodsPoints(lines){
 let total=null;
 for(const line of lines){
  const points=checkoutLinePoints(line);
  if(points!=null)total=(total??0)+points;
 }
 return total;
}
export const triangleCellLabels={main:'Основная ячейка',left:'Левая ячейка',right:'Правая ячейка'};
const triangleAdditions=[
 {id:'activity',name:'Активность',category:'online',price:120},
];
export const triangleProducts=products=>[...products,...triangleAdditions.filter(extra=>!products.some(product=>product.id===extra.id))];
export const startTriangle=()=>({left:[{productId:'activity',quantity:1}],right:[{productId:'activity',quantity:1}]});
export const triangleGroups=(lines,triangle)=>[['main',lines],['left',triangle.left],['right',triangle.right]];
export const needsDelivery=(lines,products)=>lines.some(line=>products.find(p=>p.id===line.productId)?.category!=='online');
// Fictional checkout quote, in euro cents, used only by local storefront fixtures.
export const fixtureCourierCents=990;

export function parseBonusAmount(value){
 const amount=String(value??'').replace(',','.');
 if(!/^\d{1,8}(?:\.\d{0,2})?$/.test(amount))return 0;
 return Math.round(Number(amount)*100);
}
export function checkoutQuote(lines,products,draft){
 const goodsCents=goodsTotal(lines,products);
 const physical=needsDelivery(lines,products);
 const deliveryCents=physical&&draft.fulfillment!=='showroom'?fixtureCourierCents:0;
 const taxCents=0;
 const bonusGoods=goodsTotal(lines.filter(line=>line.productId!=='pulse-topup'),products);
 const bonusCapCents=Math.max(0,Math.min(profileAccountBalances.bonus,Math.floor(bonusGoods/2)));
 const requested=draft.bonusAmount==null?bonusCapCents:parseBonusAmount(draft.bonusAmount);
 const bonusCents=(draft.useBonus??draft.payment==='external-bonus')?Math.min(requested,bonusCapCents):0;
 return {goodsCents,physical,deliveryCents,taxCents,bonusCapCents,bonusCents,payableCents:goodsCents+deliveryCents-bonusCents};
}
export function checkoutErrors(draft,physical,stage='all',now=new Date()){
 const errors={};
 if((stage==='payment'||stage==='all')&&!['external','external-bonus','balance','saved-card'].includes(draft.payment))errors.payment='Выберите способ оплаты';
 if(!physical||stage==='payment')return errors;
 const pickup=draft.fulfillment==='showroom';
 if(pickup){
  if(!checkoutShowrooms.some(place=>place.value===draft.showroom&&place.country===draft.country)&&!(exampleShowrooms.includes(draft.showroom)&&draft.country==='Россия'&&draft.city==='Москва'))errors.showroom='Выберите шоу-рум';
 }else{
  Object.assign(errors,addressErrors(draft));
  if(!exampleDeliveryRates.includes(draft.deliveryRate))errors.deliveryRate='Выберите вариант доставки';
  if(!deliveryDates(now).some(day=>day.key===draft.deliveryDate))errors.deliveryDate='Выберите дату доставки';
  if(!deliverySlotsForDate(draft.deliveryDate,now).includes(draft.deliverySlot))errors.deliverySlot='Выберите время доставки';
 }
 const prefix=pickup?'pickup':'delivery';
 if(pickup||draft.forOther||draft[prefix+'Other']){
  const contact=pickup?pickupContact(draft):{name:draft.deliveryName,phone:draft.deliveryPhone};
  if(!contact.name?.trim())errors[prefix+'Name']='Укажите имя и фамилию';
  if(!validatePhoneNumber(contact.phone))errors[prefix+'Phone']='Укажите телефон получателя';
 }
 return errors;
}
export function createDemoOrder(lines,products,draft,id,quote=checkoutQuote(lines,products,draft)){
 const receiving=quote.physical?(draft.committedFulfillment||fulfillmentDetails(draft)):null;
 const items=lines.map(line=>{
  const product=products.find(item=>item.id===line.productId);
  const points=checkoutLinePoints(line);
  return {id:line.productId,productId:line.productId,name:product.name,quantity:line.quantity,unitCents:unitPriceCents(line,product),discountCents:0,bv:points??0,description:product.description};
 });
 return {id,date:new Date().toISOString(),status:'demo',demo:true,partnerLabel:'Без оплаты',receiptId:null,
 items,
 quote,recipient:draft.committedRecipient??null,deliveryCents:quote.deliveryCents,taxCents:0,includedTaxCents:quote.taxCents,bonusCents:quote.bonusCents,delivery:receiving?{recipient:receiving.name,address:receiving.address,method:receiving.method,schedule:receiving.schedule,phone:receiving.phone,...(receiving.addressDetails?{addressDetails:receiving.addressDetails}:{})}:null,
 payments:[],paymentChoice:draft.payment!=='balance'&&quote.bonusCents>0?'external-bonus':draft.payment==='external-bonus'?'external':draft.payment,useBonus:quote.bonusCents>0,saveCard:['external','external-bonus'].includes(draft.payment)&&!!draft.saveCard,unknownBV:goodsPoints(lines)==null};
}


export function triangleQuote(lines,products,draft,triangle){
 const catalog=triangleProducts(products);
 const groups=triangleGroups(lines,triangle).map(([role,items])=>({
  role,items,quote:checkoutQuote(items,catalog,{...draft,useBonus:false}),
 }));
 const total=key=>groups.reduce((sum,group)=>sum+group.quote[key],0);
 const goodsCents=total('goodsCents'),taxCents=total('taxCents');
 const deliveryCents=Math.max(...groups.map(group=>group.quote.deliveryCents));
 const physical=groups.some(group=>group.quote.physical);
 const bonusCapCents=Math.min(profileAccountBalances.bonus,total('bonusCapCents'));
 const requested=draft.bonusAmount==null?bonusCapCents:parseBonusAmount(draft.bonusAmount);
 const bonusCents=(draft.useBonus??draft.payment==='external-bonus')?Math.min(requested,bonusCapCents):0;
 let remainingBonus=bonusCents,remainingDelivery=deliveryCents;
 for(const {quote} of groups){
  quote.bonusCents=Math.min(remainingBonus,quote.bonusCapCents);
  remainingBonus-=quote.bonusCents;
  quote.deliveryCents=quote.physical?remainingDelivery:0;
  remainingDelivery-=quote.deliveryCents;
  quote.payableCents=quote.goodsCents+quote.deliveryCents-quote.bonusCents;
 }
 return {groups,goodsCents,physical,deliveryCents,taxCents,bonusCapCents,bonusCents,payableCents:goodsCents+deliveryCents-bonusCents};
}

export function createTriangleOrders(lines,products,draft,triangle,ids){
 const catalog=triangleProducts(products),date=new Date().toISOString();
 return triangleQuote(lines,catalog,draft,triangle).groups.map(({role,items,quote},index)=>({
  ...createDemoOrder(items,catalog,draft,ids[index],quote),date,cellRole:role,paymentGroupId:ids[0],
 }));
}
