import {createPortal} from 'react-dom';
import React,{useState} from 'react';
import {partnerPackages} from './cabinet/components/packageData.js';
import Dialog from './cabinet/components/CabinetDialog.jsx';
import ProgressMeter from './ds/ProgressMeter.jsx';
import Button from './cabinet/components/CabinetButton.jsx';
import {isSubscription} from './storePrices.js';
import {products,hrefFor} from './Storefront.jsx';
import {departments} from './storeDiscovery.js';
import {useWishlist} from './useWishlist.js';
import VirenaWordmark from './ds/VirenaWordmark.jsx';

export function WishCount(){const {ids}=useWishlist();return ids.length>0&&<small className="cab-nav-count">{ids.length}</small>;}
export function statusAfterCart(current,lines,forOther=false,scenario){
 const credited=partnerPackages.find(p=>p.name===current)?.threshold||0;
 const next=partnerPackages.find(p=>p.threshold>credited);
 const eligible=products.filter(p=>p.category!=='online'||isSubscription(p.id));
 const total=credited+(forOther?0:lines.reduce((n,l)=>n+(eligible.find(p=>p.id===l.productId)?.price||0)*l.quantity,0));
 const extra=scenario==='upgrade-150'?1000:scenario==='upgrade-300'?2000:0;
 const threshold=next?next.threshold+(next===partnerPackages[0]?0:extra):0;
 return {next,credited,eligible,total,threshold,extra,remains:Math.max(0,threshold-total),earned:partnerPackages.filter((p,i)=>total>=p.threshold+(i?extra:0)).at(-1)};
}
export function StatusProgress({Shared,db,current,lines,forOther,member,navigate,scenario}){
 const [open,setOpen]=useState(false),[compact,setCompact]=useState(()=>{try{return localStorage.getItem('virena-market-status-compact')==='1';}catch{return false;}});
 function toggleSize(){setCompact(!compact);try{localStorage.setItem('virena-market-status-compact',compact?'0':'1');}catch{}}

 const {credited,next,eligible,total,remains,earned,threshold,extra}=statusAfterCart(current,lines,forOther,scenario);
 if(!next)return null;
 const caption=remains?(total>credited?'С корзиной до статуса':'До статуса')+' «'+next.name+'» осталось '+remains+' €':'С этой корзиной — статус «'+earned.name+'»';
 const suggestions=eligible.slice().sort((a,b)=>(a.price>=remains?0:1)-(b.price>=remains?0:1)||(a.price>=remains?a.price-b.price:b.price-a.price)).slice(0,4);
 return <div className="market-progress" data-compact={compact} data-header-tooltip={caption}><button type="button" aria-label={caption} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><span>{caption}</span>
  {compact
   ? <span className="market-status-ring" aria-hidden="true" style={{'--progress':Math.min(100,total/threshold*100)+'%'}}/>
   : <ProgressMeter value={total} max={threshold} label="Прогресс до статуса" compact/>}</button>{open&&<Dialog {...{Shared,db}} title="Ваш статус" onClose={()=>setOpen(false)} footer={<Button {...{Shared,db}} label="В корзину" tone="Primary" onClick={()=>{setOpen(false);navigate('cart');}}/>}><h3>{caption}</h3><button className="batch-select" onClick={()=>{toggleSize();setOpen(false);}}>{compact?'Развернуть индикатор':'Свернуть индикатор'}</button>{extra>0&&<p>Дополнительное условие для повышения · продукция на {extra} €.</p>}<p>В сумму для статуса входят покупки товаров и подписок за 90 дней.</p>{member==='frozen'&&<p>Новый статус начнёт действовать после продления активности.</p>}<dl>{partnerPackages.map(p=><div className="market-stat-row" key={p.name}><dt>{p.name}{p.name===current?' · Текущий':''}</dt><dd>{p.threshold} €</dd></div>)}</dl>{remains>0&&<><h3>Добрать до статуса</h3>{suggestions.map(p=><a className="market-stat-row" href={hrefFor(p.id)} key={p.id}><span>{p.name} · {p.price} €</span><small>{p.price>=remains?'Закроет порог':'Останется '+(remains-p.price)+' €'}</small></a>)}</>}</Dialog>}</div>;
}
export function MarketFooter({Shared,db}){
 const [info,setInfo]=useState(''),[cookie,setCookie]=useState(()=>{try{return !localStorage.getItem('virena-cookie-choice');}catch{return false;}});
 React.useEffect(()=>{const open=()=>setInfo('Публичная оферта');window.addEventListener('virena:open-offer',open);return ()=>window.removeEventListener('virena:open-offer',open);},[]);
 return <div className="market-footer"><VirenaWordmark/><div><strong>Каталог</strong>{Object.entries(departments).map(([key,[name]])=><a key={key} href={hrefFor('',key,'')}>{name}</a>)}<a href="?tab=store&page=store-offers">Акции</a></div>{[['Покупателям','Доставка и оплата','Возврат товара','Поддержка'],['Документы','Политика конфиденциальности','Политика cookie','Пользовательское соглашение','Публичная оферта']].map(([group,...items])=><div key={group}><strong>{group}</strong>{items.map(label=><button key={label} onClick={()=>setInfo(label)}>{label}</button>)}</div>)}<small>© Virena, {new Date().getFullYear()}</small>{cookie&&createPortal(
  <div role="region" className="market-cookie" aria-label="Использование cookie">
   <span>Используем cookie для работы магазина.</span>
   <Button {...{Shared,db}} size="40" tone="Primary" label="Понятно" onClick={()=>{setCookie(false);try{localStorage.setItem('virena-cookie-choice','accepted');}catch{}}}/>
  </div>,document.body)}{info&&<Dialog {...{Shared,db}} title={info} onClose={()=>setInfo('')}><p>{({'Доставка и оплата':'При оформлении заказа выберите доступный способ получения и оплаты. Для онлайн-продуктов доставка не нужна.','Поддержка':'Если вопрос касается покупки, откройте заказ и выберите «Вопрос по заказу».','Возврат товара':'Условия возврата зависят от типа товара. Обратитесь в поддержку из заказа.'})[info]||'Документ пока недоступен.'}</p></Dialog>}</div>;
}
