import React,{useLayoutEffect,useRef} from 'react';
import {useWishlist,requestWishlistSignIn} from '../../useWishlist.js';
import {WishlistNotice} from '../../WishlistControls.jsx';
import {products,AssetImage} from '../../Storefront.jsx';
import {formatCents} from '../../numberFormat.js';
import Button from './CabinetButton.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import './profile.css';
import './cart.css';

const quantityOf=value=>Number.isSafeInteger(value)&&value>0?value:1;

import QuantityControl from '../../ds/QuantityControl.jsx';
export {default as QuantityControl} from '../../ds/QuantityControl.jsx';

function CartTotalAmount({value}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const amount=ref.current, row=amount.parentElement;let active=true;
  const fit=()=>{
   if(!active)return;
   amount.style.fontSize='';
   const size=parseFloat(getComputedStyle(amount).fontSize);
   for(let current=size;amount.scrollWidth>amount.clientWidth+1&&current>10;){
    current=Math.max(10,current*amount.clientWidth/amount.scrollWidth*.99);
    amount.style.fontSize=current+'px';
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

export default function Cart({referringPartner,Shared,db,lines=[],onQuantity,onRemove,onCheckout,navigate,scenario='ready',onRetry,modal=false,onAdd,storeGuest=false,onWishlistSignIn,blocked=false}){
 const wishes=useWishlist();
 const recommendations=storeGuest?[]:wishes.ids.map(id=>products.find(p=>p.id===id&&p.id!=='training')).filter(Boolean);
 function saveWish(product){
  if(storeGuest){requestWishlistSignIn(product.id,onWishlistSignIn);return;}
  if(wishes.add(product.id))wishes.notify('Добавлено в список желаний');
 }
 const resolved=lines.map(line=>({product:products.find(p=>p.id===line.productId),quantity:quantityOf(line.quantity)})).filter(line=>line.product);
 const totalCents=resolved.reduce((total,{product,quantity})=>total+Math.round(product.price*100)*quantity,0);
 const itemCount=resolved.reduce((sum,line)=>sum+line.quantity,0);
 const empty=scenario==='empty'||!resolved.length;
 return <div className={'profile cart'+(modal?' cart-in-modal':'')}>
  {!modal&&<div className="cart-back"><Button {...{Shared,db}} label="Вернуться к магазину" tone="White" leadingIconContent={<Shared.Icon name="return-to-list"/>} onClick={()=>navigate('shop')}/></div>}
  {scenario==='loading'?<CartLoading/>:scenario==='error'?<section className="cart-state" role="alert"><h2>Не удалось загрузить корзину</h2><p>Попробуйте ещё раз.</p><Button {...{Shared,db}} label="Повторить" tone="Primary" onClick={onRetry}/></section>:empty?<><section className="cart-state"><EmptyIllustration kind="cart"/><h2>В корзине пока пусто</h2><p>Выберите продукты в маркетплейсе.</p><Button {...{Shared,db}} label="Перейти в маркетплейс" tone="Primary" onClick={()=>navigate('shop')}/></section>
  {recommendations.length>0&&<section className="cart-wishes"><h2>Из списка желаний</h2><div className="cart-wish-list">{recommendations.map(product=><div key={product.id} className="cart-wish-item"><AssetImage asset={product.image} alt=""/><span>{product.name}</span><Button {...{Shared,db}} label="В корзину" ariaLabel={'В корзину: '+product.name} size="40" disabled={blocked||!onAdd} onClick={()=>onAdd(product.id,1)}/></div>)}</div></section>}</>:<div className="cart-layout">
   <section className="cart-items" aria-label="Товары в корзине">{resolved.map(({product,quantity})=><article className="cart-item" key={product.id}>
    <div className="cart-art"><AssetImage asset={product.image} alt={product.name}/></div>
    <div className="cart-product-copy"><h2>{product.name}</h2><p>{product.description}</p><span className="cart-unit-price">{formatCents(Math.round(product.price*100))} за {product.items?'набор':'шт.'}</span></div>
    <div className="cart-item-bottom"><div className="cart-item-controls"><QuantityControl {...{Shared,db}} value={quantity} increaseDisabled={blocked} label={`Количество ${product.name}`} onChange={value=>onQuantity(product.id,value)}/></div>
    <div className="cart-line-actions"><Button {...{Shared,db}} label={!storeGuest&&wishes.ids.includes(product.id)?"В списке желаний":"В список желаний"} size="40" tone="Ghost" disabled={!storeGuest&&wishes.ids.includes(product.id)} onClick={()=>saveWish(product)}/><strong className="cart-line-total" aria-label={`Сумма за ${product.name}`}>{formatCents(Math.round(product.price*100)*quantity)}</strong><Button {...{Shared,db}} icon="Boris / Icon / Trash action" label={`Удалить ${product.name}`} size="40" tone="Ghost" onClick={()=>onRemove(product.id)}/></div></div>
   </article>)}</section>
   <aside className="cart-summary" aria-label="Итог корзины">
    <h2>Ваш заказ</h2>
    <dl><div><dt>Товары · {itemCount} шт.</dt><CartTotalAmount value={formatCents(totalCents)}/></div>
     <div className="cart-total"><dt>Итого без доставки и налогов</dt><CartTotalAmount value={formatCents(totalCents)}/></div></dl>
    {referringPartner&&<p className="cart-summary-details">Партнёр заказа · <strong>{referringPartner.name}</strong></p>}
    <p className="cart-summary-details">Доставка и налоги — на следующих шагах.</p>
    <Button {...{Shared,db}} label="Перейти к оформлению" tone="Primary" disabled={blocked} onClick={onCheckout}/>
   </aside>
  </div>}
 <WishlistNotice notice={wishes.notice} inline={modal}/>
 </div>;
}
