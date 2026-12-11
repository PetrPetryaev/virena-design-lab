import {RatingStars} from './ds/StarIcon.jsx';
import {shareIcon,shareLink} from './ds/linkActions.js';
import {BannerCard} from './ds/Cards.jsx';
import {CategoryBanners,CategoryPromo} from './StoreDiscovery.jsx';
import {departments,lookup} from './storeDiscovery.js';
import {ProductReviews,averageRating,reviewsFor} from './StoreProductExtras.jsx';
import ProductDialog from './cabinet/components/CabinetDialog.jsx';
import {SegmentedTabs} from './AuthPrimitives.jsx';
import {profileInitialData} from './cabinet/components/profileData.js';
import {demoPrices,cardPoints,subscriptionOffers,subscriptionRewardRate} from './storePrices.js';
import bundleImage from './assets/marketplace-products/nutrition-duo.webp';
import bundleCover from './assets/marketplace-products/nutrition-duo-cover.webp';
import usePageSkeleton from './usePageSkeleton.js';
import {formatPrice,formatValue} from './numberFormat.js';
import {useWishlist,requestWishlistSignIn,takePendingWish} from './useWishlist.js';
import {WishlistHeart,WishlistNotice} from './WishlistControls.jsx';
import {productDescriptions} from './storeProductDescriptions.js';
import React,{useState,useEffect,useLayoutEffect,useRef,useId} from 'react';
import deviceSheet from './assets/catalog-demo/sheet-0.jpg';
import nutritionSheet from './assets/catalog-demo/sheet-1.jpg';
import digitalSheet from './assets/catalog-demo/sheet-2.jpg';
const marketplaceManifest=import.meta.glob('./assets/marketplace-products/manifest.json',{eager:true,import:'default'})['./assets/marketplace-products/manifest.json']||{};
const marketplaceAssets=import.meta.glob(['./assets/marketplace-products/*-v2-studio-*.png','./assets/marketplace-products/*-v2-lifestyle-*.jpg','./assets/marketplace-products/banner-v2.png'],{eager:true,query:'?url',import:'default'});
const marketplaceUrl=path=>marketplaceAssets[path?.replace(/^\/src\//,'./')]||path;
import CatalogToolbar from './CatalogToolbar.jsx';
import QuantityControl from './ds/QuantityControl.jsx';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import EmptyState from './ds/EmptyState.jsx';
import CabinetErrorState from './cabinet/components/CabinetErrorState.jsx';
import {ownerActivity} from './cabinet/components/ownerActivity.js';
import './cabinet/components/profile.css';
import DisclosureChevron from './ds/DisclosureChevron.jsx';
import chevron from './assets/navigation/alt-arrow-right-linear.svg?raw';
import shopIcon from './assets/navigation/shop-linear.svg';
import selectedShopIcon from './assets/directory-icons/shop-bold.svg';
import profileIcon from './assets/navigation/user-circle-linear.svg';
import cartIcon from './assets/navigation/cart-linear.svg';
import angle1 from './assets/expert-gallery/angle-1.png';
import angle2 from './assets/expert-gallery/angle-2.png';
import angle3 from './assets/expert-gallery/angle-3.png';
import angle4 from './assets/expert-gallery/angle-4.png';
const expertAngles=[angle1,angle2,angle3,angle4];
const angleNames=['Общий ракурс','Ракурс под углом','Вид сверху','Вид спереди'];
function Arrow(){return <span className="store-ds-arrow" aria-hidden="true" dangerouslySetInnerHTML={{__html:chevron.replace('stroke="black"','stroke="currentColor"')}}/>;}
import expertImage from './assets/virena-expert-transparent.png';
import './storefront.css';
import './store-product-details.css';

const demoGallery={};
[['balance','beauty','water','mini-balance','deep-sleep'],['bio-life','more-life','neuro-life'],['pulse','training','a-scan']].forEach((ids,sheet)=>ids.forEach((id,row)=>{
 const rows=ids.length,src=[deviceSheet,nutritionSheet,digitalSheet][sheet],cellHeight=1024/rows;
 demoGallery[id]=[0,1].map(col=>({src,fullBleed:sheet>0,x:col*512+32,y:row*cellHeight+(sheet===1?26:8),w:448,h:cellHeight-(sheet===1?48:sheet===2&&row===2?56:16)}));
}));
export function AssetImage({asset,...props}){const clipId=useId().replaceAll(':','');
 return !asset?null:typeof asset==='string'?<img src={asset} {...props}/>:<svg {...props} data-asset-image="true" role="img" viewBox={`${asset.x} ${asset.y} ${asset.w} ${asset.h}`} preserveAspectRatio={asset.fullBleed?"xMidYMid slice":"xMidYMid meet"} aria-label={props.alt}><defs><clipPath id={clipId}><rect x={asset.x} y={asset.y} width={asset.w} height={asset.h}/></clipPath></defs><image href={asset.src} width="1024" height="1024" clipPath={`url(#${clipId})`} onLoad={props.onLoad}/></svg>;}

const categories=[['all','Все продукты'],...Object.entries(departments).map(([key,[label]])=>[key,label]),['bundles','Наборы']];
function CategoryLabel({category}){
 const label=categories.find(([id])=>id===category)?.[1];
 return <span className={`store-eyebrow store-category-brand store-category-${category}`}>Virena <span>{label}</span></span>;
}
const priceLabel=product=>formatPrice(product.price);
const singleProducts=[
 ['expert','Expert','devices','Стационарный прибор для подбора программы'],
 ['balance','Balance','devices','Приборы Virena'],['beauty','Beauty','devices','Приборы Virena'],['water','Water','devices','Приборы Virena'],['mini-balance','Mini Balance','devices','Приборы Virena'],['deep-sleep','Deep Sleep','devices','Приборы Virena'],
 ['bio-life','BioLife','nutrition','Питание в саше'],['more-life','MoreLife','nutrition','Питание в саше'],['neuro-life','NeuroLife','nutrition','Питание в саше'],
 ['pulse','Virena Pulse','online','Программное обеспечение Virena'],['training','Обучающий бот','online','Обучение'],['a-scan','A-Scan','online','Отдельный сервис'],
 ['biocard','BioCard','online','Подписка на измерения BioCard']
].map(([id,name,category,description])=>{const media=marketplaceManifest[id];return {id,name,category,description:productDescriptions[id]?.lead ?? description,price:demoPrices[id],image:media?marketplaceUrl(media.image):(id==='expert'?expertImage:demoGallery[id]?.[0]),gallery:media?media.gallery.map(marketplaceUrl):(id==='expert'?expertAngles:demoGallery[id]??[]),galleryLabels:media?.labels};});
// TES-118 leaves configurations open. This review-only SKU uses existing catalog prices.
const bundleItems=['bio-life','more-life'].map(id=>({product:singleProducts.find(item=>item.id===id),quantity:1}));
const nutritionDuo={
 id:'nutrition-duo',name:'Набор BioLife + MoreLife',category:'bundles',
 description:'По одной упаковке BioLife и MoreLife. Пример состава и цены.',
 price:bundleItems.reduce((sum,{product,quantity})=>sum+product.price*quantity,0),
 image:bundleImage,gallery:[bundleImage],galleryLabels:['Состав набора'],items:bundleItems,
};
const subscriptionProducts=Object.entries(subscriptionOffers).map(([id,offer])=>{
 const product=singleProducts.find(item=>item.id===offer.family);
 return {...product,id,familyName:product.name,name:product.name+' · '+offer.periodLabel.toLowerCase(),price:offer.price};
});
export const products=[...singleProducts.filter(product=>!subscriptionOffers[product.id]),nutritionDuo,...subscriptionProducts];
// Alternate periods are selected on the product page.
export const storefrontProducts=products.filter(product=>product.id!=='training'&&(!subscriptionOffers[product.id]||subscriptionOffers[product.id].family===product.id));
const readRoute=()=>{const q=new URLSearchParams(location.search);return {product:q.get('product')||'',category:q.get('category')||'all',query:q.get('q')||''};};
export const hrefFor=(product='',category='all',query='')=>{const u=new URL(location.href);u.searchParams.set('tab','store');u.searchParams.set('page','shop');for(const key of ['intent','screen','product','category','q','accountScenario','search','marketState','campaign','productStage'])u.searchParams.delete(key);if(product)u.searchParams.set('product',product);if(category!=='all')u.searchParams.set('category',category);if(query)u.searchParams.set('q',query);return u.pathname+u.search;};

function flyToCart(source){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const target=[...document.querySelectorAll('.cab-cart-trigger,.store-mobile-nav [aria-label^="Открыть корзину"]')].find(el=>el.getClientRects().length&&el.getBoundingClientRect().top>=0)
  ||document.querySelector('.store-mobile-nav [aria-label^="Открыть корзину"]');
 const art=source?.querySelector('img[data-visible=true],svg[data-visible=true],img,svg');
 if(!target||!art)return;
 const from=art.getBoundingClientRect(),to=target.getBoundingClientRect(),clone=art.cloneNode(true);
 if(!from.width||from.bottom<=0||from.top>=innerHeight||!to.width||to.bottom<0||to.top>innerHeight)return;
 const x=from.left+from.width/2,y=from.top+from.height/2;
 const dx=to.left+to.width/2-x,dy=to.top+to.height/2-y;
 const size=Math.min(80,from.width*.45);
 clone.removeAttribute('class');clone.removeAttribute('id');clone.setAttribute('aria-hidden','true');clone.setAttribute('alt','');
 Object.assign(clone.style,{position:'fixed',left:x-size/2+'px',top:y-size/2+'px',width:size+'px',height:size+'px',zIndex:50,pointerEvents:'none',objectFit:'cover',borderRadius:'16px'});
 document.body.append(clone);
 const motion=clone.animate([
  {transform:'translate(0,0) scale(1)',opacity:0},
  {offset:.16,transform:'translate(0,-12px) scale(1)',opacity:1},
  {offset:.6,transform:`translate(${dx*.55}px,${dy*.44-40}px) scale(.65)`,opacity:.95},
  {transform:`translate(${dx}px,${dy}px) scale(.18)`,opacity:0},
 ],{duration:620,easing:'cubic-bezier(.33,0,.3,1)'});
 motion.finished.then(()=>target.animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:180})).catch(()=>{}).finally(()=>clone.remove());
}
function ProductAction({Shared,db,inCart,onAdd,onOpenCart,productName,textAction=false,disabled=false,source,fail=false,onFeedback,labelOverride,cardPrice}){
 const [pending,setPending]=useState(false);
 const submitting=useRef(false);
 const iconOnly=productName&&!textAction&&!cardPrice;
 const label=disabled&&labelOverride?labelOverride:inCart?'В корзине':labelOverride||'В корзину';
 return <Shared.Button
  group={db.components.find(c=>c.name===(iconOnly?'Boris / Icon button':'Boris / Button'))}
  choice={{Tone:inCart?'Soft':'Primary',Size:'48'}}
  fixed={!!iconOnly}
  icon={iconOnly?db.components.find(c=>c.name==='Plus')?.id:undefined}
  iconContent={iconOnly&&inCart?<span className="cab-solar-icon" aria-hidden="true" style={{maskImage:`url("${cartIcon}")`,WebkitMaskImage:`url("${cartIcon}")`}}/>:undefined}
  label={cardPrice&&!inCart?cardPrice:label} loading={pending} disabled={disabled}
  ariaLabel={productName?`${label}: ${productName}`:label}
  onClick={async e=>{
   e.stopPropagation();
   if(e.detail>1||submitting.current)return;
   if(inCart){onOpenCart?.();return;}
   if(fail){onFeedback?.(addProductError);return;}
   const button=e.currentTarget;
   const root=source?.current||button.closest('.store-product')||button.closest('.store-detail');
   submitting.current=true;setPending(true);
   try{
    if(await onAdd()===false)throw new Error();
    flyToCart(root);
    onFeedback?.((productName||'Товар')+' в корзине');
   }catch{onFeedback?.(addProductError);}
   finally{submitting.current=false;setPending(false);}
  }}
 />;
}

