import EmptyState from '../../ds/EmptyState.jsx';
import Disclosure from '../../ds/Disclosure.jsx';
import ProgressMeter from '../../ds/ProgressMeter.jsx';
import React,{useState} from 'react';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import Facts from './Facts.jsx';
import CabinetButton,{CardListButton} from './CabinetButton.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import {partnerPackages} from './packageData.js';
import {profileAccountBalances} from './profileAccountBalances.js';
import {AS_OF,bv,euro,financeSnapshot,inPeriod,incomeFor,periodBounds} from './financeData.js';
import {binaryOverview,daysBetween,isRecentlyRegistered,overviewTime,withdrawalAvailability} from './overviewData.js';
import {displayDay} from '../../userTime.js';
import {formatMoney,formatPrice} from '../../numberFormat.js';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import Chevron from '../../ds/DatePickerChevron.jsx';
import InvitationAttention from './InvitationAttention.jsx';
import {sortInvitations} from './invitationsData.js';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import {events,eventIsPast} from '../calendarData.js';

export function StatusCard({status,ledger,scenario,frozen,button,navigate,onPurchases,finance=false,initialExpanded=false}){
 const index=partnerPackages.findIndex(level=>level.name===status);
 const current=partnerPackages[index],next=partnerPackages[index+1];
 const lost=ledger.filter(row=>row.capped&&row.lost);
 const sum=rows=>rows.reduce((total,row)=>total+row.lost,0);
 const previousMonth=periodBounds('month',-1);
 const monthlyLoss=lost.filter(row=>inPeriod(row,previousMonth));
 const late=scenario==='upgrade-300'?2000:scenario==='upgrade-150'?1000:0;
 const price=finance?formatPrice:formatMoney;
 const shortfall=next&&price(next.threshold-(current?.threshold||0));
 const cycleLimit=current?(next?<>{price(current.threshold)} / {bv(current.threshold*.15)} балла</>:'Без ограничения'):'—';
 const lossPoints=bv(monthlyLoss.reduce((total,row)=>total+(row.lostPoints||0),0));
 const monthlyLossAmount=euro(sum(monthlyLoss));
 const facts=finance?(current&&next?[
  ['Потолок засчёта с одной покупки',cycleLimit],
  ['Недополучено в октябре',monthlyLoss.length?<button type="button" className="finance-row-trigger finance-metric-link" aria-label={`Недополучено в октябре: ${monthlyLossAmount} ВЗР · ${lossPoints} балла`} onClick={()=>onPurchases(previousMonth)}>{monthlyLossAmount} ВЗР · {lossPoints} балла</button>:'Потолок не срабатывал']
 ]:[]):[
  ['Потолок засчёта с одной покупки',cycleLimit],
  ['Недополучено из-за статуса за месяц',euro(sum(lost.filter(row=>inPeriod(row,periodBounds('month')))))],
  ['Недополучено из-за статуса за всё время',euro(sum(lost))]
 ];
 return <ProfileCard title={finance&&!status?'Как получить статус':'Статус'} className={finance?'fd-card fd-status-card finance-metric-card':'pd-overview-card finance-metric-card'}>
  <strong className="pd-metric-value">{status||'Без статуса'}</strong>
  {scenario==='status-return'&&<p>Статус пересчитан возвратом</p>}
  {current&&!next&&<p>{finance?'Максимальный статус, потолка засчёта нет':'Максимальный статус'}</p>}
  {!!facts.length&&<Facts className="finance-metric-facts" rows={facts}/>}
  {!finance&&!!lost.length&&button('Список покупок',onPurchases||(()=>navigate('finances','status-purchases')))}
  {next&&(current||!finance)&&<div className="finance-metric-highlight">
   <span>До статуса «{next.name}»</span><strong>{shortfall}</strong>
   <small>Покупки на оставшуюся сумму{current&&!late&&` · окно ${financeSnapshot.upgradeDaysLeft} дн.`}</small>
  </div>}
  {late>0&&<p>{finance?'Доплата + покупка продукции на '+bv(late*.15)+' BV (около '+formatPrice(late)+')':<>Обязательная продукция для повышения · {formatMoney(late)}</>}</p>}
  {(!finance||next)&&<Disclosure variant="card" open={initialExpanded||finance&&!status||undefined} summary={finance&&current?'Доплаты до более высоких статусов':'Все статусы и пороги'}>
   <Facts className="finance-metric-facts" rows={(finance&&current?partnerPackages.slice(index+1):partnerPackages).map(level=>[level.name,(finance?formatPrice:formatMoney)(level.threshold-(finance&&current?current.threshold:0))])}/>
   <p>С 1-го по 90-й день статус повышается по сумме покупок.</p>
   <p>На 91–180-й день для повышения нужна обязательная продукция на 1 000 €. С 181-го дня — на 2 000 €.</p>
   {finance&&current&&next&&<p>Статус действует с момента оплаты. Прошлые покупки не пересчитываются.</p>}
   {finance&&<p>Подписка Virena Pulse не учитывается в сумме покупок для статуса.</p>}
  </Disclosure>}
  {next&&(frozen?<p>Продлите активность, чтобы повысить статус.</p>:button('Повысить статус',()=>navigate('shop')))}
 </ProfileCard>;
}

