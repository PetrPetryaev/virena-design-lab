import React from 'react';
import {createPortal} from 'react-dom';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import heartOutline from './assets/navigation/heart-linear.svg?raw';
import heartFilled from './assets/navigation/heart-bold.svg?raw';
import './wishlist.css';

// A white copy of the library outline keeps the heart legible over product photos.
const photoBacking=heartOutline.match(/<path[^>]*\/>/)[0]
 .replace('fill="none"','fill="white"').replace('stroke="currentColor"','stroke="white"').replace('stroke-width="1.5"','stroke-width="4"');
export function WishlistIcon({selected=false,outlined=false,iconRef}){
 const source=selected?heartFilled:heartOutline;
 return <span ref={iconRef} className="wishlist-icon" aria-hidden="true"
  dangerouslySetInnerHTML={{__html:outlined?source.replace('<path',photoBacking+'<path'):source}}/>;
}

export function WishlistHeart({Shared,db,product,selected,onClick,variant='photo'}){
 const icon=React.useRef(null);
 const previous=React.useRef(selected);
 React.useEffect(()=>{
  const added=selected&&!previous.current;
  previous.current=selected;
  if(!added||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const bounce=icon.current.animate([
   {transform:'scale(0.88)'},{transform:'scale(1.18)',offset:0.43},
   {transform:'scale(0.97)',offset:0.75},{transform:'scale(1)'},
  ],{duration:320,easing:'ease-out'});
  return ()=>bounce.cancel();
 },[selected]);
 const label=(selected?'Убрать из списка желаний: ':'В список желаний: ')+product.name;
 const photo=variant==='photo';
 return <span className={photo?'store-wish-heart':'store-wish-action'}><CabinetButton {...{Shared,db}} label={label} size="40" tone={photo?'Ghost':'Soft'} pressed={selected} icon="heart" leadingIconContent={<WishlistIcon selected={selected} outlined={photo} iconRef={icon}/>} onClick={onClick}/></span>;
}
export function WishlistNotice({notice,inline=false}){
 if(!notice)return null;
 const toast=<div className="auth-toast store-wish-toast" role="status">{notice.text}{notice.undo&&<button type="button" className="store-wish-undo" onClick={notice.undo}>Вернуть</button>}</div>;
 return inline?toast:createPortal(toast,document.body);
}
