import BackButton from './ds/BackButton.jsx';
import AuthAccountSummary from './ds/AuthAccountSummary.jsx';
import {AuthBlocked,AuthFieldError,AuthNotice,GoogleAuthButton} from './ds/AuthFeedback.jsx';
import AuthSponsorCard, {useSponsorEdit} from './ds/AuthSponsorCard.jsx';
import LanguageSelector from './ds/LanguageSelector.jsx';
import usePageSkeleton from './usePageSkeleton.js';
import {t,useLocale,setLocale,resendLabel} from './i18n.js';
import {createPortal} from 'react-dom';
import React,{useState,useEffect,useLayoutEffect,useRef,useId} from 'react';
import {validatePhoneNumber} from './phone-utils.js';
import {AuthTabs,SuccessMark} from './AuthPrimitives.jsx';
import {formatDateInput,dateInputError,parseDate} from './DateCalendar.jsx';
import {passwordOK} from './password-policy.js';
import {partnerInviteSponsor} from './storeReferral.js';
import {profileInitialData,profileName} from './cabinet/components/profileData.js';
import logo from './assets/virena-logo.svg';
import './auth-flow.css';
const emailTaken='Этот email уже зарегистрирован. Войдите или восстановите пароль.';
const unknownSponsor='Спонсор не найден. Проверьте ID или логин.';
const steps={login:'Вход',register:'Регистрация',verify:'Подтверждение email','onboard-1':'Личные данные','onboard-2':'Контакты','onboard-3':'Проверка данных',welcome:'Аккаунт создан',forgot:'Восстановление','reset-code':'Код восстановления','new-password':'Новый пароль','reset-success':'Пароль обновлён',destination:'Вы вошли'};
const draftKey='virena-auth-draft-v1';
const defaults={remember:true,samePhone:true};
function readDraft(){try{return JSON.parse(sessionStorage.getItem(draftKey))||{};}catch{return {};}}
const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||'');
const cities={'Россия':['Москва','Санкт-Петербург'],'Казахстан':['Астана','Алматы'],'Германия':['Берлин','Мюнхен'],'США':['Нью-Йорк','Чикаго']};
export default function AuthFlow({Shared,db,onEnter,onHome,settingsTarget}){
 const locale=useLocale();
 const errorPrefix=useId();
 const goHome=e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(onHome)onHome();else onEnter?.('overview');};
 const pageRoot=useRef(null),transitionTimer=useRef(null);
 const [transitioning,setTransitioning]=useState(true);
 const params=new URLSearchParams(location.search);
 const initial=params.get('screen');
 const sponsor=partnerInviteSponsor(params);
 const [step,setStep]=useState(steps[initial]&&initial!=='destination'?initial:(steps[readDraft().step]&&readDraft().step!=='destination'?readDraft().step:'login')),[v,setV]=useState(()=>sponsor?{...defaults,sponsor}:{...defaults,...readDraft().values}),[errors,setErrors]=useState({}),[busy,setBusy]=useState(false),[scenario,setScenario]=useState(params.get('scenario')||'success'),[notice,setNotice]=useState(''),[modal,setModal]=useState(''),[cooldown,setCooldown]=useState(0),[google,setGoogle]=useState(false);
 const screenLoading=transitioning||scenario==='loading';
 const skeletonPanel=useRef(null);
 usePageSkeleton(skeletonPanel,step,{loading:true,enabled:screenLoading});
 useEffect(()=>{if(step==='destination')onEnter?.();},[step]);
 const [smsTarget,setSmsTarget]=useState('');
 const phoneKey=(v.phoneCountry||v.country||'')+' '+(v.phone||'');
 const shortProfile=scenario==='cart-profile';
 const knownSponsor=[profileInitialData.personal.login,profileInitialData.personal.partnerId].includes(v.sponsor?.trim());
 const accountErrors={deleted:'Аккаунт удалён. Зарегистрироваться заново можно только на новый email и новый телефон.',inheritance:'Вход временно закрыт',blocked:'Аккаунт заблокирован. Обратитесь в поддержку.'};
 const form=useRef(null),timer=useRef(null),current=useRef(0),resendAt=useRef(0),codeIssued=useRef(Date.now()),codeAttempts=useRef(0),autoCode=useRef('');
 const sponsorEdit=useSponsorEdit(v.sponsor,update,form);
 useEffect(()=>{const {password,newPassword,confirm,code,...safe}=v;sessionStorage.setItem(draftKey,JSON.stringify({step,values:{...safe,sponsor:sponsorEdit.draftValue}}));},[step,v,sponsorEdit.draftValue]);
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
 useEffect(()=>{if(!modal)return;const previous=document.activeElement;const d=document.querySelector('.auth-modal');const heading=modal==='google'?d?.querySelector('h2'):null;(heading||d?.querySelector('button'))?.focus();const key=e=>{if(e.key==='Escape')setModal('');if(e.key==='Tab'){const a=[...d.querySelectorAll('button:not(:disabled),a[href],input')];if(e.shiftKey&&(document.activeElement===heading||document.activeElement===a[0])){e.preventDefault();a.at(-1)?.focus();}else if(!e.shiftKey&&(document.activeElement===heading||document.activeElement===a.at(-1))){e.preventDefault();a[0]?.focus();}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);previous?.focus();};},[modal]);
 useLayoutEffect(()=>{if(screenLoading||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const a=form.current?.querySelector('.auth-mode-panel')?.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'cubic-bezier(.2,0,0,1)'});return()=>a?.cancel();},[step,screenLoading]);
 function go(s){clearTimeout(transitionTimer.current);if(s!==step){setTransitioning(true);transitionTimer.current=setTimeout(()=>setTransitioning(false),550);}else setTransitioning(false);if(['verify','reset-code'].includes(s)){setV(x=>({...x,code:''}));autoCode.current='';}current.current++;clearTimeout(timer.current);setBusy(false);setStep(s);setErrors({});setNotice('');}
 function update(k,value){if(busy&&step==='register'&&k==='email'){current.current++;clearTimeout(timer.current);setBusy(false);}setV(old=>({...old,[k]:value,...(k==='country'?{city:'',phoneCountry:value}:{})}));setErrors(e=>({...e,[k]:undefined}));setNotice('');}
 function fail(e){setErrors(e);requestAnimationFrame(()=>form.current?.querySelector('[aria-invalid="true"]')?.focus());return false;}
 function request(next){setBusy(true);setNotice('');const id=++current.current;timer.current=setTimeout(()=>{if(id!==current.current)return;setBusy(false);if(scenario==='network'){setNotice('Не удалось подключиться. Проверьте интернет и попробуйте ещё раз.');return;}if(scenario==='error'&&step==='register'&&!google){fail({email:emailTaken});return;}if(scenario==='error'){setNotice(step==='login'?'Неверный логин или пароль.':'Сервис временно недоступен. Попробуйте ещё раз.');return;}if(step==='register')setV(x=>({...x,accountStatus:google?'profile-incomplete':'email-unconfirmed'}));if(step==='verify')setV(x=>({...x,accountStatus:'profile-incomplete'}));if(step==='onboard-3'||step==='onboard-1'&&shortProfile)setV(x=>({...x,accountStatus:'active-profile'}));if(['verify','reset-code'].includes(next)){setV(x=>({...x,code:''}));startCooldown();}go(next);},450);}
 function submit(e){e?.preventDefault();if(busy||screenLoading)return;const er={};
  if((step==='login'||step==='register')&&accountErrors[scenario]){setNotice(accountErrors[scenario]);return;}
  if(step==='login'&&scenario==='login-google-only'){setNotice('Вы регистрировались через Google. Войдите через Google.');return;}
  if(step==='login'){if(!v.login?.trim())er.login='Укажите email, телефон или логин';else if(v.login.includes('@')&&!emailOK(v.login))er.login='Проверьте email';else if(/^\+/.test(v.login.trim())&&!validatePhoneNumber(v.login.trim()))er.login='Проверьте номер телефона';else if(/^VR-\d+$/i.test(v.login.trim()))er.login='Укажите email, телефон или логин';if(!v.password)er.password='Введите пароль';if(Object.keys(er).length)return fail(er);request(v.accountStatus==='email-unconfirmed'?'verify':v.accountStatus==='profile-incomplete'?'onboard-1':'destination');}
  if(step==='register'){if(!v.noSponsor&&!knownSponsor)er.sponsor=v.sponsor?.trim()?unknownSponsor:'Укажите спонсора или выберите подбор';if(!google){if(!emailOK(v.email))er.email='Введите корректный email';if(!passwordOK(v.newPassword))er.newPassword='Не меньше 8 символов, буква и цифра';}if(!v.consent)er.consent='Нужно принять условия';if(Object.keys(er).length)return fail(er);sponsorEdit.finish();request(google?'onboard-1':'verify');}
  if(step==='forgot'){if(!emailOK(v.email))return fail({email:'Введите корректный email'});request('reset-code');}
  if(step==='verify'||step==='reset-code'){if(v.code?.length!==6)return fail({code:'Введите все 6 цифр'});if(codeAttempts.current>=5)return fail({code:'Слишком много попыток. Запросите новый код.'});if(v.code!=='123456'||scenario==='invalid-code'){codeAttempts.current++;return fail({code:'Неверный код. Попробуйте ещё раз.'});}if(scenario==='expired'||Date.now()-codeIssued.current>900000)return fail({code:'Срок действия кода истёк. Запросите новый.'});request(step==='verify'?'onboard-1':'new-password');}
  if(step==='new-password'){if(!passwordOK(v.newPassword))er.newPassword='Не меньше 8 символов, буква и цифра';if(Object.keys(er).length)return fail(er);request('reset-success');}
  if(step==='onboard-1'){for(const k of ['first','last','country','city'])if(!v[k]?.trim())er[k]='Заполните поле';if(shortProfile){if(Object.keys(er).length)return fail(er);request('welcome');return;}const birth=formatDateInput(v.birth||''),birthError=dateInputError(birth);if(birthError)er.birth=birthError;else{const limit=new Date();limit.setFullYear(limit.getFullYear()-18);if(parseDate(birth)>limit)er.birth='Регистрация доступна с 18 лет';}if(!er.birth)update('birth',birth);if(Object.keys(er).length)return fail(er);go('onboard-2');}
  if(step==='onboard-2'){if(!validatePhoneNumber(v.phone,v.phoneCountry||v.country))er.phone='Введите корректный номер телефона';if(v.messenger&&!v.samePhone&&!validatePhoneNumber(v.messengerPhone,v.messengerPhoneCountry||v.phoneCountry||v.country))er.messengerPhone='Введите корректный номер телефона';if(Object.keys(er).length)return fail(er);if(scenario==='phone-existing'||scenario==='deleted')return fail({phone:scenario==='phone-existing'?'Этот телефон уже зарегистрирован':accountErrors.deleted});if(smsTarget!==phoneKey){setSmsTarget(phoneKey);update('code','');startCooldown();return;}if(v.code!=='123456'||codeAttempts.current>=5||Date.now()-codeIssued.current>900000){codeAttempts.current++;return fail({code:'Проверьте код или запросите новый'});}go('onboard-3');}
  if(step==='onboard-3')request('welcome');
 }
 function setHasSponsor(enabled){
  if(!enabled&&sponsorEdit.active)sponsorEdit.cancel();
  update('noSponsor',!enabled);
  setErrors(old=>({...old,sponsor:undefined}));
 }
 function field(k,label,type='Text',placeholder=label){
  const error=errors[k]||(k==='sponsor'&&v.sponsor?.trim()&&!knownSponsor?unknownSponsor:undefined);
  label=t(label);placeholder=t(placeholder);return <div className="auth-field">{k!=='sponsor'&&!(step==='forgot'&&k==='email')&&<label>{label}</label>}<Shared.Field key={k} group={group(type==='Phone'?'Auth / Phone':'Auth / Input')} embedded type={type} label={label} placeholder={placeholder} value={v[k]||''} onChange={x=>update(k,x)} error={t(error)} showErrorMessage validateOnBlur={false} showPasswordRules={k==='newPassword'} emailSuggestions={k==='email'||k==='login'} countryCode={v[k==='messengerPhone'?'messengerPhoneCountry':'phoneCountry']||v.phoneCountry||v.country} onCountryChange={x=>update(k==='messengerPhone'?'messengerPhoneCountry':'phoneCountry',x)}/></div>;}
 function select(k,label,items){label=t(label);return <div className="auth-field"><label>{label}</label><Shared.Select group={group('Auth / Select')} searchable={k==='country'||k==='city'} embedded label={label} placeholder={t(k==='country'?'Выберите страну':k==='city'?'Выберите город':'Выберите мессенджер')} items={items} value={v[k]||''} onChange={x=>update(k,x)} error={t(errors[k])}/></div>;}
 function button(label,click=submit,tone='Primary'){label=t(label);return <>{tone==='Primary'&&click===submit&&notice&&notice!=='Новый код отправлен'&&<AuthNotice tone="error" role="alert">{t(notice)}</AuthNotice>}<Shared.Button group={group('Boris / Button')} choice={{Tone:tone,Size:'48'}} label={label} onClick={click} disabled={busy} loading={busy&&tone==='Primary'}/></>;}
 function errorId(k){return errors[k]?errorPrefix+k:undefined;}
 function check(k,label){label=t(label);return <div><label className="auth-check"><Shared.Toggle group={group('Boris / Checkbox')} value={!!v[k]} ariaLabel={label} ariaInvalid={!!errors[k]} ariaDescribedBy={errorId(k)} onChange={x=>update(k,x)} disabled={busy}/><span>{label}</span></label><AuthFieldError id={errorId(k)}>{t(errors[k])}</AuthFieldError></div>;}

 const blockedLogin=['blocked','login-blocked'].includes(scenario);
 const translateFooter=t;
 const titles={...steps,login:'Вход в Бизнес-центр',register:google?'Завершите регистрацию':'Регистрация',verify:'Подтвердите email','onboard-1':'Расскажите о себе','onboard-2':'Как с вами связаться','onboard-3':'Проверьте данные','new-password':'Новый пароль'};
 return <>{settingsTarget&&createPortal(<div className="toolbar auth-toolbar"><select aria-label={t("Экран")} value={step} onChange={e=>go(e.target.value)}>{Object.entries(steps).map(([k,label])=><option key={k} value={k}>{t(label)}</option>)}</select><select aria-label={t("Сценарий")} value={scenario} onChange={e=>{setScenario(e.target.value);setNotice('');setErrors({});if(['verify','reset-code'].includes(step)){setV(x=>({...x,code:''}));autoCode.current='';}}}><option value="loading">Подгрузка экрана</option><option value="success">{t("Успех")}</option><option value="error">{t("Ответ сервера: ошибка")}</option><option value="network">{t("Нет сети")}</option><option value="invalid-code">{t("Неверный код")}</option><option value="expired">{t("Код истёк")}</option></select><button onClick={()=>{setV({remember:true,samePhone:true});setGoogle(false);go('login');}}>{t("Начать заново")}</button></div>,settingsTarget)}
 <div ref={pageRoot} className="auth-page"><section className="auth-left"><div className="auth-top"><a className="auth-home" href="?tab=cabinet&page=overview" aria-label={t("Virena – на главную")} onClick={goHome}><img src={logo} alt="" width="140"/></a><LanguageSelector key={step} {...{Shared,db}} value={locale} onChange={setLocale}/></div>
 <form ref={form} className="auth-form" data-loading={screenLoading||undefined} aria-busy={screenLoading} inert={(screenLoading&&!['login','register'].includes(step))||undefined} noValidate onSubmit={submit} onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&(e.target.getAttribute('role')!=='combobox'||e.target.dataset.emailSuggestions==='true')){e.preventDefault();submit();}}}>{['login','register'].includes(step)&&<AuthTabs value={step} disabled={busy} onChange={next=>{setGoogle(false);go(next);}}/>}{['verify','forgot','reset-code','new-password','onboard-1','onboard-2','onboard-3'].includes(step)&&<div className="auth-exit"><BackButton {...{Shared,db}} label={t("Вернуться ко входу")} onClick={()=>{update('code','');go('login');}}/></div>}<div ref={skeletonPanel} id="auth-mode-panel" role={['login','register'].includes(step)?'tabpanel':undefined} aria-labelledby={['login','register'].includes(step)?'auth-tab-'+step:undefined} className={'auth-mode-panel'+(['welcome','reset-success'].includes(step)?' auth-result':'')}>{step==='reset-success'&&<SuccessMark Shared={Shared}/>}<h1>{t(titles[step])}</h1>
 {step==='login'&&<><p>{t("Ваш бизнес, команда и вознаграждения – в одном месте")}</p>{blockedLogin?<AuthBlocked Shared={Shared} group={group('Boris / Button')} message={t(accountErrors.blocked)} label={t('Обратиться в поддержку')} onSupport={()=>setModal('Поддержка')}/>:<><GoogleAuthButton Shared={Shared} group={group('Boris / Button')} label={t('Войти через Google')} onClick={()=>setModal('google')} disabled={busy}/><div className="auth-divider">{t("или")}</div>{field('login','Email, телефон или логин')}{field('password','Пароль','Password','Введите пароль')}<div className="auth-between">{check('remember','Запомнить меня')}<button type="button" className="auth-link" onClick={()=>go('forgot')}>{t("Забыли пароль?")}</button></div>{button('Войти')}</>}</>}
 {step==='register'&&<>{!google&&<><GoogleAuthButton Shared={Shared} group={group('Boris / Button')} label={t('Продолжить с Google')} onClick={()=>setModal('google')} disabled={busy}/><div className="auth-divider">{t("по email")}</div>{field('email','Email','Text','Введите email')}{field('newPassword','Пароль','Password','Введите пароль')}</>}<section className="auth-sponsor-section" aria-label={t("Спонсор")}><div className="auth-sponsor-heading"><label id="sponsor-toggle-label" onClick={()=>!busy&&setHasSponsor(!!v.noSponsor)}>{t("У меня есть спонсор")}</label><Shared.Toggle group={group('Boris / Switch')} value={!v.noSponsor} ariaLabel="У меня есть спонсор" onChange={setHasSponsor} disabled={busy}/></div><div className="auth-sponsor-reveal" data-open={!v.noSponsor} inert={!!v.noSponsor} aria-hidden={!!v.noSponsor}><div className="auth-sponsor-clip">{knownSponsor&&!sponsorEdit.active
  ?<AuthSponsorCard name={profileName} id={profileInitialData.personal.partnerId} stars={3} locale={locale}
    action={<button type="button" className="auth-link" onClick={sponsorEdit.start}>{t('Изменить')}</button>}/>
  :<>{field('sponsor','ID или логин спонсора')}
    {sponsorEdit.active&&<div className="auth-sponsor-edit-actions">
     {knownSponsor&&<button type="button" className="auth-link" onClick={sponsorEdit.finish}>{t('Сохранить')}</button>}
     <button type="button" className="auth-link" onClick={sponsorEdit.cancel}>{t('Отменить')}</button>
    </div>}</>}</div></div></section>{check('consent','Я принимаю Условия участия, Политику конфиденциальности и Этический кодекс')}{button('Зарегистрироваться')}</>}
 {['verify','reset-code'].includes(step)&&<><div className="auth-email-recipient"><p>{t(step==='reset-code'?'Если аккаунт с этим email существует, мы отправили на него код.':'Код отправлен на')}</p><div><strong>{v.email||t('ваш email')}</strong><button type="button" className="auth-link" aria-label={t("Изменить email")} onClick={()=>go(step==='verify'?'register':'forgot')}>{t("Изменить")}</button></div></div><Shared.Field group={group('Auth / Input')} embedded type="Code" label={t("Код подтверждения")} placeholder={t("6 цифр")} codeLength={6} value={v.code||''} onChange={x=>update('code',x)} error={t(errors.code)} showErrorMessage validateOnBlur={false}/>{button('Подтвердить')}<Shared.Button group={group('Boris / Button')} choice={{Tone:'Soft',Size:'48'}} disabled={cooldown>0||busy} label={cooldown?resendLabel(cooldown):t('Отправить повторно')} onClick={()=>{update('code','');startCooldown();setNotice('Новый код отправлен');}}/></>}
 {step==='forgot'&&<><p>{t("Введите email, указанный при регистрации.")}</p>{field('email','Email','Text','Введите email')}{button('Получить код')}</>}
 {step==='new-password'&&<>{field('newPassword','Новый пароль','Password','Введите пароль')}{button('Сохранить пароль')}</>}
 {step==='onboard-1'&&<><p>{t(shortProfile?'Укажите данные как в документе.':'Шаг 1 из 3 · Укажите данные как в документе.')}</p>{field('first','Имя')}{field('last','Фамилия')}{!shortProfile&&field('birth','Дата рождения','Date','ДД.ММ.ГГГГ')}{select('country','Страна',Object.keys(cities))}{select('city','Город',cities[v.country]||[])}{button('Далее')}</>}
 {step==='onboard-2'&&<><p>{t("Шаг 2 из 3")}</p>{field('phone','Телефон','Phone','Номер телефона')}{select('messenger','Мессенджер',['Telegram','WhatsApp'])}{v.messenger&&<>{check('samePhone','Мессенджер на этом же номере')}<div className="auth-sponsor-reveal" data-open={!v.samePhone} inert={!!v.samePhone} aria-hidden={!!v.samePhone}><div className="auth-sponsor-clip">{field('messengerPhone','Номер для мессенджера','Phone')}</div></div></>}<div className="auth-actions">{smsTarget===phoneKey&&<><Shared.Field group={group('Auth / Input')} embedded type="Code" codeLength={6} label="Код из SMS" value={v.code||''} onChange={x=>update('code',x)} error={t(errors.code)} showErrorMessage validateOnBlur={false}/><button type="button" className="auth-link" disabled={cooldown>0} onClick={()=>{update('code','');startCooldown();}}>{cooldown?resendLabel(cooldown):'Отправить код повторно'}</button></>}{button(smsTarget===phoneKey?'Подтвердить телефон':'Получить код из SMS')}{button('Назад',()=>go('onboard-1'),'Soft')}</div></>}
 {step==='onboard-3'&&<><p>{t("Шаг 3 из 3 · Проверьте данные перед сохранением.")}</p><dl className="auth-summary">{[['Имя',v.first],['Фамилия',v.last],['Дата рождения',v.birth],['Страна',v.country],['Город',v.city],['Телефон',({'Россия':'+7','Казахстан':'+7','Германия':'+49','США':'+1'}[v.phoneCountry||'Россия'])+' '+(v.phone||'')],['Мессенджер',v.messenger]].map(([k,x])=><React.Fragment key={k}><dt>{t(k)}</dt><dd>{['Страна','Город'].includes(k)?t(x||'Не указано'):(x||t('Не указано'))}</dd></React.Fragment>)}</dl><p>{t('Почту и телефон потом изменить нельзя.')}</p><div className="auth-actions">{button('Всё верно')}{button('Назад',()=>go('onboard-2'),'Soft')}</div></>}
 {step==='welcome'&&<><p>{t('Добро пожаловать,')} {v.first||t('новый участник')}!</p>
 <AuthAccountSummary sponsorLabel={t('Ваш спонсор')} accountId={<Shared.Copy embedded accountId="100246"/>}>
  {v.noSponsor||scenario==='sponsor-company'?<AuthSponsorCard name={t('Компания Virena')}/>
   :scenario==='sponsor-unavailable'||!knownSponsor?<AuthSponsorCard name={t('Спонсор недоступен')}/>
   :<AuthSponsorCard name={profileName} id={profileInitialData.personal.partnerId} stars={3} locale={locale}/>}
 </AuthAccountSummary>
 {scenario!=='ascan'&&<AuthNotice tone="warning">{t('Для активации аккаунта оплатите активность или покупку в течение 7 дней.')}</AuthNotice>}

 {button('Перейти в кабинет',()=>go('destination'))}</>}
 {step==='reset-success'&&<><p>{t("Пароль изменён. Вы автоматически вошли в аккаунт.")}</p>{button('Перейти в кабинет',()=>go('destination'))}</>}
 {step==='destination'&&<><p>{t("Вход сейчас недоступен.")}</p>{button('Выйти',()=>{setV({remember:true,samePhone:true});go('login');},'Soft')}</>}

 </div></form><footer>{['Условия участия','Конфиденциальность','Поддержка'].map(t=><button type="button" key={t} className="auth-link" onClick={()=>setModal(t)}>{translateFooter(t)}</button>)}</footer></section>
 <aside className="auth-promo" style={{backgroundImage:`linear-gradient(0deg,rgba(0,0,0,.55),transparent 45%),url(${db.assets[picture.src]?.url})`}}><a className="auth-home" href="?tab=cabinet&page=overview" aria-label={t("Virena – на главную")} onClick={goHome}><img src={logo} alt=""/></a><p>{t("Вибрация. Резонанс. Энергия.")}</p></aside></div>
 {notice==='Новый код отправлен'&&<div className="auth-toast" role="status"><Shared.Icon name="Auth / Icon / Success" tintColor="#28734b"/>{t(notice)}</div>}
 {modal&&<div className="auth-overlay" onClick={e=>{if(e.target===e.currentTarget)setModal('');}}><div className="auth-modal" role="dialog" aria-modal="true" aria-label={t(modal==='google'?'Вход через Google':modal)}><h2 tabIndex={modal==='google'?-1:undefined}>{t(modal==='google'?'Вход через Google':modal)}</h2><p>{t(modal==='google'?(accountErrors[scenario]||'Вход через Google сейчас недоступен.'):'Раздел сейчас недоступен.')}</p>{button('Закрыть',()=>setModal(''),'Soft')}</div></div>}
 </>;
}
