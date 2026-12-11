import {getProfileSession,useProfileSession} from './profileSession.js';
import CheckoutProgress from './CheckoutProgress.jsx';
import StatusChip from '../../ds/StatusChip.jsx';
import BackButton from '../../ds/BackButton.jsx';
import Checkbox from '../../ds/Checkbox.jsx';
import Disclosure from '../../ds/Disclosure.jsx';
import React,{useId,useLayoutEffect,useRef,useState} from 'react';
import Button from './CabinetButton.jsx';
import {ProfileCard as Card} from '../../ds/ProfileCard.jsx';
import Dialog from './CabinetDialog.jsx';
import {DialogContents,ProfileField as Field} from './Profile.jsx';
import CheckoutRecipient from './CheckoutRecipient.jsx';
import CheckoutFulfillment,{FulfillmentDetails,CheckoutRegion,changeCheckoutRegion} from './CheckoutFulfillment.jsx';
import GuestCheckout from './GuestCheckout.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import {products,AssetImage} from '../../Storefront.jsx';
import {formatCents} from '../../numberFormat.js';
import {formatStoreCents as euro,formatPoints} from '../../storePrices.js';
import {addressErrors,parseBonusAmount,checkoutQuote,checkoutErrors,checkoutPayerCell,fulfillmentDetails,unitPriceCents,checkoutLinePoints,goodsPoints,orderCell,triangleCellLabels,triangleGroups,triangleProducts,triangleQuote} from './commerceData.js';
import {profileAccountBalances} from './profileAccountBalances.js';
import {profileInitialData} from './profileData.js';
import cardIcon from '../../assets/navigation/card-linear.svg';
import walletIcon from '../../assets/navigation/wallet-linear.svg';
import './checkout.css';
import './checkout-success.css';

export const paymentLabels={external:'Банковская карта','external-bonus':'Внешняя оплата + бонусный счёт',balance:'Балансовый счёт','saved-card':'Сохранённая карта'};
const paymentMethods=[
 {value:'external',title:paymentLabels.external,description:'Введите данные карты на странице оплаты',icon:cardIcon},
 {value:'balance',title:paymentLabels.balance,description:'Средства на вашем счёте Virena',icon:walletIcon},
];
const savedCardFixture={value:'saved-card',title:paymentLabels['saved-card'],description:'•••• 4242',icon:cardIcon};
const checkoutBalance=scenario=>{
 if(scenario==='payment-balance-insufficient')return 1000;
 if(['ready','single','many','physical','digital','recipient-ready','cells-two','cells-three','payment-balance'].includes(scenario))return profileAccountBalances.balance;
 return null;
};
const paymentMethod=draft=>draft.payment==='external-bonus'?'external':draft.payment;
const bonusSelected=draft=>draft.useBonus??draft.payment==='external-bonus';
const checkoutAccount=(draft,scenario,activeCell)=>{
 if(draft.buyerContact)return null;
 const payer=activeCell??checkoutPayerCell(draft,scenario);
 return draft.forOther?draft.recipientCell&&{id:draft.recipientCell.id,login:draft.recipientCell.login,payer}:payer;
};

export function CheckoutPaymentOptions({Shared,db,draft,setDraft,onChange,onTopUp,error,scenario='ready',quote}){
 const id=useId(),money=paymentMethod(draft),bonus=bonusSelected(draft);
 const balance=quote.groups&&scenario!=='payment-balance-insufficient'?profileAccountBalances.balance:checkoutBalance(scenario),shortfall=balance==null?0:Math.max(0,(quote?.payableCents??0)-balance);
 const options=scenario==='payment-saved-card'?[savedCardFixture,...paymentMethods]:paymentMethods;
 const cap=quote.bonusCapCents;
 const amount=draft.bonusAmount??(bonus?String(cap/100):'');
 const exceedsLimit=bonus&&parseBonusAmount(amount)>cap;
 const update=changes=>{setDraft(d=>({...d,...changes}));onChange?.();};
 return <>
  <fieldset className="checkout-payment-options" aria-describedby={error?id+'error':undefined}>
   <legend>Как вам удобнее оплатить?</legend>
   {options.map(option=>{
    const balanceOption=option.value==='balance';
    const description=balanceOption?(balance==null?'Остаток пока недоступен':`Доступно ${formatCents(balance)}`):option.description;
    return <div key={option.value} className="checkout-payment-entry"><div className="checkout-payment-option checkout-choice"><label className="checkout-payment-choice-label">
    <input type="radio" name={id} value={option.value} checked={money===option.value} disabled={balanceOption&&(balance==null||shortfall>0)} aria-invalid={error?true:undefined}
     onChange={()=>update({payment:option.value,useBonus:bonus})}/>
    <span className="checkout-payment-icon" aria-hidden="true" style={{maskImage:`url("${option.icon}")`,WebkitMaskImage:`url("${option.icon}")`}}/>
    <span><strong>{option.title}</strong><small>{description}</small>
     {balanceOption&&shortfall>0&&<StatusChip className="checkout-balance-shortfall" tone="Danger">Не хватает {euro(shortfall)}</StatusChip>}
    </span>
   </label>
   {balanceOption&&shortfall>0&&onTopUp&&<Button {...{Shared,db}} tone="Soft" size="40" label="Пополнить" ariaLabel="Пополнить балансовый счёт" onClick={onTopUp}/>}
   </div>
  {option.value==='external'&&money==='external'&&<label className="checkout-save-card"><Checkbox checked={!!draft.saveCard} onChange={event=>update({saveCard:event.target.checked})}/>Сохранить карту для автосписаний</label>}
   </div>;
   })}
  </fieldset>
  {error&&<p className="profile-error" id={id+'error'} role="alert">{error}</p>}
  {money&&<div className="checkout-check checkout-switch checkout-switch-panel checkout-bonus-panel" onClick={event=>{if(!event.target.closest('button'))update({useBonus:!bonus});}}>
   <div className="checkout-switch-copy">
    <strong>Оплатить часть бонусным счётом</strong>
    <small>Доступно на бонусном счёте {formatCents(profileAccountBalances.bonus)} · Для этого заказа до {euro(cap)}</small>
   </div>
   <Shared.Toggle group={db.components.find(c=>c.name==='Boris / Switch')} value={bonus} ariaLabel="Использовать бонусный счёт" onChange={value=>update({useBonus:value})}/>
  </div>}
  {money&&bonus&&<div className="checkout-bonus-amount">
   <Field {...{Shared,db}} label="Сумма с бонусного счёта, €" value={amount} placeholder="0,00"
    onChange={value=>{if(value===''||/^\d{1,8}(?:[.,]\d{0,2})?$/.test(value))update({bonusAmount:value});}}
    error={exceedsLimit?'Можно оплатить до '+euro(cap):undefined}
    trailingContent={<Button {...{Shared,db}} size="32" tone="Primary" label="Максимум" onClick={()=>update({bonusAmount:(cap/100).toFixed(2).replace('.',',')})}/>}/>
   {!exceedsLimit&&quote.bonusCents>0&&<p className="checkout-bonus-remainder" role="status">{quote.payableCents===0?'Заказ оплачивается бонусным счётом полностью':`${money==='balance'?'С балансового счёта':'С банковской карты'} к оплате ${euro(quote.payableCents)}`}</p>}
   <p className="checkout-caption">Это не скидка. Баллы, ВЗР и статус считаются со всей суммы заказа.</p>
  </div>}
 </>;
}

