import React, {useRef, useState} from 'react';
import Dialog from './CabinetDialog.jsx';
import {ProfileField} from './Profile.jsx';
import {FileUpload} from './FormControls.jsx';
import Button from './CabinetButton.jsx';
import './identity-verification.css';

export const identityStates = {
  verification: 'ready-to-start',
  'verification-pending': 'pending',
  'verification-approved': 'verified',
  'verification-rejected': 'rejected',
};

export const identityCopy = {
  'ready-to-start': {title: 'Подтвердите личность для вывода', description: 'Перед первым выводом поддержка проверяет ваш документ и налоговый статус.', label: 'Пройти проверку'},
  pending: {title: 'Данные на проверке', description: 'До решения поддержки вывод недоступен. Начисления продолжаются.', label: 'Посмотреть статус'},
  verified: {title: 'Личность подтверждена', description: 'Проверка личности и налогового статуса пройдена.', label: 'Посмотреть статус'},
  rejected: {title: 'Проверка отклонена', description: 'На снимке обрезан край документа. Сфотографируйте документ целиком и загрузите его заново.', label: 'Посмотреть причину'},
};

export function IdentityStatusIcon({state}) {
  return <span aria-hidden="true" className="identity-status-icon" data-status={state}/>;
}

export default function IdentityVerification({Shared, db, state, localSubmission, onPending, onClose, onWithdraw}) {
  const [retry, setRetry] = useState(false);
  const [documentFile,setDocumentFile]=useState(null);
  const [tax,setTax] = useState('');
  const [errors, setErrors] = useState({});
  const inputs = useRef({});
  const editing = state === 'ready-to-start' || (state === 'rejected' && retry);
  const copy = identityCopy[state];

  function selectDocument(list) {
    const file=list[0];
    let message;
    if(list.length!==1) message='Выберите один документ.';
    else if(!file.size) message='Файл пуст. Выберите другой файл.';
    else if(!(file.type.startsWith('image/') || file.type==='application/pdf' || (!file.type && /\.(pdf|jpe?g|png|heic|heif|webp)$/i.test(file.name)))) message='Выберите изображение или PDF.';
    setErrors(previous=>({...previous,identity:message}));
    if(!message)setDocumentFile(file);
  }

  function submit() {
    const next = {};
    if (!documentFile) next.identity = 'Выберите файл.';
    if (!tax.trim()) next.tax = 'Укажите налоговый статус.';
    setErrors(next);
    if (Object.keys(next).length) {
      (next.identity ? inputs.current.identity?.querySelector('button') : inputs.current.tax?.querySelector('input'))?.focus();
      return;
    }
    setDocumentFile(null);
    setTax('');
    onPending();
    setRetry(false);
  }

  return <Dialog Shared={Shared} db={db} headerContent={id=><h2 id={id} className="identity-status-title">{state!=='ready-to-start'&&<IdentityStatusIcon state={editing?'ready-to-start':state}/>}{editing?(retry?'Повторная проверка':'Проверка не начата'):copy.title}</h2>} onClose={onClose} scrollResetKey={editing ? 'form' : state} className={'finance-withdraw-dialog identity-dialog'+(editing?' identity-editing':'')}
    footer={<>{editing ? <Button {...{Shared,db}} label="Передать на проверку" tone="Primary" onClick={submit}/>
      : state === 'rejected' ? <Button {...{Shared,db}} label="Загрузить заново" tone="Primary" onClick={()=>setRetry(true)}/>
      : state === 'verified' && onWithdraw ? <Button {...{Shared,db}} label="Заявка на вывод" tone="Primary" onClick={onWithdraw}/>
      : <Button {...{Shared,db}} label="К финансам" onClick={onClose}/>}</>}>
    <div className="finance-dialog-content identity-verification">
      {editing ? <>
        <div className="identity-file" ref={el=>{inputs.current.identity=el;}}>
          <label htmlFor="identity-file">Документ, удостоверяющий личность</label>
          <FileUpload {...{Shared,db}} inputId="identity-file" multiple={false} files={documentFile?[documentFile]:[]}
            onAdd={selectDocument} onRemove={()=>{setDocumentFile(null);setErrors(previous=>({...previous,identity:undefined}));}}
            accept="image/*,.heic,.heif,application/pdf" groupLabel="Загрузка документа" inputLabel="Файл документа"
            dropLabel="Перетащите фото или PDF сюда" buttonLabel={documentFile?'Заменить файл':'Выбрать файл'}
            errorId={errors.identity?'identity-error':undefined} describeRemove/>
          <p className="identity-hint">На фото должны быть видны все края документа. Проверьте, что текст читается.</p>
          {errors.identity&&<p id="identity-error" role="alert">{errors.identity}</p>}
        </div>
        <div className="identity-file" ref={el=>{inputs.current.tax=el;}}>
          <ProfileField {...{Shared,db}} label="Налоговый статус" value={tax} placeholder="Укажите свой статус" error={errors.tax}
            onChange={value=>{setTax(value);setErrors(previous=>({...previous,tax:undefined}));}}/>
        </div>
        <p className="finance-muted">Используйте тестовые данные. Они останутся на устройстве.</p>
      </> : <div role="status"><p>{copy.description}</p>
        {localSubmission&&state==='pending'&&<p className="finance-muted">Файл и налоговый статус не отправлены в поддержку.</p>}
        {state==='verified'&&!onWithdraw&&<p>Проверить доступность вывода можно в разделе «Финансы».</p>}
      </div>}
    </div>
  </Dialog>;
}
