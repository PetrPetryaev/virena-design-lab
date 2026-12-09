import ReferralLinkActions from './ReferralLinkActions.jsx';
import BackButton from '../../ds/BackButton.jsx';
import {CopyButton,CopyToast,useCopyFeedback} from '../../ds/CopyAction.jsx';
import {BannerCard} from '../../ds/Cards.jsx';
import React,{useEffect,useRef,useState} from 'react';
import QRCode from 'qrcode';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import CatalogToolbar from '../../CatalogToolbar.jsx';
import ToolbarFilters from '../../ToolbarFilters.jsx';
import FilterChoiceGroup from '../../ds/FilterChoiceGroup.jsx';
import ActionDropdown from '../../ds/ActionDropdown.jsx';
import Disclosure from '../../ds/Disclosure.jsx';
import DataTable from '../../ds/DataTable.jsx';
import PurchaseSummary from '../../ds/PurchaseSummary.jsx';
import ProgressMeter from '../../ds/ProgressMeter.jsx';
import {shareIcon,shareLink} from '../../ds/linkActions.js';
import {marketInviteUrl,partnerInviteUrl} from '../../storeReferral.js';
import {localDayKey} from '../../userTime.js';
import {products} from '../../Storefront.jsx';
import Button from './CabinetButton.jsx';
import {ProfileField,ProfileSelect} from './Profile.jsx';
import Dialog from './CabinetDialog.jsx';
import {LinkQr,ReferralAddress} from './ReferralQrDialog.jsx';
import TriangleBanner from './TriangleBanner.jsx';
import linksArt from '../../assets/referral-links-banner.webp';
import './referral-builder.css';
import Facts from './Facts.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import MemberRank from './MemberRank.jsx';
import MemberStatus from './MemberStatus.jsx';
import ParticipantDetails from './ParticipantDetails.jsx';
import {directoryCells} from './memberDirectory.js';
import {isExpired,placedCells} from './invitePlacement.js';
import {invitationFixtures,invitationStates,inFunnel,funnel,isDirectInvitee,money,date} from './invitationsData.js';
import {ownerSponsor} from './genealogyData.js';
import {ownerActivity} from './ownerActivity.js';
import {getOffers} from './offersData.js';
import EmptyState from '../../ds/EmptyState.jsx';
import './partner-network-pages.css';
import './network-reports.css';

