import FinanceInfo from './FinanceInfo.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import CatalogSwitch from '../../ds/CatalogSwitch.jsx';
import {CopyToast,InlineCopyButton,useCopyFeedback} from '../../ds/CopyAction.jsx';
import {ownerActivity} from './ownerActivity.js';
import CabinetDialog from './CabinetDialog.jsx';
import CabinetButton,{CardListButton} from './CabinetButton.jsx';
import {copyIcon} from '../../ds/linkActions.js';
import copyIconAsset from '../../assets/navigation/copy-linear.svg';
import {TimeRing} from './TimeRing.jsx';
import React,{useEffect,useState} from 'react';
import './overview.css';
import {memberStates,currentPackage} from './memberStates.js';
import {profileInitialData,profileName} from './profileData.js';
import {PartnerDashboard} from './PartnerDashboard.jsx';
import profilePhoto from '../../assets/alexandra-avatar.png';
export {profilePhoto};
import {ownerSponsor} from './genealogyData.js';
import AchievementBadge from './AchievementBadge.jsx';
import {stateImages} from './achievementAssets.js';
import networking from '../../assets/networking-group.png';
import './overview-variants.css';
import {IdentityCard,BannerCard} from '../../ds/Cards.jsx';
import {MediaCard} from './Cards.jsx';
import './overview-refinements.css';
import PartnerOverviewLayouts,{OverviewColumns,PartnerMemberSummary} from './PartnerOverviewLayouts.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import {activityOverview} from './overviewData.js';
import {OverviewSidebar,UpcomingEvents} from './OverviewMetrics.jsx';
import {ordersFor,ordersForCell,orderTotals,orderDate} from './ordersData.js';
import OrderThumbnails from './OrderThumbnails.jsx';
import {euro} from './financeData.js';
import {invitationOwnerSnapshot} from './invitationsData.js';

