import BackButton from '../../src/ds/BackButton.jsx';
import AuthAccountSummary from '../../src/ds/AuthAccountSummary.jsx';
import {AuthBlocked,AuthFieldError,AuthNotice,GoogleAuthButton} from '../../src/ds/AuthFeedback.jsx';
import AuthSponsorCard, {useSponsorEdit} from '../../src/ds/AuthSponsorCard.jsx';
import LanguageSelector from '../../src/ds/LanguageSelector.jsx';
import usePageSkeleton from './usePageSkeleton.js';
import {activationTitle,t,useLocale,setLocale,resendLabel} from './i18n.js';
import {createPortal} from 'react-dom';
import React,{useState,useEffect,useLayoutEffect,useRef,useId} from 'react';
import {validatePhoneNumber} from './phone-utils.js';
import {AuthTabs,SuccessMark} from './AuthPrimitives.jsx';
import AuthPromo from './AuthPromo.jsx';
import {authHref,authPath} from './auth-routes.js';
import {formatDateInput,dateInputError,parseDate} from './DateCalendar.jsx';
import {passwordOK} from './password-policy.js';
import logo from './assets/virena-logo.svg';
import sponsorAvatar from './assets/sponsor-fixture.jpg';
import './auth-flow.css';
import './auth-states.css';
import {accountScenario, activationDays, authPaths, authReviewFixture, authScenarios, fallbackSponsor, fixtureProfile, initialAuth, loginGate, loginLockMs, rememberSponsor, resumeProgress, savedSponsor, saveProgress, sponsorFor} from './auth-fixtures.js';
const emailTaken='Этот email уже зарегистрирован. Войдите или восстановите пароль.';
const unknownSponsor='Спонсор не найден. Проверьте ID или логин.';
const steps={login:'Вход',register:'Регистрация',verify:'Подтверждение email','onboard-1':'Личные данные','onboard-2':'Контакты','onboard-3':'Проверка данных',welcome:'Аккаунт создан',forgot:'Восстановление','reset-code':'Код восстановления','new-password':'Новый пароль','reset-success':'Пароль обновлён',destination:'Вы вошли'};
const draftKey='virena-auth-draft-v1';
const defaults={remember:true,samePhone:true};
function readDraft(){if(authReviewFixture)return {};try{return JSON.parse(sessionStorage.getItem(draftKey))||{};}catch{return {};}}
const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||'');
const cities={'Россия':['Москва','Санкт-Петербург'],'Казахстан':['Астана','Алматы'],'Германия':['Берлин','Мюнхен'],'США':['Нью-Йорк','Чикаго']};
export default function AuthFlow({Shared,db,onEnter,onHome,settingsTarget}){
 const locale=useLocale();
 const errorPrefix=useId();
 const goHome=e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(onHome)onHome();else onEnter?.('overview');};
 const pageRoot=useRef(null),transitionTimer=useRef(null),nextDestination=useRef('overview');
 const [transitioning,setTransitioning]=useState(true);
 const [entry]=useState(()=>initialAuth({search:location.search,pathname:authPath(location.pathname)}));
 const [draft]=useState(readDraft);
 const initial=entry.screen;
 const [step,setStep]=useState(steps[initial]&&initial!=='destination'?initial:(steps[draft.step]&&draft.step!=='destination'?draft.step:'login')),[v,setV]=useState(()=>({...defaults,...draft.values,...(savedSponsor()&&!draft.values?.noSponsor&&!draft.values?.sponsor?{sponsor:savedSponsor()}:{}),...entry.values})),[errors,setErrors]=useState({}),[busy,setBusy]=useState(false),[scenario,setScenario]=useState(entry.scenario),[notice,setNotice]=useState(''),[modal,setModal]=useState(''),[cooldown,setCooldown]=useState(0),[google,setGoogle]=useState(entry.google||(!entry.scenario.startsWith('google-')&&draft.values?.method==='google'));
 const savedLock=draft.scenario===entry.scenario?draft.lock:undefined;
 const initialLock=savedLock?.until??(entry.attempts>=10?Date.now()+loginLockMs:0);
 const [attempts,setAttempts]=useState(savedLock?.attempts??entry.attempts), [captcha,setCaptcha]=useState(false);
 const lockUntil=useRef(initialLock);
 const [lockSeconds,setLockSeconds]=useState(Math.max(0,Math.ceil((initialLock-Date.now())/1000)));
 useEffect(()=>{if(entry.referral)rememberSponsor(entry.referral);},[entry]);
 useEffect(()=>{
  if(attempts<10)return;
  const tick=()=>{
   const remaining=Math.max(0,Math.ceil((lockUntil.current-Date.now())/1000));
   setLockSeconds(remaining);
   if(!remaining){lockUntil.current=0;setAttempts(0);setCaptcha(false);setNotice('');}
  };
  tick();
  const interval=setInterval(tick,1000);
  return()=>clearInterval(interval);
 },[attempts]);
 const gate=loginGate(attempts,scenario), sponsor=!v.noSponsor&&sponsorFor(v.sponsor);
 const screenLoading=transitioning||scenario==='loading';
 const skeletonPanel=useRef(null);
 usePageSkeleton(skeletonPanel,step,{loading:true,enabled:screenLoading});
 useEffect(()=>{
  if(step!=='destination')return;
  const target=nextDestination.current;
  nextDestination.current='overview';
  onEnter?.(target);
 },[step]);
 const modalTrigger=useRef(null);
 function openModal(name){modalTrigger.current=document.activeElement;setModal(name);}
 const [smsTarget,setSmsTarget]=useState('');
 const phoneKey=(v.phoneCountry||v.country||'')+' '+(v.phone||'');
 const shortProfile=scenario==='cart-profile';
 const accountErrors={deleted:'Аккаунт удалён. Зарегистрироваться заново можно только на новый email и новый телефон.',inheritance:'Вход временно закрыт',blocked:'Аккаунт заблокирован. Обратитесь в поддержку.'};
 const form=useRef(null),timer=useRef(null),current=useRef(0),resendAt=useRef(0),codeIssued=useRef(Date.now()),codeAttempts=useRef(0),autoCode=useRef('');
 const sponsorEdit=useSponsorEdit(v.sponsor,update,form);
 useEffect(()=>{if(authReviewFixture)return;const {password,newPassword,confirm,code,destination,...safe}=v;try{sessionStorage.setItem(draftKey,JSON.stringify({step,values:{...safe,sponsor:sponsorEdit.draftValue},scenario,lock:{attempts,until:lockUntil.current}}));}catch{/* The form also works without session storage. */}},[step,v,attempts,scenario,sponsorEdit.draftValue]);
 useEffect(()=>{if(!['verify','reset-code'].includes(step)||v.code?.length!==6){autoCode.current='';return;}const key=step+v.code;if(autoCode.current===key)return;autoCode.current=key;submit();},[step,v.code]);
 const group=name=>db.components.find(c=>c.name===name);
 const picture=group('Auth / Promo / Image').variants[0].children.find(n=>n.fills?.some(p=>p.type==='IMAGE')).fills.find(p=>p.type==='IMAGE');
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{if(notice!=='Новый код отправлен')return;const timeout=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(timeout);},[notice]);
 useEffect(()=>{const t=setInterval(()=>setCooldown(Math.max(0,Math.ceil((resendAt.current-Date.now())/1000))),250);return()=>clearInterval(t);},[]);
 useLayoutEffect(()=>{
  const page=pageRoot.current;if(!page)return;
  const measure=()=>page.style.setProperty('--auth-available-height',`${Math.max(320,window.innerHeight-(page.getBoundingClientRect().top+window.scrollY)-24)}px`);
  measure();const observer=new ResizeObserver(measure);for(const node of [document.querySelector('#root>header'),document.querySelector('.auth-toolbar')])if(node)observer.observe(node);
  window.addEventListener('resize',measure);return()=>{observer.disconnect();window.removeEventListener('resize',measure);};
 },[]);
 useEffect(()=>{transitionTimer.current=setTimeout(()=>setTransitioning(false),550);return()=>clearTimeout(transitionTimer.current);},[]);
 useLayoutEffect(()=>{const left=pageRoot.current?.querySelector('.auth-left');if(left)left.scrollTop=0;},[step]);
 function startCooldown(){codeIssued.current=Date.now();codeAttempts.current=0;resendAt.current=Date.now()+60000;setCooldown(60);}
 useEffect(()=>{if(!modal)return;const previous=modalTrigger.current;const d=document.querySelector('.auth-modal');const heading=modal==='google'?d?.querySelector('h2'):null;(heading||d?.querySelector('button'))?.focus();const key=e=>{if(e.key==='Escape')setModal('');if(e.key==='Tab'){const a=[...d.querySelectorAll('button:not(:disabled),a[href],input')];if(e.shiftKey&&(document.activeElement===heading||document.activeElement===a[0])){e.preventDefault();a.at(-1)?.focus();}else if(!e.shiftKey&&(document.activeElement===heading||document.activeElement===a.at(-1))){e.preventDefault();a[0]?.focus();}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);previous?.focus();};},[modal]);
 useLayoutEffect(()=>{if(screenLoading||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const a=form.current?.querySelector('.auth-mode-panel')?.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'cubic-bezier(.2,0,0,1)'});return()=>a?.cancel();},[step,screenLoading]);
 useEffect(()=>{
  const restore=()=>go(initialAuth({search:location.search,pathname:authPath(location.pathname)}).screen||'login',false);
  window.addEventListener('popstate',restore);
  return()=>window.removeEventListener('popstate',restore);
 },[step]);
 function go(s,updatePath=true,keepReferral=true){
  if(updatePath&&authPaths[s]){
   const url=new URL(location.href);
   const refPath=keepReferral&&s==='register'&&authPath(url.pathname).startsWith('/r/');
   if(!refPath)url.pathname=authHref(authPaths[s]);
   url.searchParams.delete('screen');
   if(url.href!==location.href)history.pushState(null,'',url);
  }
  clearTimeout(transitionTimer.current);if(s!==step){setTransitioning(true);transitionTimer.current=setTimeout(()=>setTransitioning(false),550);}else setTransitioning(false);if(['verify','reset-code'].includes(s)){setV(x=>({...x,code:''}));autoCode.current='';}current.current++;clearTimeout(timer.current);setBusy(false);setStep(s);setErrors({});setNotice('');}
 function update(k,value){if(busy&&step==='register'&&k==='email'){current.current++;clearTimeout(timer.current);setBusy(false);}setV(old=>({...old,[k]:value,...(k==='country'?{city:'',phoneCountry:value}:{})}));setErrors(e=>({...e,[k]:undefined}));setNotice('');}
 function fail(e){setErrors(e);requestAnimationFrame(()=>form.current?.querySelector('[aria-invalid="true"]')?.focus());return false;}
 function advanceOnboarding(next){
  saveProgress(v.email,next);
  go(next);
 }
 function request(next){setBusy(true);setNotice('');const id=++current.current;timer.current=setTimeout(()=>{if(id!==current.current)return;setBusy(false);if(scenario==='network'){setNotice('Не удалось подключиться. Проверьте интернет и попробуйте ещё раз.');return;}if(scenario==='error'&&step==='register'&&!google){fail({email:emailTaken});return;}if(scenario==='error'&&step!=='login'){setNotice('Сервис временно недоступен. Попробуйте ещё раз.');return;}if(step==='register')setV(x=>({...x,accountStatus:google?'profile-incomplete':'email-unconfirmed'}));if(step==='verify')setV(x=>({...x,accountStatus:'profile-incomplete'}));if(step==='onboard-3'||step==='onboard-1'&&shortProfile)setV(x=>({...x,accountStatus:'active-profile',registeredAt:x.registeredAt||Date.now(),assignedSponsor:sponsor?.id||fallbackSponsor.id}));if(step==='new-password'){setAttempts(0);setCaptcha(false);}if(next==='onboard-1'||next==='welcome')saveProgress(v.email,next);if(['verify','reset-code'].includes(next)){setV(x=>({...x,code:''}));startCooldown();}go(next);},450);}
 function submit(e){e?.preventDefault();if(busy||screenLoading)return;const er={};
  if((step==='login'||step==='register')&&accountErrors[scenario]){setNotice(accountErrors[scenario]);return;}
  if(step==='login'){
   if(gate==='locked'||gate==='blocked'||gate==='google-only')return;
   if(!v.login?.trim())er.login='Укажите email, телефон или логин';else if(v.login.includes('@')&&!emailOK(v.login))er.login='Проверьте email';else if(/^\+/.test(v.login.trim())&&!validatePhoneNumber(v.login.trim()))er.login='Проверьте номер телефона';else if(/^VR-\d+$/i.test(v.login.trim()))er.login='Укажите email, телефон или логин';
   if(!v.password)er.password='Введите пароль';
   if(gate==='captcha'&&!captcha)er.captcha='Подтвердите проверку';
   if(Object.keys(er).length)return fail(er);
   if(scenario==='error'||scenario==='login-captcha'){
    if(attempts===9)lockUntil.current=Date.now()+loginLockMs;
    setAttempts(attempts+1);setCaptcha(false);setNotice('Неверный логин или пароль.');return;
   }
   const progress=resumeProgress(v.login);
   if(progress&&progress!=='welcome'&&scenario==='success'){
    setV(x=>({...fixtureProfile,...x,email:v.login}));
    request(progress);
   }else{
    const destination=accountScenario(scenario,v.login.trim().toLowerCase()===v.email?.trim().toLowerCase()?v.accountStatus:null);
    if(destination==='verify'&&emailOK(v.login))setV(x=>({...x,email:v.login}));
    request(destination);
   }
  }
  if(step==='register'){
   if(!v.noSponsor&&!sponsor)er.sponsor=v.sponsor?.trim()?unknownSponsor:'Укажите ID или логин спонсора';
   if(!google){if(!emailOK(v.email))er.email='Введите корректный email';if(!passwordOK(v.newPassword))er.newPassword='Не меньше 8 символов, буква и цифра';}
   if(!v.consent)er.consent='Нужно принять условия';
   if(Object.keys(er).length)return fail(er);
   sponsorEdit.finish();
   request(google?'onboard-1':'verify');
  }
  if(step==='forgot'){if(scenario==='recovery-support')return;if(!emailOK(v.email))return fail({email:'Введите корректный email'});request('reset-code');}
  if(step==='verify'||step==='reset-code'){if(v.code?.length!==6)return fail({code:'Введите все 6 цифр'});if(codeAttempts.current>=5)return fail({code:'Слишком много попыток. Запросите новый код.'});if(v.code!=='123456'||scenario==='invalid-code'){codeAttempts.current++;return fail({code:'Неверный код. Попробуйте ещё раз.'});}if(scenario==='expired'||Date.now()-codeIssued.current>900000)return fail({code:'Срок действия кода истёк. Запросите новый.'});request(step==='verify'?'onboard-1':'new-password');}
  if(step==='new-password'){
   if(!passwordOK(v.newPassword))er.newPassword='Не меньше 8 символов, буква и цифра';
   else if(scenario==='financial-password')er.newPassword='Пароль для входа не должен совпадать с финансовым паролем.';
   if(Object.keys(er).length)return fail(er);
   request('reset-success');
  }
  if(step==='onboard-1'){for(const k of ['first','last','country','city'])if(!v[k]?.trim())er[k]='Заполните поле';if(shortProfile){if(Object.keys(er).length)return fail(er);request('welcome');return;}const birth=formatDateInput(v.birth||''),birthError=dateInputError(birth);if(birthError)er.birth=birthError;else{const limit=new Date();limit.setFullYear(limit.getFullYear()-18);if(parseDate(birth)>limit)er.birth='Регистрация доступна с 18 лет';}if(!er.birth)update('birth',birth);if(Object.keys(er).length)return fail(er);advanceOnboarding('onboard-2');}
  if(step==='onboard-2'){if(!validatePhoneNumber(v.phone,v.phoneCountry||v.country))er.phone='Введите корректный номер телефона';if(v.messenger&&!v.samePhone&&!validatePhoneNumber(v.messengerPhone,v.messengerPhoneCountry||v.phoneCountry||v.country))er.messengerPhone='Введите корректный номер телефона';if(Object.keys(er).length)return fail(er);if(scenario==='phone-existing'||scenario==='deleted')return fail({phone:scenario==='phone-existing'?'Этот телефон уже зарегистрирован':accountErrors.deleted});if(smsTarget!==phoneKey){setSmsTarget(phoneKey);update('code','');startCooldown();return;}if(v.code!=='123456'||codeAttempts.current>=5||Date.now()-codeIssued.current>900000){codeAttempts.current++;return fail({code:'Проверьте код или запросите новый'});}advanceOnboarding('onboard-3');}
  if(step==='onboard-3')request('welcome');
 }
 function setHasSponsor(enabled){
  if(!enabled&&sponsorEdit.active)sponsorEdit.cancel();
  update('noSponsor',!enabled);
  setErrors(old=>({...old,sponsor:undefined}));
 }
 function field(k,label,type='Text',placeholder=label){
  const error=errors[k]||(k==='sponsor'&&v.sponsor?.trim()&&!sponsor?unknownSponsor:undefined);
  label=t(label);placeholder=t(placeholder);return <div className="auth-field">{k!=='sponsor'&&!(step==='forgot'&&k==='email')&&<label>{label}</label>}<Shared.Field key={k} group={group(type==='Phone'?'Auth / Phone':'Auth / Input')} embedded type={type} label={label} placeholder={placeholder} value={v[k]||''} onChange={x=>update(k,x)} error={t(error)} showErrorMessage validateOnBlur={false} showPasswordRules={k==='newPassword'} emailSuggestions={k==='email'||k==='login'} countryCode={v[k==='messengerPhone'?'messengerPhoneCountry':'phoneCountry']||v.phoneCountry||v.country} onCountryChange={x=>update(k==='messengerPhone'?'messengerPhoneCountry':'phoneCountry',x)}/></div>;}
 function select(k,label,items){label=t(label);return <div className="auth-field"><label>{label}</label><Shared.Select group={group('Auth / Select')} searchable={k==='country'||k==='city'} embedded label={label} placeholder={t(k==='country'?'Выберите страну':k==='city'?'Выберите город':'Выберите мессенджер')} items={items} value={v[k]||''} onChange={x=>update(k,x)} error={t(errors[k])}/></div>;}
 function button(label,click=submit,tone='Primary'){label=t(label);return <>{tone==='Primary'&&click===submit&&notice&&notice!=='Новый код отправлен'&&<AuthNotice tone="error" role="alert">{t(notice)}</AuthNotice>}<Shared.Button group={group('Boris / Button')} choice={{Tone:tone,Size:'48'}} label={label} onClick={click} disabled={busy} loading={busy&&tone==='Primary'}/></>;}
 function errorId(k){return errors[k]?errorPrefix+k:undefined;}
 function check(k,label,value=!!v[k],onChange=x=>update(k,x)){label=t(label);return <div><label className="auth-check"><Shared.Toggle group={group('Boris / Checkbox')} value={value} ariaLabel={label} ariaInvalid={!!errors[k]} ariaDescribedBy={errorId(k)} onChange={onChange} disabled={busy}/><span>{label}</span></label><AuthFieldError id={errorId(k)}>{t(errors[k])}</AuthFieldError></div>;}

 function selectGoogle(existing){
  if(accountErrors[scenario]){setModal('');setNotice(accountErrors[scenario]);return;}
  setModal('');
  if(existing){setDestination('overview');return;}
  const complete=!!sponsor&&!!v.consent;
  setGoogle(true);
  setV(x=>({...fixtureProfile,...x,method:'google',email:'partner@example.com',accountStatus:complete?'profile-incomplete':undefined}));
  if(complete)saveProgress('partner@example.com','onboard-1');
  go(complete?'onboard-1':'register');
 }
 function setDestination(destination){nextDestination.current=destination;go('destination');}
 function changeScenario(next){
  sponsorEdit.finish();
  const state=initialAuth({search:new URLSearchParams({scenario:next}).toString(),pathname:'/'});
  const url=new URL(location.href);
  if(next==='success')url.searchParams.delete('scenario');
  else url.searchParams.set('scenario',next);
  history.replaceState(null,'',url);
  setScenario(next);lockUntil.current=state.attempts>=10?Date.now()+loginLockMs:0;setLockSeconds(state.attempts>=10?loginLockMs/1000:0);setAttempts(state.attempts);setCaptcha(false);setGoogle(state.google);
  if(state.screen)go(state.screen,true,!next.startsWith('sponsor-'));
  setV(x=>({...x,method:state.google?'google':undefined,...state.values,...(['verify','reset-code'].includes(step)?{code:''}:{})}));
  autoCode.current='';setNotice('');setErrors({});
 }
 const actionLink=(label,click)=><button type="button" className="auth-link" onClick={click}>{t(label)}</button>;
 const support=()=>openModal('Поддержка');
 const welcomeSponsor=sponsorFor(v.assignedSponsor)||sponsor||fallbackSponsor;
 const lockClock=`${Math.floor(lockSeconds/60)}:${String(lockSeconds%60).padStart(2,'0')}`;
 const legal=['Условия участия','Политика конфиденциальности','Этический кодекс'];
 const gateCopy={locked:'Слишком много попыток входа. Восстановите пароль или обратитесь в поддержку.',blocked:'Аккаунт заблокирован. Обратитесь в поддержку.', 'google-only':'Вы регистрировались через Google. Войдите через Google.'};
 const translateFooter=t;
 const titles={...steps,login:'Вход в Бизнес-центр',register:google?'Завершите регистрацию':'Регистрация',verify:'Подтвердите email','onboard-1':'Расскажите о себе','onboard-2':'Как с вами связаться','onboard-3':'Проверьте данные','new-password':'Новый пароль'};
 return <>{settingsTarget&&createPortal(<div className="toolbar auth-toolbar"><select aria-label={t("Экран")} value={step} onChange={e=>go(e.target.value)}>{Object.entries(steps).map(([k,label])=><option key={k} value={k}>{t(label)}</option>)}</select><select aria-label={t("Сценарий")} value={scenario} onChange={e=>changeScenario(e.target.value)}>{Object.entries(authScenarios).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select><button onClick={()=>{changeScenario('success');setV(defaults);go('login');}}>{t("Начать заново")}</button></div>,settingsTarget)}
 <div ref={pageRoot} className="auth-page" inert={!!modal||undefined}><section className="auth-left"><div className="auth-top"><a className="auth-home" href={authHref('/login')} aria-label={t("Virena – на главную")} onClick={goHome}><img src={logo} alt="" width="140"/></a><LanguageSelector key={step} {...{Shared,db}} value={locale} onChange={setLocale}/></div>
 <form ref={form} className="auth-form" data-loading={screenLoading||undefined} aria-busy={screenLoading} inert={(screenLoading&&!['login','register'].includes(step))||undefined} noValidate onSubmit={submit} onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&(e.target.getAttribute('role')!=='combobox'||e.target.dataset.emailSuggestions==='true')){e.preventDefault();submit();}}}>{['login','register'].includes(step)&&<AuthTabs value={step} disabled={busy} onChange={next=>{setGoogle(false);update('method',undefined);go(next);}}/>}{['verify','forgot','reset-code','new-password','onboard-1','onboard-2','onboard-3'].includes(step)&&<div className="auth-exit"><BackButton {...{Shared,db}} label={t("Вернуться ко входу")} onClick={()=>{update('code','');go('login');}}/></div>}<div ref={skeletonPanel} id="auth-mode-panel" role={['login','register'].includes(step)?'tabpanel':undefined} aria-labelledby={['login','register'].includes(step)?'auth-tab-'+step:undefined} className={'auth-mode-panel'+(['welcome','reset-success'].includes(step)?' auth-result':'')}>{step==='reset-success'&&<SuccessMark Shared={Shared}/>}<h1>{t(titles[step])}</h1>
 {step==='login'&&<><p>{t("Ваш бизнес, команда и вознаграждения – в одном месте")}</p>
 {gate!=='blocked'&&gateCopy[gate]&&<AuthNotice tone={gate==='locked'?'warning':'info'}>{t(gateCopy[gate])}{gate==='locked'&&<p className="auth-lock-timer">{t('До следующей попытки')} {lockClock}</p>}</AuthNotice>}
 {gate!=='blocked'&&gate!=='locked'&&<GoogleAuthButton Shared={Shared} group={group('Boris / Button')} label={t('Войти через Google')} onClick={()=>openModal('google')} disabled={busy}/>}
 {(!gate||gate==='captcha')&&<><div className="auth-divider">{t("или")}</div>{field('login','Email, телефон или логин')}{field('password','Пароль','Password','Введите пароль')}<div className="auth-between">{check('remember','Запомнить меня')}{actionLink('Забыли пароль?',()=>go('forgot'))}</div>
 {gate==='captcha'&&<AuthNotice tone="neutral" role={null}>{check('captcha','Я не робот',captcha,checked=>{setCaptcha(checked);setErrors(x=>({...x,captcha:undefined}));})}</AuthNotice>}
 {button('Войти')}</>}
 {gate==='locked'&&button('Восстановить пароль',()=>go('forgot'))}
 {gate==='blocked'&&<AuthBlocked Shared={Shared} group={group('Boris / Button')} message={t(gateCopy.blocked)} label={t('Обратиться в поддержку')} onSupport={support}/>}
 {(gate==='locked'||gate==='google-only')&&actionLink('Обратиться в поддержку',support)}
 </>}
 {step==='register'&&<>{!google?<><GoogleAuthButton Shared={Shared} group={group('Boris / Button')} label={t('Продолжить с Google')} onClick={()=>openModal('google')} disabled={busy}/><div className="auth-divider">{t("по email")}</div>{field('email','Email','Text','Введите email')}{field('newPassword','Пароль','Password','Введите пароль')}</>:<AuthNotice>{t('Аккаунт Google')} <strong>{v.email}</strong></AuthNotice>}
 <section className="auth-sponsor-section" aria-label={t("Спонсор")}>
 <div className="auth-sponsor-heading"><label id="sponsor-toggle-label" onClick={()=>!busy&&setHasSponsor(!!v.noSponsor)}>{t("У меня есть спонсор")}</label><Shared.Toggle group={group('Boris / Switch')} value={!v.noSponsor} ariaLabel={t("У меня есть спонсор")} onChange={setHasSponsor} disabled={busy}/></div>
 {v.noSponsor?<p>{t('Подберём спонсора после регистрации.')}</p>:sponsor&&!sponsorEdit.active
  ?<AuthSponsorCard name={t(sponsor.name)} id={sponsor.id} stars={sponsor.stars} avatar={sponsorAvatar} locale={locale}
    action={actionLink('Изменить',sponsorEdit.start)}/>
  :<>{field('sponsor','ID или логин спонсора')}
    {sponsorEdit.active&&<div className="auth-sponsor-edit-actions">
     {sponsor&&actionLink('Сохранить',()=>{rememberSponsor(sponsor.id);sponsorEdit.finish();})}
     {actionLink('Отменить',sponsorEdit.cancel)}
    </div>}</>}
 </section>
 <div><div className="auth-check"><Shared.Toggle group={group('Boris / Checkbox')} value={!!v.consent} ariaLabel={t('Я принимаю условия участия, политику конфиденциальности и этический кодекс')} ariaInvalid={!!errors.consent} ariaDescribedBy={errorId('consent')} onChange={x=>update('consent',x)} disabled={busy}/><div>{t('Я принимаю')} {actionLink('условия участия',()=>openModal(legal[0]))}, {actionLink('политику конфиденциальности',()=>openModal(legal[1]))} {t('и')} {actionLink('этический кодекс',()=>openModal(legal[2]))}.</div></div><AuthFieldError id={errorId('consent')}>{t(errors.consent)}</AuthFieldError></div>
 {errors.email===emailTaken&&<div className="auth-actions">{actionLink('Войти',()=>{update('login',v.email);changeScenario('success');go('login');})}{actionLink('Восстановить пароль',()=>{changeScenario('success');go('forgot');})}</div>}
 {button(google?'Завершить регистрацию':'Зарегистрироваться')}</>}
 {['verify','reset-code'].includes(step)&&<><div className="auth-email-recipient"><p>{t(step==='reset-code'?'Если аккаунт с этим email существует, мы отправили на него код.':'Код отправлен на')}</p><div><strong>{v.email||t('ваш email')}</strong><button type="button" className="auth-link" aria-label={t("Изменить email")} onClick={()=>go(step==='verify'?'register':'forgot')}>{t("Изменить")}</button></div></div><Shared.Field group={group('Auth / Input')} embedded type="Code" label={t("Код подтверждения")} placeholder={t("6 цифр")} codeLength={6} value={v.code||''} onChange={x=>update('code',x)} error={t(errors.code)} showErrorMessage validateOnBlur={false}/>{button('Подтвердить')}<Shared.Button group={group('Boris / Button')} choice={{Tone:'Soft',Size:'48'}} disabled={cooldown>0||busy} label={cooldown?resendLabel(cooldown):t('Отправить повторно')} onClick={()=>{update('code','');startCooldown();setNotice('Новый код отправлен');}}/></>}
 {step==='forgot'&&<><p>{t("Введите email, указанный при регистрации.")}</p>{field('email','Email','Text','Введите email')}{scenario!=='recovery-support'&&button('Получить код')}{scenario==='recovery-support'&&<AuthNotice tone="warning">{t('Для восстановления доступа потребуется помощь поддержки.')}</AuthNotice>}{actionLink('Нет доступа к email?',support)}</>}
 {step==='new-password'&&<>{field('newPassword','Новый пароль','Password','Введите пароль')}{button('Сохранить пароль')}</>}
 {step==='onboard-1'&&<><p>{t(shortProfile?'Укажите данные как в документе.':'Шаг 1 из 3 · Укажите данные как в документе.')}</p>{field('first','Имя')}{field('last','Фамилия')}{!shortProfile&&field('birth','Дата рождения','Date','ДД.ММ.ГГГГ')}{select('country','Страна',Object.keys(cities))}{select('city','Город',cities[v.country]||[])}{button('Далее')}</>}
 {step==='onboard-2'&&<><p>{t("Шаг 2 из 3")}</p>{field('phone','Телефон','Phone','Номер телефона')}{select('messenger','Мессенджер',['Telegram','WhatsApp'])}{v.messenger==='Telegram'&&<div className="auth-notice"><p>{t('Можно указать имя пользователя Telegram, чтобы спонсор смог с вами связаться.')}</p>{field('telegram','Имя пользователя Telegram','Text','@username')}</div>}{v.messenger&&<>{check('samePhone','Мессенджер на этом же номере')}<div className="auth-sponsor-reveal" data-open={!v.samePhone} inert={!!v.samePhone} aria-hidden={!!v.samePhone}><div className="auth-sponsor-clip">{field('messengerPhone','Номер для мессенджера','Phone')}</div></div></>}<div className="auth-actions">{smsTarget===phoneKey&&<><Shared.Field group={group('Auth / Input')} embedded type="Code" codeLength={6} label="Код из SMS" value={v.code||''} onChange={x=>update('code',x)} error={t(errors.code)} showErrorMessage validateOnBlur={false}/><button type="button" className="auth-link" disabled={cooldown>0} onClick={()=>{update('code','');startCooldown();}}>{cooldown?resendLabel(cooldown):'Отправить код повторно'}</button></>}{button(smsTarget===phoneKey?'Подтвердить телефон':'Получить код из SMS')}{button('Назад',()=>go('onboard-1'),'Soft')}</div></>}
 {step==='onboard-3'&&<><p>{t("Шаг 3 из 3 · Проверьте данные перед сохранением.")}</p><dl className="auth-summary">{[['Имя',v.first],['Фамилия',v.last],['Дата рождения',v.birth],['Страна',v.country],['Город',v.city],['Телефон',({'Россия':'+7','Казахстан':'+7','Германия':'+49','США':'+1'}[v.phoneCountry||'Россия'])+' '+(v.phone||'')],['Мессенджер',v.messenger],...(v.messenger==='Telegram'&&v.telegram?.trim()?[['Имя пользователя Telegram',v.telegram.trim()]]:[])].map(([k,x])=><React.Fragment key={k}><dt>{t(k)}</dt><dd>{['Страна','Город'].includes(k)?t(x||'Не указано'):(x||t('Не указано'))}</dd></React.Fragment>)}</dl><p>{t('Почту и телефон потом изменить нельзя.')}</p><div className="auth-actions">{button('Всё верно')}{button('Назад',()=>go('onboard-2'),'Soft')}</div></>}
 {step==='welcome'&&<><p>{t('Добро пожаловать,')} {v.first||t('новый участник')}!</p>
 <AuthAccountSummary sponsorLabel={t('Ваш спонсор')} accountId={<Shared.Copy embedded accountId="100246"/>}>
  {v.noSponsor||scenario==='sponsor-company'?<AuthSponsorCard name={t('Компания Virena')}/>
   :scenario==='sponsor-unavailable'?<AuthSponsorCard name={t('Спонсор недоступен')}/>
   :<AuthSponsorCard name={t(welcomeSponsor.name)} id={welcomeSponsor.id}
     stars={welcomeSponsor.stars} locale={locale} avatar={sponsorAvatar} email={welcomeSponsor.email}/>}
 </AuthAccountSummary>
 {scenario!=='ascan'&&<AuthNotice tone="warning"><strong>{activationTitle(activationDays(v.registeredAt))}</strong><p>{t('Оплатите активность или покупку. Иначе регистрация будет удалена.')}</p></AuthNotice>}

 <div className="auth-actions auth-completion-actions">{button('Оплатить активность',()=>setDestination('activity'))}{button('Перейти в магазин',()=>setDestination('marketplace'),'Soft')}{button('Перейти в кабинет',()=>setDestination('overview'),'Soft')}</div></>}
 {step==='reset-success'&&<><p>{t('Пароль изменён. Вы автоматически вошли в аккаунт.')}</p>{button('Перейти в кабинет',()=>setDestination('overview'))}</>}
 {step==='destination'&&<><p>{t("Вход сейчас недоступен.")}</p>{button('Выйти',()=>{setV({remember:true,samePhone:true});go('login');},'Soft')}</>}

 </div></form><footer>{['Условия участия','Политика конфиденциальности','Поддержка'].map(t=><button type="button" key={t} className="auth-link" onClick={()=>openModal(t)}>{translateFooter(t)}</button>)}</footer></section>
 <AuthPromo image={db.assets[picture.src]?.url} logo={logo} onHome={goHome} locale={locale}/></div>
 {notice==='Новый код отправлен'&&<div className="auth-toast" role="status"><Shared.Icon name="Auth / Icon / Success" tintColor="#28734b"/>{t(notice)}</div>}
 {modal&&<div className="auth-overlay" onClick={e=>{if(e.target===e.currentTarget)setModal('');}}><div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title"><h2 id="auth-dialog-title" tabIndex={modal==='google'?-1:undefined}>{t(modal==='google'?'Вход через Google':modal)}</h2>
 {modal==='google'?<><p>{t('Выберите тип аккаунта для проверки сценария входа.')}</p>{scenario!=='google-existing'&&gate!=='google-only'&&<GoogleAuthButton Shared={Shared} group={group('Boris / Button')} label={t('Новый аккаунт Google')} onClick={()=>selectGoogle(false)} disabled={busy}/>}{scenario!=='google-new'&&<GoogleAuthButton Shared={Shared} group={group('Boris / Button')} label={t('Существующий аккаунт Google')} onClick={()=>selectGoogle(true)} disabled={busy}/>}</>:<p>{t(modal==='Поддержка'?'Контакты службы поддержки пока недоступны.':'Утверждённый текст документа пока недоступен.')}</p>}
 {button('Закрыть',()=>setModal(''),'Soft')}</div></div>}

 </>;
}
