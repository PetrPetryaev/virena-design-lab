import React,{useEffect,useId,useRef,useState} from 'react';
import './language-selector.css';

const languages=[['ru','Русский'],['en','English']];

export function LanguageOptions({value,onChange,className,icons={},selectedIcon,options=languages}){
 return options.map(([code,label])=><button key={code} type="button" className={className}
  lang={code} aria-pressed={value===code} onClick={()=>onChange(code)}>
  {icons[code]}<span>{label}</span>{value===code&&selectedIcon}
 </button>);
}

export default function LanguageSelector({Shared,db,value,onChange,label=value==='en'?'Language':'Язык',options}){
 const [open,setOpen]=useState(false);
 const root=useRef(null);
 const id=useId();
 const group=name=>db.components.find(component=>component.name===name);
 const closeAndFocus=()=>{
  setOpen(false);
  root.current?.querySelector('button')?.focus();
 };
 useEffect(()=>{
  if(!open)return;
  const dismiss=event=>{if(!root.current?.contains(event.target))setOpen(false);};
  document.addEventListener('pointerdown',dismiss);
  return ()=>document.removeEventListener('pointerdown',dismiss);
 },[open]);
 return <div ref={root} className="auth-language"
  onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}}
  onKeyDown={event=>{if(open&&event.key==='Escape'){event.stopPropagation();closeAndFocus();}}}>
  <Shared.Button group={group('Boris / Button')} label={value.toUpperCase()} ariaLabel={label}
   ariaExpanded={open} ariaControls={open?id:undefined} choice={{Tone:'Soft',Size:'40'}}
   onClick={()=>setOpen(previous=>!previous)} icon={group('Auth / Icon / Globe')?.id} showIcon/>
  <div id={id} hidden={!open} inert={!open} className="option-menu" role="group" aria-label={label}>
   <LanguageOptions options={options} value={value} onChange={code=>{onChange(code);closeAndFocus();}}/>
  </div>
 </div>;
}