const linksStorage='virena-partner-links';
const day=86400000;
const snapshot='2026-11-05';
const directions=['Бизнес','Продукт','Онлайн-продукт','Акции'];
const destinations=['Бот обучения','Главная','Лендинг о бизнесе','Маркетплейс','Лендинг товара','Сайт продукта','Лендинг акции'];
const periodPresets={'7':'7 дней','30':'30 дней','90':'90 дней','month':'Месяц','last-month':'Прошлый месяц','year':'Год','365':'12 месяцев','all':'Всё время','custom':'Свой период'};
const sourceKey=cell=>cell.sourceId||(cell.stage?'email':cell.source==='Ссылка на магазин'?'shop':cell.source==='Письмо'?'email':'base');
const countPartners=rows=>rows.filter(r=>['partner','grace','frozen','deactivated'].includes(r.state)).length;
const sourceOf=row=>row.registeredAt?localDayKey(row.registeredAt):row.registered;
const phoneLink=phone=>'tel:'+phone.replace(/[^+\d]/g,'');
const destinationUnavailable={'Бот обучения':'Нет ссылки','Лендинг о бизнесе':'Нет лендинга','Лендинг товара':'Нет лендинга','Сайт продукта':'Нет адреса'};
const baseLinks=[
 {id:'base',note:'Базовая ссылка',direction:'Бизнес',destination:'Регистрация партнёра',created:'2026-09-01',language:'ru',base:true},
 {id:'shop',note:'Магазин для клиентов',direction:'Продукт',destination:'Маркетплейс',created:'2026-09-01',language:'ru'},
];
function readLinks(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem(linksStorage)||'[]');}catch{return baseLinks;}
 if(!Array.isArray(saved))return baseLinks;
 return [...new Map([...baseLinks,...saved].map(link=>[link.id,link])).values()];
}
function allRows(records){return [...invitationFixtures.filter(isDirectInvitee),...records.map(r=>({...r,state:r.stage==='placed'?'client':r.stage==='registered'?'registered':isExpired(r)?'expired':'invited',purchaseSum:r.amount,invitedOn:localDayKey(r.createdAt),personal:true}))];}
function linkUrl(link){
 const publicDestination=['Главная','Маркетплейс','Лендинг акции'].includes(link.destination);
 const url=new URL(publicDestination?marketInviteUrl(link.language):partnerInviteUrl(link.language));
 if(link.destination==='Маркетплейс'&&link.product)url.searchParams.set('product',link.product);
 if(link.destination==='Лендинг акции'){
  url.searchParams.set('page','store-offers');
  if(link.product&&link.product!=='offers')url.searchParams.set('campaign',link.product);
 }
 if(link.id!=='base')url.searchParams.set('source',link.id);
 return url.href;
}
function statusFor(link,frozen){return link.archived?'В архиве':link.status||(frozen?'Не работает · продлите активность':destinationUnavailable[link.destination]||'Работает');}
function periodBounds(period,first,last,reference){
 if(period==='all')return ['',''];
 if(period==='custom')return [first,last];
 const end=new Date(reference+'T12:00:00');
 const start=new Date(end);
 if(period==='month')start.setDate(1);
 else if(period==='last-month'){end.setDate(0);start.setTime(end.getTime());start.setDate(1);}
 else if(period==='year'){start.setMonth(0,1);}
 else start.setDate(start.getDate()-(Number(period)-1));
 return [localDayKey(start),localDayKey(end)];
}
function rangeContains(value,[from,to]){return !!value&&(!from||value>=from)&&(!to||value<=to);}
function periodBefore(bounds){
 if(bounds.some(value=>!value))return ['9999-01-01','9999-01-01'];
 const [from,to]=bounds.map(date=>Date.parse(date+'T12:00:00'));
 return [localDayKey(from-(to-from+day)),localDayKey(from-day)];
}
function usePeriod(reference){
 const [period,setPeriod]=useState('30'),[first,setFirst]=useState(''),[last,setLast]=useState('');
 return {period,setPeriod,first,setFirst,last,setLast,bounds:periodBounds(period,first,last,reference)};
}
function LinkNoteField({Shared,db,value,onChange}){
 return <div className="referral-wizard-note">
  <ProfileField {...{Shared,db}} label="Примечание" value={value} onChange={text=>onChange(text.slice(0,100))}/>
  <small className="network-wizard-step">{value.length}/100</small>
 </div>;
}
function NetworkSelect({Shared,db,label,value,options,onChange,hideLabel=false}){
 const selected=options.find(([key])=>key===value)?.[1];
 return <div className="network-select">{!hideLabel&&<span>{label}</span>}<Shared.Select embedded compact fitMenu searchable={false} group={db.components.find(c=>c.name==='Auth / Select')}
  label={label} value={selected} items={options.map(([,caption])=>caption)} onChange={caption=>onChange(options.find(([,text])=>text===caption)?.[0])}/></div>;
}
function Period({Shared,db,options,period,setPeriod,first,setFirst,last,setLast,hideLabel}){
 return <div className="network-period"><NetworkSelect {...{Shared,db,hideLabel}} label="Период" value={period} options={options.map(key=>[key,periodPresets[key]])} onChange={setPeriod}/>
  {period==='custom'&&<><label>С <input type="date" value={first} max={last||undefined} onChange={e=>setFirst(e.target.value)}/></label><label>По <input type="date" value={last} min={first||undefined} onChange={e=>setLast(e.target.value)}/></label></>}
 </div>;
}
const compare=(value,previous)=>previous>0&&typeof value==='number'?`${value>=previous?'▲':'▼'} ${Math.abs(Math.round(100*(value/previous-1)))}%`:'—';
function Metrics({items,cellsPerRow}){return <dl className="network-metrics" data-columns={cellsPerRow}>{items.map(([label,value,change])=><div key={label}><dt>{label}</dt><dd>{value}</dd>{change&&<small>{change}</small>}</div>)}</dl>;}
function Panel({title,children,actions}){return <section className="network-panel"><div className="network-panel-heading"><h2>{title}</h2>{actions}</div>{children}</section>;}
function Empty({title='Нет данных за этот период',children}){return <EmptyState className="network-empty" illustration="invitations" title={title} titleAs="h3">{children}</EmptyState>;}
function Notice({member,Shared,db,navigate}){
 const notice=ownerActivity[member];
 return notice&&<BannerCard kind="network" title={notice.title} description={notice.description}
  action={notice.cta&&<Button Shared={Shared} db={db} size="40" label={notice.cta} onClick={()=>navigate(notice.page,notice.intent)}/>}/>;
}
function Paging({Shared,db,total,page,size,setPage,setSize,sizes=['10','25','50','100']}){
 const pages=Math.max(1,Math.ceil(total/size));
 return <footer className="network-paging"><span>Всего {total}</span><NetworkSelect {...{Shared,db}} label="Строк на странице" value={String(size)} options={sizes.map(value=>[value,value])} onChange={value=>{setSize(+value);setPage(1);}}/>
  {pages>1&&<><Button Shared={Shared} db={db} size="40" label="Назад" disabled={page<=1} onClick={()=>setPage(page-1)}/><span>{page} из {pages}</span><Button Shared={Shared} db={db} size="40" label="Далее" disabled={page>=pages} onClick={()=>setPage(page+1)}/></>}
 </footer>;
}
async function downloadLinkQr(link){
 const image=await QRCode.toDataURL(linkUrl(link),{errorCorrectionLevel:'M',width:640,margin:4});
 const a=document.createElement('a');
 a.download='virena-'+link.id+'.png';
 a.href=image;
 a.click();
}
function Qr({Shared,db,link,onClose}){
 const url=linkUrl(link);
 const [error,setError]=useState('');
 const download=async()=>{try{
  await downloadLinkQr(link);
 }catch{setError('Не удалось скачать QR-код');}};
 return <Dialog Shared={Shared} db={db} title="QR-код ссылки" className="network-qr" onClose={onClose} footer={<Button Shared={Shared} db={db} label="Скачать PNG" tone="Primary" onClick={download}/>}>
  <LinkQr url={url}/><ReferralAddress url={url}/>{error&&<p role="alert">{error}</p>}
 </Dialog>;
}
const readScenario=key=>new URLSearchParams(location.search).get(key)||'ready';
function Scenario({Shared,db,scenario,onRetry}){
 if(scenario==='loading')return <p className="network-notice" role="status" aria-busy="true">Загружаем данные…</p>;
 if(scenario==='error')return <Empty title="Данные временно недоступны"><Button Shared={Shared} db={db} size="40" label="Обновить" onClick={onRetry}/></Empty>;
 return null;
}
function referralNumbers(link,rows,bounds){
 const fromLink=rows.filter(r=>sourceKey(r)===link.id);
 const registered=fromLink.filter(r=>rangeContains(sourceOf(r),bounds));
 const purchase=fromLink.filter(r=>rangeContains(r.placedAt?localDayKey(r.placedAt):r.firstPurchaseDay,bounds));
 return {registered:registered.length,deleted:registered.filter(r=>r.state==='expired').length,
  purchases:purchase.reduce((sum,r)=>sum+(r.purchases??1),0),amount:purchase.reduce((sum,r)=>sum+(r.purchaseSum||0),0),
  sent:fromLink.filter(r=>rangeContains(r.invitedOn,bounds)).length};
}
function linkTargets(direction){
 return direction==='Акции'?['Лендинг акции']:direction==='Бизнес'?['Главная','Регистрация партнёра',...destinations.slice(0,4).filter(item=>item!=='Главная')]:destinations.slice(3,6);
}