export function OverviewFinances({Shared,db,ledger,wallet,requests,scenario,empty,frozen,button,navigate,onTitleClick,initialExpanded=false}){
 const [topUp,setTopUp]=useState(false);
 const income=incomeFor(ledger,periodBounds('month'));
 const category=(label,...sources)=>[label,euro(income.filter(item=>sources.includes(item.source)).reduce((sum,item)=>sum+item.amount,0))];
 const total=rows=>rows.reduce((sum,row)=>sum+row.amount,0);
 const prev=total(incomeFor(ledger,periodBounds('month',-1)));
 const change=prev?Math.round((total(income)-prev)/Math.abs(prev)*100):null;
 const paid=requests.filter(row=>row.status==='Выплачена');
 const lastPayment=paid.map(row=>row.paid).sort().at(-1);
 const remaining=withdrawalAvailability(requests);
 const comparisonMonth=periodBounds('month',-1).from;
 const comparisonLabel=new Intl.DateTimeFormat('ru-RU',{month:'long',timeZone:'UTC'}).format(new Date(comparisonMonth));
 return <ProfileCard title="Финансы" onTitleClick={onTitleClick} className="pd-overview-card pd-overview-finances">
  <dl className="pd-metric-summary">
   <div><dt>Доступно к выводу</dt><dd>{euro(wallet.available)}</dd></div>
   <div><dt>Начислено, ждёт закрытия периода</dt><dd>{euro(wallet.pending.filter(row=>!row.accruing).reduce((sum,row)=>sum+row.amount,0))}</dd></div>
   <div><dt>Выведено за всё время</dt><dd>{euro(total(paid))}</dd>{lastPayment&&<dd className="pd-metric-caption">Последняя выплата {displayDay(lastPayment)}</dd>}</div>
   <div><dt>Балансовый счёт</dt><dd>{euro(empty?0:profileAccountBalances.balance)}</dd><dd>{button('Пополнить',()=>setTopUp(true),'Ghost')}</dd></div>
  </dl>
  <Disclosure variant="card" open={initialExpanded||undefined} summary={<>Начисления за месяц <strong>{euro(total(income))}</strong></>}>
   {change!==null&&<p>Изменение к предыдущему месяцу ({comparisonLabel}) · {change>0?'+':''}{change}%</p>}
   <Facts rows={[
    category('ВЗР','ВЗР','ВЗР с подписок'),
    category('Бинарный бонус','Бинарный бонус'),
    category('Наставнический бонус','Наставнический'),
    category('Премия за скорость','Премия за скорость')
   ]}/>
  </Disclosure>
  <div className="pd-overview-actions">
   <CabinetButton Shared={Shared} db={db} size="40" label="Заявка на вывод" tone="Primary" disabled={frozen||empty||remaining===0||scenario==='window'} onClick={()=>navigate('finances','withdraw')}/>
   <small>До двух раз в месяц · осталось {remaining}</small>
  </div>
  {topUp&&<CabinetDialog Shared={Shared} db={db} title="Пополнение балансового счёта" onClose={()=>setTopUp(false)}>
   <p>Пополнение недоступно.</p>{button('Поддержка',()=>navigate('support'))}
  </CabinetDialog>}
 </ProfileCard>;
}

