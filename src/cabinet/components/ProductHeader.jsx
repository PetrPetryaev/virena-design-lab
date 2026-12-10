import React,{useLayoutEffect,useRef} from 'react';
import './header-popover.css';
import VirenaWordmark from '../../ds/VirenaWordmark.jsx';

export function HeaderIconButton({Shared, group, tone, label, icon, onClick, expanded, controls, className, buttonClassName, buttonRef, badge, children, tooltip=false}) {
 const button = group
  ? <Shared.Button group={group} choice={{Tone:tone,Size:'40'}} ariaLabel={label}
   ariaExpanded={expanded} ariaControls={controls} iconContent={icon} onClick={onClick}/>
  : <button type="button" ref={buttonRef} className={buttonClassName} aria-label={label}
   aria-expanded={expanded} aria-controls={controls} onClick={onClick}>{icon}</button>;
 if (!className && !badge && !children && !tooltip) return button;
 const Wrapper=children?'div':'span';
 return <Wrapper className={className||'market-action-count'} data-header-tooltip={tooltip?label:undefined}>{button}{badge}{children}</Wrapper>;
}

export function headerPopoverTrigger(header,id) {
 if(!id)return null;
 const trigger=header?.querySelector(`[aria-controls="${id}"]`);
 return trigger?.getClientRects().length?trigger:header?.querySelector('.cab-avatar');
}

export function useHeaderPopover(headerRef, id) {
 useLayoutEffect(()=>{
  if(!id)return;
  const header=headerRef.current;
  const panel=header?.querySelector('#'+id);
  if(!panel)return;
  const accountMenu=id==='market-theme-menu'?header.querySelector('#cab-account-actions'):null;
  function align() {
   const anchor=headerPopoverTrigger(header,id);
   const parent=panel.offsetParent;
   if(!anchor||!parent)return;
   const trigger=anchor.getBoundingClientRect(),container=parent.getBoundingClientRect();
   const viewport=document.documentElement.clientWidth;
   const inset=16;
   const accountLeft=accountMenu?container.left+accountMenu.offsetLeft:null;
   const beside=accountLeft!==null&&viewport>720&&accountLeft>=panel.offsetWidth+2*inset;
   const edge=beside?accountLeft-inset:accountLeft!==null?accountLeft+accountMenu.offsetWidth:trigger.right;
   const right=Math.min(viewport-inset,edge);
   panel.style.setProperty('--header-popover-right',container.right-right+'px');
   panel.style.setProperty('--header-popover-width',right-inset+'px');
   let top=trigger.bottom-container.top;
   if(accountMenu){
    const preferredTop=beside?trigger.top:container.top+accountMenu.offsetTop;
    const availableTop=document.documentElement.clientHeight-inset-panel.offsetHeight;
    top=Math.max(inset,Math.min(preferredTop,availableTop))-container.top;
   }
   panel.style.setProperty('--header-popover-top',top+'px');
  }
  align();
  const observer=new ResizeObserver(align);
  observer.observe(header);
  const trigger=headerPopoverTrigger(header,id);
  if(trigger)observer.observe(trigger);
  if(accountMenu){
   observer.observe(accountMenu);
   observer.observe(panel);
   accountMenu.addEventListener('scroll',align);
   accountMenu.addEventListener('animationend',align);
  }
  window.addEventListener('resize',align);
  return ()=>{
   observer.disconnect();
   accountMenu?.removeEventListener('scroll',align);
   accountMenu?.removeEventListener('animationend',align);
   window.removeEventListener('resize',align);
  };
 },[headerRef,id]);
}

export function ProductHeader({marketplace, onHome, title, count, mobile, menuButton, menuIcon, onMenu, actionsRef, popoverId, secondaryPopoverId, children}) {
 const header=useRef(null);
 useHeaderPopover(header,popoverId);
 useHeaderPopover(header,secondaryPopoverId);
 function goHome(event) {
  if(marketplace&&(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))return;
  event.preventDefault();
  onHome();
 }
 return <header ref={header} className="cab-header" data-header-surface={marketplace?'marketplace':'cabinet'}>
  <a className={marketplace?'marketplace-brand':'cab-mobile-brand'}
   href={marketplace?'?tab=store&page=shop':'?tab=cabinet&page=overview'}
   aria-label="Virena – на главную" data-header-tooltip={marketplace?'На главную':undefined} onClick={goHome}><VirenaWordmark alt=""/></a>
  {!marketplace&&<HeaderIconButton buttonRef={menuButton} buttonClassName="cab-mobile-menu cab-icon-button"
   label="Открыть меню" expanded={mobile} controls="cab-navigation" onClick={onMenu} icon={menuIcon}/>}
  <h1 className="cab-title">{title}{count!==null&&count!==undefined&&<span className="cab-title-count" aria-live="polite">{count}</span>}</h1>
  <div className="cab-top-actions" ref={actionsRef}>{children}</div>
 </header>;
}
