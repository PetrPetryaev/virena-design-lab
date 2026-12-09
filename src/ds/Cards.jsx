import React from 'react';
import '../cabinet/components/overview.css';
import '../cabinet/components/overview-variants.css';
import '../cabinet/components/cards.css';

/** Shared identity shell: hidden content reserves geometry and is removed from tab order. */
export function IdentityCard({kind='profile',label,state='ready',fallback,children,surface='white'}){
 return <section className={`overview-card overview-${kind}`} data-surface={surface} aria-label={label} aria-busy={state==='loading'}>
  {state!=='ready'&&fallback}
  <div className={`overview-identity-content${state==='ready'?'':' is-pending'}`} aria-hidden={state!=='ready'} inert={state!=='ready'?true:undefined}>{children}</div>
 </section>;
}
/** One horizontal card for notices and package offers; icon, copy and action are slots. */
export function BannerCard({loading=false,kind='notice',label,title,description,price,icon,action,surface=kind==='notice'?'white':'soft',attention=false}){
 if(kind==='marketplace')return <aside className="market-banner" aria-label={label}><strong>{title}</strong>{action}</aside>;
 if(kind==='network')return <aside className="network-notice" aria-label={label}><div><strong>{title}</strong><p>{description}</p></div>{action}</aside>;
 const notice=kind==='notice';
 const IconTag=notice?'span':'div';
 return <section className={`${notice?'overview-notice':'overview-option overview-package'}${loading?' card-loading':''}${attention?' is-attention':''}`} aria-busy={loading} inert={loading?true:undefined} data-surface={surface} aria-label={label}>
  <IconTag className={notice?'overview-notice-icon':'overview-art overview-art-package'} aria-hidden="true">{icon}</IconTag>
  <div className="banner-copy"><h3>{title}</h3><p>{description}</p>{price&&<strong className="overview-price">{price}</strong>}</div>{action}
 </section>;
}
