import Disclosure from '../../ds/Disclosure.jsx';
import {InlineCopyButton} from '../../ds/CopyAction.jsx';
import {copyIcon} from '../../ds/linkActions.js';
import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {SegmentedTabs} from '../../ds/SegmentedTabs.jsx';
import Button from './CabinetButton.jsx';
import Facts,{FactRow} from './Facts.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import TreeMemberNode from './TreeMemberNode.jsx';
import {genealogyCells,legLabel} from './genealogyData.js';
import MemberOwnBadge from './MemberOwnBadge.jsx';
import MemberPackage from './MemberPackage.jsx';
import MemberRank from './MemberRank.jsx';
import {CompactRankProgress,RankLegConditions} from './CareerDetails.jsx';
import {getTriangleSlots,useTriangleCells,triangleStates,triangleLoginError} from './triangleCells.js';
import TreeMemberState from './TreeMemberState.jsx';
import {projectTriangleTree,triangleTreePath,triangleActivity} from './triangleTree.js';
import TriangleBanner from './TriangleBanner.jsx';
import {formatMoney as euros} from '../../numberFormat.js';
import './triangle.css';

const eligible=cell=>['partner','partner-no-package','grace'].includes(cell.state);

export default function Triangle({Shared,db,photo,navigate,placementSides,onPlacementChange,onCellSelect}){
 const triangle=useTriangleCells();
 const placementSide=placementSides['']||'L';
 const {slots,cells,active,select,open,notice,scenario}=triangle;
 const [focused,setFocused]=useState(null);
 const [modal,setModal]=useState(null);
 const [login,setLogin]=useState('');
 const [error,setError]=useState('');
 const [feedback,setFeedback]=useState('');
 const [recovered,setRecovered]=useState(false);
 const diagram=useRef(null);
 const [branches,setBranches]=useState([]);
 useEffect(()=>{
  const board=diagram.current;
  if(!board)return;
  const nodes=[...board.querySelectorAll('[data-position]')];
  const measure=()=>{
   const bounds=board.getBoundingClientRect();
   const main=nodes[0].getBoundingClientRect();
   setBranches(nodes.slice(1).map((node,index)=>{
    const left=index===0;
    const target=node.getBoundingClientRect();
    const x=(left?main.left:main.right)-bounds.left;
    const y=main.top+main.height*.52-bounds.top;
    const end=target.left+target.width/2-bounds.left;
    const bottom=target.top-bounds.top;
    const direction=left?-1:1;
    const corner=Math.min(24,Math.abs(end-x),Math.max(0,bottom-y));
    return `M ${x} ${y} H ${end-direction*corner} Q ${end} ${y} ${end} ${y+corner} V ${bottom}`;
   }));
  };
  const resize=new ResizeObserver(measure);
  [board,...nodes].forEach(node=>resize.observe(node));
  measure();
  return ()=>resize.disconnect();
 },[scenario,recovered]);
 useEffect(()=>{
  if(!feedback)return;
  const timer=setTimeout(()=>setFeedback(''),3800);
  return ()=>clearTimeout(timer);
 },[feedback]);
 const loginProblem=login.trim()||error==='Укажите логин'?triangleLoginError(login.trim(),slots):'';
 const selected=slots.find(slot=>slot.role===focused)||active;
 const counts=selected.id?projectTriangleTree({...triangle,active:selected},genealogyCells,getTriangleSlots(scenario))[0]?.counts:undefined;
 const side=placementSides[triangleTreePath(selected)]||(selected.role==='right'?'R':'L');
 const available=slots.slice(1).filter(slot=>!slot.id&&!slot.unavailable);
 const noLower=cells.length===1;
 const withDeadline=cells.filter(cell=>cell.days!=null).sort((a,b)=>a.days-b.days);
 const earliest=withDeadline[0];
 const lower=cells.filter(cell=>!cell.isMain);
 const total=key=>cells.reduce((sum,cell)=>sum+(cell[key]||0),0);
 const totalVzr=index=>lower.reduce((sum,cell)=>sum+(cell.vzr?.[index]||0),0);
 const group=name=>db.components.find(component=>component.name===name);
 const button=props=><Button Shared={Shared} db={db} {...props}/>;
 const close=()=>{setModal(null);setError('');};
 const show=(kind,slot)=>{setModal({kind,slot});setError('');setLogin('');};
 const switchTo=(cell,page,intent)=>{
  setFeedback('');
  if(!select(cell.id)){setFeedback('Не удалось перейти в ячейку. Повторите попытку.');return;}
  onCellSelect(triangleTreePath(cell));
  setFocused(null);
  if(page) navigate(page,intent);
 };
 const copy=async value=>{
  try{await navigator.clipboard.writeText(value);setFeedback('ID скопирован');}
  catch{setFeedback('Не удалось скопировать ID. Повторите попытку.');}
 };
 const status=cell=>{
  const definition=triangleStates[cell.state];
  return <Shared.Status tone={definition.tone} label={definition.label}/>;
 };
 const submitOpen=()=>{
  const failure=open(modal.slot,login.trim());
  if(failure){setError(failure);return;}
  setFocused(slots.find(slot=>slot.position===modal.slot)?.role);
  close();
  setFeedback(`Ячейка ${login.trim()} открыта`);
 };
 const takePlace=slot=>show('open',slot.position);
 const occupiedText=slot=>`${slot.displaced?'Место заняли:':'Другой участник:'} ${slot.login}`;
 const announce=feedback||notice;
 const hasRank=['partner','partner-no-package','grace','frozen','deactivated'].includes(selected.state);
 const availableTotal=total('available');

 if(scenario==='error'&&!recovered){
  return <CabinetErrorState Shared={Shared} db={db} title="Не удалось загрузить треугольник" description="Попробуйте обновить данные." label="Обновить" onRetry={()=>setRecovered(true)}/>;
 }
 return <section className="triangle" aria-label="Треугольник">
   <section className="triangle-panel triangle-overview tree-dot-canvas" aria-label="Схема ячеек">
    <div ref={diagram} className="triangle-diagram genealogy genealogy-viewport">
     <svg className="genealogy-links" aria-hidden="true">{branches.map((path,index)=>{const branch=index===0?'L':'R';return <path key={branch} data-branch={branch} className={branch===placementSide?'is-placement-selected':undefined} d={path}/>;})}</svg>
     {slots.map(slot=>{
      const viewed=slot.role===selected.role;
      const current=slot.id===active.id;
      const leg=slot.isMain?'Основная ячейка':legLabel(slot.role==='left'?'L':'R');
      const ownerLabel=slot.id?(current?'Кабинет открыт':'Ваша ячейка'):slot.unavailable?'Другой участник':'';
      const inspectionLabel=[`Посмотреть: ${leg}`,slot.login||'Свободное место',ownerLabel,slot.id&&triangleStates[slot.state].label].filter(Boolean).join(' · ');
      const inspect=()=>setFocused(slot.role);
      return <div key={slot.role} className={`triangle-node genealogy-node node-mini state-${slot.state||'vacant'}`}
       data-position={slot.role} data-selected={viewed} data-owner={slot.id?'own':slot.unavailable?'other':undefined}>
       {slot.id||slot.unavailable?<>
        <TreeMemberNode photo={slot.isMain?photo:undefined} cell={slot} Shared={Shared} title={<>{slot.login}{slot.rank>0&&<MemberRank rank={slot.rank}/>}</>} tooltip={slot.login} subtitle={leg} pressed={viewed}
         label={inspectionLabel} onClick={inspect}/>
        <div className="triangle-node-actions">
         {slot.id?<div className="triangle-node-meta"><MemberOwnBadge/>{current&&<Shared.Status tone="Info" label="Кабинет открыт"/>}{status(slot)}</div>:
          <Shared.Status tone="Neutral" label={slot.displaced?'Место заняли':'Другой участник'}/>}
        </div>
       </>:<button type="button" className="genealogy-vacant" aria-label={inspectionLabel} aria-pressed={viewed} onClick={inspect}>
        <small>{leg}</small>
        <strong>Свободное место</strong>
       </button>}
      </div>;
     })}
    </div>
    <p className="triangle-placement-caption"><span aria-hidden="true"/>Новые приглашённые основной ячейки · {legLabel(placementSide).toLowerCase()}</p>
   </section>
  <section className="triangle-panel triangle-details">
   <div className="triangle-cell-tabs">
    <SegmentedTabs items={slots.map(cell=>({value:cell.role,label:cell.position}))}
     label="Просмотр ячейки" idPrefix="triangle-tab-" panelId="triangle-cell-panel" value={selected.role} onChange={setFocused}/>
    {selected.id!==active.id&&<span className="triangle-open-cell">Открытый кабинет · {active.login}</span>}
   </div>
   <div id="triangle-cell-panel" className="triangle-cell-panel" role="tabpanel" aria-labelledby={'triangle-tab-'+selected.role}>
   {selected.id?<>
   <header className="triangle-detail-head">
    <div className="participant-identity triangle-person"><MemberAvatar photo={selected.isMain?photo:undefined} cell={selected} Shared={Shared} size={48}/><div><p>{selected.position}</p><h2>{selected.login}</h2>
     <InlineCopyButton Shared={Shared} className="pd-inline-id triangle-copy-id" label={`Скопировать ID ${selected.id}`} onClick={()=>copy(selected.id)} icon={<span aria-hidden="true"><Shared.Icon name={copyIcon}/></span>}>{selected.id}</InlineCopyButton>
    </div></div>
    <div className="triangle-detail-actions">{status(selected)}{selected.pack&&selected.state!=='partner-no-package'&&<MemberPackage pack={selected.pack}/>}
     {selected.days!=null&&<TreeMemberState Shared={Shared} cell={triangleActivity(selected)}/>}
     {selected.id!==active.id&&button({label:'Открыть кабинет этой ячейки',tone:'Soft',onClick:()=>switchTo(selected,'overview')})}
    </div>
   </header>
   {triangleStates[selected.state].attention&&<div className="triangle-attention">
    <div><strong>Требует внимания</strong><p>{triangleStates[selected.state].attention}</p></div>
    {button({label:triangleStates[selected.state].action,tone:selected.state==='frozen'?'Primary':'Soft',onClick:()=>switchTo(selected,triangleStates[selected.state].page,triangleStates[selected.state].intent)})}
   </div>}
   <div className="triangle-detail-grid">
    <section className="triangle-placement-section">
     {eligible(selected)?<TreeLegMetrics db={db} points={selected.legs} counts={counts} unit="BV" valueLabel="Остаток" showStrength compactStrength
      className="own-card-legs" placementSide={side} onSelect={next=>{if(next!==side)setModal({kind:'placement',cell:selected,side:next});}}
      group={{className:'genealogy own-card-placement triangle-placement',label:'Куда направлять новых приглашённых?',
       description:<p>Выбор действует только для приглашений из ячейки <strong>{selected.login}</strong>.</p>}}/>
     :<TreeLegMetrics points={selected.legs} counts={counts} unit="BV" valueLabel="Остаток" showStrength={selected.state!=='frozen'} compactStrength/>}
    </section>
    <div className="triangle-data-content">
    <Disclosure variant="card" className="triangle-data-section" summary="Команда"><Facts className="triangle-metrics" rows={[
     ['Лично приглашённых',selected.team[0]],['Из них партнёров',selected.team[1]],['Регистраций по ссылкам за 30 дн.',selected.team[2]],
    ]}/>
     {selected.structure&&<section aria-label="Условие по ногам">
      <p>Условие по ногам</p>
      <RankLegConditions legs={selected.structure.map(complete=>({status:complete?'Выполнено':'Не выполнено'}))}/>
     </section>}
    </Disclosure>
    {hasRank&&<Disclosure variant="card" className="triangle-data-section" summary={<span className="triangle-rank-title">Ранг и статус <MemberRank rank={selected.rank}/></span>}>
     <Facts className="triangle-metrics" rows={[
      ['Статус',<MemberPackage pack={selected.state==='partner-no-package'?null:selected.pack} empty={selected.state==='partner-no-package'?'Без статуса':'—'}/>],
      ...(selected.nextPack?[[`До «${selected.nextPack}»`,`ещё ${euros(selected.untilPack)}`]]:[]),
      ['Закрыто шагов',selected.steps],
     ]}/>
     <CompactRankProgress rank={selected.rank} steps={selected.steps} frozen={selected.state==='frozen'} noPackage={selected.state==='partner-no-package'}/>
    </Disclosure>}
    <Disclosure variant="card" className="triangle-data-section triangle-finance" summary="Финансы">
     <dl className="pd-metric-summary">
      <FactRow label="Доступно к выводу" value={euros(selected.available)}/>
      <FactRow label="Начислено" value={euros(selected.accrued)}/>
     </dl>
     <Facts className="triangle-metrics" rows={[
     ['Балансовый счёт',euros(selected.balance)],['Счёт Virena Pulse',euros(selected.pulse)],
     ...(!selected.isMain?[['ВЗР основной с этой ячейки за 12 мес.',euros(selected.vzr?.[1])]]:[]),
    ]}/>
     <dl className="pd-metric-summary"><FactRow label="Начислено за месяц" value={euros(selected.month)}/></dl>
     {selected.monthChange!=null&&<p>Изменение к предыдущему месяцу · {selected.monthChange>0?'+':''}{selected.monthChange}%</p>}
    </Disclosure>
    </div>
   </div>
   {!selected.isMain&&<footer className="triangle-footer">{button({label:'Перевести в эту ячейку',tone:'Ghost',onClick:()=>show('transfer',selected)})}</footer>}
  </>:<div className="triangle-cell-panel triangle-missing">
   <h2>{selected.position} · {selected.unavailable?'Место занято':'Свободное место'}</h2>
   {selected.unavailable?<p>{occupiedText(selected)}</p>:<>
    <div className="triangle-attention"><div><strong>Брони нет — место может занять другой участник</strong>
     <p>Если на эту сторону идут новые регистрации, измените размещение, чтобы сохранить возможность открыть ячейку.</p></div>
     {button({label:'Изменить размещение основной ячейки',onClick:()=>switchTo(slots[0],'genealogy')})}</div>
    {eligible(slots[0])&&button({label:'Открыть ячейку',tone:'Primary',onClick:()=>takePlace(selected)})}
   </>}
  </div>}
   </div>
  </section>
   <section className="triangle-panel triangle-summary" aria-label="Сводка по треугольнику"><div className="triangle-summary-title"><strong>Сводка по треугольнику</strong><span>Доступно к выводу по всем ячейкам · <strong>{euros(availableTotal)}</strong></span></div>
    <Facts className="triangle-metrics" rows={cells.map(cell=>[cell.position,euros(cell.available)])}/>
    <Facts className="triangle-metrics" rows={[
     ['Ближайший срок',earliest?<span className="triangle-next-term">{earliest.position}<TreeMemberState Shared={Shared} cell={triangleActivity(earliest)}/></span>:'—'],
     ['По состояниям',Object.entries(triangleStates).map(([key,state])=>[state.label,cells.filter(cell=>cell.state===key).length]).filter(([,count])=>count).map(([label,count])=>`${label} · ${count}`).join(', ')],
     ['ВЗР с нижних за месяц',euros(totalVzr(0))],
     ['ВЗР с нижних за 12 мес.',euros(totalVzr(1))],
    ]}/>
    {button({label:'Статистика по всем ячейкам',tone:'Soft',onClick:()=>show('statistics')})}
   </section>
  {noLower&&<TriangleBanner>
   <div className="banner-copy"><h2>Зачем треугольник</h2>
    <p>{available.length===0?'Оба места под основной ячейкой заняты другими участниками.':!eligible(slots[0])?'Станьте партнёром, чтобы открыть свои ячейки слева и справа.':'Откройте нижние ячейки, чтобы развивать обе ветки.'}</p>
   </div>
   {!eligible(slots[0])?<>{button({label:'Стать партнёром',tone:'White',onClick:()=>navigate('shop','activity')})}</>:
    available.length===2?button({label:'Перейти к первой покупке',tone:'White',onClick:()=>navigate('shop','triangle-purchase')}):
    null}
  </TriangleBanner>}


  {announce&&createPortal(<div className="auth-toast" role="status">{announce}</div>,document.body)}
  {modal?.kind==='placement'&&<PlacementConfirmation Shared={Shared} db={db} side={modal.side} cellLogin={modal.cell.login}
   onClose={close} onConfirm={()=>{
    onPlacementChange(modal.side,triangleTreePath(modal.cell));
    setFeedback('Сторона размещения изменена');
    close();
   }}/>}
  {modal?.kind==='open'&&<CabinetDialog title="Открыть ячейку" Shared={Shared} db={db} onClose={close} className="triangle-open-dialog"
   footer={button({label:'Открыть ячейку',tone:'Primary',onClick:submitOpen})}>
   <form className="triangle-form" onSubmit={event=>{event.preventDefault();submitOpen();}}>
    <div className="tree-form-field">
     <span>Позиция под основной ячейкой</span>
     {available.length>1?<Shared.Select group={group('Auth / Select')} embedded label="Позиция под основной ячейкой" value={modal.slot}
      items={available.map(slot=>slot.position)} onChange={slot=>{setModal({...modal,slot});setError('');}}/>:
      <Shared.Field group={group('Auth / Input')} embedded label="Позиция под основной ячейкой" type="Text" value={modal.slot} readOnly clearable={false}/>}
    </div>
    <div className="tree-form-field">
     <span>Логин новой ячейки</span>
     <Shared.Field group={group('Auth / Input')} embedded label="Логин новой ячейки" placeholder="Придумайте логин" type="Text" value={login}
      onChange={value=>{setLogin(value);setError('');}} validateOnBlur={false}
      error={loginProblem} showErrorMessage/>
     {!loginProblem&&<small>От 4 до 20 строчных латинских букв и цифр</small>}
    </div>
    <button type="submit" hidden>Открыть ячейку</button>
    <p>У вас будет 7 дней на первую покупку. До неё место может занять другой участник.</p>
    {error&&error!==loginProblem&&<p className="triangle-error" role="alert">{error}</p>}
   </form>
  </CabinetDialog>}
  {modal?.kind==='transfer'&&<CabinetDialog title="Перевод в ячейку" Shared={Shared} db={db} onClose={close}
   footer={button({label:'Открыть финансы',disabled:scenario==='transfer-error'||modal.slot.state==='registered'||modal.slot.state==='deactivated',onClick:()=>{close();switchTo(slots[0],'finances');}})}>
   <p>Получатель — {modal.slot.login} ({modal.slot.id}). В разделе «Финансы» основной ячейки укажите логин получателя при оформлении перевода.</p>
   {scenario==='transfer-error'&&<p role="alert" className="triangle-error">Не удалось загрузить условия перевода. Попробуйте позже.</p>}
  </CabinetDialog>}
  {modal?.kind==='statistics'&&<CabinetDialog title="Статистика по всем ячейкам" Shared={Shared} db={db} onClose={close}>
   {scenario==='statistics-error'?<CabinetErrorState Shared={Shared} db={db} title="Не удалось загрузить статистику" description="Попробуйте позже."/>:
    cells.map(cell=><section key={cell.id} className="triangle-statistics"><h3>{cell.position} · {cell.login}</h3>
     <Facts className="triangle-metrics" rows={ [['Начислено',euros(cell.accrued)],['Доступно к выводу',euros(cell.available)],['Начислено за месяц',euros(cell.month)]] }/>
    </section>)}
  </CabinetDialog>}
 </section>;
}