export function ReferralBuilder({Shared,db,member='partner',navigate,intent='',invitationRecords=[]}){
 const blocked=['newcomer','client'].includes(member),frozen=['frozen','deactivated'].includes(member);
 const trial=document.documentElement.hasAttribute('data-gumloop-trial');
 const [scenario,setScenario]=useState(()=>readScenario('linksScenario'));
 const [saved,setSaved]=useState(readLinks),[editor,setEditor]=useState(()=>intent==='create'?{direction:'Бизнес',product:'',destination:'Главная',language:'ru',note:'',step:1}:null),[result,setResult]=useState(null),[qr,setQr]=useState(null),[editNote,setEditNote]=useState(null);
 const [query,setQuery]=useState(''),[direction,setDirection]=useState([]),[archive,setArchive]=useState(false),[page,setPage]=useState(1),[size,setSize]=useState(10);
 const [message,setMessage]=useState('');
 const {message:copyMessage,notify,copy}=useCopyFeedback();
 const wizardContent=useRef(null);
 useEffect(()=>{
  if(trial&&result)wizardContent.current?.closest('dialog')?.querySelector('h2')?.focus({preventScroll:true});
 },[trial,result]);
 const rows=allRows(invitationRecords),range=usePeriod(invitationRecords.length?localDayKey(Date.now()):snapshot);
 const links=saved.map(link=>({...link,numbers:referralNumbers(link,rows,range.bounds)}));
 const requestedLink=intent.startsWith('link:')?intent.slice(5):'';
 const results=links.filter(l=>scenario!=='empty'&&(!requestedLink||l.id===requestedLink)&&(requestedLink||archive||!l.archived)&&(!direction.length||direction.includes(l.direction))&&[l.note,linkUrl(l)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const pageCount=Math.min(page,Math.max(1,Math.ceil(results.length/size)));
 const persist=next=>{try{localStorage.setItem(linksStorage,JSON.stringify(next));setSaved(next);return true;}catch{setMessage('Не удалось сохранить ссылку');return false;}};
 const update=(id,patch)=>persist(saved.map(l=>l.id===id?{...l,...patch}:l));
 const fresh=base=>setEditor({direction:base?.direction||'Бизнес',product:base?.product||'',destination:base?.destination&&!destinationUnavailable[base.destination]?base.destination:linkTargets(base?.direction||'Бизнес')[0],language:base?.language||'ru',note:base?.note||'',step:1});
 const catalog=editor?.direction==='Акции'?getOffers({tab:'active'}).filter(offer=>offer.public&&!offer.stars).map(offer=>({id:offer.id,title:offer.title})):products.filter(p=>!['training','pulse-topup'].includes(p.id)&&(editor?.direction==='Онлайн-продукт'?p.category==='online':p.category!=='online')).map(p=>({id:p.id,title:p.title||p.name}));
 const patch=value=>setEditor(old=>({...old,...value}));
 const save=()=>{
  if(frozen||blocked||destinationUnavailable[editor.destination])return;
  if(saved.length-baseLinks.length>=50){setMessage('Достигнут лимит — 50 ссылок');return;}
  const link={id:crypto.randomUUID(),direction:editor.direction,product:editor.product,destination:editor.destination,note:editor.note.trim(),language:editor.language,created:localDayKey(Date.now())};
  if(persist([...saved.slice(0,baseLinks.length),link,...saved.slice(baseLinks.length)])){setEditor(null);setResult(link);}
 };
 const share=async link=>{try{if(await shareLink({title:link.note||'Ссылка Virena',text:link.destination,url:linkUrl(link)})==='copied')notify('Ссылка скопирована');}catch{setMessage('Не удалось поделиться ссылкой');}};
 const tracked=link=>navigate('invitations','link:'+link.id);
 const open=link=>navigate('statistics','link:'+link.id);
 const columns=[
  {key:'link',label:'Ссылка',width:'minmax(170px,1.5fr)',render:l=><div className="ds-table-stack network-referral-link"><button className="network-text-button" onClick={event=>{event.stopPropagation();open(l);}}>{l.note||'Без примечания'}</button><small>{date(l.created)}</small></div>},
  {key:'direction',label:'Направление',render:l=>l.direction},{key:'destination',label:'Куда ведёт',render:l=>l.destination},
  {key:'clicks',label:'Переходы',width:'minmax(max-content,.6fr)',render:l=>l.clicks??'—'},
  {key:'registrations',label:'Регистрации',render:l=><button className="network-text-button" onClick={event=>{event.stopPropagation();tracked(l);}}>{l.numbers.registered}{l.numbers.deleted>0?' ('+l.numbers.deleted+' удалены)':''}</button>},
  {key:'purchases',label:'Покупки',render:l=><>{l.numbers.purchases} · {money(l.numbers.amount)}</>},
  {key:'conversion',label:'Конверсия',width:'minmax(max-content,.6fr)',render:l=>l.clicks?Math.round(l.numbers.registered/l.clicks*100)+'%':'—'},
  {key:'status',label:'Состояние',render:l=><Shared.Status label={statusFor(l,frozen)} tone={statusFor(l,frozen)==='Работает'?'Success':'Neutral'}/>},
  {key:'action',label:'',width:'144px',className:'ds-table-action',render:l=><ReferralLinkActions onClick={e=>e.stopPropagation()}>
   <CopyButton Shared={Shared} db={db} tone="Ghost" label="Скопировать ссылку" disabled={statusFor(l,frozen)!=='Работает'} onClick={()=>copy(linkUrl(l))}/>
   <Button Shared={Shared} db={db} size="40" tone="Ghost" icon="qr-code-linear" label="QR-код" disabled={statusFor(l,frozen)!=='Работает'} onClick={()=>setQr(l)}/>
   <ActionDropdown Shared={Shared} db={db} label="Действия со ссылкой" items={[
    {label:'Посмотреть статистику',onClick:()=>open(l)},
    ...(!l.base?[
    {label:'Изменить примечание',onClick:()=>setEditNote(l)},{label:l.archived?'Вернуть из архива':'В архив',onClick:()=>update(l.id,{archived:!l.archived})},{label:'Создать похожую',onClick:()=>fresh(l)},
    ]:[]),
   ]}/>
  </ReferralLinkActions>},
 ];
 const targets=editor?linkTargets(editor.direction).filter(target=>!destinationUnavailable[target]):[];
 const productMissing=editor?.step===2&&editor.direction!=='Бизнес'&&!editor.product;
 const destinationMissing=editor?.step>=3&&!targets.includes(editor.destination);
 const canAdvance=!(blocked||frozen||productMissing||destinationMissing);
 const advance=()=>{
  if(!canAdvance)return;
  if(editor.step===4)save();
  else patch({step:editor.step+1});
 };
 const metricItems=[
  ['Ссылок',results.length],
  ['Регистрации',results.reduce((n,l)=>n+l.numbers.registered,0)],
  ['Покупки',money(results.reduce((n,l)=>n+l.numbers.amount,0))],
 ];
 const createButton=<Button {...{Shared,db}} label="Создать ссылку" tone="Primary" size="40" disabled={frozen} onClick={()=>fresh()}/>;
 const period=<Period {...{Shared,db,...range}} options={['all','7','30','custom']} hideLabel={trial}/>;
 const allLinks=<BackButton {...{Shared,db}} label="Все ссылки" onClick={()=>navigate('links')}/>;
 const editorActions=(dismiss=()=>setEditor(null))=>editor&&<>
   <Button {...{Shared,db}} size="40" tone={trial?'Ghost':'Soft'} label="Отмена" onClick={dismiss}/>
   {editor.step>1&&<Button {...{Shared,db}} size="40" label="Назад" onClick={()=>patch({step:editor.step-1})}/>}
   <Button {...{Shared,db}} size="40" tone="Primary" disabled={!canAdvance} label={editor.step===4?'Создать ссылку':'Продолжить'} onClick={advance}/>
  </>;
 const stepLabel=editor&&<p className="network-wizard-step" role={trial?'status':undefined}>Шаг {editor.step} из 4</p>;
 const editorForm=editor&&<form className="network-wizard" onSubmit={event=>{event.preventDefault();advance();}}>
  {trial?<div className="referral-wizard-progress">{stepLabel}<ProgressMeter value={editor.step} max={4} label="Создание ссылки" compact/></div>:stepLabel}
  {editor.step===1&&<ProfileSelect {...{Shared,db}} label="Направление" value={editor.direction} items={directions}
   onChange={direction=>patch({direction,product:'',destination:linkTargets(direction)[0]})}/>}
  {editor.step===2&&(editor.direction==='Бизнес'?(trial
   ?<div className="referral-wizard-message"><h3>Товар или акция</h3><p>Для этого направления товар или акция не нужны.</p></div>
   :<><h3>Товар или акция</h3><p>Для этого направления товар или акция не нужны.</p></>):
   <ProfileSelect {...{Shared,db}} label="Товар или акция" value={catalog.find(product=>product.id===editor.product)?.title}
    items={catalog.map(product=>product.title)} onChange={title=>patch({product:catalog.find(product=>product.title===title)?.id||''})} autoSelectSingle={false}/>)}
  {editor.step===3&&<ProfileSelect {...{Shared,db}} label="Куда ведёт ссылка" value={targets.includes(editor.destination)?editor.destination:''}
   items={targets} onChange={destination=>patch({destination})}/>}
  {editor.step===4&&<>
   <LinkNoteField {...{Shared,db}} value={editor.note} onChange={note=>patch({note})}/>
   <ProfileSelect {...{Shared,db}} label="Язык страницы" value={editor.language==='en'?'English':'Русский'}
    items={['Русский','English']} onChange={language=>patch({language:language==='English'?'en':'ru'})}/>
  </>}
  {!trial&&<div className="network-actions">{editorActions()}</div>}
 </form>;
 const resultUrl=result&&linkUrl(result);
 const createAgain=()=>{setResult(null);setMessage('');fresh();};
 const resultActions=result&&(trial?<>
  <Button Shared={Shared} db={db} size="40" label="Скачать PNG" onClick={async()=>{
   try{await downloadLinkQr(result);}
   catch{setMessage('Не удалось скачать QR-код');}
  }}/>
  <Button Shared={Shared} db={db} size="40" tone="Primary" label="Готово" onClick={()=>{setResult(null);setMessage('');}}/>
 </>:<>
  <Button Shared={Shared} db={db} size="40" label="Скопировать" onClick={()=>copy(resultUrl)}/>
  <Button Shared={Shared} db={db} size="40" label="QR" onClick={()=>setQr(result)}/>
  <Button Shared={Shared} db={db} size="40" label="Поделиться" onClick={()=>share(result)}/>
  <Button Shared={Shared} db={db} size="40" label="Создать ещё" onClick={createAgain}/>
 </>);
 const resultPanel=result&&<section className="network-link-result" ref={wizardContent}>
  {trial?<><LinkQr url={resultUrl}/><div className="referral-result-url">
   <ReferralAddress url={resultUrl}/>
   <ReferralLinkActions>
   <CopyButton Shared={Shared} db={db} tone="Ghost" label="Скопировать ссылку" onClick={()=>copy(resultUrl)}/>
   <Button Shared={Shared} db={db} size="40" tone="Ghost" icon={shareIcon} label="Поделиться ссылкой" onClick={()=>share(result)}/>
   </ReferralLinkActions>
  </div></>:<><h3>Ссылка создана</h3><ReferralAddress url={resultUrl}/></>}
  <p>Ведёт на {result.destination.toLocaleLowerCase('ru')}</p>
  {!trial&&<div className="network-actions">{resultActions}</div>}
 </section>;
 return <div className="network-page referral-builder"><Notice {...{Shared,db,member,navigate}}/>
  {blocked?<Empty title="Ссылки доступны партнёрам"><Button Shared={Shared} db={db} label="Оплатить активность" onClick={()=>navigate('shop','activity')}/></Empty>:<>
   {!['loading','error'].includes(scenario)&&(trial
    ?<PurchaseSummary items={metricItems.map(([label,value])=>({label,value}))}/>
    :<Metrics cellsPerRow={3} items={metricItems}/>)}
   {trial?<TriangleBanner art={linksArt}><h2>Конструктор ссылки</h2>{createButton}</TriangleBanner>
    :<Panel title="Конструктор ссылки" actions={!editor&&!result&&createButton}>{editorForm}{resultPanel}</Panel>}
   {trial&&(editor||result)&&<Dialog {...{Shared,db}} className="referral-builder-dialog" title={editor?'Создать ссылку':'Ссылка создана'}
    onClose={()=>{setEditor(null);setResult(null);setMessage('');}} scrollResetKey={editor?.step} initialFocusTitle notification={message||copyMessage} footer={editor?editorActions:resultActions}>
    {editorForm}{resultPanel}
   </Dialog>}
   <section className="network-stat-block" aria-label="Список ссылок">
    {!trial&&<div className="network-panel-heading referral-builder-heading">
     <h2>Список ссылок</h2>
     {requestedLink?allLinks:period}
    </div>}
    {trial&&requestedLink&&allLinks}
    <CatalogToolbar Shared={Shared} db={db} query={query} onQueryChange={v=>{setQuery(v);setPage(1);}} searchLabel="Найти ссылку"
     chips={direction.map(label=>({label,clear:()=>{setDirection(old=>old.filter(item=>item!==label));setPage(1);}}))}
     onReset={()=>{setDirection([]);setQuery('');setPage(1);}}
     leading={<div className="network-check"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Switch')} value={archive} ariaLabel="Показать архивные" onChange={value=>{setArchive(value);setPage(1);}}/><span>Показать архивные</span></div>}
     actions={<div className="participants-filter-actions referral-filter-actions">{trial&&!requestedLink&&period}<ToolbarFilters Shared={Shared} db={db} label="Фильтры ссылок" value={direction} count={direction.length} onApply={value=>{setDirection(value);setPage(1);}}>{(draft,setDraft)=><FilterChoiceGroup Shared={Shared} db={db} label="Направление" options={directions} selected={draft} onChange={setDraft} initialOpen standalone/>}</ToolbarFilters></div>}/>
    <div className={trial ? "network-report-table-card referral-table-card" : "network-panel referral-table-card"} data-surface="white">
    <Scenario Shared={Shared} db={db} scenario={scenario} onRetry={()=>setScenario('ready')}/>
    {!['loading','error'].includes(scenario)&&(results.length?<><div className="network-table"><DataTable Shared={Shared} layout="records" label="Реферальные ссылки" columns={columns} rows={results.slice((pageCount-1)*size,pageCount*size)} onRowClick={open}/></div>
     <Paging Shared={Shared} db={db} total={results.length} page={pageCount} size={size} setPage={setPage} setSize={setSize} sizes={['10','25','50']}/>
    </>:<Empty title={query||direction.length?'Ссылки не найдены':'Ссылок пока нет'}>{(!!query||direction.length>0)&&<Button Shared={Shared} db={db} size="40" label="Сбросить поиск и фильтры" onClick={()=>{setQuery('');setDirection([]);setPage(1);}}/>}</Empty>)}
    </div>
   </section>
  </>}
  {qr&&<Qr Shared={Shared} db={db} link={qr} onClose={()=>setQr(null)}/>}
  {editNote&&<Dialog Shared={Shared} db={db} title="Примечание к ссылке" onClose={()=>setEditNote(null)} footer={<Button Shared={Shared} db={db} label="Сохранить" tone="Primary" onClick={()=>{if(update(editNote.id,{note:editNote.note.trim()}))setEditNote(null);}}/>}><LinkNoteField {...{Shared,db}} value={editNote.note} onChange={note=>setEditNote({...editNote,note})}/></Dialog>}
  {!(trial&&(editor||result))&&<><CopyToast message={copyMessage}/>{message&&<p className="network-feedback" role="status">{message}</p>}</>}
 </div>;
}

function Trend({rows,group='Дни',dayFor=sourceOf,label='Регистрации'}){
 const groups=rows.reduce((map,r)=>{
  const date=dayFor(r);if(!date)return map;
  const value=new Date(date+'T12:00:00');
  if(group==='Недели')value.setDate(value.getDate()-(value.getDay()+6)%7);
  if(group==='Месяцы')value.setDate(1);
  const key=localDayKey(value);
  map[key]=(map[key]||0)+1;
  return map;
 },{});
 const data=Object.entries(groups).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>({date:Date.parse(key+'T12:00:00'),label:date(key),value}));
 const shortDate=value=>new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit'}).format(value);
 if(!data.length)return <p className="network-trend-empty">Нет событий за выбранный период</p>;
 return <div className="network-chart" role="img" aria-label={label+': '+data.map(row=>row.label+' — '+row.value).join(', ')}><ResponsiveContainer width="100%" height={200}><AreaChart data={data}>
  <CartesianGrid vertical={false} stroke="var(--lab-line)"/><XAxis dataKey="date" type="number" scale="time" domain={['dataMin','dataMax']} tickCount={4} tickFormatter={shortDate}/><YAxis width={30} allowDecimals={false}/><Tooltip labelFormatter={value=>date(localDayKey(value))} formatter={value=>[value,label]}/><Area dataKey="value" type="monotone" strokeWidth={2} stroke="var(--lab-link)" fill="var(--lab-accent-soft)" isAnimationActive={false}/>
 </AreaChart></ResponsiveContainer></div>;
}
function linkMetrics(rows,bounds=['','']){
 const selected=rows.filter(r=>rangeContains(sourceOf(r)||r.invitedOn,bounds));
 const registered=selected.filter(r=>sourceOf(r));
 const purchases=rows.filter(r=>rangeContains(paidDay(r),bounds)).reduce((sum,r)=>sum+(r.purchases??1),0);
 return [null,registered.length,null,purchases,selected.filter(r=>r.state==='client').length,countPartners(selected),selected.filter(r=>r.pack).length,selected.filter(r=>r.state==='expired').length];
}
const metricLabels=['Переходы','Регистрации','Конверсия','Покупки','Стали клиентами','Стали партнёрами','Получили статус','Удалены без оплаты'];
const lineEvents=[
 ['Приглашения',r=>r.invitedOn],['Регистрации',sourceOf],['Заполняют данные',r=>r.state==='filling'&&r.invitedOn],['Ждут оплаты',r=>r.state==='registered'&&sourceOf(r)],
 ['Первые покупки',r=>r.placedAt?localDayKey(r.placedAt):r.firstPurchaseDay],['Стали клиентами',r=>r.state==='client'&&(r.placedAt?localDayKey(r.placedAt):r.firstPurchaseDay)],
 ['Стали партнёрами',r=>r.state==='partner'&&sourceOf(r)],['Получили статус',r=>r.pack&&sourceOf(r)],['Без статуса',r=>r.state==='partner'&&!r.pack&&sourceOf(r)],
 ['Повысили статус',r=>r.upgradedOn],['Получили ранг',r=>r.rankOn],['Закрыли шаг',r=>r.stepOn],['Вошли в льготное окно',r=>r.graceOn],['Возобновили активность',r=>r.resumedOn],
 ['Заморожены',r=>r.frozenOn],['Деактивированы',r=>r.deactivatedOn],['Удалены без оплаты',r=>r.deletedOn],
];
const paidDay=r=>r.placedAt?localDayKey(r.placedAt):r.firstPurchaseDay;

function ReportSummary({items,cellsPerRow}){
 return <PurchaseSummary items={items.map(([label,value,detail])=>({label,value,detail}))} columns={cellsPerRow??Math.min(items.length,4)}/>;
}

function ReportSection({title,children,actions}){
 return <section className="network-report-section">{(title||actions)&&<div className="network-panel-heading">{title&&<h2>{title}</h2>}{actions}</div>}{children}</section>;
}

export function NetworkStats({Shared,db,member='partner',navigate,intent='',invitationRecords=[]}){
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const Summary=gumloop?ReportSummary:Metrics;
 const Section=gumloop?ReportSection:Panel;
 const [scenario,setScenario]=useState(()=>readScenario('statisticsScenario'));
 const [scope,setScope]=useState('all'),[group,setGroup]=useState('Дни'),[state,setState]=useState('');
 const startTab=['first','tree','volume'].includes(intent)?intent:'links';
 const [tab,setTab]=useState(startTab);
 useEffect(()=>{setTab(startTab);},[intent,startTab]);
 const range=usePeriod(invitationRecords.length?localDayKey(Date.now()):snapshot);
 const previous=periodBefore(range.bounds);
 const all=allRows(invitationRecords);
 const people=all.filter(r=>scope==='all'||(r.sponsor?.path||'')===scope);
 const now=people.filter(r=>rangeContains(sourceOf(r)||r.invitedOn,range.bounds));
 const nowMetrics=linkMetrics(people,range.bounds),priorMetrics=linkMetrics(people,previous);
 const links=[...readLinks(),{id:'email',note:'Приглашение по email'}].map(l=>({...l,numbers:referralNumbers(l,people,range.bounds)}));
 const active=intent.startsWith('link:')?links.find(l=>l.id===intent.slice(5)):null;
 const options=[...new Map(directoryCells.filter(c=>c.own).map(c=>[c.path,c])).values()];
 const structural=[...directoryCells,...people.filter(r=>r.stage==='placed')].filter(r=>r.path&&r.path.startsWith(scope==='all'?'':scope));
 const bill=people.filter(r=>rangeContains(paidDay(r),range.bounds));
 const billPrevious=people.filter(r=>rangeContains(paidDay(r),previous));
 const amount=rows=>rows.reduce((total,r)=>total+(r.purchaseSum||0),0);
 const count=(key,rows=people)=>rows.filter(r=>inFunnel(r,key)).length;
 const buckets=Object.entries(people.reduce((data,row)=>row.country?{...data,[row.country]:(data[row.country]||0)+1}:data,{}));
 const scopeLabel=options.find(c=>c.path===scope)?.login;
 const directStatus=(rows)=>[
  ...funnel.filter(([key])=>!['all','attention'].includes(key)).map(([key,label])=>({key,label,value:count(key,rows)})),
  ...['filling','inheritance'].map(key=>({key,label:invitationStates[key],value:rows.filter(r=>r.state===key).length})),
 ];
 const rowsForLink=active?people.filter(r=>sourceKey(r)===active.id):[];
 const SectionHeading=gumloop&&!active?'h2':'h3';
 const controls=<div className="network-controls"><NetworkSelect {...{Shared,db}} label="Ячейка" hideLabel={gumloop} value={scope} options={[[ 'all','Все мои ячейки' ],['','Основная ячейка'],...options.filter(c=>c.path).map(c=>[c.path,c.login])]} onChange={setScope}/>
  <Period {...{Shared,db,...range}} hideLabel={gumloop} options={['7','30','90','month','custom','all']}/><NetworkSelect {...{Shared,db}} label="Детализация" hideLabel={gumloop} value={group} options={['Дни','Недели','Месяцы'].map(value=>[value,value])} onChange={setGroup}/></div>;
 const tabs={label:'Блок статистики',idPrefix:'stats-tab-',panelId:'stats-content',items:[['links','Ссылки'],['first','Первая линия'],['tree','Вся структура'],['volume','Объём']].map(([value,label])=>({value,label})),value:tab,onChange:value=>{setTab(value);navigate('statistics',value==='links'?'':value);}};
 const ready=!['loading','error','empty'].includes(scenario);
 return <div className="network-page network-statistics-page"><Notice {...{Shared,db,member,navigate}}/>
  {gumloop?<CatalogToolbar {...{Shared,db}} {...(ready?tabs:{})} actions={controls}/>:controls}
  <Scenario Shared={Shared} db={db} scenario={scenario} onRetry={()=>setScenario('ready')}/>
  {scenario==='empty'?<Empty title="Статистика появится после первых приглашений"/>:ready&&<>
   {!gumloop&&<div className="network-tabs"><SegmentedTabs surface="page" {...tabs}/></div>}
   <div id="stats-content" className="network-stat-block" role="tabpanel" aria-labelledby={'stats-tab-'+tab}>
   {tab==='links'&&<Section title={active?active.note||'Ссылка':gumloop?undefined:'Ссылки'} actions={active&&<Button Shared={Shared} db={db} label="Ко всем ссылкам" onClick={()=>navigate('statistics')}/>}>
    {active?<>
     <Summary items={[[ 'Регистрации за период',active.numbers.registered ],['Покупки',money(active.numbers.amount)],...(active.id==='email'?[[ 'Отправлено приглашений',active.numbers.sent ]]:[])]}/>
     <h3>Регистрации за выбранный период</h3>
     <Trend rows={rowsForLink.filter(r=>rangeContains(sourceOf(r),range.bounds))} group={group}/>
     <h3>Воронка за всё время</h3><Summary items={metricLabels.map((label,i)=>[label,linkMetrics(rowsForLink)[i]??'—'])}/>
     <SectionHeading>Текущие статусы приглашённых</SectionHeading><Summary items={directStatus(rowsForLink).map(r=>[r.label,r.value])}/>
     {rowsForLink.some(r=>r.country)&&<><h3>Страны</h3><Facts rows={[...new Set(rowsForLink.map(r=>r.country).filter(Boolean))].map(country=>[country,rowsForLink.filter(r=>r.country===country).length])}/></>}<Button Shared={Shared} db={db} label="Открыть в разделе «Ваши ссылки»" onClick={()=>navigate('links','link:'+active.id)}/>
    </>:<>
     <Summary cellsPerRow={4} items={metricLabels.map((label,i)=>[label,nowMetrics[i]??'—',compare(nowMetrics[i],priorMetrics[i])])}/>
     <SectionHeading>Регистрации за выбранный период</SectionHeading><Trend rows={now} group={group}/>
     <SectionHeading>По источникам приглашений</SectionHeading>
     <div className="network-table"><DataTable Shared={Shared} layout="records" label="Статистика ссылок" rows={links} onRowClick={row=>navigate('statistics','link:'+row.id)} columns={[
      {key:'source',label:'Источник',render:l=><button className="network-text-button" onClick={()=>navigate('statistics','link:'+l.id)}>{l.note||'Без примечания'}</button>},
      {key:'clicks',label:'Переходы',render:()=> '—'},{key:'sent',label:'Отправлено приглашений',render:l=>l.id==='email'?l.numbers.sent:'—'},
      {key:'registrations',label:'Регистрации',render:l=>l.numbers.registered},{key:'purchases',label:'Покупки',render:l=>l.numbers.purchases},
     ]}/></div>
    </>}
   </Section>}
   {tab==='first'&&<Section title={gumloop?undefined:"Первая линия"}>
    <SectionHeading>Регистрации за выбранный период</SectionHeading>
    <Trend rows={now} group={group}/>
    <Disclosure variant="card" summary="Все события за период"><Summary items={lineEvents.map(([label,when])=>{const value=people.filter(r=>rangeContains(when(r),range.bounds)).length,prior=people.filter(r=>rangeContains(when(r),previous)).length;return [label,value,compare(value,prior)];})}/></Disclosure>
    <SectionHeading>Конверсия за всё время</SectionHeading><Summary items={[['Приглашены',people.length],['Стали партнёрами',countPartners(people)],['Со статусом',people.filter(r=>r.pack).length]]}/>
    <SectionHeading>Текущие статусы приглашённых</SectionHeading><div className="network-actions">{directStatus(people).map(r=><Button Shared={Shared} db={db} key={r.key} size="40" label={r.label+' · '+r.value} onClick={()=>navigate('invitations',(funnel.some(([key])=>key===r.key)?'stage:':'state:')+r.key)}/>)}</div>
   </Section>}
   {tab==='tree'&&<Section title={gumloop?undefined:"Вся структура"}>
    {scopeLabel&&<p>Ячейка {scopeLabel}</p>}<Summary items={['L','R'].map((side,index)=>[index?'Правая нога':'Левая нога',structural.filter(r=>r.path[(scope==='all'?'':scope).length]===side).length])}/>
    <SectionHeading>Прирост и источники</SectionHeading><Summary items={['base','shop','email'].map((key,i)=>[['Партнёрская ссылка','Магазин','Email'][i],now.filter(r=>sourceKey(r)===key).length])}/>
    <Trend rows={now} group={group} label="Прирост"/>
    <NetworkSelect {...{Shared,db}} label="Состояния ниже первой линии" value={state} options={[[ '','Все' ],...Object.entries(invitationStates)]} onChange={setState}/>
    <Summary items={[['Выбранное состояние',structural.filter(r=>r.path.length>1&&(!state||r.state===state)).length],['Деактивированные',structural.filter(r=>r.state==='deactivated').length],['Серые ячейки',structural.filter(r=>['frozen','blocked','inactive'].includes(r.state)).length]]}/>
   </Section>}
   {tab==='volume'&&<Section title={gumloop?undefined:"Объём"}>
    <Summary items={[['Покупки первой линии',money(amount(bill)),compare(amount(bill),amount(billPrevious))],['Возвраты',money(-bill.reduce((sum,r)=>sum+(r.refund||0),0))],['Покупки через магазин',money(amount(bill.filter(r=>sourceKey(r)==='shop')))],['Покупки по другим ссылкам',money(amount(bill.filter(r=>sourceKey(r)!=='shop')))]]}/>
    <SectionHeading>Участники с покупкой за период</SectionHeading><Trend rows={bill} dayFor={paidDay} group={group} label="Участники с покупкой"/>
    <SectionHeading>Баллы в ноги</SectionHeading><Summary items={['L','R'].map((side,index)=>[index?'Правая нога':'Левая нога',structural.filter(r=>r.path[(scope==='all'?'':scope).length]===side).reduce((sum,r)=>sum+(r.points?.[index]||0),0)+' BV'])}/>
   </Section>}
   </div>
  </>}
 </div>;
}

const ratingTabs=[
 ['invites','Личные приглашения'],['career','Карьерный рост'],['sales','Личные продажи'],['loss','Кого теряем'],
];
const lossFilters={'Льготное окно':r=>r.state==='grace','Заморожены':r=>r.state==='frozen','Активность заканчивается':r=>r.attention?.includes(5),'Не покупают':r=>r.purchases===0,'Потеряны за период':r=>r.state==='deactivated'};

export function KeyPartners({Shared,db,member='partner',navigate,intent='',invitationRecords=[]}){
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const [scenario,setScenario]=useState(()=>readScenario('keyPartnersScenario'));
 const range=usePeriod(invitationRecords.length?localDayKey(Date.now()):snapshot);
 const [scope,setScope]=useState('all'),[tab,setTab]=useState(()=>ratingTabs.some(([key])=>key===intent)?intent:'invites'),[loss,setLoss]=useState(''),[query,setQuery]=useState(''),[statuses,setStatuses]=useState([]),[page,setPage]=useState(1),[size,setSize]=useState(10),[person,setPerson]=useState(null);
 const allTreeCells=[...directoryCells,...placedCells(invitationRecords)];
 const all=allTreeCells.filter(r=>r.path&&!r.own);
 const ranged=r=>rangeContains(sourceOf(r),range.bounds);
 const score=r=>tab==='sales'?rangeContains(paidDay(r),range.bounds)?r.purchaseSum||0:0:tab==='career'?ranged(r)?r.rank||0:0:ranged(r)?r.invited||0:0;
 const rows=all.filter(r=>(scope==='all'||r.personal)&&(!statuses.length||statuses.includes(invitationStates[r.state]))&&(!loss||tab!=='loss'||lossFilters[loss](r))&&(tab!=='loss'||Object.values(lossFilters).some(check=>check(r)))&&(!query||[r.name,r.login].join(' ').toLowerCase().includes(query.trim().toLowerCase())))
  .sort((a,b)=>score(b)-score(a)).map((r,i)=>({...r,place:i+1}));
 const pageCount=Math.min(page,Math.max(1,Math.ceil(rows.length/size)));
 const personIndex=person?rows.findIndex(row=>row.login===person.login):-1;
 const nextPerson=direction=>{const next=rows[personIndex+direction];if(personIndex>=0&&next)setPerson(next);};
 const openTree=r=>navigate('genealogy','participant:'+r.path);
 const columns=[
  {key:'place',label:'Место',width:'minmax(52px,.4fr)',render:r=>r.place},
  {key:'member',label:'Участник',width:'minmax(155px,1.2fr)',render:r=><button className="network-person network-text-button" onClick={()=>setPerson(r)}><MemberAvatar cell={r} Shared={Shared}/>{r.personal&&r.name?r.name:r.login}</button>},
  {key:'leg',label:'Нога · уровень',render:r=>(r.path.startsWith('L')?'Левая':'Правая')+' · '+r.path.length},
  {key:'status',label:'Статус',render:r=><MemberStatus Shared={Shared} invitation state={r.state}/>},
  {key:'rank',label:'Ранг',width:'minmax(90px,.8fr)',render:r=><MemberRank rank={r.rank}/>},
  ...(tab==='loss'?[{key:'cause',label:'Причина',render:r=>Object.keys(lossFilters).find(key=>lossFilters[key](r))},{key:'time',label:'Срок',render:r=>r.deadline||'—'}]:tab==='sales'?[
   {key:'sales',label:'Личные покупки',render:r=>money(score(r))},{key:'orders',label:'Заказы',render:r=>rangeContains(paidDay(r),range.bounds)?r.purchases??'—':'—'},
  ]:tab==='career'?[
   {key:'growth',label:'Рост ранга',render:r=>r.rankBefore!=null?<>{r.rankBefore} → {r.rank}</>:'—'},{key:'date',label:'Дата ранга',render:r=>date(r.rankOn)},
   {key:'target',label:'Норматив',render:r=>r.targetMet==null?'—':r.targetMet?'Выполнен':'Не выполнен'},{key:'steps',label:'Шаги',render:r=>r.steps??'—'},
  ]:[
   {key:'steps',label:'Шаги',render:r=>ranged(r)?r.steps??'—':'—'},{key:'growth',label:'Рост ног',render:r=>r.legGrowth||'—'},
   {key:'invited',label:'Пригласил за период',render:r=>ranged(r)?r.invited??'—':'—'},{key:'total',label:'Всего пригласил',render:r=>r.invited??'—'},
   {key:'totalSales',label:'Личные покупки',render:r=>r.purchaseSum==null?'—':money(r.purchaseSum)},
  ]),
  {key:'action',label:'',width:'48px',className:'ds-table-action',render:r=><span onClick={e=>e.stopPropagation()}><ActionDropdown Shared={Shared} db={db} label={'Действия '+r.login} items={[
   {label:'Открыть карточку',onClick:()=>setPerson(r)},{label:'Показать в дереве',onClick:()=>openTree(r)},
   r.personal&&r.email&&{label:'Написать',onClick:()=>window.location.assign('mailto:'+r.email)},
   r.personal&&r.phone&&{label:'Позвонить',onClick:()=>window.location.assign(phoneLink(r.phone))},
   r.personal&&r.email&&(r.attention?.length||0)>0&&{label:'Напомнить',onClick:()=>navigate('invitations',r.id||r.login)},
  ]}/></span>},
 ];
 const period=<Period {...{Shared,db,...range}} hideLabel={gumloop} options={['7','30','90','month','last-month','year','365','custom']}/>;
 const scopeControl=<NetworkSelect {...{Shared,db}} label="Охват" hideLabel={gumloop} value={scope} options={[[ 'all','Вся структура' ],['personal','Лично приглашённые']]} onChange={value=>{setScope(value);setPage(1);}}/>;
 const toolbar=<CatalogToolbar Shared={Shared} db={db} query={query} onQueryChange={v=>{setQuery(v);setPage(1);}} searchLabel="Найти партнёра"
  leading={<div className="network-tabs"><SegmentedTabs surface="page" label="Рейтинги партнёров" idPrefix="ranking-tab-" panelId="ranking-content" value={tab} onChange={value=>{setTab(value);setPage(1);}} items={ratingTabs.map(([value,label])=>({value,label}))}/></div>}
  chips={statuses.map(label=>({label,clear:()=>{setStatuses(old=>old.filter(item=>item!==label));setPage(1);}}))}
  onReset={()=>{setStatuses([]);setQuery('');setPage(1);}}
  actions={<div className="network-ranking-filter-row">{gumloop&&<>{period}{scopeControl}</>}<div className="participants-filter-actions"><ToolbarFilters Shared={Shared} db={db} label="Фильтры рейтинга" value={statuses} count={statuses.length} onApply={v=>{setStatuses(v);setPage(1);}}>{(draft,setDraft)=><FilterChoiceGroup Shared={Shared} db={db} label="Статус" options={Object.values(invitationStates)} selected={draft} onChange={setDraft} initialOpen standalone/>}</ToolbarFilters></div></div>}/>;
 const summaryItems=[['Партнёров в рейтинге',rows.length],['Лично приглашённые',rows.filter(r=>r.personal).length],['Покупки за период',money(rows.filter(r=>rangeContains(paidDay(r),range.bounds)).reduce((sum,r)=>sum+(r.purchaseSum||0),0))]];
 const table=<><div className="network-table"><DataTable Shared={Shared} layout="records" label="Рейтинг партнёров" rows={rows.slice((pageCount-1)*size,pageCount*size)} columns={columns} rowKey={r=>r.id||r.login} onRowClick={setPerson}/></div>
  <Paging Shared={Shared} db={db} total={rows.length} page={pageCount} size={size} setPage={setPage} setSize={setSize}/></>;
 const showRanking=!['loading','error','empty'].includes(scenario);
 const content=<div id="ranking-content" className="network-stat-block" role="tabpanel" aria-labelledby={'ranking-tab-'+tab}>
  {tab==='loss'&&<div className="network-actions">{Object.keys(lossFilters).map(item=><Button Shared={Shared} db={db} key={item} size="40" pressed={loss===item} label={item} onClick={()=>{setLoss(loss===item?'':item);setPage(1);}}/>)}</div>}
  <Scenario Shared={Shared} db={db} scenario={scenario} onRetry={()=>setScenario('ready')}/>
  {!['loading','error'].includes(scenario)&&(scenario==='empty'||!rows.length?<Empty title={query?'Партнёры не найдены':'Нет партнёров по этим условиям'}>{(!!query||!!loss||statuses.length>0)&&<Button Shared={Shared} db={db} size="40" label="Сбросить поиск и фильтры" onClick={()=>{setQuery('');setStatuses([]);setLoss('');setPage(1);}}/>}</Empty>:gumloop?<div className="network-report-table-card">{table}</div>:<><Metrics items={summaryItems}/>{table}</>)}
 </div>;
 return <div className="network-page network-ranking-page"><Notice {...{Shared,db,member,navigate}}/>
  {gumloop?<>{showRanking&&<ReportSummary items={summaryItems}/>}{toolbar}{content}</>:<Panel title="Рейтинги партнёров" actions={period}>{scopeControl}{toolbar}{content}</Panel>}
  {person&&<ParticipantDetails cell={person.personal?person:{...person,name:''}} cells={allTreeCells} Shared={Shared} db={db} photo={person.personal?person.photo:undefined} onClose={()=>setPerson(null)}
    onSwipe={nextPerson} scrollResetKey={person.login} navigation={{label:'Навигация по партнёрам',previous:{label:'Предыдущий партнёр',onClick:()=>nextPerson(-1),disabled:personIndex<=0},next:{label:'Следующий партнёр',onClick:()=>nextPerson(1),disabled:personIndex<0||personIndex===rows.length-1}}}
    onNavigate={path=>navigate('genealogy','participant:'+path)}/>}

 </div>;
}

const uplineStates={
 company:{name:'Компания Virena',icon:'shop',description:'По вопросам регистрации и работы в кабинете обратитесь в поддержку.'},
 unavailable:{name:'Спонсор недоступен',icon:'headphones-round',description:'Связаться со спонсором сейчас невозможно. Обратитесь в поддержку, если вам нужна помощь.'},
 anonymous:{name:'Данные спонсора скрыты',icon:'shield',description:'Контакты спонсора недоступны. По вопросам работы в кабинете можно обратиться в поддержку.'},
 inheritance:{name:ownerSponsor.name,icon:'document',status:'Оформляется наследство',description:'Контакты временно недоступны на время оформления наследства.'},
 lower:{name:'Ваша основная ячейка',icon:'layers-minimalistic',description:'Спонсор этой ячейки — ваша основная ячейка.'},
};
const sponsorContacts=[
 ['Телефон',ownerSponsor.phone,phoneLink(ownerSponsor.phone)],
 ['Email','maria.k@example.com','mailto:maria.k@example.com'],
 ['Telegram','@maria_k','https://t.me/maria_k'],
 ['Социальный профиль','maria-k.example.com','https://maria-k.example.com'],
];

export function Upline({Shared,db,navigate,intent='',lowerCell,onOpenMainCell,icon}){
 const requested=intent||readScenario('uplineScenario');
 const scenario=requested==='ready'&&lowerCell?'lower':requested;
 const state=Object.hasOwn(uplineStates,scenario)?uplineStates[scenario]:null;
 const lower=scenario==='lower';
 const {message,copy}=useCopyFeedback();
 return <section className="network-panel upline-card" data-surface="white">
  <h2>Ваш спонсор</h2>
  <div className="network-upline">
   {state?<span className="upline-symbol" aria-hidden="true">{icon(state.icon)}</span>:
    <MemberAvatar cell={{name:ownerSponsor.name,personal:true}} photo={ownerSponsor.photo} Shared={Shared} size={56}/>}
   <div className="upline-identity">
    <h3>{state?.name||ownerSponsor.name}</h3>
    {state?.status&&<Shared.Status label={state.status}/>}
    {!state&&<MemberRank rank={3}/>}
   </div>
  </div>
  {state?<div className="upline-status">
   <p>{state.description}</p>
   <Button {...{Shared,db}} size="40" label={lower?'Перейти в основную ячейку':'Обратиться в поддержку'} onClick={lower?onOpenMainCell:()=>navigate('support')}/>
  </div>:<dl className="upline-contacts">
   {sponsorContacts.map(([label,value,href])=><div key={label}>
    <dt>{label}</dt>
    <dd><a href={href}>{value}</a><CopyButton {...{Shared,db}} tone="Ghost"
     label={`Скопировать: ${label}`} onClick={()=>copy(value)}/></dd>
   </div>)}
  </dl>}
  <CopyToast message={message}/>
 </section>;
}
