import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import Button from './CabinetButton.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import MemberRank from './MemberRank.jsx';
import {useTriangleCells,triangleStates,triangleLoginError} from './triangleCells.js';
import './triangle.css';

const number=new Intl.NumberFormat('ru-RU');
const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'EUR',maximumFractionDigits:2,minimumFractionDigits:0});
const euros=value=>value==null?'—':money.format(value);
const term=days=>`${days} дн.`;
const links=[['Главная','overview'],['Финансы','finances'],['Дерево','genealogy']];
const eligible=cell=>['partner','partner-no-package','grace'].includes(cell.state);

function Metrics({rows}){
 return <dl className="triangle-metrics">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export default function Triangle({Shared,db,navigate}){
 const {slots,cells,active,select,open,notice,scenario}=useTriangleCells();
 const [focused,setFocused]=useState(null);
 const [modal,setModal]=useState(null);
 const [login,setLogin]=useState('');
 const [error,setError]=useState('');
 const [feedback,setFeedback]=useState('');
 const [recovered,setRecovered]=useState(false);
 useEffect(()=>{
  if(!feedback)return;
  const timer=setTimeout(()=>setFeedback(''),3800);
  return ()=>clearTimeout(timer);
 },[feedback]);
 const selected=slots.find(slot=>slot.role===focused)||active;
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
  setFocused(null);
  if(page) navigate(page,intent);
 };
 const copy=async value=>{
  try{await navigator.clipboard.writeText(value);setFeedback('ID скопирован');}
  catch{setFeedback('Не удалось скопировать ID. Повторите попытку.');}
 };
 const status=cell=>{
  const definition=triangleStates[cell.state];
  return <Shared.Status label={definition.label} tone={definition.tone}/>;
 };
 const submitOpen=()=>{
  const failure=open(modal.slot,login.trim());
  if(failure){setError(failure);return;}
  close();
  setFeedback(`Ячейка ${login.trim()} открыта`);
 };
 const takePlace=slot=>show('open',slot.position);
 const occupiedText=slot=>`${slot.displaced?'Место заняли':'Место занято:'} ${slot.login}`;
 const announce=feedback||notice;

 if(scenario==='error'&&!recovered){
  return <section className="triangle triangle-panel" role="alert">
   <h2>Не удалось загрузить треугольник</h2><p>Попробуйте обновить данные.</p>
   {button({label:'Обновить',onClick:()=>setRecovered(true)})}
  </section>;
 }
 return <section className="triangle" aria-label="Треугольник">
  <nav className="triangle-switch" aria-label="Ячейки треугольника">
   {slots.map(slot=><React.Fragment key={slot.role}>{button({label:slot.position,
    pressed:slot.role===selected.role,tone:slot.role===selected.role?'Primary':'Soft',onClick:()=>setFocused(slot.role)})}</React.Fragment>)}
  </nav>

  <div className="triangle-layout">
   <section className="triangle-panel triangle-overview" aria-label="Схема ячеек">
    <h2>Схема ячеек</h2>
    <div className="triangle-diagram">
     {slots.map(slot=><div key={slot.role} className="triangle-node" data-position={slot.role} data-selected={slot.role===selected.role}>
      <span>{slot.position}</span>
      {slot.id?<><strong>{slot.login}</strong>{status(slot)}
       {slot.id===active.id?<span className="triangle-here">Вы здесь</span>:button({label:'Перейти в ячейку',ariaLabel:`Перейти в ячейку ${slot.login}`,tone:'Ghost',size:'40',onClick:()=>switchTo(slot)})}
      </>:slot.unavailable?<p>{occupiedText(slot)}</p>:<><strong>Свободное место</strong>
       {eligible(slots[0])&&button({label:'Открыть ячейку',ariaLabel:`Открыть ячейку ${slot.position.toLowerCase()}`,tone:'Ghost',size:'40',onClick:()=>takePlace(slot)})}</>}
     </div>)}
    </div>
   </section>
   <section className="triangle-panel triangle-summary">
    <h2>Сводка по треугольнику</h2>
    <div className="triangle-overall"><span>Доступно к выводу</span><strong>{euros(total('available'))}</strong></div>
    <Metrics rows={cells.map(cell=>[cell.position,euros(cell.available)])}/>
    <Metrics rows={[
     ['Ближайший срок',earliest?`${earliest.position} · ${term(earliest.days)}`:'—'],
     ['По состояниям',Object.entries(triangleStates).map(([key,state])=>[state.label,cells.filter(cell=>cell.state===key).length]).filter(([,count])=>count).map(([label,count])=>`${label} · ${count}`).join(', ')],
     ['ВЗР с нижних за месяц',euros(totalVzr(0))],
     ['ВЗР с нижних за 12 мес.',euros(totalVzr(1))],
    ]}/>
    {button({label:'Статистика по всем ячейкам',tone:'Ghost',onClick:()=>show('statistics')})}
   </section>
  </div>

  {noLower&&<section className="triangle-panel triangle-missing">
   <h2>Зачем треугольник</h2>
   <p>Откройте нижние ячейки под основной, чтобы развивать свою структуру с обеих сторон. В этом разделе можно переключаться между ними и видеть общие результаты.</p>
   {!eligible(slots[0])?<>{button({label:'Стать партнёром',tone:'Primary',onClick:()=>navigate('shop','activity')})}</>:
    available.length===2?button({label:'Перейти к первой покупке',tone:'Primary',onClick:()=>navigate('shop','triangle-purchase')}):
    available.length===0?<p>Оба места под основной ячейкой заняты другими участниками.</p>:null}
  </section>}

  {selected.id?<section className="triangle-panel triangle-details" aria-label={`Ячейка ${selected.login}`}>
   <header className="triangle-detail-head">
    <div><p>{selected.position}</p><h2>{selected.login}</h2><div className="triangle-inline">
     <span>{selected.id}</span>{button({label:'Скопировать ID',icon:'copy-linear',size:'40',tone:'Ghost',onClick:()=>copy(selected.id)})}
    </div></div>
    <div className="triangle-detail-actions">{status(selected)}{selected.days!=null&&<span>{term(selected.days)}</span>}
     {selected.id===active.id?<span className="triangle-here">Вы здесь</span>:button({label:'Перейти',tone:'Primary',onClick:()=>switchTo(selected)})}
    </div>
   </header>
   {triangleStates[selected.state].attention&&<div className="triangle-attention">
    <div><strong>Требует внимания</strong><p>{triangleStates[selected.state].attention}</p></div>
    {button({label:triangleStates[selected.state].action,onClick:()=>switchTo(selected,triangleStates[selected.state].page,triangleStates[selected.state].intent)})}
   </div>}
   <div className="triangle-detail-grid">
    {['partner','partner-no-package','grace','frozen','deactivated'].includes(selected.state)&&<section><h3>Карьера</h3><Metrics rows={[
     ['Статус',selected.state==='partner-no-package'?'Без статуса':selected.pack||'—'],
     ...(selected.nextPack?[[`До «${selected.nextPack}»`,`ещё ${euros(selected.untilPack)}`]]:[]),
     ['Ранг',<MemberRank rank={selected.rank}/>],['Закрыто шагов',selected.steps],['До ★★★',`ещё ${selected.untilRank} шагов`],
    ]}/></section>}
    <section><h3>Команда</h3><Metrics rows={[
     ['Левая нога',`${number.format(selected.legs[0])} BV`],['Правая нога',`${number.format(selected.legs[1])} BV`],
     ['Лично приглашённых',selected.team[0]],['Из них партнёров',selected.team[1]],['Регистраций по ссылкам за 30 дн.',selected.team[2]],
     ...(selected.isMain?[['Условие по ногам',`Левая ${selected.structure[0]?'✓':'✗'} · Правая ${selected.structure[1]?'✓':'✗'}`]]:[]),
    ]}/></section>
    <section><h3>Деньги</h3><Metrics rows={[
     ['Доступно к выводу',euros(selected.available)],['Начислено',euros(selected.accrued)],
     ['Балансовый счёт',euros(selected.balance)],['Счёт Virena Pulse',euros(selected.pulse)],
     ['Начислено за месяц',`${euros(selected.month)}${selected.monthChange?` · ${selected.monthChange>0?'▲':'▼'} ${Math.abs(selected.monthChange)}%`:''}`],
     ...(!selected.isMain?[['ВЗР основной с этой ячейки за 12 мес.',euros(selected.vzr?.[1])]]:[]),
    ]}/></section>
   </div>
   <footer className="triangle-footer">
    <nav aria-label="Разделы ячейки">{links.map(([label,page])=><React.Fragment key={page}>
     {button({label,tone:'Soft',onClick:()=>switchTo(selected,page)})}
    </React.Fragment>)}</nav>
    {!selected.isMain&&button({label:'Перевести в эту ячейку',tone:'Ghost',onClick:()=>show('transfer',selected)})}
   </footer>
  </section>:<section className="triangle-panel triangle-missing">
   <h2>{selected.position} · {selected.unavailable?'Место занято':'Свободное место'}</h2>
   {selected.unavailable?<p>{occupiedText(selected)}</p>:<>
    <div className="triangle-attention"><div><strong>Брони нет — место может занять другой участник</strong>
     <p>Если на эту сторону идут новые регистрации, измените размещение, чтобы сохранить возможность открыть ячейку.</p></div>
     {button({label:'Изменить размещение',onClick:()=>navigate('genealogy')})}</div>
    {eligible(slots[0])&&button({label:'Открыть ячейку',tone:'Primary',onClick:()=>takePlace(selected)})}
   </>}
  </section>}
  {announce&&createPortal(<div className="auth-toast" role="status">{announce}</div>,document.body)}
  {modal?.kind==='open'&&<CabinetDialog title="Открыть ячейку" Shared={Shared} db={db} onClose={close}
   footer={button({label:'Открыть ячейку',tone:'Primary',onClick:submitOpen})}>
   <p>После открытия будет 7 дней на первую покупку. Место может занять другой участник до активации.</p>
   <div className="triangle-form">
    <Shared.Select group={group('Auth / Select')} embedded label="Позиция" value={modal.slot}
     items={available.map(slot=>slot.position)} onChange={slot=>{setModal({...modal,slot});setError('');}}/>
    <Shared.Field group={group('Auth / Input')} embedded label="Логин" type="Text" value={login}
     onChange={value=>{setLogin(value);setError('');}} validateOnBlur={false} error={login?triangleLoginError(login.trim(),slots):''}/>
    {error&&<p className="triangle-error" role="alert">{error}</p>}
   </div>
  </CabinetDialog>}
  {modal?.kind==='transfer'&&<CabinetDialog title="Перевод в ячейку" Shared={Shared} db={db} onClose={close}
   footer={button({label:'Открыть финансы',disabled:modal.slot.state==='registered'||modal.slot.state==='deactivated',onClick:()=>{close();navigate('finances');}})}>
   <p>Получатель — {modal.slot.login} ({modal.slot.id}). Перевод доступен с балансового счёта основной ячейки после активации получателя.</p>
   {scenario==='transfer-error'&&<p role="alert" className="triangle-error">Не удалось загрузить условия перевода. Попробуйте позже.</p>}
  </CabinetDialog>}
  {modal?.kind==='statistics'&&<CabinetDialog title="Статистика по всем ячейкам" Shared={Shared} db={db} onClose={close}>
   {scenario==='statistics-error'?<p role="alert" className="triangle-error">Не удалось загрузить статистику. Попробуйте позже.</p>:
    cells.map(cell=><section key={cell.id} className="triangle-statistics"><h3>{cell.position} · {cell.login}</h3>
     <Metrics rows={ [['Начислено',euros(cell.accrued)],['Доступно к выводу',euros(cell.available)],['Начислено за месяц',euros(cell.month)]] }/>
    </section>)}
  </CabinetDialog>}
 </section>;
}
