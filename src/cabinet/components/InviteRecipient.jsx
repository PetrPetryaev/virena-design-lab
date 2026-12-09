import BackButton from '../../ds/BackButton.jsx';
import React,{useState} from 'react';
import Button from './CabinetButton.jsx';
import {CheckoutPaymentPage} from './Checkout.jsx';
import {checkoutQuote} from './commerceData.js';
import {products} from '../../Storefront.jsx';
import {formatCents} from '../../numberFormat.js';
import {isExpired,registerInvite,placeAfterPurchase} from './invitePlacement.js';
import './invite-recipient.css';

const lines=[{productId:'a-scan',quantity:1}];
export default function InviteRecipient({record,Shared,db,onReturn}){
 const [login,setLogin]=useState(''),[pay,setPay]=useState(false),[error,setError]=useState('');
 const ui={Shared,db},expired=record&&isExpired(record);
 const draft={payment:'external',committedRecipient:record&&{name:record.name,login:record.login}};
 const quote=checkoutQuote(lines,products,draft);
 const register=async event=>{
  event.preventDefault();
  try{await registerInvite(record.id,login);setError('');}catch(err){setError(err.message);}
 };
 const confirmPayment=async status=>{
  if(status!=='paid')return;
  try{await placeAfterPurchase(record.id,quote.payableCents/100);setError('');}catch(err){setError(err.message);}
 };
 return <main className="invite-recipient profile checkout">
  {pay&&record?.stage==='registered'?<CheckoutPaymentPage {...{ui,lines,draft,quote}} scenario="ready" back={()=>setPay(false)} onFixturePaid={confirmPayment}/>:
   <section className="profile-card invite-recipient-card">
    <h1>{!record?'Приглашение не найдено':expired?'Срок приглашения истёк':record.stage==='invited'?'Регистрация по приглашению':record.stage==='placed'?'Покупка оплачена':'Регистрация завершена'}</h1>
    {record&&!expired&&<>
     <p>{record.name} · {record.email}</p>
     {record.stage==='invited'?<form onSubmit={register}>
      <p>Вас приглашает {record.sponsor.name||record.sponsor.login}.</p>
      <label>Логин<input value={login} onChange={event=>setLogin(event.target.value)} autoComplete="off" required maxLength={30}/></label>
      <button className="invite-register-submit" type="submit">Зарегистрироваться</button>
     </form>:record.stage==='registered'?<>
      <p>После первой покупки вы появитесь в структуре спонсора.</p>
      <Button {...ui} tone="Primary" label={'Купить A-Scan · '+formatCents(quote.payableCents)} onClick={()=>setPay(true)}/>
     </>:<p>Вы появились в структуре {record.sponsor.login}.</p>}
    </>}
    {expired&&<p>Попросите спонсора создать новое приглашение.</p>}
    <BackButton {...ui} label="Вернуться в личные приглашения" onClick={onReturn}/>
   </section>}
  {error&&<p role="alert">{error}</p>}
 </main>;
}