const cardFeedbackMs=420;
const addProductError='Не удалось добавить товар. Попробуйте ещё раз.';

function ProductPurchase({Shared,db,product,quantity=0,onAdd,onQuantity,onRemove,onOpenCart,blocked,textAction=true,source,fail,onFeedback,labelOverride,cardPrice,compactAction=false}){
 const [quantityPending,setQuantityPending]=useState(false);
 const root=useRef(null),restoreFocus=useRef(false);
 const [adding,setAdding]=useState(false);
 const inCart=quantity>0&&!adding;
 const previousInCart=useRef(inCart);
 const cartTransition=useRef(null);
 const lastDetailCounterWidth=useRef(0);
 const adjustable=inCart&&onQuantity;
 useLayoutEffect(()=>{
  if(!cardPrice&&!compactAction){
   const el=root.current;
   const counter=el.querySelector('.store-detail-cart .quantity-control');
   if(counter)lastDetailCounterWidth.current=counter.offsetWidth;
   const changed=previousInCart.current!==inCart;
   previousInCart.current=inCart;
   if(!changed||blocked||!lastDetailCounterWidth.current||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const button=el.querySelector('.store-detail-cart > button, :scope > button');
   if(!button)return;
   const fullWidth=el.clientWidth;
   const narrowWidth=inCart?button.offsetWidth:fullWidth-lastDetailCounterWidth.current-8;
   const widths=[{width:fullWidth+'px'},{width:narrowWidth+'px'}];
   const timing={duration:280,easing:'cubic-bezier(.2,.75,.25,1)'};
   button.animate(inCart?widths:widths.reverse(),timing);
   counter?.animate([{opacity:0},{opacity:1}],timing);
   return;
  }
  if(!cardPrice||previousInCart.current===inCart)return;
  previousInCart.current=inCart;
  if(!root.current||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const el=root.current;
  cartTransition.current?.cancel();
  const surface=el.querySelector('.store-card-cart > button .motion-surface, :scope > button .motion-surface');
  if(!surface)return;
  const height=surface.offsetHeight;
  const full=el.clientWidth;
  const frames=[{'--store-action-width':full+'px'},{'--store-action-width':height+'px'}];
  cartTransition.current=surface.animate(inCart?frames:frames.reverse(),{duration:380,easing:'cubic-bezier(.2,.75,.25,1)'});
  for(const child of surface.children)child.animate([{opacity:0},{opacity:1}],{delay:200,duration:180,fill:'backwards'});
  if(inCart){
   const price=el.querySelector('.store-product-price'),counter=el.querySelector('.quantity-control');
   price?.animate([{opacity:0,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{delay:90,duration:250,fill:'backwards',easing:'ease-out'});
   counter?.animate([{opacity:0,transform:'translateX(16px)'},{opacity:1,transform:'none'}],{delay:150,duration:250,fill:'backwards',easing:'ease-out'});
  }
 },[cardPrice,compactAction,inCart,blocked,quantity]);
 async function add(){
  if(!cardPrice)return onAdd?.(product.id,1);
  restoreFocus.current=root.current?.contains(document.activeElement);
  setAdding(true);
  try{
   const [result]=await Promise.all([onAdd(product.id,1),new Promise(resolve=>setTimeout(resolve,cardFeedbackMs))]);
   return result;
  }finally{setAdding(false);}
 }
 useLayoutEffect(()=>{
  if(!adding&&!quantityPending&&restoreFocus.current){
   restoreFocus.current=false;
   if(document.activeElement===document.body||root.current?.contains(document.activeElement))
    root.current?.querySelector(adjustable?'.quantity-control button:last-child':'button')?.focus({preventScroll:true});
  }
 },[inCart,adding,quantityPending,adjustable]);
 const counter=adjustable&&<QuantityControl Shared={Shared} db={db} label={`Количество ${product.name}`} value={quantity}
  increaseDelay={cardPrice?cardFeedbackMs:600} decreaseDelay={cardPrice?cardFeedbackMs:600} increaseDisabled={blocked} onChange={value=>onQuantity(product.id,value)}
  onPendingChange={cardPrice?undefined:setQuantityPending} onRemove={shouldRestoreFocus=>{
   restoreFocus.current=shouldRestoreFocus;
   onRemove?.(product.id);
  }}/>;
 return <div ref={root} className="store-purchase-area profile" data-in-cart={inCart}>
  {inCart&&!blocked?<div className={cardPrice?"store-card-cart":"store-detail-cart"}>
   {cardPrice&&<span className="store-product-price">{cardPrice}</span>}
   {counter}
   <CabinetButton {...{Shared,db}} tone="Primary" size={cardPrice||compactAction?"40":"48"} ariaLabel={`Открыть корзину: ${product.name}`}
    label="В корзину" icon={cardPrice||compactAction?'cart-linear':undefined} leadingIcon={!cardPrice&&!compactAction?'cart-linear':undefined} leadingIconContent={<Shared.Icon name="cart-linear"/>}
    onClick={onOpenCart}/>
  </div>:<ProductAction Shared={Shared} db={db} productName={product.name} textAction={textAction} disabled={blocked} inCart={inCart} source={source} fail={fail} onFeedback={onFeedback} labelOverride={labelOverride} cardPrice={cardPrice} onAdd={add} onOpenCart={onOpenCart}/>}
 </div>;
}

const expertSpecifications = [
 ['Формат', 'Стационарный прибор'],
 ['Назначение', 'Подбор программы'],
 ['Связь с другими приборами', 'Balance получает программу от Expert'],
];

function ProductDetails({product,Shared,db,guest,blocked,signIn,scenario,reviews,eligible,reviewRequest,productStage}){
 const productId=product.id;
 const {body,specifications=productId==='expert'?expertSpecifications:[]}=productDescriptions[productId]||{};
 const paragraphs=body?.trim().split(/\n\s*\n/)||[];
 const benefits=productBenefits[productId]||[];
 const hasDescription=paragraphs.length>0||benefits.length>0;
 const showReviews=['reviews','review-form'].includes(productStage);
 const [tab,setTab]=useState(showReviews?'reviews':productStage==='specs'&&specifications.length?'specs':hasDescription?'description':specifications.length?'specs':'reviews'),[all,setAll]=useState(false);
 const [mobile,setMobile]=useState(()=>matchMedia('(max-width:767px)').matches);
 const root=useRef(null);
 useEffect(()=>{
  const media=matchMedia('(max-width:767px)'),update=()=>setMobile(media.matches);
  media.addEventListener('change',update);
  return()=>media.removeEventListener('change',update);
 },[]);
 useEffect(()=>{
  if(!reviewRequest&&!showReviews&&productStage!=='specs')return;
  if(reviewRequest)setTab('reviews');
  const section=reviewRequest||showReviews?'reviews':'specs';
  const frame=requestAnimationFrame(()=>root.current?.querySelector('[data-section="'+section+'"]')?.scrollIntoView({block:'start'}));
  return()=>cancelAnimationFrame(frame);
 },[reviewRequest,showReviews,productStage]);
 const items=[
  hasDescription&&{value:'description',label:'Описание',content:<>{paragraphs.map((paragraph,index)=><p key={index}>{paragraph}</p>)}{benefits.length>0&&<ul className="store-description-benefits" aria-label="Ключевые преимущества">{benefits.map(text=><li key={text}>{text}</li>)}</ul>}</>},
  specifications.length>0&&{value:'specs',label:'Характеристики',content:<><dl>{(all?specifications:specifications.slice(0,10)).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{specifications.length>10&&<CabinetButton Shared={Shared} db={db} size="40" label={all?'Свернуть':'Показать все'} onClick={()=>setAll(!all)}/>}</>},
  {value:'reviews',label:`Отзывы (${reviews.length})`,content:<ProductReviews {...{Shared,db,guest,blocked,signIn,scenario,reviews,eligible}} product={productId} initialWriting={productStage==='review-form'}/>},
 ].filter(Boolean);
 return <section ref={root} className="store-product-details store-detail-sections profile">
  {!mobile&&<SegmentedTabs surface="page" label="Информация о товаре" items={items} value={tab} onChange={setTab} idPrefix="product-tab-" panelId="product-info"/>}
  {mobile?items.map(item=><details key={item.value} data-section={item.value} open={tab===item.value} onClick={e=>{
   if(e.target.closest('summary')?.parentNode===e.currentTarget){e.preventDefault();setTab(tab===item.value?'':item.value);}
  }}><summary>{item.label}<DisclosureChevron/></summary>{item.content}</details>):
  <div id="product-info" role="tabpanel" aria-labelledby={'product-tab-'+tab} data-section={tab}>{items.find(item=>item.value===tab)?.content}</div>}
 </section>;
}

const productBenefits={
 expert:['Стационарный прибор','Подбор программы','Запись программы на Balance'],
 'bio-life':['Формат саше','Аминокислотный комплекс','Линейка питания Virena'],
 'a-scan':['Сканирование лица','Подбор звуковой дорожки','Годовая подписка'],
 pulse:['Персональные программы','Запись программы на Balance','Подписка на день, месяц или год'],
};
const pairings={expert:['balance','mini-balance','beauty'],'bio-life':['more-life','neuro-life','deep-sleep'],balance:['expert','mini-balance'],'a-scan':['deep-sleep','bio-life'],pulse:['expert','balance']};
function ProductPage({Shared,db,product,heading,follow,categoryLabel,guest,blocked,orders,isPartner,scenario,onAdd,onQuantity,onRemove,onOpenCart,signIn,cartQuantity,initialOfferId,saved,onWish,related}){
 const productStage=new URLSearchParams(location.search).get('productStage');
 const [sticky,setSticky]=useState(false),[reviewRequest,setReviewRequest]=useState(0);
 const periodControl=useId();
 // Keep the original Pulse review link on its daily plan.
 const [offerId,setOfferId]=useState(initialOfferId==='pulse'&&productStage==='top-up'?'pulse-day':initialOfferId);
 const offer=subscriptionOffers[offerId];
 const offers=Object.entries(subscriptionOffers).filter(([,item])=>item.family===product.id);
 const purchaseProduct=offer?products.find(item=>item.id===offerId):product;
 const quantity=cartQuantity(purchaseProduct.id);
 const displayName=product.familyName??product.name;
 const [message,setMessage]=useState(productStage==='add-error'&&scenario==='add-error'?addProductError:'');
 const [delivery,setDelivery]=useState(productStage==='delivery');
 const purchase=useRef(null),gallery=useRef(null);
 const digital=product.category==='online';
 const unavailable=(!digital&&scenario==='unavailable'),withdrawn=scenario==='withdrawn',loading=scenario==='loading';
 const reviews=reviewsFor(scenario);
 const eligible=!guest&&(scenario==='reviews-eligible'||orders.some(order=>(digital?['paid','delivered','completed'].includes(order.status):['delivered','completed'].includes(order.status)||(order.status==='paid'&&order.delivery?.deliveredAt))&&order.items?.some(item=>(subscriptionOffers[item.productId]?.family??item.productId)===product.id)));
 const disabled=blocked||unavailable;
 const price=priceLabel(purchaseProduct);
 useEffect(()=>{
  const node=purchase.current;if(!node||withdrawn||loading)return;
  const parent=node.closest('.cab-main');
  const observe=new IntersectionObserver(([entry])=>setSticky(!entry.isIntersecting&&entry.boundingClientRect.bottom<=(entry.rootBounds?.top??0)),{root:parent});
  observe.observe(node);return()=>observe.disconnect();
 },[withdrawn,loading]);
 const share=async()=>{
  try{
   const url=new URL(hrefFor(purchaseProduct.id,product.category,''),location.href);
   url.searchParams.delete('visitor');url.searchParams.delete('ref');
   if(isPartner)url.searchParams.set('ref',profileInitialData.personal.partnerId);
   const result=await shareLink({title:product.name,url:url.href});if(result==='copied')setMessage('Ссылка скопирована');
  }catch{setMessage('Не удалось скопировать ссылку');}
 };
 const buy=compactAction=><ProductPurchase key={purchaseProduct.id} compactAction={compactAction} {...{Shared,db,quantity,onAdd,onQuantity,onRemove,onOpenCart}} product={purchaseProduct} blocked={disabled} labelOverride={unavailable?'Нет в наличии':undefined} source={gallery} fail={scenario==='add-error'} onFeedback={setMessage}/>;
 return <div className="store-product-page">
  <nav className="store-breadcrumb" aria-label="Хлебные крошки"><a href={hrefFor('','all','')} onClick={event=>follow(event,'','all')}>Главная</a><Arrow/><a href={hrefFor('',product.category,'')} onClick={event=>follow(event,'',product.category)}>{categoryLabel}</a><Arrow/><span aria-current="page">{displayName}</span></nav>
  {loading?<div className="store-detail store-detail-loading" role="status" aria-busy="true"><span>Загружается товар</span><div/><div/></div>:<>
  {sticky&&!withdrawn&&<div className="store-product-sticky" aria-label="Покупка при прокрутке"><div className="store-sticky-identity"><AssetImage asset={product.image} alt=""/><strong>{displayName}</strong></div><span>{price}{offer&&' · '+offer.periodLabel.toLowerCase()}</span>{buy(true)}</div>}
  <div className="store-detail" data-no-gallery={!product.gallery.length||undefined}>
   {product.gallery.length>0&&<div ref={gallery}><ProductGallery key={product.id} {...{product,Shared,db,scenario,productStage}}/></div>}
   <section className="store-detail-copy"><div className="store-detail-heading-actions"><span className="store-eyebrow">{categoryLabel}</span><div className="store-detail-actions"><WishlistHeart {...{Shared,db,product}} selected={saved} onClick={onWish} variant="action"/><CabinetButton {...{Shared,db}} size="40" icon={shareIcon} label="Поделиться" onClick={share}/></div></div><h1 ref={heading} tabIndex={-1}>{displayName}</h1>
    {withdrawn?<p className="store-lead">Товар больше не продаётся</p>:<>
     <button type="button" className="store-rating-link" onClick={()=>setReviewRequest(n=>n+1)}>{reviews.length>0?<><RatingStars rating={averageRating(reviews)}/> {averageRating(reviews).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1})} · {reviews.length} {reviews.length===1?'отзыв':'отзыва'}</>:(scenario==='reviews-error'?'Отзывы':'Отзывов пока нет')}</button>
     <p className="store-lead">{product.description}</p>
     {offers.length>1&&<fieldset className="store-subscription-period profile"><legend>Срок подписки</legend><div>{offers.map(([id,item])=><label key={id}>
      <input type="radio" name={periodControl} value={id} checked={id===offerId} onChange={()=>setOfferId(id)}/>
      <span>{item.periodLabel}</span>
     </label>)}</div></fieldset>}
     <div className="store-product-price-block" aria-live={offer?'polite':undefined}><strong>{price}</strong>{offer&&<small>за {offer.periodLabel.toLowerCase()}</small>}{isPartner&&cardPoints(purchaseProduct)&&<small className="store-detail-points">{cardPoints(purchaseProduct)}</small>}{isPartner&&offer&&<small className="store-detail-points">ВЗР {formatValue(subscriptionRewardRate*100)}%</small>}</div>
     <div className="store-primary-purchase" ref={purchase}>{buy(false)}</div>
     {!digital&&<div className="store-purchase-links">{!unavailable&&<span>В наличии</span>}<CabinetButton {...{Shared,db}} size="40" leadingIcon="box-linear" leadingIconContent={<Shared.Icon name="box-linear"/>} label="Доставка и оплата" onClick={()=>setDelivery(true)}/></div>}
    </>}
   </section>
  </div>

  {!withdrawn&&<ProductDetails {...{product,Shared,db,guest,blocked,signIn,scenario,reviews,eligible,reviewRequest,productStage}}/>}
  {related}
  </>}
  {delivery&&<ProductDialog Shared={Shared} db={db} title="Доставка и оплата" onClose={()=>setDelivery(false)}><p>Доступные способы и стоимость доставки зависят от адреса. Их можно проверить при оформлении заказа.</p></ProductDialog>}
  {message&&<p className="auth-toast store-product-feedback" data-error={message===addProductError||message.startsWith('Не удалось')||undefined} role="status">{message}</p>}
 </div>;
}

export default function Storefront({Shared,db,onCountChange,onAdd,onQuantity,onRemove,cartLines=[],referralWelcome,navigate:goToPage,storeGuest=false,onWishlistSignIn,blocked=false,memberState,isPartner=false,orders=[],intent}){
 const wishes=useWishlist();
 useEffect(()=>{const id=takePendingWish();if(!storeGuest&&id&&wishes.add(id))wishes.notify('Добавлено в список желаний');},[storeGuest]);
 function toggleWish(product){
  if(storeGuest){requestWishlistSignIn(product.id,onWishlistSignIn);return;}
  if(wishes.ids.includes(product.id))wishes.remove(product.id);
  else if(wishes.add(product.id))wishes.notify('Добавлено в список желаний');
 }
 const [mobileCards,setMobileCards]=useState(()=>matchMedia('(max-width:767px)').matches);
 useEffect(()=>{
  const media=matchMedia('(max-width:767px)');
  const update=()=>setMobileCards(media.matches);
  media.addEventListener('change',update);
  update();
  return ()=>media.removeEventListener('change',update);
 },[]);
 const [route,setRoute]=useState(readRoute);
 const {query}=route;const heading=useRef(null),moved=useRef(false),skeletonRoot=useRef(null);
 usePageSkeleton(skeletonRoot,route.product,{initial:false});
 useEffect(()=>{const back=()=>{const next=readRoute();setRoute(next);setFilter('all');setRetry(false);moved.current=true;};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);},[]);
 useEffect(()=>{if(moved.current){heading.current?.focus({preventScroll:true});heading.current?.closest('.cab-main')?.scrollTo(0,0);}},[route.product]);
 const navigate=(product='',category=route.category,q=query)=>{history.pushState({},'',hrefFor(product,category,q));moved.current=true;setRoute({product,category,query:q});setRetry(false);};
 const follow=(e,product='',category=route.category)=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(product,category);};
 const Button=({label,onClick,tone='Soft',loading=false})=><Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:tone,Size:'48'}} label={label} onClick={onClick} loading={loading}/>;
 const catalogRef=useRef(null);
 useEffect(()=>{
  if(intent!=='new-order'||route.product||!catalogRef.current)return;
  const catalog=catalogRef.current;
  catalog.scrollIntoView({block:'start'});
  const inertRoot=catalog.closest('[inert]');
  if(!inertRoot){catalog.focus({preventScroll:true});return;}
  const observer=new MutationObserver(()=>{if(!inertRoot.inert){catalog.focus({preventScroll:true});observer.disconnect();}});
  observer.observe(inertRoot,{attributes:true,attributeFilter:['inert']});
  return ()=>observer.disconnect();
 },[intent,route.product]);
 const [filter,setFilter]=useState('all');
 const productsPanel=useRef(null);
 const [tabChange,setTabChange]=useState(0);
 usePageSkeleton(productsPanel,tabChange,{initial:false});
 function selectCatalogTab(id){
  if(id===selectedCategory)return;
  if(route.category!=='all')navigate('',id,query);
  setFilter(id);
  setTabChange(change=>change+1);
 }
 const selectedCategory=route.category==='all'?filter:route.category;
 const selected=storefrontProducts.find(p=>p.id===(subscriptionOffers[route.product]?.family??route.product));
 const searchResult=lookup(storefrontProducts,query), visible=searchResult.items.filter(p=>selectedCategory==='all'||selectedCategory===p.category);
 const department=departments[route.category],scenario=new URLSearchParams(location.search).get('marketState');
 const [retry,setRetry]=useState(false);
 const missingCategory=!categories.some(([key])=>key===route.category);
 const catalogState=missingCategory?'missing':!retry&&['loading','error','empty','offline'].includes(scenario)?scenario:'ready';
 const ready=catalogState==='ready';
 const loading=catalogState==='loading';
 const showDiscovery=!query&&catalogState!=='missing';
 useLayoutEffect(()=>{
  if(route.product||!showDiscovery||!department)return;
  const row=skeletonRoot.current?.querySelector('.store-departments');
  const selected=row?.querySelector('[aria-current=page]');
  if(!selected||row.scrollWidth<=row.clientWidth)return;
  const rowBounds=row.getBoundingClientRect(),selectedBounds=selected.getBoundingClientRect();
  const padding=parseFloat(getComputedStyle(row).paddingInlineStart);
  const left=selectedBounds.left-rowBounds.left-padding;
  const right=selectedBounds.right-rowBounds.right+padding;
  if(left<0||right>0)row.scrollBy({left:left<0?left:right,behavior:'instant'});
 },[route.product,showDiscovery,department]);
 useEffect(()=>{onCountChange?.(route.product||!ready?null:visible.length);},[route.product,ready,visible.length,onCountChange]);
 const cartQuantity=id=>cartLines.find(line=>line.productId===id)?.quantity??0;
 const openCart=()=>goToPage?.('cart');
 const cartCount=cartLines.reduce((sum,line)=>sum+line.quantity,0);
 const tabItems=categories.map(([value,label])=>({value,label,count:!ready?undefined:searchResult.items.filter(p=>value==='all'||p.category===value).length}));
 const card=(product,compact=false)=><ProductCard points={isPartner?cardPoints(product):null} key={product.id} {...{Shared,db,product,compact,blocked,onAdd,onQuantity,onRemove}} saved={!storeGuest&&wishes.ids.includes(product.id)} onWish={()=>toggleWish(product)} onOpenCart={openCart} quantity={cartQuantity(product.id)} href={hrefFor(product.id,route.category,query)} onClick={e=>follow(e,product.id)}/>;
 const memberIcon=ownerActivity[memberState]?.icon;
 const noticeIcon=memberState==='deactivated'?ownerActivity.deactivated.icon:blocked?'user-cross-linear':memberIcon?(memberIcon.endsWith('-linear')?memberIcon:memberIcon+'-linear'):
  memberState==='newcomer'||scenario==='expiring'?'clock-circle-linear':'info-circle-linear';
 const notice=storeGuest||memberState==='deactivated'?null:blocked?['Покупки недоступны','Свяжитесь с поддержкой, чтобы узнать причину.','Поддержка','support']:
  ({
   frozen:['Ячейка заморожена','Проверьте статус ячейки в Бизнес-центре.'],
   deactivated:['Ячейка деактивирована','Условия восстановления доступны в Бизнес-центре.'],
   grace:['Льготное окно','Срок и условия продления доступны в Бизнес-центре.'],
   newcomer:['До окончания срока активации 7 дней','Условия активации доступны в Бизнес-центре.'],
   'partner-no-package':['Статус ещё не активирован','Проверьте условия активации в Бизнес-центре.'],
  })[memberState]||({
   unpaid:['Есть неоплаченный заказ','Вы можете продолжить оплату в разделе «Мои покупки».','Мои покупки','account-orders'],
   expiring:['Активность заканчивается','Проверьте дату окончания в Бизнес-центре.'],
  })[scenario];
 const catalogPlaceholder=count=>Array.from({length:count},(_,index)=>
  <div className="store-product store-catalog-card store-catalog-placeholder" key={index} aria-hidden="true">
   <div className="store-card-media"/>
   <div className="store-product-bottom">
    <div className="store-product-heading"><span/><span/><span/></div>
    <div className="store-product-purchase"><span/></div>
   </div>
  </div>);
 const bestsellers=(title='Бестселлеры')=><section className="market-home-block"><h2>{title}</h2><div className="market-featured">
  {['expert','bio-life','balance','a-scan','beauty'].map(id=>{
   const product=products.find(item=>item.id===id);
   return loading?<ProductCard key={id} product={product} loading compact/>:card(product,true);
  })}
 </div></section>;
 const banners=<CategoryBanners loading={loading} current={department&&!query?route.category:null} onSelect={key=>{setFilter('all');navigate('',key,'');}}/>;
 const toHome=()=>{setFilter('all');navigate('','all','');};
 const resetSearch=()=>{setFilter('all');navigate('',route.category,'');};
 const noResults=ready&&!!query&&!visible.length;
 const showToolbar=(!department||!!query)&&catalogState!=='missing';
 const toolbarItems=query&&ready?tabItems.filter(t=>t.count||t.value==='all'||t.value===selectedCategory):tabItems;
 return <div data-department={!query?route.category:undefined} ref={skeletonRoot} className="store store-embedded"><div className="store-main" key={route.product||'catalog'}>
 {route.product?selected?<ProductPage {...{Shared,db,heading,follow,blocked,orders,isPartner,onAdd,onQuantity,onRemove,cartQuantity}}
   key={route.product} product={selected} initialOfferId={route.product} categoryLabel={categories.find(([id])=>id===selected.category)?.[1]} guest={storeGuest} signIn={onWishlistSignIn} scenario={scenario}
   saved={!storeGuest&&wishes.ids.includes(selected.id)} onWish={()=>toggleWish(selected)} onOpenCart={openCart}
   related={(pairings[selected.id]||scenario==='withdrawn')&&<section className="store-related profile"><h2>{scenario==='withdrawn'?'Товары категории':'С этим чаще всего покупают'}</h2><div className="store-related-grid">{(pairings[selected.id]||storefrontProducts.filter(p=>p.category===selected.category&&p.id!==selected.id).map(p=>p.id)).map(id=>storefrontProducts.find(p=>p.id===id)).filter(Boolean).sort((a,b)=>Number(!!cartQuantity(a.id))-Number(!!cartQuantity(b.id))).slice(0,8).map(p=>card(p,true))}</div></section>}/>:<EmptyState as="section" className="store-empty" illustration="shop" title="Продукт не найден" titleAs="h1" headingProps={{ref:heading,tabIndex:-1}} description="Возможно, ссылка устарела. Выберите продукт в каталоге."><Button tone="Primary" label="В каталог" onClick={()=>navigate('','all','')}/></EmptyState>:<>
 {referralWelcome}
 {!department&&!query&&notice&&<div className="overview overview-comparison inv-shared-banner market-status" data-layout="literal"><BannerCard attention
  title={notice[0]} description={notice[1]} icon={<Shared.Icon name={noticeIcon}/>}
  action={<CabinetButton Shared={Shared} db={db} tone="White" size="40" label={notice[2]||'Подробнее'} onClick={()=>goToPage?.(notice[3]||'overview')}/>}
 /></div>}
 {showDiscovery&&<>{!department&&bestsellers()}{banners}<CategoryPromo key={route.category} category={route.category} loading={loading}/></>}
 <section ref={catalogRef} tabIndex={-1} className="store-catalog" aria-label="Каталог продуктов">
  {query&&<h1 className="market-results-heading">Результаты по запросу «{query}»</h1>}
  {department&&!query&&<h1 ref={heading} tabIndex={-1} className="market-category-heading">{department[0]}</h1>}
  {showToolbar&&<CatalogToolbar Shared={Shared} db={db}
   leading={!query&&<h1 ref={heading} tabIndex={-1} className="store-catalog-title">Все продукты</h1>}
   items={toolbarItems} value={selectedCategory}
   onChange={selectCatalogTab}
   label="Категории" idPrefix="store-tab-" panelId="store-products"
   trailing={query&&!noResults&&<CabinetButton Shared={Shared} db={db} label="Сбросить поиск" tone="Soft" onClick={resetSearch}/>}
  />}
  <div ref={productsPanel} id="store-products" role={showToolbar?'tabpanel':undefined} aria-labelledby={showToolbar?'store-tab-'+selectedCategory:undefined}>
   {loading?<><span className="store-loading-message" role="status">Загрузка товаров…</span>
    {query&&<div className="market-match-count store-count-placeholder" aria-hidden="true"><span/></div>}
    <div className="store-grid">{catalogPlaceholder(6)}</div></>:
    catalogState==='error'||catalogState==='offline'?<CabinetErrorState Shared={Shared} db={db}
     title={catalogState==='offline'?'Нет соединения':query?'Поиск временно не работает':'Не удалось загрузить товары'}
     illustration={query?'search':'shop'} label="Обновить" onRetry={()=>setRetry(true)}/>:
    catalogState==='missing'||catalogState==='empty'?<EmptyState className="store-empty" illustration="shop"
     title={catalogState==='missing'?'Категория не найдена':'Товары скоро появятся'}
     description={catalogState==='missing'?'Выберите другой раздел каталога.':'Можно посмотреть товары в других разделах.'}>
     <CabinetButton Shared={Shared} db={db} tone="Primary" label="На главную" onClick={toHome}/>
    </EmptyState>:visible.length?<>{query&&<p className="market-match-count">Найдено: {visible.length}{searchResult.similar?' · Показаны похожие товары':''}</p>}
     <div className="store-grid">{visible.map(product=><ProductCard points={isPartner?cardPoints(product):null} saved={!storeGuest&&wishes.ids.includes(product.id)} onWish={()=>toggleWish(product)} blocked={blocked} textAction={mobileCards} key={product.id} product={product} Shared={Shared} db={db} onAdd={onAdd} onOpenCart={openCart} onQuantity={onQuantity} onRemove={onRemove} quantity={cartQuantity(product.id)} href={hrefFor(product.id,route.category,query)} onClick={e=>follow(e,product.id)}/>)}</div></>:
    <EmptyState className="store-empty" illustration={query?'search':'shop'}
     title={query?(selectedCategory!=='all'?'В категории ничего не нашлось':'По запросу «'+query+'» ничего не нашлось'):'Товары скоро появятся'}
     description={query?'Попробуйте другое название или выберите все продукты.':'Можно посмотреть товары в других разделах.'}>
     {query&&selectedCategory!=='all'&&searchResult.items.length>0?
      <CabinetButton Shared={Shared} db={db} label={'Искать во всех категориях ('+searchResult.items.length+')'} tone="Primary" onClick={()=>{setFilter('all');navigate('','all',query);}}/>:
      <CabinetButton Shared={Shared} db={db} label={query?'Сбросить поиск':'На главную'} tone="Primary" onClick={query?resetSearch:toHome}/>}
    </EmptyState>}
  </div>
 </section>
 {noResults&&bestsellers('Популярные товары')}
 </>}
 </div>
 <nav className="store-mobile-nav" aria-label="Навигация маркетплейса">
  <a href={hrefFor('','all','')} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate('','all','');}} aria-current={route.product?undefined:'page'}><span aria-hidden="true" style={{maskImage:`url("${route.product?shopIcon:selectedShopIcon}")`}}/>Каталог</a>
  <button type="button" onClick={openCart} aria-label={`Открыть корзину, товаров: ${cartCount}`}><span aria-hidden="true" style={{maskImage:`url("${cartIcon}")`}}/>{cartCount>0&&<b className="cab-cart-count" aria-hidden="true">{cartCount}</b>}Корзина</button>
  <button type="button" onClick={()=>goToPage?.('profile')}><span aria-hidden="true" style={{maskImage:`url("${profileIcon}")`}}/>Профиль</button>
 </nav><WishlistNotice notice={wishes.notice}/></div>;
}

