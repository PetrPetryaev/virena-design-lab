import React,{useRef,useState} from 'react';
import Button from './CabinetButton.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import LanguageSelector from '../../ds/LanguageSelector.jsx';
import './referral-links.css';

const languages=[['ru','Русский'],['en','English'],['de','Deutsch']];

export default function InviteByEmailDialog({Shared,db,sponsor,side,onClose,onInvite,onReview,children,typeControl,forecast,ownCell,ownResult,photo}){
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[language,setLanguage]=useState(languages[0][0]);
 const [errors,setErrors]=useState({}),[requestError,setRequestError]=useState(''),[sent,setSent]=useState(null),[busy,setBusy]=useState(false);
 const form=useRef(null),submitting=useRef(false),result=useRef(null);
 const sponsorLabel=sponsor?.name||sponsor?.login;
 const review=new URLSearchParams(window.location.search).get('inviteReview')==='1';
 const submitOwn=()=>form.current?.querySelector('form')?.requestSubmit();
 const submit=async event=>{
  event?.preventDefault();
  if(submitting.current||!onInvite||!sponsorLabel)return;
  const next={};
  if(!name.trim())next.name='Укажите имя';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))next.email='Укажите корректный email';
  setErrors(next);
  if(Object.keys(next).length){
   requestAnimationFrame(()=>form.current?.querySelector('[aria-invalid="true"]')?.focus());
   return;
  }
  setRequestError('');
  submitting.current=true;
  setBusy(true);
  try{
   const record=await onInvite({name:name.trim(),email:email.trim(),language:languages.find(([code])=>code===language)[1],sponsor,side});
   if(!record)throw new Error('Не удалось создать приглашение. Попробуйте ещё раз.');
   setSent(record);
   requestAnimationFrame(()=>result.current?.focus());
  }catch(error){
   setRequestError(error?.message||'Не удалось создать приглашение. Попробуйте ещё раз.');
  }finally{
   setBusy(false);
   submitting.current=false;
  }
 };
 const field=(key,label,value,setValue,type)=>(
  <div className="inv-email-field">
   <span>{label}</span>
   <Shared.Field group={db.components.find(c=>c.name==='Auth / Input')} embedded source={{w:'100%'}} label={label} type={type} value={value} autoComplete={type==='Email'?'email':'name'}
     onChange={value=>{setValue(value);setErrors(previous=>({...previous,[key]:''}));setRequestError('');}}
     error={errors[key]} showErrorMessage validateOnBlur={false}/>
  </div>
 );
 return <CabinetDialog Shared={Shared} db={db} className="participant-invite-dialog" initialFocusTitle title={sent?'Приглашение создано':ownResult?'Ячейка зарегистрирована':'Пригласить участника'} onClose={onClose}
   footer={dismiss=>ownResult?<Button Shared={Shared} db={db} tone="Primary" label="Готово" onClick={dismiss}/>:sent?<Button Shared={Shared} db={db} tone="Primary" label={onReview?'Открыть приглашение':'Готово'} onClick={onReview?()=>onReview(sent):dismiss}/>:
    <><Button Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><Button Shared={Shared} db={db} tone="Primary" label={ownCell?'Зарегистрировать':busy?'Создаём…':'Пригласить'} disabled={ownCell?false:busy||!onInvite||!sponsorLabel} onClick={ownCell?submitOwn:submit}/></>}>
  {sent?<div className="inv-dialog-copy" tabIndex={-1} ref={result}>
    <p>{sent.name} · <strong>{sent.email}</strong></p>
    <p>Статус приглашения можно отслеживать в списке приглашённых. Ссылка для регистрации действует 7 дней.</p>
    {review&&<a href={`?tab=cabinet&page=invitations&inviteReview=1&intent=accept-invitation%3A${encodeURIComponent(sent.id)}`}>Открыть ссылку из письма</a>}
   </div>:ownResult?ownResult:
   <div className="participant-invite-body">{typeControl}
    {sponsorLabel&&<div className="inv-detail-person participant-invite-sponsor">
     <MemberAvatar cell={{...sponsor,personal:true}} photo={photo} Shared={Shared}/>
     <div><span>{ownCell?'Основная ячейка':'Спонсор'}</span><strong>{sponsorLabel}</strong>{sponsor.login&&sponsor.login!==sponsorLabel&&<small>{sponsor.login}</small>}</div>
    </div>}
    {ownCell?<div ref={form}>{ownCell}</div>:<form className="inv-email-form" ref={form} noValidate onSubmit={submit}>
    {field('name','Имя участника',name,setName,'Text')}
    {field('email','Email',email,setEmail,'Email')}
    <div className="referral-language"><span>Язык приглашения</span><LanguageSelector {...{Shared,db}} label="Язык приглашения" value={language} onChange={setLanguage} options={languages}/></div>
    <div className="participant-invite-placement"><strong>{side==='R'?'Правая нога':'Левая нога'}</strong><p>{forecast||'Место определится в момент первой покупки.'}</p></div>
    <p>Участник появится в дереве после первой покупки.</p>
    {requestError&&<p className="inv-danger" role="alert">{requestError}</p>}
    <button type="submit" hidden disabled={busy}>Пригласить</button>
   </form>}{children}</div>}
 </CabinetDialog>;
}
