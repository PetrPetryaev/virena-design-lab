import {ownerActivity} from './ownerActivity.js';
import CabinetDialog from './CabinetDialog.jsx';
import CabinetButton from './CabinetButton.jsx';
import {copyIcon} from '../../ds/linkActions.js';
import copyIconAsset from '../../assets/navigation/copy-linear.svg';
import {TimeRing} from './TimeRing.jsx';
import React,{useEffect,useState,useRef} from 'react';
import {createPortal} from 'react-dom';
import './overview.css';
import {memberStates,currentPackage,ownerActivityLabel} from './memberStates.js';
import {profileInitialData,profileName} from './profileData.js';
import {PartnerDashboard,PreviousOverview} from './PartnerDashboard.jsx';
import profilePhoto from '../../assets/alexandra-avatar.png';
export {profilePhoto};
import {ownerSponsor} from './genealogyData.js';
import AchievementBadge from './AchievementBadge.jsx';
import {stateImages} from './achievementAssets.js';
import networking from '../../assets/networking-group.png';
import './overview-variants.css';
import {IdentityCard,BannerCard,MediaCard} from './Cards.jsx';
import './overview-refinements.css';
import PartnerOverviewLayouts from './PartnerOverviewLayouts.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';

// Explicit demo fixture; prices/deadline follow TES-341 and the 02.11 architecture.
export const newcomerDemo={name:profileName,id:profileInitialData.personal.partnerId,days:7,activationWindowDays:7,deadline:'10.11.2026',activityPrice:120};
export const profileInitials=newcomerDemo.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toLocaleUpperCase('ru');
export function OverviewCards({intent='',layout,Shared,db,icon,navigate,profile='ready',sponsor='ready',retry=()=>{},only,surface,loading=false,member='newcomer',photo=profilePhoto,placementSide='L',onPlacementChange,financeScenario,financeSession,invitationsScenario}){
 const model={...(memberStates[member]||memberStates.newcomer),package:currentPackage(member,financeScenario)};
 const client=member==='client'||model.deactivated;
 const [copyStatus,setCopyStatus]=useState('');
 const [inviteOpen,setInviteOpen]=useState(['invite','invite-market-qr'].includes(intent));
 const inviteInProfile=layout==='desk'&&profile==='ready'&&model.partner;
 const copyTimer=useRef();
 useEffect(()=>()=>clearTimeout(copyTimer.current),[]);
 const copyValue=async(value,success)=>{try{await navigator.clipboard.writeText(value);setCopyStatus(success);}catch{setCopyStatus('Не удалось скопировать');}clearTimeout(copyTimer.current);copyTimer.current=setTimeout(()=>setCopyStatus(''),2500);};
 const copyId=()=>copyValue(newcomerDemo.id,'ID скопирован');
 const button=(label,action,tone='Soft')=><CabinetButton Shared={Shared} db={db} size="40" tone={tone} label={label} onClick={action}/>;
 const state=(kind,title)=>kind==='error'&&title==='спонсор'?<div className="overview-sponsor-error" role="status"><span>Не удалось загрузить спонсора</span><button type="button" onClick={()=>retry('sponsor')}>Повторить</button></div>:kind==='loading'?<div className="overview-loading" role="status" aria-label={`Загрузка: ${title}`}><span/><span/><span/></div>:<div className="overview-error" role="status"><h3>Не удалось загрузить {title==='профиль'?'профиль':'спонсора'}</h3><p>Попробуйте ещё раз. Остальные разделы доступны.</p>{button('Повторить',()=>retry(title==='профиль'?'profile':'sponsor'))}</div>;
 const [chatOpen,setChatOpen]=useState(false),[draft,setDraft]=useState('');
 const idControl=<Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:'Soft',Size:'40'}} label={newcomerDemo.id} ariaLabel="Скопировать ID" onClick={copyId} iconContent={<Shared.Icon name={copyIcon}/>}/>;
 const [idResult,setIdResult]=useState('');
 const copyDeskId=async()=>{try{await navigator.clipboard.writeText(newcomerDemo.id);setIdResult('ID скопирован');}catch{setIdResult('Не удалось скопировать ID');}};
 const cards={
 profile:<IdentityCard kind="profile" label="Профиль участника" state={profile} fallback={state(profile,'профиль')} surface={surface}>
  {layout==='desk'?<div className="pd-identity-row"><span className="overview-avatar" aria-hidden="true">{photo?<img className="overview-profile-photo" src={photo} alt=""/>:<span className="overview-profile-initials">{profileInitials}</span>}</span><div className="pd-identity-heading"><strong>{layout==='desk'?<a className="pd-profile-name" href="?tab=cabinet&amp;page=profile" onClick={event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    navigate('profile');
  }}>{newcomerDemo.name}</a>:newcomerDemo.name}</strong><span className="overview-chip">{model.status}</span>{model.partner&&<span className="overview-chip">{model.package||'Без пакета'}</span>}</div><p className="pd-activity">{model.partner&&ownerActivityLabel(member)}{model.partner&&' · '}<button type="button" className="pd-inline-id" aria-label={`Скопировать ID ${newcomerDemo.id}`} onClick={model.partner?copyDeskId:copyId}>{newcomerDemo.id}<span aria-hidden="true">{model.partner?<Shared.Icon name={copyIcon}/>:<img src={copyIconAsset} alt=""/>}</span></button></p>{inviteInProfile&&<div className="pd-identity-actions"><CabinetButton Shared={Shared} db={db} size="40" label="Пригласить партнёра" tone="Soft" leadingIcon="plane-3-linear" leadingIconContent={<Shared.Icon name="plane-3-linear"/>} onClick={()=>setInviteOpen(true)}/></div>}{copyStatus&&createPortal(<div className="auth-toast" role="status">{copyStatus}</div>,document.body)}</div>:<div className="overview-person"><span className="overview-avatar" aria-hidden="true">{photo?<img className="overview-profile-photo" src={photo} alt=""/>:<span className="overview-profile-initials">{profileInitials}</span>}</span><div><span className="overview-eyebrow">Ваш профиль {model.partner&&<span className="pd-inline-state"><span className="overview-chip">{model.status}</span><AchievementBadge src={stateImages[member]} alt=""/></span>}</span><h2>{newcomerDemo.name}</h2></div><div className="overview-profile-link"><span className="overview-copy-id"><Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:'Soft',Size:'40'}} label={newcomerDemo.id} ariaLabel="Скопировать ID" onClick={copyId} iconContent={<Shared.Icon name={copyStatus==='ID скопирован'?'Auth / Icon / Success':copyIcon}/>}/>{copyStatus&&createPortal(<div className="auth-toast" role="status">{copyStatus==='ID скопирован'&&<Shared.Icon name="Auth / Icon / Success"/>}{copyStatus}</div>,document.body)}</span>{button('Мой профиль',()=>navigate('profile'))}</div></div>}
  {!model.partner&&layout!=='desk'&&<dl className="overview-profile-meta"><div><dt>{icon('Auth / Icon / Success')}Состояние</dt><dd className={`overview-status-registered${model.locked?' is-frozen':''}`}><span className="overview-chip">{model.status}</span><AchievementBadge src={stateImages[member]} alt=""/></dd></div><div><dt>{icon('box')}Пакет</dt><dd className="overview-fact-empty">{model.package||'Без пакета'}</dd></div><div><dt>Ранг</dt><dd className="overview-fact-empty">Пока нет</dd></div></dl>}


 </IdentityCard>,
 sponsor:<IdentityCard kind="sponsor" label="Ваш спонсор" state={sponsor} fallback={state(sponsor,'спонсор')} surface={surface}>
  {layout==='desk'?<><span className="pd-brief-title">Ваш спонсор</span><button className="pd-sponsor-chat" onClick={()=>setChatOpen(true)}><Shared.Avatar photo={ownerSponsor.photo} size={32}/>{ownerSponsor.name}</button></>:<><div className="overview-person"><span className="overview-avatar" aria-hidden="true" style={{backgroundImage:`url(${ownerSponsor.photo.src})`,backgroundSize:ownerSponsor.photo.size,backgroundPosition:ownerSponsor.photo.position}}/><div><span className="overview-eyebrow">Ваш спонсор</span><h2>{ownerSponsor.name}</h2></div></div><div className="overview-sponsor-action">{layout==='team'&&<CabinetButton Shared={Shared} db={db} icon={copyIcon} label="Скопировать имя спонсора" size="40" tone="Ghost" onClick={()=>copyValue(ownerSponsor.name,'Имя спонсора скопировано')}/>}{button('Поддержка',()=>navigate('support'))}</div></>}
 </IdentityCard>,
 notice:<BannerCard attention loading={loading} member={member} label="Срок первой оплаты" surface={surface} title={`На первый шаг — ${newcomerDemo.days} дней`} description={`Оплатите активность или сделайте покупку до ${newcomerDemo.deadline}, иначе регистрация будет удалена.`} icon={<><TimeRing days={newcomerDemo.days}/>{icon('calendar')}</>} action={button('Оплатить активность',()=>navigate('shop','activity'),'White')}/>,
 package:<BannerCard loading={loading} kind="package" surface={surface} title="Выбрать пакет" description="Посмотрите пакеты и условия участия в партнёрской программе." price="от 369 €" icon={icon('box')} action={button('Выбрать пакет',()=>navigate('shop','packages'))}/>,
 product:<article className={`overview-option overview-product overview-product-scene card-clickable${loading?' card-loading':''}`} aria-busy={loading} inert={loading?true:undefined}><picture className="overview-product-art"><img className="overview-product-scene-image" src={new URL(`../../assets/overview-banner/blue-room-${new URLSearchParams(window.location.search).get('overviewBanner')==='a'?'a':'b'}.png`,import.meta.url).href} alt=""/></picture><div className="overview-product-content"><div className="banner-copy"><h3>{client?'Каталог продуктов':'Познакомиться с продуктами'}</h3><p>{client?'Выберите продукты для следующего заказа.':'Выберите продукт для себя.'}</p></div>{button('Перейти в каталог',()=>navigate('shop'),'White')}</div></article>,
 partner:<MediaCard loading={loading} surface={surface||'soft'} title="Стать партнёром" description="Оплатите годовую активность для участия в партнёрской программе." price={<>120 € <span>/ год</span></>} src={networking} action={button('Оплатить активность',()=>navigate('shop','activity'),'White')}/>
 };
 if(only)return cards[only];
 if(model.partner)return <><PartnerDashboard ownerPhoto={photo} {...{intent,inviteOpen,setInviteOpen,inviteInProfile,layout,member,model,loading,icon,button,navigate,placementSide,onPlacementChange,Shared,db,financeScenario,financeSession,invitationsScenario}} profileCard={cards.profile} sponsorCard={cards.sponsor} productCard={cards.product}/>
 {idResult&&<CabinetDialog Shared={Shared} db={db} title={idResult} onClose={()=>setIdResult('')}><p>{newcomerDemo.id}</p></CabinetDialog>}
 {chatOpen&&<CabinetDialog Shared={Shared} db={db} drawer title={'Чат · '+ownerSponsor.name} onClose={()=>setChatOpen(false)}>
  <p>Отправка сообщений пока недоступна. Можно подготовить черновик.</p>
  <label className="profile-field-label">Черновик сообщения<textarea className="pd-chat-draft" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
 </CabinetDialog>}</>;
 const orderCard=<BannerCard loading={loading} kind="package" label="Мои заказы" title="Мои заказы" description={<>1 оплаченный заказ · <strong className="overview-order-total">693,00 €</strong></>} icon={icon('Orders')} action={button('Посмотреть заказы',()=>navigate('orders'))}/>;
 const roleCard=model.deactivated?<BannerCard attention loading={loading} surface="white" title={ownerActivity.deactivated.title} description={ownerActivity.deactivated.description} icon={<Shared.Icon name={ownerActivity.deactivated.icon}/>} action={button(ownerActivity.deactivated.cta,()=>navigate(ownerActivity.deactivated.page),'White')}/>:client?<BannerCard loading={loading} kind="package" surface="white" title="Ваши покупки — будущий пакет" description="Сумма покупок: 693,00 €. При оплате активности вы получите пакет «Стандарт»." icon={icon('box')} action={button('Стать партнёром',()=>navigate('shop','activity'),'Primary')}/>:cards.package;
 return <><div className="partner-dashboard"><PartnerOverviewLayouts layout="desk" identity={cards.profile} sponsor={cards.sponsor} roleNotice={!client?cards.notice:model.deactivated?roleCard:null} roleContent={<>{client&&orderCard}{!client?<><div className="pd-desk-row">{cards.product}{cards.partner}</div>{roleCard}</>:model.deactivated?cards.product:<div className="pd-desk-row">{cards.product}{cards.partner}</div>}{client&&!model.deactivated&&roleCard}</>}/></div>{chatOpen&&<CabinetDialog Shared={Shared} db={db} drawer title={'Чат · '+ownerSponsor.name} onClose={()=>setChatOpen(false)}><p>Отправка сообщений пока недоступна. Можно подготовить черновик.</p><label className="profile-field-label">Черновик сообщения<textarea className="pd-chat-draft" value={draft} onChange={e=>setDraft(e.target.value)}/></label></CabinetDialog>}</>;
}
export default function Overview({intent='',Shared,db,icon,navigate,scenario='ready',member='newcomer',photo=profilePhoto,placementSide='L',onPlacementChange,financeScenario,financeSession,invitationsScenario}){
 const requested=import.meta.env.DEV?new URLSearchParams(window.location.search).get('overviewLayout'):null;
 const previous=requested==='previous';
 const version=previous?'previous':requested==='desk'?'desk':'cover';
 const [profile,setProfile]=useState('loading'),[sponsor,setSponsor]=useState('loading');
 useEffect(()=>{setProfile('loading');setSponsor('loading');if(scenario==='loading')return;const t=setTimeout(()=>{setProfile(scenario==='profile-error'?'error':'ready');setSponsor(scenario==='sponsor-error'?'error':'ready');},550);return()=>clearTimeout(t);},[scenario]);
 const retry=kind=>kind==='profile'?setProfile('ready'):setSponsor('ready');
 const stateContent=profile==='loading'?<div className="overview-page-skeleton" role="status" aria-label="Загрузка обзора">{[0,1,2,3,4].map(i=><div key={i}><span/><span/><span/><span/></div>)}</div>:profile==='error'?<CabinetErrorState title="Не удалось загрузить профиль" Shared={Shared} db={db} onRetry={()=>retry('profile')}/>:null;
 return <PreviousOverview.Provider value={previous}><div className={'overview overview-comparison overview-framed-profile'+(previous?'':' cabinet-overview')} data-layout="literal" data-cover={version==='cover'?true:undefined} data-member={member} aria-label={member==='client'?'Обзор клиента':member==='newcomer'?'Обзор нового пользователя':`Обзор: ${memberStates[member]?.label}`}>{stateContent||<OverviewCards intent={intent} layout={version==='cover'?'desk':version} {...{Shared,db,icon,navigate,profile,sponsor,retry,member,photo,placementSide,onPlacementChange,financeScenario,financeSession,invitationsScenario}} loading={profile==='loading'&&sponsor==='loading'}/>}</div></PreviousOverview.Provider>;
}