export function ProductCard({product,href,onClick,onAdd,onOpenCart,quantity,Shared,db,textAction=false,compact=false,saved=false,onWish,blocked=false,availability,points,quantityControl,onUnlist,onQuantity,onRemove,loading=false}){
 const photo=product.gallery[2];
 const bundle=product.id==='nutrition-duo';
 const cover=bundle?bundleCover:photo||product.image;
 const displayName=product.familyName??product.name;
 const artwork=cover?<AssetImage className={`store-gallery-layer ${bundle?'store-bundle-art':''} ${photo?'is-lifestyle':'is-studio'}`} asset={cover} alt="" data-visible="true"/>:<div className="store-art-pending"><span>{displayName}</span></div>;
 const heading=<div className="store-product-heading"><CategoryLabel category={product.category}/><h2>{href?<a className="store-product-link" href={href} onClick={onClick} aria-label={`Подробнее: ${displayName}`}>{displayName}</a>:displayName}</h2>{availability?<span className="store-wish-availability">{availability}</span>:product.description!=='Приборы Virena'&&<p>{product.description}{subscriptionOffers[product.id]&&<> · {subscriptionOffers[product.id].periodLabel.toLowerCase()}</>}</p>}</div>;
 if(loading)return <article className="store-product store-catalog-card store-catalog-placeholder store-featured-placeholder" aria-hidden="true">
  <div className="store-card-media"/>
  <div className="store-product-bottom">{heading}<div className="store-product-purchase"><span/></div></div>
 </article>;
 return <article className={'store-product store-catalog-card store-category-'+product.category+(compact?' store-product-compact':'')+(cover?.fullBleed?' has-fullbleed-art':'')+(onUnlist?' is-withdrawn':'')}>
 <div className="store-card-media">
  {points&&<small className="store-wish-points">{points}</small>}
  <a className="store-product-art" href={href} onClick={onClick} tabIndex={-1} aria-hidden="true">
   {artwork}
  </a>
  {onWish&&<WishlistHeart {...{Shared,db,product}} selected={saved} onClick={onWish}/>}
 </div>
 <div className="store-product-bottom">{heading}<div className="store-product-purchase">{onUnlist?<span className="store-card-action store-card-remove"><CabinetButton {...{Shared,db}} label={'Убрать из списка желаний: '+product.name} icon="Boris / Icon / Trash action" tone="Soft" size="40" onClick={onUnlist}/></span>:(!onAdd||quantityControl)&&<span className="store-product-price">{priceLabel(product)}</span>}{quantityControl?<span className="store-card-action">{quantityControl}</span>:onAdd&&<div className="store-card-action" data-cart-action="true" style={{'--card-feedback-time':cardFeedbackMs+'ms'}}><ProductPurchase {...{Shared,db,product,onAdd,onOpenCart,onQuantity,onRemove,quantity,textAction}} cardPrice={priceLabel(product)} blocked={blocked||!!availability}/></div>}</div></div></article>;
}
function ProductGallery({product,Shared,db,scenario,productStage}){
 const [{requested,view},setSelection]=useState({requested:0,view:0});
 const swipeStart=useRef(null);
 const pinchStart=useRef(null);
 const [full,setFull]=useState(productStage==='gallery'),[zoom,setZoom]=useState(1);
 const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
 const close=()=>{setFull(false);setZoom(1);};
 const buttons=useRef([]),loaded=useRef(new Set());
 const select=next=>{
  setZoom(1);
  const ready=loaded.current.has(next);
  setSelection(current=>({requested:next,view:ready?next:current.view}));
 };
 const onLoad=index=>{
  loaded.current.add(index);
  setSelection(current=>current.requested===index&&current.view!==index?{...current,view:index}:current);
 };
 const order=product.gallery.map((_,i)=>i).sort((a,b)=>(a<2)-(b<2));
 const gallery=order.map(i=>product.gallery[i]),count=gallery.length;
 const sourceLabels=product.galleryLabels||(product.id==='expert'?angleNames:product.gallery.map((_,i)=>`Ракурс ${i+1}`));
 const labels=order.map(i=>sourceLabels[i]);
 const key=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?count-1:(requested+(e.key==='ArrowRight'?1:count-1))%count;select(next);if(!full)buttons.current[next]?.focus();};
 const startSwipe=e=>{
  if(full&&e.touches.length===2){pinchStart.current={distance:distance(e.touches),zoom};swipeStart.current=null;return;}
  swipeStart.current=e.touches.length===1&&(!e.target.closest('button')||e.target.closest('.store-gallery-open'))?e.touches[0]:null;
 };
 const finishSwipe=e=>{
  pinchStart.current=null;
  const start=swipeStart.current;
  swipeStart.current=null;
  if(!start||e.touches.length||count<2)return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.5)select((requested+(dx<0?1:-1)+count)%count);
 };
 return <div className="store-expert-gallery profile"><div className="store-detail-art store-detail-generated" onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchCancel={()=>{swipeStart.current=null;}}>{gallery.map((asset,i)=><AssetImage key={i} asset={asset} className={`store-gallery-layer ${order[i]<2&&!product.items?'is-studio':'is-lifestyle'}`} data-visible={view===i} alt={view===i?`${product.name} — ${labels[i]}`:''} aria-hidden={view!==i} loading={i===0?'eager':'lazy'} onLoad={()=>onLoad(i)}/>)}<button type="button" className="store-gallery-open" aria-label="Открыть фото на весь экран" onMouseMove={event=>{const rect=event.currentTarget.getBoundingClientRect();event.currentTarget.parentNode.style.setProperty('--zoom-origin',`${event.clientX-rect.left}px ${event.clientY-rect.top}px`);}} onClick={()=>setFull(true)}/>{count>1&&<div className="store-gallery-controls">{[-1,1].map(direction=><Shared.Button key={direction} group={db.components.find(c=>c.name==='Boris / Icon button')} choice={{Tone:'Soft',Size:'48'}} ariaLabel={direction<0?'Предыдущее фото':'Следующее фото'} label={direction<0?'Предыдущее фото':'Следующее фото'} iconContent={<span className={direction<0?'store-gallery-arrow is-prev':'store-gallery-arrow'} aria-hidden="true" dangerouslySetInnerHTML={{__html:chevron.replaceAll('stroke="black"','stroke="currentColor"')}}/>} onClick={()=>select((requested+direction+count)%count)}/>)}</div>}<span className="store-gallery-status" role="status" aria-live="polite">{`${view+1} из ${count}: ${labels[view]}`}</span></div>{count>1&&<div className="store-thumbnails" role="group" aria-label={`Ракурсы ${product.name}`} onKeyDown={key}>{gallery.map((asset,i)=><button type="button" key={i} ref={el=>{buttons.current[i]=el;}} aria-label={labels[i]} aria-pressed={view===i} onClick={()=>select(i)}><AssetImage asset={asset} alt=""/></button>)}{scenario==='video-error'&&<button type="button" aria-label="Воспроизвести видео" disabled>▶</button>}</div>}
 {full&&<ProductDialog Shared={Shared} db={db} className="store-gallery-full resource-viewer" title={product.name+' · фото'} onClose={close}>
  <div className="store-gallery-viewer" tabIndex={0} onKeyDown={key} onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchMove={event=>{if(pinchStart.current&&event.touches.length===2)setZoom(Math.max(1,Math.min(4,pinchStart.current.zoom*distance(event.touches)/pinchStart.current.distance)));}}>
   <AssetImage asset={gallery[requested]} alt={product.name+' — '+labels[requested]} style={{transform:`scale(${zoom})`}}/>
   {count>1&&<nav className="resource-viewer-controls store-viewer-controls" aria-label="Управление галереей">
    <CabinetButton {...{Shared,db}} size="40" icon="Auth / Icon / Back" label="Предыдущее фото" onClick={()=>select((requested+count-1)%count)}/>
    <div className="store-viewer-previews" role="group" aria-label="Фотографии товара">{gallery.map((asset,i)=><button key={i} type="button" aria-label={labels[i]} aria-pressed={requested===i} onClick={()=>select(i)}><AssetImage asset={asset} alt=""/></button>)}</div>
    <span className="resource-page-count" aria-live="polite">{requested+1} / {count}</span>
    <span className="drawer-next"><CabinetButton {...{Shared,db}} size="40" icon="Auth / Icon / Back" label="Следующее фото" onClick={()=>select((requested+1)%count)}/></span>
   </nav>}
  </div>
 </ProductDialog>}</div>;
}
