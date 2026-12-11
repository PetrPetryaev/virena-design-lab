import AdminTreeDialogs from './AdminTreeDialogs.jsx';
import ActionDropdown from '../../ds/ActionDropdown.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import CatalogToolbar from '../../CatalogToolbar.jsx';
import BackButton from '../../ds/BackButton.jsx';
import {CopyButton} from '../../ds/CopyAction.jsx';
import React,{useState} from 'react';
import ExpandingSearch from '../../ExpandingSearch.jsx';
import DataTable from '../../ds/DataTable.jsx';
import {localDayKey} from '../../userTime.js';
import {partnerInviteUrl} from '../../storeReferral.js';
import Button from './CabinetButton.jsx';
import Genealogy from './Genealogy.jsx';
import {formatPoints,genealogyCells} from './genealogyData.js';
import {date} from './invitationsData.js';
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
function metric(cell,index){
 if(!cell)return '—';
 const count=cell.counts?.[index]??0;
 const noun={one:'участник',few:'участника',many:'участников'}[new Intl.PluralRules('ru').select(count)];
 return <div className="ds-table-stack"><strong>{formatPoints(cell.points?.[index]??0)} BV</strong><small>{count} {noun}</small></div>;
}
const saveError='Не удалось выполнить действие. Изменения не сохранены.';
const commandFor=(kind,branchId,cell)=>({kind,branchId,login:cell.login,reason:'',amount:'',account:'Балансовый счёт'});

function readAdminTreeEntry(){
 const params=new URLSearchParams(location.search);
 const branch=initialBranches.find(row=>row.id===params.get('branch'));
 const role=Object.hasOwn(employeeRoles,params.get('adminRole'))?params.get('adminRole'):'admin';
 const kind=params.get('adminAction');
 const cell=branch?.cells.find(row=>row.login===params.get('adminCell'));
 const target=branch?.cells.find(row=>row.login===params.get('adminFocus'));
 const error=params.get('adminError')==='1';
 const selected=cell?{branchId:branch.id,login:cell.login}:null;
 const allowed=cell&&employeeRoles[role].actions.includes(kind)
  &&(kind!=='rank'||cell.rank>0)&&(kind!=='block'||cell.state!=='blocked');
 const command=allowed?commandFor(kind,branch.id,cell):null;
 const hasSaveError=error&&command?.kind==='balance';
 return {
  branchId:branch?.id||'',role,error,
  path:target?.path??cell?.path??'',
  selected:kind==='card'||(command&&kind!=='move')?selected:null,
  moving:command?.kind==='move'?command:null,
  operation:kind==='move'?null:hasSaveError?{...command,amount:'25,00',reason:'Возврат ошибочного списания'}:command,
  fieldError:hasSaveError?saveError:'',
 };
}


