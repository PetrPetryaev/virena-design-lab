import React from 'react';
import Button from './CabinetButton.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import {products} from '../../Storefront.jsx';
import {partnerPackages} from './packageData.js';
import {isSubscription,subscriptionOffers} from '../../storePrices.js';
import {formatPrice} from '../../numberFormat.js';
import VirenaWordmark from '../../ds/VirenaWordmark.jsx';
import './access-panel.css';

const standard=partnerPackages.find(pack=>pack.scenario==='package-standard'),pro=partnerPackages.find(pack=>pack.scenario==='package-pro');
const activityAccess={
 activity:{title:'Нужна активность',description:'Оплатите активность, чтобы открыть партнёрские разделы Бизнес-центра.',price:120,period:'за год',action:'Оплатить активность',next:'activity'},
 expired:{title:'Активность закончилась',description:'Продлите активность, чтобы восстановить доступ к партнёрским разделам.',price:240,period:'за год',action:'Восстановить активность',next:'restore'},
 grace:{title:'Льготное окно',description:'Продлите активность, чтобы сохранить накопленные баллы.',price:240,period:'за год',action:'Продлить активность',next:'renewal'},
 upgrade:{title:'Нужен статус «Профи»',description:'Раздел откроется со статусом «Профи». Статус повышается по сумме покупок.',price:pro.threshold-standard.threshold,period:'до следующего статуса',action:'Открыть каталог'},
 blocked:{title:'Аккаунт заблокирован',description:'Обратитесь в поддержку.'},
};

function accessDetails(intent){
 if(intent==='restore')return activityAccess.expired;
 const renewing=intent?.endsWith('-renewal');
 const id=renewing?intent.slice(0,-8):intent;
 const product=products.find(item=>item.id===id&&item.category==='online');
 if(!product)return activityAccess[intent]||activityAccess.expired;
 if(isSubscription(id)){
  const offer=subscriptionOffers[id];
  return {
   service:product.name,
   title:renewing?'Подписка закончилась':'Нужна подписка',
   description:'Подписку можно оформить в каталоге Бизнес-центра.',
   price:offer.price,
   period:{day:'за день',month:'за месяц',year:'за год'}[offer.period],
   action:'Открыть в каталоге',
   next:'product:'+id,
  };
 }
 return {
  service:product.name,
  title:'Продукт не куплен',
  description:`Купите ${product.name}, чтобы открыть доступ.`,
  price:product.price,
  action:product.price!=null?'Открыть продукт':undefined,
  next:'product:'+id,
 };
}

export default function AccessPanel({Shared,db,navigate,intent='expired',standalone=false,onExit}){
 const view=accessDetails(intent);
 return <section className={'access-panel'+(standalone?' is-standalone':'')} aria-label={view.service||'Доступ к разделу'}>
  {standalone&&<VirenaWordmark className="access-brand"/>}
  {intent==='blocked'?<CabinetErrorState Shared={Shared} db={db} title={view.title} description={view.description}
   icon={<span className="access-restriction-icon" aria-hidden="true"><Shared.Icon name="danger-triangle-outline"/></span>}
   label="Выйти" onRetry={onExit}/>:<div className="access-card">
   {view.service&&<p className="access-service">{view.service}</p>}
   <h2>{view.title}</h2><p>{view.description}</p>
   {view.price!=null&&<p className="access-price"><strong>{formatPrice(view.price)}</strong>{view.period&&<span>{view.period}</span>}</p>}
   {view.price==null&&view.period&&<p>{view.period}</p>}
   <div className="access-actions">
    {view.action&&<Button Shared={Shared} db={db} tone="Primary" disabled={view.disabled} label={view.action} onClick={()=>navigate('shop',view.next)}/>}
    {onExit&&<Button Shared={Shared} db={db} tone="Soft" label="Выйти" onClick={onExit}/>}
   </div>
  </div>}
 </section>;
}
