import React from 'react';

const steps=['Корзина','Получение','Способ оплаты','Страница оплаты','Результат'];
export default function CheckoutProgress({step}){
 return <ol className="checkout-progress" aria-label="Шаги оформления">{steps.map((label,index)=>
  <li key={label} aria-current={index===step?'step':undefined} data-complete={index<step}>
   <span aria-hidden="true"/>{label}
  </li>
 )}</ol>;
}
