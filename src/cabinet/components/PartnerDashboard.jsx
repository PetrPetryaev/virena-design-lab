import {formatUserTime} from '../../userTime.js';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import {ownerActivity} from './ownerActivity.js';
import InvitationAttention from './InvitationAttention.jsx';
import {remainingLegPoints} from './financeData.js';
import EmptyIllustration from './EmptyIllustration.jsx';
import Facts from './Facts.jsx';
import {ProfileCard} from './Profile.jsx';
import {shareIcon, copyIcon, shareLink} from '../../ds/linkActions.js';
import React,{useEffect,useRef,useState} from 'react';
import {TreeDialog} from './GenealogyWorkspace.jsx';
import {financeSnapshot,euro,ledgerFor,initialRequests,periodBounds,incomeFor,inPeriod} from './financeData.js';
import {invitationFixtures,isDirectInvitee,inFunnel,sortInvitations} from './invitationsData.js';
import {genealogyCells} from './genealogyData.js';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import CabinetButton from './CabinetButton.jsx';
import {BannerCard} from './Cards.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import AchievementGallery from './AchievementGallery.jsx';
import {packageImages,stateImages} from './achievementAssets.js';
import {marketInviteUrl} from '../../storeReferral.js';
import ReferralQrDialog,{ReferralAddress} from './ReferralQrDialog.jsx';
import BinaryCard from './BinaryCard.jsx';
import PackageUpgradeCard from './PackageUpgradeCard.jsx';
import TreeLegMetrics from './TreeLegMetrics.jsx';
import FinanceWallet from './FinanceWallet.jsx';
import {walletSummary} from './walletData.js';
import {AS_OF} from './financeData.js';
import PartnerOverviewLayouts from './PartnerOverviewLayouts.jsx';
import MemberRank from './MemberRank.jsx';
import CareerDetails,{RankMeter,rankCaption} from './CareerDetails.jsx';
import {careerIntents,careerLevels,careerSnapshot} from './careerData.js';
import MemberAvatar from './MemberAvatar.jsx';
import './partner-dashboard.css';

const marketInvite=['Магазин для клиентов',marketInviteUrl()];
const links=[['Регистрация партнёра','https://example.com/register?ref=alexandra92'],marketInvite,['Сайт компании','https://example.com/?ref=alexandra92']];
const events=ledgerFor('ready','partner').map(row=>({type:'Деньги',text:`${row.amount>0?'+':''}${euro(row.amount)} ${row.kind} – ${row.basis}`,instant:row.instant,page:'finances'})).concat([
 {type:'Команда',text:'Анна Морозова зарегистрировалась в команде',instant:'2026-11-03T10:30:00+03:00',page:'invitations'},
 {type:'Карьера',text:'Активность продлена до 03.11.2027',instant:'2026-11-03T09:00:00+03:00',page:'profile'},
]).sort((a,b)=>b.instant.localeCompare(a.instant));

