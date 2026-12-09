import React,{useEffect,useLayoutEffect,useRef} from 'react';
import './segmented-tabs.css';

export function SegmentedTabs({items,value,onChange,disabled=false,label,idPrefix,panelId,className='',surface='card'}){
 const visibleItems=items.filter(item=>item.visible!==false);
 const focusValue=visibleItems.find(item=>item.value===value&&!item.disabled)?.value??visibleItems.find(item=>!item.disabled)?.value;
 const track=useRef(null);
 const previousTab=useRef(null);
 const pointerSelection=useRef(false);
 useLayoutEffect(()=>{
  if(!window.KeyframeEffect||!('pseudoElement' in KeyframeEffect.prototype))return;
  const selected=track.current?.querySelector('[aria-selected=true]');
  const previous=previousTab.current;
  previousTab.current=selected;
  const animate=pointerSelection.current;
  pointerSelection.current=false;
  if(!animate||!selected||!previous?.isConnected||previous===selected||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const from=previous.getBoundingClientRect(),to=selected.getBoundingClientRect();
  if(!to.width||!from.width)return;
  const motion=selected.animate([
   {transformOrigin:'left center',transform:`translateX(${from.left-to.left}px) scaleX(${from.width/to.width})`},
   {transformOrigin:'left center',transform:'none'}
  ],{duration:160,easing:'ease-out',pseudoElement:'::before'});
  return ()=>motion.cancel();
 },[value,visibleItems.length]);
 useEffect(()=>{
  const el=track.current;
  if(!el)return;
  let frame=0,active=true;
  const showSelected=()=>{
   if(!active)return;
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    const selected=el.querySelector('[aria-selected=true]');
    if(!selected||el.scrollWidth<=el.clientWidth)return;
    const left=el.getBoundingClientRect().left+el.clientLeft;
    const right=left+el.clientWidth;
    const rect=selected.getBoundingClientRect();
    if(rect.left<left)el.scrollLeft+=rect.left-left;
    else if(rect.right>right)el.scrollLeft+=rect.right-right;
   });
  };
  const observer=new ResizeObserver(showSelected);
  observer.observe(el);
  for(const button of el.children)observer.observe(button);
  document.fonts?.ready.then(showSelected);
  showSelected();
  return()=>{active=false;observer.disconnect();cancelAnimationFrame(frame);};
 },[value,visibleItems.length]);
 function keyDown(e){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const tabs=[...e.currentTarget.parentElement.querySelectorAll('[role="tab"]')].filter(tab=>!tab.disabled&&tab.getClientRects().length);
  if(!tabs.length)return;
  const index=tabs.indexOf(e.currentTarget);
  const next=tabs[e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];
  next.click();
  requestAnimationFrame(()=>next.focus({preventScroll:true}));
 }
 return <div ref={track} className={'auth-flow-tabs '+className} data-surface={surface} role="tablist" aria-label={label}>
  {visibleItems.map(item=><button key={item.value} data-text-label={typeof item.label==='string'||undefined} id={idPrefix+item.value} type="button" role="tab" aria-selected={value===item.value} aria-controls={panelId} tabIndex={focusValue===item.value?0:-1} disabled={disabled||item.disabled} onClick={event=>{pointerSelection.current=event.detail>0&&item.value!==value;onChange(item.value);}} onKeyDown={keyDown}>{typeof item.label==='string'?<span className="segmented-label">{item.label}</span>:item.label}{item.count!=null&&<span className="segmented-count">{item.count}</span>}
   {item.badge!=null&&item.badge!==false&&<>
    <span className={'segmented-badge'+(item.badge===true?' is-dot':'')} aria-hidden="true">{item.badge===true?null:item.badge}</span>
    {item.badgeLabel&&<span className="segmented-badge-description">{item.badgeLabel}</span>}
   </>}</button>)}
 </div>;
}