export function OverviewBinary({Shared,db,ledger,points,counts,placementSide,onPlacementChange,empty,noStatus,frozen,button,navigate,initialExpanded=false,directPlacement=false,children}){
 const [placement,setPlacement]=useState(null);
 const {yesterday,month,scheduled,expiring}=binaryOverview(ledger,{frozen,empty});
 return <ProfileCard title="Бинар" onTitleClick={directPlacement?()=>navigate('genealogy'):undefined} className="pd-overview-card pd-overview-binary finance-metric-card">
  <TreeLegMetrics db={db} placementSide={placementSide} className="pd-overview-legs" counts={counts} compactStrength points={points} showStrength={!empty&&!frozen} valueLabel="Остаток" unit="BV"
   onSelect={!frozen&&onPlacementChange?side=>{if(side!==placementSide){if(directPlacement)onPlacementChange(side);else setPlacement(side);}}:undefined}/>
  {frozen&&<p>Баллы сгорели при заморозке. Продлите активность, чтобы снова получать объём.</p>}
  {noStatus&&<p>Баллы начнут начисляться после получения статуса.</p>}
  <Facts className="finance-metric-facts" rows={[
   ['Готово к закрытию',euro(scheduled)],
   ['Сгорит в ближайшие 30 дн.',expiring?<button className="pd-text-link" type="button" onClick={()=>navigate('finances','expiring-points')}>{bv(expiring)} BV</button>:'0 BV']
  ]}/>
  <Disclosure variant="card" open={initialExpanded||undefined} summary="Расчёт и статистика">
   <Facts className="finance-metric-facts" rows={[
    ['Циклов вчера',yesterday],['Циклов за месяц',month],['Следующий расчёт','09:00–10:00 GMT+3']
   ]}/>
  </Disclosure>
  {!directPlacement&&button('Открыть бинарное дерево',()=>navigate('genealogy'))}
  {children}
  {placement&&<PlacementConfirmation Shared={Shared} db={db} side={placement} onClose={()=>setPlacement(null)} onConfirm={()=>{onPlacementChange(placement);setPlacement(null);}}/>}
 </ProfileCard>;
}

export function AnnualBonus({ledger,invitees,frozen}){
 if(frozen)return <ProfileCard title="Годовой бонус" className="pd-overview-card"><p>Накопленный бонус сгорел при заморозке.</p></ProfileCard>;
 const annual=ledger.find(row=>row.source==='Годовой бонус'&&row.accruing);
 if(!annual)return <ProfileCard title="Годовой бонус" className="pd-overview-card"><p>Накоплений пока нет.</p></ProfileCard>;
 const dates=annual.basis.match(/\d\d\.\d\d\.\d{4}/g)||[];
 const [start,end]=dates.map(date=>date.split('.').reverse().join('-'));
 const duration=daysBetween(start,end)+1,used=Math.min(duration,Math.max(0,daysBetween(start,AS_OF)));
 const top=invitees.filter(person=>person.annual>0).sort((a,b)=>b.annual-a.annual).slice(0,3);
 return <ProfileCard title="Годовой бонус" className="pd-overview-card">
  <strong className="pd-metric-value">{euro(annual.amount)}</strong>
  {dates.length===2&&Number.isFinite(duration)&&duration>0&&<div className="pd-overview-progress"><span>Расчётный год · {dates.join(' – ')}</span><ProgressMeter label="Расчётный год" max={duration} value={used}/></div>}
  <p>Дата выплаты · {displayDay(annual.unlock)}</p>
  <p>Бонус накапливается до закрытия расчётного года.</p>
  {!!top.length&&<><h3>Вклад лично приглашённых</h3><Facts rows={top.map(person=>[person.name,formatMoney(person.annual)])}/></>}
 </ProfileCard>;
}

