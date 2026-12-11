import React,{useEffect,useState} from 'react';
import {formatPrice} from '../../numberFormat.js';
import {subscriptionOffers} from '../../storePrices.js';
import {formatUserTime} from '../../userTime.js';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import {DialogContents} from './Profile.jsx';
import {orderCell} from './commerceData.js';
import {ordersFor} from './ordersData.js';
import {getProfileSession,updateProfileSession,useProfileSession} from './profileSession.js';
import {renewalRestriction,subscriptionsForCell} from './subscriptionRenewal.js';

const renewalTerms='При продлении оплата списывается с бонусного счёта в пределах допустимой доли, затем с балансового счёта и с привязанной карты. Вы получите уведомление о результате.';
const mainCell={...orderCell(),isMain:true};
const termsByPeriod={day:'день',month:'месяц',year:'год'};

export default function FinanceSubscriptions({Shared,db,navigate,recentOrders,activeCell=mainCell,scenario,inheritance,blocked,passwordLocked}){
 const profile=useProfileSession();
 const [pending,setPending]=useState(null);
 const subscriptions=subscriptionsForCell([...ordersFor(),...recentOrders],activeCell,scenario);
 const restriction=renewalRestriction({blocked,inheritance});
 const passwordRestriction=passwordLocked?'Подтверждение финансовым паролем временно недоступно.':'';
 useEffect(()=>{setPending(null);},[activeCell.id,restriction,passwordRestriction,scenario]);
 const setRenewal=(family,sku)=>{
  const saved=getProfileSession().subscriptionRenewals??{};
  updateProfileSession({subscriptionRenewals:{...saved,[activeCell.id]:{...saved[activeCell.id],[family]:sku}}});
  setPending(null);
 };
 const now=Date.now();
 return <ProfileCard title="Подписки" className="fd-card finance-subscriptions">
  {subscriptions.length===0?<div className="finance-subscription-empty">
   <p>У этой ячейки пока нет подписок.</p>
   <Button {...{Shared,db}} size="40" label="Перейти в каталог" onClick={()=>navigate('shop')}/>
  </div>:<>
   {(restriction||passwordRestriction)&&<p className="finance-muted">{restriction||passwordRestriction}</p>}
   <ul className="finance-subscription-list">{subscriptions.map(subscription=>{
    const {family,name,sku,end}=subscription;
    const {period,price}=subscriptionOffers[sku];
    const active=end>now;
    const enabled=profile.subscriptionRenewals?.[activeCell.id]?.[family]===sku;
    return <li key={family}>
     <div className="finance-subscription-copy">
      <strong>{name}</strong>
      <span>{active?'Действует до ':'Закончилась '}{formatUserTime(new Date(end).toISOString(),{dateStyle:'medium'})}</span>
      {active&&<span>{formatPrice(price)} за {termsByPeriod[period]} · {enabled?(restriction?'Автопродление приостановлено':'Автопродление включено'):'Автопродление выключено'}</span>}
     </div>
     <div className="finance-actions">
      {active?<Button {...{Shared,db}} size="40" label={enabled?'Выключить автопродление':'Включить автопродление'}
       ariaLabel={`${enabled?'Выключить':'Включить'} автопродление ${name}`}
       disabled={!enabled&&Boolean(restriction||passwordRestriction)} onClick={()=>enabled?setRenewal(family,null):setPending(subscription)}/>
       :<Button {...{Shared,db}} size="40" label="Продлить подписку" ariaLabel={`Продлить подписку ${name}`}
        onClick={()=>navigate('shop',`product:${sku}`)}/>}
     </div>
    </li>;
   })}</ul>
  </>}
  {pending&&!restriction&&!passwordRestriction&&<Dialog {...{Shared,db}} title="Включить автопродление" onClose={()=>setPending(null)}>
   <div className="finance-dialog-content">
    <p><strong>{pending.name} · {formatPrice(subscriptionOffers[pending.sku].price)}</strong> за {termsByPeriod[subscriptionOffers[pending.sku].period]}</p>
    <p>{renewalTerms}</p>
    <p>При блокировке аккаунта и оформлении наследства автопродление приостанавливается.</p>
    <DialogContents {...{Shared,db}} dialog={{kind:'financial-confirm',externalTitle:true}} setDialog={next=>{
     setPending(null);
     if(next?.kind==='restore-financial')navigate('security','restore-financial');
    }} financialAction={()=>setRenewal(pending.family,pending.sku)}/>
   </div>
  </Dialog>}
 </ProfileCard>;
}
