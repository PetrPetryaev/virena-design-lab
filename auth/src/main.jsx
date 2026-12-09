import Checkbox,{CheckboxFaceContext} from '../../src/ds/Checkbox.jsx';
import LanguageSelector from '../../src/ds/LanguageSelector.jsx';
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createDemos} from './InteractiveDemos.jsx';
import {AuthPrimitiveDemo} from './AuthPrimitives.jsx';
import AuthFlow from './AuthFlow.jsx';
import {activationTitle,t} from './i18n.js';
import {activationDays,authScenarios} from './auth-fixtures.js';
import {themePaint} from './theme.js';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './style.css';
import './theme.css';
import '../../src/type-scale.css';
import {typeSize} from '../../src/type-scale.js';
import './design-variants.css';
import './live-catalog.css';
import {authDestinationHref,authHref,authPath} from './auth-routes.js';
import './handoff.css';
const db=await (await fetch(import.meta.env.BASE_URL+'snapshot.json')).json();
for(const asset of Object.values(db.assets))if(asset.url?.startsWith('/'))asset.url=import.meta.env.BASE_URL+asset.url.slice(1);
const displayName=value=>String(value??'').replace(/Boris/gi,'Virena').replace(/Борис/gi,'Антон');
const isIcon=c=>/\/ (?:Navigation icon|Icon) \/ /.test(c.name)||['Grid','Mute on','Turn off video','Share','Plus','Serach','Pencil','Cross','Trash','Subtract'].includes(c.name);
const icons=db.components.filter(isIcon);
const color=themePaint;
const ink=(ps,role='surface')=>color(ps?.find(p=>p.visible!==false&&p.type==='SOLID'),role);
function text(n){if(n.visible===false)return '';return n.text!=null?displayName(n.text):(n.children||[]).map(text).join(' ');}
function css(n,root=false){
 const s={position:root?'relative':'absolute',left:root?0:n.x,top:root?0:n.y,width:n.w,height:n.h,opacity:n.opacity??1,borderRadius:n.radius||0,boxSizing:'border-box',overflow:n.clips?'hidden':undefined};
 if(n.type!=='TEXT'){
  s.backgroundColor=ink(n.fills,n.type==='ELLIPSE'?'ink':'surface');const im=n.fills?.find(p=>p.type==='IMAGE'&&p.visible!==false);if(im&&db.assets[im.src]?.url){s.backgroundImage=`url(${db.assets[im.src].url})`;s.backgroundSize=im.scaleMode==='FIT'?'contain':'cover';s.backgroundPosition='center';s.backgroundRepeat='no-repeat';}
  const stroke=n.strokes?.find(p=>p.visible!==false&&p.type==='SOLID');
  const shadows=(n.effects||[]).filter(e=>e.visible!==false&&['DROP_SHADOW','INNER_SHADOW'].includes(e.type)).map(e=>`${e.type==='INNER_SHADOW'?'inset ':''}${e.offset.x}px ${e.offset.y}px ${e.radius}px ${e.spread||0}px ${color({color:e.color})}`);
  if(stroke)shadows.push(`inset 0 0 0 ${n.strokeWeight||1}px ${color(stroke,'line')}`);if(shadows.length)s.boxShadow=shadows.join(',');
 }else Object.assign(s,{color:ink(n.fills,'ink'),fontFamily:'Inter',fontSize:typeSize(n.size),fontWeight:/bold/i.test(n.font?.style||'')?600:/medium/i.test(n.font?.style||'')?500:400,lineHeight:n.line?.unit==='PIXELS'?`${n.line.value}px`:n.line?.unit==='PERCENT'?`${n.line.value}%`:'normal',letterSpacing:n.spacing?.unit==='PERCENT'?`${n.spacing.value/100}em`:n.spacing?.value||0,textAlign:(n.align||'LEFT').toLowerCase(),whiteSpace:n.text?.includes('\n')?'pre-wrap':n.h<=(n.size||16)*1.6?'nowrap':'pre-wrap',textDecoration:n.decoration==='UNDERLINE'?'underline':undefined});
 if(n.type==='TEXT'&&n.valign==='CENTER')Object.assign(s,{display:'flex',alignItems:'center',justifyContent:n.align==='CENTER'?'center':n.align==='RIGHT'?'flex-end':'flex-start'});
 return s;
}
function Node({node:n,root=false,animate=false,checkboxState}){
 if(n.visible===false)return null;
 const s=css(n,root); if(n.name==='Virena / Navigation icon / Branch'||n.master==='134:47409')s.transform=[s.transform,'scaleY(-1)'].filter(Boolean).join(' '); if(animate && (n.type==="ELLIPSE" || /spinner|loading/i.test(n.name))) s.animation="lab-spin .8s linear infinite";
 if(n.svg){const a=db.assets[n.svg];const b=n.bounds,r=n.render;const geometry={...s,backgroundColor:'transparent',boxShadow:'none',left:(root?0:n.x)+(r&&b?r.x-b.x:0),top:(root?0:n.y)+(r&&b?r.y-b.y:0),width:r?.width||n.w,height:r?.height||n.h};const paint=n.fills?.find(p=>p.type==='SOLID'&&p.visible!==false)||n.strokes?.find(p=>p.type==='SOLID'&&p.visible!==false);if(a?.url&&paint&&a.url.endsWith('.svg'))return <span data-node={n.id} style={{...geometry,display:'block',backgroundColor:color(paint,'ink'),mask:`url(${a.url}) center / 100% 100% no-repeat`,WebkitMask:`url(${a.url}) center / 100% 100% no-repeat`}}/>;return <img alt="" draggable="false" data-node={n.id} style={geometry} src={a?.url}/>;}
 return <div data-checkbox={checkboxState} style={s} data-node={n.id} data-master={n.master}>
 {n.type==='TEXT'?(n.runs?.length?n.runs.map((r,i)=><span key={i} style={{color:ink(r.fills,'ink'),fontSize:typeSize(r.fontSize),fontWeight:/medium/i.test(r.fontName?.style||'')?500:400,textDecoration:r.textDecoration==='UNDERLINE'?'underline':'none'}}>{displayName(r.characters)}</span>):displayName(n.text)):n.children?.map(c=><Node key={c.id} node={c} animate={animate||n.variants?.State==='Loading'}/>)}
 </div>;
}
function Playground({group}){
 const [displayState,setDisplayState]=useState('Default');
 const initial=group.variants.find(v=>v.variants?.State==='Default')||group.variants[0];
 const axes={};group.variants.forEach(v=>Object.entries(v.variants||{}).forEach(([k,val])=>{(axes[k]??=[]).includes(val)||axes[k].push(val);}));
 const [choice,setChoice]=useState(initial.variants||{}),[hover,setHover]=useState(false),[focus,setFocus]=useState(false),[pressed,setPressed]=useState(false),[disabled,setDisabled]=useState(false),[loading,setLoading]=useState(false),[showIcon,setShowIcon]=useState(false),[label,setLabel]=useState(text(initial).trim()),[icon,setIcon]=useState(icons[0]?.id),[clicks,setClicks]=useState(0);
 const states=axes.State||[],button=/button|action|link/i.test(group.name),textButton=group.name==='Boris / Button',iconButton=group.name==='Boris / Icon button';
 const state=disabled?'Disabled':loading?'Loading':pressed&&states.includes('Pressed')?'Pressed':focus&&states.includes('Focus')?'Focus':hover&&states.includes('Hover')?'Hover':'Default';
 const n=group.variants.find(v=>Object.entries(choice).every(([k,val])=>k==='State'||v.variants?.[k]===val)&&(!states.length||v.variants?.State===state))||group.variants.find(v=>Object.entries(choice).every(([k,val])=>k==='State'||v.variants?.[k]===val))||initial;
 const handlers={onPointerEnter:e=>{if(e.pointerType!=='touch')setHover(true);},onPointerLeave:()=>{setHover(false);setPressed(false);},onPointerDown:()=>{setFocus(false);setPressed(true);},onPointerUp:()=>setPressed(false),onFocus:e=>setFocus(e.currentTarget.matches(':focus-visible')),onBlur:()=>{setFocus(false);setPressed(false);},onKeyDown:e=>{setFocus(true);if([' ','Enter'].includes(e.key))setPressed(true);},onKeyUp:()=>setPressed(false),onClick:()=>{if(disabled||loading)return;setClicks(c=>c+1);if(axes.Value?.includes('On'))setChoice(c=>({...c,Value:c.Value==='On'?'Off':'On'}));}};
 const custom=textButton||iconButton;
 const isSwitch=group.name==='Boris / Switch';

 return <div className="playground"><div className="preview"><div className="preview-stage">
 {(custom)?<Shared.Button group={group} choice={choice} label={label} icon={icon} showIcon={showIcon} disabled={disabled} loading={loading} ariaLabel="Тестовый компонент" onStateChange={setDisplayState} onClick={()=>setClicks(c=>c+1)}/>:
 (group.name==='Boris / Checkbox'||isSwitch)?<Shared.Toggle group={group} value={choice.Value==='On'} disabled={disabled} ariaLabel="Тестовый компонент" onStateChange={setDisplayState} onChange={v=>{setChoice({...choice,Value:v?'On':'Off'});setClicks(c=>c+1);}}/>:
 <button {...handlers} className="preview-control" data-state={state} disabled={disabled||loading} aria-label="Тестовый компонент"><Node node={n} root/></button>}
</div><div className="preview-status" role="status">{custom||isSwitch||group.name==='Boris / Checkbox'?displayState:state} · Нажатий: {clicks}</div></div>
 <div className="controls"><strong>Настройки</strong>{Object.entries(axes).filter(([key])=>key!=='State').map(([key,vals])=><label key={key}>{({Size:'Размер',Tone:'Стиль',Value:'Значение',Type:'Тип'})[key]||key}<select aria-label={key} value={choice[key]} onChange={e=>setChoice({...choice,[key]:e.target.value})}>{vals.map(v=><option key={v}>{v}</option>)}</select></label>)}
 {textButton&&<label>Текст<input aria-label="Текст" value={label} onChange={e=>setLabel(e.target.value)}/></label>}
 {textButton&&<label className="toggle"><Checkbox checked={showIcon} onChange={e=>setShowIcon(e.target.checked)}/>Показать иконку</label>}
 {(textButton||iconButton)&&<label>Иконка<select aria-label="Иконка" disabled={textButton&&!showIcon} value={icon} onChange={e=>setIcon(e.target.value)}>{icons.map(i=><option key={i.id} value={i.id}>{i.name.split(' / ').at(-1)}</option>)}</select></label>}
 {states.includes('Disabled')&&<label className="toggle"><Checkbox checked={disabled} onChange={e=>{setDisabled(e.target.checked);setLoading(false);}}/>Disabled</label>}
 {states.includes('Loading')&&<label className="toggle"><Checkbox checked={loading} onChange={e=>{setLoading(e.target.checked);setDisabled(false);}}/>Loading</label>}
 <small>{button?'Наведи, зажми кнопку или перейди к ней клавишей Tab.':'Состояния реагируют на наведение и фокус. On/Off переключается нажатием.'}</small>
 </div></div>;
}
const Shared=createDemos({db,Node,css,text,ink});
const {InteractiveDemo}=Shared;
const authPrimitiveNames=['Auth / Flow tabs','Auth / Password rules','Auth / Code','Auth / Date','Auth / Sponsor switch','Auth / Success','Auth / Toast'];

