import {productDescriptions} from '../../storeProductDescriptions.js';
import {copyIcon} from '../../ds/linkActions.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import PurchaseFilterBar from './PurchaseFilterBar.jsx';
import DataTable from '../../ds/DataTable.jsx';
import ProductArt from './ProductArt.jsx';
import {formatCents as euro,formatValue as number} from '../../numberFormat.js';
import Button from './CabinetButton.jsx';
import ToolbarFilters from '../../ToolbarFilters.jsx';
import Dialog from './CabinetDialog.jsx';
import {ProfileField as Field,ProfileSelect as Select} from './Profile.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import FinanceInfo from './FinanceInfo.jsx';
import {AddressFields} from './StoreAccountAddresses.jsx';
import {addSavedAddress,addressLine,emptyAddress,savedAddresses} from './addressBook.js';
import {orderCell} from './commerceData.js';
import {returnedQuantity,saveGiftDelivery,awaitsPayment,isOrderRemoved,removeUnpaidOrder,ordersFor,ordersForCell,orderTotals,periodOrders,filterOrders,summarizeOrders,orderDate,ORDER_AS_OF} from './ordersData.js';
import './orders.css';

const periods={all:'За всё время',year:'Текущий год',previous:'Прошлый год',custom:'Свой диапазон'};
const commonStatuses={'gift-address':'Ждёт адреса','gift-placed':'Оформлен',cancelled:'Отменённые',all:'Все статусы',paid:'Оплаченные',pending:'В обработке',refund:'С возвратом',demo:'Без оплаты'};
const orderStatus={'gift-address':['Warning','Ждёт адреса'],'gift-placed':['Success','Оформлен'],cancelled:['Neutral','Отменён'],awaiting:['Warning','Ожидает оплаты'],unavailable:['Danger','Нельзя оплатить'],pending:['Warning','В обработке'],demo:['Info','Без оплаты'],paid:['Success','Оплачен'],partial:['Warning','Частичный возврат'],returned:['Neutral','Возвращён']};
const keyFor=(map,value)=>Object.keys(map).find(k=>map[k]===value);
const normalize=v=>v.trim().toLocaleLowerCase('ru');
function validDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;}
function OrderBadge({Shared,order}){const [tone,label]=orderStatus[order.status];return <Shared.Status tone={tone} label={label}/>;}
function AccountOrderLabels({order,showPoints}){
 const forOther=order.recipient?.id&&order.recipient.id!==(order.viewerId||orderCell().id);
 return <>{forOther&&<small>Оформлен на: {order.recipient.login||order.recipient.id}</small>}
  {(order.commonPayment||order.paymentGroupId)&&<small>Общая оплата № {order.commonPayment||order.paymentGroupId}</small>}
  {showPoints&&!forOther&&order.partnerLabel&&!order.demo&&<small>{order.partnerLabel}</small>}</>;
}
function RefundBreakdown({order,totals,showPoints}){
 if(!totals.refundCents)return null;
 const amount=order.refunds?.reduce((sum,refund)=>sum+refund.amountCents,0)??totals.refundCents;
 return <>{order.retainedCents>0&&<div><dt>Удержано при возврате</dt><dd>{euro(order.retainedCents)}</dd></div>}
  {order.companyBonusCents>0&&<div><dt>Бонусная часть — компании</dt><dd>{euro(order.companyBonusCents)}</dd></div>}
  <div className="order-refund"><dt>Возвращено</dt><dd>−{euro(amount)}{showPoints&&<small>−{number(totals.refundBV)} баллов</small>}</dd></div>
  {order.refunds?.map(refund=><div key={refund.label}><dt>{refund.label}</dt><dd>{euro(refund.amountCents)}</dd></div>)}</>;
}
function OrderDetails({order,Shared,db,query,notify,navigate,actionError,onClose,toast,showPoints,marketplace,onProduct,onOrderAction,blocked,deleteOrder,chooseGiftAddress}){
 const totals=orderTotals(order),quote=order.quote;
 const copy=async()=>{try{if(actionError)throw Error();await navigator.clipboard.writeText(order.id);notify('Номер скопирован');}catch{notify('Не удалось скопировать номер. Выделите его рядом с кнопкой.');}};
 const download=async()=>{try{if(actionError)throw Error();const response=await fetch(`${import.meta.env.BASE_URL}assets/order-receipts/${order.receiptId}.pdf`);if(!response.ok||!response.headers.get('content-type')?.includes('pdf'))throw Error();const url=URL.createObjectURL(await response.blob()),a=document.createElement('a');a.href=url;a.download=`Virena-заказ-${order.id}-заказ.pdf`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Файл заказа скачан');}catch{notify('Не удалось скачать чек. Попробуйте ещё раз.');}};
 return <Dialog drawer className="order-drawer" {...{Shared,db,onClose}} title={`Заказ № ${order.id}`} notification={toast}
   titleAction={<Button {...{Shared,db}} icon={copyIcon} label={`Скопировать номер заказа ${order.id}`} size="40" tone="Ghost" onClick={copy}/>}
   subtitle={<div className="order-modal-meta"><span>{orderDate(order.date)}</span><OrderBadge Shared={Shared} order={order}/><AccountOrderLabels {...{order,showPoints}}/>{order.gift&&<small>Подарочный заказ</small>}</div>}
   headerActions={order.receiptId&&!order.gift&&!order.demo&&!awaitsPayment(order)&&order.status!=='cancelled'&&<Button {...{Shared,db}} icon="download-minimalistic-linear" size="40" label="Скачать чек" onClick={download}/>} footer={<>{order.status==='gift-address'&&<Button {...{Shared,db}} label="Выбрать адрес" tone="Primary" onClick={()=>chooseGiftAddress(order)}/>}{marketplace&&awaitsPayment(order)&&<UnpaidActions {...{order,Shared,db,onOrderAction,blocked,deleteOrder}}/>}{marketplace&&!order.gift&&!awaitsPayment(order)&&<Button {...{Shared,db}} label="Повторить заказ" disabled={blocked||!onOrderAction} onClick={()=>onOrderAction('repeat',order)}/>}{order.demo&&order.status==='pending'&&<Button {...{Shared,db}} label="Статус оплаты" onClick={()=>navigate('confirmation','order:'+order.id)}/>}<Button {...{Shared,db}} label="Вопрос по заказу" tone="Soft" leadingIconContent={<Shared.Icon name="chat-round-linear"/>} onClick={()=>navigate('support','order:'+order.id)}/></>}>
 <div className="order-modal-body"><section className="order-detail" id={`order-${order.id}`} aria-label={`Состав заказа ${order.id}`}>
 <h3>Состав заказа</h3>
 <div className="order-products">{order.items.map(item=><div key={item.id} className={'order-product'+(query&&normalize(item.name).includes(normalize(query))?' is-match':'')}>
 <ProductArt productId={item.productId} alt={item.name}/><div className="order-product-copy"><strong>{(marketplace?onProduct&&item.productId:productDescriptions[item.productId]) ? <button type="button" className="order-article-link" onClick={()=>marketplace?onProduct(item.productId):navigate('knowledge','article:'+item.productId)}>{item.name}</button> : item.name}</strong>{item.description&&<p>{item.description}</p>}<div className="order-tags">{item.gift&&<Shared.Status tone="Info" label="Подарок"/>}{item.noStatus&&<Shared.Status tone="Neutral" label="Не учитывается для статуса"/>}{item.returnedAt&&<Shared.Status tone="Neutral" label={`Возвращено ${returnedQuantity(item)} из ${item.quantity} шт.`}/>}</div>{item.returnedAt&&<small>Возврат {orderDate(item.returnedAt).split(',')[0]}</small>}{showPoints&&<div className="order-line-bv"><span className={returnedQuantity(item)===item.quantity?'order-returned':''}>{order.unknownBV?'Баллы не рассчитаны':item.bv?`${number(item.bv)} баллов`:'Баллы не начисляются'}</span>{item.discountCents>0&&<FinanceInfo {...{Shared,db}} label={`Скидка: ${item.name}`} text="Баллы уменьшены пропорционально скидке"/>}</div>}</div>
 <div className="order-line-price"><strong className={returnedQuantity(item)===item.quantity?'order-returned':''}>{euro(item.quantity*item.unitCents-item.discountCents)}</strong><span>{item.quantity} шт.{(item.quantity>1||item.discountCents>0)&&<> × {euro(item.unitCents)}</>}</span>{item.discountCents>0&&<span>Скидка −{euro(item.discountCents)}</span>}</div>
 </div>)}</div>
 <div className="drawer-section order-detail-bottom"><div className="order-fulfillment"><section><h3>Оплата</h3>{!order.demo&&!order.payments.length&&<p>{order.gift?'Оплата не требуется':order.reason||'Не оплачен'}</p>}{order.demo&&<p>{order.status==='demo'?'Деньги не списаны. ':''}Способ оплаты: {({external:'банковская карта','external-bonus':'банковская карта + бонусный счёт','saved-card':'сохранённая карта',balance:'балансовый счёт'})[order.paymentChoice]}.</p>}<dl>{order.payments.map((payment,i)=><div key={i}><dt>{payment.label}</dt><dd>{euro(payment.amountCents)}</dd></div>)}</dl></section>{order.delivery?<section><h3>{order.delivery.method||'Доставка'}</h3><p>{order.delivery.recipient}</p><p className="order-muted">{order.delivery.address}</p>{order.delivery.deliveredAt&&<p>Доставлен · {orderDate(order.delivery.deliveredAt)}</p>}{order.delivery.status&&!order.delivery.deliveredAt&&<p>{order.delivery.status}</p>}{order.delivery.schedule&&<p className="order-muted">{order.delivery.schedule}</p>}</section>:(order.demo||order.items.every(line=>['pulse','a-scan'].includes(line.productId)))&&<section><h3>Получение</h3><p>Онлайн-продукты · доставка не нужна.</p></section>}</div>
 <section className="order-totals"><h3>Итог заказа</h3><dl><div><dt>Товары</dt><dd>{euro(totals.goodsCents)}</dd></div>{totals.discountCents>0&&<div><dt>Скидка</dt><dd>−{euro(totals.discountCents)}</dd></div>}{order.delivery&&<div><dt>{order.delivery.method==='Самовывоз'?'Самовывоз':'Доставка'}</dt><dd>{order.unquotedDelivery?'Не рассчитана':euro(order.deliveryCents)}</dd></div>}{quote?<div><dt>В том числе налог</dt><dd>{euro(quote.taxCents)}</dd></div>:order.taxCents>0&&<div><dt>Налоги</dt><dd>{euro(order.taxCents)}</dd></div>}{quote?.bonusCents>0&&<div><dt>Оплата бонусным счётом</dt><dd>{euro(quote.bonusCents)}</dd></div>}<div className="order-total"><dt>{(order.gift||awaitsPayment(order)||order.status==='cancelled'||order.status==='pending')?'Сумма заказа':order.status==='demo'?'Сумма проверки':'Итого оплачено'}</dt><dd className={order.status==='cancelled'?'order-returned':undefined}>{euro(quote?quote.payableCents+quote.bonusCents:totals.paidCents)}</dd></div>{showPoints&&<div><dt>Баллы за заказ</dt><dd>{order.unknownBV?'Не рассчитаны':number(totals.bv)}</dd></div>}<RefundBreakdown {...{order,totals,showPoints}}/></dl>{showPoints&&<p className="order-note">Баллы начисляются за товары без доставки и налогов</p>}</section></div>
 </section></div></Dialog>;
}
function GiftAddressDialog({Shared,db,onClose,onConfirm}){
 const [addresses,setAddresses]=useState(savedAddresses);
 const [id,setId]=useState(()=>addresses.find(address=>address.primary)?.id||addresses[0]?.id);
 const [editing,setEditing]=useState(addresses.length?null:emptyAddress);
 const [errors,setErrors]=useState({});
 const selected=addresses.find(address=>address.id===id);
 const save=()=>{
  const result=addSavedAddress(editing);
  if(result.error){setErrors(result.errors||{duplicate:result.error});return;}
  setAddresses(result.addresses);setId(result.address.id);setEditing(null);
 };
 return <Dialog {...{Shared,db,onClose}} className="order-gift-dialog" title={editing?'Добавить адрес':'Выберите адрес доставки'} scrollResetKey={!!editing}
  footer={editing?<><Button {...{Shared,db}} label="Отмена" onClick={()=>addresses.length?setEditing(null):onClose()}/><Button {...{Shared,db}} tone="Primary" label="Сохранить" onClick={save}/></>:<Button {...{Shared,db}} tone="Primary" label="Подтвердить" disabled={!selected} onClick={()=>onConfirm(selected)}/>}>
  {editing?<AddressFields {...{Shared,db,editing,setEditing,errors,setErrors}}/>:<div className="order-gift-addresses">{addresses.map(address=><label key={address.id} className="checkout-option checkout-choice">
   <input type="radio" name="gift-address" checked={id===address.id} onChange={()=>setId(address.id)}/>
   <span><strong>{address.recipient}</strong><small>{addressLine(address)}</small></span>
  </label>)}{addresses.length<10?<div><Button {...{Shared,db}} label="Добавить адрес" onClick={()=>{setErrors({});setEditing(emptyAddress);}}/></div>:<small>Можно сохранить до 10 адресов</small>}</div>}
 </Dialog>;
}
function UnpaidActions({order,Shared,db,onOrderAction,blocked,deleteOrder}){
 const canPay=order.status==='awaiting';
 return <><Button {...{Shared,db}} label={canPay?'Оплатить':'Собрать заново'} size="40" tone="Primary" disabled={blocked||!onOrderAction} onClick={()=>onOrderAction(canPay?'pay':'rebuild',order)}/>
  <Button {...{Shared,db}} label="Удалить заказ" hoverTone="DangerSoft" size="40" onClick={()=>deleteOrder(order)}/></>;
}
export default function Orders({Shared,db,scenario='ready',navigate,sessionOrders=[],triangleCell,triangleHistory=false,orderId,onCloseLinkedOrder,marketplace=false,role=marketplace?'client':'partner',blocked=false,onOrderAction,onProduct}){
 const showPoints=role==='partner';
 const statuses=marketplace?{...commonStatuses,awaiting:'Ожидают оплаты',unavailable:'Нельзя оплатить'}:commonStatuses;
 const [removed,setRemoved]=useState([]),[deleting,setDeleting]=useState(null);
 const [giftPicker,setGiftPicker]=useState(null),[giftDelivery,setGiftDelivery]=useState(null);
 const chooseGiftAddress=order=>{setSelectedOrder(null);if(order.id===orderId)onCloseLinkedOrder?.();setGiftPicker(order);};
 const confirmGift=address=>{
  try{const delivery=saveGiftDelivery(address);setGiftDelivery(delivery);setGiftPicker(null);setSelectedOrder({...giftPicker,status:'gift-placed',delivery});}
  catch{setGiftPicker(null);notify('Не удалось сохранить адрес доставки');}
 };
 const deleteOrder=order=>{setSelectedOrder(null);if(order.id===orderId)onCloseLinkedOrder?.();setDeleting(order);};
 const [query,setQuery]=useState(''),[period,setPeriod]=useState('all'),[status,setStatus]=useState('all'),[range,setRange]=useState({from:'2026-01-01',to:ORDER_AS_OF});
 const [openedOrder,setSelectedOrder]=useState(null),[limit,setLimit]=useState(20),[recovered,setRecovered]=useState(false),[toast,setToast]=useState('');
 const [sort,setSort]=useState('newest');
 const timer=useRef(null);const notify=message=>{clearTimeout(timer.current);setToast(message);timer.current=setTimeout(()=>setToast(''),4000);};useEffect(()=>()=>clearTimeout(timer.current),[]);
 const orders=useMemo(()=>{
  const savedIds=new Set(sessionOrders.map(order=>order.id));
  const fixtures=ordersFor(scenario,marketplace).map(order=>order.gift&&giftDelivery?{...order,status:'gift-placed',delivery:giftDelivery}:order).filter(order=>!awaitsPayment(order)||(!savedIds.has(order.id)&&!removed.includes(order.id)&&!isOrderRemoved(order.id)));
  return ordersForCell([...(scenario==='ready'?sessionOrders:[]),...(triangleHistory?[]:fixtures)],triangleCell).map(order=>triangleCell?{...order,viewerId:triangleCell.id}:order);
 },[scenario,sessionOrders,marketplace,removed,giftDelivery,triangleCell,triangleHistory]);
 const linkedOrder=orders.find(order=>order.id===orderId),selectedOrder=linkedOrder??orders.find(order=>order.id===openedOrder?.id);
 const invalidRange=period==='custom'&&(!validDate(range.from)||!validDate(range.to)||range.from>range.to);
 const inPeriod=invalidRange?[]:periodOrders(orders,period,range),filtered=filterOrders(inPeriod,{query,status}).sort((a,b)=>Number(awaitsPayment(b))-Number(awaitsPayment(a))||(sort==='newest'?Date.parse(b.date)-Date.parse(a.date):Date.parse(a.date)-Date.parse(b.date))),summary=summarizeOrders(filtered);
 const loading=scenario==='loading'&&!recovered,error=scenario==='error'&&!recovered;
 useEffect(()=>{setLimit(20);},[query,period,status,range]);
 const reset=()=>{setQuery('');setPeriod('all');setStatus('all');};
 const selection=(map,value,setValue,label)=><Select {...{Shared,db}} label={label} value={map[value]} items={Object.values(map)} onChange={v=>setValue(keyFor(map,v))}/>;
 const chips=[];
 if(period!=='all')chips.push({label:period==='custom'?[range.from,range.to].map(date=>date.split('-').reverse().join('.')).join(' – '):periods[period],clear:()=>setPeriod('all')});
 if(status!=='all')chips.push({label:statuses[status],clear:()=>setStatus('all')});
 const invalidDraft=draft=>draft.period==='custom'&&(!validDate(draft.from)||!validDate(draft.to)||draft.from>draft.to);
 const applyDraft=draft=>{setPeriod(draft.period);setStatus(draft.status);setRange({from:draft.from,to:draft.to});};
 const filters=(draft,setDraft)=>{
  const updateDraft=change=>setDraft(current=>({...current,...change}));
  return <div className="profile orders-filter-dialog">{selection(periods,draft.period,period=>updateDraft({period}),'Период')}{selection(statuses,draft.status,status=>updateDraft({status}),'Статус')}{draft.period==='custom'&&<div className="order-date-range"><Field {...{Shared,db}} label="С даты · ГГГГ-ММ-ДД" value={draft.from} onChange={from=>updateDraft({from})}/><Field {...{Shared,db}} label="По дату · ГГГГ-ММ-ДД" value={draft.to} onChange={to=>updateDraft({to})}/></div>}{invalidDraft(draft)&&<p className="profile-error" role="alert">Укажите существующие даты: начало не позже окончания.</p>}</div>;
 };
 const hasUnpaidActions=marketplace&&filtered.some(awaitsPayment);
 const hasRowActions=hasUnpaidActions||filtered.some(order=>order.status==='gift-address');
 const columns=[
 {key:'order',label:'Заказ',width:'minmax(0,1.8fr)',render:order=><div className="order-identity"><div className="ds-table-stack"><button type="button" className="order-open" aria-label={`Открыть заказ ${order.id}`}>№ {order.id}</button><small>{orderDate(order.date)}</small><span className="ds-table-line order-composition" title={order.items.map(i=>i.name).join(', ')}>{order.items[0].name}{order.items.length>1&&` и ещё ${order.items.length-1}`}</span></div><div className="order-thumbnails">{order.items.slice(0,3).map(item=><ProductArt key={item.id} productId={item.productId} alt={item.name}/>)}{order.items.length>3&&<span className="order-more">+{order.items.length-3}</span>}</div></div>},
 {key:'amount',label:'Сумма',width:'minmax(0,.8fr)',render:order=><strong className={['returned','cancelled'].includes(order.status)?'order-returned':''}>{euro(order.quote?order.quote.payableCents+order.quote.bonusCents:orderTotals(order).paidCents)}</strong>},
 {key:'points',label:'Баллы',width:'minmax(0,.65fr)',render:order=><span className={order.status==='returned'?'order-returned':''}>{order.unknownBV?'Не рассчитаны':orderTotals(order).bv?number(orderTotals(order).bv):'Без баллов'}</span>},
 {key:'status',label:'Статус',width:'minmax(0,1.25fr)',render:order=><div className="ds-table-stack"><OrderBadge Shared={Shared} order={order}/>{order.gift&&<small>Подарочный заказ</small>}<AccountOrderLabels {...{order,showPoints}}/>{marketplace&&awaitsPayment(order)&&order.reason&&<small>{order.reason}</small>}</div>},
 ...(hasRowActions?[{key:'actions',label:'Действия',width:hasUnpaidActions?'calc(var(--profile-px-260) + var(--table-gap))':'var(--profile-px-160)',render:order=>{
  const actions=order.status==='gift-address'?<Button {...{Shared,db}} label="Выбрать адрес" size="40" onClick={()=>chooseGiftAddress(order)}/>:marketplace&&awaitsPayment(order)&&<UnpaidActions {...{order,Shared,db,onOrderAction,blocked,deleteOrder}}/>;
  return actions&&<div className="order-row-actions" onClick={event=>event.stopPropagation()}>{actions}</div>;
 }}]:[]),

 ].filter(column=>showPoints||column.key!=='points');
 return <div className="profile genealogy orders">
 <section className={"orders-summary"+(showPoints?'':' orders-summary-client')} aria-label="Итоги с учётом фильтров"><div><span title="Оплаченных заказов"><span className="summary-full">Оплаченных заказов</span><span className="summary-short">Оплачено</span></span><strong className={loading||error?'orders-value-unavailable':undefined}>{loading||error?'–':number(summary.count)}</strong></div><div><span title="Сумма товаров"><span className="summary-full">Сумма товаров</span><span className="summary-short">Сумма</span></span><strong className={loading||error?'orders-value-unavailable':undefined}>{loading||error?'–':euro(summary.goodsCents)}</strong></div>{showPoints&&<div><span title="Начислено баллов"><span className="summary-full">Начислено баллов</span><span className="summary-short">Баллы</span></span><strong className={loading||error?'orders-value-unavailable':undefined}>{loading||error?'–':number(summary.bv)}</strong></div>}</section>
 <div className="purchase-layout">
 <div className="purchase-results">
 <PurchaseFilterBar {...{Shared,db,chips,query,setQuery,sort,setSort}} onReset={()=>{setPeriod('all');setStatus('all');}} filterControl={<ToolbarFilters {...{Shared,db}} label="Фильтры заказов" count={chips.length} value={{period,status,...range}} invalid={invalidDraft} onApply={applyDraft} applyLabel="Показать заказы">{filters}</ToolbarFilters>}/>
 {error?<section className="orders-empty" role="alert"><h2>Не удалось загрузить покупки</h2><p>Попробуйте ещё раз.</p><Button {...{Shared,db}} label="Повторить" tone="Primary" onClick={()=>setRecovered(true)}/></section>:!loading&&!filtered.length?<section className="orders-empty"><EmptyIllustration kind={!orders.length?'orders':'search'}/><h2>{!orders.length?(marketplace?'Заказов пока нет':'У вас пока нет покупок'):'Ничего не найдено'}</h2><p>{!orders.length?'Оплаченные заказы появятся здесь.':'Попробуйте изменить период, статус или поисковый запрос.'}</p><Button {...{Shared,db}} label={!orders.length?(marketplace?'Перейти к покупкам':'Перейти в маркетплейс'):'Сбросить фильтры'} tone="Primary" onClick={()=>!orders.length?navigate('shop'):reset()}/></section>:<section className="orders-list" aria-label="Ваши заказы"><DataTable {...{Shared,loading,columns}} layout="purchases" rows={filtered.slice(0,limit)} label="Заказы" onRowClick={order=>setSelectedOrder(order)}/>{!loading&&filtered.length>limit&&<div className="orders-more"><Button {...{Shared,db}} label={`Показать ещё · ${Math.min(20,filtered.length-limit)}`} onClick={()=>setLimit(n=>n+20)}/><span>Показано {limit} из {filtered.length}</span></div>}</section>}
 </div></div>
 {selectedOrder&&<OrderDetails {...{Shared,db,query,notify,navigate,toast,marketplace,onProduct,onOrderAction,blocked,deleteOrder,showPoints,chooseGiftAddress}} order={selectedOrder} actionError={scenario==='action-error'} onClose={()=>{setSelectedOrder(null);if(linkedOrder)onCloseLinkedOrder?.();setToast('');}}/>}
 {giftPicker&&<GiftAddressDialog {...{Shared,db}} onClose={()=>setGiftPicker(null)} onConfirm={confirmGift}/>}
 {deleting&&<Dialog {...{Shared,db}} title={`Удалить заказ № ${deleting.id}?`} onClose={()=>setDeleting(null)} footer={<><Button {...{Shared,db}} label="Отмена" onClick={()=>setDeleting(null)}/><Button {...{Shared,db}} tone="DangerSoft" label="Удалить заказ" onClick={()=>{try{removeUnpaidOrder(deleting);setRemoved(ids=>[...ids,deleting.id]);setDeleting(null);notify('Заказ удалён');}catch{setDeleting(null);notify('Не удалось удалить заказ');}}}/></>}/>}
 {toast&&!selectedOrder&&createPortal(<div className="auth-toast" role="status">{toast}</div>,document.body)}
 </div>;
}
