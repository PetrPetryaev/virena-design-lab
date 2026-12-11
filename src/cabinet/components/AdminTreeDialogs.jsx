import React,{useId} from 'react';
import {AuthNotice} from '../../ds/AuthFeedback.jsx';
import {ProfileSelect} from '../../ds/ProfileSelect.jsx';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import Button from './CabinetButton.jsx';
import Dialog from './CabinetDialog.jsx';
import ParticipantDetails from './ParticipantDetails.jsx';
import Facts from './Facts.jsx';
import {MultilineField} from './FormControls.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import MemberRank from './MemberRank.jsx';
import MemberStatus from './MemberStatus.jsx';
import {money} from './invitationsData.js';
import './admin-tree-dialogs.css';

function CellDetails({ui,cell,branch,branchName,position,commands,canPerform,start,onClose}){
 const actions=Object.entries(commands).filter(([kind])=>canPerform(kind)&&(kind!=='block'||cell.state!=='blocked'));
 return <ParticipantDetails {...ui} origin="admin" cell={cell} cells={branch.cells} onClose={onClose}
   initialFocusTitle closeLabel="Закрыть окно" scrollLabel="Сведения о ячейке">
  <div className="participant-badges"><MemberStatus Shared={ui.Shared} state={cell.state}/>{cell.pack&&<span>{cell.pack}</span>}</div>
  <Facts rows={[['ID ячейки',cell.id],['Ветка',branchName(branch)],['Позиция',position(cell.path)],['Ранг',<MemberRank rank={cell.rank}/>],['Закрыто шагов',cell.steps]]}/>
  <TreeLegMetrics points={cell.points} counts={cell.counts} unit="баллы" className="participant-legs"/>
  {canPerform('balance')&&<section className="drawer-section"><h3>Счета</h3><Facts rows={[
   ['Балансовый счёт',money((cell.balance||0)/100)],['Бонусный счёт',money((cell.bonus||0)/100)]
  ]}/></section>}
  {!!actions.length&&<section className="drawer-section admin-cell-actions"><h3>Действия с ячейкой</h3>
   {actions.map(([kind,command])=><Button key={kind} {...ui} label={command.title} disabled={kind==='rank'&&!cell.rank} onClick={()=>start(kind,cell)}/>)}
  </section>}
 </ParticipantDetails>;
}

function BalanceFields({ui,operation,patch}){
 const id=useId();
 return <>
  <ProfileSelect {...ui} label="Счёт" items={['Балансовый счёт','Бонусный счёт']} value={operation.account} onChange={account=>patch({account})}/>
  <div className="profile-field">
   <label htmlFor={id} className="profile-field-label">Сумма, € *</label>
   <ui.Shared.Field group={ui.db.components.find(c=>c.name==='Auth / Input')} embedded inputId={id} required
    inputMode="decimal" label="Сумма, €" placeholder="0,00" validateOnBlur={false} value={operation.amount} onChange={amount=>patch({amount})}/>
   <small className="profile-help">Для списания введите сумму со знаком минус.</small>
  </div>
 </>;
}

export default function AdminTreeDialogs({Shared,db,selectedCell,setSelected,branch,branchName,position,commands,canPerform,start,
 operation,setOperation,branchSide,setBranchSide,addBranch,source,origin,targetBranch,patch,apply,fieldError}){
 const ui={Shared,db};
 if(!operation)return selectedCell?<CellDetails {...{ui,branch,branchName,position,commands,canPerform,start}} cell={selectedCell} onClose={()=>setSelected(null)}/>:null;
 const {kind}=operation;
 const create=kind==='create';
 if(!create&&!source)return null;
 const disabled=!create&&(!operation.reason.trim()||kind==='balance'&&!operation.amount.trim());
 return <Dialog {...ui} initialFocusTitle className="admin-operation-modal" title={create?'Новая ветка':commands[kind].title}
  onClose={()=>setOperation(null)} footer={dismiss=><>
   <Button {...ui} label="Отмена" onClick={dismiss}/>
   <Button {...ui} label={create?'Создать ветку':commands[kind].action} tone="Primary" disabled={disabled} onClick={create?addBranch:apply}/>
  </>}>
  {create?<ProfileSelect {...ui} label="Нога для новых участников" items={['Левая','Правая']} value={branchSide==='L'?'Левая':'Правая'} onChange={side=>setBranchSide(side==='Левая'?'L':'R')}/>:
  <div className="admin-operation-fields">
   <div className="participant-identity"><MemberAvatar Shared={Shared} cell={source} size={40}/><div>
    <strong>{source.name||source.login}</strong><span>{source.id}{source.name&&' · '+source.login}</span>
   </div></div>
   {kind==='move'&&<Facts rows={[
    ['Откуда',branchName(origin)+' · '+position(source.path)],['Куда',branchName(targetBranch)+' · '+position(operation.targetPath)],
    ['Вложенных ячеек',origin.cells.filter(c=>c.path.startsWith(source.path)).length-1]
   ]}/>}
   {kind==='balance'&&<BalanceFields {...{ui,operation,patch}}/>}
   {kind==='block'&&<p>После блокировки ячейка получит статус «Заблокирован».</p>}
   {kind==='rank'&&<Facts rows={[[ 'Текущий ранг',<MemberRank rank={source.rank}/> ]]}/>}
   <MultilineField label="Причина" rows={3} required maxLength={500} value={operation.reason} onChange={reason=>patch({reason})}/>
   {fieldError&&<AuthNotice tone="error" role="alert">{fieldError}</AuthNotice>}
  </div>}
 </Dialog>;
}
