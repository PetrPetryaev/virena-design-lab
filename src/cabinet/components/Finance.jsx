import DisclosureChevron from '../../ds/DisclosureChevron.jsx';
import {formatPrice} from '../../numberFormat.js';
import {ownerActivity} from './ownerActivity.js';
import {octoberClose,pointBatches,pointsFor,remainingLegPoints,financeSnapshotDay} from './financeData.js';
import FilterChoiceGroup from '../../ds/FilterChoiceGroup.jsx';
import IdentityVerification, {identityStates, identityCopy, IdentityStatusIcon} from './IdentityVerification.jsx';
import FinanceInfo from './FinanceInfo.jsx';
import FinanceSubscriptions from './FinanceSubscriptions.jsx';
import FinanceDashboard from './FinanceDashboard.jsx';
import {currentPackage} from './memberStates.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import CatalogToolbar from '../../CatalogToolbar.jsx';
import ToolbarFilters from '../../ToolbarFilters.jsx';
import DataTable from '../../ds/DataTable.jsx';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import {useProfileSession} from './profileSession.js';
import {ProfileCard as Card} from '../../ds/ProfileCard.jsx';
import {DialogContents,ProfileField as Field,ProfileSelect as Select} from './Profile.jsx';
import {BannerCard} from '../../ds/Cards.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import {invitationFixtures} from './invitationsData.js';
import {financeSnapshot,sources,operationTypes,accountTypes,euro,bv,displayDate,ledgerFor,periodBounds,incomeFor,validateAmount,parseAmount,filterOperations,csvFor} from './financeData.js';
import {walletSummary} from './walletData.js';
import {profileAccountBalances} from './profileAccountBalances.js';
import {withdrawalAvailability} from './overviewData.js';
import './finance.css';
import './finance-dashboard.css';

