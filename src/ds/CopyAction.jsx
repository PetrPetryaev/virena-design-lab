import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import Button from '../cabinet/components/CabinetButton.jsx';
import {copyIcon} from './linkActions.js';

export function CopyButton({Shared, db, tone, label, onClick, disabled}) {
 return <Button {...{Shared,db,tone,label,onClick,disabled}} size="40" icon={copyIcon}/>;
}

export function InlineCopyButton({Shared, children, className, label, role, onClick, icon}) {
 return <button type="button" className={className} role={role} aria-label={label} onClick={onClick}>
  {children}{icon ?? <Shared.Icon name={copyIcon}/>}
 </button>;
}

export function useCopyFeedback() {
 const [message,setMessage]=useState('');
 const timer=useRef();
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 function notify(text) {
  clearTimeout(timer.current);
  setMessage(text);
  if(text)timer.current=setTimeout(()=>setMessage(''),2800);
 }
 async function copy(value,success='Скопировано',failure='Не удалось скопировать') {
  try{await navigator.clipboard.writeText(value);notify(success);}
  catch{notify(failure);}
 }
 return {message,notify,copy};
}

export function CopyToast({message}) {
 return message?createPortal(<div className="auth-toast" role="status">{message}</div>,document.body):null;
}
