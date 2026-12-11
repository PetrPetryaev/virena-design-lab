import BackButton from '../../ds/BackButton.jsx';
import {CopyButton} from '../../ds/CopyAction.jsx';
import React,{useState} from 'react';
import ExpandingSearch from '../../ExpandingSearch.jsx';
import DataTable from '../../ds/DataTable.jsx';
import {localDayKey} from '../../userTime.js';
import {partnerInviteUrl} from '../../storeReferral.js';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import Facts from './Facts.jsx';
import Genealogy from './Genealogy.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import MemberRank from './MemberRank.jsx';
import MemberStatus from './MemberStatus.jsx';
import {formatPoints,genealogyCells} from './genealogyData.js';
import {date,money} from './invitationsData.js';
import './admin-tree.css';

const branchName=branch=>'Ветка '+branch.id;
const initialBranches=[
 {id:'01',side:'L',noLink:true,created:'2025-08-15',cells:genealogyCells.map((cell,index)=>({...cell,id:'VR-'+(100081+index),personal:true,balance:0}))},
 {id:'02',side:'R',created:'2026-02-09',cells:genealogyCells.slice(0,3).map((cell,index)=>({...cell,id:'VR-'+(200018+index),login:['nord_lead','aman_a','leon_p'][index],name:['Дарья Волкова','Анна Аманова','Леонид Перов'][index],personal:true,balance:0}))},
 {id:'03',side:'R',created:'2026-11-01',cells:[]},
];
const commands={
 move:{title:'Перенос ячейки',action:'Перенести',success:'Ячейка перенесена'},
 balance:{title:'Корректировка счёта',action:'Скорректировать',success:'Счёт скорректирован'},
 block:{title:'Блокировка',action:'Заблокировать',success:'Ячейка заблокирована'},
 rank:{title:'Ручное снятие ранга',action:'Снять ранг',success:'Ранг снят'},
};
// Management and action grants are independent inputs in the admin application.
const employeeRoles={
 admin:{label:'Администратор Virena',branches:true,actions:[]},
 support:{label:'Поддержка',actions:['move']},
 read:{label:'Руководство · только просмотр',actions:[]},
 balance:{label:'Право корректировать счёт',actions:['balance']},
 block:{label:'Право блокировать ячейку',actions:['block']},
 rank:{label:'Право вручную снимать ранг',actions:['rank']},
};
const leg=side=>side==='L'?'Левая':'Правая';
const position=path=>path?Array.from(path,leg).join(' → '):'Вершина ветки';
const getUrl=branch=>{const url=new URL(partnerInviteUrl('ru'));url.searchParams.set('branch',branch.id);return url.href;};
const metric=(cell,index)=>cell?[formatPoints(cell.points?.[index]??0),cell.counts?.[index]??0].join(' BV · '):'—';
function AdminField({label,children}){return <label className="admin-tree-field">{label}{children}</label>;}

