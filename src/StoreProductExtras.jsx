import Checkbox from './ds/Checkbox.jsx';
import StarIcon, {RatingStars} from './ds/StarIcon.jsx';
import Disclosure from './ds/Disclosure.jsx';
import EmptyState from './ds/EmptyState.jsx';
import CabinetErrorState from './cabinet/components/CabinetErrorState.jsx';
import React,{useId,useState} from 'react';
import {SegmentedTabs} from './AuthPrimitives.jsx';
import {linePoints,formatPoints} from './storePrices.js';
import Button from './cabinet/components/CabinetButton.jsx';
import {FileUpload,MultilineField} from './cabinet/components/FormControls.jsx';

const allStars=[5,4,3,2,1];
const day=86400000;
const date=value=>new Intl.DateTimeFormat('ru-RU',{dateStyle:'long'}).format(value);
const reviewsExample=[
 {id:'example-1',name:'Ирина В.',day:'2026-11-18',rating:5,text:'Подготовка к первому запуску заняла несколько минут. Инструкция понятная.',helpful:4,reply:'Спасибо, что поделились опытом.'},
 {id:'example-2',name:'Олег М.',day:'2026-11-12',rating:4,text:'Всё было упаковано аккуратно. Для первого запуска понадобилась инструкция.',helpful:2},
];
export const reviewsFor=scenario=>scenario==='reviews-populated'?reviewsExample:[];
export const averageRating=reviews=>reviews.length?reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length:0;
const numberText=number=>number.toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
const moneyInput=value=>{
 const cleaned=value.trim().replace(',','.');
 if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(cleaned))return 0;
 return Math.round(Number(cleaned)*100);
};
export function PulsePurchase({Shared,db,blocked,partner,onPulseTopUp,amountRef}){
 const [amount,setAmount]=useState(''),[error,setError]=useState('');
 const id=useId();
 const submit=event=>{
  event.preventDefault();
  if(blocked)return;
  const cents=moneyInput(amount);
  if(cents<=0){setError('Введите сумму больше 0 € с точностью до цента.');return;}
  if(!onPulseTopUp){setError('Пополнение сейчас недоступно. Попробуйте позже.');return;}
  const ok=onPulseTopUp(cents);
  if(ok===false){setError('Не удалось добавить пополнение. Проверьте сумму и повторите.');return;}
  setAmount('');
 };
 return <section className="store-pulse">
  <div className="store-pulse-plans"><strong>Пополнение счёта Virena Pulse</strong>
   <p>Укажите сумму пополнения. Подписку на день, месяц или год можно оформить в приложении Virena Pulse со счёта Pulse.</p>
  </div>
  <form ref={amountRef} id={id} className="store-pulse-form" noValidate onSubmit={submit}>
   <div className="profile-field">
    <label className="profile-field-label" htmlFor={id+'-amount'}>Сумма пополнения, €</label>
    <Shared.Field group={db.components.find(component=>component.name==='Auth / Input')} embedded
     source={{w:'100%',props:{State:{value:blocked?'Disabled':'Default'}}}} label="Сумма пополнения, €" placeholder="0,00"
     inputId={id+'-amount'} required inputMode="decimal" clearable={false} validateOnBlur={false} showErrorMessage error={error}
     value={amount} onChange={value=>{setAmount(value);setError('');}}/>
   </div>
   {partner&&<p>{moneyInput(amount)>0?'+'+formatPoints(linePoints({productId:'pulse-topup',unitCents:moneyInput(amount)})):'Баллы: 15% суммы пополнения'}</p>}
   <Button {...{Shared,db}} disabled={blocked} label="Добавить в корзину" tone="Primary" onClick={()=>document.getElementById(id)?.requestSubmit()}/>
  </form>
 </section>;
}

export function ascanTerms({guest,scenario,orders=[]}){
 if(guest)return {};
 const demo={'ascan-early':95,'ascan-renewal':35,'ascan-paid':35}[scenario];
 const current=orders.filter(order=>['paid','delivered','completed'].includes(order.status)&&order.items?.some(item=>item.productId==='a-scan'))
  .map(order=>new Date(order.createdAt||order.date)).filter(value=>Number.isFinite(+value)).sort((a,b)=>b-a)[0];
 const expiry=demo?new Date(Date.now()+demo*day):current?new Date(current.setFullYear(current.getFullYear()+1)):null;
 if(!expiry||+expiry<Date.now())return {};
 const next=new Date(+expiry+day),early=expiry.getTime()-Date.now()>60*day,renew=new Date(+expiry-60*day);
 const paid=scenario==='ascan-paid',future=new Date(new Date(expiry).setFullYear(expiry.getFullYear()+1));
 return {
  disabled:true,
  renewal:true,
  text:'Подписка действует до '+date(expiry)+' включительно. Новая начнётся '+date(next),
  reason:paid?'Следующий срок уже оплачен до '+date(future):early?'Продлить можно с '+date(renew):'Стоимость продления пока недоступна.',
 };
}

