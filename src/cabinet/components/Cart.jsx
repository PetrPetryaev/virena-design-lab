import CheckoutProgress from './CheckoutProgress.jsx';
import {departments} from '../../storeDiscovery.js';
import CheckoutRecipient from './CheckoutRecipient.jsx';
import {currentCellId,ownedOrderCells} from './commerceData.js';
import BackButton from '../../ds/BackButton.jsx';
import FinanceInfo from './FinanceInfo.jsx';
import ProgressMeter from '../../ds/ProgressMeter.jsx';
import React,{useId,useLayoutEffect,useRef,useState} from 'react';
import {requestWishlistSignIn,useWishlist} from '../../useWishlist.js';
import {WishlistNotice} from '../../WishlistControls.jsx';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import {products,AssetImage,ProductCard} from '../../Storefront.jsx';
import {formatStoreCents as formatCents,formatPoints,linePoints} from '../../storePrices.js';
import Button from './CabinetButton.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import {changeQuantity,goodsTotal,goodsPoints,unitPriceCents,parseBonusAmount,startTriangle,triangleCellLabels,triangleGroups,triangleProducts} from './commerceData.js';
import './profile.css';
import './cart.css';

const quantityOf=value=>Number.isSafeInteger(value)&&value>0?value:1;
const recipientHint='Выберите ячейку, на которую оформляется заказ';

import QuantityControl from '../../ds/QuantityControl.jsx';
export {default as QuantityControl} from '../../ds/QuantityControl.jsx';

function CartTotalAmount({value}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const amount=ref.current, row=amount.parentElement;let active=true;
  const fit=()=>{
   if(!active)return;
   amount.style.fontSize='';
   amount.style.whiteSpace='';
   amount.style.overflowWrap='';
   const size=parseFloat(getComputedStyle(amount).fontSize);
   for(const [pixels,token] of [[20,'heading'],[16,'body'],[14,'label'],[12,'caption']]){
    if(amount.scrollWidth<=amount.clientWidth+1)break;
    if(pixels<size)amount.style.fontSize=`var(--type-${token})`;
   }
   if(amount.scrollWidth>amount.clientWidth+1){
    amount.style.whiteSpace='normal';
    amount.style.overflowWrap='anywhere';
   }
  };
  const observer=new ResizeObserver(fit);observer.observe(row);fit();
  document.fonts.ready.then(fit);
  return ()=>{active=false;observer.disconnect();};
 },[value]);
 return <dd ref={ref}>{value}</dd>;
}

function CartLoading(){
 return <div className="cart-layout" role="status" aria-label="Загрузка корзины" aria-busy="true"><section className="cart-items cart-loading" aria-hidden="true">{[0,1,2].map(i=><div className="cart-skeleton-row" key={i}><span/><div><i/><i/><i/></div></div>)}</section><aside className="cart-summary cart-loading" aria-hidden="true"><i/><i/><i/><i/></aside></div>;
}

const catalog=triangleProducts(products);
const categories=[['','Все продукты'],...Object.entries(departments).map(([key,[label]])=>[key,label]),['bundles','Наборы']];
const cellTarget={main:'основную',left:'левую',right:'правую'};
const onePerCell=id=>['a-scan','activity','pulse-topup'].includes(id);

