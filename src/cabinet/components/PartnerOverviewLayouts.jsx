import {CabinetControlSize} from '../../ds/CabinetControlSize.js';
import React,{useEffect,useRef} from 'react';
import './partner-overview-layouts.css';

export function OverviewColumns({profile,rail,children,mainFirst=false}){
 const shortcuts=useRef(null);
 useEffect(()=>{
  const rail=shortcuts.current;
  if(!rail)return;
  const main=rail.closest('.cab-main');
  const measure=()=>rail.style.setProperty('--rail-space',(main.clientHeight-parseFloat(getComputedStyle(main).paddingTop)-rail.getBoundingClientRect().height)+'px');
  const observer=new ResizeObserver(measure);
  measure();
  observer.observe(main);
  observer.observe(rail);
  return ()=>observer.disconnect();
 },[]);
 const sidebar=<div ref={shortcuts} role="complementary" className="pd-partner-column pd-partner-shortcuts" aria-label="Быстрый доступ">{rail}</div>;
 return <div className="pd-layout pd-desk pd-partner-columns" data-layout="desk">
  {profile}
  {!mainFirst&&sidebar}
  <div className="pd-partner-column pd-partner-main">{children}</div>
  {mainFirst&&sidebar}
 </div>;
}

export function PartnerMemberSummary({identity,rank,sponsor,button,navigate,partner=true}){
 const combined=partner&&document.documentElement.hasAttribute('data-gumloop-trial');
 return <section className={`pd-member-summary${combined?' pd-member-summary-combined':''}`} aria-label="Карточка участника">
  <div className="pd-layout-person">{identity}</div>
  {rank&&<div className="pd-overview-profile-rank">{rank}</div>}
  {combined&&<><div className="pd-member-cover-actions">{button('В каталог',()=>navigate('shop'))}{button('Новый заказ',()=>navigate('shop','new-order'),'Primary')}</div><CabinetControlSize.Provider value="40"><div className="pd-member-extra">{sponsor}{button('Поддержка',()=>navigate('support'))}</div></CabinetControlSize.Provider></>}
 </section>;
}

export default function PartnerOverviewLayouts({version,identity,rank,sidebar,invite,lead,children,sponsor,button,navigate,partner}){
 const profile=<PartnerMemberSummary {...{identity,rank,sponsor,button,navigate,partner}}/>;
 return <div className="pd-layout pd-desk" data-layout="desk" data-overview-version={version}>
  {version==='desk'?<>
   {lead}
   {profile}
   <div className="pd-overview-main">{children}</div>
   <div className="pd-overview-rail">{invite}{sidebar}</div>
  </>:<>
   <div className={invite?'pd-overview-intro':undefined}>{profile}{invite}</div>
   {lead}
   {children}
   {sidebar}
  </>}
 </div>;
}