export default function AdminTree({Shared,db}){
 const params=new URLSearchParams(location.search);
 const [branches,setBranches]=useState(initialBranches),[branchId,setBranchId]=useState(params.get('branch')||''),[focus,setFocus]=useState({path:'',key:0});
 const [role,setRole]=useState(Object.hasOwn(employeeRoles,params.get('adminRole'))?params.get('adminRole'):'admin'),[query,setQuery]=useState(''),[queryOpen,setQueryOpen]=useState(false);
 const [selected,setSelected]=useState(null),[operation,setOperation]=useState(null),[moving,setMoving]=useState(null),[fieldError,setFieldError]=useState('');
 const [notification,setNotification]=useState(''),[branchSide,setBranchSide]=useState('L');
 const permissions=employeeRoles[role];
 const canManageBranches=!!permissions.branches;
 const canPerform=kind=>permissions.actions.includes(kind);
 const branch=branches.find(row=>row.id===branchId);
 const findCell=(id,login)=>branches.find(row=>row.id===id)?.cells.find(cell=>cell.login===login);
 const selectedCell=selected&&findCell(selected.branchId,selected.login);
 const source=operation&&findCell(operation.branchId,operation.login);
 const origin=branches.find(row=>row.id===operation?.branchId);
 const targetBranch=branches.find(row=>row.id===operation?.targetBranch);
 const matches=query.trim().length>=2?branches.flatMap(row=>row.cells.filter(cell=>[cell.id,cell.login].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))).map(cell=>({row,cell}))):[];
 const copy=async value=>{try{await navigator.clipboard.writeText(value);setNotification('Ссылка скопирована');}catch{setNotification('Не удалось скопировать ссылку');}};
 const openBranch=(id,path='')=>{setBranchId(id);setFocus(old=>({path,key:old.key+1}));setQueryOpen(false);};
 const openCard=cell=>{if(!moving)setSelected({branchId,login:cell.login});};
 const setSide=(id,side)=>{if(canManageBranches)setBranches(rows=>rows.map(row=>row.id===id?{...row,side}:row));};
 const addBranch=()=>{
  if(!canManageBranches)return;
  const id=String(Math.max(...branches.map(row=>Number(row.id)))+1).padStart(2,'0');
  setBranches(rows=>[...rows,{id,side:branchSide,created:localDayKey(Date.now()),cells:[]}]);
  setOperation(null);setNotification('Ветка создана');
 };
 const start=(kind,cell)=>{
  if(!canPerform(kind))return;
  setFieldError('');
  setNotification('');
  const payload={kind,branchId,login:cell.login,reason:'',amount:'',account:'Балансовый счёт'};
  if(kind==='move'){setSelected(null);setMoving(payload);return;}
  setOperation(payload);
 };
 const validTarget=(id,path)=>{
  if(!moving||!canPerform('move'))return false;
  const destination=branches.find(row=>row.id===id),cell=findCell(moving.branchId,moving.login);
  return !!destination&&!!cell&&!(id===moving.branchId&&path.startsWith(cell.path))
   &&!destination.cells.some(c=>c.path===path)&&destination.cells.some(c=>c.path===path.slice(0,-1));
 };
 const chooseTarget=path=>{if(validTarget(branchId,path)){setFieldError('');setOperation({...moving,targetBranch:branchId,targetPath:path});}};
 const patch=value=>{setOperation(old=>({...old,...value}));setFieldError('');};
 const apply=()=>{
  if(!canPerform(operation.kind)||!source)return;
  if(!operation.reason.trim()){setFieldError('Укажите причину');return;}
  if(params.get('adminError')==='1'){setFieldError('Не удалось выполнить действие. Изменения не сохранены.');return;}
  if(operation.kind==='move'){
   if(!validTarget(operation.targetBranch,operation.targetPath)){setFieldError('Эта позиция сейчас недоступна. Выберите другое место.');return;}
   const moved=origin.cells.filter(c=>c.path.startsWith(source.path));
   const relocated=moved.map(c=>({...c,path:operation.targetPath+c.path.slice(source.path.length)}));
   setBranches(rows=>rows.map(row=>{
    const cells=row.id===origin.id?row.cells.filter(c=>!c.path.startsWith(source.path)):row.cells;
    return {...row,cells:row.id===targetBranch.id?[...cells,...relocated]:cells};
   }));
   openBranch(targetBranch.id,operation.targetPath);setMoving(null);
  }else{
   let fields={};
   if(operation.kind==='balance'){
    const value=operation.amount.trim().replace(',','.');
    if(!/^[+-]?\d{1,7}(?:\.\d{1,2})?$/.test(value)||Number(value)===0){setFieldError('Укажите ненулевую сумму с точностью до цента');return;}
    const key=operation.account==='Балансовый счёт'?'balance':'bonus';
    fields={[key]:((source[key]||0)+Math.round(Number(value)*100))};
   }
   if(operation.kind==='block')fields={state:'blocked',deadline:null,days:null,deadlineOrder:null};
   if(operation.kind==='rank')fields={rank:0};
   setBranches(rows=>rows.map(row=>row.id===origin.id?{...row,cells:row.cells.map(c=>c.login===source.login?{...c,...fields}:c)}:row));
  }
  setNotification(commands[operation.kind].success);
  setOperation(null);
 };
 const columns=[
  {key:'branch',label:'Ветка и вершина',width:'minmax(190px,1.2fr)',render:row=>{const root=row.cells.find(c=>c.path==='');return <div className="ds-table-stack">
   <button className="admin-tree-link" type="button" onClick={e=>{e.stopPropagation();openBranch(row.id);}}>{branchName(row)} {root?'· '+root.name:''}</button>
   <small>{root?root.id+' · '+root.login:'Вершины нет'}</small>{row.noLink&&<Shared.Status label="Принимает пришедших без ссылки" tone="Info"/>}
  </div>;}},
  {key:'ref',label:'Реферальная ссылка',width:'minmax(150px,1fr)',render:row=><div className="admin-tree-inline" onClick={e=>e.stopPropagation()}>
   <span className="ds-table-line" title={getUrl(row)}>{getUrl(row).replace(/^https?:\/\//,'')}</span><CopyButton Shared={Shared} db={db} tone="Ghost" label={'Копировать ссылку ветки '+row.id} onClick={()=>copy(getUrl(row))}/>
  </div>},
  {key:'side',label:'Нога для новых',width:'minmax(105px,.75fr)',render:row=><select aria-label={'Нога ветки '+row.id} disabled={!canManageBranches} value={row.side} onClick={e=>e.stopPropagation()} onChange={e=>setSide(row.id,e.target.value)}><option value="L">Левая</option><option value="R">Правая</option></select>},
  {key:'left',label:'Левая нога',render:row=>metric(row.cells.find(c=>c.path===''),0)},
  {key:'right',label:'Правая нога',render:row=>metric(row.cells.find(c=>c.path===''),1)},
  {key:'date',label:'Дата создания',render:row=>date(row.created)},
 ];
 return <section className="admin-tree genealogy">
  <header className="admin-tree-title"><div><h1>Дерево компании</h1><p>Ветки и ячейки сети Virena</p></div><AdminField label="Права сотрудника"><select value={role} onChange={e=>{setRole(e.target.value);setOperation(null);setMoving(null);setSelected(null);}}>{Object.entries(employeeRoles).map(([value,{label}])=><option value={value} key={value}>{label}</option>)}</select></AdminField></header>
  <div className="admin-tree-search" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setQueryOpen(false);}} onFocus={()=>setQueryOpen(true)} onKeyDown={event=>{
   if(event.key==='Escape')setQueryOpen(false);
   if(event.key==='ArrowDown'&&event.target.tagName==='INPUT'){
    event.preventDefault();
    event.currentTarget.querySelector('.admin-tree-results button')?.focus();
   }
  }}><ExpandingSearch Shared={Shared} db={db} label="Найти по ID или логину во всей сети" value={query} onChange={value=>{setQuery(value);setQueryOpen(true);}}/>
   {queryOpen&&query.trim()&&<div className="admin-tree-results" aria-label="Результаты поиска">{query.trim().length<2?<p>Введите ещё один символ</p>:matches.length?matches.map(({row,cell})=><button type="button" key={cell.id} onClick={()=>openBranch(row.id,cell.path)}><strong>{cell.name||cell.login}</strong><span>{cell.id} · {cell.login} · {branchName(row)}</span></button>):<p role="status">Ничего не найдено</p>}</div>}
  </div>
  {moving&&<aside className="admin-tree-notice"><div><strong>Выберите свободную позицию</strong><p>Исходная ячейка {moving.login}. Можно выбрать другую ветку.</p></div><Button Shared={Shared} db={db} size="40" label="Отменить перенос" onClick={()=>{setMoving(null);setOperation(null);}}/></aside>}
  {notification&&<p className="admin-tree-notice" role="status">{notification}</p>}
  {!branch?<div className="admin-tree-panel"><header><h2>Ветки ячейки компании</h2>{canManageBranches&&<Button Shared={Shared} db={db} size="40" tone="Primary" label="Новая ветка" leadingIcon="Plus" onClick={()=>{setBranchSide('L');setOperation({kind:'create'});}}/>}</header>
   <DataTable Shared={Shared} label="Ветки ячейки компании" layout="records" columns={columns} rows={branches} onRowClick={row=>openBranch(row.id)}/>
  </div>:<>
   <div className="admin-tree-panel"><header><div><h2>{branchName(branch)}</h2><p>{branch.noLink?'Принимает пришедших без ссылки':date(branch.created)}</p></div><div className="admin-tree-inline">
    <label>Перейти в ветку <select aria-label="Перейти в ветку" value={branch.id} onChange={e=>openBranch(e.target.value)}>{branches.map(row=><option key={row.id} value={row.id} disabled={!!moving&&!row.cells.length}>{branchName(row)}</option>)}</select></label>
    <BackButton Shared={Shared} db={db} label="Все ветки" onClick={()=>setBranchId('')}/>
   </div></header></div>
   {branch.cells.length?<Genealogy key={branchId+':'+focus.key} Shared={Shared} db={db} cells={branch.cells} initialPath={focus.path} placementDisabled hideSearch
    boundaryLabel="Вершина ветки" onCellDetails={openCard} onVacantSelect={moving?chooseTarget:undefined} isVacantAvailable={path=>validTarget(branchId,path)}/>:<div className="admin-tree-panel"><h2>Вершины нет</h2><p>Вершина появится после первой покупки участника этой ветки.</p><Button Shared={Shared} db={db} label="Скопировать ссылку ветки" onClick={()=>copy(getUrl(branch))}/></div>}
  </>}
  {selectedCell&&!operation&&<Dialog Shared={Shared} db={db} drawer title={selectedCell.name||selectedCell.login} subtitle={<span>{selectedCell.id} · {selectedCell.login}</span>} onClose={()=>setSelected(null)}>
   <div className="admin-tree-identity"><MemberAvatar Shared={Shared} cell={selectedCell} size={56}/><MemberStatus Shared={Shared} state={selectedCell.state}/></div>
   <Facts rows={[[ 'Ветка',branchName(branch) ],['Позиция',position(selectedCell.path)],['Ранг',<MemberRank rank={selectedCell.rank}/>],...(canPerform('balance')?[['Балансовый счёт',money((selectedCell.balance||0)/100)],['Бонусный счёт',money((selectedCell.bonus||0)/100)]]:[])]}/>
   {permissions.actions.length>0&&<section className="drawer-section admin-tree-commands"><h3>Действия с ячейкой</h3>{Object.entries(commands).filter(([key])=>canPerform(key)&&(key!=='block'||selectedCell.state!=='blocked')).map(([key,command])=><Button key={key} Shared={Shared} db={db} label={command.title} disabled={key==='rank'&&!selectedCell.rank} onClick={()=>start(key,selectedCell)}/>)}</section>}
  </Dialog>}
  {operation?.kind==='create'&&<Dialog Shared={Shared} db={db} title="Новая ветка" onClose={()=>setOperation(null)} footer={dismiss=><><Button Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><Button Shared={Shared} db={db} label="Создать ветку" tone="Primary" onClick={addBranch}/></>}>
   <AdminField label="Нога"><select value={branchSide} onChange={e=>setBranchSide(e.target.value)}><option value="L">Левая</option><option value="R">Правая</option></select></AdminField>
  </Dialog>}
  {operation&&operation.kind!=='create'&&source&&<Dialog Shared={Shared} db={db} title={commands[operation.kind].title} onClose={()=>setOperation(null)} footer={dismiss=><><Button Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><Button Shared={Shared} db={db} label={commands[operation.kind].action} tone="Danger" disabled={!operation.reason.trim()||operation.kind==='balance'&&!operation.amount.trim()} onClick={apply}/></>}>
   <div className="admin-tree-operation">
    <p>{source.name||source.login} · {source.id}</p>
    {operation.kind==='move'&&<Facts rows={[[ 'Откуда',branchName(origin)+' · '+position(source.path) ],['Куда',branchName(targetBranch)+' · '+position(operation.targetPath)],['Перенесётся вместе с ячейкой',origin.cells.filter(c=>c.path.startsWith(source.path)).length-1+' ячеек ниже']]}/>}
    {operation.kind==='balance'&&<><AdminField label="Счёт"><select value={operation.account} onChange={e=>patch({account:e.target.value})}><option>Балансовый счёт</option><option>Бонусный счёт</option></select></AdminField><AdminField label="Сумма, €"><input inputMode="decimal" value={operation.amount} onChange={e=>patch({amount:e.target.value})}/></AdminField></>}
    {operation.kind==='block'&&<p>Ячейка получит состояние «Заблокирован».</p>}
    {operation.kind==='rank'&&<p>Будет снят ранг {source.rank}.</p>}
    <AdminField label="Причина"><textarea rows={3} required maxLength={500} value={operation.reason} onChange={e=>patch({reason:e.target.value})}/></AdminField>
    {fieldError&&<p role="alert" className="admin-tree-error">{fieldError}</p>}
   </div>
  </Dialog>}
 </section>;
}
