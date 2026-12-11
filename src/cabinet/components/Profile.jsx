import Facts from './Facts.jsx';
import MemberPackage from './MemberPackage.jsx';
import {dateInputError,parseDate} from '../../DateCalendar.jsx';
import {CopyButton} from '../../ds/CopyAction.jsx';
import {ProfileSelect} from '../../ds/ProfileSelect.jsx';
export {ProfileSelect} from '../../ds/ProfileSelect.jsx';
import {ProfileCard,ProfileCardHeader,ProfileCardFooter} from '../../ds/ProfileCard.jsx';
import {formatCents} from '../../numberFormat.js';
import {readNotificationChannels} from './notificationData.js';
import NotificationChannels from './NotificationChannels.jsx';
import {useTriangleCells} from './triangleCells.js';
import {currentCellId,triangleCellLabels} from './commerceData.js';
import {profileAccountBalances} from './profileAccountBalances.js';
import {useProfileSession,updateProfileSession,setLocalFinancialPassword,matchesLocalFinancialPassword,setLocalLoginPassword,matchesLocalLoginPassword} from './profileSession.js';
import StoreGoogleConnection from './StoreGoogleConnection.jsx';
import {zoneLabel} from '../../userTime.js';
import {FileUpload,MultilineField} from './FormControls.jsx';
import {useLocale,setLocale,resendLabel,t} from '../../i18n.js';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import Cropper from 'react-easy-crop';
import {SegmentedTabs} from '../../AuthPrimitives.jsx';
import 'react-easy-crop/react-easy-crop.css';
import './profile.css';
import {profileCountries,profileInitialData,profileTabs,relationshipOptions,profileDemoRequisites,profileDemoSuccessor} from './profileData.js';
import {LinkQr} from './ReferralQrDialog.jsx';
import BrandIcon from './BrandIcon.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import {passwordOK} from '../../password-policy.js';
import {getCountryCallingCode,parsePhoneNumberFromString} from 'libphonenumber-js';
import {phoneCountryCode,formatPhoneNumber} from '../../phone-utils.js';
const navAssets=import.meta.glob('../../assets/navigation/*.svg',{eager:true,query:'?url',import:'default'});

const tabIds=new Set(profileTabs.map(t=>t.id));
const clone=value=>JSON.parse(JSON.stringify(value));
const emailOK=value=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value||'');
const passOK=passwordOK;
const deadline=time=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'}).format(time)+' GMT+3';
const demoRegions=['Московская область','Ленинградская область','Республика Татарстан','Свердловская область','Краснодарский край','Новосибирская область'];
const countryByIso={RU:'Россия',KZ:'Казахстан',DE:'Германия',US:'США'};
const countryForPhone=value=>countryByIso[parsePhoneNumberFromString(value||'')?.country]||'Россия';
const localPhone=(value,country)=>{const calling=getCountryCallingCode(phoneCountryCode(country));const digits=String(value||'').replace(/\D/g,'');const local=digits.startsWith(calling)?digits.slice(calling.length):digits;return formatPhoneNumber(local,country);};
const fullPhone=(value,country)=>value?.trim()?`+${getCountryCallingCode(phoneCountryCode(country))} ${String(value).replace(/\D/g,'')}`:'';

export function ProfileField({Shared,db,label,value,onChange,type='Text',placeholder='',error,disabled=false,readOnlyHint,leadingIcon,status,suggestions,countryCode,defaultCountry,onCountryChange,trailingContent,showPasswordRules=false,latestDate}){
 const phone=type==='Phone';
 const [selectedCountry,setSelectedCountry]=useState(()=>countryCode||(value?countryForPhone(value):defaultCountry||'Россия'));
 useEffect(()=>{if(countryCode)setSelectedCountry(countryCode);},[countryCode]);
 const group=db.components.find(c=>c.name===(phone?'Auth / Phone':'Auth / Input'));
 const hint=readOnlyHint??(['Имя *','Фамилия *','Дата рождения *','Страна *','Город *'].includes(label)?'Изменить можно через поддержку':undefined);
 const displayValue=phone?localPhone(value,selectedCountry):value;
 const update=v=>onChange?.(phone?fullPhone(v,selectedCountry):v);
 return <div className="profile-field"><label className="profile-field-label">{label}{status&&<span className={`profile-field-status ${status.good?'is-good':'is-pending'}`}>{status.text}</span>}</label><Shared.Field group={group} embedded label={label} placeholder={placeholder} type={type} value={displayValue??''} onChange={update} error={error} validateOnBlur={false} readOnly={disabled} readOnlyHint={hint} leadingIcon={leadingIcon} suggestions={suggestions} trailingContent={trailingContent ?? (status?.good ? <span className="profile-inline-check" role="img" aria-label="Подтверждён"><Shared.Icon name="Auth / Icon / Success"/></span> : undefined)} showPasswordRules={showPasswordRules} latestDate={latestDate} {...(phone?{countryCode:selectedCountry,onCountryChange:country=>{setSelectedCountry(country);onChange?.(fullPhone(displayValue,country));onCountryChange?.(country);}}:{})}/>{error&&<p className="profile-error" role="alert">{error}</p>}</div>;
}
function ProfileButton({Shared,db,label,onClick,tone='Outline',disabled=false,size='48',iconContent}){
 return <Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:tone,Size:size}} label={label} onClick={onClick} disabled={disabled} {...(iconContent?{iconContent}: {})}/>;
}
function ProfileIconButton({Shared,db,icon,onClick,label}){return <Shared.Button group={db.components.find(c=>c.name==='Boris / Icon button')} choice={{Tone:'Ghost',Size:'40'}} label={label} ariaLabel={label} iconContent={icon} onClick={onClick}/>;}

function ProfileOverlay({open,onClose,children}){
 const [retained,setRetained]=useState(open);
 const last=useRef(children),overlay=useRef(null);
 if(open)last.current=children;
 useEffect(()=>{
  if(open){setRetained(true);return;}
  const transition=overlay.current?.getAnimations()[0];
  if(!transition){setRetained(false);return;}
  let current=true;
  transition.finished.catch(()=>{}).then(()=>{if(current)setRetained(false);});
  return()=>{current=false;};
 },[open]);
 if(!open&&!retained)return null;
 return <div ref={overlay} className="profile-overlay" data-closing={!open||undefined} inert={!open?true:undefined} aria-hidden={!open||undefined} onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>{open?children:last.current}</div>;
}

