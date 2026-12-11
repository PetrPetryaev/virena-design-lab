import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import Button from './CabinetButton.jsx';
import {CabinetControlSize} from '../../ds/CabinetControlSize.js';
import MemberAvatar from './MemberAvatar.jsx';
import portraits from '../../assets/networking-avatars.png';
import {checkoutPayerCell,currentCellId,emptyCheckout,exampleRecipient,ownedOrderCells,recipientError} from './commerceData.js';

const recipientTabs=[{value:'self',label:'Себе'},{value:'other',label:'Другой аккаунт'}];
const recipientFields=['recipient','country','city','address','postal','addressMode','addressSnapshot','addressDetails','regionEdited','fulfillment','showroom','deliveryRate','deliveryDate','deliverySlot','deliveryOther','deliveryName','deliveryPhone','pickupOther','pickupName','pickupPhone'];
const recipientDetails=draft=>Object.fromEntries(recipientFields.map(key=>[key,draft[key]]));

const annaPhoto={src:portraits,size:'462.22% 346.67%',position:'50% 30.63%'};
function RecipientAvatar({cell,Shared}){
 const photo=cell.photo||(cell.id===exampleRecipient.id?annaPhoto:null);
 const url=typeof photo==='string'?photo:photo?.src;
 const [loaded,setLoaded]=useState('');
 useEffect(()=>{
  if(!url)return;
  const image=new Image();
  image.onload=()=>setLoaded(url);
  image.onerror=()=>setLoaded('');
  image.src=url;
  return ()=>{image.onload=null;image.onerror=null;};
 },[url]);
 return <MemberAvatar Shared={Shared} cell={{...cell,personal:true}} photo={url&&loaded===url?photo:undefined} size={48}/>;
}

function PayerCells({draft,setDraft,scenario,error,other,activeCell,requireCellSelection}){
 const id=useId(),cells=activeCell?[activeCell]:ownedOrderCells(scenario,draft.guestAccount);
 if(cells.length===1&&(!requireCellSelection||other)){
  const [cell]=cells;
  const label=other?'Ячейка плательщика':'Ваша ячейка';
  return <div className="checkout-payer-summary" role="group" aria-label={label}>
   <strong>{other?label+' · ':''}{cell.position||'Основная'}</strong>
   <span>{[cell.id,cell.login].filter(Boolean).join(' · ')}</span>
  </div>;
 }
 const selected=requireCellSelection?currentCellId(draft.payerCell):checkoutPayerCell(draft,scenario)?.id;
 return <fieldset className="checkout-options checkout-payer-options" aria-describedby={error?id:undefined}>
  <legend>{other?'Ячейка плательщика':'Ваша ячейка'}</legend>
  <div className="checkout-option-list">
   {cells.map(cell=><label className="checkout-option checkout-choice" key={cell.id}>
    <input type="radio" name={id} checked={selected===cell.id} aria-invalid={error?true:undefined}
     onChange={()=>setDraft(d=>({...d,payerCell:cell.id,committedRecipient:null}))}/>
    <strong>{cell.position||cell.name}</strong><small>{['ячейка '+cell.id,cell.login].filter(Boolean).join(' · ')}</small>
   </label>)}
  </div>
  {error&&<p id={id} className="profile-error" role="alert">{error}</p>}
 </fieldset>;
}

