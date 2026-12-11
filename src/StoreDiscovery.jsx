import {shareIcon,shareLink} from './ds/linkActions.js';
import BackButton from './ds/BackButton.jsx';
import ActionDropdown from './ds/ActionDropdown.jsx';
import CatalogToolbar from './CatalogToolbar.jsx';
import {OfferCard, OfferDetailCard, OfferChip, OfferRankChip} from './cabinet/components/OfferPrimitives.jsx';
import {formatPrice} from './numberFormat.js';
import React,{useEffect,useRef,useState} from 'react';
import {departments,lookup} from './storeDiscovery.js';
import {storefrontProducts,AssetImage,hrefFor} from './Storefront.jsx';
import {getOffers} from './cabinet/components/offersData.js';
import {Terms} from './cabinet/components/PublicOffer.jsx';
import ProductArt from './cabinet/components/ProductArt.jsx';
import {HeaderIconButton} from './cabinet/components/ProductHeader.jsx';
import Button from './cabinet/components/CabinetButton.jsx';
import EmptyState from './ds/EmptyState.jsx';
import {storeReferrer} from './storeReferral.js';
import {useLocale} from './i18n.js';
import './store-discovery.css';

export function CategoryBanners({current,onSelect,loading=false}){
 return <nav className="store-departments" data-loading={loading||undefined} inert={loading} aria-label="Разделы каталога">
  {Object.entries(departments).map(([key,[,name,id]])=>{
   const selected=key===current, destination=selected?'all':key;
   return <a key={key} data-category={key} aria-current={selected?'page':undefined}
    aria-label={selected?name+' — снять фильтр':name} href={hrefFor('',destination,'')}
    onClick={e=>{if(onSelect&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();onSelect(destination);}}}>
    {!loading&&<AssetImage asset={storefrontProducts.find(p=>p.id===id).gallery[0]} alt=""/>}<strong>{name}</strong>
   </a>;
  })}
 </nav>;
}
export function StoreSearch({Shared,db,onOpen}){
 const params=new URLSearchParams(location.search);
 const [open,setOpen]=useState(params.get('search')==='open'),[q,setQ]=useState(params.get('q')||''),[category,setCategory]=useState('all'),[index,setIndex]=useState(-1);
 const [recent,setRecent]=useState(()=>{try{return (JSON.parse(localStorage.getItem('virena-recent-search'))||[]).filter(value=>typeof value==='string'&&value.trim().length>=2);}catch{return [];}});
 const root=useRef(null),panel=useRef(null),trigger=useRef(null),input=useRef(null);
 const [fieldBounds,setFieldBounds]=useState(null);
 useEffect(()=>{if(!open)return;const update=()=>{const header=root.current?.closest('.cab-header')?.getBoundingClientRect(),button=trigger.current?.getBoundingClientRect();if(header&&button){const inset=innerWidth<=900?16:header.right-button.right;setFieldBounds({left:header.left+inset,right:innerWidth-header.right+inset,top:button.top});}};update();window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);},[open]);
 function save(list){setRecent(list);try{localStorage.setItem('virena-recent-search',JSON.stringify(list));}catch{}}
 function close(){setOpen(false);requestAnimationFrame(()=>trigger.current?.querySelector('button')?.focus());}
 function results(value){if(value.trim()){if(value.trim().length>=2)save([value.trim(),...recent.filter(r=>r!==value.trim())].slice(0,5));location.assign(hrefFor('',category,value.trim()).replace(/[?&]search=open/,'') );}}
 useEffect(()=>{if(!open)return;input.current?.focus();const outside=e=>{if(!root.current?.contains(e.target))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
 const matches=lookup(storefrontProducts.filter(p=>category==='all'||p.category===category),q).items;
 function keys(e){if(!open||!panel.current)return;if(e.target.closest('.ds-action-dropdown'))return;const options=Array.from(panel.current.querySelectorAll('[data-suggestion]'));if(e.key==='Escape'){e.preventDefault();close();}if(['ArrowDown','ArrowUp'].includes(e.key)&&options.length){e.preventDefault();const next=(index+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;setIndex(next);options[next].focus();}if(e.key==='Enter'&&e.target===input.current){e.preventDefault();results(q);}}
 return <div className="market-search" ref={root} onKeyDown={keys}><span ref={trigger}><HeaderIconButton Shared={Shared} group={db.components.find(c=>c.name==='Boris / Icon button')} tone="Soft" label="Поиск по товарам" expanded={open} controls="market-search-panel" tooltip icon={<Shared.Icon name="Serach"/>} onClick={()=>{const current=new URLSearchParams(location.search);setCategory('all');setQ(current.get('q')||'');if(!open)onOpen?.();setOpen(!open);}}/></span>{open&&<><div className="expanding-search market-search-field" style={fieldBounds?{left:fieldBounds.left,right:fieldBounds.right,top:fieldBounds.top}:undefined}><span className="expanding-search-leading"><Shared.Icon name="Serach"/></span><input ref={input} type="search" aria-label="Найти продукт" placeholder="Поиск" value={q} onChange={e=>{setQ(e.target.value);setIndex(-1);}}/><span className="market-search-category"><ActionDropdown {...{Shared,db}} label="Категория поиска" triggerSize="32" triggerLabel={category==='all'?'Все категории':departments[category][0]} items={Object.entries({all:['Все категории'],...departments}).map(([key,[label]])=>({label,onClick:()=>{setCategory(key);input.current?.focus();}}))}/></span><HeaderIconButton Shared={Shared} group={db.components.find(c=>c.name==='Boris / Icon button')} tone="Ghost" label="Закрыть поиск" icon={<Shared.Icon name="Cross"/>} onClick={close}/><section ref={panel} id="market-search-panel" className="market-search-panel" aria-label="Поиск">
 {!q.trim()&&recent.length>0&&<strong>Недавние запросы</strong>}
 {!q.trim()&&recent.map(r=><div key={r}><button data-suggestion onClick={()=>results(r)}>{r}</button><button aria-label={'Удалить запрос '+r} onClick={()=>save(recent.filter(s=>s!==r))}>×</button></div>)}
 {q.trim().length>=2&&<>{Object.entries(departments).filter(([,v])=>v[0].toLowerCase().includes(q.toLowerCase())).map(([key,[name]])=><a data-suggestion key={key} href={hrefFor('',key,'')}>{name}</a>)}{matches.slice(0,5).map(p=><a data-suggestion key={p.id} href={hrefFor(p.id,category,'')}><ProductArt productId={p.id}/><strong>{p.name}</strong><span>{formatPrice(p.price)}</span></a>)}{matches.length?<button data-suggestion onClick={()=>results(q)}>Все результаты ({matches.length})</button>:<><p>Ничего не нашлось</p>{Object.entries(departments).map(([key,[name]])=><a key={key} data-suggestion href={hrefFor('',key,'')}>{name}</a>)}</>}</>}</section></div></>}</div>;
}
const marketCopy={
 ru:{title:'Акции',active:'Действующие',upcoming:'Скоро',empty:'Сейчас нет действующих акций',coming:'Новые акции скоро появятся',unavailable:'Недоступна вам',restricted:'Недоступные вам',show:'Показывать недоступные акции',new:'Новая',details:'Подробнее',back:'Все акции',ended:'Акция завершена',seeActive:'Смотрите действующие акции',start:'Акция начнётся',missing:'Акция не найдена',private:'Акция не найдена или недоступна',signIn:'Войти',loading:'Загрузка акций',loadingDetail:'Загрузка акции',loadFailed:'Не удалось загрузить акции',detailFailed:'Не удалось загрузить акцию',offline:'Нет интернета',retry:'Обновить',share:'Поделиться',copied:'Ссылка скопирована',link:'Ссылка на акцию',termsFile:'Условия акции',russian:'Описание доступно на русском языке'},
 en:{title:'Offers',active:'Active',upcoming:'Coming soon',empty:'There are no active offers',coming:'New offers are coming soon',unavailable:'Unavailable to you',restricted:'Unavailable to you',show:'Show unavailable offers',new:'New',details:'Details',back:'All offers',ended:'This offer has ended',seeActive:'See active offers',start:'This offer starts on',missing:'Offer not found',private:'Offer not found or unavailable',signIn:'Sign in',loading:'Loading offers',loadingDetail:'Loading offer',loadFailed:'Could not load offers',detailFailed:'Could not load this offer',offline:'No internet connection',retry:'Refresh',share:'Share',copied:'Link copied',link:'Offer link',termsFile:'Offer terms',russian:'The description is available in Russian'},
};
const publicMarketOffer=offer=>offer.public&&!offer.stars;
const marketPartner=({storeGuest,blocked,accountRole})=>!storeGuest&&!blocked&&accountRole==='partner';
export function marketOfferBadge({storeGuest,blocked,accountRole,eligibility,language,offerAccount}){
 const offers=getOffers({tab:'active',partner:eligibility,language}).filter(offer=>marketPartner({storeGuest,blocked,accountRole})||publicMarketOffer(offer));
 if(storeGuest||!accountRole)return offers.length>9?'9+':offers.length||'';
 const count=offers.filter(offer=>!offerAccount?.seenIds?.includes(offer.id)&&(offerAccount?.showUnavailable!==false||!offer.reasons.length)).length;
 return count>9?'9+':count||'';
}
const publicOfferText={
 'expert-week':{
  ru:{description:'Специальное предложение на комплект Virena Expert. В комплект входит прибор и доступ к вводному занятию.',details:['Комплект можно выбрать в каталоге в период акции.','Доступ к вводному занятию появится после оплаты комплекта.']},
  en:{description:'A special offer on the Virena Expert bundle. It includes the device and access to an introductory session.',details:['Select the bundle in the catalog while the offer is active.','Access to the introductory session becomes available after payment.']},
 },
};
function marketOfferCopy(offer,language,partner){
 if(partner)return offer;
 const hidden=/партн[её]р|ранг|структур|partner|rank|structure/i;
 const safe=publicOfferText[offer.id]?.[language]||{description:hidden.test(offer.description)?'':offer.description,details:offer.details.filter(line=>!hidden.test(line))};
 const attachment=offer.attachment&&safe.description?{...offer.attachment,publicText:[offer.title,safe.description,...safe.details].join('\n\n')}:null;
 return {...offer,...safe,attachment,audience:[]};
}
function MarketOfferLabels({offer,labels,seen,partner,guest,detail=false}){
 return <div className="offers-labels">
  {!guest&&!seen&&offer.status==='active'&&<OfferChip>{labels.new}</OfferChip>}
  {offer.timing&&offer.status!=='archive'&&!(detail&&offer.status==='upcoming')&&<OfferChip>{offer.timing}</OfferChip>}
  {partner&&!publicMarketOffer(offer)&&<OfferChip>{labels===marketCopy.en?'For partners':'Только для партнёров'}</OfferChip>}
  {partner&&offer.stars>0&&<OfferRankChip rank={offer.stars} locale={labels===marketCopy.en?'en':'ru'}/>}
  {offer.metTerms.filter((_,index)=>index!==offer.metRankIndex).map(term=><OfferChip key={term}>{term}</OfferChip>)}
  {!guest&&offer.reasons.length>0&&<OfferChip>{labels.unavailable}</OfferChip>}
 </div>;
}
function marketAction(offer,params){
 if(!offer.action?.href)return null;
 const url=new URL(offer.action.href,location.href);
 if(url.origin!==location.origin||url.searchParams.get('tab')!=='store'||!['shop','cart'].includes(url.searchParams.get('page')))return null;
 for(const key of ['visitor','member','lang'])if(params.has(key))url.searchParams.set(key,params.get(key));
 const referrer=storeReferrer(params);
 if(referrer)url.searchParams.set('ref',referrer.id);
 return url.href;
}
const MARKET_POSITION='virena-market-offers-position';
export function StoreOffers({storeGuest,blocked,accountRole,Shared,db,eligibility,offerAccount:account,onSignIn,shareRef}){
 const interfaceLanguage=useLocale();
 const params=new URLSearchParams(location.search);
 const requestedState=params.get('offerState');
 const guest=storeGuest||!accountRole||requestedState==='user-missing';
 const partner=marketPartner({storeGuest:guest,blocked,accountRole});
 const referrer=storeReferrer(params);
 const id=params.get('campaign');
 const sharedLanguage=referrer&&params.get('lang');
 const language=['ru','en'].includes(sharedLanguage)?sharedLanguage:interfaceLanguage;
 const labels=marketCopy[language];
 const [tab,setTab]=useState(params.get('offerTab')==='upcoming'?'upcoming':'active');
 const [retried,setRetried]=useState(false),[message,setMessage]=useState(''),[manualLink,setManualLink]=useState('');
 const state=retried?'ready':requestedState;
 const filters={partner:eligibility,language};
 const rawDetail=id&&['active','upcoming','archive'].flatMap(status=>getOffers({tab:status,...filters})).find(offer=>offer.id===id);
 const detail=rawDetail&&(partner||publicMarketOffer(rawDetail))?marketOfferCopy(rawDetail,language,partner):null;
 const ready=!['loading','error','offline'].includes(state);
 const offers=getOffers({tab,scenario:state==='empty'?'empty':'ready',...filters}).filter(offer=>partner||publicMarketOffer(offer)).map(offer=>marketOfferCopy(offer,language,partner));
 const available=offers.filter(offer=>guest||!offer.reasons.length);
 const unavailable=guest?[]:offers.filter(offer=>offer.reasons.length>0);

 const screenUrl=(campaign='',targetTab=tab)=>{
  const query=new URLSearchParams({tab:'store',page:'store-offers'});
  for(const key of ['visitor','member','accountAccess','ref','lang','lab'])if(params.has(key))query.set(key,params.get(key));
  if(targetTab==='upcoming')query.set('offerTab','upcoming');
  if(campaign)query.set('campaign',campaign);
  return '?'+query;
 };
 const scrollContainer=()=>document.querySelector('.cab-main');
 const saveScroll=()=>{try{sessionStorage.setItem(MARKET_POSITION,JSON.stringify({tab,y:scrollContainer()?.scrollTop||window.scrollY}));}catch{}};
 useEffect(()=>{
  if(id||!ready)return;
  let stored;try{stored=JSON.parse(sessionStorage.getItem(MARKET_POSITION));sessionStorage.removeItem(MARKET_POSITION);}catch{}
  if(stored?.tab!==tab)return;
  const frame=requestAnimationFrame(()=>{const area=scrollContainer();if(area&&area.scrollHeight>area.clientHeight)area.scrollTop=stored.y;else window.scrollTo(0,stored.y);});
  return ()=>cancelAnimationFrame(frame);
 },[id,tab,ready]);
 const markSeen=account.onSeen,seen=account.seenIds;
 useEffect(()=>{
  if(!guest&&ready&&detail?.status==='active'&&!seen.includes(id))markSeen(id);
 },[id,detail?.status,guest,ready,seen,markSeen]);
 useEffect(()=>{
  if(!id||detail?.status==='active'&&publicMarketOffer(detail)&&ready)return;
  const meta=document.createElement('meta');meta.name='robots';meta.content='noindex';document.head.append(meta);
  return ()=>meta.remove();
 },[id,detail?.status,detail?.public,detail?.stars,ready]);

 const switchTab=value=>{setTab(value);const url=new URL(location.href);if(value==='upcoming')url.searchParams.set('offerTab',value);else url.searchParams.delete('offerTab');history.replaceState(history.state,'',url);};
 const publicLink=()=>{
  const url=new URL(import.meta.env.BASE_URL,location.origin);
  url.search=new URLSearchParams({tab:'store',page:'store-offers',campaign:id,visitor:'guest'});
  if(partner&&/^VR-\d+$/.test(shareRef)){url.searchParams.set('ref',shareRef);url.searchParams.set('lang',language);}
  return url.href;
 };
 const share=async()=>{
  setMessage('');setManualLink('');
  const link=publicLink();
  try{if(await shareLink({title:detail.title,url:link})==='copied')setMessage(labels.copied);}catch{setManualLink(link);}
 };
 const back=<BackButton {...{Shared,db}} href={screenUrl()} label={labels.back}/>;
 const action=detail&&detail.status==='active'&&!blocked&&(guest||!detail.reasons.length)?marketAction(detail,params):null;
 const newThisVisit=useRef({id,unread:!seen.includes(id)});
 if(newThisVisit.current.id!==id)newThisVisit.current={id,unread:!seen.includes(id)};
 const errorBlock=<EmptyState className="market-offer-state" role="alert" illustration="search" title={state==='offline'?labels.offline:id?labels.detailFailed:labels.loadFailed}>
  <Button {...{Shared,db}} label={labels.retry} onClick={()=>setRetried(true)}/>
 </EmptyState>;

 if(id){
  if(state==='loading')return <article className="market-offers offers">{back}<div role="status" aria-label={labels.loadingDetail} className="offers-skeleton"/></article>;
  if(!ready)return <article className="market-offers offers offers-detail"><div>{back}</div>{errorBlock}</article>;
  if(!detail)return <article className="market-offers offers offers-detail"><div>{back}</div><EmptyState className="market-offer-state" illustration="search" title={rawDetail?labels.private:labels.missing}>
   {rawDetail&&guest&&(onSignIn?<Button {...{Shared,db}} label={labels.signIn} tone="Primary" onClick={onSignIn}/>:<a className="offer-primary-action" href={`?tab=flows&screen=login${referrer?'&ref='+encodeURIComponent(referrer.id):''}`}>{labels.signIn}</a>)}
  </EmptyState></article>;
  const publicFile=detail.attachment?.publicText;
  const isRussian=language==='en'&&/[А-Яа-яЁё]/.test(detail.title);
  return <article className="market-offers offers market-offer-detail">
   <div>{back}</div>
   <OfferDetailCard offer={detail} archived={detail.status==='archive'}
    share={publicMarketOffer(detail)&&<div className="market-offer-share"><Button {...{Shared,db}} label={labels.share} icon={shareIcon} size="40" onClick={share}/></div>}
    heading={<h2 lang={isRussian?'ru':undefined}>{detail.title}</h2>}
    summary={<><p className="offers-period">{detail.status==='upcoming'?`${labels.start} ${new Intl.DateTimeFormat(language,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(detail.start*86400000))}`:detail.status==='archive'?labels.ended:detail.period}</p><MarketOfferLabels {...{offer:detail,labels,partner,guest}} seen={!newThisVisit.current.unread} detail/></>}>
    {detail.status==='archive'?<a className="offers-archive-link" href={screenUrl('', 'active')}>{labels.seeActive}</a>:<>
     {!guest&&detail.reasons.length>0&&<p role="status"><strong>{labels.unavailable}.</strong> {detail.reasons.join(' · ')}</p>}
     {isRussian&&<p className="offers-period">{labels.russian}</p>}
     <Terms offer={publicFile?{...detail,attachment:null}:detail} language={language}/>
     {publicFile&&<div className="offer-terms"><a href={'data:text/plain;charset=utf-8,'+encodeURIComponent(publicFile)} download={detail.attachment.file}>{detail.attachment.name}</a></div>}

    </>}
    <div className="offers-detail-actions">
     {action&&<Button {...{Shared,db}} tone="Primary" href={action} label={detail.action.label}/>}

    </div>
    {message&&<span role="status">{message}</span>}
    {manualLink&&<label className="market-offer-share">{labels.link}<input readOnly value={manualLink} onFocus={event=>event.target.select()}/></label>}
   </OfferDetailCard>
  </article>;
 }
 const cards=items=><div className="offers-panel">{items.map(offer=><OfferCard key={offer.id} offer={offer} href={screenUrl(offer.id)} onOpen={saveScroll}
  meta={<div className="offers-labels"><span className="offers-period">{offer.period}</span><MarketOfferLabels {...{offer,partner,guest,labels}} seen={seen.includes(offer.id)}/></div>}
  action={<Button {...{Shared,db}} href={screenUrl(offer.id)} onClick={saveScroll} size="40" label={labels.details} ariaLabel={labels.details+': '+offer.title}/>}/>)}</div>;
 return <section className="market-offers offers">
  <h1>{labels.title}</h1>
  <CatalogToolbar {...{Shared,db}} items={['active','upcoming'].map(value=>({value,label:labels[value]}))} value={tab}
   onChange={switchTab} label={labels.title} idPrefix="market-offer-tab-" panelId="market-offers-panel"
   actions={!guest&&ready&&<label className="offers-filter"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Switch')} value={account.showUnavailable} onChange={account.onShowUnavailable} ariaLabel={labels.show}/><span>{labels.show}</span></label>}/>
  <div id="market-offers-panel" role="tabpanel" aria-labelledby={`market-offer-tab-${tab}`}>
   {state==='loading'?<div className="offers-panel" role="status" aria-label={labels.loading} aria-busy="true">{[0,1].map(index=><div className="offers-skeleton" key={index}><span className="offers-cover"/><div className="offers-copy"><span/><span/></div></div>)}</div>:!ready?errorBlock:<>
    {available.length>0&&cards(available)}
    {account.showUnavailable&&unavailable.length>0&&<section className="offers-restricted"><h2>{labels.restricted}</h2>{cards(unavailable)}</section>}
    {!available.length&&(!account.showUnavailable||!unavailable.length)&&<EmptyState className="market-offer-state" illustration="search" titleAs="p" title={tab==='active'?labels.empty:labels.coming}/>}
   </>}
  </div>
 </section>;
}

const promoGroups={devices:['deep-sleep','balance'],nutrition:['bio-life','neuro-life'],online:['a-scan','pulse']};
export function CategoryPromo({category='all',loading=false}){
 const ids=promoGroups[category]||['deep-sleep','bio-life','a-scan'];
 const [index,setIndex]=useState(0),[cycle,setCycle]=useState(0),start=useRef(null);
 const slides=ids.map(id=>storefrontProducts.find(p=>p.id===id));
 const active=index%ids.length,product=slides[active];
 function select(i){setIndex(i);setCycle(v=>v+1);}
 function move(diff){select((active+diff+ids.length)%ids.length);}
 return <section className="store-feature" data-loading={loading||undefined} data-slide-changed={cycle>0||undefined} inert={loading} aria-label="Предложения"
  onTouchStart={e=>start.current=e.touches[0].clientX}
  onTouchEnd={e=>{const diff=e.changedTouches[0].clientX-start.current;if(Math.abs(diff)>45)move(diff<0?1:-1);}}>
  {slides.map((item,i)=><article key={item.id} aria-hidden={active!==i} className={'market-slide store-category-'+item.category}>
   <div className="market-promo-copy">
    <small>Virena · {departments[item.category][0]}</small>
    <h2>{item.familyName??item.name}</h2>
    <p>{item.description}</p>
   </div>
   <div className="market-promo-image">{!loading&&<AssetImage className="market-promo-visual" asset={item.gallery[2]||item.image} alt=""/>}</div>
  </article>)}
  <a className="store-feature-link" href={hrefFor(product.id,category,'')} aria-label={'Подробнее: '+(product.familyName??product.name)}>Подробнее</a>
  <nav className="market-promo-nav" style={{'--slides':ids.length}} aria-label="Баннеры">
   {ids.map((id,i)=><button type="button" key={id} aria-pressed={i===active} aria-label={'Баннер '+(i+1)} onClick={()=>select(i)}><span>{!loading&&i===active&&<i key={cycle} onAnimationEnd={()=>move(1)}/>}</span></button>)}
  </nav>
 </section>;
}
