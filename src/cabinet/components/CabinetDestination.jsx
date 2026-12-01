import React from 'react';
import Button from './CabinetButton.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import {bv} from './financeData.js';
import {partnerPackages,availableUpgrades} from './packageData.js';

// These routes describe available prototype steps. They never simulate a payment.
const shopDestinations={
 upgrade:{title:'Повышение пакета'},
 packages:{title:'Партнёрские пакеты'},
 activity:{title:'Годовая активность',description:'Оплата годовой активности – 120 €.'},
 renewal:{title:'Продление активности',description:'Продление в льготном окне – 240 €.'},
 restore:{title:'Восстановление активности',description:'Восстановление после заморозки – 240 €.'},
};
export default function CabinetDestination({Shared,db,page,intent,navigate,pack}){
 const cart=page==='cart',destination=shopDestinations[intent];
 const current=partnerPackages.find(({name})=>name===pack);
 const [next]=availableUpgrades(pack);
 const description=intent==='upgrade'?(next?`${pack} → ${next.name}. Доплата ${bv(next.threshold-current.threshold)} €. Условия повышения и лимиты доступны в разделе «Финансы».`:'Повышение пакета недоступно.'):destination?.description;
 return <section className="cab-placeholder" aria-label={cart?'Корзина':destination.title}>
  <EmptyIllustration kind={cart?'cart':'shop'}/>
  <h2>{cart?'Корзина пока пуста':destination.title}</h2>
  {intent==='packages'?<p>{partnerPackages.map(({name,threshold})=>
   <React.Fragment key={name}>{name} — {bv(threshold)} €<br/></React.Fragment>)}</p>:<p>{cart?'Посмотрите продукты Virena в каталоге.':description}</p>}
  <p>{cart?'Добавление товаров и оформление заказа сейчас недоступны.':'Покупка и оплата пакетов и активности сейчас недоступны.'}</p>
  <div className="cab-destination-actions">
   <Button Shared={Shared} db={db} label="Перейти в каталог" tone="Primary" onClick={()=>navigate('shop')}/>
   <Button Shared={Shared} db={db} label={cart?'Мои покупки':'Открыть финансы'} onClick={()=>navigate(cart?'orders':'finances')}/>
  </div>
 </section>;
}
