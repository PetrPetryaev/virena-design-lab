import {CabinetControlSize} from '../../ds/CabinetControlSize.js';
import React,{useEffect,useState} from 'react';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import LanguageSelector from '../../ds/LanguageSelector.jsx';
import {useLocale} from '../../i18n.js';
import {displayDay,localDayKey} from '../../userTime.js';
import {ownerActivity} from './ownerActivity.js';
import {invitationFixtures,isDirectInvitee} from './invitationsData.js';
import {isExpired,useInviteRecords} from './invitePlacement.js';
import {AS_OF,euro,financeSnapshot,initialRequests,ledgerFor,pointBatches,remainingLegPoints} from './financeData.js';
import {walletSummary} from './walletData.js';
import {genealogyCells} from './genealogyData.js';
import CabinetButton from './CabinetButton.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import {BannerCard} from '../../ds/Cards.jsx';
import {ProfileCard,ProfileCardHeader} from '../../ds/ProfileCard.jsx';
import ReferralLinks from './ReferralLinks.jsx';
import InviteByEmailDialog from './InviteByEmailDialog.jsx';
import CareerDetails,{CompactRankProgress,RankTitle} from './CareerDetails.jsx';
import {careerSnapshot} from './careerData.js';
import AchievementGallery from './AchievementGallery.jsx';
import {packageImages,stateImages} from './achievementAssets.js';
import {AnnualBonus,EmptyEvents,OverviewBinary,OverviewFinances,OverviewSidebar,OverviewTeam,StatusCard,UpcomingEvents} from './OverviewMetrics.jsx';
import {activityOverview,overviewEvents,overviewTime} from './overviewData.js';
import PartnerOverviewLayouts,{OverviewColumns,PartnerMemberSummary} from './PartnerOverviewLayouts.jsx';
import OverviewConcepts,{isOverviewConcept} from './OverviewConcepts.jsx';
import './partner-dashboard.css';
import './overview-metrics.css';

const feedItems=['Все','Деньги','Команда','Карьера'].map(value=>({value,label:value}));

export function PartnerNotice({member,icon,button,navigate}){
 const notice=ownerActivity[member];
 return notice?<BannerCard member={member} attention title={notice.title} description={notice.description} icon={icon(notice.icon)} action={button(notice.cta,()=>navigate(notice.page,notice.intent),'White')}/>:null;
}

export function RankProgress({rank,noPackage,frozen,onAwards,steps=noPackage?0:financeSnapshot.steps}){
 return <section className="pd-career-compact" aria-label="Карьера"><RankTitle rank={rank}/>
  <CompactRankProgress {...{rank,steps,frozen,noPackage}}/>
  {onAwards&&<button type="button" className="pd-text-link" onClick={onAwards}>Подробнее о ранге</button>}
 </section>;
}