export function OverviewTeam({Shared,db,invitees,button,navigate,firstInvite,frozen,attention=false,successorPending=false}){
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const priorities=sortInvitations(invitees.filter(person=>person.attention?.length));
 const groups=[
  ['Приглашены',person=>person.state==='invited'],['Срок ссылки истёк',person=>person.state==='expired'],
  ['Ждут оплаты',person=>person.state==='registered'],['Клиенты',person=>person.state==='client'],
  ['Партнёры без статуса',person=>person.state==='partner'&&!person.pack],['Партнёры со статусом',person=>person.state==='partner'&&!!person.pack],
  ['Льготное окно',person=>person.state==='grace'],['Заморожены',person=>person.state==='frozen'],
  ['Деактивированы',person=>person.state==='deactivated'],['Оформляется наследство',person=>person.state==='inheritance'],
 ];
 if(gumloop)return <ProfileCard title="Команда" description={invitees.length>0&&<>Приглашены лично: {invitees.length} · за последние 7 дней: {invitees.filter(isRecentlyRegistered).length}</>} onTitleClick={()=>navigate('invitations')} className="pd-overview-card pd-overview-team">
  {!!invitees.length&&<div className="pd-team-attention">
   <div className="pd-team-priority-heading"><strong>Требуют внимания · {priorities.length}</strong>
    {priorities.length>2&&<button type="button" className="pd-text-link" aria-label="Все участники, требующие внимания" onClick={()=>navigate('invitations','attention')}>Показать всех</button>}
   </div>
   {priorities.length?<ul className="pd-overview-list">{priorities.slice(0,2).map(person=><li key={person.id}><button type="button" className="ds-hover-row" onClick={()=>navigate('invitations',person.id)}><span aria-hidden="true"><MemberAvatar cell={person} photo={person.personal?person.photo:null} Shared={Shared}/></span><InvitationAttention cell={person} Shared={Shared} withName/><Chevron orientation="right" size={20}/></button></li>)}</ul>:<p>Сейчас нет участников, которым требуется внимание.</p>}
  </div>}
  {!invitees.length&&<EmptyState titleAs="p" title="Вы пока никого не пригласили" illustration="participants" className="pd-overview-empty">
   {!frozen&&firstInvite}
  </EmptyState>}
  {successorPending&&<p><span className="overview-chip">Оформляется наследство</span></p>}
  {!!invitees.length&&<Disclosure variant="card" summary="Участники по состоянию"><Facts rows={[...groups,['Заполняют данные',p=>p.state==='filling'],['Заблокированы',p=>p.state==='blocked'],['Неактивны',p=>p.state==='inactive']].map(([label,filter])=>[label,invitees.filter(filter).length]).filter(([,count])=>count>0)}/></Disclosure>}
 </ProfileCard>;
 return <ProfileCard title="Команда" className="pd-overview-card">
  <p><strong>{invitees.length}</strong> лично приглашённых · новых за 7 дн. <strong>{invitees.filter(isRecentlyRegistered).length}</strong></p>
  {!invitees.length&&!frozen&&firstInvite}
  <Facts rows={groups.map(([label,filter])=>[label,invitees.filter(filter).length])}/>
  {successorPending&&<p><span className="overview-chip">Оформляется наследство</span></p>}
  <div className="pd-overview-actions"><CardListButton {...{Shared,db}} label="Вся команда" onClick={()=>navigate('invitations')}/>{attention&&button('Требуют внимания',()=>navigate('invitations','attention'),'Ghost')}</div>
 </ProfileCard>;
}

export function EmptyEvents({title}){
 return <EmptyState titleAs="p" title={title} illustration="calendar" className="pd-events-empty"/>;
}

export function UpcomingEvents({Shared,db,navigate,insetHighlight=false}){
 const now=new Date();
 const upcoming=events.filter(event=>!event.cancelled&&!eventIsPast(event,now)).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)).slice(0,3);
 return <>
  {upcoming.length?<ul className="pd-overview-list">{upcoming.map(event=><li key={event.id}><button type="button" className={insetHighlight?'ds-hover-row':undefined} onClick={()=>navigate('calendar','event:'+event.id)}><strong>{event.title}</strong><small>{overviewTime(event.start)}</small></button></li>)}</ul>:<EmptyEvents title="Ближайших событий пока нет."/>}
  {!insetHighlight&&<CardListButton {...{Shared,db}} label="Открыть календарь" onClick={()=>navigate('calendar')}/>}
 </>;
}

export function OverviewSidebar({Shared,db,sponsor,button,navigate}){
 return <aside className="pd-overview-sidebar" aria-label="Спонсор, события и действия">
  {sponsor}
  <ProfileCard title="Ближайшие события" className="pd-overview-card">
   <UpcomingEvents {...{Shared,db,navigate}}/>
  </ProfileCard>
  <ProfileCard title="Быстрые действия" className="pd-overview-card"><div className="pd-overview-actions">
   {button('Заказ',()=>navigate('orders'))}{button('Каталог',()=>navigate('shop'))}{button('Поддержка',()=>navigate('support'))}
  </div></ProfileCard>
 </aside>;
}
