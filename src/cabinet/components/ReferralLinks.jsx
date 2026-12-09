import ReferralLinkActions from './ReferralLinkActions.jsx';
import LanguageSelector from '../../ds/LanguageSelector.jsx';
import {CopyButton,CopyToast,useCopyFeedback} from '../../ds/CopyAction.jsx';
import React,{useState} from 'react';
import {useLocale} from '../../i18n.js';
import {shareIcon,shareLink} from '../../ds/linkActions.js';
import {marketInviteUrl,partnerInviteUrl} from '../../storeReferral.js';
import CabinetButton from './CabinetButton.jsx';
import ReferralQrDialog from './ReferralQrDialog.jsx';
import './referral-links.css';

const referralLinks=[
 ['Регистрация партнёра',partnerInviteUrl],
 ['Магазин для клиентов',marketInviteUrl],
];

export default function ReferralLinks({Shared,db,frozen,initialQr=false,modal=false,compact=false,language:controlledLanguage,onLanguageChange,onEmail,emailDisabled=false}){
 const locale=useLocale();
 const actionTone=compact?'Ghost':'Soft';
 const [localLanguage,setLocalLanguage]=useState(locale);
 const language=controlledLanguage??localLanguage, setLanguage=onLanguageChange??setLocalLanguage;
 const {message,notify,copy}=useCopyFeedback();
 const links=referralLinks.map(([label,makeUrl])=>({label,url:makeUrl(language)}));
 const [qr,setQr]=useState(()=>initialQr&&!frozen?links[1]:null);
 const share=async ({label,url})=>{
  try{if(await shareLink({title:label,text:'Ссылка Virena',url})==='copied')notify('Ссылка скопирована');}
  catch{notify('Не удалось поделиться ссылкой');}
 };
 return <div className={`referral-links${compact?' referral-links-compact ds-outlined-cell':''}`}>
  {!compact&&<div className="referral-language"><span>Язык ссылки</span>{frozen?<span>{language.toUpperCase()}</span>:<LanguageSelector {...{Shared,db}} label="Язык ссылки" value={language} onChange={setLanguage}/>}</div>}
  {links.map((link)=> <div className="pd-link" key={link.label}>
   <div className="referral-link-copy"><strong>{link.label}</strong>{frozen?<small>Ссылка недоступна</small>:<a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Открыть ссылку: ${link.label}`}>Открыть ссылку</a>}</div>
   <ReferralLinkActions>
    <CopyButton tone={actionTone} Shared={Shared} db={db} label={`Копировать: ${link.label}`} disabled={frozen} onClick={()=>copy(link.url,'Ссылка скопирована','Не удалось скопировать ссылку')}/>
    <CabinetButton tone={actionTone} Shared={Shared} db={db} size="40" icon="qr-code-linear" label={`QR-код: ${link.label}`} disabled={frozen} onClick={()=>{notify('');setQr(link);}}/>
    <CabinetButton tone={actionTone} Shared={Shared} db={db} size="40" icon={shareIcon} label={`Поделиться: ${link.label}`} disabled={frozen} onClick={()=>share(link)}/>
   </ReferralLinkActions>
  </div>)}
  {compact&&<div className="pd-link"><strong>Приглашение по email</strong><ReferralLinkActions><CabinetButton tone={actionTone} Shared={Shared} db={db} size="40" icon="letter-linear" label="Приглашение по email" disabled={emailDisabled} onClick={onEmail}/></ReferralLinkActions></div>}
  {frozen&&<p>Ссылки недоступны до продления активности.</p>}
  {qr&&!frozen&&<ReferralQrDialog Shared={Shared} db={db} title={qr.label} url={qr.url} notification={message} onCopy={url=>copy(url,'Ссылка скопирована','Не удалось скопировать ссылку')} onClose={()=>{notify('');setQr(null);}}/>}
  {message&&!qr&&(modal?<div className="referral-feedback" role="status">{message}</div>:<CopyToast message={message}/>)}
 </div>;
}
