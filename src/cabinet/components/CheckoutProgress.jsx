import React from 'react';

const steps=['Корзина','Получение','Способ оплаты','Страница оплаты','Результат'];
const shortSteps=['Корзина','Получение','Способ','Оплата','Итог'];
export default function CheckoutProgress({step}){
 return <ol className="checkout-progress" aria-label="Шаги оформления">{steps.map((label,index)=>
  <li key={label} aria-current={index===step?'step':undefined} data-complete={index<step}>
   <span aria-hidden="true"/><span className="checkout-step-full">{label}</span>
   <span className="checkout-step-short" aria-label={label}>{shortSteps[index]}</span>
  </li>
 )}</ol>;
}