function summaryFulfillment(draft,physical,available){
 if(!physical||!available)return;
 const pickup=draft.fulfillment==='showroom';
 const savedAddress=pickup||draft.addressMode!=='edit'?draft:draft.addressSnapshot&&{...draft,...draft.addressSnapshot};
 if(!savedAddress||!pickup&&Object.keys(addressErrors(savedAddress)).length)return;
 const invalid=checkoutErrors(savedAddress,true,'delivery');
 if(invalid.showroom)return;
 const prefix=pickup?'pickup':'delivery';
 const clean={...savedAddress};
 if(invalid.deliveryDate||invalid.deliverySlot)clean.deliveryDate='';
 const details=fulfillmentDetails(clean);
 if(invalid[prefix+'Name']||invalid[prefix+'Phone']||draft.buyerContact&&!clean[prefix+'Other'])details.name='';
 return details;
}

function CheckoutTotals({quote,itemCount,points,pickup,awaitingFulfillment=false,awaitingPaymentMethod=false,totalLabel='К оплате'}){
 return <div className="checkout-order-totals">
  <dl className="checkout-costs">
   <div><dt>Товары{itemCount!=null&&` · ${itemCount} шт.`}</dt><dd>{euro(quote.goodsCents)}</dd></div>
   {points!=null&&<div><dt>Баллы за товары</dt><dd>{formatPoints(points)}</dd></div>}
   {quote.physical&&<div><dt>{pickup?'Самовывоз':'Доставка'}</dt><dd>{awaitingFulfillment?'После выбора получения':euro(quote.deliveryCents)}</dd></div>}
   <div><dt>Налоги</dt><dd>{awaitingPaymentMethod?'После выбора способа оплаты':euro(quote.taxCents)}</dd></div>
   {quote.groups&&quote.bonusCents>0&&<div><dt>Итого</dt><dd>{euro(quote.goodsCents+quote.deliveryCents)}</dd></div>}
   {quote.bonusCents>0&&<div><dt>Оплата бонусным счётом</dt><dd>{euro(quote.bonusCents)}</dd></div>}
  </dl>
  <dl className="checkout-subtotal"><dt>{awaitingFulfillment?'Без доставки':totalLabel}</dt><dd>{euro(awaitingFulfillment?quote.goodsCents:quote.payableCents)}</dd></dl>
 </div>;
}

const checkoutCatalog=triangleProducts(products);

function CheckoutItems({lines,showPoints}){
 return <div className="checkout-items">{lines.map(line=>{
   const product=checkoutCatalog.find(item=>item.id===line.productId);
   if(!product)return null;
   const unit=unitPriceCents(line,product),points=showPoints?checkoutLinePoints(line):null;
   return <div className="checkout-item" key={line.productId}>
    {product.image&&<AssetImage asset={product.image} alt=""/>}
    <div><strong>{product.name}</strong><span>{line.quantity} шт. × {euro(unit)}</span>{points!=null&&<span>{formatPoints(points)}</span>}</div>
    <strong>{euro(unit*line.quantity)}</strong>
   </div>;
  })}</div>;
}