const media=matchMedia('(prefers-color-scheme: dark)');
function syncTheme(){document.documentElement.dataset.theme=media.matches?'dark':'light';}
syncTheme();
media.addEventListener('change',syncTheme);
document.documentElement.dataset.design='soft';

const componentNames=['Boris / Button','Boris / Checkbox','Boris / Switch','Auth / Input','Auth / Phone','Auth / Select','Auth / Account ID','Virena / Language selector',...authPrimitiveNames];
function Components(){
 const requested=new URLSearchParams(location.search).get('component');
 const [name,select]=useState(componentNames.includes(requested)?requested:componentNames[0]);
 const [locale,setLocale]=useState('ru');
 const group=db.components.find(item=>item.name===name);
 return <main className="handoff-index"><a href={authHref('/handoff')}>← Материалы разработчику</a><h1>Компоненты авторизации</h1>
 <label>Компонент <select value={name} onChange={event=>select(event.target.value)}>{componentNames.map(item=><option key={item} value={item}>{displayName(item)}</option>)}</select></label>
 {name==='Virena / Language selector'?<LanguageSelector {...{Shared,db}} value={locale} onChange={setLocale}/>:authPrimitiveNames.includes(name)?<AuthPrimitiveDemo key={name} name={name} Shared={Shared} db={db}/>:name.startsWith('Boris')?<Playground key={name} group={group}/>:<InteractiveDemo key={name} group={group}/>}
 {group&&<a href={'https://www.figma.com/design/'+db.fileKey+'?node-id='+group.id.replace(':','-')}>Компонент в Figma</a>}</main>;
}
const screens=[['login','Вход'],['register','Регистрация'],['verify','Подтверждение почты'],['forgot','Восстановление пароля'],['reset-code','Код восстановления'],['new-password','Новый пароль'],['reset-success','Пароль обновлён'],['onboard-1','Личные данные'],['onboard-2','Контакты'],['onboard-3','Проверка данных'],['welcome','Аккаунт создан']];
function Handoff(){
 return <main className="handoff-index"><h1>Вход и регистрация Virena</h1><nav><a href={authHref('/components')}>Компоненты авторизации</a> · <a href={authHref('/emails/index.html')}>Письма</a> · <a href="https://linear.app/teslavita/issue/TES-338">ТЗ в Linear</a></nav>
 <h2>Экраны</h2><ul>{screens.map(([step,label])=><li key={step}><a href={authHref('/?screen='+step+'&lab=1')}>{label}</a></li>)}</ul>
 <h2>Регистрация по приглашению</h2><ul><li><a href={authHref('/r/100245')}>Действующая ссылка</a></li><li><a href={authHref('/r/invalid')}>Недействительная ссылка</a></li></ul>
 <p><a href={authHref('/login?scenario=promo-empty')}>Промоблок без слайдов</a></p><h2>Состояния</h2><ul>{Object.entries(authScenarios).filter(([value])=>value!=='success').map(([value,label])=>{
 const screen=({'invalid-code':'verify',expired:'verify','financial-password':'new-password'})[value];
 const params=new URLSearchParams({scenario:value,lab:'1',...(screen?{screen}:{})});
 return <li key={value}><a href={authHref('/?'+params)}>{label}</a></li>;
 })}</ul></main>;
}
function App(){
 const [settings,setSettings]=useState(null);
 const path=authPath(location.pathname);
 if(path==='/components')return <Components/>;
 if(path==='/handoff')return <Handoff/>;
 const destination={'/complete':'Вход выполнен','/activity':'Оплата активности','/marketplace':'Магазин'}[path];
 let registeredAt;
 if(path==='/complete'){try{registeredAt=JSON.parse(sessionStorage.getItem('virena-auth-draft-v1'))?.values?.registeredAt;}catch{/* Storage is optional. */}}
 if(destination)return <main className="handoff-index"><h1>{t(destination)}</h1>{registeredAt&&<section className="auth-notice"><h2>{activationTitle(activationDays(registeredAt))}</h2><p>{t('Оплатите активность или покупку. Иначе регистрация будет удалена.')}</p><p><a href={authHref('/activity')}>{t('Оплатить активность')}</a> · <a href={authHref('/marketplace')}>{t('Перейти в магазин')}</a></p></section>}<p>Здесь приложение передаёт управление принимающему разделу.</p><a href={authHref('/login')}>Вернуться ко входу</a></main>;
 return <>{new URLSearchParams(location.search).has('lab')&&<details className="auth-settings"><summary>Настройки просмотра</summary><div ref={setSettings}/><a href={authHref('/handoff')}>Все экраны и компоненты</a></details>}
 <AuthFlow Shared={Shared} db={db} settingsTarget={settings} onHome={()=>location.assign(authHref('/login'))} onEnter={target=>location.assign(authDestinationHref(target))}/></>;
}
createRoot(document.getElementById('root')).render(<CheckboxFaceContext.Provider value={Shared.CheckboxFace}><App/></CheckboxFaceContext.Provider>);