// Explicit demo fixture; prices/deadline follow TES-341 and the 02.11 architecture.
export const newcomerDemo={name:profileName,id:profileInitialData.personal.partnerId,days:7,activationWindowDays:7,deadline:'10.11.2026',activityPrice:120};
export const profileInitials=newcomerDemo.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toLocaleUpperCase('ru');
export function OverviewCards({intent='',layout,version='cover',ordersScenario='ready',sessionOrders=[],triangleHistory=false,Shared,db,icon,navigate,profile='ready',sponsor='ready',retry=()=>{},only,surface,loading=false,member='newcomer',photo=profilePhoto,placementSide='L',onPlacementChange,financeScenario,financeSession,invitationsScenario,onInvite,onReview,inviteSponsor,triangleCell,scenario='ready'}){
 const identityId=triangleCell?.id||newcomerDemo.id;
 const model={...(memberStates[member]||memberStates.newcomer),statusLevel:currentPackage(member,financeScenario)};
 const client=member==='client'||model.deactivated;
 const renewalNoFunds=scenario==='renewal-no-funds';
 const activity=activityOverview(member,renewalNoFunds?'expiring':financeScenario);
 const renewalLabel=member==='frozen'?ownerActivity.frozen.cta:`Продлить за ${activity.price} €`;
 const [savedAutoRenew,setSavedAutoRenew]=useState(()=>sessionStorage.getItem('virena-overview-renewal')==='true');
 const [reviewAutoRenew,setReviewAutoRenew]=useState(true);
 const autoRenew=renewalNoFunds?reviewAutoRenew:savedAutoRenew;
 const changeRenewal=checked=>{
  if(renewalNoFunds){setReviewAutoRenew(checked);return;}
  sessionStorage.setItem('virena-overview-renewal',String(checked));
  setSavedAutoRenew(checked);
 };
 const compactSponsor=document.documentElement.hasAttribute('data-gumloop-trial');
 const companySponsor=sponsor==='company';
 const unavailableSponsor=sponsor==='unavailable';
 const {message:copyStatus,copy}=useCopyFeedback();
 const [inviteOpen,setInviteOpen]=useState(['invite','invite-market-qr'].includes(intent));
 useEffect(()=>{if(['invite','invite-market-qr'].includes(intent))setInviteOpen(true);},[intent]);
 const copyId=()=>copy(identityId,'ID скопирован','Не удалось скопировать ID');
 const button=(label,action,tone='Soft')=><CabinetButton Shared={Shared} db={db} size="40" tone={tone} label={label} onClick={action}/>;
 const state=(kind,title)=>kind==='error'&&title==='спонсор'?<div className="overview-sponsor-error" role="status"><span>Не удалось загрузить спонсора</span><button type="button" onClick={()=>retry('sponsor')}>Повторить</button></div>:kind==='loading'?<div className="overview-loading" role="status" aria-label={`Загрузка: ${title}`}><span/><span/><span/></div>:<div className="overview-error" role="status"><h3>Не удалось загрузить {title==='профиль'?'профиль':'спонсора'}</h3><p>Попробуйте ещё раз. Остальные разделы доступны.</p>{button('Повторить',()=>retry(title==='профиль'?'profile':'sponsor'))}</div>;
 const [chatOpen,setChatOpen]=useState(false),[draft,setDraft]=useState('');
 const idControl=<Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:'Soft',Size:'40'}} label={identityId} ariaLabel="Скопировать ID" onClick={copyId} iconContent={<Shared.Icon name={copyIcon}/>}/>;
 const renderProfile=rankTitle=><IdentityCard kind="profile" label="Профиль участника" state={profile} fallback={state(profile,'профиль')} surface={surface}>
  {layout==='desk'?<div className="pd-identity-row"><span className="overview-avatar" aria-hidden="true">{photo?<img className="overview-profile-photo" src={photo} alt=""/>:<span className="overview-profile-initials">{profileInitials}</span>}</span><div className="pd-identity-heading"><strong>{layout==='desk'?<a className="pd-profile-name" href="?tab=cabinet&amp;page=profile" onClick={event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    navigate('profile');
  }}>{newcomerDemo.name}</a>:newcomerDemo.name}</strong>{triangleCell&&<span className="overview-chip">{triangleCell.login}</span>}<span className={compactSponsor?"overview-chip pd-role-chip":"overview-chip"}>{model.status}</span>{model.partner&&<span className={compactSponsor?(model.statusLevel?"overview-chip pd-status-chip":"overview-chip pd-role-chip"):"overview-chip"}>{model.statusLevel||'Без статуса'}</span>}{rankTitle&&<div className="pd-profile-rank-inline">{rankTitle}</div>}</div><p className="pd-activity">{(!compactSponsor||!activity.price)&&activity.label}{(!compactSponsor||!activity.price)&&activity.label&&' · '}<InlineCopyButton Shared={Shared} className="pd-inline-id" label={`Скопировать ID ${identityId}`} onClick={copyId} icon={<span aria-hidden="true">{compactSponsor||model.partner?<Shared.Icon name={copyIcon}/>:<img src={copyIconAsset} alt=""/>}</span>}>{identityId}</InlineCopyButton></p><CopyToast message={copyStatus}/></div>:<div className="overview-person"><span className="overview-avatar" aria-hidden="true">{photo?<img className="overview-profile-photo" src={photo} alt=""/>:<span className="overview-profile-initials">{profileInitials}</span>}</span><div><span className="overview-eyebrow">Ваш профиль {model.partner&&<span className="pd-inline-state"><span className="overview-chip">{model.status}</span><AchievementBadge src={stateImages[member]} alt=""/></span>}</span><h2>{newcomerDemo.name}</h2></div><div className="overview-profile-link"><span className="overview-copy-id"><Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:'Soft',Size:'40'}} label={identityId} ariaLabel="Скопировать ID" onClick={copyId} iconContent={<Shared.Icon name={copyStatus==='ID скопирован'?'Auth / Icon / Success':copyIcon}/>}/><CopyToast message={copyStatus}/></span>{button('Мой профиль',()=>navigate('profile'))}</div></div>}
  {activity.price&&<div className="pd-overview-activity">
   {compactSponsor&&<div className="pd-renewal-summary">
    <strong>Активность</strong>
    <div><span>{activity.label}</span>
    {!activity.canRenew&&<FinanceInfo Shared={Shared} db={db} label="Условия продления активности" text={`Продлить активность за ${activity.price} € можно за 60 дней до её окончания.`}/>}</div>
   </div>}
   {compactSponsor?<div className="pd-renewal-controls">{activity.canRenew&&<CabinetButton Shared={Shared} db={db} size="40" tone="Soft" label={renewalLabel} onClick={()=>navigate('shop',activity.intent)}/>}
    <CatalogSwitch {...{Shared,db}} label="Автопродление" value={autoRenew} onChange={changeRenewal}/>
   </div>:<><CabinetButton Shared={Shared} db={db} size="40" tone="Soft" label={renewalLabel} disabled={!activity.canRenew} onClick={()=>navigate('shop',activity.intent)}/>
    {!activity.canRenew&&<small>Продление доступно за 60 дней до окончания активности</small>}
    <CatalogSwitch {...{Shared,db}} label="Автопродление" value={autoRenew} onChange={changeRenewal}/></>}
  </div>}
  {!model.partner&&layout!=='desk'&&<dl className="overview-profile-meta"><div><dt>{icon('Auth / Icon / Success')}Состояние</dt><dd className={`overview-status-registered${model.locked?' is-frozen':''}`}><span className="overview-chip">{model.status}</span><AchievementBadge src={stateImages[member]} alt=""/></dd></div><div><dt>{icon('box')}Статус</dt><dd className="overview-fact-empty">{model.statusLevel||'Без статуса'}</dd></div><div><dt>Ранг</dt><dd className="overview-fact-empty">Пока нет</dd></div></dl>}


 </IdentityCard>;
 const SponsorContainer=compactSponsor?'div':ProfileCard;
 const cards={
 profile:renderProfile(),
 sponsor:<SponsorContainer title={compactSponsor?undefined:"Ваш спонсор"} className={compactSponsor?'pd-overview-sponsor':'pd-overview-card pd-overview-sponsor'}>
  {sponsor==='error'||sponsor==='loading'?state(sponsor,'спонсор'):unavailableSponsor?<p>Спонсор недоступен</p>:<>
   <div className="pd-overview-sponsor-name">{!companySponsor&&<Shared.Avatar photo={ownerSponsor.photo} size={40}/>}<div>{compactSponsor&&<span className="pd-sponsor-label">Ваш спонсор</span>}<strong>{companySponsor?'Компания Virena':ownerSponsor.name}</strong></div></div>
   <div className="pd-overview-actions">{compactSponsor?<CabinetButton Shared={Shared} db={db} size="40" tone="Ghost" icon="chat-round-linear" label="Написать спонсору" ariaLabel={companySponsor?'Написать в поддержку':'Написать · '+ownerSponsor.name} onClick={()=>companySponsor?navigate('support'):setChatOpen(true)}/>:button('Написать',()=>companySponsor?navigate('support'):setChatOpen(true))}
    <CabinetButton Shared={Shared} db={db} size="40" tone={compactSponsor?'Ghost':'Soft'} label={compactSponsor?'Позвонить спонсору':'Позвонить'} ariaLabel={compactSponsor&&!companySponsor?'Позвонить · '+ownerSponsor.name:undefined} icon={compactSponsor?'phone-linear':undefined} disabled={!ownerSponsor.phone||companySponsor} href={!companySponsor&&ownerSponsor.phone?`tel:${ownerSponsor.phone.replace(/[^+\d]/g,'')}`:undefined}/>
   </div>
  </>}
 </SponsorContainer>,
 notice:<BannerCard attention loading={loading} member={member} label="Срок первой оплаты" surface={surface} title={`На активацию ${newcomerDemo.days} дн.`} description={`Оплатите активность или сделайте покупку до ${newcomerDemo.deadline}, иначе регистрация будет удалена.`} icon={<><TimeRing days={newcomerDemo.days}/>{icon('calendar')}</>} action={button('Оплатить активность',()=>navigate('shop','activity'),'White')}/>,
 package:<BannerCard loading={loading} kind="package" surface={surface} title="Получить статус" description="Статус зависит от суммы покупок." price="от 369 €" icon={icon('box')} action={button('Открыть каталог',()=>navigate('shop'))}/>,
 product:<article className={`overview-option overview-product overview-product-scene card-clickable${loading?' card-loading':''}`} aria-busy={loading} inert={loading?true:undefined}><picture className="overview-product-art"><img className="overview-product-scene-image" src={new URL(`../../assets/overview-banner/blue-room-${new URLSearchParams(window.location.search).get('overviewBanner')==='a'?'a':'b'}.png`,import.meta.url).href} alt=""/></picture><div className="overview-product-content"><div className="banner-copy"><h3>{client?'Каталог продуктов':'Познакомиться с продуктами'}</h3><p>{client?'Выберите продукты для следующего заказа.':'Выберите продукт для себя.'}</p></div>{button('Перейти в каталог',()=>navigate('shop'),'White')}</div></article>,
 partner:<MediaCard loading={loading} surface={surface||'soft'} title="Стать партнёром — 120 € в год" description="Оплатите годовую активность для участия в партнёрской программе." src={networking} action={button('Оплатить активность',()=>navigate('shop','activity'),'White')}/>
 };
 if(only)return cards[only];
 const fixtureOrders=triangleHistory||member==='newcomer'?[]:ordersFor(ordersScenario);
 const recent=ordersForCell([...(ordersScenario==='ready'?sessionOrders:[]),...fixtureOrders],triangleCell)
  .filter(({status})=>['paid','partial','returned'].includes(status))
  .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,3);
 const recentOrders=<ProfileCard title="Последние заказы" onTitleClick={compactSponsor?()=>navigate('orders'):undefined} className={'pd-overview-card pd-recent-orders'+(compactSponsor?' pd-orders-with-thumbnails':'')}>
  {ordersScenario==='loading'?state('loading','заказы'):ordersScenario==='error'?<p role="status">Не удалось загрузить заказы.</p>:recent.length?
   <ul className="pd-overview-list">{recent.map(order=><li key={order.id}><button type="button" onClick={()=>navigate('orders','order:'+order.id)}><strong>Заказ №{order.id}</strong><span>{euro(orderTotals(order).paidCents)}</span><small>{orderDate(order.date)}</small>{compactSponsor&&<OrderThumbnails items={order.items}/>}</button></li>)}</ul>:<EmptyState titleAs="p" title="Заказов пока нет." illustration="orders" className="pd-overview-empty"/>}
  {!compactSponsor&&<CardListButton {...{Shared,db}} label="Все заказы" onClick={()=>navigate('orders')}/>}
 </ProfileCard>;
 if(model.partner)return <><PartnerDashboard photo={photo} autoRenew={autoRenew} overviewScenario={scenario} {...{intent,inviteOpen,setInviteOpen,version,recentOrders,member,model,loading,icon,button,navigate,placementSide,onPlacementChange,Shared,db,financeScenario,financeSession,invitationsScenario,onInvite,onReview,inviteSponsor}} renderProfile={renderProfile} profileCard={cards.profile} sponsorCard={cards.sponsor}/>
 {chatOpen&&<CabinetDialog Shared={Shared} db={db} drawer title={'Чат · '+ownerSponsor.name} onClose={()=>setChatOpen(false)}>
  <p>Отправка сообщений пока недоступна. Можно подготовить черновик.</p>
  <label className="profile-field-label">Черновик сообщения<textarea className="pd-chat-draft" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
 </CabinetDialog>}</>;
 const roleNotice=model.deactivated?<BannerCard attention loading={loading} surface="white" title={ownerActivity.deactivated.title} description={`Деактивация ${invitationOwnerSnapshot.deactivatedAt}. Стать партнёром снова можно после новой регистрации.`} icon={<Shared.Icon name={ownerActivity.deactivated.icon}/>} action={button(ownerActivity.deactivated.cta,()=>navigate(ownerActivity.deactivated.page),'White')}/>:client?null:cards.notice;
 const starter=<ProfileCard title="Первые шаги" className="pd-overview-card pd-starter">
  <ol>
   <li><strong>Сохраните свой аккаунт</strong><p>Оплатите годовую активность или сделайте первую покупку в течение {newcomerDemo.activationWindowDays} дней после регистрации.</p></li>
   <li><strong>Получите партнёрский статус</strong><p>Статус зависит от суммы покупок. Первый доступен от 369 €.</p></li>
  </ol>
  <div className="pd-overview-actions">{button('Оплатить активность',()=>navigate('shop','activity'),'Primary')}{button('Открыть каталог',()=>navigate('shop'))}</div>
 </ProfileCard>;
 const benefits=<ProfileCard title="Возможности партнёрства" className="pd-overview-card">
  <p>Партнёры могут приглашать участников и получать вознаграждения по маркетинг-плану.</p>
 </ProfileCard>;
 const sidebar=compactSponsor?<ProfileCard title="Ближайшие события" onTitleClick={()=>navigate('calendar')} className="pd-overview-card">
  <UpcomingEvents {...{Shared,db,navigate}} insetHighlight/>
 </ProfileCard>:<OverviewSidebar sponsor={cards.sponsor} {...{Shared,db,button,navigate}}/>;
 const lead=client?recentOrders:starter;
 const partnership=client&&!model.deactivated&&(compactSponsor?
  <ProfileCard title="Стать партнёром" className="pd-overview-card">
   <p>Приглашайте участников и получайте вознаграждения по маркетинг-плану. Годовая активность стоит 120 €.</p>
   <div className="pd-overview-actions">{button('Оплатить активность',()=>navigate('shop','activity'),'Primary')}</div>
  </ProfileCard>:<div className="pd-overview-pair">{benefits}{cards.partner}</div>);
 const other=client?<>{partnership}{cards.product}</>:<>{cards.product}{recentOrders}</>;
 return <><div className="partner-dashboard">{roleNotice}{compactSponsor?<OverviewColumns mainFirst
  profile={<PartnerMemberSummary identity={cards.profile} sponsor={cards.sponsor} {...{button,navigate}}/>}
  rail={<>{(member!=='newcomer'||recent.length>0||['loading','error'].includes(ordersScenario))&&recentOrders}{sidebar}</>}>
  {!client&&starter}{partnership}{cards.product}
 </OverviewColumns>:<PartnerOverviewLayouts version={version} identity={cards.profile} {...{sidebar,lead}} partner={false}>{other}</PartnerOverviewLayouts>}</div>{chatOpen&&<CabinetDialog Shared={Shared} db={db} drawer title={'Чат · '+ownerSponsor.name} onClose={()=>setChatOpen(false)}><p>Отправка сообщений пока недоступна. Можно подготовить черновик.</p><label className="profile-field-label">Черновик сообщения<textarea className="pd-chat-draft" value={draft} onChange={e=>setDraft(e.target.value)}/></label></CabinetDialog>}</>;
}
export default function Overview({intent='',ordersScenario,sessionOrders,triangleHistory,Shared,db,icon,navigate,scenario='ready',member='newcomer',photo=profilePhoto,placementSide='L',onPlacementChange,financeScenario,financeSession,invitationsScenario,onInvite,onReview,inviteSponsor,triangleCell}){
 const requested=new URLSearchParams(window.location.search).get('overviewLayout');
 const version=document.documentElement.hasAttribute('data-gumloop-trial')?'cover':['desk','inventory'].includes(requested)?requested:'cover';
 const [profile,setProfile]=useState('loading'),[sponsor,setSponsor]=useState('loading');
 useEffect(()=>{setProfile('loading');setSponsor('loading');if(scenario==='loading')return;const t=setTimeout(()=>{setProfile(scenario==='profile-error'?'error':'ready');setSponsor({'sponsor-error':'error','sponsor-company':'company','sponsor-unavailable':'unavailable'}[scenario]||'ready');},550);return()=>clearTimeout(t);},[scenario]);
 const retry=kind=>kind==='profile'?setProfile('ready'):setSponsor('ready');
 const stateContent=profile==='loading'?<div className="overview-page-skeleton" role="status" aria-label="Загрузка обзора">{[0,1,2,3,4].map(i=><div key={i}><span/><span/><span/><span/></div>)}</div>:profile==='error'?<CabinetErrorState title="Не удалось загрузить профиль" Shared={Shared} db={db} onRetry={()=>retry('profile')}/>:null;
 return <div className="overview overview-comparison overview-framed-profile cabinet-overview" data-layout="literal" data-cover={version!=='desk'||undefined} data-content-inventory={version==='inventory'||undefined} data-member={member} aria-label={member==='client'?'Обзор клиента':member==='newcomer'?'Обзор нового пользователя':`Обзор: ${memberStates[member]?.label}`}>{stateContent||<OverviewCards intent={intent} layout="desk" {...{version,ordersScenario,sessionOrders,triangleHistory,Shared,db,icon,navigate,profile,sponsor,retry,member,photo,placementSide,onPlacementChange,financeScenario,financeSession,invitationsScenario,onInvite,onReview,inviteSponsor,triangleCell,scenario}} loading={profile==='loading'&&sponsor==='loading'}/>}</div>;
}
