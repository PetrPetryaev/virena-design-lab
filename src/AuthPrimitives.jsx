import React,{useEffect,useRef,useState} from 'react';
import {t} from './i18n.js';
import './ds/segmented-tabs.css';

const authTabs=[['login','Вход'],['register','Регистрация']];

export function SegmentedTabs({items,value,onChange,disabled=false,label,idPrefix,panelId,className='',surface='card'}){
 const track=useRef(null);
 useEffect(()=>{const el=track.current,selected=el?.querySelector('[aria-selected=true]');if(!selected)return;const a=el.getBoundingClientRect(),b=selected.getBoundingClientRect();if(b.left<a.left)el.scrollLeft+=b.left-a.left;else if(b.right>a.right)el.scrollLeft+=b.right-a.right;},[value]);
 function keyDown(e){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const tabs=[...e.currentTarget.parentElement.querySelectorAll('[role="tab"]')].filter(tab=>!tab.disabled&&tab.getClientRects().length);
  if(!tabs.length)return;
  const index=tabs.indexOf(e.currentTarget);
  const next=tabs[e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];
  next.click();
  requestAnimationFrame(()=>next.focus());
 }
 return <div ref={track} className={'auth-flow-tabs '+className} data-surface={surface} role="tablist" aria-label={label}>
  {items.map(item=><button key={item.value} id={idPrefix+item.value} type="button" role="tab" aria-selected={value===item.value} aria-controls={panelId} tabIndex={value===item.value?0:-1} disabled={disabled||item.disabled} onClick={()=>onChange(item.value)} onKeyDown={keyDown}>{item.label}{item.count!==undefined&&<span className="segmented-count">{item.count}</span>}</button>)}
 </div>;
}
export function AuthTabs({value,onChange,disabled=false}){
 return <SegmentedTabs items={authTabs.map(([value,label])=>({value,label:t(label)}))} value={value} onChange={onChange} disabled={disabled} label={t('Вход или регистрация')} idPrefix="auth-tab-" panelId="auth-mode-panel"/>;
}

function TabsSurfaceExample({surface, title}){
 const [value,setValue]=useState('login');
 const prefix='catalog-'+surface+'-';
 const selected=authTabs.find(([id])=>id===value)[1];
 return <section className="tabs-surface-example" data-surface={surface}>
   <h3>{title}</h3>
   <SegmentedTabs surface={surface} items={authTabs.map(([value,label])=>({value,label:t(label)}))}
     value={value} onChange={setValue} label={title} idPrefix={prefix} panelId={prefix+'panel'}/>
   <div id={prefix+'panel'} role="tabpanel" aria-labelledby={prefix+value}>{t(selected)}</div>
 </section>;
}

export function AuthPrimitiveDemo({name,Shared,db}){
 const [toast,setToast]=useState(false);
 const [password,setPassword]=useState(''),[code,setCode]=useState(''),[date,setDate]=useState(''),[sponsor,setSponsor]=useState(''),[hasSponsor,setHasSponsor]=useState(true);
 const group=componentName=>db.components.find(c=>c.name===componentName);
 const tabsDemo=name==='Auth / Flow tabs';
 const iconDemo=name==='Auth / Success'||name==='Auth / Toast';
 const iconName=name==='Auth / Toast'?'Auth / Icon / Success':'Auth / Icon / Success';
 if(tabsDemo)return <div className="preview"><div className="tabs-surface-examples">
   <TabsSurfaceExample surface="card" title="На карточке"/>
   <TabsSurfaceExample surface="page" title="На фоне страницы"/>
 </div></div>;
 if(name==='Auth / Toast')return <div className="playground"><div className="preview"><div className="real-stage"><div className="catalog-toast"><Shared.Button group={group('Boris / Button')} choice={{Tone:'Primary',Size:'48'}} label="Показать уведомление" onClick={()=>setToast(true)}/>{toast&&<div className="auth-toast" role="status"><Shared.Icon name={iconName} tintColor="#28734b"/>{t('Новый код отправлен')}<button type="button" aria-label="Закрыть уведомление" onClick={()=>setToast(false)}>×</button></div>}</div></div></div><div className="controls"><small>Уведомление появляется по действию и закрывается кнопкой.</small></div></div>;
 if(iconDemo)return <div className="playground"><div className="preview"><div className="real-stage">{name==='Auth / Toast'?<div className="auth-toast" role="status"><Shared.Icon name={iconName} tintColor="#28734b"/>{t('Новый код отправлен')}</div>:<div className="auth-success-icon" aria-hidden="true"><Shared.Icon name={iconName} tintColor="#28734b"/></div>}</div><div className="preview-status">{name}</div></div><div className="controls"><small>Значок из DS: Auth / Icon / Success.</small></div></div>;
 if(name==='Auth / Password rules')return <div className="playground"><div className="preview"><div className="real-stage"><Shared.Field group={group('Auth / Input')} embedded type="Password" label={t('Пароль')} placeholder={t('Введите пароль')} value={password} onChange={setPassword} showPasswordRules/></div><div className="preview-status" role="status">{password?t('Проверка пароля'):t('Введите пароль')}</div></div><div className="controls"><small>Правила обновляются при вводе.</small></div></div>;
 if(name==='Auth / Code')return <div className="playground"><div className="preview"><div className="real-stage"><Shared.Field group={group('Auth / Input')} embedded type="Code" label={t('Код подтверждения')} placeholder="123456" codeLength={6} value={code} onChange={setCode}/></div><div className="preview-status" role="status">{code?`${code.length}/6`:t('Введите код')}</div></div><div className="controls"><small>Введите или вставьте код подтверждения.</small></div></div>;
 if(name==='Auth / Date')return <div className="playground"><div className="preview"><div className="real-stage"><Shared.Field group={group('Auth / Input')} embedded type="Date" label={t('Дата рождения')} placeholder={t('ДД.ММ.ГГГГ')} value={date} onChange={setDate}/></div><div className="preview-status" role="status">{date||t('Введите дату рождения')}</div></div><div className="controls"><small>Дату можно ввести вручную или выбрать в календаре.</small></div></div>;
 if(name==='Auth / Sponsor switch')return <div className="playground"><div className="preview"><div className="real-stage"><section className="auth-sponsor-section" aria-label={t('Спонсор')}><div className="auth-sponsor-heading"><label id="catalog-sponsor-label" onClick={()=>setHasSponsor(v=>!v)}>{t('У меня есть спонсор')}</label><Shared.Toggle group={group('Boris / Switch')} value={hasSponsor} ariaLabel={t('У меня есть спонсор')} onChange={setHasSponsor}/></div><div className="auth-sponsor-reveal" data-open={hasSponsor} inert={!hasSponsor} aria-hidden={!hasSponsor}><div className="auth-sponsor-clip"><Shared.Field group={group('Auth / Input')} embedded label={t('Спонсор')} placeholder={t('ID или логин спонсора')} value={sponsor} onChange={setSponsor}/></div></div></section></div><div className="preview-status" role="status">{hasSponsor?t('Спонсор'):t('Подбор спонсора')}</div></div><div className="controls"><small>Переключатель раскрывает поле спонсора.</small></div></div>;
 return null;
}
