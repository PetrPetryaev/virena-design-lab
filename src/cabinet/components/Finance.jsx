import {ownerActivity} from './ownerActivity.js';
import {remainingLegPoints} from './financeData.js';
import FilterChoiceGroup from '../../ds/FilterChoiceGroup.jsx';
import IdentityVerification, {identityStates, identityCopy, IdentityStatusIcon} from './IdentityVerification.jsx';
import FinanceInfo from './FinanceInfo.jsx';
import FinanceDashboard from './FinanceDashboard.jsx';
import {currentPackage} from './memberStates.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import CatalogToolbar from '../../CatalogToolbar.jsx';
import ToolbarFilters from '../../ToolbarFilters.jsx';
import DataTable from '../../ds/DataTable.jsx';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import {ProfileCard as Card,ProfileField as Field,ProfileSelect as Select} from './Profile.jsx';
import {BannerCard} from './Cards.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import {invitationFixtures} from './invitationsData.js';
import {AS_OF,financeSnapshot,sources,operationTypes,euro,bv,displayDate,ledgerFor,pointBatches,periodBounds,incomeFor,validateAmount,parseAmount,filterOperations,csvFor} from './financeData.js';
import {walletSummary} from './walletData.js';
import './finance.css';
import './finance-dashboard.css';

const periods=[{value:'week',label:'Неделя'},{value:'month',label:'Месяц'},{value:'year',label:'Год'},{value:'all',label:'Всё время'}];
const tabs=[{value:'operations',label:'Операции'},{value:'points',label:'Баллы'},{value:'requests',label:'Заявки на вывод'}];
const stateTone=s=>({'Начислено':'Info','Доступно к выводу':'Success','Выведено':'Neutral','Сторно':'Danger','Принята':'Info','В обработке':'Info','Выплачена':'Success','Отклонена':'Danger','Отменена':'Neutral'})[s]||'Neutral';
const emptyFilter=()=>({query:'',types:[],state:'',period:null,source:'',cap:false});
export default function Finance({Shared,db,placementSide,onPlacementChange,scenario='ready',member='partner',session,setSession,navigate,icon,intent='',view='overview',onViewChange,onHistoryCountChange}){
 const page=view,setPage=onViewChange;
 const [kind,setKind]=useState('all'),[offset,setOffset]=useState(0),[tab,setTab]=useState(()=>{const value=new URLSearchParams(location.search).get('financeTab');return tabs.some(tab=>tab.value===value)?value:'operations';});
 const [filters,setFilters]=useState(emptyFilter),[limit,setLimit]=useState(20),[pointFilter,setPointFilter]=useState({leg:'Все',soon:false,sort:'date',direction:'desc'});
 const [modal,setModal]=useState(null),[amount,setAmount]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[toast,setToast]=useState('');
 const [recovered,setRecovered]=useState(false),[balanceVisible,setBalanceVisible]=useState(true),[bannerHidden,setBannerHidden]=useState(false);
 const balanceRef=useRef(null),historyRef=useRef(null),timer=useRef(null),requestLock=useRef(false);
 const notify=text=>{setToast(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),4000);};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{if(!balanceRef.current)return;const observer=new IntersectionObserver(([entry])=>setBalanceVisible(entry.isIntersecting),{root:document.querySelector('.cab-main')});observer.observe(balanceRef.current);return()=>observer.disconnect();},[page]);
 useEffect(()=>{if(!intent.startsWith('invitee:'))return;const id=intent.slice(8),person=invitationFixtures.find(c=>c.id===id);setFilters({...emptyFilter(),query:person?.login||id});setPage('history');setTab('operations');requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start'}));},[intent]);
 useEffect(()=>{setLimit(20);},[tab,filters,pointFilter]);

 const blocked=['newcomer','client'].includes(member),inactive=member==='deactivated',noPackage=member==='partner-no-package',frozen=member==='frozen';
 const isEmpty=scenario==='empty'||noPackage||blocked||inactive;
 const ledger=useMemo(()=>ledgerFor(scenario,member),[scenario,member]);
 const period=periodBounds(kind,offset),income=incomeFor(ledger,period),total=income.reduce((s,r)=>s+r.amount,0),previous=incomeFor(ledger,periodBounds(kind,offset-1)).reduce((s,r)=>s+r.amount,0);
 const comparison=kind==='all'?null:previous===0?null:Math.round((total-previous)/Math.abs(previous)*100);
 const {pending,pendingTotal,available,paid,next}=walletSummary({ledger,requests:session.requests,reserved:session.reserved,scenario,isEmpty});
 const activeRequest=session.requests.find(r=>['Принята','В обработке'].includes(r.status));
 const requests=isEmpty?[]:session.requests;
 const operations=filterOperations(ledger,filters).filter(r=>!filters.source||r.source===filters.source);
 const hasFilters=!!(filters.query||filters.types.length||filters.state||filters.period||filters.cap||filters.source);
 const points=isEmpty?[]:pointBatches;
 const shownPoints=points.filter(r=>(!filters.query||[r.login,r.order,r.id].some(v=>v?.toLowerCase().includes(filters.query.toLowerCase())))&&(pointFilter.leg==='Все'||r.leg===pointFilter.leg||r.leg==='Обе')&&(!pointFilter.soon||(r.expires>AS_OF&&r.expires<='2026-12-05'&&r.remainder>0))).sort((a,b)=>(String(a[pointFilter.sort]||'9999').localeCompare(String(b[pointFilter.sort]||'9999')))*(pointFilter.direction==='desc'?-1:1));
 const legs=['Левая','Правая'].map((leg,i)=>({leg,value:frozen?0:remainingLegPoints(points)[i]}));
 const loading=scenario==='loading'&&!recovered;
 const identityState=session.identityState || identityStates[scenario];
 const identityRequired=Boolean(identityState && identityState!=='verified');
 const openIdentity=()=>setModal({kind:'identity'});
 const allowRequest=!loading&&!blocked&&!inactive&&!frozen&&!noPackage&&!identityRequired&&scenario!=='window'&&!activeRequest&&available>=5000;
 const historyHasFilters=tab==='points'?!!(pointFilter.soon||pointFilter.leg!=='Все'||filters.query):tab==='requests'?!!filters.query:hasFilters;
 const resetFilters=()=>{setFilters(emptyFilter());if(tab==='points')setPointFilter({leg:'Все',soon:false,sort:'date',direction:'desc'});};
 const goHistory=(next={})=>{setPage('history');setTab('operations');setFilters({...emptyFilter(),...next});requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));};
 const goPoints=()=>{setFilters(emptyFilter());setPage('history');setTab('points');setPointFilter({leg:'Все',soon:true,sort:'expires',direction:'asc'});requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start'}));};
 useEffect(()=>{if(intent==='expiring-points')goPoints();},[intent]);
 const showRequests=()=>{setFilters(emptyFilter());setPage('history');setTab('requests');requestAnimationFrame(()=>historyRef.current?.scrollIntoView({block:'start'}));};
 const openRequest=()=>{if(!allowRequest)return;setAmount((available/100).toFixed(2));setPassword('');setError('');requestLock.current=false;setModal({kind:'withdraw'});};
 useEffect(()=>{if(intent==='withdraw')openRequest();else if(intent==='identity'&&identityState&&!blocked)openIdentity();},[intent]);
 const testRequest=['review-withdraw','action-error','verification-approved'].includes(scenario);
 const submit=()=>{if(!testRequest||requestLock.current)return;const invalid=validateAmount(amount,available);if(invalid){setError(invalid);setModal({kind:'withdraw'});return;}if(password!==financeSnapshot.demoPassword){setError('Неверный пароль.');return;}if(scenario==='action-error'){setError('Не удалось отправить заявку. Сумма не списана. Попробуйте ещё раз.');return;}requestLock.current=true;const cents=parseAmount(amount),id=String(Math.max(1042,...session.requests.map(r=>Number(r.id)))+1);setSession(s=>({...s,reserved:s.reserved+cents,requests:[{id,date:AS_OF,amount:cents,requisite:'Банковский счёт ••4821',status:'Принята',paid:''},...s.requests]}));setModal({kind:'success',id,amount:cents});setPassword('');};
 const cancelRequest=r=>{setSession(s=>({...s,reserved:Math.max(0,s.reserved-r.amount),requests:s.requests.map(x=>x.id===r.id?{...x,status:'Отменена'}:x)}));setModal(null);notify('Заявка отменена, сумма снова доступна');};
 const download=()=>{try{const blob=new Blob([csvFor(operations)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='virena-operations-2026-11-05.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('CSV подготовлен с текущими фильтрами');}catch{notify('Не удалось подготовить CSV. Повторите попытку.');}};
 const pack=currentPackage(member,scenario);
 const activityNotice=ownerActivity[member];
 const banner=activityNotice?{...activityNotice,description:activityNotice.description+(frozen?' Срок до деактивации пока недоступен.':member==='grace'?' Вывод в льготном окне доступен.':inactive?' Финансовые действия недоступны.':''),label:activityNotice.cta,action:()=>navigate(activityNotice.page,activityNotice.intent)}:identityRequired?{...identityCopy[identityState],action:openIdentity,statusIcon:<IdentityStatusIcon state={identityState}/>}:scenario==='debt'?{title:'Задолженность после возврата',description:`${euro(financeSnapshot.debt)} будут погашаться из будущих начислений.`,label:'Подробнее',action:()=>goHistory({types:['Сторно']}),icon:'wallet'}:scenario==='expiring'&&!bannerHidden?{title:'Активность до 14.11.2026',description:'Продлите заранее за 120 €, чтобы сохранить баллы.',label:'Продлить',action:()=>navigate('shop','activity'),icon:'calendar',dismiss:true}:null;
 const status=s=><Shared.Status tone={stateTone(s)} label={s}/>;
 const rowAction=(r,label)=><span>{label}</span>;
 const infoColumn={key:'info',label:'',width:'48px',render:r=><FinanceInfo Shared={Shared} db={db} label={`Подробности: ${r.id}`} text={tab==='operations'?r.detail:tab==='points'?r.note:r.reason||`Статус: ${r.status}. ${r.status==='Выплачена'?'Выплата '+displayDate(r.paid):'Сумма: '+euro(r.amount)}`}/>};
 const actionColumn={key:'action',label:'',width:'minmax(120px,.8fr)',render:r=>tab==='requests'&&r.status==='Принята'?<Button Shared={Shared} db={db} label="Отменить" size="40" tone="DangerSoft" onClick={()=>setModal({kind:'cancel',request:r})}/>:r.original?<Button Shared={Shared} db={db} label="Исходная" size="40" onClick={()=>setFilters({...emptyFilter(),query:r.original})}/>:null};

 const operationColumns=[
 {key:'date',label:'Дата',width:'minmax(105px,.8fr)',render:r=><div className="ds-table-stack">{rowAction(r,displayDate(r.date))}<small>{r.time}</small></div>},
 {key:'kind',label:'Операция',width:'minmax(140px,1.15fr)',render:r=><span className="ds-table-line" title={r.kind}>{r.kind}</span>},
 {key:'basis',label:'Основание',width:'minmax(150px,1.5fr)',render:r=><span className="ds-table-line" title={r.basis}>{r.basis}</span>},
 {key:'amount',label:'Сумма',width:'minmax(110px,.9fr)',render:r=><strong className={r.amount<0?'finance-negative':''}>{r.amount>0?'+':''}{euro(r.amount)}</strong>},
 {key:'state',label:'Состояние',width:'minmax(170px,1.1fr)',render:r=>status(r.state)},
 ];
 const pointColumns=[{key:'date',label:'Дата',sort:'date',render:r=>rowAction(r,displayDate(r.date))},{key:'basis',label:'От кого',width:'minmax(140px,1.4fr)',render:r=><div className="ds-table-stack"><span className="ds-table-line">{r.login}</span><small>{r.order?'№'+r.order:'−600 / −300 BV'}</small></div>},{key:'leg',label:'Нога',render:r=>r.leg},{key:'purchase',label:'В покупке',render:r=>bv(r.purchase)},{key:'credited',label:'Засчитано',render:r=><span title={r.note}>{bv(r.credited)}</span>},{key:'remainder',label:'Остаток',render:r=>bv(frozen?0:r.remainder)},{key:'expires',label:'Сгорает',sort:'expires',render:r=>r.burned?status('Сгорело'):displayDate(r.expires)}];
 const requestColumns=[{key:'id',label:'№',width:'minmax(70px,.6fr)',render:r=>rowAction(r,'№'+r.id)},{key:'date',label:'Дата подачи',render:r=>displayDate(r.date)},{key:'amount',label:'Сумма',render:r=><strong>{euro(r.amount)}</strong>},{key:'basis',label:'Реквизиты',width:'minmax(160px,1.5fr)',render:r=>r.requisite},{key:'state',label:'Статус',render:r=>status(r.status)},{key:'paid',label:'Дата выплаты',render:r=>displayDate(r.paid)}];
 const historyRows=tab==='operations'?operations:tab==='points'?shownPoints:requests.filter(r=>!filters.query||[r.id,r.status].some(v=>String(v).toLowerCase().includes(filters.query.toLowerCase())));
 useEffect(()=>{onHistoryCountChange?.(historyRows.length);},[historyRows.length,onHistoryCountChange]);
 const skeleton=label=><div className="finance-skeleton" role="status" aria-label={`Загрузка: ${label}`}><span/><span/><span/></div>;
 const legLabels={'Все':'Все ноги','Левая':'Левая нога','Правая':'Правая нога'};
 const chips=[];
 if(tab==='operations'){
  for(const label of filters.types)chips.push({label,clear:()=>setFilters(f=>({...f,types:f.types.filter(t=>t!==label)}))});
  for(const [key,label] of [['state',filters.state],['source',filters.source],['period',filters.period?.label],['cap',filters.cap&&'Срезано потолком']]){
   if(label)chips.push({key,label,clear:()=>setFilters(f=>({...f,[key]:emptyFilter()[key]}))});
  }
 }else if(tab==='points'){
  if(pointFilter.soon)chips.push({label:'Сгорает за 30 дней',clear:()=>setPointFilter(f=>({...f,soon:false}))});
  if(pointFilter.leg!=='Все')chips.push({label:legLabels[pointFilter.leg],clear:()=>setPointFilter(f=>({...f,leg:'Все'}))});
 }
 const controls=(draft,setDraft)=><div className="finance-filter-fields">
  {tab==='operations'?<><FilterChoiceGroup {...{Shared,db}} label="Тип операции" options={operationTypes} initialOpen
    selected={draft.types} onChange={types=>setDraft(f=>({...f,types}))}/><Select Shared={Shared} db={db} label="Состояние денег" value={draft.state||'Все состояния'} items={['Все состояния','Начислено','Доступно к выводу','Выведено','Сторно']} onChange={v=>setDraft(f=>({...f,state:v==='Все состояния'?'':v}))}/><Select Shared={Shared} db={db} label="Период истории" value={!draft.period?'Всё время':draft.period.label} items={['Всё время',periodBounds('month').label,periodBounds('month',-1).label,periodBounds('year').label]} onChange={v=>setDraft(f=>({...f,period:v==='Всё время'?null:[periodBounds('month'),periodBounds('month',-1),periodBounds('year')].find(p=>p.label===v)}))}/></>:<><Select Shared={Shared} db={db} label="Нога" value={legLabels[draft.leg]} items={Object.values(legLabels)} onChange={label=>setDraft(f=>({...f,leg:Object.keys(legLabels).find(key=>legLabels[key]===label)}))}/><label className="finance-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={draft.soon} ariaLabel="Сгорает за 30 дней" onChange={()=>setDraft(f=>({...f,soon:!f.soon}))}/><span>Сгорает за 30 дней</span></label><Select Shared={Shared} db={db} label="Сортировка баллов" value={draft.sort==='date'?'Дата покупки':'Дата сгорания'} items={['Дата покупки','Дата сгорания']} onChange={v=>setDraft(f=>({...f,sort:v==='Дата покупки'?'date':'expires',direction:v==='Дата покупки'?'desc':'asc'}))}/></>}
 </div>;
 const requestControl=allowRequest?<Button Shared={Shared} db={db} label="Заявка на вывод" tone="Primary" onClick={openRequest}/>:activeRequest?<Button Shared={Shared} db={db} label={`Заявка №${activeRequest.id}: ${activeRequest.status.toLowerCase()}`} onClick={showRequests}/>:frozen?<p>Вывод заблокирован до продления активности</p>:identityRequired?<p>{identityCopy[identityState].title}</p>:scenario==='window'?<p>Лимит заявок на этот период исчерпан</p>:inactive?<p>Вывод недоступен для неактивной ячейки</p>:<p>Минимальная сумма вывода – 50 €</p>;
 const pendingDates=[...new Set(pending.map(r=>r.date))].sort().map(date=>({id:date,date,items:pending.filter(r=>r.date===date),amount:pending.filter(r=>r.date===date).reduce((sum,r)=>sum+r.amount,0)}));
 const pendingTable=rows=><DataTable Shared={Shared} layout="records" label="Ожидаемые поступления по датам" rows={rows} columns={[
 {key:'date',label:'Дата и источник',width:'minmax(0,2fr)',render:r=><div className="ds-table-stack"><strong>{displayDate(r.date)}</strong>{r.items.map(item=><button type="button" className="finance-row-trigger finance-pending-source" key={item.source} onClick={()=>goHistory({source:item.source,state:'Начислено'})}>{item.source}{item.accruing?' · копится':''}</button>)}</div>},
 {key:'amount',label:'Сумма',width:'minmax(0,1fr)',render:r=><strong>{euro(r.amount)}</strong>}
 ]}/>;
 return <section className="profile genealogy finances" data-account-state={member} aria-label="Финансы">
 {blocked?<div className="finance-empty"><EmptyIllustration kind="finances"/><h2>Финансы партнёра</h2><p>Раздел станет доступен после оплаты активности.</p><Button Shared={Shared} db={db} label="Стать партнёром" tone="Primary" onClick={()=>navigate('shop','activity')}/></div>:<>
 {banner&&<div className="overview overview-comparison inv-shared-banner" data-layout="literal"><BannerCard member={member} title={banner.title} description={banner.description} surface="white" attention icon={banner.statusIcon??(inactive?<Shared.Icon name="user-cross-linear"/>:icon(banner.icon||'wallet'))} action={<div className="finance-actions">{banner.label&&<Button Shared={Shared} db={db} label={banner.label} tone="White" onClick={banner.action}/>} {banner.dismiss&&<Button Shared={Shared} db={db} label="Скрыть напоминание на 7 дней" icon="Cross" tone="Ghost" size="40" onClick={()=>{setBannerHidden(true);notify('Напоминание скрыто');}}/>}</div>}/></div>}

 <div id="finance-page-content">
 <div className="finance-page-panel" data-finance-type="unified" hidden={page!=='overview'}>
 <FinanceDashboard placementSide={placementSide} onPlacementChange={onPlacementChange} {...{Shared,db,loading,skeleton,balanceRef,available,paid,scenario,noPackage,frozen,inactive,isEmpty,pack,pendingDates,pendingTotal,pendingTable,ledger,legs,requestControl,navigate,goPoints}} nextPayment={next} reserved={session.reserved} goHistory={next=>goHistory({period:periodBounds('month'),...next})} incomeProps={{income,total,comparison,kind,period,offset,periods,loading,active:page==='overview',onKind:v=>{setKind(v);setOffset(0);},onOffset:setOffset,onSource:source=>goHistory({source,period})}}/>
 </div>
 <div className="finance-page-panel" hidden={page!=='history'}>
 <section ref={historyRef} className="finance-history finance-history-current" aria-label="История операций">
 <CatalogToolbar chips={chips} Shared={Shared} db={db} items={tabs} value={tab} onChange={setTab} label="История финансов" idPrefix="finance-history-" panelId="finance-history-results" expandSearch query={filters.query} onQueryChange={query=>setFilters(f=>({...f,query}))} searchLabel={tab==='requests'?'Номер или статус заявки':'Логин или номер заказа'} resetActive={historyHasFilters} onReset={resetFilters} actions={<div className="participants-filter-actions">{tab!=='requests'&&<ToolbarFilters Shared={Shared} db={db} label="Фильтры финансов" value={tab==='operations'?filters:pointFilter} onApply={tab==='operations'?setFilters:setPointFilter} count={chips.length}>{controls}</ToolbarFilters>}</div>} trailing={tab==='operations'&&<Button Shared={Shared} db={db} label="Скачать CSV" size="48" leadingIconContent={<Shared.Icon name="download-minimalistic-linear"/>} disabled={loading||!operations.length} onClick={download}/>}/>
 <div id="finance-history-results" role="tabpanel" aria-labelledby={'finance-history-'+tab} className="finance-history-panel">{scenario==='error'&&!recovered?<CabinetErrorState Shared={Shared} db={db} illustration="finances" title="История временно недоступна" description="Попробуйте загрузить историю ещё раз." label="Повторить загрузку" onRetry={()=>{setRecovered(true);notify('История загружена');}}/>:!loading&&!historyRows.length?<div className="finance-empty"><EmptyIllustration kind={historyHasFilters?'search':'finances'}/><h3>{historyHasFilters?(tab==='points'?'Баллов по этим условиям нет':tab==='requests'?'Заявок по этим условиям нет':'Операций по этим условиям нет'):tab==='requests'?'Заявок пока нет':tab==='points'?'Баллы пока не начислены':'Операций пока нет'}</h3>{historyHasFilters&&<Button Shared={Shared} db={db} label="Сбросить фильтры" onClick={resetFilters}/>}</div>:<><DataTable Shared={Shared} layout="records" label={tabs.find(t=>t.value===tab).label} columns={[...(tab==='operations'?operationColumns:tab==='points'?pointColumns:requestColumns),...(tab==='requests'||operations.some(r=>r.original)?[actionColumn]:[]),infoColumn]} rows={historyRows.slice(0,limit)} loading={loading} sortKey={tab==='points'?pointFilter.sort:undefined} direction={pointFilter.direction} onSort={sort=>setPointFilter(f=>({...f,sort,direction:f.sort===sort&&f.direction==='desc'?'asc':'desc'}))}/>{!loading&&<div className="finance-history-footer"><span>Показано {Math.min(limit,historyRows.length)} из {historyRows.length}</span>{historyRows.length>limit&&<Button Shared={Shared} db={db} label="Показать ещё 20" size="40" onClick={()=>setLimit(n=>n+20)}/>}</div>}</>}</div>
 </section>
 </div></div>
 {page==='overview'&&!balanceVisible&&allowRequest&&<div className="finance-sticky"><span>{euro(available)}</span><Button Shared={Shared} db={db} label="Заявка на вывод" tone="Primary" onClick={openRequest}/></div>}
 </>}
 {modal?.kind==='identity'&&<IdentityVerification {...{Shared,db}} state={identityState} localSubmission={session.identityState==='pending'} onClose={()=>setModal(null)} onWithdraw={allowRequest?openRequest:null} onPending={()=>setSession(s=>({...s,identityState:'pending'}))}/>}
 {modal&&modal.kind!=='identity'&&<Dialog className="finance-withdraw-dialog" title={{withdraw:'Заявка на вывод',confirm:'Подтвердите заявку',success:'Просмотр заявки',cancel:'Отменить заявку?'}[modal.kind]} Shared={Shared} db={db} onClose={()=>{setModal(null);setError('');setPassword('');}} notification={toast} footer={<>{modal.kind==='withdraw'?<><Button Shared={Shared} db={db} label="Отмена" onClick={()=>setModal(null)}/><Button Shared={Shared} db={db} label="Продолжить" tone="Primary" onClick={()=>{const e=validateAmount(amount,available);setError(e);if(!e&&scenario!=='no-requisites')setModal({kind:'confirm'});else if(!e)setError('Добавьте реквизиты в профиле');}}/></>:modal.kind==='confirm'?<><Button Shared={Shared} db={db} label="Назад" onClick={()=>{setModal({kind:'withdraw'});setError('');}}/><Button Shared={Shared} db={db} label="Отправить заявку" tone="Primary" disabled={!testRequest} onClick={submit}/></>:modal.kind==='success'?<Button Shared={Shared} db={db} label="К заявкам" tone="Primary" onClick={()=>{setModal(null);showRequests();}}/>:modal.kind==='cancel'?<><Button Shared={Shared} db={db} label="Оставить заявку" onClick={()=>setModal(null)}/><Button Shared={Shared} db={db} label="Отменить заявку" tone="DangerSoft" onClick={()=>cancelRequest(modal.request)}/></>:null}</>}>
 <div className="finance-dialog-content">
 {modal.kind==='withdraw'&&<><p>Доступно: <strong>{euro(available)}</strong></p><Field Shared={Shared} db={db} label="Сумма, €" value={amount} onChange={v=>{setAmount(v);setError('');}} error={error} placeholder="От 50 €"/>{scenario==='no-requisites'?<div><p>Сохранённых реквизитов пока нет.</p><Button Shared={Shared} db={db} label="Добавить реквизиты" onClick={()=>navigate('details')}/></div>:<Select Shared={Shared} db={db} label="Реквизиты" value="Банковский счёт ••4821" items={['Банковский счёт ••4821']} onChange={()=>{}}/>}<p className="finance-muted">Заявка исполняется бухгалтерией вручную по регламенту.</p></>}
 {modal.kind==='confirm'&&<><div className="finance-confirm-amount">{euro(parseAmount(amount)||0)}</div><p>Банковский счёт ••4821</p><p>После создания заявки эта сумма будет зарезервирована.</p><Field Shared={Shared} db={db} label="Финансовый пароль" type="Password" value={password} onChange={v=>{setPassword(v);setError('');}} error={error}/><p className="finance-muted">{testRequest?'Проверка: пароль Virena123. Заявка не отправляется и хранится до перезагрузки.':'Отправка заявки сейчас недоступна.'}</p><Button Shared={Shared} db={db} label="Забыли финансовый пароль?" tone="Ghost" size="40" onClick={()=>navigate('security')}/></>}
 {modal.kind==='success'&&<><div className="finance-confirm-amount">{euro(modal.amount)}</div><p>Сумма зарезервирована в тестовом сценарии.</p><p className="finance-muted">Заявка не отправлена и хранится до перезагрузки.</p></>}
 {modal.kind==='cancel'&&<p>{euro(modal.request.amount)} снова станут доступны к выводу. Отмена показана по рабочему допущению ТЗ.</p>}
 </div></Dialog>}
 {toast&&!modal&&createPortal(<div className="auth-toast" role="status">{toast}</div>,document.body)}
 </section>;
}
