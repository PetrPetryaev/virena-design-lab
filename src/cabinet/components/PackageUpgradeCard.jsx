import React from 'react';
import Button from './CabinetButton.jsx';
import {euro,bv} from './financeData.js';
import {partnerPackages,availableUpgrades,packageReward} from './packageData.js';
import {packageBadges} from './achievementAssets.js';
import './package-upgrade-card.css';

const badgeTone=pack=>({'--puc-package-color':packageBadges[pack.scenario].color});

export default function PackageUpgradeCard({Shared,db,pack,frozen,inactive,loading,skeleton,navigate,onConditions,example}) {
 const currentPackage=partnerPackages.find(({name})=>name===pack);
 const [nextPackage]=availableUpgrades(pack);
 const blocked=frozen||inactive;
 const hasExample=example?.id==='F-1105'&&Number.isFinite(example.purchaseAmount)&&Number.isFinite(example.rate);
 const actualExample=currentPackage?.scenario==='package-standard';
 const maxPackage=currentPackage&&!nextPackage;
 const examplePackage=nextPackage||currentPackage;
 const purchase=hasExample?(examplePackage?.scenario==='supervip'?examplePackage.threshold:example.purchaseAmount):null;
 const current=hasExample&&currentPackage?(actualExample?example.amount:packageReward(currentPackage,purchase,example.rate)):null;
 const future=hasExample&&nextPackage?packageReward(nextPackage,purchase,example.rate):null;
 const identity=(pack,label)=><div className="puc-identity">{packageBadges[pack.scenario].image?<img src={packageBadges[pack.scenario].image} alt=""/>:<Shared.Icon name="medal-ribbon-star-linear"/>}<div><span className="puc-identity-label">{label}</span><h2>{pack.name}</h2></div></div>;
 const headingActions=onConditions&&nextPackage?<Button Shared={Shared} db={db} icon="info-circle-linear" label="Условия повышения пакета" tone="Ghost" size="40" onClick={onConditions}/>:null;
 return <section aria-label="Партнёрский пакет" className={'profile-card puc-card'+(maxPackage?' puc-card-max':'')}>
 {loading?(skeleton?skeleton('пакет'):<p>Загрузка…</p>):!currentPackage?<div className="puc-empty">
   <div><span className="puc-identity-label">Ваш пакет</span><h2>Без пакета</h2></div>
   <p>{inactive?'Ячейка деактивирована.':frozen?'Выбор пакета доступен после восстановления.':`Выберите пакет для начислений. Пакеты от ${bv(partnerPackages[0].threshold)} €.`}</p>
   {!blocked&&<Button Shared={Shared} db={db} size="40" tone="Primary" label="Выбрать пакет" onClick={()=>navigate('shop','packages')}/>}
 </div>:!nextPackage?<div className="puc-single puc-max" style={badgeTone(currentPackage)}>
   {identity(currentPackage,'Ваш пакет')}
   <div className="puc-max-terms"><strong>Потолка засчёта нет</strong><p>В расчёт ВЗР входит вся сумма покупки.</p></div>
   {hasExample&&<div className="puc-result puc-max-example">
    <span>Пример расчёта ВЗР</span>
    <strong>{euro(current)}</strong>
    <small>Покупка {bv(purchase)} € × {bv(example.rate*100)}%</small>
   </div>}
   {blocked&&<p>{inactive?'Ячейка деактивирована.':'Аккаунт заморожен.'}</p>}
 </div>:<div className="puc-comparison">
  <div className="puc-actual">
    <div className="puc-heading">{identity(currentPackage,'Ваш пакет')}{headingActions}</div>
    {hasExample?<div className="puc-result"><span>{actualExample?'Начислено за покупку':'ВЗР с покупки'}</span><strong>{euro(current)}</strong><small>Сумма покупки — {bv(purchase)} €</small></div>
      :<p className="puc-caption">С одной покупки в расчёт ВЗР входит до {bv(currentPackage.threshold)} €.</p>}
  </div>
  <div className="puc-promo" style={badgeTone(nextPackage)}>
    {identity(nextPackage,'Следующий пакет')}
    {hasExample?<div className="puc-result"><span>Больше с той же покупки</span><strong>+{euro(future-current)}</strong><small>С пакетом «{nextPackage.name}» вышло бы {euro(future)}</small></div>
      :<p className="puc-caption">{nextPackage.scenario==='supervip'?'Потолка засчёта нет':`В расчёт ВЗР входит до ${bv(nextPackage.threshold)} € с одной покупки.`}</p>}
    <div className="puc-upgrade">
      {blocked?<p>{inactive?'Повышение недоступно для деактивированной ячейки.':'Повышение доступно после восстановления.'}</p>
        :<Button Shared={Shared} db={db} size="40" tone="Primary" label={`Перейти на ${nextPackage.name}`} onClick={()=>navigate('shop','upgrade')}/>}
    </div>
  </div>
 </div>}
 </section>;
}