export default function CheckoutRecipient({ownOnly=false,Shared,db,draft,setDraft,scenario,validationError,payerError,onLoadingChange,buyer,deliveryProfile,activeCell,requireCellSelection=false}){
 const id=useId(),recipientMode=draft.forOther?'other':'self';
 const [requestedId,setRequestedId]=useState(draft.recipientLookupRequested?draft.account:''),[result,setResult]=useState(null),[editing,setEditing]=useState(null);
 const inputArea=useRef(null),lastFeedback=useRef(null);
 const accountDigits=(draft.account||'').replace(/\D/g,'').slice(0,7);
 const lookupId=draft.forOther&&!draft.recipientCell&&accountDigits.length===7&&requestedId===draft.account?draft.account:'';
 const matches=result?.id===lookupId&&result?.scenario===scenario;
 const pending=!!lookupId&&!matches;
 const lookupMessage=pending?'':(matches?result.error:'')||validationError;
 const foundCell=matches&&!result.error?exampleRecipient:null;
 const displayedCell=draft.recipientCell||foundCell;

 useLayoutEffect(()=>{
  if(!pending)return;
  onLoadingChange?.(true);
  const timer=setTimeout(()=>setResult({id:lookupId,scenario,error:recipientError(lookupId,scenario)}),380);
  return()=>{clearTimeout(timer);onLoadingChange?.(false);};
 },[lookupId,onLoadingChange,pending,scenario]);

 const findRecipient=()=>{
  if(accountDigits.length!==7||pending||draft.recipientCell)return;
  setResult(null);setRequestedId(accountDigits);
 };
 const selectRecipient=next=>{
  if(next===recipientMode)return;
  setDraft(d=>{
   const initial=recipientDetails(emptyCheckout(deliveryProfile));
   return {...d,...(d.recipientDetails?.[next]||initial),forOther:next==='other',recipientChosen:true,payerCell:requireCellSelection?d.payerCell:'',committedRecipient:null,recipientDetails:{...d.recipientDetails,[recipientMode]:recipientDetails(d)}};
  });
 };
 const editRecipient=()=>{
  const recipient=draft.recipientCell;
  setEditing({id:recipient.id,scenario});
  setResult(null);setRequestedId('');
  setDraft(d=>({...d,account:recipient.id,recipientCell:null,recipientLookupRequested:false,committedRecipient:null}));
  requestAnimationFrame(()=>{
   const input=inputArea.current?.querySelector('input');
   input?.focus();
   input?.select();
  });
 };
 const confirmRecipient=()=>{
  const changed=editing?.scenario===scenario&&editing.id!==foundCell.id;
  setDraft(d=>d.account===lookupId?{
   ...d,...(changed?{deliveryName:'',deliveryPhone:'',pickupName:'',pickupPhone:''}:{}),recipientCell:foundCell,
  }:d);
  setEditing(null);
 };
 const feedback=displayedCell?<fieldset className="checkout-options checkout-payer-options checkout-recipient-result">
  <legend><span className="checkout-recipient-heading">Получатель
   {draft.recipientCell&&<CabinetControlSize.Provider value={null}><Button {...{Shared,db}} label="Изменить" size="32" tone="Soft" onClick={editRecipient}/></CabinetControlSize.Provider>}
  </span></legend>
  <div className="checkout-recipient-result-row">
   <div className="checkout-option checkout-recipient-match">
    <div className="checkout-recipient-person"><RecipientAvatar cell={displayedCell} Shared={Shared}/>
     <span><strong>{displayedCell.name}</strong><small>ячейка {displayedCell.id} · {displayedCell.login}</small></span>
    </div>
    {!draft.recipientCell&&<Button {...{Shared,db}} label="Оформить на неё" size="40" tone="Primary" onClick={confirmRecipient}/>}
   </div>
  </div>
 </fieldset>:lookupMessage?<p className="profile-error" role="alert">{lookupMessage}</p>:null;
 useLayoutEffect(()=>{if(feedback)lastFeedback.current=feedback;},[feedback]);
 return <div className="checkout-recipient">
  {ownOnly?<p>Пополнение зачислится на ваш счёт Virena Pulse.</p>:<SegmentedTabs className="checkout-choice-tabs" items={recipientTabs} value={recipientMode} onChange={selectRecipient}
   label="На кого оформить заказ" idPrefix={id} panelId={id+'panel'}/>}
  <div className="checkout-account-fields" role="tabpanel" id={id+'panel'} aria-labelledby={recipientMode?id+recipientMode:undefined}>
   {recipientMode==='self'&&buyer}
   {draft.forOther&&<div className="checkout-recipient-lookup" aria-busy={pending} ref={inputArea}>
    <label className="profile-field-label">ID ячейки получателя</label>
    <div className="checkout-recipient-search" onKeyDown={event=>{
     if(event.key==='Enter'&&event.target.tagName==='INPUT'){event.preventDefault();findRecipient();}
    }}>
    <Shared.Field group={db.components.find(component=>component.name==='Boris / Search')} embedded
     label="ID ячейки получателя" placeholder="Введите 7 цифр" inputMode="numeric" value={accountDigits}
     readOnly={!!draft.recipientCell}
     error={lookupMessage} validateOnBlur={false} searchSuggestions={false}
     onChange={value=>{
      const digits=value.replace(/\D/g,'').slice(0,7);
      if(digits===accountDigits)return;
      setRequestedId('');setResult(null);
      setDraft(d=>({...d,account:digits,recipientLookupRequested:false}));
     }}
     trailingContent={!draft.recipientCell&&<span className="checkout-find-action"><CabinetControlSize.Provider value={null}>
      <Shared.Button group={db.components.find(component=>component.name==='Boris / Button')} choice={{Size:'32',Tone:'White'}} label="Найти" ariaLabel="Найти" disabled={accountDigits.length!==7} loading={pending} onClick={findRecipient}/>
     </CabinetControlSize.Provider></span>}/>
    </div>
    <div className="checkout-recipient-feedback" data-open={!!feedback}>
     <div inert={!feedback} aria-hidden={!feedback}>{feedback||lastFeedback.current}</div>
    </div>
   </div>}
   {(recipientMode==='self'||(draft.forOther&&draft.recipientCell))&&<PayerCells {...{draft,setDraft,scenario,activeCell,requireCellSelection}} error={payerError} other={draft.forOther}/>}
  </div>
 </div>;
}
