import React from 'react';
import CabinetDialog from './CabinetDialog.jsx';
import Button from './CabinetButton.jsx';

export default function PlacementConfirmation({Shared,db,side,error,onClose,onConfirm}){
 return <CabinetDialog Shared={Shared} db={db} className="tree-dialog tree-confirm-dialog" title="Изменить сторону размещения?" onClose={onClose} footer={<><Button Shared={Shared} db={db} label="Отмена" onClick={onClose}/><Button Shared={Shared} db={db} label="Изменить" tone="Primary" onClick={onConfirm}/></>}><div className="tree-dialog-copy"><div className="tree-confirm-side"><span>Новая сторона</span><strong>{side==='L'?'Левая нога':'Правая нога'}</strong></div><p>Новые приглашённые будут размещаться в этой ноге. Участники, которые уже находятся в дереве, останутся на своих местах.</p><p className="tree-confirm-note">Для зарегистрированных, но ещё не оплативших участников сторона определяется в момент первой оплаты.</p>{error&&<p className="tree-error" role="alert">{error}</p>}</div></CabinetDialog>;
}