const periods=[{value:'week',label:'Неделя'},{value:'month',label:'Месяц'},{value:'year',label:'Год'},{value:'all',label:'Всё время'}];
const tabs=[{value:'operations',label:'Операции'},{value:'points',label:'Баллы'},{value:'requests',label:'Заявки на вывод'}];
const stateTone=s=>({'Начислено':'Info','Зачислено':'Success','Доступно к выводу':'Success','Выведено':'Neutral','Сторно':'Danger','Принята':'Info','В обработке':'Info','Выплачена':'Success','Отклонена':'Danger','Отозвана':'Neutral'})[s]||'Neutral';
const reminderKey='virena:finance:activity-reminder-until';
function readReminderUntil(){
 try{return Number(localStorage.getItem(reminderKey))||0;}catch{return 0;}
}
const emptyFilter=()=>({query:'',types:[],state:'',period:null,source:'',account:'',cap:false});
function OperationCalculation({row}){
 const facts=[
  ['Покупка',formatPrice(row.purchaseAmount)],
  [`Засчитано · ${row.purchaseStatus}`,formatPrice(row.creditedPurchase)],
  ['Ставка ВЗР',`${bv(row.rate*100)} %`],
  ['Начислено',euro(row.amount)],
  ['Недополучено',euro(row.lost)],
 ];
 return <dl id={`calculation-${row.id}`} className="finance-operation-calculation" aria-label="Расчёт ВЗР">
  {facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
 </dl>;
}
export default function Finance({Shared,db,placementSide,onPlacementChange,scenario='ready',activeCell,recentOrders=[],overviewScenario,profileScenario='ready',member='partner',session,setSession,navigate,icon,intent='',view='overview',onViewChange,onHistoryCountChange}){
 const profile=useProfileSession();
 const [holdExample]=useState(()=>Date.now()+86400000);
 const financialHoldUntil=profile.financialHoldUntil||(profileScenario==='financial-hold'?holdExample:0);
 const deletionPending=profile.deletionPending??(profileScenario==='deletion-pending');
 const held=financialHoldUntil>Date.now();
 const page=view,setPage=onViewChange;
 const [funding,setFunding]=useState(()=>intent==='top-up'?'':null),[transfer,setTransfer]=useState(null),[unlink,setUnlink]=useState(false);
 const fundingCents=parseAmount(funding??'');
 const card=scenario==='account-history'&&!session.cardUnlinked?'•••• 1234':'';
 const [kind,setKind]=useState('month'),[offset,setOffset]=useState(scenario===octoberClose?-1:0),[tab,setTab]=useState(()=>{const value=new URLSearchParams(location.search).get('financeTab');return tabs.some(tab=>tab.value===value)?value:'operations';});
 const [filters,setFilters]=useState(emptyFilter),[limit,setLimit]=useState(20),[pointFilter,setPointFilter]=useState({leg:'Все',soon:false,sort:'date',direction:'desc'});
 const [modal,setModal]=useState(null),[amount,setAmount]=useState(''),[error,setError]=useState(''),[toast,setToast]=useState('');
 const [expanded,setExpanded]=useState('');
 const [recovered,setRecovered]=useState(false),[balanceVisible,setBalanceVisible]=useState(true),[reminderUntil,setReminderUntil]=useState(readReminderUntil);
 useEffect(()=>setRecovered(false),[scenario]);
 const balanceRef=useRef(null),requestRef=useRef(null),historyRef=useRef(null),timer=useRef(null),requestLock=useRef(false);
 const notify=text=>{setToast(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),4000);};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{if(!intent.startsWith('invitee:'))return;const id=intent.slice(8),person=invitationFixtures.find(c=>c.id===id);setFilters({...emptyFilter(),query:person?.login||id});setPage('history');setTab('operations');requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start'}));},[intent]);
 useEffect(()=>{setLimit(20);setExpanded('');},[tab,filters,pointFilter,scenario]);

 const blocked=['newcomer','client'].includes(member),inactive=member==='deactivated',noPackage=member==='partner-no-package',frozen=member==='frozen';
 const isEmpty=scenario==='empty'||noPackage||blocked||inactive;
 const ledger=useMemo(()=>[...(session.transfers||[]),...ledgerFor(scenario,member)],[scenario,member,session.transfers]);
 const period=periodBounds(kind,offset),income=incomeFor(ledger,period),total=income.reduce((s,r)=>s+r.amount,0),previous=incomeFor(ledger,periodBounds(kind,offset-1)).reduce((s,r)=>s+r.amount,0);
 const comparison=kind==='all'?null:previous===0?null:Math.round((total-previous)/Math.abs(previous)*100);
 const wallet=walletSummary({ledger,requests:session.requests,reserved:session.reserved+(session.transfers||[]).reduce((sum,row)=>sum-row.amount,0),scenario,isEmpty});
 const {available,next}=wallet;
 const pending=wallet.pending.filter(row=>!row.accruing);
 const pendingTotal=pending.reduce((sum,row)=>sum+row.amount,0);
 const activeRequest=session.requests.find(r=>['Принята','В обработке'].includes(r.status));
 const requests=isEmpty?[]:session.requests;
 const paidRequests=requests.filter(row=>row.status==='Выплачена');
 const paid=paidRequests.reduce((sum,row)=>sum+row.amount,0);
 const lastPaid=paidRequests.map(row=>row.paid).sort().at(-1);
 const remaining=withdrawalAvailability(requests);
 const operations=filterOperations(ledger,filters).filter(r=>(!filters.source||r.source===filters.source)&&(!filters.account||(r.account||accountTypes[0])===filters.account));
 const hasFilters=!!(filters.query||filters.types.length||filters.state||filters.period||filters.cap||filters.source||filters.account);
 const snapshotDay=financeSnapshotDay(scenario);
 const expiryWindowEnd=new Date(Date.parse(snapshotDay)+30*86400000).toISOString().slice(0,10);
 const points=isEmpty?[]:pointsFor(scenario);
 const shownPoints=points.filter(r=>(!filters.query||[r.login,r.order,r.id].some(v=>v?.toLowerCase().includes(filters.query.toLowerCase())))&&(pointFilter.leg==='Все'||r.leg===pointFilter.leg||r.leg==='Обе')&&(!pointFilter.soon||(r.expires>snapshotDay&&r.expires<=expiryWindowEnd&&r.remainder>0))).sort((a,b)=>(String(a[pointFilter.sort]||'9999').localeCompare(String(b[pointFilter.sort]||'9999')))*(pointFilter.direction==='desc'?-1:1));
 const legs=['Левая','Правая'].map((leg,i)=>({leg,value:frozen?0:scenario==='binary-negative'&&i===1?-pointBatches.find(row=>row.burned).credited:remainingLegPoints(points)[i]}));
 const loading=scenario==='loading'&&!recovered;
 const historyError=scenario==='error'&&!recovered;
 const identityState=session.identityState || identityStates[scenario];
 const identityRequired=Boolean(identityState && identityState!=='verified');
 const openIdentity=(preview={})=>setModal({kind:'identity',...preview});
 const passwordLocked=scenario==='password-locked';
 const hasDebt=scenario==='debt';
 const allowRequest=!hasDebt&&!passwordLocked&&!deletionPending&&remaining>0&&!held&&!loading&&!blocked&&!inactive&&!frozen&&!noPackage&&!identityRequired&&scenario!=='window'&&!activeRequest&&available>=5000;
 // Show the mobile action after its primary copy scrolls out of view.
 useEffect(()=>{
  const target=requestRef.current;
  if(!target||page!=='overview'||!allowRequest){setBalanceVisible(true);return;}
  const observer=new IntersectionObserver(([entry])=>{
   setBalanceVisible(entry.isIntersecting||entry.boundingClientRect.top>=(entry.rootBounds?.top??0));
  },{root:target.closest('.cab-main')});
  observer.observe(target);
  return()=>observer.disconnect();
 },[page,allowRequest]);
 const allowTransfer=!hasDebt&&!held&&!passwordLocked&&!deletionPending&&!loading&&!blocked&&!inactive&&!frozen&&!noPackage&&!identityRequired&&available>=5000;
 const historyHasFilters=tab==='points'?!!(pointFilter.soon||pointFilter.leg!=='Все'||filters.query):tab==='requests'?!!filters.query:hasFilters;
 const resetFilters=()=>{setFilters(emptyFilter());if(tab==='points')setPointFilter({leg:'Все',soon:false,sort:'date',direction:'desc'});};
 const goHistory=(next={})=>{setPage('history');setTab('operations');setFilters({...emptyFilter(),...next});requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));};
 const goPoints=()=>{setFilters(emptyFilter());setPage('history');setTab('points');setPointFilter({leg:'Все',soon:true,sort:'expires',direction:'asc'});requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start'}));};
 useEffect(()=>{if(intent==='expiring-points')goPoints();else if(intent==='status-purchases')goHistory({cap:true});},[intent]);
 const showRequests=()=>{setFilters(emptyFilter());setPage('history');setTab('requests');requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start'}));};
 const openRequest=()=>{if(identityRequired&&!blocked&&!inactive&&!frozen&&!noPackage){openIdentity();return;}if(!allowRequest)return;setAmount((available/100).toFixed(2));setError('');requestLock.current=false;setModal({kind:'withdraw'});};
 useEffect(()=>{
  if(intent==='withdraw')openRequest();
  else if(intent==='identity'&&identityState&&!blocked&&!inactive){
   const params=new URLSearchParams(location.search);
   const step=params.get('identityStep');
   const previewStep=scenario==='verification'?(step==='documents'?1:step==='selfie'?2:0):0;
   openIdentity({previewStep,previewFilled:previewStep>0&&params.get('identityFiles')==='filled',previewDocument:params.get('identityDocument'),previewRetry:scenario==='verification-rejected'&&step==='retry'});
  }
 },[intent]);
 const testRequest=['review-withdraw','action-error','verification-approved'].includes(scenario);
 const submit=()=>{if(!testRequest||requestLock.current||!allowRequest)return;const invalid=validateAmount(amount,available);if(invalid){setError(invalid);setModal({kind:'withdraw'});return;}if(scenario==='action-error'){setError('Не удалось отправить заявку. Сумма не списана. Попробуйте ещё раз.');return;}requestLock.current=true;const cents=parseAmount(amount),id=String(Math.max(1042,...session.requests.map(r=>Number(r.id)))+1);setSession(s=>({...s,reserved:s.reserved+cents,requests:[{id,date:snapshotDay,amount:cents,requisite:'Банковский счёт ••4821',status:'Принята',paid:''},...s.requests]}));setModal({kind:'success',id,amount:cents});};
 const cancelRequest=r=>{setSession(s=>s.requests.some(row=>row.id===r.id&&row.status==='Принята')?{...s,reserved:Math.max(0,s.reserved-r.amount),requests:s.requests.map(x=>x.id===r.id?{...x,status:'Отозвана'}:x)}:s);setModal(null);notify('Заявка отозвана, сумма снова доступна');};
 const download=()=>{try{const blob=new Blob([csvFor(operations)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`virena-operations-${snapshotDay}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('CSV подготовлен с текущими фильтрами');}catch{notify('Не удалось подготовить CSV. Повторите попытку.');}};
 const pack=currentPackage(member,scenario);
 const hideReminder=()=>{
  const until=Date.now()+7*86400000;
  try{localStorage.setItem(reminderKey,String(until));}catch{}
  setReminderUntil(until);
  notify('Напоминание скрыто');
 };
 const activityNotice=frozen||member==='grace'?ownerActivity[member]:null;
 const banner=activityNotice?{
  ...activityNotice,title:frozen?activityNotice.title:'Льготное окно',
  description:frozen
   ?'Аккаунт заморожен с 04.11. Начисления не поступают, вывод заблокирован. Вернитесь до 04.02 за 240 €, иначе ячейка станет неактивной, а невыведенные 1 284,60 € перейдут компании.'
   :'Оплаченный год закончился. Продлите до 03.11 за 240 €, иначе сгорят 1 405 баллов в ногах и накопленный годовой бонус 412 €.',
  label:'Продлить за 240 €',action:()=>navigate(activityNotice.page,activityNotice.intent),
 }:identityRequired?{
  ...identityCopy[identityState],
  ...(identityState==='ready-to-start'&&{description:'Начисления сохраняются. Вывод станет доступен после проверки.'}),
  action:()=>openIdentity(),statusIcon:<IdentityStatusIcon state={identityState}/>,
 }:hasDebt?{
  title:'Минус на счёте',description:`Задолженность ${euro(financeSnapshot.debt)} погашается из будущих начислений.`,
  label:'Подробнее',action:()=>goHistory({types:['Сторно']}),icon:'wallet',
 }:scenario==='expiring'&&reminderUntil<=Date.now()?{
  title:'Активность до 14.11',description:'Продлите заранее за 120 €, чтобы не потерять баллы.',
  label:'Продлить',action:()=>navigate('shop','activity'),icon:'calendar',dismiss:true,
 }:noPackage?{
  title:'У вас пока нет статуса',description:'Начисления начнутся, когда вы получите первый статус за покупку от 369 €.',
  label:'Выбрать статус',action:()=>navigate('shop','packages'),icon:'box',
 }:null;
 const status=s=><Shared.Status tone={stateTone(s)} label={s}/>;
 const rowAction=(r,label)=><span>{label}</span>;
 const infoColumn={key:'info',label:'',width:'48px',render:r=>tab==='operations'&&r.capped?<button type="button" className="finance-row-trigger finance-expand-trigger" aria-controls={expanded===r.id?`calculation-${r.id}`:undefined} aria-expanded={expanded===r.id} aria-label={`Расчёт ВЗР: ${r.id}`} onClick={()=>setExpanded(current=>current===r.id?'':r.id)}><DisclosureChevron/></button>:<FinanceInfo Shared={Shared} db={db} label={`Подробности: ${r.id}`} text={tab==='operations'?r.detail:tab==='points'?r.note:r.reason||`Статус: ${r.status}. ${r.status==='Выплачена'?'Выплата '+displayDate(r.paid):'Сумма: '+euro(r.amount)}`}/>};
 const actionColumn={key:'action',label:'',width:'minmax(120px,.8fr)',render:r=>tab==='requests'&&r.status==='Принята'?<Button Shared={Shared} db={db} label="Отозвать" size="40" tone="DangerSoft" onClick={()=>setModal({kind:'cancel',request:r})}/>:null};

 const operationColumns=[
 {key:'date',label:'Дата',width:'108px',render:r=><div className="ds-table-stack">{rowAction(r,displayDate(r.date))}<small>{r.time}</small></div>},
 {key:'kind',label:'Операция',width:'minmax(145px,1fr)',render:r=><div className="ds-table-stack">{r.kind}{r.capped&&<small className="finance-cap-caption">Срезано потолком засчёта</small>}</div>},
 {key:'basis',label:'Основание',width:'minmax(170px,1.8fr)',render:r=><div className="ds-table-stack"><span className="ds-table-line" title={r.basis}>{r.basis}</span>{r.original&&<button type="button" className="finance-row-trigger" onClick={()=>setFilters({...emptyFilter(),query:r.original})}>Исходная операция</button>}</div>},
 {key:'account',label:'Счёт',width:'133px',render:r=>r.account||accountTypes[0]},
 {key:'amount',label:'Сумма',width:'116px',render:r=><strong className={r.amount<0?'finance-negative':''}>{r.amount>0?'+':''}{euro(r.amount)}</strong>},
 {key:'state',label:'Состояние',width:'132px',render:r=>status(r.state)},
 ];
 const pointColumns=[{key:'date',label:'Дата',sort:'date',render:r=>rowAction(r,displayDate(r.date))},{key:'basis',label:'От кого',width:'minmax(140px,1.4fr)',render:r=><div className="ds-table-stack"><span className="ds-table-line">{r.login}</span><small>{r.order?'№'+r.order:r.cycle}</small></div>},{key:'leg',label:'Нога',render:r=>r.leg},{key:'purchase',label:'Баллов в покупке',render:r=>bv(r.purchase)},{key:'credited',label:'Засчитано',render:r=><span title={r.note}>{bv(r.credited)}</span>},{key:'remainder',label:'Остаток',render:r=>bv(frozen?0:r.remainder)},{key:'expires',label:'Сгорает',sort:'expires',render:r=>r.burned?<div className="ds-table-stack">{status('Сгорело')}<small>{displayDate(r.expires)}</small></div>:displayDate(r.expires)}];
 const requestColumns=[{key:'id',label:'№',width:'minmax(70px,.6fr)',render:r=>rowAction(r,'№'+r.id)},{key:'date',label:'Дата подачи',render:r=>displayDate(r.date)},{key:'amount',label:'Сумма',render:r=><strong>{euro(r.amount)}</strong>},{key:'basis',label:'Реквизиты',width:'minmax(160px,1.5fr)',render:r=>r.requisite},{key:'state',label:'Статус',render:r=>status(r.status)},{key:'paid',label:'Дата выплаты',render:r=>displayDate(r.paid)}];
 const historyRows=tab==='operations'?operations:tab==='points'?shownPoints:requests.filter(r=>!filters.query||[r.id,r.status].some(v=>String(v).toLowerCase().includes(filters.query.toLowerCase())));
 useEffect(()=>{onHistoryCountChange?.(loading||historyError?null:historyRows.length);},[historyRows.length,loading,historyError,onHistoryCountChange]);
 const skeleton=label=><div className="finance-skeleton" role="status" aria-label={`Загрузка: ${label}`}><span/><span/><span/></div>;
 const legLabels={'Все':'Все ноги','Левая':'Левая нога','Правая':'Правая нога'};
 const chips=[];
 if(tab==='operations'){
  for(const label of filters.types)chips.push({label,clear:()=>setFilters(f=>({...f,types:f.types.filter(t=>t!==label)}))});
  for(const [key,label] of [['state',filters.state],['source',filters.source],['account',filters.account],['period',filters.period?.label],['cap',filters.cap&&'Срезано потолком']]){
   if(label)chips.push({key,label,clear:()=>setFilters(f=>({...f,[key]:emptyFilter()[key]}))});
  }
 }else if(tab==='points'){
  if(pointFilter.soon)chips.push({label:'Сгорает за 30 дней',clear:()=>setPointFilter(f=>({...f,soon:false}))});
  if(pointFilter.leg!=='Все')chips.push({label:legLabels[pointFilter.leg],clear:()=>setPointFilter(f=>({...f,leg:'Все'}))});
 }
 const controls=(draft,setDraft)=><div className="finance-filter-fields">
  {tab==='operations'?<><FilterChoiceGroup {...{Shared,db}} label="Тип операции" options={operationTypes} standalone
    selected={draft.types} onChange={types=>setDraft(f=>({...f,types}))}/><label className="finance-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={draft.cap} ariaLabel="Срезано потолком" onChange={()=>setDraft(f=>({...f,cap:!f.cap}))}/><span>Срезано потолком</span></label><Select Shared={Shared} db={db} label="Счёт" value={draft.account||'Все счета'} items={['Все счета',...accountTypes]} onChange={v=>setDraft(f=>({...f,account:v==='Все счета'?'':v}))}/><Select Shared={Shared} db={db} label="Состояние денег" value={draft.state||'Все состояния'} items={['Все состояния','Начислено','Доступно к выводу','Выведено','Сторно','Проведено','Зачислено','Списано']} onChange={v=>setDraft(f=>({...f,state:v==='Все состояния'?'':v}))}/><Select Shared={Shared} db={db} label="Период истории" value={!draft.period?'Всё время':draft.period.label} items={['Всё время',periodBounds('month').label,periodBounds('month',-1).label,periodBounds('year').label]} onChange={v=>setDraft(f=>({...f,period:v==='Всё время'?null:[periodBounds('month'),periodBounds('month',-1),periodBounds('year')].find(p=>p.label===v)}))}/></>:<><Select Shared={Shared} db={db} label="Нога" value={legLabels[draft.leg]} items={Object.values(legLabels)} onChange={label=>setDraft(f=>({...f,leg:Object.keys(legLabels).find(key=>legLabels[key]===label)}))}/><label className="finance-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={draft.soon} ariaLabel="Сгорает за 30 дней" onChange={()=>setDraft(f=>({...f,soon:!f.soon}))}/><span>Сгорает за 30 дней</span></label><Select Shared={Shared} db={db} label="Сортировка баллов" value={draft.sort==='date'?'Дата покупки':'Дата сгорания'} items={['Дата покупки','Дата сгорания']} onChange={v=>setDraft(f=>({...f,sort:v==='Дата покупки'?'date':'expires',direction:v==='Дата покупки'?'desc':'asc'}))}/></>}
 </div>;
 const requestControl=deletionPending?<p>Заявка на удаление аккаунта в работе</p>:passwordLocked?<p>5 неверных вводов финансового пароля — подождите 30 минут</p>:allowRequest?<Button Shared={Shared} db={db} label="Заявка на вывод" tone="Primary" onClick={openRequest}/>:held?<p>Пароль восстановлен. Вывод недоступен до {new Date(financialHoldUntil).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})} GMT+3</p>:activeRequest?<Button Shared={Shared} db={db} label={`Заявка №${activeRequest.id}: ${activeRequest.status.toLowerCase()}`} onClick={showRequests}/>:frozen?<p>Вывод заблокирован до продления активности</p>:hasDebt?<p>Вывод недоступен, пока на счёте минус</p>:identityRequired?<Button Shared={Shared} db={db} label={identityCopy[identityState].label} onClick={()=>openIdentity()}/>:(scenario==='window'||!remaining)?<p>Лимит заявок на этот период исчерпан</p>:inactive?<p>Вывод недоступен для неактивной ячейки</p>:<p>Минимальная сумма вывода – 50 €</p>;
 const requestNotice=requestControl.type==='p'?requestControl.props.children:undefined;
 const pendingDates=[...new Set(pending.map(r=>r.date))].sort().map(date=>({id:date,date,items:pending.filter(r=>r.date===date),amount:pending.filter(r=>r.date===date).reduce((sum,r)=>sum+r.amount,0)}));
 const accounts=<div className="finance-account-list">
  <div><span>Балансовый счёт</span><strong>{euro(profileAccountBalances.balance)}</strong>
   {!blocked&&!inactive&&<Button Shared={Shared} db={db} size="40" label="Пополнить" ariaLabel="Пополнить. Балансовый счёт" onClick={()=>setFunding('')}/>}
  </div>
  {!blocked&&!inactive&&card&&<div><span>Карта для автосписаний</span><strong>{card}</strong><Button Shared={Shared} db={db} size="40" label="Отвязать" onClick={()=>setUnlink(true)}/></div>}
 </div>;
 const openTransfer=()=>setTransfer({login:'',amount:'',error:''});
 const changeTransfer=(key,value)=>setTransfer(draft=>({...draft,[key]:value,error:''}));
 const validateTransfer=()=>{
  const cents=parseAmount(transfer.amount);
  const recipient=invitationFixtures.find(person=>person.login===transfer.login.trim().toLowerCase()&&!person.own);
  return {cents,recipient,error:!recipient?'Проверьте логин получателя':!cents||cents<5000?'Минимальная сумма перевода — 50 €':cents>available?'Сумма превышает доступный остаток':''};
 };
 const reviewTransfer=()=>{
  const {error}=validateTransfer();
  setTransfer(draft=>({...draft,error,confirm:!error}));
 };
 const sendTransfer=()=>{
  if(scenario!=='review-transfer'||!allowTransfer)return;
  const {cents,recipient,error}=validateTransfer();
  if(error){setTransfer(draft=>({...draft,error,confirm:false}));return;}
  const row={id:crypto.randomUUID(),date:snapshotDay,time:'09:40 GMT+3',account:accountTypes[0],amount:-cents,source:'Перевод',kind:'Перевод',basis:recipient.login,detail:`Перевод участнику ${recipient.name}`,state:'Доступно к выводу'};
  setSession(s=>({...s,transfers:[row,...(s.transfers||[])]}));
  setTransfer(null);goHistory({types:['Перевод']});
 };
 return <section className="profile genealogy finances" data-account-state={member} aria-label="Финансы">
 {blocked||inactive?<Card title="Счета" className="fd-card">{accounts}</Card>:<>
 {banner&&<div className="overview overview-comparison inv-shared-banner" data-layout="literal"><BannerCard member={member} title={banner.title} description={banner.description} surface="white" attention icon={banner.statusIcon??(inactive?<Shared.Icon name={ownerActivity.deactivated.icon}/>:icon(banner.icon||'wallet'))} action={<div className="finance-actions">{banner.label&&<Button Shared={Shared} db={db} label={banner.label} tone="White" onClick={banner.action}/>} {banner.dismiss&&<Button Shared={Shared} db={db} label="Скрыть напоминание на 7 дней" icon="Cross" tone="Ghost" size="40" onClick={hideReminder}/>}</div>}/></div>}

 <div id="finance-page-content">
 <div className="finance-page-panel" data-finance-type="unified" hidden={page!=='overview'}>
 <FinanceDashboard placementSide={placementSide} onPlacementChange={onPlacementChange} {...{Shared,db,loading,skeleton,balanceRef,available,paid,scenario,noPackage,frozen,inactive,isEmpty,pack,pendingDates,pendingTotal,ledger,legs,navigate,goPoints,accounts,remaining,lastPaid}} requestControl={requestNotice?undefined:requestControl} requestNotice={requestNotice} debtBalance={!blocked&&!inactive&&hasDebt?-financeSnapshot.debt:null} requestRef={allowRequest?requestRef:undefined} onTransfer={allowTransfer?openTransfer:undefined} nextPayment={next} reserved={session.reserved} goHistory={next=>goHistory(next.cap?next:{period:periodBounds('month'),...next})} incomeProps={{income,total,comparison,kind,period,offset,periods,loading,active:page==='overview',onKind:v=>{setKind(v);setOffset(0);},onOffset:setOffset,onSource:source=>goHistory({source,period})}}/>

 {!loading&&<FinanceSubscriptions {...{Shared,db,navigate,activeCell,recentOrders,scenario}} inheritance={overviewScenario==='inheritance'} blocked={frozen||deletionPending}
  passwordLocked={passwordLocked||held}/>}
 </div>
 <div className="finance-page-panel" hidden={page!=='history'}>
 <section ref={historyRef} className="finance-history finance-history-current" aria-label="История операций">
 <CatalogToolbar chips={chips} Shared={Shared} db={db} items={tabs} value={tab} onChange={setTab} label="История финансов" idPrefix="finance-history-" panelId="finance-history-results" expandSearch query={filters.query} onQueryChange={query=>setFilters(f=>({...f,query}))} searchLabel={tab==='requests'?'Номер или статус заявки':'Логин или номер заказа'} resetActive={historyHasFilters} onReset={resetFilters} actions={<div className="participants-filter-actions">{tab!=='requests'&&<ToolbarFilters Shared={Shared} db={db} label="Фильтры финансов" value={tab==='operations'?filters:pointFilter} onApply={tab==='operations'?setFilters:setPointFilter} count={chips.length}>{controls}</ToolbarFilters>}</div>} trailing={tab==='operations'&&<Button Shared={Shared} db={db} label="Скачать CSV" size="48" leadingIconContent={<Shared.Icon name="download-minimalistic-linear"/>} disabled={loading||historyError||!operations.length} onClick={download}/>}/>
 <div id="finance-history-results" role="tabpanel" aria-labelledby={'finance-history-'+tab} className="finance-history-panel" data-finance-tab={tab}>{historyError?<CabinetErrorState Shared={Shared} db={db} illustration="finances" title="История временно недоступна" description="Попробуйте загрузить историю ещё раз." label="Повторить загрузку" onRetry={()=>{setRecovered(true);notify('История загружена');}}/>:!loading&&!historyRows.length?<EmptyState className="finance-empty" illustration={historyHasFilters?'search':'finances'} title={historyHasFilters?(tab==='points'?'Баллов по этим условиям нет':tab==='requests'?'Заявок по этим условиям нет':'Операций по этим условиям нет'):tab==='requests'?'Заявок пока нет':tab==='points'?'Баллы пока не начислены':'Операций пока нет'} titleAs="h3">{historyHasFilters&&<Button Shared={Shared} db={db} label="Сбросить фильтры" onClick={resetFilters}/>}</EmptyState>:<><DataTable Shared={Shared} layout="records" label={tabs.find(t=>t.value===tab).label} columns={[...(tab==='operations'?operationColumns:tab==='points'?pointColumns:requestColumns),...(tab==='requests'?[actionColumn]:[]),infoColumn]} rows={historyRows.slice(0,limit)} loading={loading} renderExpansion={row=>tab==='operations'&&expanded===row.id?<OperationCalculation row={row}/>:null} sortKey={tab==='points'?pointFilter.sort:undefined} direction={pointFilter.direction} onSort={sort=>setPointFilter(f=>({...f,sort,direction:f.sort===sort&&f.direction==='desc'?'asc':'desc'}))}/>{!loading&&<div className="finance-history-footer"><span>Показано {Math.min(limit,historyRows.length)} из {historyRows.length}</span>{historyRows.length>limit&&<Button Shared={Shared} db={db} label="Показать ещё 20" size="40" onClick={()=>setLimit(n=>n+20)}/>}</div>}</>}</div>
 </section>
 </div></div>
 {page==='overview'&&!balanceVisible&&allowRequest&&!modal&&funding===null&&!transfer&&!unlink&&<div className="finance-sticky"><span>{euro(available)}</span><Button Shared={Shared} db={db} label="Заявка на вывод" tone="Primary" onClick={openRequest}/></div>}
 </>}
 {modal?.kind==='identity'&&<IdentityVerification {...{Shared,db}} state={identityState} previewStep={modal.previewStep} previewDocument={modal.previewDocument} previewFilled={modal.previewFilled} previewRetry={modal.previewRetry} onClose={()=>setModal(null)} onWithdraw={allowRequest?openRequest:null} onPending={()=>setSession(s=>({...s,identityState:'pending'}))}/>}
 {modal&&modal.kind!=='identity'&&<Dialog className="finance-withdraw-dialog" title={{withdraw:'Заявка на вывод',confirm:'Подтвердите заявку',success:'Просмотр заявки',cancel:'Отозвать заявку?'}[modal.kind]} Shared={Shared} db={db} onClose={()=>{setModal(null);setError('');}} notification={toast} footer={dismiss=><>{modal.kind==='withdraw'?<><Button Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><Button Shared={Shared} db={db} label="Продолжить" tone="Primary" onClick={()=>{const e=validateAmount(amount,available);setError(e);if(!e&&scenario!=='no-requisites')setModal({kind:'confirm'});else if(!e)setError('Добавьте реквизиты в профиле');}}/></>:modal.kind==='success'?<Button Shared={Shared} db={db} label="К заявкам" tone="Primary" onClick={()=>{setModal(null);showRequests();}}/>:modal.kind==='cancel'?<><Button Shared={Shared} db={db} label="Оставить заявку" onClick={dismiss}/><Button Shared={Shared} db={db} label="Отозвать заявку" tone="DangerSoft" onClick={()=>cancelRequest(modal.request)}/></>:null}</>}>
 <div className="finance-dialog-content">
 {modal.kind==='withdraw'&&<><p>Доступно: <strong>{euro(available)}</strong></p><Field Shared={Shared} db={db} label="Сумма, €" value={amount} onChange={v=>{setAmount(v);setError('');}} error={error} placeholder="От 50 €"/>{scenario==='no-requisites'?<div><p>Сохранённых реквизитов пока нет.</p><Button Shared={Shared} db={db} label="Добавить реквизиты" onClick={()=>navigate('details')}/></div>:<Select Shared={Shared} db={db} label="Реквизиты" value="Банковский счёт ••4821" items={['Банковский счёт ••4821']} onChange={()=>{}}/>}<dl className="finance-withdraw-quote"><div><dt>Комиссия</dt><dd>Пока не рассчитана</dd></div><div><dt>Сумма к получению</dt><dd>После расчёта комиссии</dd></div><div><dt>Срок</dt><dd>До 5 рабочих дней</dd></div><div><dt>Заявок в этом месяце после подачи</dt><dd>{Math.max(0,remaining-1)}</dd></div></dl></>}
 {modal.kind==='confirm'&&<><div className="finance-confirm-amount">{euro(parseAmount(amount)||0)}</div><p>Банковский счёт ••4821</p><p>После создания заявки эта сумма будет зарезервирована.</p><DialogContents {...{Shared,db}} dialog={{kind:'financial-confirm',externalTitle:true}} setDialog={next=>{if(next?.kind==='restore-financial')navigate('security','restore-financial');else{setError('');setModal({kind:'withdraw'});}}} financialAction={submit} financialDisabled={!testRequest||held}/>{error&&<p role="alert">{error}</p>}{!testRequest&&<p className="finance-muted">Отправка заявки сейчас недоступна.</p>}</>}
 {modal.kind==='success'&&<><div className="finance-confirm-amount">{euro(modal.amount)}</div><p>Сумма зарезервирована в тестовом сценарии.</p><p className="finance-muted">Заявка не отправлена и хранится до перезагрузки.</p></>}
 {modal.kind==='cancel'&&<p>{euro(modal.request.amount)} снова станут доступны к выводу.</p>}
 </div></Dialog>}
 {funding!==null&&<Dialog Shared={Shared} db={db} title="Пополнение балансового счёта" onClose={()=>setFunding(null)}
  footer={<Button Shared={Shared} db={db} label="Перейти к оплате" tone="Primary" disabled/>}>
  <div className="finance-dialog-content">
   <Field Shared={Shared} db={db} label="Сумма пополнения, €" value={funding} onChange={setFunding}
    error={funding.trim()&&!fundingCents?'Введите сумму больше 0 € с точностью до цента':''}/>
   <dl className="finance-withdraw-quote"><div><dt>На балансовый счёт поступит</dt><dd>{fundingCents?euro(fundingCents):'—'}</dd></div></dl>
   <p>Оплата картой сейчас недоступна.</p>
  </div>
 </Dialog>}
 {unlink&&<Dialog Shared={Shared} db={db} title="Отвязать карту?" onClose={()=>setUnlink(false)} footer={<Button Shared={Shared} db={db} label="Отвязать" tone="DangerSoft" onClick={()=>{setSession(s=>({...s,cardUnlinked:true}));setUnlink(false);}}/>}><p>Автосписания по этой карте прекратятся.</p></Dialog>}
 {transfer&&<Dialog {...{Shared,db}} title={transfer.confirm?"Подтвердите перевод":"Перевод"} onClose={()=>setTransfer(null)}
  footer={!transfer.confirm&&<Button {...{Shared,db}} label="Продолжить" tone="Primary" disabled={scenario!=='review-transfer'||!allowTransfer||!transfer.login||!transfer.amount} onClick={reviewTransfer}/>}>
  <div className="finance-dialog-content">
  {transfer.confirm?<><p><strong>{euro(parseAmount(transfer.amount))}</strong> · {transfer.login}</p>
   <DialogContents {...{Shared,db}} dialog={{kind:'financial-confirm',externalTitle:true}} financialAction={sendTransfer} financialDisabled={!allowTransfer}
    setDialog={next=>{if(next?.kind==='restore-financial'){setTransfer(null);navigate('security','restore-financial');}else setTransfer(draft=>({...draft,confirm:false}));}}/>
  </>:<>
   <Field {...{Shared,db}} label="Логин получателя" value={transfer.login} onChange={value=>changeTransfer('login',value)}/>
   <Field {...{Shared,db}} label="Сумма, €" placeholder="От 50 €" value={transfer.amount} onChange={value=>changeTransfer('amount',value)}/>
   {transfer.error&&<p role="alert">{transfer.error}</p>}
   {scenario!=='review-transfer'&&<p>Отправка перевода сейчас недоступна.</p>}
  </>}
  </div>
 </Dialog>}
 {toast&&!modal&&createPortal(<div className="auth-toast" role="status">{toast}</div>,document.body)}
 </section>;
}