function TrianglePicker({ui,role,lines,update,onClose}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[amount,setAmount]=useState('');
 const visible=catalog.filter(product=>!['pulse','training'].includes(product.id)&&(!category||product.category===category)&&product.name.toLowerCase().includes(query.trim().toLowerCase()));
 const amountCents=parseBonusAmount(amount);
 return <CabinetDialog {...ui} title={`Добавить в ${cellTarget[role]} ячейку`} onClose={onClose} className="triangle-picker-dialog" footer={dismiss=><Button {...ui} label="Готово" tone="Primary" onClick={dismiss}/>}>
  <div className="triangle-picker-controls">
   <label>Поиск по названию<input type="search" value={query} onChange={event=>setQuery(event.target.value)}/></label>
   <label>Категория<select value={category} onChange={event=>setCategory(event.target.value)}>{categories.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  </div>
  {visible.length?<div className="triangle-picker-grid">{visible.map(product=>{
   const line=lines.find(item=>item.productId===product.id);
   if(product.id==='pulse-topup')return <section className="triangle-picker-special" key={product.id}>
    <h3>{product.name}</h3>
    <label>Сумма в евро<input type="text" inputMode="decimal" placeholder={line?formatCents(line.unitCents):'0,00'} value={amount} onChange={event=>setAmount(event.target.value)}/></label>
    <Button {...ui} label={line?'Изменить сумму':'Добавить'} disabled={!amountCents} onClick={()=>{update(product.id,1,amountCents);setAmount('');}}/>
   </section>;
   const control=line?<QuantityControl {...ui} label={product.name} value={line.quantity} increaseDisabled={onePerCell(product.id)} onChange={value=>update(product.id,value)} onRemove={()=>update(product.id,0)}/>:<Button {...ui} label="+" ariaLabel={`Добавить: ${product.name}`} size="40" onClick={()=>update(product.id,1)}/>;
   if(product.id==='activity')return <section className="triangle-picker-special" key={product.id}><h3>{product.name}</h3><span>{formatCents(product.price*100)}</span>{control}</section>;
   return <ProductCard {...ui} key={product.id} product={product} compact quantityControl={control}/>;
  })}</div>:<p className="cart-summary-details" role="status">Ничего не нашлось.</p>}
 </CabinetDialog>;
}

function TriangleCart({ui,lines,triangle,setTriangle,updateMain,onCheckout,blocked,showPoints,triangleActivityPaid,triangleStatusThreshold}){
 const [tab,setTab]=useState('main'),[picker,setPicker]=useState('');
 const id=useId();
 const groups=triangleGroups(lines,triangle);
 const missing=groups.find(([,items])=>!items.length);
 const missingActivity=!triangleActivityPaid&&!lines.some(line=>line.productId==='activity');
 const statusCents=items=>goodsTotal(items.filter(line=>!['activity','pulse-topup'].includes(line.productId)),catalog);
 const lackingStatus=Number.isSafeInteger(triangleStatusThreshold)&&statusCents(lines)<triangleStatusThreshold;
 const total=groups.reduce((sum,[,items])=>sum+goodsTotal(items,catalog),0);
 const points=showPoints?goodsPoints(groups.flatMap(([,items])=>items)):null;
 const update=(role,productId,quantity,unitCents)=>{
  const change=items=>{
   if(!quantity)return items.filter(item=>item.productId!==productId);
   if(unitCents)return [...items.filter(item=>item.productId!==productId),{productId,quantity:1,unitCents}];
   return changeQuantity(items,productId,onePerCell(productId)?1:quantity);
  };
  if(role==='main'){updateMain(change);return;}
  setTriangle(value=>value&&({...value,[role]:change(value[role])}));
 };
 return <>
  <SegmentedTabs items={groups.map(([role,items])=>({value:role,label:<><span>{triangleCellLabels[role]}</span><strong>{formatCents(goodsTotal(items,catalog))}</strong></>}))}
   value={tab} onChange={setTab} label="Ячейки корзины" className="triangle-cart-tabs" idPrefix={id} panelId={id+'cells'}/>
  <div className="triangle-cart-columns" id={id+'cells'} role="region" aria-label="Товары по ячейкам">
   {groups.map(([role,items])=>{
    const cellPoints=showPoints?goodsPoints(items):null;
    return <section key={role} id={`triangle-cart-${role}`} className="triangle-cart-cell" data-active={tab===role} aria-label={triangleCellLabels[role]}>
    <div className="triangle-cart-cell-heading"><h2>{triangleCellLabels[role]}</h2>{cellPoints!=null&&<span className="triangle-cart-points" aria-label={'Баллы за товары: '+formatPoints(cellPoints)}>{formatPoints(cellPoints)}</span>}</div>
    <div className="triangle-cart-lines">{items.map(line=>{
     const product=catalog.find(item=>item.id===line.productId);
     if(!product)return null;
     const points=showPoints?linePoints(line):null;
     return <article className="triangle-cart-line" key={line.productId}>
      <strong>{product.name}</strong><span className="triangle-line-price">{formatCents(unitPriceCents(line,product)*line.quantity)}</span>
      {points!=null&&<span className="triangle-cart-line-points">{formatPoints(points)}</span>}
      {!onePerCell(product.id)&&<QuantityControl {...ui} value={line.quantity} increaseDisabled={blocked} label={product.name} onChange={value=>update(role,product.id,value)}/>}
      <Button {...ui} icon="Boris / Icon / Trash action" label={`Удалить ${product.name}`} size="40" tone="Ghost" onClick={()=>update(role,product.id,0)}/>
     </article>;
    })}{!items.length&&<p>Добавьте хотя бы один товар в {cellTarget[role]} ячейку.</p>}</div>
    <Button {...ui} label="+ Добавить товар" size="40" disabled={blocked} onClick={()=>setPicker(role)}/>
    <div className="triangle-cart-cell-facts"><div className="triangle-cart-cell-total"><span>Итого</span><strong>{formatCents(goodsTotal(items,catalog))}</strong></div>
    {triangleStatusThreshold>0&&<div className="triangle-cart-status">
     <div className="triangle-cart-cell-total"><span>До статуса</span><strong>{formatCents(Math.max(0,triangleStatusThreshold-statusCents(items)))}</strong></div>
     <ProgressMeter compact value={statusCents(items)} max={triangleStatusThreshold} label={`Сумма для статуса, ${triangleCellLabels[role].toLowerCase()}`}/>
    </div>}</div>
    </section>;
   })}
  </div>
  <aside className="cart-summary triangle-cart-summary" aria-label="Общий итог">
   <h2>Три заказа · один платёж</h2>
   <dl><div className="cart-total"><dt>Итого без доставки и налогов</dt><CartTotalAmount value={formatCents(total)}/></div>
    {points!=null&&<div><dt>Баллы за товары</dt><dd>{formatPoints(points)}</dd></div>}</dl>
   {(missingActivity||lackingStatus)&&<div className="triangle-cart-warning" role="status">
    <p>ВЗР и баллы с покупок нижних ячеек уйдут компании: у основной ячейки не будет {missingActivity?(lackingStatus?'активности и статуса':'активности'):'статуса'}.</p>
    {missingActivity&&<Button {...ui} label="Добавить активность" size="40" disabled={blocked} onClick={()=>update('main','activity',1)}/>}
   </div>}
   {missing&&<p className="profile-error" role="alert">Добавьте хотя бы один товар в {cellTarget[missing[0]]} ячейку.</p>}
   <Button {...ui} label="Оформить заказ" tone="Primary" disabled={blocked||!!missing} onClick={onCheckout}/>
  </aside>
  {picker&&<TrianglePicker {...{ui}} role={picker} lines={groups.find(([role])=>role===picker)[1]} update={(...args)=>update(picker,...args)} onClose={()=>setPicker('')}/>}
 </>;
}

function CartStatus({ui,progress,forOther}){
 const {next,total,threshold,remains,earned,extra}=progress;
 if(!next)return null;
 return <section className="cart-status" aria-label="До статуса">
  <div className="cart-status-title">
   <h3>До статуса «{next.name}»</h3>
   <FinanceInfo {...ui} label="Какие покупки учитываются" text="Засчитываются покупки продукции. Пополнение счёта и онлайн-сервисы в сумму для статуса не входят."/>
  </div>
  <p>{remains>0?formatCents(remains*100):'После оплаты — статус «'+earned.name+'»'}</p>
  <ProgressMeter compact value={total} max={threshold} label="Прогресс до статуса"/>
  {forOther&&<p className="cart-status-note">Этот заказ оформляется на другую ячейку. Сумма покупки не увеличит ваш прогресс.</p>}
  {extra>0&&next.threshold<threshold&&<p className="cart-status-note">Для повышения нужна дополнительная покупка продукции на {formatCents(extra*100)}.</p>}
 </section>;
}

export default function Cart({draft,setDraft,deliveryProfile,activeCell,referringPartner,Shared,db,lines=[],onQuantity,onRemove,onCheckout,navigate,scenario='ready',onRetry,modal=false,onAdd,onWishlistSignIn,storeGuest=false,blocked=false,showPoints=false,statusProgress,triangle,setTriangle,setLines,triangleEligible=false,triangleOccupied=false,triangleActivityPaid=false,triangleStatusThreshold}){
 const wishes=useWishlist(),[removeTriangle,setRemoveTriangle]=useState(false);
 const recommendations=storeGuest?[]:wishes.ids.map(id=>products.find(p=>p.id===id&&p.id!=='training')).filter(Boolean);
 const resolved=lines.map(line=>{
  const product=catalog.find(p=>p.id===line.productId);
  return {...line,product,quantity:quantityOf(line.quantity),unit:unitPriceCents(line,product)};
 }).filter(line=>line.product);
 const totalCents=resolved.reduce((total,{unit,quantity})=>total+unit*quantity,0);
 const points=showPoints?goodsPoints(resolved):null;
 const itemCount=resolved.reduce((sum,line)=>sum+line.quantity,0);
 const empty=scenario==='empty'||!resolved.length;
 const canBuild=!storeGuest&&setTriangle&&setLines&&(triangle||triangleEligible||triangleOccupied);
 const ui={Shared,db};
 const ownOnly=resolved.some(line=>line.productId==='pulse-topup');
 const showRecipient=!!setDraft&&!storeGuest&&!triangle&&!empty&&!['loading','error'].includes(scenario);
 const payerCells=showRecipient?(activeCell?[activeCell]:ownedOrderCells(scenario,draft.guestAccount)):[];
 const selected=payerCells.some(cell=>cell.id===currentCellId(draft?.payerCell));
 const ready=!showRecipient||(draft.forOther?!!draft.recipientCell&&(payerCells.length===1||selected):selected);
 const addToWishlist=product=>{
  if(storeGuest){requestWishlistSignIn(product.id,onWishlistSignIn);return;}
  if(wishes.add(product.id))wishes.notify('Добавлено в список желаний');
 };
 return <div className={'profile cart'+(modal?' cart-in-modal':'')}>
  <WishlistNotice notice={wishes.notice} inline={modal}/>
  <CheckoutProgress step={0}/>
  {!modal&&<div className="cart-back"><BackButton {...{Shared,db}} label="Вернуться к магазину" onClick={()=>navigate('shop')}/></div>}
  {canBuild&&(triangle||(!draft?.forOther&&!empty))&&scenario!=='loading'&&scenario!=='error'&&<section className="triangle-cart-recipient">
   {triangle&&<p><strong>На кого</strong><span>На себя</span></p>}
   {triangleOccupied&&!triangle?<p className="cart-summary-details">Место под ячейкой уже занято. Нижние ячейки можно открыть в Бизнес-центре после оплаты активности.</p>:<div className="triangle-cart-switch">
    <span>Строю треугольник</span>
    <FinanceInfo {...ui} label="Что такое треугольник" text="Две ваши ячейки встают прямо под основной — слева и справа. Вы получаете ВЗР с их покупок. Три заказа — один платёж."/>
    <Shared.Toggle group={db.components.find(item=>item.name==='Boris / Switch')} value={!!triangle} disabled={blocked} ariaLabel="Строю треугольник" onChange={enabled=>{if(enabled){setDraft?.(d=>({...d,forOther:false,recipientChosen:true,recipientCell:null,committedRecipient:null}));setTriangle(startTriangle());}else setRemoveTriangle(true);}}/>
   </div>}
  </section>}
  {removeTriangle&&<CabinetDialog {...ui} title="Убрать корзины левой и правой ячеек?" onClose={()=>setRemoveTriangle(false)} footer={dismiss=><><Button {...ui} label="Отмена" onClick={dismiss}/><Button {...ui} label="Убрать корзины" tone="Primary" onClick={()=>{setTriangle(null);setRemoveTriangle(false);}}/></>}><p>Товары основной ячейки останутся в корзине.</p></CabinetDialog>}
  {scenario==='loading'?<CartLoading/>:scenario==='error'?<section className="cart-state" role="alert"><h2>Не удалось загрузить корзину</h2><p>Попробуйте ещё раз.</p><Button {...{Shared,db}} label="Повторить" tone="Primary" onClick={onRetry}/></section>:triangle&&canBuild?<TriangleCart {...{ui,lines,triangle,setTriangle,onCheckout,blocked,showPoints,triangleActivityPaid,triangleStatusThreshold}} updateMain={setLines}/>:empty?<><EmptyState as="section" className="cart-state" illustration="cart" title="В корзине пока пусто" description="Выберите продукты в маркетплейсе."><Button {...{Shared,db}} label="Перейти в маркетплейс" tone="Primary" onClick={()=>navigate('shop')}/></EmptyState>
  {recommendations.length>0&&<section className="cart-wishes"><h2>Из списка желаний</h2><div className="cart-wish-list">{recommendations.map(product=><div key={product.id} className="cart-wish-item"><AssetImage asset={product.image} alt=""/><span>{product.name}</span><Button {...{Shared,db}} label="В корзину" ariaLabel={'В корзину: '+product.name} size="40" disabled={blocked||!onAdd} onClick={()=>onAdd(product.id,1)}/></div>)}</div></section>}</>:<div className="cart-layout">
   <section className="cart-items" aria-label="Товары в корзине">{resolved.map(line=>{
    const {product,quantity,unit}=line;
    const points=showPoints?linePoints(line):null;
    return <article className="cart-item" key={product.id}>
    <div className="cart-art">{product.image&&<AssetImage asset={product.image} alt={product.name}/>}</div>
    <div className="cart-product-copy"><h2>{product.name}</h2><p>{product.description}</p><span className="cart-unit-price">{formatCents(unit)} за {product.items?'набор':'шт.'}</span>{points!=null&&<span className="cart-unit-price cart-item-points">{formatPoints(points)}</span>}
     {product.id!=='pulse-topup'&&product.id!=='activity'&&<div className="cart-wishlist-action">
      <Button {...ui} label={!storeGuest&&wishes.ids.includes(product.id)?'В списке желаний':'В список желаний'} tone="Ghost" size="40" disabled={!storeGuest&&wishes.ids.includes(product.id)} onClick={()=>addToWishlist(product)}/>
     </div>}
    </div>
    <div className="cart-item-purchase">
     <strong className="cart-line-total" aria-label={`Сумма за ${product.name}`}>{formatCents(unit*quantity)}</strong>
     <div className="cart-line-actions">
      {!['pulse-topup','a-scan'].includes(product.id)&&<QuantityControl {...{Shared,db}} value={quantity} increaseDisabled={blocked} label={`Количество ${product.name}`} onChange={value=>onQuantity(product.id,value)}/>}
      <Button {...{Shared,db}} icon="Boris / Icon / Trash action" label={`Удалить ${product.name}`} size="40" tone="Ghost" onClick={()=>onRemove(product.id)}/>
     </div>
    </div>
    </article>;
   })}</section>
   <aside className="cart-summary" aria-label="Итог корзины">
    {showRecipient&&<section className="cart-recipient"><h2>На кого</h2>
     <CheckoutRecipient {...ui} {...{draft,setDraft,scenario,activeCell,ownOnly,deliveryProfile}} requireCellSelection/>
    </section>}
    <h2>Ваш заказ</h2>
    <dl><div><dt>Товары · {itemCount} шт.</dt><CartTotalAmount value={formatCents(totalCents)}/></div>
     <div className="cart-total"><dt>Итого без доставки и налогов</dt><CartTotalAmount value={formatCents(totalCents)}/></div>
     {points!=null&&<div><dt>Баллы за товары</dt><dd>{formatPoints(points)}</dd></div>}</dl>
    {statusProgress&&<CartStatus ui={ui} progress={statusProgress} forOther={draft?.forOther}/>}
    {referringPartner&&<p className="cart-summary-details">Партнёр заказа · <strong>{referringPartner.name}</strong></p>}
    <p className="cart-summary-details">Доставка и налоги — на следующих шагах.</p>
    {!ready&&<p className="cart-recipient-hint">{recipientHint}</p>}
    <Button {...{Shared,db}} label="Оформить заказ" tone="Primary" disabled={blocked||!ready} onClick={onCheckout}/>
   </aside>
  </div>}
 </div>;
}
