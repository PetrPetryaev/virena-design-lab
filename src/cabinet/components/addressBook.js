import {profileInitialData,profileName} from './profileData.js';
import {parsePhoneNumberFromString} from 'libphonenumber-js';
// shortcut: the showcase has one fixed account; scope storage by authenticated ID when accounts are connected.
export const addressStorageKey='virena-store-addresses-v1:VR-100024';
const {country,city,address,postalCode:postal}=profileInitialData.personal;
const [street,apartment]=address.split(', кв. ');
export const sampleAddress={id:'sample',recipient:profileName,phone:profileInitialData.contacts.phone,country,city,street,apartment,postal,comment:'',primary:true};
export const addressLine=a=>[a.country,a.city,a.street,a.apartment&&`кв. ${a.apartment}`,a.postal].filter(Boolean).join(', ');
// Fictional customer destinations for the saved-address review, separate from pickup locations.
export const checkoutExampleAddresses=[sampleAddress,{...sampleAddress,id:'checkout-address-1',apartment:'12',primary:false}];
export const addressText=(street,apartment)=>apartment?`${street}, кв. ${apartment}`:street;
export function savedAddresses(fallback=[sampleAddress]){
 try{const saved=localStorage.getItem(addressStorageKey);if(saved!==null){const result=JSON.parse(saved);if(Array.isArray(result))return result;}}catch{}
 return fallback;
}

export const emptyAddress={privateHouse:false,recipient:'',phone:'',country:'',city:'',street:'',apartment:'',postal:'',comment:''};
export const normalizeAddressText=(value='')=>value.trim().toLocaleLowerCase('ru-RU').replaceAll('ё','е').replace(/\s+/g,' ');
const addressKey=a=>[a.country,a.city,a.street,a.apartment].map(normalizeAddressText).join('|');
export function prepareAddress(editing,addresses){
  const value=Object.fromEntries(Object.entries({...emptyAddress,...editing}).map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
  if(value.privateHouse)Object.assign(value,{apartment:'',entrance:'',floor:''});
  const nextErrors={};
  for(const [field,label] of Object.entries({recipient:'Укажите получателя',phone:'Укажите телефон',country:'Выберите страну',city:'Укажите город',street:'Укажите улицу и дом'}))if(!value[field])nextErrors[field]=label;
  if(value.phone&&!parsePhoneNumberFromString(value.phone)?.isValid())nextErrors.phone='Проверьте номер телефона';
  if(addresses.some(a=>a.id!==value.id&&addressKey(a)===addressKey(value)))nextErrors.duplicate='Такой адрес уже сохранён';
  if(!value.id&&addresses.length>=10)nextErrors.duplicate='Можно сохранить до 10 адресов';
  if(Object.keys(nextErrors).length)return {errors:nextErrors};
  const next=value.id?addresses.map(a=>a.id===value.id?value:a):[...addresses,{...value,id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`,primary:addresses.length===0}];
  return {addresses:next,address:value.id?value:next[next.length-1]};
}
export function addSavedAddress(address){
 const result=prepareAddress(address,savedAddresses());
 if(result.errors)return {...result,error:Object.values(result.errors)[0]};
 try{localStorage.setItem(addressStorageKey,JSON.stringify(result.addresses));}
 catch{return {error:'Не получилось сохранить адреса. Попробуйте ещё раз.'};}
 return result;
}