export const PreviousOverview=React.createContext(false);
function Card({title,icon,children,className=''}) {
 const previous=React.useContext(PreviousOverview);
 if (previous&&title) return <section className={'pd-card '+className}><div className="pd-title">{icon}<h3>{title}</h3></div>{children}</section>;
 if (!title) return <section className={'pd-card '+className}>{children}</section>;
 return <ProfileCard className={'pd-card '+className} title={title}>{children}</ProfileCard>;
}
function TeamFacts({rows}) {
 const previous=React.useContext(PreviousOverview);
 if(previous)return <div className="pd-facts">{rows.map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b></div>)}</div>;
 return <Facts rows={rows}/>;
}
export function PartnerNotice({member,model,icon,button,navigate}){
 const notice=ownerActivity[member];
 return notice?<BannerCard member={member} attention title={notice.title} description={notice.description} icon={icon(notice.icon)} action={button(notice.cta,()=>navigate(notice.page,notice.intent),'White')}/>:null;
}
export function RankProgress({rank,noPackage,frozen,onAwards,steps=noPackage?0:financeSnapshot.steps}){
 const target=careerLevels[rank]?.[0];
 return <section className="pd-career-compact" aria-label="Карьера"><div className="pd-rank-row"><MemberRank rank={rank}/><span>Карьера</span></div>
  {target&&!noPackage&&<RankMeter steps={steps} target={target} compact/>}
  <p>{frozen?'Активность заморожена':rankCaption({state:noPackage?'no-package':'ready',rank,steps,target})}</p>
  {onAwards&&<button type="button" className="pd-text-link" onClick={onAwards}>Подробнее о ранге</button>}</section>;
}
export function PartnerDashboard({ownerPhoto,invitationsScenario,intent,inviteOpen,setInviteOpen,inviteInProfile,layout,member,model,loading,icon,button,navigate,productCard,profileCard,sponsorCard,placementSide,onPlacementChange,Shared,db,financeScenario='ready',financeSession}){
 const previousLayout=React.useContext(PreviousOverview);
 const frozen=model.locked, noPackage=!model.package;
 const [filter,setFilter]=useState('Все'),[expanded,setExpanded]=useState(false),[message,setMessage]=useState(''),[placementOpen,setPlacementOpen]=useState(false),[qr,setQr]=useState(()=>intent==='invite-market-qr'&&!frozen?{name:marketInvite[0],url:marketInvite[1]}:null),[awardsOpen,setAwardsOpen]=useState(false);

 const toastTimer=useRef(null);
 const toastGeneration=useRef(0);
 React.useLayoutEffect(()=>{
  setMessage('');
  return ()=>{
   toastGeneration.current++;
   clearTimeout(toastTimer.current);
  };
 },[inviteOpen,qr,placementOpen]);
 const notify=(text,generation)=>{
  if(generation!==toastGeneration.current)return;
  clearTimeout(toastTimer.current);
  setMessage(text);
  toastTimer.current=setTimeout(()=>setMessage(''),2800);
 };
 const copy=async value=>{
  const generation=toastGeneration.current;
  try{await navigator.clipboard.writeText(value);notify('Ссылка скопирована',generation);}
  catch{notify('Не удалось скопировать ссылку',generation);}
 };
 const share=async (name,url)=>{
  const generation=toastGeneration.current;
  try{if(await shareLink({title:name,text:'Ссылка Virena',url})==='copied')notify('Ссылка скопирована',generation);}
  catch{notify('Не удалось поделиться ссылкой',generation);}
 };
 const emptyTeam=invitationsScenario==='empty';
 const allEvents=noPackage?[]:events.filter(e=>!emptyTeam||e.type!=='Команда');
 const visible=allEvents.filter(e=>filter==='Все'||filter===e.type);
 const ledger=ledgerFor(financeScenario,member), {available,paid,pendingTotal:pending,next}=walletSummary({ledger,requests:financeSession?.requests||initialRequests,reserved:financeSession?.reserved||0,scenario:financeScenario,isEmpty:noPackage||financeScenario==='empty'});
 const month=incomeFor(ledger,periodBounds('month')).reduce((sum,r)=>sum+r.amount,0),previous=incomeFor(ledger,periodBounds('month',-1)).reduce((sum,r)=>sum+r.amount,0);
 const monthChange=previous===0?null:Math.round((month-previous)/Math.abs(previous)*100);
 const direct=emptyTeam?[]:invitationFixtures.filter(isDirectInvitee), attention=sortInvitations(direct.filter(p=>inFunnel(p,'attention')),'urgency').slice(0,3);
 const legValue=leg=>frozen||noPackage||financeScenario==='empty'?0:remainingLegPoints()[leg==='Левая'?0:1];
 const career=careerSnapshot({intent,member,hasPackage:!noPackage,ledger,invitees:direct});
 const teamPhotos=direct.filter(person=>person.photo).slice(0,3);
 const emptyTeamBrief=<div className="pd-first-invite">
  <span className="pd-empty-avatars" aria-hidden="true"><Shared.Avatar photo={ownerPhoto} initials="АС" size={32}/><b>+</b><i/><i/><i/></span>
  <span>Пока нет приглашённых</span>
  {!frozen&&<div className="pd-first-invite-actions">
   <CabinetButton Shared={Shared} db={db} size="40" label="Пригласить первого" onClick={()=>setInviteOpen(true)}/>
   <CabinetButton Shared={Shared} db={db} size="40" icon={copyIcon} label="Скопировать ссылку приглашения" onClick={()=>copy(links[0][1])}/>
  </div>}
  {message&&!inviteOpen&&!qr&&<div className="auth-toast" role="status">{message}</div>}
 </div>;
 const teamBrief=<div><button className="pd-brief-title" onClick={()=>navigate('invitations')}>Команда <img src={new URL('../../assets/navigation/alt-arrow-right-linear.svg',import.meta.url).href} alt=""/></button><div className="pd-brief-members">{teamPhotos.length>0&&<span className="pd-team-avatars" aria-hidden="true">{teamPhotos.map(person=><MemberAvatar key={person.id} cell={person} photo={person.photo} Shared={Shared} size={32}/>)}</span>}{direct.length?<span>{direct.length} лично приглашённых</span>:emptyTeamBrief}</div></div>;
 const [rankOpen,setRankOpen]=useState(()=>careerIntents.includes(intent));
 React.useEffect(()=>{setRankOpen(careerIntents.includes(intent));},[intent]);
 const rankBrief=<div className="pd-rank-trigger">
  <button type="button" className="pd-brief-title" aria-haspopup="dialog" onClick={()=>setRankOpen(true)}>Ваш ранг <img src={new URL('../../assets/navigation/alt-arrow-right-linear.svg',import.meta.url).href} alt=""/></button>
  <div className="pd-brief-rank">
   <MemberRank rank={career.rank}/>
   <div className="pd-rank-brief-progress">
    {career.target&&career.state!=='no-package'&&<RankMeter steps={career.steps} target={career.target} compact/>}
    <span className="pd-rank-brief-caption">{rankCaption(career)}</span>
   </div>
  </div>
 </div>;
 const careerCard=<RankProgress rank={career.rank} steps={career.steps} noPackage={career.state==='no-package'} frozen={career.state==='frozen'} onAwards={()=>setRankOpen(true)}/>;
 const isNew=layout==='desk'||layout==='team';
 const packageCard=<PackageUpgradeCard {...{Shared,db,frozen,loading,navigate}} skeleton={()=>null} pack={model.package} example={ledger.find(r=>r.id==='F-1105')}/>;
 const compactFinance=layout==='desk', walletLoading=loading||financeScenario==='loading';
 const annualBonus=euro(frozen||noPackage?0:ledger.find(r=>r.id==='F-annual')?.amount||0);
 const financeStats=<div className="pd-finance-stats">
  {compactFinance&&<div><button type="button" className="pd-brief-title" onClick={()=>navigate('finances')}>Доступно к выводу {icon('alt-arrow-right')}</button><strong>{euro(available)}</strong>{frozen&&<small>Вывод заблокирован</small>}</div>}
  <div><span>Начислено за месяц</span><div className="pd-month-value"><strong>{euro(month)}</strong>{monthChange!==null&&<Shared.Status tone={monthChange>0?'Success':monthChange<0?'Danger':'Neutral'} label={`${monthChange>0?'+':''}${monthChange}%`}/>}</div></div>
  <div><span>Ожидается</span><div className={compactFinance?'pd-month-value':'pd-pending-value'}>
   <strong>{euro(pending)}</strong>{next&&<small><time dateTime={next.date}>{compactFinance
    ?new Date(next.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'})
    :'Ближайшее: '+next.date.split('-').reverse().join('.')}</time></small>}
  </div></div>
  <div><span>Выведено в {AS_OF.slice(0,4)}</span><strong>{euro(paid)}</strong></div>
  <div><span>Годовой бонус · копится</span>{compactFinance?<strong>{annualBonus}</strong>:<details className="pd-annual"><summary>{annualBonus}</summary><p>{frozen?'Накопленное за год сгорело при заморозке.':noPackage?'Пока нет начислений.':'Расчётный год: 25.10.2026 – 24.10.2027. Выплата после 25.10.2027.'}</p></details>}</div>
 </div>;
 const wallet=compactFinance?<section className="profile-card pd-card pd-finance-overview" aria-label="Финансы">
  {!walletLoading&&financeStats}
 </section>:<div className="profile genealogy pd-wallet-area fd-dashboard" data-direction="calm"><FinanceWallet {...{Shared,db,frozen,next,available,paid}} loading={walletLoading} skeleton={()=>null} onDetails={()=>navigate('details')} detailsDisabled={frozen} onPending={()=>navigate('finances')} pendingDisabled={frozen} requestControl={frozen?<p>Вывод заблокирован до продления активности</p>:<CabinetButton Shared={Shared} db={db} size="40" tone="Primary" label="Заявка на вывод" onClick={()=>navigate('finances')}/>}>{financeStats}</FinanceWallet></div>;
 const binary=previousLayout?<Card className="pd-binary" title="Бинар" icon={icon('Branch')}><div className="pd-binary-layout"><div className="pd-placement-tile"><span>Новые приглашённые</span><strong>{placementSide==='L'?'Левая':'Правая'} нога</strong>{!frozen&&<button type="button" className="pd-text-link" onClick={()=>setPlacementOpen(true)}>Изменить</button>}</div><TreeLegMetrics points={[legValue('Левая'),legValue('Правая')]} counts={genealogyCells[0].counts} unit="баллов" className="pd-leg-metrics"/></div><p>{frozen?'Баллы сгорели при заморозке, новые не начисляются.':noPackage?'Баллы не засчитываются без пакета.':`За вчера: 1 цикл · 100,00 €. Следующий расчёт: ${formatUserTime('2026-11-06T09:00:00+03:00',{timeStyle:'short'})}–${formatUserTime('2026-11-06T10:00:00+03:00',{timeStyle:'short'})}.`}</p>{button('Открыть структуру',()=>navigate('genealogy'))}</Card>:<div className="profile genealogy overview-binary" data-finance-type="unified"><div className="fd-dashboard" data-direction="calm">
  <BinaryCard counts={genealogyCells[0].counts} {...{Shared,db,placementSide,onPlacementChange,loading,frozen,noPackage,navigate}} skeleton={()=>null} isEmpty={noPackage||financeScenario==='empty'} points={[legValue('Левая'),legValue('Правая')]} goPoints={()=>navigate('finances','expiring-points')}/>
 </div></div>;
 const attentionCard=<ProfileCard title="Требует внимания" className="pd-card pd-attention" headingActions={attention.length>0&&
  <CabinetButton Shared={Shared} db={db} size="40" tone="Soft" label="Посмотреть все" onClick={()=>navigate('invitations','attention')}/>
 }>
  {attention.length>0&&<div className="ds-data-table ds-table-body pd-action-list">{attention.map(p=>
   <button type="button" key={p.id} className="ds-table-row pd-attention-person" onClick={()=>navigate('invitations',p.id)}>
    <MemberAvatar cell={p} photo={p.photo} Shared={Shared} size={40}/>
    <InvitationAttention cell={p} Shared={Shared} withName/>
   </button>)}</div>}
  {attention.length===0&&<div className="pd-feed-empty"><EmptyIllustration kind="invitations"/><strong>Всё спокойно</strong><p>Сейчас в команде нет участников, требующих внимания.</p></div>}
 </ProfileCard>;
 const team=<Card title="Команда" icon={icon('Users')}><div className="pd-team-total"><strong>{direct.length}</strong><span>лично приглашённых</span></div><div className="pd-team-avatars">{teamPhotos.map(p=><MemberAvatar key={p.id} cell={p} photo={p.photo} Shared={Shared} size={40}/>)}</div><TeamFacts rows={[
  ['С пакетом / без пакета',direct.filter(p=>p.pack).length+' / '+direct.filter(p=>!p.pack).length],
  ['Клиенты / льготное окно / заморожены',['client','grace','frozen'].map(state=>direct.filter(p=>p.state===state).length).join(' / ')]
  ]}/>{layout!=='desk'&&<><p><strong>Требуют внимания</strong></p>{attention.map(p=><InvitationAttention key={p.id} cell={p} Shared={Shared} withName/>)}</>}{button('Вся команда',()=>navigate('invitations'))}</Card>;
 const feed=<Card title="Лента событий" icon={icon('clock-circle')} className="pd-feed">{allEvents.length===0?<div className="pd-feed-empty"><EmptyIllustration kind="news"/><strong>Событий пока нет</strong><p>Здесь появятся начисления и новости вашей команды.</p></div>:<><SegmentedTabs className="pd-tabs" label="Фильтр событий" idPrefix="overview-events-" panelId="overview-events" value={filter} onChange={v=>{setFilter(v);setExpanded(false)}} items={['Все','Деньги','Команда','Карьера'].map(value=>({value,label:value}))}/><div id="overview-events" role="tabpanel"><div className="ds-data-table ds-table-body pd-action-list">{visible.length?visible.slice(0,expanded?undefined:(layout==='desk'?4:10)).map(e=><button className="ds-table-row pd-event pd-row-copy" type="button" key={e.text} onClick={()=>navigate(e.page)}><span>{e.text}</span><small>{formatUserTime(e.instant,{dateStyle:'short',timeStyle:'short'})}</small></button>):<p>В этой категории пока нет событий.</p>}</div>{visible.length>(layout==='desk'?4:10)&&button(expanded?'Свернуть':'Показать все',()=>setExpanded(!expanded))}</div></>}</Card>;
 const upcoming=<Card title="Ближайшие события" icon={icon('calendar')}><p>Ближайших событий пока нет.</p></Card>;
 const invite=!inviteInProfile&&<div className="pd-invite-trigger"><CabinetButton Shared={Shared} db={db} size="40" tone="Primary" label="Пригласить партнёра" onClick={()=>setInviteOpen(true)}/></div>;
 return <div className={"partner-dashboard"+(loading?" card-loading":"")} data-member={member} aria-busy={loading} inert={loading?true:undefined}>
 <PartnerNotice {...{member,model,icon,button,navigate}}/>
 {isNew?<PartnerOverviewLayouts {...{layout,wallet,packageCard,binary,team,feed,upcoming,invite,attentionCard,teamBrief,rankBrief}} identity={profileCard} sponsor={sponsorCard} rank={careerCard} banner={productCard}/>:<>
  <div className="pd-top"><div className="pd-profile-composite">{profileCard}{careerCard}{sponsorCard}</div>{packageCard}</div>
  {wallet}
  <section className="pd-section" aria-labelledby="pd-team-title"><div className="pd-section-heading"><h2 id="pd-team-title">Структура и команда</h2><p>Бинар и лично приглашённые</p></div><div className="pd-development">{binary}{team}</div></section>
  <div className="pd-bottom"><div className="pd-product-slot">{productCard}</div><div className="pd-feed-column">{feed}{upcoming}</div></div>
  {invite}
 </>}
 {inviteOpen&&<CabinetDialog title="Пригласить партнёра" Shared={Shared} db={db} className="pd-invite-dialog" notification={qr?undefined:message} onClose={()=>setInviteOpen(false)}><div className="pd-invite-content">{links.map(([name,url])=><div className="pd-link" key={name}><div><strong>{name}</strong>{url===marketInvite[1]&&!frozen?<ReferralAddress url={url}/>:<small>{url.replace('https://','')}</small>}</div><div className="pd-link-actions"><CabinetButton Shared={Shared} db={db} size="40" icon={copyIcon} label={`Копировать: ${name}`} disabled={frozen} onClick={()=>copy(url)}/><CabinetButton Shared={Shared} db={db} size="40" icon="qr-code-linear" label={`QR-код: ${name}`} disabled={frozen} onClick={()=>setQr({name,url})}/><CabinetButton Shared={Shared} db={db} size="40" icon={shareIcon} label={`Поделиться: ${name}`} disabled={frozen} onClick={()=>share(name,url)}/ ></div></div>)}{frozen?<p>Ссылки не работают до продления.</p>:<div className="pd-placement-note"><span>Новые приглашённые попадут в {placementSide==='L'?'левую':'правую'} ногу.</span> <button type="button" onClick={()=>setPlacementOpen(true)}>Изменить сторону</button></div>}</div></CabinetDialog>}
 {rankOpen&&<CabinetDialog title="Ваш ранг" className="pd-rank-dialog" Shared={Shared} db={db} onClose={()=>setRankOpen(false)}>
  <CareerDetails career={career}/>
  <button type="button" className="pd-text-link" onClick={()=>{setRankOpen(false);setAwardsOpen(true);}}>Мои награды</button>
 </CabinetDialog>}
 {awardsOpen&&<AchievementGallery Shared={Shared} db={db} onClose={()=>setAwardsOpen(false)} rank={career.rank} packageName={model.package} member={member} {...{packageImages,stateImages}}/>}
 {qr&&<ReferralQrDialog Shared={Shared} db={db} title={qr.name} url={qr.url} notification={message} onCopy={copy} onClose={()=>setQr(null)}/>}
 {placementOpen&&<PlacementConfirmation Shared={Shared} db={db} side={placementSide==='L'?'R':'L'} onClose={()=>setPlacementOpen(false)} onConfirm={()=>{onPlacementChange?.(placementSide==='L'?'R':'L');setPlacementOpen(false)}}/>}
 </div>;
}
