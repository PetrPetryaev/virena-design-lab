import React,{createContext,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import './checkbox.css';

export const CheckboxFaceContext=createContext(null);

export default function Checkbox({checked,defaultChecked,mixed=false,onStateChange,...inputProps}){
 const Face=useContext(CheckboxFaceContext);
 const input=useRef(null);
 const [hover,setHover]=useState(false);
 const [focus,setFocus]=useState(false);
 const [pressed,setPressed]=useState(false);
 const state=inputProps.disabled?'Disabled':pressed?'Pressed':focus?'Focus':hover?'Hover':'Default';
 useLayoutEffect(()=>{input.current.indeterminate=mixed;},[mixed,checked]);
 useEffect(()=>{onStateChange?.(state);},[state,onStateChange]);
 return <span className="ds-checkbox" data-ui="Toggle" data-state={state}
  onPointerEnter={()=>setHover(true)} onPointerLeave={()=>{setHover(false);setPressed(false)}}
  onPointerDown={()=>setPressed(true)} onPointerUp={()=>setPressed(false)}>
  <input {...inputProps} type="checkbox" ref={input} checked={checked} defaultChecked={defaultChecked}
   onFocus={event=>setFocus(event.currentTarget.matches(':focus-visible'))} onBlur={()=>setFocus(false)}/>
  <span aria-hidden="true" className="ds-checkbox-face">
   <Face state={state} value={mixed?'Mixed':checked?'On':'Off'}/>
  </span>
  {checked===undefined&&!mixed&&<span aria-hidden="true" className="ds-checkbox-on"><Face state={state} value="On"/></span>}
 </span>;
}
