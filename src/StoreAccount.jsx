import React,{useEffect,useRef,useState} from 'react';
import CabinetErrorState from './cabinet/components/CabinetErrorState.jsx';
import {storeAccountPages} from './commerceRoutes.js';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import Orders from './cabinet/components/Orders.jsx';
import StoreWishlist from './StoreWishlist.jsx';
import Profile from './cabinet/components/Profile.jsx';
import StoreAccountAddresses from './cabinet/components/StoreAccountAddresses.jsx';

export default function StoreAccount({Shared,db,page,navigate,scenario,photo,storeGuest,registerGuard,onSignIn,sessionOrders,triangleCell,triangleHistory,orderId,onCloseLinkedOrder,onOrderAction,onProduct,role,blocked,cartLines,onAdd,onQuantity,onRemove}){
 const section=storeAccountPages.find(item=>item.key===page);

 const [retry,setRetry]=useState(null);
 const guestRedirect=useRef(false);
 useEffect(()=>{
  if(storeGuest&&!guestRedirect.current&&!history.state?.accountSignInOffered){
   guestRedirect.current=true;
   history.replaceState({...history.state,accountSignInOffered:true},'',location.href);
   onSignIn();
  }
 },[storeGuest,onSignIn]);
 const failed=scenario==='error'&&retry!==page;
 const contentScenario=scenario==='error'?'ready':scenario;
 if(storeGuest)return <section className="profile profile-card">
  <h2>{section.label}</h2>
  <p>Войдите, чтобы открыть этот раздел.</p>
  <CabinetButton Shared={Shared} db={db} label="Войти в аккаунт" onClick={onSignIn}/>
 </section>;

 return <>
  <div className="cab-page-heading"><h1>Личный кабинет</h1></div>
  <Profile accountRole={role} intent={scenario==='verify-email'?'verify':scenario} {...{Shared,db,photo,registerGuard}} scenario={section.profileTab&&!['loading','error'].includes(scenario)?scenario:'ready'} marketplace initialTab={section.profileTab}
   navigation={{items:storeAccountPages.map(({key,label})=>({value:key,label})),value:page,onChange:navigate}}>
   {scenario==='loading'?<div className="profile-state" role="status" aria-label="Загрузка данных"><div className="profile-skeleton"/><div className="profile-skeleton"/></div>:
    failed?<CabinetErrorState {...{Shared,db}} title="Не удалось загрузить данные" label="Обновить" onRetry={()=>setRetry(page)}/>:
    page==='account-addresses'?<StoreAccountAddresses key={scenario} scenario={contentScenario} {...{Shared,db}}/>:
    page==='account-orders'?<Orders marketplace key={scenario} scenario={contentScenario} {...{Shared,db,navigate,sessionOrders,triangleCell,triangleHistory,orderId,onCloseLinkedOrder,onOrderAction,onProduct,role,blocked}}/>:
    page==='account-wishlist'?<StoreWishlist key={scenario} showPoints={role==='partner'} scenario={contentScenario} {...{Shared,db,navigate,blocked,cartLines,onAdd,onQuantity,onRemove}}/>:null}
  </Profile>
 </>;
}