export default function AdminTree({Shared,db}){
 const [entry]=useState(readAdminTreeEntry);
 const [branches,setBranches]=useState(initialBranches),[branchId,setBranchId]=useState(entry.branchId),[focus,setFocus]=useState({path:entry.path,key:0});
 const [role,setRole]=useState(entry.role),[query,setQuery]=useState(''),[queryOpen,setQueryOpen]=useState(false);
 const [selected,setSelected]=useState(entry.selected),[operation,setOperation]=useState(entry.operation),[moving,setMoving]=useState(entry.moving),[fieldError,setFieldError]=useState(entry.fieldError);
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
  const payload=commandFor(kind,branchId,cell);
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

  if(operation.kind==='move'){
   if(!validTarget(operation.targetBranch,operation.targetPath)){setFieldError('Эта позиция сейчас недоступна. Выберите другое место.');return;}
   if(entry.error){setFieldError(saveError);return;}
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
   if(entry.error){setFieldError(saveError);return;}
   setBranches(rows=>rows.map(row=>row.id===origin.id?{...row,cells:row.cells.map(c=>c.login===source.login?{...c,...fields}:c)}:row));
  }
  setNotification(commands[operation.kind].success);
  setOperation(null);
 };
 const columns=[
  {key:'branch',label:'Ветка и вершина',width:'minmax(246px,1.65fr)',render:row=>{const root=row.cells.find(c=>c.path==='');return <div className="ds-table-stack">
   <button className="admin-tree-link" type="button" onClick={e=>{e.stopPropagation();openBranch(row.id);}}>{branchName(row)} {root?'· '+root.name:''}</button>
   <small>{root?root.id+' · '+root.login:'Вершины нет'}</small>{row.noLink&&<small>Принимает пришедших без ссылки</small>}
  </div>;}},
  {key:'ref',label:'Реферальная ссылка',width:'minmax(150px,1.15fr)',render:row=><div className="admin-tree-inline" onClick={e=>e.stopPropagation()}>
   <span className="ds-table-line" title={getUrl(row)}>{getUrl(row).replace(/^https?:\/\//,'')}</span><CopyButton Shared={Shared} db={db} tone="Ghost" label={'Копировать ссылку ветки '+row.id} onClick={()=>copy(getUrl(row))}/>
  </div>},
  {key:'side',label:'Нога для новых',width:'minmax(148px,1fr)',render:row=>canManageBranches?
   <ActionDropdown {...{Shared,db}} triggerSize="40" label={'Нога ветки '+row.id} triggerLabel={leg(row.side)}
    items={['L','R'].map(side=>({label:leg(side),onClick:()=>setSide(row.id,side)}))}/>:leg(row.side)},

  {key:'date',label:'Дата создания',render:row=>date(row.created)},
  {key:'left',label:'Левая нога',render:row=>metric(row.cells.find(c=>c.path===''),0)},
  {key:'right',label:'Правая нога',render:row=>metric(row.cells.find(c=>c.path===''),1)},
 ];
 const search=(
  <div className="admin-tree-search" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setQueryOpen(false);}} onFocus={()=>setQueryOpen(true)} onKeyDown={event=>{
   if(event.key==='Escape')setQueryOpen(false);
   if(event.key==='ArrowDown'&&event.target.tagName==='INPUT'){
    event.preventDefault();
    event.currentTarget.querySelector('.admin-tree-results button')?.focus();
   }
  }}><ExpandingSearch size="48" placeholder="ID или логин" Shared={Shared} db={db} label="Найти по ID или логину во всей сети" value={query} onChange={value=>{setQuery(value);setQueryOpen(true);}}/>
   {queryOpen&&query.trim()&&<div className="admin-tree-results" aria-label="Результаты поиска">{query.trim().length<2?<p>Введите ещё один символ</p>:matches.length?matches.map(({row,cell})=><button type="button" key={cell.id} onClick={()=>openBranch(row.id,cell.path)}><strong>{cell.name||cell.login}</strong><span>{cell.id} · {cell.login} · {branchName(row)}</span></button>):<p role="status">Ничего не найдено</p>}</div>}
  </div>
 );
 const toolbarTitle=branch?<div className="admin-branch-title">
  <BackButton Shared={Shared} db={db} label="Все ветки" onClick={()=>setBranchId('')}/>
  <h2><ActionDropdown {...{Shared,db}} label="Перейти в ветку" triggerLabel={branchName(branch)} triggerSize="40"
    items={branches.filter(row=>!moving||row.cells.length).map(row=>({label:branchName(row),onClick:()=>openBranch(row.id)}))}/></h2>
  <span className="admin-branch-caption">{branch.noLink?'Принимает пришедших без ссылки':'Создана '+date(branch.created)}</span>
 </div>:<h2>Ветки ячейки компании</h2>;
 return <section className="admin-tree profile genealogy" data-design-revision="after">
  <div className="admin-tree-title"><h1>Дерево компании</h1>
   <div className="admin-tree-role"><span>Права сотрудника</span>
    <ActionDropdown {...{Shared,db}} label="Права сотрудника" triggerLabel={permissions.label} triggerSize="40"
     items={Object.entries(employeeRoles).map(([value,{label}])=>({label,onClick:()=>{
      setRole(value);setOperation(null);setMoving(null);setSelected(null);setNotification('');
     }}))}/>
   </div>
  </div>
  <CatalogToolbar {...{Shared,db}} leading={toolbarTitle} sort={search}
   trailing={!branch&&canManageBranches&&<Button Shared={Shared} db={db} size="40" tone="Primary" label="Новая ветка" leadingIcon="Plus" onClick={()=>{setBranchSide('L');setOperation({kind:'create'});}}/>}/>
  {moving&&<div className="admin-tree-notice"><div><strong>Выберите свободную позицию</strong><p>Исходная ячейка {moving.login}. Можно выбрать другую ветку.</p></div><Button Shared={Shared} db={db} size="40" label="Отменить перенос" onClick={()=>{setMoving(null);setOperation(null);}}/></div>}
  {notification&&<p className="profile-inline-note" role="status">{notification}</p>}
  {!branch?<DataTable Shared={Shared} label="Ветки ячейки компании" layout="records" columns={columns} rows={branches} onRowClick={row=>openBranch(row.id)}/>:<>
   {branch.cells.length?<Genealogy key={branchId+':'+focus.key} Shared={Shared} db={db} cells={branch.cells} initialPath={focus.path} placementDisabled hideSearch
    boundaryLabel="Вершина ветки" onCellDetails={openCard} onVacantSelect={moving?chooseTarget:undefined} isVacantAvailable={path=>validTarget(branchId,path)}/>:<EmptyState as="section" className="profile-card profile-empty" illustration="participants" title="Вершины нет" description="Вершина появится после первой покупки участника этой ветки.">
     <Button {...{Shared,db}} label="Скопировать ссылку ветки" onClick={()=>copy(getUrl(branch))}/>
    </EmptyState>}
  </>}
  <AdminTreeDialogs {...{Shared,db,selectedCell,setSelected,branch,branchName,position,commands,canPerform,start,
   operation,setOperation,branchSide,setBranchSide,addBranch,source,origin,targetBranch,patch,apply,fieldError}}/>
 </section>;
}
