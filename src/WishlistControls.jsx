import React from 'react';
import {createPortal} from 'react-dom';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import './wishlist.css';

export function WishlistIcon({selected=false}){return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill={selected?'currentColor':'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path fill={selected?'currentColor':'none'} d="M12 20.25S3 14.54 3 8.82a4.98 4.98 0 0 1 9-2.95 4.98 4.98 0 0 1 9 2.95c0 5.72-9 11.43-9 11.43Z"/></svg>;}

export function WishlistHeart({Shared,db,product,selected,onClick}){
 const label=(selected?'Убрать из списка желаний: ':'В список желаний: ')+product.name;
 return <span className="store-wish-heart"><CabinetButton {...{Shared,db}} label={label} size="40" tone="Ghost" pressed={selected} icon="heart" leadingIconContent={<WishlistIcon selected={selected}/>} onClick={onClick}/></span>;
}
export function WishlistNotice({notice,inline=false}){
 if(!notice)return null;
 const toast=<div className="auth-toast store-wish-toast" role="status">{notice.text}{notice.undo&&<button type="button" className="store-wish-undo" onClick={notice.undo}>Вернуть</button>}</div>;
 return inline?toast:createPortal(toast,document.body);
}
