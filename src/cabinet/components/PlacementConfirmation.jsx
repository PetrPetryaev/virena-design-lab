import React from 'react';
import CabinetDialog from './CabinetDialog.jsx';
import Button from './CabinetButton.jsx';
import {AuthNotice} from '../../ds/AuthFeedback.jsx';
import './genealogy-workspace.css';

export default function PlacementConfirmation({Shared,db,side,cellLogin,error,onClose,onConfirm}){
 const nextSide=side==='L'?'Левая нога':'Правая нога';
 return <CabinetDialog Shared={Shared} db={db} className="tree-dialog tree-confirm-dialog" initialFocusTitle
  title="Изменить сторону размещения?" onClose={onClose}
  footer={dismiss=><><Button Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><Button Shared={Shared} db={db} label="Изменить" tone="Primary" onClick={onConfirm}/></>}>
  <div className="tree-dialog-copy">
   <div className="tree-confirm-side"><div><span>Новая сторона</span><strong>{nextSide}</strong></div>{cellLogin&&<span>{cellLogin}</span>}</div>
   <p>Новые приглашённые будут размещаться в этой ноге. Участники, которые уже находятся в дереве, останутся на своих местах.</p>
   <p className="tree-confirm-note">Для зарегистрированных, но ещё не оплативших участников сторона определяется в момент первой оплаты.</p>
   {error&&<AuthNotice tone="error" role="alert">{error}</AuthNotice>}
  </div>
 </CabinetDialog>;
}
