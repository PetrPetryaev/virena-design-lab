import React,{useRef,useState} from 'react';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import Button from './CabinetButton.jsx';
import {ProfileField as Field,ProfileSelect as Select} from './Profile.jsx';

const places={'Россия':['Москва','Санкт-Петербург'],'Казахстан':['Астана','Алматы'],'Германия':['Берлин','Мюнхен'],'США':['Нью-Йорк','Чикаго']};

export default function GuestCheckout({Shared,db,scenario,onSignIn,onVerified}){
 const [tab,setTab]=useState(()=>scenario.startsWith('guest-')&&new URLSearchParams(location.search).get('checkoutStage')==='register'?'register':'login'),[values,setValues]=useState({}),[errors,setErrors]=useState({}),[codeStep,setCodeStep]=useState(false),[profileStep,setProfileStep]=useState(false);
 const ui={Shared,db},body=useRef(null);
 const focusInvalid=()=>requestAnimationFrame(()=>body.current?.querySelector('[aria-invalid="true"]')?.focus());
 const field=(key,label,type='Text')=><Field {...ui} label={label} type={type} value={values[key]} error={errors[key]} onChange={value=>{setValues(v=>({...v,[key]:value}));setErrors(e=>({...e,[key]:''}));}}/>;
 const register=()=>{
  const found={};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email||''))found.email='Введите корректный email';
  if((values.password||'').length<8||!/[a-zа-яё]/i.test(values.password)||!/\d/.test(values.password))found.password='Укажите не менее 8 символов, включая букву и цифру';
  if((values.phone||'').replace(/\D/g,'').length<10)found.phone='Введите номер телефона';
  const [day,month,year]=(values.birthDate||'').split('.').map(Number);
  const birth=new Date(year,month-1,day);
  if(!/^\d{2}\.\d{2}\.\d{4}$/.test(values.birthDate||'')||birth.getFullYear()!==year||birth.getMonth()!==month-1||birth.getDate()!==day||birth>=new Date())found.birthDate='Укажите прошедшую дату в формате ДД.ММ.ГГГГ';
  if(values.sponsor?.trim()&&values.sponsor.trim()!=='VR-100024')found.sponsor='Не удалось подтвердить ID спонсора. Проверьте его или очистите поле.';
  if(Object.keys(found).length){setErrors(found);focusInvalid();return;}
  if(scenario==='guest-email'){setTab('login');setErrors({submit:'Этот email уже зарегистрирован.'});return;}
  if(scenario==='guest-deleted'){setErrors({submit:'Аккаунт удалён. Зарегистрироваться заново можно только на новый email и новый телефон.'});return;}
  if(scenario!=='guest-code'){setErrors({submit:'Не удалось продолжить регистрацию. Попробуйте позже.'});return;}
  setValues(v=>({...v,password:''}));setErrors({});setCodeStep(true);
 };
 const select=(key,label,items)=><Select {...ui} label={label} value={values[key]} items={items} error={errors[key]} searchable onChange={value=>{
  setValues(old=>({...old,[key]:value,...(key==='country'?{city:''}:{})}));
  setErrors(old=>({...old,[key]:''}));
 }}/>;
 const completeProfile=()=>{
  const missing=Object.fromEntries(['firstName','lastName','country','city'].filter(key=>!values[key]?.trim()).map(key=>[key,'Заполните поле']));
  if(Object.keys(missing).length){setErrors(missing);focusInvalid();return;}
  const {email,phone,birthDate,firstName,lastName,country,city}=values;
  onVerified({email,phone,birthDate,firstName:firstName.trim(),lastName:lastName.trim(),country,city});
 };
 if(profileStep)return <div className="cart-auth-options cart-auth-fields" ref={body} role="region" aria-label="Заполните профиль">
  <h3>Заполните профиль</h3>
  {field('firstName','Имя')}{field('lastName','Фамилия')}{select('country','Страна',Object.keys(places))}{select('city','Город',places[values.country]||[])}
  <Button {...ui} label="Продолжить оформление" tone="Primary" onClick={completeProfile}/>
 </div>;
 return <div className="cart-auth-options" ref={body}>
 <SegmentedTabs label="Вход или регистрация" idPrefix="guest-auth-" panelId="guest-auth-panel" items={[{value:'login',label:'Войти'},{value:'register',label:'Я здесь впервые'}]} value={tab} onChange={next=>{setTab(next);setErrors({});}}/>
 <div className="cart-auth-fields" id="guest-auth-panel" role="tabpanel" aria-labelledby={'guest-auth-'+tab}>
 {errors.submit&&<p className="profile-error" role="alert">{errors.submit}</p>}
 {tab==='login'?<><p>Войдите в свой аккаунт. Товары останутся в корзине.</p><Button {...ui} label="Перейти ко входу" tone="Primary" onClick={onSignIn}/></>:codeStep?<><p>Подтвердите номер {values.phone}.</p>{field('code','Код из SMS','Code')}<Button {...ui} label="Подтвердить телефон" tone="Primary" onClick={()=>{if(values.code==='123456'){setErrors({});setProfileStep(true);}else{setErrors({code:'Проверьте код и попробуйте ещё раз.'});focusInvalid();}}}/><Button {...ui} label="Изменить номер" onClick={()=>{setCodeStep(false);setErrors({});}}/></>:<>
 {field('email','Email','Email')}{field('password','Пароль','Password')}{field('phone','Телефон','Phone')}{field('birthDate','Дата рождения')}{!new URLSearchParams(location.search).has('ref')&&field('sponsor','ID спонсора · необязательно')}
 {scenario==='guest-code'?<div className="cart-auth-consent"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={!!values.consent} ariaLabel="Согласие с условиями регистрации" onChange={consent=>setValues(v=>({...v,consent}))}/><span>Согласие с условиями регистрации</span></div>:<p className="checkout-caption">Условия регистрации пока недоступны.</p>}
 <Button {...ui} label="Получить код" tone="Primary" disabled={scenario==='guest-code'&&!values.consent} onClick={register}/></>}
 </div></div>;
}
