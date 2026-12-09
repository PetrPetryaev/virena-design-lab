import Checkbox from './ds/Checkbox.jsx';
import StarIcon, {RatingStars} from './ds/StarIcon.jsx';
import Disclosure from './ds/Disclosure.jsx';
import React,{useId,useState} from 'react';
import {SegmentedTabs} from './AuthPrimitives.jsx';
import {formatPrice} from './numberFormat.js';
import Button from './cabinet/components/CabinetButton.jsx';
import Dialog from './cabinet/components/CabinetDialog.jsx';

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
export function PulsePurchase({Shared,db,blocked,partner,onPulseTopUp,open,onClose,onOpen}){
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
  onClose();
 };
 return <section className="store-pulse">
  <p>Подписка оформляется в приложении Virena Pulse со счёта Virena Pulse.</p>
  <div className="store-pulse-plans"><strong>Периоды подписки</strong><ul><li>День</li><li>Месяц</li><li>Год</li></ul></div>
  {partner&&<p>Баллы: 15% суммы пополнения</p>}
  <Button Shared={Shared} db={db} disabled={blocked} label="Пополнить счёт Virena Pulse" tone="Primary" onClick={()=>{setError('');onOpen();}}/>
  {open&&<Dialog Shared={Shared} db={db} title="Пополнить счёт Virena Pulse" onClose={onClose} footer={<Button Shared={Shared} db={db} disabled={blocked} label="Добавить в корзину" tone="Primary" onClick={()=>document.getElementById(id)?.requestSubmit()}/>}>
   <form id={id} className="store-product-form" noValidate onSubmit={submit}><label>Сумма пополнения, €<input inputMode="decimal" required value={amount} aria-invalid={!!error} onChange={e=>{setAmount(e.target.value);setError('');}}/></label>
    {partner&&moneyInput(amount)>0&&<p>Баллы: {numberText(moneyInput(amount)*.15/100)}</p>}{error&&<p role="alert">{error}</p>}</form>
  </Dialog>}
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
export function ProductReviews({guest,blocked,signIn,scenario,product,reviews=[],eligible}){
 const [filter,setFilter]=useState('new'),[limit,setLimit]=useState(10),[writing,setWriting]=useState(false),[saved,setSaved]=useState(()=>initialReview(product)),[error,setError]=useState(''),[marked,setMarked]=useState({}),[reported,setReported]=useState({}),[loadError,setLoadError]=useState(scenario==='reviews-error');
 const allowed=eligible&&!blocked&&!guest;
 const list=[...reviews].filter(review=>filter!=='photos'||review.photos?.length).sort((a,b)=>filter==='helpful'?(b.helpful||0)-(a.helpful||0):b.day.localeCompare(a.day));
 const send=event=>{
  event.preventDefault();
  if(!allowed)return;
  const fields=event.currentTarget.elements,photos=[...fields.photos.files],text=fields.text.value.trim();
  if(!fields.rating.value||text.length<20||text.length>2000){setError('Поставьте оценку и напишите от 20 до 2 000 знаков.');return;}
  if(photos.length>5||photos.some(file=>!['image/jpeg','image/png'].includes(file.type)||file.size>10*1024*1024)){setError('Можно прикрепить до пяти фото JPG или PNG, не больше 10 МБ каждое.');return;}
  const review={rating:fields.rating.value,text,showName:fields.showName.checked,photos:photos.map(file=>file.name)};
  try{localStorage.setItem('virena-review-'+product,JSON.stringify(review));setSaved(review);setWriting(false);setError('');}
  catch{setError('Не удалось сохранить отзыв. Попробуйте ещё раз.');}
 };
 return <section className="store-reviews">
  {loadError?<div role="alert"><p>Не удалось загрузить отзывы</p><button type="button" onClick={()=>setLoadError(false)}>Обновить</button></div>:<>
   {reviews.length>0?<><div className="store-review-scores"><div><strong>{numberText(averageRating(reviews))}</strong><RatingStars rating={averageRating(reviews)}/></div><dl>{allStars.map(star=><div key={star}><dt>{star} <StarIcon/></dt><dd><meter min="0" max={reviews.length} value={reviews.filter(r=>r.rating===star).length} aria-label={'Оценок '+star}/></dd><dd>{reviews.filter(r=>r.rating===star).length}</dd></div>)}</dl></div>
    <SegmentedTabs label="Сортировка отзывов" idPrefix="review-order-" items={[{value:'new',label:'Новые'},{value:'helpful',label:'Полезные'},{value:'photos',label:'С фото'}]} value={filter} onChange={value=>{setFilter(value);setLimit(10);}}/>
    <div className="store-review-list">{list.slice(0,limit).map(r=><article key={r.id}><header><strong>{r.name}</strong><time dateTime={r.day}>{date(new Date(r.day+'T12:00:00'))}</time><RatingStars rating={r.rating}/><span>Покупатель</span></header><p>{r.text}</p>
     {r.photos?.map(photo=><img key={photo} src={photo} alt="Фотография из отзыва"/>)}
     {r.reply&&<blockquote><strong>Ответ Virena</strong><p>{r.reply}</p></blockquote>}
     {!guest&&!blocked&&<footer><button type="button" aria-pressed={!!marked[r.id]} disabled={marked[r.id]} onClick={()=>setMarked(v=>({...v,[r.id]:true}))}>Полезно · {(r.helpful||0)+(marked[r.id]?1:0)}</button><button type="button" disabled={reported[r.id]} onClick={()=>setReported(v=>({...v,[r.id]:true}))}>{reported[r.id]?'Жалоба сохранена':'Пожаловаться'}</button></footer>}
    </article>)}</div>
    {!list.length&&<p>Отзывов с фото пока нет</p>}{list.length>limit&&<button type="button" onClick={()=>setLimit(v=>v+10)}>Показать ещё</button>}
   </>:<p>Отзывов пока нет</p>}
   <Disclosure summary="Правила отзывов"><p>Отзывы оставляют покупатели этого товара. Пишите о товаре, без рекламы, ссылок и личных данных.</p></Disclosure>
   {guest&&<button type="button" onClick={signIn}>Войдите, чтобы написать отзыв</button>}
   {allowed&&!writing&&<>{saved&&<p role="status">Спасибо! Отзыв появится после проверки.</p>}<button type="button" onClick={()=>setWriting(true)}>{saved?'Изменить отзыв':'Написать отзыв'}</button>
    {saved&&<button type="button" onClick={()=>{localStorage.removeItem('virena-review-'+product);setSaved(null);}}>Удалить отзыв</button>}</>}
   {allowed&&writing&&<form className="store-product-form" onSubmit={send}><label>Оценка<select name="rating" defaultValue={saved?.rating||''} required><option value="" disabled>Выберите оценку</option>{allStars.map(n=><option key={n}>{n}</option>)}</select></label>
    <label>Отзыв<textarea name="text" defaultValue={saved?.text||''} minLength={20} maxLength={2000} required/></label>
    <label>До пяти фотографий<input name="photos" type="file" accept="image/jpeg,image/png" multiple/></label><label className="store-product-check"><Checkbox name="showName" defaultChecked={saved?.showName??true}/>Показывать моё имя</label>
    {error&&<p role="alert">{error}</p>}<div><button type="submit">Отправить на проверку</button><button type="button" onClick={()=>setWriting(false)}>Отмена</button></div>
   </form>}
  </>}
 </section>;
}