export default function Profile({pack,intent='',Shared,db,navigate,initialTab='personal',dark,onTheme,registerGuard,onTabChange,scenario='ready',photo='',setPhoto:savePhoto,deliveryProfile,onSaveDeliveryProfile,marketplace=false,accountRole='partner',navigation,children}){
 const locale=useLocale();
 const sharedProfile=useProfileSession();
 const {cells:triangleCells}=useTriangleCells();
 const deletionCells=accountRole==='partner'?triangleCells:[];
 const [activeTab,setActiveTab]=useState(tabIds.has(initialTab)?initialTab:'personal');
 const incomplete=marketplace&&(sharedProfile.needsPersonalData||scenario==='incomplete'&&!sharedProfile.personalComplete);
 const initialData=()=>({...clone(profileInitialData),contacts:{...profileInitialData.contacts,...sharedProfile.contacts},successor:sharedProfile.successor??clone(profileInitialData.successor),requisites:sharedProfile.requisites??clone(profileInitialData.requisites),settings:{...profileInitialData.settings,channels:{...readNotificationChannels(),...sharedProfile.channels}},personal:{...profileInitialData.personal,...deliveryProfile,...sharedProfile.personal,...(incomplete?{firstName:'',lastName:'',country:'',city:''}:{})}});
 const [holdExample]=useState(()=>Date.now()+86400000);
 const holdUntil=sharedProfile.financialHoldUntil||(scenario==='financial-hold'?holdExample:0);
 const googleCreated=scenario==='google-created'&&!sharedProfile.loginCreated;
 const telegram=sharedProfile.companyTelegram??(scenario==='telegram-connected'?'alexandra_demo':'');
 const [data,setData]=useState(initialData);
 const [saved,setSaved]=useState(initialData);
 useEffect(()=>{const language=locale==='en'?'English':'Русский';setData(p=>({...p,settings:{...p.settings,language}}));setSaved(p=>({...p,settings:{...p.settings,language}}));},[locale]);
 const [dialog,setDialog]=useState(()=>{const allowed={personal:['delete-account'],contacts:['link-bot','telegram-start','verify','verify-phone'],security:['restore-financial'],settings:['delete-account']};return allowed[initialTab]?.includes(intent)?{kind:intent}:null;}),[toast,setToast]=useState(''),[photoMenu,setPhotoMenu]=useState(false);
 const shownPhoto=sharedProfile.photo ?? photo;
 const setPhoto=value=>{updateProfileSession({photo:value});savePhoto?.(value);};
 const avatarInput=useRef(null),avatarMenu=useRef(null);
 const adultBirthDate=new Date();
 adultBirthDate.setFullYear(adultBirthDate.getFullYear()-18);
 const [requestOpen,setRequestOpen]=useState(initialTab==='personal'&&intent==='change-data'),[requestSent,setRequestSent]=useState(scenario==='pending'||sharedProfile.requestPending),[requestDraft,setRequestDraft]=useState({}),[requestFiles,setRequestFiles]=useState([]);
 const previousScenario=useRef(scenario);
 useEffect(()=>{
  const previous=previousScenario.current;
  previousScenario.current=scenario;
  if(!marketplace||previous===scenario)return;
  if(previous==='incomplete'||scenario==='incomplete'){
   const personal=initialData().personal;
   setData(value=>({...value,personal}));
   setSaved(value=>({...value,personal}));
  }
  setRequestSent(scenario==='pending'||sharedProfile.requestPending);
 },[scenario]);
 const [pendingTab,setPendingTab]=useState('');
 useEffect(()=>{if(sharedProfile.personal&&!incomplete){setData(p=>({...p,personal:{...p.personal,...sharedProfile.personal}}));setSaved(p=>({...p,personal:{...p.personal,...sharedProfile.personal}}));}},[sharedProfile.personal,incomplete]);
 useEffect(()=>{if(sharedProfile.requestPending)setRequestSent(true);},[sharedProfile.requestPending]);
 const emailVerified=sharedProfile.emailVerified??((scenario==='verify-email'||intent==='verify')?false:data.contacts.emailVerified);
 const phoneVerified=sharedProfile.phoneVerified??data.contacts.phoneVerified;
 const deletionPending=sharedProfile.deletionPending??(scenario==='deletion-pending');
 const samePhone=data.contacts.samePhone;
 const [recovered,setRecovered]=useState(false);
 useEffect(()=>setRecovered(false),[scenario]);
 useEffect(()=>{
  if(scenario==='filled'){
   const requisites=clone(profileDemoRequisites),successor=clone(profileDemoSuccessor);
   setData(p=>({...p,requisites,successor}));setSaved(p=>({...p,requisites:clone(requisites),successor:clone(successor)}));setEditingReq(-1);
  }else if(scenario==='empty'){
   const requisites={items:[]},successor={person:null};
   setData(p=>({...p,requisites,successor}));setSaved(p=>({...p,requisites:clone(requisites),successor:clone(successor)}));setEditingReq(-1);
  }
 },[scenario]);
 useEffect(()=>{if(!photoMenu)return;const key=e=>{if(e.key==='Escape'){setPhotoMenu(false);avatarMenu.current?.querySelector('button')?.focus();}};const outside=e=>{if(!avatarMenu.current?.contains(e.target))setPhotoMenu(false);};document.addEventListener('keydown',key);document.addEventListener('pointerdown',outside);return()=>{document.removeEventListener('keydown',key);document.removeEventListener('pointerdown',outside);};},[photoMenu]);
 const [security,setSecurity]=useState({loginCurrent:'',loginNew:'',loginAgain:'',financialCurrent:'',financialNew:'',financialAgain:''});
 const [successorDraft,setSuccessorDraft]=useState({name:'',relationship:'',otherRelationship:'',birthDate:'',phone:'',email:''});
 const [reqDraft,setReqDraft]=useState({recipientType:'Физлицо',company:'',registration:'',tax:'',vat:'',legalCountry:'Россия',legalCity:'',legalAddress:'',legalPostal:'',bank:'',account:'',swift:'',phone:'',email:''});
 const [editingReq,setEditingReq]=useState(-1),[loginError,setLoginError]=useState('');
 const dialogRef=useRef(null),returnFocus=useRef(null),toastTimer=useRef(null),dirtyRef=useRef(false);
 const dirty=useMemo(()=>JSON.stringify(data[activeTab])!==JSON.stringify(saved[activeTab])||Object.values(security).some(Boolean)||(['requisites','successor'].includes(activeTab)&&editingReq!==-1),[data,activeTab,saved,security,editingReq]);
 dirtyRef.current=dirty;
 const notify=useCallback(message=>{setToast(message);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),2800);},[]);
 const completeNavigation=useCallback(id=>{if(!tabIds.has(id))return;setActiveTab(id);setEditingReq(-1);setPendingTab('');onTabChange?.(id);},[onTabChange]);
 const requestNavigation=useCallback(id=>{if(!tabIds.has(id)||id===activeTab)return;if(dirtyRef.current){setPendingTab(id);setDialog({kind:'dirty'});return;}completeNavigation(id);},[activeTab,completeNavigation]);
 useEffect(()=>{registerGuard?.(continueNavigation=>{if(dirtyRef.current){setPendingTab('');setDialog({kind:'dirty',continueNavigation});}else continueNavigation();});return()=>registerGuard?.(null);},[registerGuard]);
 useEffect(()=>{if(tabIds.has(initialTab)&&initialTab!==activeTab){if(dirtyRef.current){setPendingTab(initialTab);setDialog({kind:'dirty'});}else{setActiveTab(initialTab);}}},[initialTab]);
 useEffect(()=>{const leave=e=>{if(dirtyRef.current){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',leave);return()=>window.removeEventListener('beforeunload',leave);},[]);
 useEffect(()=>{if(!dialog&&!requestOpen)return;returnFocus.current=document.activeElement;const previous=document.body.style.overflow;document.body.style.overflow='hidden';const focusFirst=dialogRef.current?.querySelector('button,input,[tabindex="0"]');focusFirst?.focus();function keys(e){if(e.key==='Escape'){e.preventDefault();setDialog(null);setRequestOpen(false);}if(e.key==='Tab'&&dialogRef.current){const els=[...dialogRef.current.querySelectorAll('button,input,select,textarea,[tabindex="0"]')].filter(x=>!x.disabled);if(!els.length)return;const first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}document.addEventListener('keydown',keys);return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',keys);returnFocus.current?.focus?.();};},[!!dialog||requestOpen]);
 useEffect(()=>{if(dialog)dialogRef.current?.querySelector('button,input,[tabindex="0"]')?.focus();},[dialog?.kind]);
 useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
 const change=(tab,key,value)=>setData(prev=>({...prev,[tab]:{...prev[tab],[key]:value}}));
 const cancelChanges=()=>{setLoginError('');setData(prev=>({...prev,[activeTab]:clone(saved[activeTab])}));notify('Изменения отменены');};
 const save=()=>{if(statusError()){notify(statusError());return;}setSaved(prev=>({...prev,[activeTab]:clone(data[activeTab])}));if(activeTab==='contacts')updateProfileSession({contacts:data.contacts});if(activeTab==='personal'){updateProfileSession({personal:data.personal,...(incomplete?{personalComplete:true,needsPersonalData:false}:{})});onSaveDeliveryProfile?.(data.personal);}notify('Изменения сохранены');};
 const discardAndGo=()=>{dirtyRef.current=false;setSecurity({loginCurrent:'',loginNew:'',loginAgain:'',financialCurrent:'',financialNew:'',financialAgain:''});setEditingReq(-1);setData(prev=>({...prev,[activeTab]:clone(saved[activeTab])}));const next=pendingTab;const continuation=dialog?.continueNavigation;setDialog(null);if(next)completeNavigation(next);else continuation?.();};
 const saveAndGo=()=>{if(['requisites','successor'].includes(activeTab)&&editingReq!==-1){notify('Завершите форму и подтвердите финансовым паролем или выберите «Не сохранять»');return;}if(activeTab==='security'&&Object.values(security).some(Boolean)){notify('Сохраните пароль кнопкой в его карточке или выберите «Не сохранять»');return;}if(statusError()){notify(statusError());return;}setSaved(prev=>({...prev,[activeTab]:clone(data[activeTab])}));if(activeTab==='contacts')updateProfileSession({contacts:data.contacts});if(activeTab==='personal'){updateProfileSession({personal:data.personal,...(incomplete?{personalComplete:true,needsPersonalData:false}:{})});onSaveDeliveryProfile?.(data.personal);}setSecurity({loginCurrent:'',loginNew:'',loginAgain:'',financialCurrent:'',financialNew:'',financialAgain:''});dirtyRef.current=false;const next=pendingTab;const continuation=dialog?.continueNavigation;setDialog(null);notify('Изменения сохранены');if(next)completeNavigation(next);else continuation?.();};
 const statusError=()=>{if(!dirty)return '';const tabData=data[activeTab];if(activeTab==='contacts'&&!emailOK(tabData.email))return 'Проверьте адрес email';if(activeTab==='personal'&&incomplete&&['firstName','lastName','country','city'].some(k=>!tabData[k]?.trim()))return 'Заполните имя, фамилию, страну и город';if(activeTab==='personal'&&!marketplace&&tabData.latinName&&!/^[a-zA-Z ’'-]+$/.test(tabData.latinName))return 'Введите имя и фамилию латиницей';if(activeTab==='personal'&&(!/^[a-z0-9]{4,30}$/.test(tabData.login)||loginError))return loginError||'Используйте от 4 до 30 строчных латинских букв и цифр';return '';};
 const uploadPhoto=file=>{if(!file)return;if(file.size>5*1024*1024){notify('Файл больше 5 МБ');return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)){notify('Выберите JPG, PNG или WEBP');return;}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{if(img.naturalWidth<200||img.naturalHeight<200){notify('Изображение должно быть не меньше 200 × 200 px');return;}setDialog({kind:'crop',src:String(reader.result)});};img.onerror=()=>notify('Не удалось прочитать изображение');img.src=String(reader.result);};reader.readAsDataURL(file);};
 const addRequestFiles=files=>{const selected=[...requestFiles,...Array.from(files||[])];if(selected.length>5){notify('Можно приложить не более 5 файлов');return;}if(selected.some(file=>file.size>10*1024*1024)){notify('Размер каждого файла должен быть не больше 10 МБ');return;}if(selected.some(file=>!['image/jpeg','image/png','application/pdf'].includes(file.type))){notify('Принимаются только JPG, PNG и PDF');return;}setRequestFiles(selected);};
 const submitRequest=()=>{const date=requestDraft['Дата рождения'];if(date&&(dateInputError(date)||parseDate(date)>adultBirthDate)){notify('Укажите дату рождения участника от 18 лет');return;}if(!Object.entries(requestDraft).some(([k,v])=>k!=='Комментарий'&&String(v).trim())){notify('Заполните хотя бы одно новое значение');return;}setRequestOpen(false);setRequestSent(true);updateProfileSession({requestPending:true});notify('Заявка подготовлена');};
 const verifyEmail=()=>{setDialog({kind:'verify',label:'Подтвердить email',contact:data.contacts.email});};
 const securitySave=async kind=>{
  const current=security[kind+'Current'],next=security[kind+'New'],again=security[kind+'Again'];
  const needsCurrent=kind==='login'||sharedProfile.financialPasswordSet;
  const validCurrent=kind==='login'?await matchesLocalLoginPassword(current):await matchesLocalFinancialPassword(current);
  if((needsCurrent&&!validCurrent)||!passOK(next)||next!==again){notify(next!==again?'Пароли не совпадают':'Проверьте поля пароля');return;}
  if(kind==='financial'&&await matchesLocalLoginPassword(next)){notify('Финансовый пароль должен отличаться от пароля для входа');return;}
  if(kind==='financial')await setLocalFinancialPassword(next);
  else await setLocalLoginPassword(next);
  if(needsCurrent)updateProfileSession({financialHoldUntil:Date.now()+86400000});
  setSecurity(p=>({...p,[kind+'Current']:'',[kind+'New']:'',[kind+'Again']:''}));
  notify(kind==='financial'&&!sharedProfile.financialPasswordSet?'Финансовый пароль создан':'Пароль изменён');
 };
 const addOrUpdateRequisite=()=>{if(holdUntil>Date.now()){notify('Финансовые операции станут доступны '+deadline(holdUntil));return;}if(!reqDraft.bank?.trim()||!(reqDraft.account?.trim()||editingReq>=0&&reqDraft.masked)||!reqDraft.tax?.trim()||reqDraft.recipientType==='Юрлицо'&&!reqDraft.company?.trim()||reqDraft.recipientType==='ИП / самозанятый'&&!reqDraft.recipient?.trim()||reqDraft.recipientType!=='Физлицо'&&(!reqDraft.registration?.trim()||!reqDraft.legalCity?.trim()||!reqDraft.legalAddress?.trim()||!reqDraft.legalPostal?.trim()||!reqDraft.phone?.trim()||!emailOK(reqDraft.email))){notify('Заполните обязательные реквизиты');return;}setDialog({kind:'financial-confirm',action:'Сохранить реквизиты'});};
 const confirmRequisite=()=>{const items=[...data.requisites.items];const entry={...reqDraft,account:'',recipient:reqDraft.recipientType==='Физлицо'?[data.personal.firstName,data.personal.lastName].join(' '):reqDraft.recipientType==='Юрлицо'?reqDraft.company:reqDraft.recipient,masked:reqDraft.account?'•••• '+reqDraft.account.slice(-4):reqDraft.masked,primary:editingReq>=0?items[editingReq].primary:items.length===0,activatesAt:Date.now()+86400000};if(editingReq>=0)items[editingReq]=entry;else items.push(entry);setData(p=>({...p,requisites:{items}}));setSaved(p=>({...p,requisites:{items}}));updateProfileSession({requisites:{items}});setEditingReq(-1);setReqDraft(p=>({...p,account:'',tax:''}));setDialog(null);notify('Реквизиты сохранены');};
 const saveSuccessor=()=>{if(successorDraft.birthDate&&dateInputError(successorDraft.birthDate)){notify(dateInputError(successorDraft.birthDate));return;}if(!successorDraft.name||!successorDraft.relationship||successorDraft.relationship==='Другое'&&!successorDraft.otherRelationship.trim()||!successorDraft.phone||!emailOK(successorDraft.email)){notify('Заполните обязательные поля наследника');return;}setDialog({kind:'financial-confirm',action:'Сохранить наследника'});};
 const confirmSuccessor=()=>{const successor={person:{...successorDraft,added:new Intl.DateTimeFormat('ru-RU').format(new Date())}};setData(p=>({...p,successor}));setSaved(p=>({...p,successor}));updateProfileSession({successor});setEditingReq(-1);setDialog(null);notify('Наследник сохранён');};
 const switcher=(label,value,onChange)=> <div className="profile-setting-row"><div><strong>{label}</strong></div><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Switch')} value={value} onChange={onChange} ariaLabel={label}/></div>;
 const saveButtons=<>{dirty&&<ProfileButton Shared={Shared} db={db} label="Отменить" onClick={cancelChanges}/>}<ProfileButton Shared={Shared} db={db} label="Сохранить" tone="Primary" disabled={!dirty||!!statusError()} onClick={()=>marketplace?setDialog({kind:'save-marketplace'}):save()}/></>;
 const saveActions=<div className="profile-save-actions">{saveButtons}</div>;
 const photoRequirements='JPG, PNG или WEBP · до 5 МБ · от 200 × 200 px';
 const renderPersonal=()=>{const d=data.personal;
  const displayId=marketplace?currentCellId(d.partnerId):d.partnerId;
  return <>
  <ProfileCard header={<ProfileCardHeader title="Личные данные" description={!marketplace&&document.documentElement.hasAttribute('data-gumloop-trial')?undefined:marketplace?"Ваши личные данные.":"Ваши основные данные партнёра."}/>}
   footer={marketplace?<ProfileCardFooter className="profile-save-actions">{saveButtons}</ProfileCardFooter>:null}>
   <div className="profile-photo-row"><div className="profile-avatar-edit" ref={avatarMenu}>{shownPhoto?<img src={shownPhoto} alt="Фото профиля"/>:<span>АС</span>}{shownPhoto?<ProfileIconButton Shared={Shared} db={db} label="Изменить фото" icon={<Shared.Icon name="Pencil"/>} onClick={()=>setPhotoMenu(v=>!v)}/>:<ProfileIconButton Shared={Shared} db={db} label="Загрузить фото" icon={<Shared.Icon name="Plus"/>} onClick={()=>avatarInput.current?.click()}/>}{photoMenu&&shownPhoto&&<div className="profile-photo-menu" role="menu"><ProfileButton Shared={Shared} db={db} size="48" tone="Soft" label="Загрузить фото" iconContent={<Shared.Icon name="Boris / Icon / Image"/>} onClick={()=>{setPhotoMenu(false);avatarInput.current?.click();}}/><ProfileButton Shared={Shared} db={db} size="48" tone="Soft" label="Удалить фото" iconContent={<Shared.Icon name="Boris / Icon / Trash action"/>} onClick={()=>{setPhoto('');setPhotoMenu(false);notify('Фото удалено');}}/></div>}<input ref={avatarInput} className="profile-hidden-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{uploadPhoto(e.target.files?.[0]);e.currentTarget.value='';}}/></div><div className="profile-top-identity"><div className="profile-partner-id"><span>{marketplace?"ID ячейки":"ID партнёра"}</span><strong>{displayId}</strong><CopyButton Shared={Shared} db={db} tone="Ghost" label="Скопировать ID" onClick={async()=>{try{await navigator.clipboard.writeText(displayId);notify('ID скопирован');}catch{notify('Не удалось скопировать ID');}}}/></div>{pack&&accountRole==='partner'&&<div><MemberPackage pack={pack}/></div>}{!shownPhoto&&<p className="profile-help">{photoRequirements}</p>}</div>{(!requestSent||marketplace)&&<div className="profile-photo-request"><ProfileButton Shared={Shared} db={db} size="48" label="Запросить изменение данных" disabled={requestSent} onClick={()=>setRequestOpen(true)}/></div>}</div>
   {requestSent&&<div className="profile-inline-note" role="status">{sharedProfile.requestPending?'Заявка подготовлена. Отправка в поддержку недоступна.':'Заявка на изменение данных на рассмотрении'}</div>}{incomplete&&<div className="profile-inline-note">Заполните данные: имя, фамилию, страну и город.</div>}
   <div className="profile-personal-sections">
    <section><h3>Основные данные</h3><div className="profile-grid profile-fields-grid">
     <ProfileField Shared={Shared} db={db} label="Имя *" value={d.firstName} disabled={!incomplete} onChange={v=>change('personal','firstName',v)}/><ProfileField Shared={Shared} db={db} label="Фамилия *" value={d.lastName} disabled={!incomplete} onChange={v=>change('personal','lastName',v)}/><ProfileField Shared={Shared} db={db} label="Дата рождения *" value={d.birthDate} disabled onChange={()=>{}}/><ProfileField Shared={Shared} db={db} label="Страна *" value={d.country} disabled={!incomplete} onChange={v=>change('personal','country',v)}/><ProfileField Shared={Shared} db={db} label="Город *" value={d.city} disabled={!incomplete} onChange={v=>change('personal','city',v)}/>
    </div></section>
    <section><h3>Данные профиля</h3><div className="profile-grid profile-fields-grid">
     <ProfileField Shared={Shared} db={db} label="Логин *" value={d.login} onChange={v=>{change('personal','login',v);setLoginError(v==='occupied-demo'?'Логин занят':'');}} error={loginError}/>{!marketplace&&<><ProfileField Shared={Shared} db={db} label="Имя и фамилия латиницей" placeholder="Для сертификатов" value={d.latinName} onChange={v=>change('personal','latinName',v)}/></>}
    </div></section>
    {!marketplace&&<section><h3>Почтовый адрес</h3><div className="profile-grid profile-fields-grid">
     <div className="profile-address-line"><ProfileField Shared={Shared} db={db} label="Адрес" value={d.address} onChange={v=>change('personal','address',v)}/></div>
     <ProfileSelect Shared={Shared} db={db} label="Область / регион" value={d.region} items={demoRegions} onChange={v=>change('personal','region',v)}/><ProfileField Shared={Shared} db={db} label="Почтовый индекс" value={d.postalCode} onChange={v=>change('personal','postalCode',v)}/>
    </div></section>}
    {!marketplace&&<section><h3>Статус спикера</h3><dl className="profile-speaker-status">{[['Онлайн-спикер',d.onlineSpeaker],['Оффлайн-спикер',d.offlineSpeaker]].map(([label,enabled])=><div key={label}><dt>{label}</dt><dd>{enabled?'Да':'Нет'}</dd></div>)}</dl></section>}
   </div>

  </ProfileCard></>};
 const renderContacts=()=>{const d=data.contacts;const social=[['website','Сайт','https://example.com'],['telegramChannel','Telegram-канал','t.me/channel'],['instagram','Instagram','instagram.com/username'],['facebook','Facebook','facebook.com/username'],['youtube','YouTube','youtube.com/@channel'],['tiktok','TikTok','tiktok.com/@username'],['vkontakte','ВКонтакте','vk.com/username']];return <div className="profile-contacts-grid">
  <ProfileCard title="Email" description="Адрес, указанный при регистрации." className="profile-contact-card"
   footer={!emailVerified&&<ProfileCardFooter className="profile-card-actions"><ProfileButton Shared={Shared} db={db} label="Подтвердить" tone="Primary" onClick={verifyEmail}/></ProfileCardFooter>}><ProfileField Shared={Shared} db={db} label="Email *" type="Email" value={d.email} disabled onChange={()=>{}} status={{text:emailVerified?'Подтверждён':'Не подтверждён',good:emailVerified}}/></ProfileCard>
  <ProfileCard title="Телефон" description="Номер, указанный при регистрации." className="profile-contact-card"
   footer={!phoneVerified&&<ProfileCardFooter className="profile-card-actions"><ProfileButton Shared={Shared} db={db} label="Подтвердить" tone="Primary" onClick={()=>setDialog({kind:'verify-phone'})}/></ProfileCardFooter>}><ProfileField Shared={Shared} db={db} label="Телефон *" type="Phone" value={d.phone} disabled countryCode={countryForPhone(d.phone)} onChange={()=>{}} status={{text:phoneVerified?'Подтверждён':'Не подтверждён',good:phoneVerified}}/></ProfileCard>
  {!marketplace&&<><ProfileCard title="Мессенджер для связи" description="Эти контакты видят ваш спонсор и лично приглашённые вами участники." className="profile-contact-card profile-contact-wide"><div className="profile-grid"><ProfileSelect Shared={Shared} db={db} label="Мессенджер" value={d.messenger} items={['Telegram','WhatsApp','Viber']} onChange={v=>change('contacts','messenger',v)} leadingIcon={<BrandIcon name={d.messenger}/>} optionIcon={v=><BrandIcon name={v}/>}/><ProfileField Shared={Shared} db={db} label="Номер или username" value={samePhone?d.phone:d.messengerContact} disabled={samePhone} onChange={v=>change('contacts','messengerContact',v)}/></div><div className="profile-checkbox"><Shared.Toggle group={db.components.find(c=>c.name==='Boris / Checkbox')} value={samePhone} onChange={v=>change('contacts','samePhone',v)} ariaLabel="Совпадает с основным телефоном"/><span>Совпадает с основным телефоном</span></div></ProfileCard>
  <ProfileCard title="Telegram-бот компании" description="Получайте уведомления и напоминания в Telegram." className="profile-contact-card profile-contact-wide"><p className="profile-bot-status">{telegram?`Подключён: @${telegram}`:'Telegram не подключён'}</p><div className="profile-card-actions"><ProfileButton Shared={Shared} db={db} label={telegram?'Отключить':'Подключить'} onClick={()=>setDialog({kind:telegram?'disconnect-bot':'link-bot'})}/></div></ProfileCard>
  <ProfileCard title="Соцсети и сайт" description="Ссылки могут быть указаны целиком или как имя пользователя." className="profile-contact-card profile-social-card"><div className="profile-grid profile-social-grid">{social.map(([key,label,placeholder])=><ProfileField key={key} Shared={Shared} db={db} label={label} value={d[key]} placeholder={placeholder} leadingIcon={<BrandIcon name={key} colored={!!d[key]?.trim()}/>} onChange={v=>change('contacts',key,v)}/>)}</div></ProfileCard></>}
 </div>};
 const renderSecurity=()=> <>{holdUntil>Date.now()&&<p className="profile-inline-note" role="status">Финансовые операции станут доступны {deadline(holdUntil)}</p>}<div className={marketplace?"profile-security-grid store-security-grid":"profile-security-grid"}>{(marketplace?[['login','Пароль для входа']]:[['login','Пароль для входа'],['financial','Финансовый пароль']]).map(([kind,title])=>kind==='login'&&googleCreated?<ProfileCard key={kind} title={title} description="Вы вошли через Google. Чтобы входить по email, создайте пароль."><div className="profile-card-actions"><ProfileButton {...{Shared,db}} label="Создать пароль" tone="Primary" onClick={()=>setDialog({kind:'create-login-code'})}/></div></ProfileCard>:<ProfileCard key={kind} title={title} description={kind==='financial'&&!sharedProfile.financialPasswordSet?'Создаётся при первой финансовой операции.':''}>
  <div className="profile-grid profile-one-column">{(kind==='login'||sharedProfile.financialPasswordSet)&&<ProfileField Shared={Shared} db={db} label="Текущий пароль *" type="Password" value={security[kind+'Current']} onChange={v=>setSecurity(p=>({...p,[kind+'Current']:v}))}/>}<ProfileField Shared={Shared} db={db} label="Новый пароль *" type="Password" value={security[kind+'New']} onChange={v=>setSecurity(p=>({...p,[kind+'New']:v}))} showPasswordRules/><ProfileField Shared={Shared} db={db} label="Повторите пароль *" type="Password" value={security[kind+'Again']} onChange={v=>setSecurity(p=>({...p,[kind+'Again']:v}))}/></div>{kind==='financial'&&<button className="profile-text-link" type="button" onClick={()=>setDialog({kind:'restore-financial'})}>Забыли финансовый пароль?</button>}<div className="profile-card-actions"><ProfileButton Shared={Shared} db={db} size="48" label={marketplace?'Сохранить':kind==='financial'&&!sharedProfile.financialPasswordSet?'Создать финансовый пароль':'Изменить пароль'} tone="Primary" disabled={marketplace&&(!security.loginCurrent||!passOK(security.loginNew)||security.loginNew!==security.loginAgain)} onClick={()=>securitySave(kind)}/></div>
 </ProfileCard>)}<StoreGoogleConnection key={scenario} {...{Shared,db,scenario}} email={data.contacts.email}/></div></>;
 const renderRequisites=()=>{const items=data.requisites.items;return <>
  {items.length===0?<ProfileCard title="Реквизиты для выплат" description="Ячейка VR-100024. Добавьте реквизиты, чтобы получать выплаты."><EmptyState className="profile-empty" illustration="requisites" title="У вас пока нет реквизитов" titleAs="p"><ProfileButton Shared={Shared} db={db} label="Добавить реквизиты" tone="Primary" onClick={()=>setEditingReq(-2)}/></EmptyState></ProfileCard>:<ProfileCard title="Реквизиты для выплат" description="У одного набора реквизитов может быть статус основного."><div className="profile-requisite-list">{items.map((item,index)=><article className="profile-successor-card profile-requisite-card" key={index}><div className="profile-successor-person"><span className="profile-requisite-avatar" aria-hidden="true"><img src={navAssets['../../assets/navigation/wallet-linear.svg']} alt=""/></span><div><h3>{item.recipient}</h3><p>{item.primary&&<>Основной • </>}{item.recipientType}</p></div><div className="profile-card-actions profile-record-actions"> <ProfileButton Shared={Shared} db={db} size="40" label="Удалить" tone="DangerSoft" disabled={holdUntil>Date.now()||item.payoutPending||item.primary&&items.length>1} onClick={()=>setDialog({kind:'financial-confirm',action:'Удалить реквизиты',index})}/>{!item.primary&&<ProfileButton Shared={Shared} db={db} size="40" label="Сделать основным" onClick={()=>{setData(p=>({...p,requisites:{items:p.requisites.items.map((r,i)=>({...r,primary:i===index}))}}));notify('Основные реквизиты изменены');}}/>}<ProfileButton Shared={Shared} db={db} size="40" label="Изменить" disabled={holdUntil>Date.now()||item.payoutPending} onClick={()=>{setReqDraft(item);setEditingReq(index);}}/></div></div><dl className="profile-successor-details profile-requisite-details"><div><dt>Банк</dt><dd>{item.bank}</dd></div><div><dt>Счёт</dt><dd>{item.masked}</dd></div></dl>{item.activatesAt>Date.now()&&<p className="profile-requisite-activation">Активируются {deadline(item.activatesAt)}</p>}{item.payoutPending&&<p>По этим реквизитам выполняется выплата</p>}</article>)}</div><div className="profile-card-actions"><ProfileButton Shared={Shared} db={db} label="Добавить реквизиты" tone="Primary" onClick={()=>setEditingReq(-2)}/></div></ProfileCard>}
  {editingReq!==-1||scenario==='requisite-form'?<ProfileCard title={editingReq>=0?'Изменить реквизиты':'Добавить реквизиты'}><div className="profile-grid"><ProfileSelect Shared={Shared} db={db} label="Тип получателя *" value={reqDraft.recipientType} items={['Физлицо','ИП / самозанятый','Юрлицо']} onChange={v=>setReqDraft(p=>({...p,recipientType:v}))}/>{reqDraft.recipientType==='Юрлицо'&&<ProfileField Shared={Shared} db={db} label="Название компании *" value={reqDraft.company} onChange={v=>setReqDraft(p=>({...p,company:v}))}/>}{reqDraft.recipientType!=='Юрлицо'&&<ProfileField {...{Shared,db}} label="ФИО получателя *" value={reqDraft.recipientType==='Физлицо'?[data.personal.firstName,data.personal.lastName].join(' '):reqDraft.recipient} disabled={reqDraft.recipientType==='Физлицо'} onChange={v=>setReqDraft(p=>({...p,recipient:v}))}/>} {reqDraft.recipientType!=='Физлицо'&&<ProfileField Shared={Shared} db={db} label="Регистрационный номер *"  value={reqDraft.registration} onChange={v=>setReqDraft(p=>({...p,registration:v}))}/>}<ProfileField Shared={Shared} db={db} label="Налоговый номер *" value={reqDraft.tax} onChange={v=>setReqDraft(p=>({...p,tax:v}))}/>{reqDraft.recipientType!=='Физлицо'&&<ProfileField Shared={Shared} db={db} label="Номер плательщика НДС" value={reqDraft.vat} onChange={v=>setReqDraft(p=>({...p,vat:v}))}/>}<ProfileField Shared={Shared} db={db} label="Банк получателя *" value={reqDraft.bank} onChange={v=>setReqDraft(p=>({...p,bank:v}))}/><ProfileField Shared={Shared} db={db} label="IBAN или номер счёта *" value={reqDraft.account} onChange={v=>setReqDraft(p=>({...p,account:v}))}/><ProfileField Shared={Shared} db={db} label="SWIFT / BIC" value={reqDraft.swift} onChange={v=>setReqDraft(p=>({...p,swift:v}))}/>{reqDraft.recipientType!=='Физлицо'&&<><ProfileSelect Shared={Shared} db={db} label="Страна юридического адреса *" value={reqDraft.legalCountry} items={profileCountries} onChange={v=>setReqDraft(p=>({...p,legalCountry:v}))}/><ProfileField Shared={Shared} db={db} label="Город *" value={reqDraft.legalCity} onChange={v=>setReqDraft(p=>({...p,legalCity:v}))}/><ProfileField Shared={Shared} db={db} label="Улица, дом *" value={reqDraft.legalAddress} onChange={v=>setReqDraft(p=>({...p,legalAddress:v}))}/><ProfileField Shared={Shared} db={db} label="Индекс *" value={reqDraft.legalPostal} onChange={v=>setReqDraft(p=>({...p,legalPostal:v}))}/><ProfileField Shared={Shared} db={db} label="Контактный телефон *" type="Phone" value={reqDraft.phone} onChange={v=>setReqDraft(p=>({...p,phone:v}))}/><ProfileField Shared={Shared} db={db} label="Контактный email *" type="Email" value={reqDraft.email} onChange={v=>setReqDraft(p=>({...p,email:v}))}/></>}</div><div className="profile-card-actions profile-form-actions"><ProfileButton Shared={Shared} db={db} label="Отмена" onClick={()=>setEditingReq(-1)}/><ProfileButton Shared={Shared} db={db} label="Сохранить реквизиты" tone="Primary" onClick={addOrUpdateRequisite}/></div></ProfileCard>:null}
 </>};
 const renderSuccessor=()=>{const person=data.successor.person;return <><ProfileCard title="Наследник" description="Укажите, кому компания может передать доступ к вашему Бизнес-центру, если вы не сможете выполнять обязательства партнёра из-за болезни или смерти. Передача выполняется по заявлению и документам. После назначения наследнику направляется письмо на указанный email.">{person?<article className="profile-successor-card"><div className="profile-successor-person"><Shared.Avatar size={48} initials={person.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toLocaleUpperCase('ru')}/> <div><h3>{person.name}</h3><p>{person.relationship==='Другое'?person.otherRelationship:person.relationship} • Добавлен {person.added}</p></div><div className="profile-card-actions profile-record-actions"><ProfileButton Shared={Shared} db={db} size="40" label="Удалить" tone="DangerSoft" onClick={()=>setDialog({kind:'financial-confirm',action:'Удалить наследника'})}/><ProfileButton Shared={Shared} db={db} size="40" label="Изменить" onClick={()=>{setSuccessorDraft(person);setEditingReq(0);}}/></div></div><dl className="profile-successor-details"><div><dt>Телефон</dt><dd>{person.phone}</dd></div><div><dt>Email</dt><dd>{person.email}</dd></div>{person.birthDate&&<div><dt>Дата рождения</dt><dd>{person.birthDate}</dd></div>}</dl></article>:<EmptyState className="profile-empty" illustration="successor" title="Наследник пока не указан" titleAs="p"><ProfileButton Shared={Shared} db={db} label="Указать наследника" tone="Primary" onClick={()=>setEditingReq(0)}/></EmptyState>}</ProfileCard>{editingReq===0&&<ProfileCard title={person?'Изменить наследника':'Указать наследника'}><div className="profile-grid"><ProfileField Shared={Shared} db={db} label="Фамилия, имя, отчество *" value={successorDraft.name} onChange={v=>setSuccessorDraft(p=>({...p,name:v}))}/><ProfileSelect Shared={Shared} db={db} label="Кем приходится *" value={successorDraft.relationship} items={relationshipOptions} onChange={v=>setSuccessorDraft(p=>({...p,relationship:v}))}/>{successorDraft.relationship==='Другое'&&<ProfileField Shared={Shared} db={db} label="Укажите кем приходится *" value={successorDraft.otherRelationship} onChange={v=>setSuccessorDraft(p=>({...p,otherRelationship:v}))}/>}<ProfileField Shared={Shared} db={db} label="Дата рождения" type="Date" value={successorDraft.birthDate} onChange={v=>setSuccessorDraft(p=>({...p,birthDate:v}))}/><ProfileField Shared={Shared} db={db} label="Телефон *" type="Phone" defaultCountry={data.personal.country} value={successorDraft.phone} onChange={v=>setSuccessorDraft(p=>({...p,phone:v}))}/><ProfileField Shared={Shared} db={db} label="Email *" type="Email" value={successorDraft.email} onChange={v=>setSuccessorDraft(p=>({...p,email:v}))}/></div><div className="profile-card-actions profile-form-actions"><ProfileButton Shared={Shared} db={db} label="Отмена" onClick={()=>setEditingReq(-1)}/><ProfileButton Shared={Shared} db={db} label="Сохранить наследника" tone="Primary" onClick={saveSuccessor}/></div></ProfileCard>}</>};
 const deletionCard=<ProfileCard title="Удаление аккаунта" description={deletionPending?"Заявка на удаление рассматривается. Её можно отозвать.":"Удаление обрабатывает поддержка. Отправка заявки не удалит аккаунт автоматически."} className={marketplace?"profile-danger-card account-delete-section":"profile-danger-card"}>{!marketplace&&<p>После обработки заявки имя и платёжные данные будут удалены. Покупки и структура сохранятся в обезличенном виде, а ячейки станут неактивными. Балансовый счёт будет возвращён.</p>}<ProfileButton Shared={Shared} db={db} tone={deletionPending?"Outline":"DangerSoft"} label={deletionPending?"Отозвать заявку":"Удалить аккаунт"} onClick={()=>deletionPending?(updateProfileSession({deletionPending:false}),notify("Заявка отозвана")):setDialog({kind:'delete-account'})}/></ProfileCard>;
 const renderSettings=()=>{const d=data.settings;return <><ProfileCard title="Язык и часовой пояс" description="Часовой пояс используется для календаря и уведомлений. Время в кабинете — GMT+3."><div className="profile-grid"><ProfileSelect Shared={Shared} db={db} label="Язык кабинета" value={locale==='en'?'English':'Русский'} items={['Русский','English']} onChange={v=>setLocale(v==='English'?'en':'ru')}/><ProfileField Shared={Shared} db={db} label="Часовой пояс" value={zoneLabel()} disabled readOnlyHint="Определяется по настройкам устройства"/><ProfileSelect Shared={Shared} db={db} label="Тема" value={d.theme} items={['Светлая','Тёмная','Как в системе']} onChange={v=>{change('settings','theme',v);setSaved(p=>({...p,settings:{...p.settings,theme:v}}));onTheme?.(v==='Тёмная'?'dark':v==='Светлая'?'light':'system');notify('Тема изменена');}}/></div></ProfileCard>
  <ProfileCard title="Приватность">{switcher('Скрывать суммы вознаграждений',d.hideRewards,v=>{change('settings','hideRewards',v);setSaved(p=>({...p,settings:{...p.settings,hideRewards:v}}));notify('Настройка пока недоступна в других разделах');})}</ProfileCard>
  <ProfileCard title="Уведомления" description="Выберите каналы для каждого типа уведомлений."><NotificationChannels {...{Shared,db}} deliveryOnly/></ProfileCard>
  <ProfileCard title="Telegram-бот компании" description="Уведомления и напоминания в Telegram."><p>{telegram?'Подключён: @'+telegram:'Telegram не подключён'}</p><div className="profile-card-actions"><ProfileButton {...{Shared,db}} label={telegram?'Отключить':'Подключить'} onClick={()=>setDialog({kind:telegram?'disconnect-bot':'link-bot'})}/></div></ProfileCard>
  {deletionCard}
 </>};
 const views={personal:renderPersonal,contacts:renderContacts,security:renderSecurity,requisites:renderRequisites,successor:renderSuccessor,settings:renderSettings};
 const renderTab=()=>{
  return views[activeTab]();
 };
 const tabPrefix=marketplace?'store-account-tab-':'profile-tab-';
 const panelId=marketplace?'store-account-panel':'profile-panel';
 const tabDirty=dirty;
 const saveVisible=activeTab!=='settings'&&activeTab!=='security'&&activeTab!=='requisites'&&activeTab!=='successor';
 if(scenario==='loading')return <div className="profile profile-state" role="status" aria-label="Загрузка профиля"><div className="profile-skeleton"/><div className="profile-skeleton"/><div className="profile-skeleton"/></div>;
 if(scenario==='error'&&!recovered)return <CabinetErrorState title="Не удалось загрузить профиль" Shared={Shared} db={db} onRetry={()=>setRecovered(true)}/>;
 return <div className="profile" data-profile-scenario={scenario}>
  <div className="profile-layout"><div className="profile-navigation shared-catalog-toolbar"><SegmentedTabs surface="page" className="store-category-tabs" label={marketplace?'Разделы аккаунта':'Разделы профиля'} idPrefix={tabPrefix} panelId={panelId} value={navigation?.value??activeTab} onChange={navigation?.onChange??requestNavigation} items={navigation?.items??profileTabs.map(item=>({value:item.id,label:<>{item.label}{((item.id==='contacts'&&(!emailVerified||!phoneVerified))||(item.id==='successor'&&!data.successor.person))&&<span className="profile-tab-dot" aria-hidden="true"/>}</>}))}/></div>
   <main className="profile-content" id={panelId} role="tabpanel" aria-labelledby={tabPrefix+(navigation?.value??activeTab)}><div className="profile-sections">{children||renderTab()}</div>{!marketplace&&!children&&saveVisible&&<div className="profile-save-bar"><span>{dirty?'Есть несохранённые изменения':'Все изменения сохранены'}</span>{saveActions}</div>}{marketplace&&!children&&activeTab==='personal'&&deletionCard}</main>
  </div>
  {toast&&<div className="profile-toast" role="status">{toast}</div>}
  <ProfileOverlay open={requestOpen} onClose={()=>setRequestOpen(false)}><section ref={dialogRef} className="profile-dialog profile-request-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-request-title"><div className="profile-request-scroll"><div className="profile-request-header"><h2 id="profile-request-title">Запросить изменение данных</h2><p>Выберите, какие данные хотите изменить, и укажите новое значение.</p></div><div className="profile-request-form">
   <ProfileField Shared={Shared} db={db} label="Имя" value={requestDraft['Имя']||''} onChange={v=>setRequestDraft(p=>({...p,'Имя':v}))} placeholder="Новое имя"/>
   <ProfileField Shared={Shared} db={db} label="Фамилия" value={requestDraft['Фамилия']||''} onChange={v=>setRequestDraft(p=>({...p,'Фамилия':v}))} placeholder="Новая фамилия"/>
   <ProfileField Shared={Shared} db={db} label="Дата рождения" type="Date" latestDate={adultBirthDate} value={requestDraft['Дата рождения']||''} onChange={v=>setRequestDraft(p=>({...p,'Дата рождения':v}))}/>
   <ProfileSelect Shared={Shared} db={db} label="Страна" searchable value={requestDraft['Страна']||''} items={profileCountries} onChange={v=>setRequestDraft(p=>({...p,'Страна':v}))}/>
   <ProfileField Shared={Shared} db={db} label="Город" value={requestDraft['Город']||''} onChange={v=>setRequestDraft(p=>({...p,'Город':v}))} placeholder="Новый город"/>
   <MultilineField label="Комментарий" value={requestDraft['Комментарий']||''} onChange={value=>setRequestDraft(p=>({...p,'Комментарий':value}))} placeholder="Дополнительная информация"/>
   <FileUpload {...{Shared,db}} files={requestFiles} onAdd={addRequestFiles} onRemove={index=>setRequestFiles(files=>files.filter((_,i)=>i!==index))} accept="image/jpeg,image/png,application/pdf" description="Документы для подтверждения страны или города — JPG, PNG, PDF, до 5 файлов по 10 МБ." groupLabel="Документы для заявки" buttonLabel="Выбрать документы" inputLabel="Выбрать документы для заявки" dropLabel="Перетащите документы сюда"/>
  </div></div><div className="profile-dialog-actions profile-request-actions"><ProfileButton Shared={Shared} db={db} label="Отмена" onClick={()=>setRequestOpen(false)}/><ProfileButton Shared={Shared} db={db} label="Отправить заявку" tone="Primary" disabled={!Object.entries(requestDraft).some(([k,v])=>k!=='Комментарий'&&String(v).trim())} onClick={submitRequest}/></div></section></ProfileOverlay>
  <ProfileOverlay open={!!dialog} onClose={()=>setDialog(null)}><section ref={dialogRef} className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title">{dialog&&<DialogContents key={dialog.kind} {...{setSaved,dialog,setDialog,Shared,db,notify,discardAndGo,saveAndGo,save,photo,setPhoto,confirmRequisite,confirmSuccessor,data,setData,accountRole,deletionCells,requestNavigation,toast,navigate}}/>}</section></ProfileOverlay>
 </div>;
}
function ProfileCodeResend({phone,onResend}){
 const key=phone?'phoneResendAt':'emailResendAt';
 const resendAt=useProfileSession()[key];
 const [now,setNow]=useState(Date.now);
 const remaining=resendAt?Math.max(0,Math.ceil((resendAt-now)/1000)):phone?60:0;
 useEffect(()=>{
  if(!resendAt&&phone){
   const time=Date.now();
   setNow(time);
   updateProfileSession({[key]:time+60000});
   return;
  }
  if(!resendAt||resendAt<=Date.now()){setNow(Date.now());return;}
  const timer=setInterval(()=>{
   const time=Date.now();
   setNow(time);
   if(time>=resendAt)clearInterval(timer);
  },250);
  return ()=>clearInterval(timer);
 },[key,phone,resendAt]);
 return <button type="button" className="profile-code-resend" disabled={remaining>0} onClick={event=>{
  const time=Date.now();
  if(time<resendAt||onResend()===false)return;
  setNow(time);
  updateProfileSession({[key]:time+60000});
  event.currentTarget.closest('[role="dialog"]')?.querySelector('input')?.focus();
 }}>{remaining?resendLabel(remaining):phone?t('Отправить повторно'):'Отправить письмо повторно'}</button>;
}

export function DialogContents({financialAction,financialDisabled=false,dialog,setDialog,Shared,db,notify,discardAndGo,saveAndGo,save,photo,setPhoto,confirmRequisite,confirmSuccessor,data,setData,setSaved,accountRole,deletionCells=[],navigate}){
 const [zoom,setZoom]=useState(1),[crop,setCrop]=useState({x:0,y:0}),[croppedAreaPixels,setCroppedAreaPixels]=useState(null);
 const [value,setValue]=useState(''),[code,setCode]=useState(''),[error,setError]=useState('');
 const sharedProfile=useProfileSession();
 useEffect(()=>{if(dialog.kind==='crop'){setCrop({x:0,y:0});setZoom(1);setCroppedAreaPixels(null);}},[dialog.kind,dialog.src]);
 const checkingFinancialPassword=useRef(false);
 const activeFinancialDialog=useRef(true);
 const [checkingFinancial,setCheckingFinancial]=useState(false);
 useEffect(()=>{activeFinancialDialog.current=true;return()=>{activeFinancialDialog.current=false;};},[]);
 const hasNegativeBonus=accountRole==='partner'&&deletionCells.some(cell=>cell.available<0);
 const button=(label,onClick,tone='Outline')=><ProfileButton {...{Shared,db,label,onClick,tone}}/>;
 const financialConfirmation=({label='Подтвердить',disabled=financialDisabled,onConfirm})=><>
  <ProfileField {...{Shared,db}} label="Финансовый пароль" type="Password" value={value} error={error}
   disabled={checkingFinancial} onChange={v=>{setValue(v);setError('');}}/>
  <button type="button" className="profile-text-link" disabled={checkingFinancial} onClick={()=>setDialog({kind:'restore-financial'})}>Забыли финансовый пароль?</button>
  <div className="profile-dialog-actions">
   <ProfileButton {...{Shared,db}} label="Отмена" disabled={checkingFinancial} onClick={()=>setDialog(null)}/>
   <ProfileButton {...{Shared,db,label}} tone="Primary" disabled={disabled||!value||checkingFinancial} onClick={async()=>{
    if(disabled||!value||checkingFinancialPassword.current)return;
    checkingFinancialPassword.current=true;
    setCheckingFinancial(true);
    try{
     const valid=await matchesLocalFinancialPassword(value);
     if(!activeFinancialDialog.current)return;
     if(!valid){setError('Неверный финансовый пароль');return;}
     onConfirm();
    }finally{
     checkingFinancialPassword.current=false;
     if(activeFinancialDialog.current)setCheckingFinancial(false);
    }
   }}/>
  </div>
 </>;
 if(dialog.kind==='save-marketplace')return <><h2 id="profile-dialog-title">Сохранить изменения?</h2><div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}{button('Сохранить',()=>{save();setDialog(null);},'Primary')}</div></>;
 if(dialog.kind==='dirty')return <><h2 id="profile-dialog-title">Сохранить изменения?</h2><p>На текущей вкладке есть несохранённые изменения.</p><div className="profile-dialog-actions profile-dirty-actions">{button('Назад',()=>setDialog(null))}{button('Не сохранять',discardAndGo)}{button('Сохранить',saveAndGo,'Primary')}</div></>;
 if(dialog.kind==='crop')return <><h2 id="profile-dialog-title">Обрезать фото</h2><div className="profile-crop-stage"><Cropper image={dialog.src} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_,area)=>setCroppedAreaPixels(area)}/></div><label className="profile-zoom">Масштаб<input type="range" min="1" max="3" step="0.05" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label><div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}<ProfileButton Shared={Shared} db={db} label="Сохранить" tone="Primary" disabled={!croppedAreaPixels} onClick={()=>{const area=croppedAreaPixels;if(!area)return;const img=new Image();img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=400;const ctx=canvas.getContext('2d');ctx.drawImage(img,area.x,area.y,area.width,area.height,0,0,400,400);setPhoto(canvas.toDataURL('image/jpeg',.9));setDialog(null);notify('Фото профиля обновлено');};img.src=dialog.src;}}/></div></>;
 if(['restore-financial','create-login-code'].includes(dialog.kind)){
  const financial=dialog.kind==='restore-financial';
  return <><h2 id="profile-dialog-title">{financial?'Восстановить финансовый пароль':'Создать пароль для входа'}</h2><p>Введите код из письма для {data.contacts.email}.</p>
   <ProfileField {...{Shared,db}} label="Код подтверждения" type="Code" value={code} error={error} onChange={v=>{setCode(v);setError('');}}/>
   <div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}<ProfileButton {...{Shared,db}} label="Продолжить" tone="Primary" disabled={code.length!==6} onClick={()=>{if(code!=='123456'){setError('Неверный код. Попробуйте ещё раз.');return;}setDialog({kind:financial?'reset-financial':'create-login'});}}/></div></>;
 }
 if(['reset-financial','create-login'].includes(dialog.kind)){
  const financial=dialog.kind==='reset-financial';
  return <><h2 id="profile-dialog-title">{financial?'Новый финансовый пароль':'Новый пароль для входа'}</h2>
   <ProfileField {...{Shared,db}} label="Новый пароль" type="Password" value={value} onChange={setValue} showPasswordRules/><ProfileField {...{Shared,db}} label="Повторите пароль" type="Password" value={code} error={error} onChange={v=>{setCode(v);setError('');}}/>
   <div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}<ProfileButton {...{Shared,db}} label="Сохранить пароль" tone="Primary" disabled={!passOK(value)||!code} onClick={async()=>{if(value!==code){setError('Пароли не совпадают');return;}if(financial){if(await matchesLocalLoginPassword(value)){setError('Пароль должен отличаться от пароля для входа');return;}await setLocalFinancialPassword(value);updateProfileSession({financialHoldUntil:Date.now()+86400000});}else{await setLocalLoginPassword(value);updateProfileSession({loginCreated:true});}setDialog(null);notify('Пароль сохранён');}}/></div></>;
 }
 if(dialog.kind==='verify-phone'||dialog.kind==='verify'){
  const phone=dialog.kind==='verify-phone';
  return <><h2 id="profile-dialog-title">{phone?'Подтвердить телефон':'Подтвердить email'}</h2>
   <p>{phone?'Введите код из SMS для номера':'Введите код из письма для адреса'} {phone?data.contacts.phone:data.contacts.email}.</p>
   <ProfileField {...{Shared,db}} label="Код подтверждения" type="Code" value={code} error={error} onChange={v=>{setCode(v);setError('');}}/>
   <ProfileCodeResend phone={phone} onResend={()=>{
    if(!phone&&new URLSearchParams(location.search).get('authReview')==='email-resend-error'){
     notify('Не удалось отправить письмо повторно. Попробуйте позже.');
     return false;
    }
    setCode('');
    setError('');
   }}/>
   <div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}<ProfileButton {...{Shared,db}} label="Подтвердить" tone="Primary" disabled={code.length!==6} onClick={()=>{
    if(code!=='123456'){setError('Неверный код. Попробуйте ещё раз.');return;}
    updateProfileSession({[phone?'phoneVerified':'emailVerified']:true});setDialog(null);notify(phone?'Телефон подтверждён':'Email подтверждён');
   }}/></div></>;
 }
 if(((dialog.kind==='delete-account'&&dialog.createPassword)||dialog.kind==='financial-confirm')&&!sharedProfile.financialPasswordSet)return <>
  <h2 id="profile-dialog-title">Создайте финансовый пароль</h2><p>Он понадобится для подтверждения операции.</p>
  <ProfileField {...{Shared,db}} type="Password" label="Новый финансовый пароль" value={value} onChange={v=>{setValue(v);setError('');}} showPasswordRules/>
  <ProfileField {...{Shared,db}} type="Password" label="Повторите пароль" value={code} onChange={v=>{setCode(v);setError('');}} error={error}/>
  <div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}<ProfileButton {...{Shared,db}} tone="Primary" label="Создать пароль" disabled={!passOK(value)||!code} onClick={async()=>{
   if(value!==code||await matchesLocalLoginPassword(value)){setError(value!==code?'Пароли не совпадают':'Пароль должен отличаться от пароля для входа');return;}
   setValue('');setCode('');setError('');await setLocalFinancialPassword(value);
  }}/></div></>;
 if(dialog.kind==='financial-confirm')return <>
  {!dialog.externalTitle&&<h2 id="profile-dialog-title">{dialog.action}</h2>}
  <p>Введите финансовый пароль.</p>
  {financialConfirmation({onConfirm:()=>{
   if(financialAction){financialAction();return;}
   if(dialog.action==='Сохранить наследника')confirmSuccessor();
   else if(dialog.action==='Удалить наследника'||dialog.action==='Удалить реквизиты'){
    const patch=dialog.action==='Удалить наследника'?{successor:{person:null}}:{requisites:{items:data.requisites.items.filter((_,i)=>i!==dialog.index)}};
    setData(p=>({...p,...patch}));setSaved(p=>({...p,...patch}));updateProfileSession(patch);setDialog(null);
   }else confirmRequisite();
  }})}
 </>;
 if(dialog.kind==='link-bot'){
  const url=new URL(location.href);url.search=new URLSearchParams({tab:'cabinet',page:'profile',profileTab:'contacts',intent:'telegram-start'}).toString();url.hash='';
  return <><h2 id="profile-dialog-title">Подключить Telegram-бот</h2><p>Для привязки нажмите «Начать» в боте. Одноразовая ссылка действует 15 минут.</p>
   <div className="profile-link-qr"><LinkQr url={url.href} label="QR-код предпросмотра привязки Telegram"/></div>
   <p className="profile-help">QR-код открывает предпросмотр привязки. Для подключения потребуется ссылка от Telegram-бота.</p>
   <div className="profile-dialog-actions">{button('Закрыть',()=>setDialog(null))}{button('Открыть предпросмотр',()=>setDialog({kind:'telegram-start'}),'Primary')}</div></>;
 }
 if(dialog.kind==='telegram-start')return <><h2 id="profile-dialog-title">Уведомления Virena</h2><p>Подключите уведомления для @{profileInitialData.contacts.messengerContact.slice(1)}.</p>
  <div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}{button('Начать',()=>{updateProfileSession({companyTelegram:profileInitialData.contacts.messengerContact.slice(1)});setDialog(null);},'Primary')}</div></>;
 if(dialog.kind==='disconnect-bot')return <><h2 id="profile-dialog-title">Отключить Telegram-бот?</h2><p>Уведомления в Telegram перестанут приходить.</p><div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}{button('Отключить',()=>{updateProfileSession({companyTelegram:''});setDialog(null);},'DangerSoft')}</div></>;
 if(dialog.kind==='delete-account')return <><h2 id="profile-dialog-title">Заявка на удаление аккаунта</h2>
  <p>{deletionCells.length>0&&'До удаления выведите деньги с бонусного счёта каждой ячейки. '}Остаток на балансовом счёте вернётся вам.</p>
  <div className="profile-deletion-cells" role="group" aria-label={deletionCells.length?'Остатки по ячейкам':'Остатки на счетах'}>
   {(deletionCells.length?deletionCells:[null]).map(cell=>{
    const balanceRows=cell?[
     ['Бонусный счёт',cell.available==null?null:Math.round(cell.available*100)],
     ['Балансовый счёт',cell.balance==null?null:Math.round(cell.balance*100)],
    ]:[['Балансовый счёт',profileAccountBalances.balance]];
    return <section key={cell?.id||'account'}>
     {cell&&<h3>{triangleCellLabels[cell.role]} <span>· {cell.id}</span></h3>}
     <Facts className="profile-deletion-balances" rows={balanceRows.map(([label,amount])=>[label,amount==null?'Нет данных':formatCents(amount)])}/>
    </section>;
   })}
  </div>
  {hasNegativeBonus&&<p role="alert">Погасите задолженность по бонусному счёту до отправки заявки.</p>}
  {!sharedProfile.financialPasswordSet?<><p>Чтобы подтвердить заявку, создайте финансовый пароль.</p>
   <div className="profile-dialog-actions">{button('Отмена',()=>setDialog(null))}<ProfileButton {...{Shared,db}} label="Создать финансовый пароль" disabled={hasNegativeBonus} tone="Primary" onClick={()=>setDialog({...dialog,createPassword:true})}/></div></>:<>
  <ProfileField {...{Shared,db}} label="Введите слово УДАЛИТЬ" value={code} onChange={setCode} disabled={checkingFinancial}/>
  {financialConfirmation({label:'Отправить заявку',disabled:code!=='УДАЛИТЬ'||hasNegativeBonus,onConfirm:()=>{
   updateProfileSession({deletionPending:true});setDialog(null);
  }})}</>}</>;


 return <><h2 id="profile-dialog-title">Действие</h2><div className="profile-dialog-actions">{button('Закрыть',()=>setDialog(null))}</div></>;
}
