import React,{useRef,useState} from 'react';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import Button from './CabinetButton.jsx';
import {ProfileField as Field} from './Profile.jsx';

import {PHONE_COUNTRIES,validatePhoneNumber} from '../../phone-utils.js';
import {storeReferrer} from '../../storeReferral.js';
import {profileInitialData} from './profileData.js';

export default function GuestCheckout({Shared,db,scenario,onSignIn,onVerified}){
 const entry=new URLSearchParams(location.search).get('checkoutStage');
 const result=entry==='register-result';
 const codeEntry=scenario==='guest-code'&&['code','code-error','profile'].includes(entry);
 const registration=scenario.startsWith('guest-')&&['register','register-result'].includes(entry);
 const [tab,setTab]=useState((registration||codeEntry)&&!(result&&scenario==='guest-email')?'register':'login');
 const [values,setValues]=useState(codeEntry?{email:'buyer@example.com',phone:'+1 '+PHONE_COUNTRIES.США.example,birthDate:'15.05.1990'}:{});
 const [errors,setErrors]=useState(()=>{
  if(result&&scenario==='guest-email')return {submit:'Этот email уже зарегистрирован.'};
  if(result&&scenario==='guest-deleted')return {submit:'Аккаунт удалён. Восстановить его можно через поддержку в течение 12 месяцев.'};
  if(codeEntry&&entry==='code-error')return {code:'Проверьте код и попробуйте ещё раз.'};
  return {};
 });
 const [codeStep,setCodeStep]=useState(codeEntry&&entry!=='profile');
 const [phoneCountry,setPhoneCountry]=useState(codeEntry?'США':'Германия');
 const sponsored=!!storeReferrer(new URLSearchParams(location.search));
 const finish=()=>onVerified({email:values.email,phone:values.phone,birthDate:values.birthDate});
 const ui={Shared,db},body=useRef(null);
 const focusInvalid=()=>requestAnimationFrame(()=>body.current?.querySelector('[aria-invalid="true"]')?.focus());
 const field=(key,label,type='Text')=><Field {...ui} label={label} type={type} {...(type==='Phone'?{countryCode:phoneCountry,onCountryChange:setPhoneCountry}:{})} value={values[key]} error={errors[key]} onChange={value=>{setValues(v=>({...v,[key]:value}));setErrors(e=>({...e,[key]:''}));}}/>;
 const register=()=>{
  const found={};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email||''))found.email='Введите корректный email';
  if((values.password||'').length<8||!/[a-zа-яё]/i.test(values.password)||!/\d/.test(values.password))found.password='Укажите не менее 8 символов, включая букву и цифру';
  if(!validatePhoneNumber(values.phone,phoneCountry))found.phone='Введите номер телефона';
  const [day,month,year]=(values.birthDate||'').split('.').map(Number);
  const birth=new Date(year,month-1,day);
  if(!/^\d{2}\.\d{2}\.\d{4}$/.test(values.birthDate||'')||birth.getFullYear()!==year||birth.getMonth()!==month-1||birth.getDate()!==day||birth>=new Date())found.birthDate='Укажите прошедшую дату в формате ДД.ММ.ГГГГ';
  if(values.sponsor?.trim()&&values.sponsor.trim()!=='3000098'&&values.sponsor.trim()!==profileInitialData.personal.partnerId&&values.sponsor.trim()!==profileInitialData.personal.login)found.sponsor='Не удалось подтвердить ID спонсора. Проверьте его или очистите поле.';
  if(Object.keys(found).length){setErrors(found);focusInvalid();return;}
  if(scenario==='guest-email'){setTab('login');setErrors({submit:'Этот email уже зарегистрирован.'});return;}
  if(scenario==='guest-deleted'){setErrors({submit:'Аккаунт удалён. Восстановить его можно через поддержку в течение 12 месяцев.'});return;}

  setValues(v=>({...v,password:''}));setErrors({});setCodeStep(true);
 };
 if(codeEntry&&entry==='profile')return <div className="cart-auth-options" ref={body}><p>Телефон подтверждён. Вы сможете заполнить профиль после покупки.</p><Button {...ui} label="Продолжить оформление" tone="Primary" onClick={finish}/></div>;
 return <div className="cart-auth-options" ref={body}>
 <SegmentedTabs label="Вход или регистрация" idPrefix="guest-auth-" panelId="guest-auth-panel" items={[{value:'login',label:'Войти'},{value:'register',label:'Я здесь впервые'}]} value={tab} onChange={next=>{setTab(next);setErrors({});}}/>
 <div className="cart-auth-fields" id="guest-auth-panel" role="tabpanel" aria-labelledby={'guest-auth-'+tab}>
 {errors.submit&&<p className="profile-error" role="alert">{errors.submit}</p>}
 {tab==='login'?<><p>Войдите в свой аккаунт. Товары останутся в корзине.</p><Button {...ui} label="Перейти ко входу" tone="Primary" onClick={onSignIn}/></>:codeStep?<><p>Подтвердите номер {values.phone}.</p>{field('code','Код из SMS','Code')}<Button {...ui} label="Подтвердить телефон" tone="Primary" onClick={()=>{if(values.code==='123456'){setErrors({});finish();}else{setErrors({code:'Проверьте код и попробуйте ещё раз.'});focusInvalid();}}}/><Button {...ui} label="Изменить номер" onClick={()=>{setCodeStep(false);setErrors({});}}/></>:<>
 {field('email','Email','Email')}{field('password','Пароль','Password')}{field('phone','Телефон','Phone')}{field('birthDate','Дата рождения')}{!sponsored&&field('sponsor','ID спонсора · необязательно')}
 <div className="cart-auth-consent"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={!!values.consent} ariaLabel="Согласие с условиями регистрации" onChange={consent=>setValues(v=>({...v,consent}))}/><span>Согласие с условиями регистрации</span></div>
 <Button {...ui} label="Получить код" tone="Primary" disabled={!values.consent} onClick={register}/></>}
 </div></div>;
}
