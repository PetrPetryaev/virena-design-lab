const sponsor = {id:'100245',login:'marina.s',name:'Марина С.',stars:3,email:'marina.s@example.com'};
const fixtureEmail='partner@example.com';
export const authReviewFixture=typeof location!=='undefined'
 &&['127.0.0.1','localhost','[::1]'].includes(location.hostname)
 &&new URLSearchParams(location.search).get('reviewFixture')==='1';

export function sponsorFor(value){
 const key=value?.trim().toLowerCase();
 return key===sponsor.id||key===sponsor.login?sponsor:null;
}

export const authScenarios={
 'cart-profile':'Аккаунт из корзины','phone-existing':'Телефон уже зарегистрирован',deleted:'Удалённый аккаунт',inheritance:'Наследование','sponsor-company':'Спонсор — компания','sponsor-unavailable':'Спонсор недоступен',ascan:'Регистрация из A-Scan',
 success:'Успех', loading:'Подгрузка экрана', error:'Ответ сервера: ошибка',
 network:'Нет сети', 'invalid-code':'Неверный код', expired:'Код истёк',
 'sponsor-found':'Спонсор найден', 'sponsor-invalid':'Спонсор не найден', 'sponsor-none':'Без спонсора',
 'google-new':'Новый аккаунт Google', 'google-existing':'Существующий аккаунт Google',
 'login-captcha':'Проверка после 5 попыток', 'login-locked':'Ограничение после 10 попыток',
 'login-blocked':'Доступ ограничен', 'login-google-only':'Вход только через Google',
 'login-unconfirmed':'Email не подтверждён', 'login-incomplete':'Профиль не заполнен',
 'recovery-support':'Восстановление через поддержку', 'financial-password':'Совпадение с финансовым паролем',
};

const presetValues={
 'sponsor-found':{sponsor:sponsor.id,noSponsor:false},
 'sponsor-invalid':{sponsor:'999999',noSponsor:false},
 'sponsor-none':{sponsor:'',noSponsor:true},
};

export const authPaths={
 login:'/login', register:'/register', verify:'/verify-email', forgot:'/forgot-password',
 'reset-code':'/recovery-code','new-password':'/new-password','reset-success':'/password-updated',
 'onboard-1':'/onboarding','onboard-2':'/onboarding/contacts','onboard-3':'/onboarding/review',
 welcome:'/welcome',
};

export function authStep(pathname){
 const path=pathname.replace(/\/$/,'');
 if(/^\/r\/[^/]+$/.test(path))return 'register';
 return Object.keys(authPaths).find(step=>authPaths[step]===path);
}

export function initialAuth({search,pathname}){
 const query=new URLSearchParams(search);
 const selected=query.get('scenario');
 const scenario=Object.hasOwn(authScenarios,selected)?selected:'success';
 const referral=pathname.match(/^\/r\/([^/]+)\/?$/)?.[1];
 const google=scenario==='google-new';
 const values=referral?{sponsor:referral,noSponsor:false}:presetValues[scenario]||{};
 const queryScreen=query.get('screen');
 const screen=(Object.hasOwn(authPaths,queryScreen)?queryScreen:null)||authStep(pathname)||(scenario==='financial-password'?'new-password':scenario==='recovery-support'?'forgot':referral||Object.hasOwn(presetValues,scenario)||google?'register':scenario.startsWith('login-')||scenario==='google-existing'?'login':null);
 return {scenario,screen,referral,values:google?{...fixtureProfile,...values,method:'google',email:fixtureEmail}:values,google,attempts:scenario==='login-locked'?10:scenario==='login-captcha'?5:0};
}

export function loginGate(attempts,scenario){
 if(scenario==='login-blocked')return 'blocked';
 if(scenario==='login-google-only')return 'google-only';
 if(attempts>=10)return 'locked';
 return attempts>=5?'captcha':'';
}

export function accountScenario(scenario,status){
 if(scenario==='login-unconfirmed'||status==='email-unconfirmed')return 'verify';
 if(scenario==='login-incomplete'||status==='profile-incomplete')return 'onboard-1';
 return 'destination';
}

const referralKey='virena-auth-referral-v1';
const progressKey='virena-auth-fixture-progress-v1';
const retention=30*24*60*60*1000;

function readFixture(key){
 if(authReviewFixture)return null;
 try{
  const record=JSON.parse(localStorage.getItem(key));
  return record?.until>Date.now()?record.value:null;
 }catch{return null;}
}
function writeFixture(key,value){
 if(authReviewFixture)return;
 try{
  if(value)localStorage.setItem(key,JSON.stringify({value,until:Date.now()+retention}));
  else localStorage.removeItem(key);
 }catch{/* Preview still works when local storage is unavailable. */}
}
export const savedSponsor=()=>readFixture(referralKey);
export const rememberSponsor=value=>writeFixture(referralKey,sponsorFor(value)?.id);
export const saveProgress=(email,step)=>{if(email?.trim().toLowerCase()===fixtureEmail)writeFixture(progressKey,step);};
export const resumeProgress=login=>login?.trim().toLowerCase()===fixtureEmail?readFixture(progressKey):null;
export const loginLockMs=15*60*1000;
export const fixtureProfile={first:'Анна',last:'Волкова',birth:'15.04.1990',country:'Россия',city:'Москва',phoneCountry:'Россия',phone:'9001234567'};

export const fallbackSponsor=sponsor;
export function activationDays(registeredAt=Date.now(),now=Date.now()){
 return Math.max(0,Math.min(7,Math.ceil((registeredAt+7*24*60*60*1000-now)/(24*60*60*1000))));
}
