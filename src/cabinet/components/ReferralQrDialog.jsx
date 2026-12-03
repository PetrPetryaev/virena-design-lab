import React,{useEffect,useState} from 'react';
import QRCode from 'qrcode';
import CabinetDialog from './CabinetDialog.jsx';
import CabinetButton from './CabinetButton.jsx';
import {copyIcon} from '../../ds/linkActions.js';
import './referral-qr.css';

export function ReferralAddress({url}){
 return <a className="referral-address" href={url} target="_blank" rel="noopener noreferrer">{url.replace(/^https?:\/\//,'')}</a>;
}

export function LinkQr({url,label='QR-код ссылки'}){
 const [image,setImage]=useState('');
 const [error,setError]=useState(false);
 useEffect(()=>{
  let active=true;
  setImage('');setError(false);
  if(typeof url!=='string'||!url.trim()){setError(true);return()=>{active=false;};}
  QRCode.toDataURL(url,{errorCorrectionLevel:'M',margin:4,width:240})
   .then(data=>{if(active)setImage(data);})
   .catch(()=>{if(active)setError(true);});
  return()=>{active=false;};
 },[url]);
 return error?<p role="alert">Не удалось создать QR-код.</p>:image?<img src={image} width="240" height="240" alt={label}/>:<p role="status">Создаём QR-код…</p>;
}

export default function ReferralQrDialog({Shared,db,url,title,notification,onCopy,onClose}){
 const isLink=/^https?:\/\//.test(url);
 return <CabinetDialog className="referral-qr" Shared={Shared} db={db} title={title||'QR-код приглашения'} onClose={onClose} notification={notification}>
  <p>Отсканируйте QR-код камерой телефона.</p>
  <LinkQr url={url}/>
  {isLink?<div className="referral-url-row"><ReferralAddress url={url}/><CabinetButton Shared={Shared} db={db} size="40" icon={copyIcon} label="Копировать ссылку" onClick={()=>onCopy(url)}/></div>:<p>{url}</p>}
 </CabinetDialog>;
}
