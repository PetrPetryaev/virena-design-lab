import React,{useRef,useState} from 'react';

export default function GenealogyRegistration({Shared,db,owner,slots,initialSlot,registered,onComplete,fail,collision}){
 const form=useRef(null);
 const [login,setLogin]=useState('');
 const [slot,setSlot]=useState(initialSlot||slots[0]);
 const [availableSlots,setAvailableSlots]=useState(slots);
 const [collisionSeen,setCollisionSeen]=useState(false);
 const [loginError,setLoginError]=useState('');
 const [requestError,setRequestError]=useState('');
 const group=name=>db.components.find(c=>c.name===name);
 const slotLabel=side=>side==='L'?'Слева':'Справа';
 const submit=()=>{
  const error=!login?'Укажите логин':!/^[a-z0-9]{4,20}$/.test(login)?'От 4 до 20 строчных латинских букв и цифр':registered.some(p=>p.login===login)?'Логин занят':'';
  setLoginError(error);
  if(error){requestAnimationFrame(()=>form.current?.querySelector('[aria-invalid="true"]')?.focus());return;}
  if(!availableSlots.includes(slot))return;
  if(collision&&!collisionSeen){
   const remaining=availableSlots.filter(side=>side!==slot);
   setCollisionSeen(true);
   setAvailableSlots(remaining);
   setSlot(remaining[0]);
   setRequestError(remaining.length?'Это место уже занято. Проверьте оставшуюся сторону и подтвердите.':'Это место уже занято. Свободных позиций под основной ячейкой больше нет.');
   return;
  }
  if(fail){setRequestError('Не удалось зарегистрировать. Данные сохранены в форме, попробуйте ещё раз.');return;}
  onComplete({login,email:owner.email,extra:true,slot:slotLabel(slot)});
 };
 return <form ref={form} className="tree-registration" onSubmit={event=>{event.preventDefault();submit();}}>
  <p>Ячейка появится в выбранной позиции после первой оплаты. Личные данные и контакты возьмём из основной ячейки.</p>
  <fieldset className="tree-form-field tree-slot-choice"><legend>Позиция</legend>{['L','R'].map(side=><label className="checkout-choice" key={side}><input type="radio" name="own-slot" value={side} checked={slot===side} disabled={!availableSlots.includes(side)} onChange={()=>setSlot(side)}/>{slotLabel(side)}{!availableSlots.includes(side)&&' · занято'}</label>)}</fieldset>
  <div className="tree-form-field"><label>Логин</label><Shared.Field group={group('Auth / Input')} embedded label="Логин" type="Text" value={login} onChange={value=>{setLogin(value);setLoginError('');}} validateOnBlur={false} showErrorMessage error={loginError}/></div>
  {requestError&&<p className="tree-error" role="alert">{requestError}</p>}
  <button type="submit" hidden disabled={!availableSlots.length}>Зарегистрировать</button>
 </form>;
}
