import React,{useRef,useState} from 'react';
import {activeIds,activeUrl} from './activeReview.js';

const prefix='virena-review-note:';
const continuousNoteKey=context=>'virena-continuous-note:'+JSON.stringify(context);
function readNote(key){
 try{return localStorage.getItem(key)||'';}catch{return '';}
}
export function ReviewInbox(){
 const notes=[];
 const [feedback,setFeedback]=useState('');
 try{
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix))continue;
   let context;
   try{context=JSON.parse(key.slice(prefix.length));}catch{continue;}
   if(!Array.isArray(context))continue;
   const [id,state,device,flow]=context;
   if(activeIds.includes(id)&&typeof state==='string'&&['desktop','mobile'].includes(device))
    notes.push({key,id,state,device,href:activeUrl(id,device,state,flow),text:readNote(key)});
  }
 }catch{return null;}
 if(!notes.length)return null;
 return <details className="review-chapter review-inbox"><summary>Мои комментарии · {notes.length}</summary>
  {notes.map(n=><a key={n.key} href={n.href}><span>{n.text}</span><small>{n.id} · {n.device==='mobile'?'Телефон':'Десктоп'}</small></a>)}
  <button type="button" className="review-note-trigger" onClick={async()=>{
   try{await navigator.clipboard.writeText(notes.map(n=>[n.id,n.text,new URL(n.href,location.href).href].join('\n')).join('\n\n'));setFeedback('Комментарии скопированы');}
   catch{setFeedback('Буфер обмена недоступен.');}
  }}>Скопировать все со ссылками</button>
  <span role="status">{feedback}</span>
 </details>;
}

export default function ReviewNote({issue,state,device,flow,context,contextLabel,previousContexts=[]}){
 const ref=useRef(null);
 const key=context
  ? continuousNoteKey(context)
  : prefix+JSON.stringify([issue.id,state.value,device,...(flow==='all'?['all']:[])]);
 const [saved,setSaved]=useState(()=>readNote(key));
 const [note,setNote]=useState(saved);
 const [feedback,setFeedback]=useState('');
 const [saving,setSaving]=useState(false);
 const fileSync=context&&import.meta.env.DEV&&location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const pendingKey=key+':pending';
 const [needsSync,setNeedsSync]=useState(()=>fileSync&&readNote(pendingKey)==='1');
 const earlierNote=previousContexts.map(item=>readNote(continuousNoteKey(item))).find(Boolean);
 async function save(){
  const text=note.trim();
  try{
   if(text)localStorage.setItem(key,text);else localStorage.removeItem(key);
   if(fileSync)localStorage.setItem(pendingKey,'1');
  }catch{
   setFeedback('Сохранение недоступно. Скопируйте текст комментария.');
   return;
  }
  setSaved(text);
  if(fileSync){
   const [stateId,pass]=context;
   setSaving(true);
   try{
    const response=await fetch('/__virena-review-notes',{
     method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pass:String(pass),stateId,text}),
    });
    if(!response.ok||!(await response.json()).ok)throw new Error('Cannot save review note');
    localStorage.removeItem(pendingKey);
    setNeedsSync(false);
   }catch{
    setNeedsSync(true);
    setFeedback('Сохранено в браузере. Не удалось обновить файл комментариев. Можно повторить сохранение.');
    return;
   }finally{
    setSaving(false);
   }
  }
  ref.current?.close();
 }
 return <>
  <button className="review-note-trigger" type="button" onClick={()=>{setNote(readNote(key));setFeedback(needsSync?'Не удалось обновить файл комментариев. Можно повторить сохранение.':'');ref.current.showModal();ref.current.querySelector('textarea').focus({preventScroll:true});}}>{saved?'Мой комментарий':'Комментарий'}</button>
  <dialog ref={ref} className="review-note-dialog" aria-label="Комментарий к состоянию">
   <form onSubmit={e=>{e.preventDefault();save();}}>
    <div className="review-note-heading"><label htmlFor="review-note-text">Комментарий к состоянию</label><button type="button" aria-label="Закрыть" onClick={()=>ref.current.close()}>×</button></div>
    <p>{issue.id} · {state.label} · {contextLabel??(device==='mobile'?'Телефон':'Десктоп')}</p>
    {earlierNote&&<div className="review-note-earlier"><strong>Комментарий предыдущего прохода</strong><p>{earlierNote}</p></div>}
    <textarea disabled={saving} id="review-note-text" value={note} onChange={e=>setNote(e.target.value)} />
    <small>{fileSync?'Сохраняется в этом браузере и локальном файле ревью.':'Сохраняется в этом браузере.'}</small>
    <div role="status">{feedback}</div>
    <div className="review-note-actions"><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText([issue.id+' · '+state.label,location.href,note].join('\n'));setFeedback('Скопировано');}catch{setFeedback('Буфер обмена недоступен.');}}}>Скопировать со ссылкой</button><button type="submit" disabled={saving||(!needsSync&&saved===note.trim())}>{saving?'Сохраняем…':'Сохранить'}</button></div>
   </form>
  </dialog>
 </>;
}