export function CheckoutOrderSummary({onEditBuyer,lines,draft,referringPartner,guest=false,showPoints=false,available=true,scenario,snapshot,quote=checkoutQuote(lines,checkoutCatalog,draft),children}){
 const orderLines=quote.groups?quote.groups.flatMap(group=>group.items):lines;
 const account=!guest&&(snapshot?snapshot.buyer:checkoutAccount(draft,scenario));
 const receiving=!guest&&(snapshot?snapshot.fulfillment:summaryFulfillment(draft,quote.physical,available));
 return <aside className="profile-card checkout-summary" aria-label="Итоги оформления">
  <h2>Ваш заказ</h2>
  {quote.groups?<CheckoutTriangleItems groups={quote.groups} showPoints={showPoints}/>:<CheckoutItems lines={lines} showPoints={showPoints}/>}
  {referringPartner&&<p className="checkout-summary-partner">Партнёр заказа · <strong>{referringPartner.name}</strong></p>}
  {(account||receiving)&&<div className="checkout-summary-details">
   {account&&<p className="checkout-summary-account">
    <strong>Заказ на {account.payer?account.login+' · ':account.name?account.name+' · ':''}<span className="checkout-account-id">{account.id}</span></strong>
    {account.payer&&<span>Оплачивает {account.payer.name?account.payer.name+' · ':''}<span className="checkout-account-id">{account.payer.id}</span></span>}
   {onEditBuyer&&<button type="button" className="checkout-edit-account" aria-label="Изменить получателя заказа" onClick={onEditBuyer}>Изменить</button>}
   </p>}
   {receiving&&<section className="checkout-summary-fulfillment" aria-label="Получение">
    <h3>Получение</h3><FulfillmentDetails details={receiving}/>
   </section>}
  </div>}
  <CheckoutTotals quote={quote} awaitingPaymentMethod={!draft.payment} awaitingFulfillment={Boolean(snapshot && quote.physical && !receiving)} pickup={snapshot?snapshot.fulfillment?.pickup:draft.fulfillment==='showroom'} points={showPoints?goodsPoints(orderLines):null} itemCount={orderLines.reduce((count,line)=>count+line.quantity,0)}/>
  {children}
 </aside>;
}

function CheckoutBuyer({ownOnly,ui,draft,setDraft,scenario,error,payerError,onLoadingChange,deliveryProfile,activeCell}){
 const buyer=draft.guestAccount||draft.buyerContact||{name:(activeCell??orderCell()).name,...profileInitialData.contacts};
 const identity=<div className="checkout-buyer-header">
  {buyer.name&&<strong className="checkout-buyer-name">{buyer.name}</strong>}
  <div className="checkout-buyer-contacts">
   {buyer.phone&&<span>{buyer.phone}</span>}{buyer.email&&<span>{buyer.email}</span>}
  </div>
 </div>;
 return draft.buyerContact?<>{identity}<p className="checkout-caption" role="status">Не удалось загрузить ваш аккаунт. Повторите попытку.</p></>:
  <CheckoutRecipient ownOnly={ownOnly} {...ui} {...{draft,setDraft,scenario,activeCell}} deliveryProfile={deliveryProfile} buyer={identity} validationError={error} payerError={payerError} onLoadingChange={onLoadingChange}/>;
}

const testCardNumber='4242424242424242';
const emptyCard={number:'',expiry:'',security:''};
const numberDigits=value=>value.replace(/\D/g,'');
const formatCardNumber=value=>numberDigits(value).slice(0,19).match(/.{1,4}/g)?.join(' ')||'';
const formatCardExpiry=value=>{
 const digits=numberDigits(value).slice(0,4);
 return digits.length>2?digits.slice(0,2)+' / '+digits.slice(2):digits;
};
const formatCardSecurity=value=>numberDigits(value).slice(0,4);
function testCard(){
 const date=new Date();
 return {
  number:formatCardNumber(testCardNumber),
  expiry:formatCardExpiry(String(date.getMonth()+1).padStart(2,'0')+String(date.getFullYear()+1).slice(-2)),
  security:'123',
 };
}
function cardErrors(card){
 const errors={},number=numberDigits(card.number),expiry=numberDigits(card.expiry);
 const month=Number(expiry.slice(0,2)),year=2000+Number(expiry.slice(2));
 const now=new Date();
 if(!number)errors.number='Введите номер карты';
 else if(number!==testCardNumber)errors.number='Для проверки используйте тестовый номер 4242 4242 4242 4242';
 if(expiry.length!==4||month<1||month>12)errors.expiry='Укажите срок в формате ММ / ГГ';
 else if(year*12+month<now.getFullYear()*12+now.getMonth()+1)errors.expiry='Срок действия карты истёк';
 if(!/^\d{3,4}$/.test(card.security))errors.security='Введите 3 или 4 цифры';
 return errors;
}

function CheckoutItemsDisclosure({title='Состав заказа', amount, lines, showPoints}){
 return <Disclosure variant="card" className="checkout-pay-items" summary={<>{title}{amount!=null&&<> <strong>{euro(amount)}</strong></>}</>}>
  <CheckoutItems lines={lines} showPoints={showPoints}/>
 </Disclosure>;
}

function CheckoutTriangleItems({groups,showPoints}){
 return <div className="checkout-triangle-items">{groups.map(({role,items,quote})=><CheckoutItemsDisclosure
  key={role} title={triangleCellLabels[role]} amount={quote.goodsCents} lines={items} showPoints={showPoints}/>)}</div>;
}

