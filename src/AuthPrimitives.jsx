import Checkbox from './ds/Checkbox.jsx';
import {SuccessMark} from './ds/AuthFeedback.jsx';
export {SuccessMark};
import React,{useState} from 'react';
import {SegmentedTabs} from './ds/SegmentedTabs.jsx';
export {SegmentedTabs};
import {t} from './i18n.js';

const authTabs=[['login','Вход'],['register','Регистрация']];

export function AuthTabs({value,onChange,disabled=false}){
 return <SegmentedTabs items={authTabs.map(([value,label])=>({value,label:t(label)}))} value={value} onChange={onChange} disabled={disabled} label={t('Вход или регистрация')} idPrefix="auth-tab-" panelId="auth-mode-panel"/>;
}

function TabsSurfaceExample({surface,title}){
 const [value,setValue]=useState('login');
 const [showExtra,setShowExtra]=useState(true);
 const [showCount,setShowCount]=useState(true);
 const [showBadge,setShowBadge]=useState(true);
 const [extraDisabled,setExtraDisabled]=useState(false);
 const prefix='catalog-'+surface+'-';
 const page=surface==='page';
 const items=[
  ...authTabs.map(([id,label])=>({value:id,label:t(label)})),
  {value:'attention',label:'Приглашённые, которым нужно напомнить об оплате',visible:page&&showExtra,
   disabled:extraDisabled,count:showCount?12:undefined,badge:showBadge?2:undefined,badgeLabel:'Новых: 2'},
 ];
 const selected=items.find(item=>item.value===value);
 return <section className="tabs-surface-example" data-surface={surface}>
   <h3>{title}</h3>
   <SegmentedTabs surface={surface} items={items} value={value} onChange={setValue} label={title}
     idPrefix={prefix} panelId={prefix+'panel'}/>
   <div id={prefix+'panel'} role="tabpanel" aria-labelledby={prefix+value}>{selected.label}</div>
   {page&&<div className="tabs-preview-controls">
    <label><Checkbox checked={showExtra} onChange={event=>{setShowExtra(event.target.checked);if(!event.target.checked&&value==='attention')setValue('login');}}/> Третья вкладка</label>
    <label><Checkbox checked={showCount} onChange={event=>setShowCount(event.target.checked)}/> Счётчик</label>
    <label><Checkbox checked={showBadge} onChange={event=>setShowBadge(event.target.checked)}/> Красный бейдж</label>
    <label><Checkbox checked={extraDisabled} onChange={event=>{setExtraDisabled(event.target.checked);if(event.target.checked&&value==='attention')setValue('login');}}/> Отключить третью вкладку</label>
   </div>}
 </section>;
}

export function AuthPrimitiveDemo({name,Shared,db}){
 const [toast,setToast]=useState(false);
 const [password,setPassword]=useState(''),[code,setCode]=useState(''),[date,setDate]=useState(''),[sponsor,setSponsor]=useState(''),[hasSponsor,setHasSponsor]=useState(true);
 const group=componentName=>db.components.find(c=>c.name===componentName);
 const tabsDemo=name==='Auth / Flow tabs';
 if(tabsDemo)return <div className="preview"><div className="tabs-surface-examples">
   <TabsSurfaceExample surface="card" title="На карточке"/>
   <TabsSurfaceExample surface="page" title="На фоне страницы"/>
 </div></div>;
 if(name==='Auth / Toast')return <div className="playground"><div className="preview"><div className="real-stage"><div className="catalog-toast"><Shared.Button group={group('Boris / Button')} choice={{Tone:'Primary',Size:'48'}} label="Показать уведомление" onClick={()=>setToast(true)}/>{toast&&<div className="auth-toast" role="status"><Shared.Icon name="Auth / Icon / Success" tintColor="#28734b"/>{t('Новый код отправлен')}<button type="button" aria-label="Закрыть уведомление" onClick={()=>setToast(false)}>×</button></div>}</div></div></div><div className="controls"><small>Уведомление появляется по действию и закрывается кнопкой.</small></div></div>;
 if(name==='Auth / Success')return <div className="playground"><div className="preview"><div className="real-stage"><SuccessMark Shared={Shared}/></div><div className="preview-status">{name}</div></div><div className="controls"><small>Значок из DS: Auth / Icon / Success.</small></div></div>;
 if(name==='Auth / Password rules')return <div className="playground"><div className="preview"><div className="real-stage"><Shared.Field group={group('Auth / Input')} embedded type="Password" label={t('Пароль')} placeholder={t('Введите пароль')} value={password} onChange={setPassword} showPasswordRules/></div><div className="preview-status" role="status">{password?t('Проверка пароля'):t('Введите пароль')}</div></div><div className="controls"><small>Правила обновляются при вводе.</small></div></div>;
 if(name==='Auth / Code')return <div className="playground"><div className="preview"><div className="real-stage"><Shared.Field group={group('Auth / Input')} embedded type="Code" label={t('Код подтверждения')} placeholder="123456" codeLength={6} value={code} onChange={setCode}/></div><div className="preview-status" role="status">{code?`${code.length}/6`:t('Введите код')}</div></div><div className="controls"><small>Введите или вставьте код подтверждения.</small></div></div>;
 if(name==='Auth / Date')return <div className="playground"><div className="preview"><div className="real-stage"><Shared.Field group={group('Auth / Input')} embedded type="Date" label={t('Дата рождения')} placeholder={t('ДД.ММ.ГГГГ')} value={date} onChange={setDate}/></div><div className="preview-status" role="status">{date||t('Введите дату рождения')}</div></div><div className="controls"><small>Дату можно ввести вручную или выбрать в календаре.</small></div></div>;
 if(name==='Auth / Sponsor switch')return <div className="playground"><div className="preview"><div className="real-stage"><section className="auth-sponsor-section" aria-label={t('Спонсор')}><div className="auth-sponsor-heading"><label id="catalog-sponsor-label" onClick={()=>setHasSponsor(v=>!v)}>{t('У меня есть спонсор')}</label><Shared.Toggle group={group('Boris / Switch')} value={hasSponsor} ariaLabel={t('У меня есть спонсор')} onChange={setHasSponsor}/></div><div className="auth-sponsor-reveal" data-open={hasSponsor} inert={!hasSponsor} aria-hidden={!hasSponsor}><div className="auth-sponsor-clip"><Shared.Field group={group('Auth / Input')} embedded label={t('Спонсор')} placeholder={t('ID или логин спонсора')} value={sponsor} onChange={setSponsor}/></div></div></section></div><div className="preview-status" role="status">{hasSponsor?t('Спонсор'):t('Подбор спонсора')}</div></div><div className="controls"><small>Переключатель раскрывает поле спонсора.</small></div></div>;
 return null;
}
