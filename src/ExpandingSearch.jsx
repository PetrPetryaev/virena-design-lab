import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import './expanding-search.css';

export default function ExpandingSearch({Shared,db,value,onChange,label,triggerLabel=label,placeholder=label,size='40',persistent=false}){
  const [open,setOpen]=useState(Boolean(value));
  const expanded=persistent||open;
  const field=useRef(null),trigger=useRef(null),restoreFocus=useRef(false),pointerToggle=useRef(false);
  useEffect(()=>{if(value&&!persistent)setOpen(true);},[value,persistent]);
  useLayoutEffect(()=>{
    if(restoreFocus.current){
      if(open)field.current?.focus();
      else trigger.current?.querySelector('button')?.focus();
      restoreFocus.current=false;
    }
  },[open]);
  function toggle(next,event){
    pointerToggle.current=event.detail>0;
    if(persistent){onChange('');field.current?.focus();return;}
    restoreFocus.current=true;
    if(!next&&value)onChange('');
    setOpen(next);
  }
  const group=db.components.find(c=>c.name==='Boris / Icon button');
  const choice={Tone:'Soft',Size:size};
  return <div className="expanding-search-frame" data-open={expanded} data-pointer-toggle={pointerToggle.current&&!persistent} data-size={size} data-persistent={persistent||undefined}>
    {expanded?<div className="expanding-search" data-open="true" onKeyDown={event=>{
      if(event.key==='Escape'&&(!persistent||value)){
        event.preventDefault();
        toggle(false,event);
      }
    }}>
      <span className="expanding-search-leading" aria-hidden="true"><Shared.Icon name="Serach"/></span>
      <input ref={field} type="search" aria-label={label} placeholder={placeholder} value={value} onChange={event=>onChange(event.target.value)}/>
      {(!persistent||value)&&<Shared.Button group={group} choice={{Tone:'Ghost',Size:size}} ariaLabel={persistent?'Очистить поиск':'Закрыть поиск'} iconContent={<Shared.Icon name="Cross"/>} onClick={event=>toggle(false,event)}/>}
    </div>:<span ref={trigger}><Shared.Button group={group} choice={choice} ariaLabel={triggerLabel} ariaExpanded={false} iconContent={<Shared.Icon name="Serach"/>} onClick={event=>toggle(true,event)}/></span>}
  </div>;
}
