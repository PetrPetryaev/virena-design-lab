import {CopyToast,InlineCopyButton,useCopyFeedback} from '../../ds/CopyAction.jsx';
import React,{useEffect,useRef} from 'react';
import {useProfileSession} from './profileSession.js';
import {profileInitialData} from './profileData.js';
import MemberRank from './MemberRank.jsx';
import DisclosureChevron from '../../ds/DisclosureChevron.jsx';
import {triangleTreePath} from './triangleTree.js';
import {ownedOrderCells} from './commerceData.js';
import {memberStates} from './memberStates.js';
import {storeAccountPages} from '../../commerceRoutes.js';
const menuIcons=import.meta.glob('../../assets/navigation/*.svg',{eager:true,query:'?raw',import:'default'});
function MenuIcon({name,Shared}){const svg=menuIcons['../../assets/navigation/'+name+'.svg'];return svg?<span className="demo-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:svg.replaceAll('"black"','"currentColor"')}}/>:<Shared.Icon name={name}/>;}
const cellLabels={main:'Основная ячейка',left:'Левая ячейка',right:'Правая ячейка'};
const items=[['profile','Мой профиль','user-circle-linear'],['security','Безопасность','shield-linear'],['details','Реквизиты','wallet-linear'],['settings','Настройки','settings-linear']];
export default function ProfileMenu({pack,open,Shared,photo,page,marketplace=false,member='partner',rank=0,treeScenario,activeCell,triangleCells,onOwnCells,onThemeMenu,themeOpen=false,onCabinetCart,navigate,onClose,onLogout,dark,onTheme,onServices}){
 const ref=useRef(null);
 const session=useProfileSession();
 const personal={...profileInitialData.personal,...session.personal};
 const fullName=[personal.firstName,personal.lastName].filter(Boolean).join(' ');
 const {message,copy}=useCopyFeedback();
 const openCell=path=>{onClose();if(onOwnCells)onOwnCells(path);else navigate('genealogy');};
 const cells=triangleCells??ownedOrderCells(treeScenario==='own-cells'?'cells-three':undefined).map((cell,index)=>({...cell,role:['main','left','right'][index]}));

 useEffect(()=>{if(open&&document.activeElement?.matches('.cab-avatar:focus-visible'))ref.current?.querySelector('[role^=menuitem]')?.focus();},[open]);
 const keyDown=e=>{const buttons=[...ref.current.querySelectorAll('[role^=menuitem]')].filter(b=>b.offsetParent!==null),i=buttons.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}if(e.key==='Escape'){e.stopPropagation();onClose();document.querySelector('.cab-avatar')?.focus();}if(e.key==='Tab')onClose();};
 const row=(key,label,icon,action,mobile=false)=><button key={key} type="button" role="menuitem" className={mobile?'cab-mobile-option':undefined} aria-current={page===key?'page':undefined} onClick={action}><MenuIcon name={icon} Shared={Shared}/><span>{label}</span></button>;
 if(!open)return null;
 return <div className="cab-popover cab-profile-menu" data-theme-open={themeOpen||undefined} data-header-popover ref={ref} id="cab-account-actions" role="menu" aria-label="Меню аккаунта" onKeyDown={keyDown}>
   <div className="profile-menu-person">{photo?<img src={photo} alt=""/>:<Shared.Avatar initials={fullName.split(' ').map(word=>word[0]).join('')} size={40}/>}<div><b>{fullName}</b><InlineCopyButton Shared={Shared} role="menuitem" label="Скопировать ID" onClick={()=>copy(personal.partnerId,'ID скопирован','Не удалось скопировать ID')}>{personal.partnerId}</InlineCopyButton><CopyToast message={message}/></div></div>
  <div className="profile-menu-state">{rank>0&&<MemberRank rank={rank}/>}<Shared.Status label={memberStates[member]?.partner&&pack?pack:memberStates[member]?.status} tone={memberStates[member]?.status==='Партнёр'?'Success':'Neutral'}/></div>
  {memberStates[member]?.partner&&<div className="profile-menu-cells" role="group" aria-label="Мои ячейки"><strong>Мои ячейки</strong>{cells.map(cell=>{
   const path=triangleTreePath(cell), selected=path===(activeCell||'');
   return <button key={cell.id} type="button" role="menuitemradio" aria-checked={selected} onClick={()=>openCell(path)}>
    <MenuIcon name="user-circle-linear" Shared={Shared}/><span>{cellLabels[cell.role]}<small>{cell.login}</small></span>
    {selected&&<span className="profile-menu-cell-check" aria-hidden="true"><Shared.Icon name="check-circle-linear"/></span>}
   </button>;
  })}{row('cells','Все мои ячейки','widget-linear',()=>openCell(null))}</div>}
 {marketplace?storeAccountPages.filter(section=>section.menuLabel||section.key==='account-security').map(({key,menuLabel,label,icon})=>row(key,menuLabel||label,icon,()=>navigate(key))):items.map(([key,label,icon])=>row(key,label,icon,()=>navigate(key)))}
 {marketplace&&row('overview','Бизнес-центр','home-linear',()=>navigate('overview'))}
 {marketplace?<button type="button" role="menuitem" aria-controls="market-theme-menu" aria-expanded={themeOpen} onClick={onThemeMenu}>
  <MenuIcon name={dark?'sun-linear':'moon-linear'} Shared={Shared}/><span>Тема</span><DisclosureChevron/>
 </button>:row('theme','Тема',dark?'sun-linear':'moon-linear',onThemeMenu,true)}
 {!marketplace&&row('cart','Корзина','cart-linear',onCabinetCart,true)}
 {!marketplace&&row('services','Сервисы','widget-linear',onServices,true)}
 {row('logout','Выйти','logout-2-linear',onLogout)}
 </div>;
}
