import React from 'react';
import photo from './assets/alexandra-avatar.png';
import './store-invitation.css';

export default function StoreInvitation({partner}){
 return <section className="store-invitation" aria-label="Приглашение партнёра">
  <img src={photo} alt=""/>
  <div><h2>Добро пожаловать в Virena!</h2><p>Вас приглашает <strong>{partner.name}</strong>. Заказ по этому приглашению будет связан с партнёром.</p></div>
 </section>;
}
