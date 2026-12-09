import React, {useEffect, useRef, useState} from 'react';
import Dialog from './CabinetDialog.jsx';
import {ProfileField, ProfileSelect} from './Profile.jsx';
import {FileUpload} from './FormControls.jsx';
import Button from './CabinetButton.jsx';
import './identity-verification.css';

export const identityStates = {
  verification: 'ready-to-start',
  'verification-pending': 'pending',
  'verification-approved': 'verified',
  'verification-rejected': 'rejected',
};

const pendingDescription = 'Документы отправлены на проверку. Обычно она занимает до 3 рабочих дней. Мы сообщим результат уведомлением.';

export const identityCopy = {
  'ready-to-start': {title: 'Подтвердите личность для вывода', description: 'Перед первым выводом загрузите документ и селфи с ним. Также потребуется указать налоговый статус.', label: 'Пройти проверку'},
  pending: {title: 'Документы на проверке', description: pendingDescription, label: 'Посмотреть статус'},
  verified: {title: 'Личность подтверждена', description: 'Проверка пройдена. Вы можете оформить заявку на вывод.', label: 'Посмотреть статус'},
  rejected: {title: 'Проверка отклонена', description: 'На фото оборотной стороны ID-карты обрезан край. Сфотографируйте карту целиком и загрузите фото заново.', label: 'Посмотреть причину'},
};

const taxStatuses = ['Физическое лицо', 'ИП или самозанятый', 'Компания'];
const documentTypes = ['Паспорт', 'ID-карта', 'Вид на жительство', 'Водительское удостоверение'];
const documentFields = documentType => documentType === 'Паспорт' ? ['Страница с фото'] : ['Лицевая сторона', 'Оборотная сторона'];
const selfieField = 'Селфи с документом';
const rejectedField = 'Оборотная сторона';
const stepTitles = ['Налоговый статус и документ', 'Фото документа', selfieField];
const documentAccept = 'image/*,.heic,.heif,application/pdf';

function sampleFile(label, replacement = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = label === selfieField ? 480 : 320;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f0f2f5';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const selfie = label === selfieField;
  context.fillStyle = '#d0dce6';
  context.fillRect(16,16,448,canvas.height-32);
  if (selfie) {
    context.fillStyle = '#899bb0';
    context.beginPath();
    context.arc(240,170,67,0,2*Math.PI);
    context.fill();
    context.beginPath();
    context.ellipse(240,410,150,145,0,Math.PI,2*Math.PI);
    context.fill();
  }
  const x = selfie ? 286 : 56, y = selfie ? 250 : 52;
  context.save();
  context.translate(x,y);
  if (selfie) context.scale(0.42,0.42);
  context.fillStyle = '#fff';
  context.beginPath();
  context.roundRect(0,0,368,216,15);
  context.fill();
  context.fillStyle = '#61788d';
  context.font = 'bold 23px sans-serif';
  context.fillText('ОБРАЗЕЦ',22,40);
  const back = label === 'Оборотная сторона';
  if (!back) context.fillRect(22,64,72,92);
  for (let i=0; i<3; i++) context.fillRect(back?22:116,72+i*28,190-i*24,8);
  context.restore();
  const bytes = Uint8Array.from(atob(canvas.toDataURL().split(',')[1]), char => char.charCodeAt(0));
  return new File([bytes], label.toLowerCase().replaceAll(' ', '-')+(replacement ? '-повторно' : '')+'-образец.png', {type:'image/png'});
}

function FilePreview({file, label}) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(()=>{
    setFailed(false);
    const url = URL.createObjectURL(file);
    setSrc(url);
    return ()=>URL.revokeObjectURL(url);
  }, [file]);
  return src&&!failed ? <img key={src} className="identity-preview" src={src} alt={`Предпросмотр: ${label.toLowerCase()}`} onError={()=>setFailed(true)}/> : null;
}

function initialDraft(previewStep, previewDocument, previewFilled) {
  const doc = previewDocument === 'passport' ? 'Паспорт' : 'ID-карта';
  if (!previewStep) return {step:0, taxStatus:'', documentType:'', files:{}};
  const sampleFields = previewStep === 2 && previewFilled ? [...documentFields(doc),selfieField] : documentFields(doc);
  return {
    step:previewStep,
    taxStatus:taxStatuses[0],
    documentType:doc,
    files:previewStep === 2 || previewFilled ? Object.fromEntries(sampleFields.map(label=>[label,sampleFile(label)])) : {},
  };
}

