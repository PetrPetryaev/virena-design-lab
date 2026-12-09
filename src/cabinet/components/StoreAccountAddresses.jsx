import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import {ProfileField,ProfileSelect} from './Profile.jsx';
import {profileCountries} from './profileData.js';
import {MultilineField} from './FormControls.jsx';
import CabinetButton from './CabinetButton.jsx';
import CabinetDialog from './CabinetDialog.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import ActionDropdown from '../../ds/ActionDropdown.jsx';
import './store-account-addresses.css';

import {addressLine,addressStorageKey,emptyAddress as empty,normalizeAddressText as normalize,prepareAddress,savedAddresses,sampleAddress as sample} from './addressBook.js';

const cities={Россия:['Москва','Екатеринбург'],Казахстан:['Алматы','Астана'],Германия:['Берлин'],США:['Нью-Йорк'],Армения:['Ереван'],Грузия:['Тбилиси']};
export function AddressFields({Shared,db,editing,setEditing,errors,setErrors}){
 const ui={Shared,db};
 const query=normalize(editing.city);
 const suggestions=(cities[editing.country]||[]).filter(city=>query&&normalize(city).includes(query)&&normalize(city)!==query);
 const set=(field,value)=>{setEditing(current=>({...current,[field]:value}));setErrors(current=>({...current,[field]:'',duplicate:''}));};
 return <div className="store-address-form">
  <div className="store-address-contact" role="group" aria-label="Контакты получателя">
    <ProfileField {...ui} label="Получатель *" value={editing.recipient} onChange={v=>set('recipient',v)} error={errors.recipient}/>
    <ProfileField {...ui} label="Телефон *" type="Phone" value={editing.phone} onChange={v=>set('phone',v)} error={errors.phone}/>
  </div>
  <div className="store-address-location" role="group" aria-label="Адрес доставки">
    <div className="store-address-locality">
     <ProfileSelect {...ui} label="Страна *" value={editing.country} items={profileCountries} searchable error={errors.country} onChange={v=>{setEditing(current=>({...current,country:v,city:''}));setErrors(current=>({...current,country:'',city:'',duplicate:''}));}}/>
     <ProfileField {...ui} label="Город *" value={editing.city} suggestions={suggestions} onChange={v=>set('city',v)} error={errors.city}/>
    </div>
    <div className="store-address-street">
     <ProfileField {...ui} label="Улица и дом *" value={editing.street} onChange={v=>set('street',v)} error={errors.street}/>
     <ProfileField {...ui} label="Индекс" value={editing.postal} onChange={v=>set('postal',v)}/>
    </div>
    <div className="checkout-check checkout-switch checkout-private-house"><span onClick={()=>set('privateHouse',!editing.privateHouse)}>Частный дом</span><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Switch')} ariaLabel="Частный дом" value={Boolean(editing.privateHouse)} onChange={v=>set('privateHouse',v)}/></div>
    {!editing.privateHouse&&<div className="store-address-form-row">{[['apartment','Квартира'],['entrance','Подъезд'],['floor','Этаж']].map(([key,label])=><ProfileField key={key} {...ui} label={label} value={editing[key]||''} onChange={v=>set(key,v)}/>)}</div>}
    <MultilineField label="Комментарий для курьера" value={editing.comment} onChange={v=>set('comment',v)} rows={2}/>
  </div>
  {errors.duplicate&&<p className="profile-error" role="alert">{errors.duplicate}</p>}
 </div>;
}
function initial(scenario){
 if(scenario==='empty'||scenario==='add')return [];
 if(scenario==='limit')return Array.from({length:10},(_,i)=>({...sample,id:`sample-${i}`,street:`ул. Тверская, д. ${i+1}`,primary:i===0}));
 return savedAddresses();
}
export default function StoreAccountAddresses({Shared,db,scenario}){
 const ui={Shared,db};
 const [addresses,setAddresses]=useState(()=>initial(scenario));
 const [editing,setEditing]=useState(scenario==='add'?{...empty}:null);
 const [deleting,setDeleting]=useState(null);
 const [errors,setErrors]=useState({});
 const [notice,setNotice]=useState('');
 const timer=useRef(null),form=useRef(null);
 useEffect(()=>{if(editing)form.current?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});},[!!editing]);
 const notify=message=>{clearTimeout(timer.current);setNotice(message);timer.current=setTimeout(()=>setNotice(''),4000);};
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 function commit(next){
  if(!scenario||scenario==='ready'){try{localStorage.setItem(addressStorageKey,JSON.stringify(next));}catch{notify('Не получилось сохранить адреса. Попробуйте ещё раз.');return false;}}
  setAddresses(next);setNotice('');return true;
 }
 function save(){
  const {addresses:next,errors:nextErrors}=prepareAddress(editing,addresses);
  if(nextErrors){setErrors(nextErrors);return;}
  if(commit(next)){setEditing(null);setErrors({});notify('Адрес сохранён');}
 }
 const open=value=>{setErrors({});setEditing(value);};

 return <section className="profile store-addresses">
  <ProfileCard title="Адреса доставки" description="Сохраняйте адреса, чтобы быстрее оформлять заказы">
  {notice&&createPortal(<div className="auth-toast" role="status">{notice}</div>,document.body)}
  {addresses.length>=10&&<p className="store-addresses-limit" role="status">Можно сохранить до 10 адресов</p>}
  {addresses.length?<div className="profile-requisite-list">{addresses.map(a=><article className="profile-successor-card store-address-card" key={a.id}>
   <div className="store-address-card-head"><div className="store-address-title"><h3>{a.recipient}</h3>{a.primary&&<Shared.Status tone="Info" label="По умолчанию"/>}</div><ActionDropdown {...ui} label={`Действия с адресом ${addressLine(a)}`} items={[
    {label:'Изменить',onClick:()=>open({...a})},!a.primary&&{label:'Сделать основным',onClick:()=>commit(addresses.map(item=>({...item,primary:item.id===a.id})))},{label:'Удалить',onClick:()=>setDeleting(a)},
   ]}/></div><p>{addressLine(a)}</p><p className="store-address-phone">{a.phone}</p>{a.comment&&<p className="store-address-comment">{a.comment}</p>}
  </article>)}<div className="profile-card-actions"><CabinetButton {...ui} label="Добавить адрес" disabled={addresses.length>=10||!!editing} onClick={()=>open({...empty})}/></div></div>:<EmptyState className="profile-empty store-addresses-empty" illustration="locations" title="Адресов пока нет" titleAs="h3" description="Добавьте адрес, чтобы быстрее оформлять заказы"><CabinetButton {...ui} tone="Primary" label="Добавить адрес" disabled={!!editing} onClick={()=>open({...empty})}/></EmptyState>}
  {editing&&<section ref={form} className="store-address-editor" aria-label={editing.id?'Изменить адрес':'Добавить адрес'}>
   <h3>{editing.id?'Изменить адрес':'Добавить адрес'}</h3>
   <AddressFields {...{Shared,db,editing,setEditing,errors,setErrors}}/>
   <div className="profile-card-actions profile-form-actions"><CabinetButton {...ui} label="Отмена" onClick={()=>setEditing(null)}/><CabinetButton {...ui} tone="Primary" label="Сохранить" onClick={save}/></div>
  </section>}
  </ProfileCard>
  {deleting&&<CabinetDialog {...ui} title="Удалить адрес?" onClose={()=>setDeleting(null)} footer={dismiss=><><CabinetButton {...ui} label="Отмена" onClick={dismiss}/><CabinetButton {...ui} tone="Primary" label="Удалить" onClick={()=>{let next=addresses.filter(a=>a.id!==deleting.id);if(deleting.primary&&next.length)next=next.map((a,i)=>({...a,primary:i===0}));if(commit(next)){setDeleting(null);notify('Адрес удалён');}}}/></>}><div className="store-address-delete"><p>{addressLine(deleting)}</p><p>Адрес будет удалён из сохранённых.</p></div></CabinetDialog>}
 </section>;
}