export function CheckoutPaymentPage({ui,lines,draft,scenario,quote,navigate,back,onFixturePaid,heading,reviewStage,onBeforePay,showPoints=false}){
 const fieldId=useId();
 const method=paymentMethod(draft),savedCard=method==='saved-card',balance=method==='balance';
 const account=draft.committedRecipient||checkoutAccount(draft,scenario);
 const [card,setCard]=useState(emptyCard),[visited,setVisited]=useState({}),[result,setResult]=useState(()=>scenario==='payment-failed'&&new URLSearchParams(location.search).get('checkoutStage')==='result'?'failed':'');
 const [acceptedTerms,setAcceptedTerms]=useState(false);
 const requirePassword=balance&&lines.some(line=>line.productId==='pulse-topup');
 const [confirmingPayment,setConfirmingPayment]=useState(false);
 const {financialHoldUntil,deletionPending}=useProfileSession();
 const paymentRestricted=requirePassword&&(financialHoldUntil>Date.now()||deletionPending);
 const [pending,setPending]=useState(false),[showSecurityHelp,setShowSecurityHelp]=useState(false);
 const timer=useRef(null),form=useRef(null),retrying=useRef(false),errorHeading=useRef(null);
 useLayoutEffect(()=>{if(result)errorHeading.current?.focus();},[result]);
 const errors=cardErrors(card);
 useLayoutEffect(()=>()=>clearTimeout(timer.current),[]);

 const completePayment=()=>{
  if(!acceptedTerms||timer.current!==null||!form.current)return;
  if(requirePassword){
   const profile=getProfileSession();
   if(profile.financialHoldUntil>Date.now()||profile.deletionPending)return;
  }
  setVisited({number:true,expiry:true,security:true});
  if(!balance&&!savedCard&&Object.keys(errors).length){
   requestAnimationFrame(()=>form.current?.querySelector('input[aria-invalid=true]')?.focus());
   return;
  }
  if(onBeforePay&&!onBeforePay())return;
  setPending(true);
  timer.current=setTimeout(()=>{
   timer.current=null;
   setPending(false);
   setCard(emptyCard);
   setVisited({});
   if(scenario==='payment-failed'&&!retrying.current){
    const url=new URL(location.href);url.searchParams.set('checkoutStage','result');history.replaceState(history.state,'',url);
    setResult('failed');return;
   }
   onFixturePaid(scenario==='payment-pending'?'pending':'paid');
  },600);
 };

 const pay=()=>{
  if(!acceptedTerms||timer.current!==null||paymentRestricted)return;
  if(requirePassword){setConfirmingPayment(true);return;}
  completePayment();
 };

 const field=(name,label,placeholder,format,extras={})=><div className="profile-field" onBlur={()=>setVisited(state=>({...state,[name]:true}))}>
  <label className="profile-field-label" htmlFor={fieldId+name}>{label}</label>
  <ui.Shared.Field inputId={fieldId+name} group={ui.db.components.find(c=>c.name==='Auth / Input')} embedded label={label}
   placeholder={placeholder} value={card[name]} inputMode="numeric" autoComplete="off"
   readOnly={pending} clearable={false} validateOnBlur={false} error={visited[name]?errors[name]:undefined}
   onChange={value=>setCard(state=>({...state,[name]:format(value)}))} {...extras}/>
  {visited[name]&&errors[name]&&<p className="profile-error" role="alert">{errors[name]}</p>}
 </div>;

 const reviewRow=(label,value,stage,action)=><div className="checkout-payment-row">
  <div className="checkout-payment-row-copy"><span>{label}</span><div>{value}</div></div>
  {reviewStage&&action&&<Button {...ui} size="32" tone="Soft" icon="Pencil" label={action} onClick={()=>reviewStage(stage)}/>}
 </div>;

 return <div className="checkout-pay-layout">
  <CheckoutProgress step={result?4:3}/>
  <div className="checkout-top"><BackButton {...ui} label="Назад" onClick={back}/></div>
  <section className="profile-card checkout-pay-card" aria-labelledby="checkout-pay-title">
   {!result&&<div className="checkout-pay-intro">
   <h1 id="checkout-pay-title" ref={heading} tabIndex={-1}>{balance?'Оплата с балансового счёта':quote.groups?'Оплата трёх заказов':'Оплата банковской картой'}</h1>
   <div className="checkout-payment-accounts">
    {account&&<>
     {reviewRow('Заказ на',`${account.name||account.login} · ячейка ${account.id}`,'buyer',quote.groups?undefined:'Изменить получателя заказа')}
     {reviewRow('Оплачивает',`Ячейка ${(account.payer||account).id} · ${(account.payer||account).name||(account.payer||account).login}`)}
    </>}
    {draft.committedFulfillment&&reviewRow('Получение',<FulfillmentDetails details={draft.committedFulfillment}/>,'fulfillment','Изменить получение')}
    {reviewRow('Способ оплаты',paymentLabels[method],'payment','Изменить способ оплаты')}
   </div>
   </div>}
   {result?<div className="checkout-payment-result">
    <div className="checkout-decline-message" role="alert">
     <span aria-hidden="true"><ui.Shared.Icon name="forbidden-circle-linear"/></span>
     <div><h1 id="checkout-pay-title" ref={errorHeading} tabIndex={-1}>Оплата не прошла</h1>
      <p>Банк отклонил платёж. Товары и данные заказа сохранены.</p></div>
    </div>
    <Button {...ui} label="Попробовать ещё раз" tone="Primary" onClick={()=>{retrying.current=true;const url=new URL(location.href);url.searchParams.set('checkoutStage','card');history.replaceState(history.state,'',url);setResult('');requestAnimationFrame(()=>form.current?.querySelector('input')?.focus());}}/>
    <Button {...ui} label="Выбрать другой способ" onClick={reviewStage?()=>reviewStage('payment'):back}/>
   </div>:<form className="checkout-card-form" ref={form} autoComplete="off" aria-busy={pending}
    onSubmit={event=>{event.preventDefault();pay();}}
    onKeyDown={event=>{if(event.key==='Enter'&&event.target.tagName==='INPUT'){event.preventDefault();pay();}}}>
    {paymentRestricted&&<p role="status">{deletionPending?'Заявка на удаление аккаунта в работе':'Финансовые операции станут доступны '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'}).format(financialHoldUntil)+' GMT+3'}</p>}
    {balance?null:savedCard?<p className="checkout-caption">Сохранённая карта {savedCardFixture.description}</p>:<>
     <div className="checkout-card-hint">
      <p>Для проверки формы используйте тестовую карту. Не вводите реальные реквизиты. Деньги не списываются.</p>
      <Button {...ui} label="Заполнить тестовой картой" size="40" disabled={pending}
       onClick={()=>{setCard(testCard());setVisited({});}}/>
     </div>
     <fieldset className="checkout-provider-fields" disabled={pending}>
      <legend>Реквизиты карты</legend>
      <div className="checkout-wide">{field('number','Номер карты','0000 0000 0000 0000',formatCardNumber,{leadingIcon:<span className="checkout-payment-icon" aria-hidden="true" style={{maskImage:`url("${cardIcon}")`,WebkitMaskImage:`url("${cardIcon}")`}}/>})}</div>
      {field('expiry','Срок действия','ММ / ГГ',formatCardExpiry)}
      {field('security','Код безопасности','•••',formatCardSecurity,{masked:true,trailingContent:
       <button type="button" className="field-tool" aria-label="Где найти код безопасности" aria-expanded={showSecurityHelp} onClick={()=>setShowSecurityHelp(open=>!open)}><ui.Shared.Icon name="Auth / Icon / Info"/></button>})}
      {showSecurityHelp&&<p className="checkout-wide checkout-caption">Код находится на карте. Для проверки введите 123.</p>}
     </fieldset>
    </>}
    {quote.groups?<CheckoutTriangleItems groups={quote.groups} showPoints={showPoints}/>:<CheckoutItemsDisclosure lines={lines} showPoints={showPoints}/>}
    <CheckoutTotals quote={quote} pickup={draft.fulfillment==='showroom'} points={showPoints?goodsPoints(quote.groups?quote.groups.flatMap(group=>group.items):lines):null}/>
    <label className="checkout-sale-consent"><Checkbox checked={acceptedTerms} disabled={pending} onChange={event=>setAcceptedTerms(event.target.checked)}/><span>Я принимаю <a href="#public-offer" onClick={event=>{event.preventDefault();window.dispatchEvent(new Event('virena:open-offer'));}}>условия продажи</a></span></label>
    <ui.Shared.Button group={ui.db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:'Primary',Size:'48'}}
     label={`Оплатить ${euro(quote.payableCents)}`} disabled={!acceptedTerms||paymentRestricted} loading={pending} onClick={pay}/>
   </form>}
  </section>
  {confirmingPayment&&<Dialog {...ui} title="Подтвердите оплату" onClose={()=>setConfirmingPayment(false)}>
   <p>С балансового счёта будет списано {euro(quote.payableCents)}.</p>
   <DialogContents {...ui} dialog={{kind:'financial-confirm',externalTitle:true}} financialDisabled={paymentRestricted}
    financialAction={()=>{setConfirmingPayment(false);completePayment();}}
    setDialog={next=>{setConfirmingPayment(false);if(next?.kind==='restore-financial')navigate('security','restore-financial');}}/>
  </Dialog>}
 </div>;
}

function CheckoutStage({ui,stage,title,active,complete,summary,headerAction,edit,apply,busy,applyDisabled,action,children}){
 const id='checkout-'+stage+'-title';
 return <div className="checkout-stage">
  <section className={'profile-card checkout-panel'+(stage==='buyer'?' checkout-buyer-panel':'')}
   data-checkout-stage={stage} data-open={active} aria-labelledby={id}>
   <div className="checkout-section-heading">
    <h2 id={id} tabIndex={-1}>{title}</h2>
    {active&&headerAction}
    {complete&&<ui.Shared.Button group={ui.db.components.find(component=>component.name==='Boris / Button')}
     choice={{Tone:'Soft',Size:'40'}} label="Изменить" ariaLabel={'Изменить: '+title} disabled={busy} onClick={edit}/>}
   </div>
   {complete&&<div className="checkout-stage-summary">{summary}</div>}
   <div className="checkout-stage-content" hidden={!active}>{children}</div>
  </section>
  {active&&action!==false&&<div className="checkout-stage-actions">{action??<Button {...ui} tone="Primary" label="Применить" disabled={busy||applyDisabled} onClick={apply}/>}</div>}
 </div>;
}

function CheckoutReceipt({ui,order,pending,legacy,grouped,showPoints}){
 const delivery=order.delivery;
 const payment=paymentLabels[order.paymentChoice==='external-bonus'?'external':order.paymentChoice];
 return <div className="checkout-receipt">
    <div className="checkout-receipt-heading">
     <h3>{grouped?`${triangleCellLabels[order.cellRole]} · заказ № ${order.id}`:'Состав заказа'}</h3>
     {(pending||legacy)&&<ui.Shared.Status tone={pending?'Warning':'Neutral'} label={pending?'В обработке':'Без оплаты'}/>}
    </div>
    <ul className="checkout-success-products">{order.items.map(item=>{
     const product=products.find(product=>product.id===item.productId);
     return <li key={item.id}>
      {product?.image&&<AssetImage asset={product.image} alt=""/>}
      <div><strong>{item.name}</strong><small>{item.quantity} шт.{showPoints&&!order.unknownBV&&item.bv>0&&<> · {formatPoints(item.bv)}</>}</small></div>
     </li>;
    })}</ul>
    <div className="checkout-receipt-details">
     <section>
      <h3>Получение</h3>
      {delivery?<FulfillmentDetails details={{...delivery,name:delivery.recipient}}/>:<p>{grouped?'Без доставки':'Программное обеспечение · доставка не нужна'}</p>}
     </section>
     {order.recipient&&<section><h3>Аккаунт получателя</h3><p>{order.recipient.name||order.recipient.login}</p><p>{order.recipient.id}</p></section>}
     {payment&&<section><h3>Способ оплаты</h3><p>{payment}</p></section>}
    </div>
    <CheckoutTotals quote={order.quote} points={showPoints&&!order.unknownBV?goodsPoints(order.items):null} pickup={delivery?.method==='Самовывоз'} totalLabel={pending?'Ожидает подтверждения':legacy?'Сумма проверки':order.quote.bonusCents?'Оплачено другим способом':'Оплачено'}/>
   </div>;
}

function CheckoutSuccess({ui,order,navigate,showPoints}){
 const session=useProfileSession();
 const heading=useRef(null);
 useLayoutEffect(()=>heading.current?.focus(),[order.id]);
 const pending=order.status==='pending',legacy=order.status==='demo';
 const orders=order.triangleOrders??[order];
 return <div className="profile checkout checkout-confirmation">
  <CheckoutProgress step={4}/>
  <section className="profile-card checkout-success" aria-labelledby="checkout-success-title">
   <span className="checkout-success-mark" data-pending={pending} aria-hidden="true"><ui.Shared.Icon name={pending?'Auth / Icon / Info':'Auth / Icon / Success'}/></span>
   <h2 id="checkout-success-title" ref={heading} tabIndex={-1}>{pending?'Проверяем оплату…':legacy?'Проверка формы завершена':orders.length===1?`Заказ №${order.id} оплачен`:'Заказы оплачены'}</h2>
   {(pending||legacy)&&orders.length===1&&<strong>Заказ № {order.id}</strong>}
   {order.referringPartner&&<p>Партнёр заказа · {order.referringPartner.name}</p>}
   <p>{pending?'Платёж обрабатывается. Статус заказа можно посмотреть в «Моих покупках».':legacy?'Деньги не списаны.':'Состав заказа и способ получения сохранены в «Моих покупках».'}</p>
   {orders.map(item=><CheckoutReceipt key={item.id} {...{ui,pending,legacy,showPoints}} order={item} grouped={orders.length>1}/>)}
   {session.createdAtCheckout&&!pending&&!legacy&&(session.needsPersonalData||!session.emailVerified)&&<section className="checkout-after-registration">
    {!session.emailVerified&&<p>Подтвердите email{session.contacts?.email?' · '+session.contacts.email:''}</p>}
    {session.needsPersonalData&&<Button {...ui} label="Заполнить профиль" onClick={()=>navigate('account-data')}/>}
   </section>}
   <div className="checkout-actions">
    <Button {...ui} label="Мои покупки" tone="Primary" onClick={()=>navigate('orders','order:'+order.id)}/>
    <Button {...ui} label="Продолжить покупки" onClick={()=>navigate('shop')}/>
   </div>
  </section>
 </div>;
}

export default function Checkout({Shared,db,onBackToOrders,blocked=false,referringPartner,lines,draft,setDraft,navigate,onFixturePaid,order,confirmation=false,scenario='ready',guest=false,showPoints=false,onSignIn,onGuestVerified,deliveryProfile,triangle,setTriangle,triangleOccupied=false,triangleCell,onTriangleCommit,onTriangleUnavailable}){
 const [mobileLayout,setMobileLayout]=useState(()=>matchMedia('(max-width:767px)').matches);
 React.useEffect(()=>{
  const media=matchMedia('(max-width:767px)');
  const update=()=>setMobileLayout(media.matches);
  media.addEventListener('change',update);
  update();
  return ()=>media.removeEventListener('change',update);
 },[]);
 const [errors,setErrors]=useState({}),[submitError,setSubmitError]=useState(()=>scenario==='submit-error'&&new URLSearchParams(location.search).get('checkoutStage')==='submit-error'),[triangleError,setTriangleError]=useState(false);
 const [recipientLoading,setRecipientLoading]=useState(false),[fulfillmentLoading,setFulfillmentLoading]=useState(false);
 const [entry]=useState(()=>{
  const params=new URLSearchParams(location.search);
  return !guest?params.get('checkoutStage'):null;
 });
 const [stage,setStage]=useState(()=>['fulfillment','pickup'].includes(entry)?'fulfillment':['payment','bonus','card','result','submit-error'].includes(entry)?'payment':'buyer');
 const [applied,setApplied]=useState(()=>history.state?.checkoutFlow?.applied??(['fulfillment','pickup','payment','bonus','card','result','submit-error'].includes(entry)?{buyer:checkoutAccount(draft,scenario,triangleCell),...(['payment','bonus','card','result'].includes(entry)&&!Object.keys(addressErrors(draft)).length?{fulfillment:fulfillmentDetails(draft)}:{})}:{}));
 const form=useRef(null),heading=useRef(null),focusHeading=useRef(false);
 const ui={Shared,db};
 const getQuote=state=>triangle?triangleQuote(lines,checkoutCatalog,state,triangle):checkoutQuote(lines,checkoutCatalog,state);
 const quote=getQuote(draft);
 const triangleAccount=triangle?triangleCell??orderCell():null;
 const {physical,payableCents}=quote;
 const fulfillmentAvailable=scenario!=='fulfillment-error',pickup=draft.fulfillment==='showroom';
 const method=paymentMethod(draft);
 const paying=!guest&&draft.step==='pay'&&(['external','saved-card'].includes(method)||method==='balance');
 const balance=triangle&&scenario!=='payment-balance-insufficient'?profileAccountBalances.balance:checkoutBalance(scenario);
 const stages=physical?['buyer','fulfillment','payment']:['buyer','payment'];
 const current=stage==='fulfillment'&&!physical?'payment':stage;
 const summaryQuote=getQuote({...draft,fulfillment:applied.fulfillment?.pickup?'showroom':'delivery',useBonus:current==='payment'&&bonusSelected(draft)});
 const busy=recipientLoading||physical&&fulfillmentLoading;
 const appliedFixture=useRef(`${scenario}:${physical}`);
 useLayoutEffect(()=>{
  const next=`${scenario}:${physical}`;
  if(appliedFixture.current===next)return;
  appliedFixture.current=next;
  setStage('buyer');
  setApplied({});
  setErrors({});

  setSubmitError(false);
 },[scenario,physical]);
 useLayoutEffect(()=>{
  if(!focusHeading.current)return;
  focusHeading.current=false;
  const target=paying?heading.current:form.current?.querySelector('[data-checkout-stage="'+current+'"] h2');
  target?.focus({preventScroll:paying});
  if(paying)target?.closest('.cab-main')?.scrollTo({top:0,behavior:'instant'});
 },[current,paying]);
 const clearError=key=>{setErrors(previous=>({...previous,[key]:''}));setSubmitError(false);};
 const update=(key,value)=>{setDraft(d=>({...d,[key]:value}));clearError(key);};
 useLayoutEffect(()=>{
  const params=new URLSearchParams(location.search);
  if(guest||paying||current!=='payment'||params.get('page')!=='checkout'||!['payment','bonus','submit-error'].includes(params.get('checkoutStage')))return;
  history.replaceState({...history.state,checkoutFlow:{draft,applied,lines,triangle}},'',location.href);
 },[guest,paying,current,draft,applied,lines,triangle]);
 const recordStep=(next,values=draft,sections=applied)=>{
  const url=new URL(location.href);
  if(url.searchParams.get('page')!=='checkout')return;
  const previous=url.searchParams.get('checkoutStage');
  url.searchParams.set('checkoutStage',next);
  const nextState={...history.state,checkoutFlow:{draft:values,applied:sections,lines,triangle}};
  if(previous===next)history.replaceState(nextState,'',url);
  else history.pushState(nextState,'',url);
 };
 React.useEffect(()=>{
  const backToStep=()=>{
   const params=new URLSearchParams(location.search);
   if(params.get('page')!=='checkout')return;
   const next=params.get('checkoutStage');
   const flow=history.state?.checkoutFlow;
   if(flow){setApplied(flow.applied);setDraft(flow.draft);}
   else setDraft(previous=>({...previous,step:next==='card'?'pay':'recipient'}));
   setStage(['card','payment','bonus','result'].includes(next)?'payment':['fulfillment','pickup'].includes(next)?'fulfillment':'buyer');
   setErrors({});setSubmitError(false);
  };
  window.addEventListener('popstate',backToStep);
  return ()=>window.removeEventListener('popstate',backToStep);
 },[setDraft]);
 const openStage=(next,values=draft,sections=applied)=>{
  recordStep(next,values,sections);
  focusHeading.current=true;
  setStage(next);
  setErrors({});
  setSubmitError(false);

 };
 const focusInvalid=stage=>{
  requestAnimationFrame(()=>{
   const panel=form.current?.querySelector('[data-checkout-stage="'+stage+'"]');
   const invalid=panel?.querySelector('[aria-invalid="true"]:not([disabled])');
   (invalid||panel?.querySelector('.checkout-address-actions button')||panel?.querySelector('h2'))?.focus();
  });
 };
 const validate=key=>{
  if(key==='buyer'){
   const found={};
   if(triangle)return found;
   if(draft.forOther&&!draft.recipientCell)found.account='Найдите и подтвердите ячейку получателя';
   if(!triangleCell&&!checkoutPayerCell(draft,scenario))found.payerCell='Выберите свою ячейку';
   return found;
  }
  if(key==='fulfillment'){
   const found=checkoutErrors(draft,true,'delivery');
   if(!pickup){
    if(draft.addressMode==='edit')found.addressMode='Сохраните адрес доставки';
    if(found.country||found.city||found.address){
     setDraft(d=>({...d,addressMode:'edit',addressSnapshot:d.addressMode==='edit'?d.addressSnapshot:null}));
    }
   }
   return found;
  }
  const found=checkoutErrors(draft,physical,'payment');
  if(bonusSelected(draft)&&parseBonusAmount(draft.bonusAmount)>quote.bonusCapCents)found.bonus='Проверьте сумму с бонусного счёта';
  if(method==='balance'&&(balance===null||balance<payableCents)||method==='saved-card'&&scenario!=='payment-saved-card'){
   found.payment='Выберите доступный способ оплаты';
  }
  return found;
 };
 const applyStage=()=>{
  if(busy)return;
  const found=validate(current);
  if(Object.keys(found).length){setErrors(found);focusInvalid(current);return;}
  const value=current==='buyer'?(triangleAccount??checkoutAccount(draft,scenario,triangleCell)):fulfillmentDetails(draft);
  const next={...applied,[current]:value};
  const later=stages.slice(stages.indexOf(current)+1);
  if(JSON.stringify(value)!==JSON.stringify(applied[current])){
   for(const key of later)delete next[key];
  }
  setApplied(next);
  openStage(later.find(key=>!next[key])||'payment',draft,next);
 };
 const stageProps=key=>({
  ui,stage:key,active:current===key,complete:!!applied[key]&&stages.indexOf(key)<stages.indexOf(current),
  busy,edit:()=>openStage(key),apply:applyStage,
 });
 const showForm=(key='payment')=>{
  const values={...draft,step:'recipient'};
  openStage(typeof key==='string'?key:'payment',values);
  setDraft(values);
 };
 const continueToPayment=()=>{
  if(current!=='payment'||guest||draft.buyerContact||busy||physical&&!fulfillmentAvailable)return;
  for(const key of stages){
   const found=validate(key);
   if(Object.keys(found).length){
    setStage(key);
    setErrors(found);
    focusInvalid(key);
    return;
   }
  }
  if(scenario==='submit-error'&&!submitError){setSubmitError(true);return;}
  focusHeading.current=true;
  const account=triangleAccount??checkoutAccount(draft,scenario,triangleCell);
  const nextDraft={...draft,step:'pay',committedRecipient:account,committedFulfillment:physical?fulfillmentDetails(draft):null};
  if(triangle&&onTriangleCommit?.(nextDraft)===false)return;
  recordStep('card',nextDraft);
  setDraft(nextDraft);
 };
 const receiving=applied.fulfillment;
 const paymentAction=<>
     {submitError&&<p className="checkout-submit-error" role="alert">Не удалось создать заказ. Корзина и данные сохранены. Попробуйте ещё раз.</p>}
     <Button {...ui} label={submitError?'Повторить оформление':'Перейти к оплате'} tone="Primary" disabled={busy||!method||!!draft.buyerContact||physical&&!fulfillmentAvailable} onClick={continueToPayment}/>
      </>;
 const back=(label,page)=><BackButton {...ui} label={label} onClick={()=>navigate(page)}/>;
 if(blocked)return <div className="profile checkout"><Card title="Покупки недоступны: аккаунт заблокирован"><Button {...ui} label="К моим покупкам" onClick={()=>navigate('orders')}/></Card></div>;
 if(confirmation&&order&&!guest)return <CheckoutSuccess {...{ui,order,navigate,showPoints}}/>;
 if(!lines.length||confirmation)return <div className="profile checkout">
  <div className="checkout-page-heading"><div className="checkout-top">{back('Вернуться в корзину','cart')}</div><h1 className="checkout-title">Оформление заказа</h1></div>
  <EmptyState as="section" className="cart-state" illustration="cart" title={confirmation?'Нет подтверждённого заказа':'Корзина пуста'} description={confirmation?'Проверьте список в «Моих покупках».':'Добавьте товары, чтобы перейти к оформлению.'}>
   <Button {...ui} label={confirmation?'Мои покупки':'Вернуться к магазину'} tone="Primary" onClick={()=>navigate(confirmation?'orders':'shop')}/>
  </EmptyState>
 </div>;
 const beforeTrianglePay=()=>{
  if(!triangle)return true;
  if(!triangleOccupied&&triangleGroups(lines,triangle).every(([,items])=>items.length))return true;
  onTriangleUnavailable?.();
  setTriangle(null);
  setApplied({});
  showForm('buyer');
  setTriangleError(true);
  return false;
 };
 if(paying)return <div className="profile checkout"><CheckoutPaymentPage {...{ui,lines,draft,scenario,quote,navigate,onFixturePaid,heading,showPoints}} back={onBackToOrders??(()=>showForm('payment'))} reviewStage={showForm} onBeforePay={beforeTrianglePay}/></div>;
 return <div className="profile checkout checkout-one-page" ref={form} data-guest={guest||undefined}>
  <CheckoutProgress step={current==='payment'?2:1}/>
  <div className="checkout-page-heading"><div className="checkout-top">{back('Вернуться к каталогу','shop')}</div>
   <h1 className="checkout-title" ref={heading} tabIndex={-1}>Оформление заказа</h1></div>
  {triangleError&&<div className="checkout-pay-review">
   <p className="profile-error" role="alert">Треугольник сейчас собрать нельзя: одно из мест под основной ячейкой уже занято. Товары основной ячейки остались в корзине.</p>
   <Button {...ui} label="Вернуться в корзину" onClick={()=>navigate('cart')}/>
  </div>}
  <div className="checkout-layout">
   <div className="checkout-sections">
    {guest?<Card className="checkout-panel" title="Войдите, чтобы оформить заказ">
     <GuestCheckout {...ui} scenario={scenario} onSignIn={onSignIn} onVerified={contacts=>{
      onGuestVerified?.(contacts);
     }}/>
    </Card>:<>
     {current==='buyer'&&<CheckoutStage {...stageProps('buyer')} title="Покупатель" applyDisabled={!!draft.buyerContact}>
      {triangleAccount?<p className="checkout-caption">{triangleAccount.name} · ячейка {triangleAccount.id}. Оплачивает все три заказа.</p>:<CheckoutBuyer ownOnly={lines.some(l=>l.productId==='pulse-topup')} {...{ui,draft,scenario,deliveryProfile}} activeCell={triangleCell} setDraft={action=>{setDraft(action);clearError('account');clearError('payerCell');}}
       error={errors.account} payerError={errors.payerCell} onLoadingChange={setRecipientLoading}/>}
     </CheckoutStage>}
     {physical&&<CheckoutStage {...stageProps('fulfillment')} title="Получение" applyDisabled={!fulfillmentAvailable}
      summary={receiving&&<FulfillmentDetails details={receiving}/>}
      headerAction={<CheckoutRegion {...ui} draft={draft} disabled={fulfillmentLoading}
       onApply={(country,city)=>{setDraft(d=>changeCheckoutRegion(d,country,city));setErrors({});setSubmitError(false);}}/>}>
      <CheckoutFulfillment {...ui} {...{draft,setDraft,update,errors,setErrors}} available={fulfillmentAvailable}
       hideRegion showPrice onLoadingChange={setFulfillmentLoading}/>
      {errors.addressMode&&<p className="profile-error" role="alert">{errors.addressMode}</p>}
     </CheckoutStage>}
     <CheckoutStage {...stageProps('payment')} title="Способ оплаты" action={mobileLayout?false:paymentAction}>
      <CheckoutPaymentOptions {...ui} {...{draft,setDraft}} scenario={scenario} quote={quote} onTopUp={()=>navigate('finances','top-up')} onChange={()=>clearError('payment')} error={errors.payment}/>
     </CheckoutStage>
    </>}
   </div>
   <CheckoutOrderSummary {...{lines,draft,guest,scenario,referringPartner,showPoints}} onEditBuyer={!guest&&!triangleAccount&&current!=='buyer'?()=>openStage('buyer'):undefined} snapshot={applied} quote={summaryQuote} available={fulfillmentAvailable}/>
   {mobileLayout&&!guest&&!busy&&!draft.buyerContact&&current==='payment'&&applied.buyer&&(!physical||(applied.fulfillment&&fulfillmentAvailable))&&!Object.keys(validate('payment')).length&&<div className="checkout-stage-actions checkout-after-summary">{paymentAction}</div>}
  </div>
 </div>;
}