function initialReview(product){
 try{return JSON.parse(localStorage.getItem('virena-review-'+product)||'null');}catch{return null;}
}
export function ProductReviews({Shared,db,guest,blocked,signIn,scenario,product,reviews=[],eligible,initialWriting=false}){
 const [filter,setFilter]=useState('new'),[limit,setLimit]=useState(10),[writing,setWriting]=useState(()=>initialWriting&&!initialReview(product)),[saved,setSaved]=useState(()=>initialReview(product)),[error,setError]=useState(''),[marked,setMarked]=useState({}),[reported,setReported]=useState({}),[loadError,setLoadError]=useState(scenario==='reviews-error');
 const [rating,setRating]=useState(()=>Number(initialReview(product)?.rating)||0),[reviewText,setReviewText]=useState(()=>initialReview(product)?.text||''),[photos,setPhotos]=useState([]),[showName,setShowName]=useState(()=>initialReview(product)?.showName??true);
 const formId=useId();
 const [retainedPhotos,setRetainedPhotos]=useState(()=>saved?.photos||[]);
 const [hoverRating,setHoverRating]=useState(0);
 const allowed=eligible&&!blocked&&!guest;
 const list=[...reviews].filter(review=>filter!=='photos'||review.photos?.length).sort((a,b)=>filter==='helpful'?(b.helpful||0)-(a.helpful||0):b.day.localeCompare(a.day));
 const send=event=>{
  event.preventDefault();
  if(!allowed)return;
  const text=reviewText.trim();
  if(!rating){setError('Поставьте оценку от 1 до 5.');return;}
  if(text.length<20||text.length>2000){setError('Напишите от 20 до 2 000 знаков.');return;}
  if(retainedPhotos.length+photos.length>5||photos.some(file=>!['image/jpeg','image/png'].includes(file.type)||file.size>10*1024*1024)){setError('Можно прикрепить до пяти фото JPG или PNG, не больше 10 МБ каждое.');return;}
  const review={rating,text,showName,photos:[...retainedPhotos,...photos.map(file=>file.name)]};
  try{localStorage.setItem('virena-review-'+product,JSON.stringify(review));setSaved(review);setWriting(false);setError('');}
  catch{setError('Не удалось сохранить отзыв. Попробуйте ещё раз.');}
 };
 function editReview(){
  setRating(saved?.rating||0);setReviewText(saved?.text||'');setRetainedPhotos(saved?.photos||[]);setShowName(saved?.showName??true);
  setPhotos([]);setError('');setHoverRating(0);setWriting(true);
 }
 function withdraw(){
  try{localStorage.removeItem('virena-review-'+product);setSaved(null);setError('');}
  catch{setError('Не удалось отменить отправку. Попробуйте ещё раз.');}
 }
 const canWrite=allowed||guest;
 const reviewAction=canWrite&&(guest||!saved)&&<Button {...{Shared,db}} tone="Soft" size="40" label={guest?'Войдите, чтобы написать отзыв':'Написать отзыв'} onClick={guest?signIn:editReview}/>;
 if(loadError)return <div className="store-reviews"><CabinetErrorState {...{Shared,db}} title="Не удалось загрузить отзывы" illustration="support" label="Обновить" onRetry={()=>setLoadError(false)}/></div>;
 return <section className="store-reviews" aria-label="Отзывы о товаре">
  {allowed&&saved&&!writing&&<section className="store-review-pending">
   <h3 role="status">Ваш отзыв отправлен на проверку</h3>
   <Disclosure summary="Посмотреть свой отзыв" variant="card">
    <RatingStars rating={saved.rating}/><p>{saved.text}</p>
    {!!saved.photos?.length&&<ul aria-label="Прикреплённые фотографии">{saved.photos.map((name,i)=><li key={i}>{name}</li>)}</ul>}
   </Disclosure>
   <div className="store-review-actions"><Button {...{Shared,db}} size="40" label="Изменить отзыв" onClick={editReview}/><Button {...{Shared,db}} size="40" tone="Ghost" label="Отменить отправку" onClick={withdraw}/></div>
   {error&&<p role="alert">{error}</p>}
  </section>}
  {!(allowed&&writing)&&(reviews.length>0?<div className="store-review-columns">
   <section className="store-review-scores" aria-label="Оценки покупателей">
    <div className="store-review-average"><strong>{numberText(averageRating(reviews))}</strong><RatingStars rating={averageRating(reviews)}/></div>
    <dl>{allStars.map(star=>{
     const count=reviews.filter(review=>review.rating===star).length;
     return <div key={star}><dt>{star}<StarIcon/></dt><dd><meter min="0" max={reviews.length} value={count} aria-label={'Оценок '+star}/></dd><dd>{count}</dd></div>;
    })}</dl>
    {reviewAction}
   </section>
   <div className="store-review-feed">
    <SegmentedTabs label="Сортировка отзывов" idPrefix="review-order-" items={[{value:'new',label:'Новые'},{value:'helpful',label:'Полезные'},{value:'photos',label:'С фото'}]} value={filter} onChange={value=>{setFilter(value);setLimit(10);}}/>
    <div className="store-review-list">{list.slice(0,limit).map(r=><article key={r.id}><div className="store-review-byline"><strong>{r.name}</strong><time dateTime={r.day}>{date(new Date(r.day+'T12:00:00'))}</time><RatingStars rating={r.rating}/><span>Покупатель</span></div><p>{r.text}</p>
     {r.photos?.map(photo=><img key={photo} src={photo} alt="Фотография из отзыва"/>)}
     {r.reply&&<blockquote><strong>Ответ Virena</strong><p>{r.reply}</p></blockquote>}
     {!guest&&!blocked&&<footer><button type="button" aria-pressed={!!marked[r.id]} disabled={marked[r.id]} onClick={()=>setMarked(v=>({...v,[r.id]:true}))}>Полезно · {(r.helpful||0)+(marked[r.id]?1:0)}</button><button type="button" disabled={reported[r.id]} onClick={()=>setReported(v=>({...v,[r.id]:true}))}>{reported[r.id]?'Жалоба сохранена':'Пожаловаться'}</button></footer>}
    </article>)}</div>
    {!list.length&&<p>Отзывов с фото пока нет</p>}{list.length>limit&&<button type="button" onClick={()=>setLimit(v=>v+10)}>Показать ещё</button>}
   </div>
  </div>:!(allowed&&saved)&&<EmptyState className="store-review-empty" illustration="support" title="Отзывов пока нет">{reviewAction}</EmptyState>)}
  {allowed&&writing&&<form id={formId} className="store-review-form" onSubmit={send}>
   <fieldset className="store-review-rating" onKeyDown={()=>setHoverRating(0)} onMouseLeave={()=>setHoverRating(0)}><legend>Оценка</legend>{[1,2,3,4,5].map(n=><label key={n} onMouseEnter={()=>setHoverRating(n)}><input type="radio" name="rating" aria-label={`${n} из 5`} checked={rating===n} onChange={()=>setRating(n)}/><StarIcon dimmed={n>(hoverRating||rating)}/></label>)}</fieldset>
    <MultilineField label="Отзыв" required value={reviewText} onChange={setReviewText} placeholder="Расскажите о товаре"/>
    {retainedPhotos.length>0&&<ul className="profile-request-file-list" aria-label="Прикреплённые фотографии">{retainedPhotos.map((name,i)=><li key={i}><span>{name}</span><Button {...{Shared,db}} size="40" label="Убрать" ariaLabel={'Убрать '+name} onClick={()=>setRetainedPhotos(old=>old.filter((_,index)=>index!==i))}/></li>)}</ul>}
    <FileUpload {...{Shared,db}} files={photos} onAdd={files=>{const selected=Array.from(files);setPhotos(old=>[...old,...selected]);}} onRemove={index=>setPhotos(old=>old.filter((_,i)=>i!==index))} accept="image/jpeg,image/png" description="До пяти фото JPG или PNG, до 10 МБ каждое" groupLabel="Фотографии отзыва" buttonLabel="Выбрать фото" inputLabel="Выбрать фотографии" dropLabel="Перетащите фотографии сюда"/><label className="store-product-check"><Checkbox checked={showName} onChange={event=>setShowName(event.target.checked)}/>Показывать моё имя</label>
    {error&&<p role="alert">{error}</p>}<div className="store-review-actions"><Button {...{Shared,db}} label="Отправить на проверку" tone="Primary" onClick={()=>document.getElementById(formId)?.requestSubmit()}/><Button {...{Shared,db}} label="Отмена" onClick={()=>{setWriting(false);setError('');}}/></div>
   </form>}
  <Disclosure variant="card" className="store-review-rules" summary="Правила отзывов"><p>Отзывы оставляют покупатели этого товара. Пишите о товаре, без рекламы, ссылок и личных данных.</p></Disclosure>
 </section>;
}