function OverviewAlerts({member,model,financeScenario,overviewScenario,empty,autoRenew,icon,button,navigate,initialExpanded=false}){
 const [expanded,setExpanded]=useState(initialExpanded);
 const activity=activityOverview(member,overviewScenario==='renewal-no-funds'?'expiring':financeScenario);
 const hasExpiry=!empty&&!model.locked&&pointBatches.some(row=>row.remainder>0&&row.expires===financeSnapshot.expiryDate);
 const activeNotice=ownerActivity[member];
 const notices=[
  model.locked&&{...activeNotice,tone:'danger',title:'Аккаунт заморожен · восстановление за 240 €'},
  member==='grace'&&{...activeNotice,tone:'danger',title:'Оплаченный год закончился',description:'Продлите за 240 € в течение 2 дн., чтобы сохранить баллы.'},
  !model.statusLevel&&{tone:'warning',title:'У вас пока нет статуса',description:'Статус зависит от суммы покупок. До его получения начисления недоступны.',cta:'Перейти в каталог',page:'shop',icon:'box'},
  financeScenario==='debt'&&{tone:'danger',title:'Отрицательный остаток на бонусном счёте',description:`Задолженность · ${euro(financeSnapshot.debt)}`,cta:'Открыть финансы',page:'finances',icon:'wallet'},
  activity.days<=30&&{tone:'warning',title:autoRenew?'Скоро автопродление активности':'Срок активности заканчивается',description:activity.label,cta:'Продлить за 120 €',page:'shop',intent:'renewal',icon:'calendar'},
  autoRenew&&activity.days<=60&&overviewScenario==='renewal-no-funds'&&{tone:'danger',title:'Недостаточно средств для автопродления',description:'Пополните балансовый счёт или продлите активность вручную.',cta:'Открыть финансы',page:'finances',icon:'wallet'},
  hasExpiry&&{tone:'warning',title:`Скоро сгорит ${financeSnapshot.expiryBV} BV`,description:`Левая нога · ${displayDay(financeSnapshot.expiryDate)}`,cta:'Посмотреть баллы',page:'finances',intent:'expiring-points',icon:'clock-circle'},
 ].filter(Boolean);
 return notices.length>0&&<div className="pd-overview-alerts">
  {notices.slice(0,expanded?undefined:2).map(notice=><div key={notice.title} data-tone={notice.tone}><BannerCard attention title={notice.title} description={notice.description} icon={icon(notice.icon)} action={button(notice.cta,()=>navigate(notice.page,notice.intent),'White')}/></div>)}
  {notices.length>2&&<button type="button" className="pd-text-link" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Свернуть':`Ещё ${notices.length-2}`}</button>}
 </div>;
}

function OverviewFeed({combined,Shared,db,ledger,invitees,points,button,navigate,career,member,initialExpanded=false}){
 const [filter,setFilter]=useState(combined?'upcoming':'Все'),[expanded,setExpanded]=useState(initialExpanded);
 const events=overviewEvents(ledger,invitees,points,career,member);
 const visible=events.filter(event=>filter==='Все'||event.type===filter);
 const tabs=combined?[{value:'upcoming',label:'Предстоящие'},{value:'Все',label:'Недавние'},...feedItems.slice(1)]:feedItems;
 return <ProfileCard title={combined?'События':'Лента событий'} onTitleClick={combined?()=>navigate('calendar'):undefined} className="pd-overview-card pd-overview-feed">
  {(combined||events.length)?<><SegmentedTabs label="Фильтр событий" idPrefix="overview-events-" panelId="overview-events" value={filter} onChange={value=>{setFilter(value);setExpanded(false);}} items={tabs}/>
   <div id="overview-events" role="tabpanel" aria-labelledby={"overview-events-"+filter}>
    {filter==='upcoming'?<UpcomingEvents {...{Shared,db,navigate}} insetHighlight/>:<>
    <ul className="pd-overview-list">{visible.slice(0,expanded?undefined:5).map(event=><li key={event.key}><button type="button" className={combined?'ds-hover-row':undefined} onClick={()=>navigate(event.page,event.intent)}>
     <strong>{event.label}</strong><span>{event.text}</span><small>{event.dayOnly?displayDay(event.instant.slice(0,10)):overviewTime(event.instant)}</small>
    </button></li>)}</ul>
    {!visible.length&&<EmptyEvents title="В этой категории пока нет событий."/>}
    {visible.length>5&&button(expanded?'Свернуть':'Показать все',()=>setExpanded(!expanded),'Ghost')}
    </>}
   </div>
  </>:<EmptyEvents title="Событий пока нет."/>}
 </ProfileCard>;
}

export function PartnerDashboard({photo,version,recentOrders,invitationsScenario,intent,inviteOpen,setInviteOpen,onInvite,onReview,inviteSponsor,member,model,loading,icon,button,navigate,profileCard,renderProfile,sponsorCard,placementSide,onPlacementChange,Shared,db,financeScenario='ready',financeSession,autoRenew,overviewScenario}){
 const locale=useLocale();
 const [inviteLanguage,setInviteLanguage]=useState(locale);
 const [placementOpen,setPlacementOpen]=useState(false),[emailOpen,setEmailOpen]=useState(intent==='invite-email'),[awardsOpen,setAwardsOpen]=useState(false);
 const [awardsRank,setAwardsRank]=useState(null);
 useEffect(()=>{if(intent==='invite-email')setEmailOpen(true);},[intent]);
 const closeInviteLinks=()=>{setInviteOpen(false);if(intent==='invite')navigate('overview');};
 const combined=document.documentElement.hasAttribute('data-gumloop-trial');
 const requestedConcept=new URLSearchParams(window.location.search).get('overviewConcept');
 const concept=combined&&isOverviewConcept(requestedConcept)?requestedConcept:null;
 const records=useInviteRecords();
 const frozen=model.locked,noStatus=!model.statusLevel,empty=noStatus||financeScenario==='empty',loadingFinance=financeScenario==='loading';
 const fixtures=invitationsScenario==='empty'?[]:invitationFixtures;
 const local=records.map(record=>({...record,state:isExpired(record)?'expired':{invited:'invited',registered:'registered',placed:'client'}[record.stage],registered:record.registeredAt?localDayKey(record.registeredAt):'',new:!!record.registeredAt,attention:record.stage==='registered'?[4]:[],deadlineOrder:999}));
 const invitees=[...local,...fixtures].filter(isDirectInvitee);
 const ledger=ledgerFor(financeScenario,member);
 const requests=empty?[]:financeSession?.requests||initialRequests;
 const wallet=walletSummary({ledger,requests,reserved:financeSession?.reserved||0,scenario:financeScenario,isEmpty:empty});
 const career=careerSnapshot({intent,member,hasPackage:!noStatus,ledger,invitees});
 const points=empty||frozen?[0,0]:remainingLegPoints();
 const openEmail=()=>{
  if(inviteOpen)closeInviteLinks();
  setEmailOpen(true);
 };
 const inviteEmail=(inDialog=false)=><CabinetButton Shared={Shared} db={db} size="40" icon={inDialog?'letter-linear':undefined} label={inDialog?'Пригласить по email':'По email'} ariaLabel="Пригласить по email" tone="Outline" disabled={frozen||!onInvite}
   onClick={openEmail}/>;
 const inviteActions=<div className="pd-invite-actions">
  <div className="pd-placement-note">
   <div><span>Сторона размещения</span><strong>{placementSide==='L'?'Левая нога':'Правая нога'}</strong></div>
   {!frozen&&<CabinetButton Shared={Shared} db={db} size="40" tone="Outline" label="Изменить" onClick={()=>setPlacementOpen(true)}/>}
  </div>
 </div>;
 const inviteHeading=frozen?<span>{inviteLanguage.toUpperCase()}</span>:<LanguageSelector {...{Shared,db}} label="Язык ссылки" value={inviteLanguage} onChange={setInviteLanguage}/>;
 const inviteContent=<section className="pd-binary-invite" aria-label="Пригласить"><ProfileCardHeader title="Пригласить" onTitleClick={()=>navigate('links')} actions={<CabinetControlSize.Provider value="40">{inviteHeading}</CabinetControlSize.Provider>}/><ReferralLinks {...{Shared,db,frozen}} compact language={inviteLanguage} onLanguageChange={setInviteLanguage} onEmail={openEmail} emailDisabled={frozen||!onInvite}/></section>;
 const invite=<ProfileCard className="pd-invite-panel" title="Пригласить" headingActions={inviteEmail()}>
  {inviteActions}
  <ReferralLinks Shared={Shared} db={db} frozen={frozen}/>
 </ProfileCard>;
 const careerCard=<ProfileCard title="Карьера Virena" className="pd-overview-card">
  <CareerDetails career={career} compact={combined} initialExpanded={version==='inventory'}/>
  {button('Мои награды',()=>{setAwardsRank(career.rank);setAwardsOpen(true);})}
 </ProfileCard>;
 const busyFinance=title=><ProfileCard title={title} onTitleClick={combined?()=>navigate('finances'):undefined} className="pd-overview-card"><div className="overview-loading" role="status" aria-label={'Загрузка: '+title}><span/><span/><span/></div></ProfileCard>;
 const financeCard=loadingFinance?busyFinance('Финансы'):<OverviewFinances onTitleClick={combined?()=>navigate('finances'):undefined} {...{Shared,db,ledger,wallet,requests,empty,frozen,button,navigate}} scenario={financeScenario} initialExpanded={version==='inventory'}/>;
 const teamCard=<OverviewTeam {...{Shared,db,invitees,frozen,button,navigate}} attention={invitees.some(person=>person.attention?.length)} successorPending={overviewScenario==='inheritance'} firstInvite={onInvite&&button('Пригласить первого',()=>setEmailOpen(true))}/>;
 const feedCard=<OverviewFeed {...{combined,Shared,db,ledger,invitees,button,navigate}} points={empty||frozen?[]:pointBatches} career={career} member={member} initialExpanded={version==='inventory'}/>;
 const binaryCard=loadingFinance?<ProfileCard title="Бинар" onTitleClick={combined?()=>navigate('genealogy'):undefined} className="pd-overview-card pd-overview-binary"><div className="overview-loading" role="status" aria-label="Загрузка: Бинар"><span/><span/><span/></div>{combined&&inviteContent}</ProfileCard>:<OverviewBinary {...{Shared,db,ledger,points,placementSide,onPlacementChange,empty,noStatus,frozen,button,navigate}} counts={genealogyCells[0].counts} initialExpanded={version==='inventory'} directPlacement={combined}>{combined&&inviteContent}</OverviewBinary>;
 const statusCard=<StatusCard {...{ledger,frozen,button,navigate}} status={model.statusLevel} scenario={financeScenario} initialExpanded={version==='inventory'}/>;
 const bonusCard=<AnnualBonus {...{ledger,invitees}} frozen={frozen}/>;
 return <div className={'partner-dashboard'+(loading?' card-loading':'')} data-member={member} aria-busy={loading} inert={loading?true:undefined}>
  <OverviewAlerts {...{member,model,financeScenario,overviewScenario,empty,autoRenew,icon,button,navigate}} initialExpanded={version==='inventory'}/>
  {concept?<OverviewConcepts concept={concept} metrics={[
   {key:'finance',label:'Доступно к выводу',value:loadingFinance?'…':euro(wallet.available)},
   {key:'team',label:'Лично приглашённых',value:invitees.length},
   {key:'career',label:'Шаги к рангу',value:career.target&&career.state!=='no-package'?career.steps+' / '+career.target:'—'},
   {key:'status',label:'Статус',value:model.statusLevel||'Без статуса'}
  ]} cards={{profile:<PartnerMemberSummary identity={renderProfile(<RankTitle rank={career.rank}/>)} sponsor={sponsorCard} {...{button,navigate}}/>,team:teamCard,finance:financeCard,binary:binaryCard,events:feedCard,orders:recentOrders,career:careerCard,status:statusCard,bonus:bonusCard}}/>:combined?<OverviewColumns
   profile={<PartnerMemberSummary identity={renderProfile(<RankTitle rank={career.rank}/>)} sponsor={sponsorCard} {...{button,navigate}}/>}
   rail={<>{binaryCard}{feedCard}{recentOrders}</>}>
   {teamCard}{financeCard}{careerCard}{statusCard}{bonusCard}
  </OverviewColumns>:<PartnerOverviewLayouts partner sponsor={sponsorCard} {...{button,navigate,version}} identity={profileCard} invite={invite} rank={<RankTitle rank={career.rank}/>} sidebar={<OverviewSidebar sponsor={sponsorCard} {...{Shared,db,button,navigate}}/>}
   lead={version==='desk'&&financeCard}>
   <div className="pd-overview-pair pd-overview-primary">
    {version!=='desk'&&financeCard}
    {binaryCard}
    {version==='desk'&&careerCard}
   </div>
   {!frozen&&invitees.some(person=>person.attention?.length)&&<ProfileCard title="Требуют внимания" className="pd-overview-card pd-overview-mobile-attention">
    <p>{invitees.filter(person=>person.attention?.length).length} участников</p>{button('Посмотреть',()=>navigate('invitations','attention'))}
   </ProfileCard>}
   <div className="pd-overview-three">
    {version!=='desk'&&careerCard}
    {statusCard}
    {bonusCard}
   </div>
   <div className="pd-overview-pair">{teamCard}{feedCard}</div>
   {recentOrders}
  </PartnerOverviewLayouts>}
  {inviteOpen&&<CabinetDialog title="Пригласить партнёра" Shared={Shared} db={db} className="pd-invite-dialog" headerActions={combined?inviteHeading:inviteEmail(true)} onClose={closeInviteLinks}>
   {inviteActions}
   <ReferralLinks {...{Shared,db,frozen}} compact={combined} language={inviteLanguage} onLanguageChange={setInviteLanguage} onEmail={openEmail} emailDisabled={frozen||!onInvite} initialQr={intent==='invite-market-qr'} modal/>
  </CabinetDialog>}
  {emailOpen&&!frozen&&<InviteByEmailDialog photo={document.documentElement.hasAttribute('data-gumloop-trial')?photo:undefined} Shared={Shared} db={db} onClose={()=>setEmailOpen(false)} sponsor={inviteSponsor} side={placementSide} {...{onInvite,onReview}}/>}
  {awardsOpen&&<AchievementGallery Shared={Shared} db={db} onClose={()=>setAwardsOpen(false)} rank={awardsRank} packageName={model.statusLevel} member={member} {...{packageImages,stateImages}}/>}
  {placementOpen&&<PlacementConfirmation Shared={Shared} db={db} side={placementSide==='L'?'R':'L'} onClose={()=>setPlacementOpen(false)} onConfirm={()=>{onPlacementChange?.(placementSide==='L'?'R':'L');setPlacementOpen(false);}}/>}
 </div>;
}
