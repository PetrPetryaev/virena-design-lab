import React, {useEffect,useState} from 'react';
import {ProfileCard} from '../../ds/ProfileCard.jsx';
import CabinetButton from './CabinetButton.jsx';
import googleLogo from '../../assets/google-g.png';
import virenaLogo from '../../assets/virena-logo.svg';
import './store-security.css';
import {useProfileSession,updateProfileSession} from './profileSession.js';

export default function StoreGoogleConnection({Shared,db,scenario,email}) {
 const sharedProfile=useProfileSession();
 const [state,setState]=useState(({ 'google-connected':'connected', 'google-error':'error', 'google-connecting':'connecting' })[scenario] || (sharedProfile.googleEmail?'connected':'disconnected'));
 useEffect(()=>{
  if(state!=='connecting'||scenario==='google-connecting') return;
  const timer=setTimeout(()=>{updateProfileSession({googleEmail:email});setState('connected');},800);
  return ()=>clearTimeout(timer);
 },[state,scenario,email]);
 const text={disconnected:'Google не подключён',connecting:'Подключение Google…',error:'Не удалось подключить Google. Попробуйте ещё раз.'};
 return <ProfileCard className="profile-google-card" title="Вход через Google" description={state==='connected'?undefined:'Используйте Google для входа в аккаунт.'}>
  {state!=='connected'&&<div className="store-google-art" aria-hidden="true">
   <span><img src={virenaLogo} alt=""/></span>
   <i/>
   <span><img src={googleLogo} alt=""/></span>
  </div>}
  <div className="store-google-row"><p role="status">{state==='connected'?<strong>{sharedProfile.googleEmail||email}</strong>:text[state]}</p><CabinetButton Shared={Shared} db={db} label={state==='connected'?'Отключить':state==='error'?'Повторить':'Подключить'} disabled={state==='connecting'} onClick={()=>{if(state==='connected'){updateProfileSession({googleEmail:null});setState('disconnected');}else setState('connecting');}}/></div>
 </ProfileCard>;
}