export function IdentityStatusIcon({state}) {
  return <span aria-hidden="true" className="identity-status-icon" data-status={state}/>;
}

export default function IdentityVerification({Shared, db, state, onPending, onClose, onWithdraw, previewStep = 0, previewDocument, previewFilled, previewRetry = false}) {
  const [initial] = useState(()=>initialDraft(previewStep, previewDocument, previewFilled));
  const [step, setStep] = useState(initial.step);
  const [taxStatus, setTaxStatus] = useState(initial.taxStatus);
  const [taxNumber, setTaxNumber] = useState('');
  const [documentType, setDocumentType] = useState(initial.documentType);
  const [files, setFiles] = useState(initial.files);
  const [retry, setRetry] = useState(previewRetry);
  const [errors, setErrors] = useState({});
  const inputs = useRef({});
  const titleRef = useRef(null);
  const transition = useRef(false);
  const editing = state === 'ready-to-start' || (state === 'rejected' && retry);
  const copy = identityCopy[state];
  const hasTaxNumber = Boolean(taxStatus) && taxStatus !== taxStatuses[0];
  const activeFields = retry ? [rejectedField] : step === 2 ? [selfieField] : documentFields(documentType);
  const screen = editing ? retry ? 'retry' : step : state;

  useEffect(()=>{
    if (transition.current) titleRef.current?.focus({preventScroll:true});
    transition.current = true;
  }, [screen]);

  function clearError(key) {
    setErrors(previous=>({...previous, [key]:undefined}));
  }

  function selectFile(label, list) {
    const file = list[0];
    const selfie = label === selfieField;
    const image = file?.type.startsWith('image/') || (!file?.type && /\.(jpe?g|png|heic|heif|webp)$/i.test(file?.name));
    const pdf = file?.type === 'application/pdf' || (!file?.type && /\.pdf$/i.test(file?.name));
    const message = list.length !== 1 ? 'Выберите один файл.'
      : !file.size ? 'Файл пуст. Выберите другой файл.'
      : !image && (selfie || !pdf) ? (selfie ? 'Выберите изображение.' : 'Выберите изображение или PDF.') : undefined;
    setErrors(previous=>({...previous, [label]:message}));
    if (!message) setFiles(previous=>({...previous, [label]:file}));
  }

  function advance() {
    const next = {};
    if (!retry && step === 0) {
      if (!taxStatus) next.taxStatus = 'Выберите налоговый статус.';
      if (hasTaxNumber && !taxNumber.trim()) next.taxNumber = 'Укажите налоговый номер.';
      if (!documentType) next.documentType = 'Выберите тип документа.';
    } else {
      for (const label of activeFields) if (!files[label]) next[label] = errors[label] || 'Выберите файл.';
    }
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      inputs.current[first]?.querySelector('[role="combobox"],input:not([type="file"]),button')?.focus();
      return;
    }
    if (retry || step === 2) {
      setFiles({});
      setTaxNumber('');
      setRetry(false);
      onPending();
    } else setStep(step+1);
  }

  function goBack(dismiss) {
    setErrors({});
    if (retry) setRetry(false);
    else if (step > 0) setStep(step-1);
    else dismiss();
  }

  function fillSamples() {
    setFiles(previous=>({...previous, ...Object.fromEntries(activeFields.filter(label=>!previous[label]).map(label=>[label,sampleFile(label,retry)]))}));
    setErrors({});
  }

  const title = editing ? (retry ? 'Замените фото документа' : stepTitles[step]) : copy.title;
  return <Dialog {...{Shared,db}} headerContent={id=><h2 id={id} ref={titleRef} tabIndex={-1} className="identity-status-title">{!editing&&<IdentityStatusIcon state={state}/>}{title}</h2>}
    onClose={onClose} scrollResetKey={screen} className={'finance-withdraw-dialog identity-dialog'+(editing?' identity-editing':'')}
    footer={dismiss=>editing ? <>
      <Button {...{Shared,db}} label={step || retry ? 'Назад' : 'Отмена'} onClick={()=>goBack(dismiss)}/>
      <Button {...{Shared,db}} label={retry ? 'Отправить повторно' : step === 2 ? 'Отправить на проверку' : 'Продолжить'} tone="Primary" onClick={advance}/>
    </> : state === 'rejected' ? <Button {...{Shared,db}} label="Загрузить заново" tone="Primary" onClick={()=>setRetry(true)}/>
      : state === 'verified' && onWithdraw ? <Button {...{Shared,db}} label="Заявка на вывод" tone="Primary" onClick={onWithdraw}/>
      : <Button {...{Shared,db}} label="К финансам" onClick={onClose}/>}>
    <div className="finance-dialog-content identity-verification">
      {editing ? <>
        {!retry&&<p className="identity-hint">Шаг {step+1} из {stepTitles.length}</p>}
        {!retry && step === 0 ? <>
          <div ref={el=>{inputs.current.taxStatus=el;}} className="identity-file">
            <ProfileSelect {...{Shared,db}} label="Налоговый статус" items={taxStatuses} value={taxStatus} error={errors.taxStatus}
              onChange={value=>{setTaxStatus(value);setTaxNumber('');clearError('taxStatus');clearError('taxNumber');}} searchable={false}/>
            {errors.taxStatus&&<p role="alert">{errors.taxStatus}</p>}
          </div>
          {hasTaxNumber&&<div ref={el=>{inputs.current.taxNumber=el;}} className="identity-file">
            <ProfileField {...{Shared,db}} label="Налоговый номер" value={taxNumber} error={errors.taxNumber}
              onChange={value=>{setTaxNumber(value);clearError('taxNumber');}}/>
          </div>}
          <div ref={el=>{inputs.current.documentType=el;}} className="identity-file">
            <ProfileSelect {...{Shared,db}} label="Тип документа" items={documentTypes} value={documentType} error={errors.documentType}
              onChange={value=>{if(value!==documentType)setFiles({});setDocumentType(value);clearError('documentType');}} searchable={false}
              help={documentType ? (documentType==='Паспорт' ? 'Понадобится страница с фото' : 'Понадобятся обе стороны документа') : undefined}/>
            {errors.documentType&&<p role="alert">{errors.documentType}</p>}
          </div>
          <p className="identity-hint">Используйте тестовые данные и файлы.</p>
        </> : <>
          {!retry&&<p className="identity-hint">{step === 2 ? 'Держите документ в руке рядом с лицом. Убедитесь, что лицо хорошо видно, а данные на документе читаются.' : 'Снимите документ целиком при хорошем освещении. Проверьте, что все края видны, а текст читается.'}</p>}
          <div className="identity-uploads">{activeFields.map((label,index)=>{
            const id = 'identity-upload-'+index;
            const file = files[label];
            return <div key={label} className="identity-file" ref={el=>{inputs.current[label]=el;}}>
              {retry&&<p className="identity-hint">{copy.description}</p>}
              <FileUpload {...{Shared,db}} attachmentRow inputId={id} multiple={false} files={file?[file]:[]}
                onAdd={list=>selectFile(label,list)} onRemove={()=>{setFiles(previous=>({...previous, [label]:null}));clearError(label);}}
                accept={step===2&&!retry?'image/*,.heic,.heif':documentAccept}
                groupLabel={label} inputLabel={label} dropLabel={step===2&&!retry?'Фотография':'Фотография или PDF'}
                filePreview={file&&<><span>{file.type==='application/pdf'?'PDF':(file.name.split('.').pop()||'Фото').toUpperCase()}</span>{file.type.startsWith('image/')&&<FilePreview file={file} label={label}/>}</>}
                buttonLabel={file?'Заменить':'Выбрать файл'} errorId={errors[label]?id+'-error':undefined} describeRemove/>
              {errors[label]&&<p id={id+'-error'} role="alert">{errors[label]}</p>}
            </div>;
          })}</div>
          {retry&&<p className="identity-hint">Лицевая сторона ID-карты и селфи уже загружены.</p>}
          {activeFields.some(label=>!files[label])&&<div className="identity-sample"><Button {...{Shared,db}} label={activeFields.length > 1 ? 'Использовать тестовые файлы' : 'Использовать тестовый файл'} size="40" tone="Soft" onClick={fillSamples}/></div>}
        </>}
      </> : <div role="status"><p>{state==='verified'&&!onWithdraw ? 'Проверка пройдена. Доступность вывода указана в разделе «Финансы».' : copy.description}</p></div>}
    </div>
  </Dialog>;
}
