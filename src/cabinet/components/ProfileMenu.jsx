import React,{useEffect,useRef,useState} from 'react';
import {useProfileSession} from './profileSession.js';
import {profileInitialData} from './profileData.js';
import {memberStates} from './memberStates.js';
import {triangleStates} from './triangleCells.js';
import {copyIcon} from '../../ds/linkActions.js';
import {WishlistIcon} from '../../WishlistControls.jsx';
import {storeAccountPages} from '../../commerceRoutes.js';
const menuIcons=import.meta.glob('../../assets/navigation/*.svg',{eager:true,query:'?raw',import:'default'});
function MenuIcon({name,Shared}){if(name==='heart-linear')return <WishlistIcon/>;const svg=menuIcons['../../assets/navigation/'+name+'.svg'];return svg?<span className="demo-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:svg.replaceAll('"black"','"currentColor"')}}/>:<Shared.Icon name={name}/>;}
const items=[['profile','Мой профиль','user-circle-linear'],['security','Безопасность','shield-linear'],['details','Реквизиты','wallet-linear'],['settings','Настройки','settings-linear']];
export default function ProfileMenu({open,Shared,photo,page,marketplace=false,member='partner',rank=0,treeScenario,onOwnCells,triangle,navigate,onClose,onLogout,dark,onTheme,onServices}){
 const ref=useRef(null);
 const session=useProfileSession();
 const personal={...profileInitialData.personal,...session.personal};
 const fullName=[personal.firstName,personal.lastName].filter(Boolean).join(' ');
 const [copyStatus,setCopyStatus]=useState('');
 useEffect(()=>{if(!open)setCopyStatus('');},[open]);
 const openCell=path=>onOwnCells?onOwnCells(path):navigate('genealogy');
 const accountId=triangle?.active?.id||personal.partnerId;
 const accountStatus=triangleStates[triangle?.active?.state]?.label||memberStates[member]?.status;
 const accountRank=triangle?.active&&!triangle.active.isMain?triangle.active.rank:rank;
 const allCells=()=>{onClose();navigate('triangle');};

 useEffect(()=>{if(open&&document.activeElement?.matches('.cab-avatar:focus-visible'))ref.current?.querySelector('[role^=menuitem]')?.focus();},[open]);
 const keyDown=e=>{const buttons=[...ref.current.querySelectorAll('[role^=menuitem]')].filter(b=>b.offsetParent!==null),i=buttons.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}if(e.key==='Escape'){e.stopPropagation();onClose();document.querySelector('.cab-avatar')?.focus();}if(e.key==='Tab')onClose();};
 const row=(key,label,icon,action,mobile=false)=><button key={key} type="button" role="menuitem" className={mobile?'cab-mobile-option':undefined} aria-current={page===key?'page':undefined} onClick={action}><MenuIcon name={icon} Shared={Shared}/><span>{label}</span></button>;
 if(!open)return null;
 return <div className="cab-popover cab-profile-menu" ref={ref} id="cab-account-actions" role="menu" aria-label="Меню аккаунта" onKeyDown={keyDown}>
 {marketplace?<strong>Ваш аккаунт</strong>:<>
  <div className="profile-menu-person">{photo?<img src={photo} alt=""/>:<Shared.Avatar initials={fullName.split(' ').map(word=>word[0]).join('')} size={40}/>}<div><b>{fullName}</b><button type="button" role="menuitem" aria-label="Скопировать ID" onClick={async()=>{try{await navigator.clipboard.writeText(accountId);setCopyStatus('ID скопирован');}catch{setCopyStatus('Не удалось скопировать ID');}}}>{accountId}<Shared.Icon name={copyIcon}/></button><span role="status">{copyStatus}</span></div></div>
  <div className="profile-menu-state">{accountRank>0&&<span>Тесла {accountRank} {accountRank===1?'звезда':accountRank<5?'звезды':'звёзд'}</span>}<span>{accountStatus}</span></div>
   </>}
 {triangle?<div className="profile-menu-cells" role="group" aria-label="Мои ячейки">
  {!marketplace&&<strong>Мои ячейки</strong>}
  {triangle.cells.map(cell=><button type="button" key={cell.id} role="menuitemradio" aria-checked={cell.id===triangle.active?.id}
   onClick={()=>{if(triangle.select(cell.id)!==false)onClose();}}>
   <MenuIcon name="user-circle-linear" Shared={Shared}/><span>{cell.login}<small>{cell.position}</small></span>
   {cell.id===triangle.active?.id&&<span aria-hidden="true">✓</span>}
  </button>)}
  {row('triangle','Все мои ячейки','widget-linear',allCells)}
 </div>:!marketplace&&memberStates[member]?.partner&&<><strong>Мои ячейки</strong>{(treeScenario==='own-cells'?['','L','R']:['']).map(path=>row('cell'+path,personal.login+path.toLowerCase(),'user-circle-linear',()=>openCell(path)))}{row('cells','Все мои ячейки','widget-linear',()=>openCell(''))}</>}
 {marketplace?storeAccountPages.filter(section=>section.menuLabel).map(({key,menuLabel,icon})=>row(key,menuLabel,icon,()=>navigate(key))):items.map(([key,label,icon])=>row(key,label,icon,()=>navigate(key)))}
 {row('theme',dark?'Светлая тема':'Тёмная тема',dark?'sun-linear':'moon-linear',onTheme,true)}
 {!marketplace&&row('cart','Корзина','cart-linear',()=>navigate('cart'),true)}
 {!marketplace&&row('services','Сервисы','widget-linear',onServices,true)}
 {row('logout','Выйти','logout-2-linear',onLogout)}
 </div>;
}
