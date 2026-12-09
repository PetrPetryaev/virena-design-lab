import {RatingStars} from './ds/StarIcon.jsx';
import {BannerCard} from './ds/Cards.jsx';
import {CategoryBanners,CategoryPromo} from './StoreDiscovery.jsx';
import {departments,lookup} from './storeDiscovery.js';
import {PulsePurchase,ProductReviews,ascanTerms,averageRating,reviewsFor} from './StoreProductExtras.jsx';
import ProductDialog from './cabinet/components/CabinetDialog.jsx';
import {SegmentedTabs} from './AuthPrimitives.jsx';
import {profileInitialData} from './cabinet/components/profileData.js';
import {demoPrices} from './storePrices.js';
import bundleImage from './assets/marketplace-products/nutrition-duo.webp';
import bundleCover from './assets/marketplace-products/nutrition-duo-cover.webp';
import usePageSkeleton from './usePageSkeleton.js';
import {formatPrice} from './numberFormat.js';
import {useWishlist,requestWishlistSignIn,takePendingWish} from './useWishlist.js';
import {WishlistHeart,WishlistNotice} from './WishlistControls.jsx';
import {productDescriptions} from './storeProductDescriptions.js';
import React,{useState,useEffect,useLayoutEffect,useRef,useId} from 'react';
import deviceSheet from './assets/catalog-demo/sheet-0.jpg';
import nutritionSheet from './assets/catalog-demo/sheet-1.jpg';
import digitalSheet from './assets/catalog-demo/sheet-2.jpg';
const marketplaceManifest=import.meta.glob('./assets/marketplace-products/manifest.json',{eager:true,import:'default'})['./assets/marketplace-products/manifest.json']||{};
const productRenders=import.meta.glob('./assets/marketplace-products/renders/*.png',{eager:true,query:'?url',import:'default'});
const marketplaceAssets=import.meta.glob(['./assets/marketplace-products/*-v2-studio-*.png','./assets/marketplace-products/*-v2-lifestyle-*.jpg','./assets/marketplace-products/banner-v2.png'],{eager:true,query:'?url',import:'default'});
const marketplaceUrl=path=>marketplaceAssets[path?.replace(/^\/src\//,'./')]||path;
import CatalogToolbar from './CatalogToolbar.jsx';
import QuantityControl from './ds/QuantityControl.jsx';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import EmptyState from './ds/EmptyState.jsx';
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
 return typeof asset==='string'?<img src={asset} {...props}/>:<svg {...props} data-asset-image="true" role="img" viewBox={`${asset.x} ${asset.y} ${asset.w} ${asset.h}`} preserveAspectRatio={asset.fullBleed?"xMidYMid slice":"xMidYMid meet"} aria-label={props.alt}><defs><clipPath id={clipId}><rect x={asset.x} y={asset.y} width={asset.w} height={asset.h}/></clipPath></defs><image href={asset.src} width="1024" height="1024" clipPath={`url(#${clipId})`} onLoad={props.onLoad}/></svg>;}

const categories=[['all','Все продукты'],['devices','Техника'],['nutrition','Внутриклеточное питание'],['online','Онлайн-продукты'],['bundles','Наборы']];
function CategoryLabel({category}){
 const label=category==='online'?'Онлайн':categories.find(([id])=>id===category)?.[1];
 return <span className={`store-eyebrow store-category-brand store-category-${category}`}>Virena <span>{label}</span></span>;
}
const priceLabel=product=>formatPrice(product.price);
const singleProducts=[
 ['expert','Expert','devices','Стационарный прибор для подбора программы'],
 ['balance','Balance','devices','Приборы Virena'],['beauty','Beauty','devices','Приборы Virena'],['water','Water','devices','Приборы Virena'],['mini-balance','Mini Balance','devices','Приборы Virena'],['deep-sleep','Deep Sleep','devices','Приборы Virena'],
 ['bio-life','BioLife','nutrition','Питание в саше'],['more-life','MoreLife','nutrition','Питание в саше'],['neuro-life','NeuroLife','nutrition','Питание в саше'],
 ['pulse','Virena Pulse','online','Онлайн-продукты Virena'],['training','Обучающий бот','online','Обучение'],['a-scan','A-Scan','online','Отдельный сервис']
].map(([id,name,category,description])=>{const media=marketplaceManifest[id];return {id,name,category,description:productDescriptions[id]?.lead ?? description,price:demoPrices[id],image:media?marketplaceUrl(media.image):(id==='expert'?expertImage:demoGallery[id][0]),gallery:media?media.gallery.map(marketplaceUrl):(id==='expert'?expertAngles:demoGallery[id]),galleryLabels:media?.labels};});
// TES-118 leaves configurations open. This review-only SKU uses existing catalog prices.
const bundleItems=['bio-life','more-life'].map(id=>({product:singleProducts.find(item=>item.id===id),quantity:1}));
const nutritionDuo={
 id:'nutrition-duo',name:'Набор BioLife + MoreLife',category:'bundles',
 description:'По одной упаковке BioLife и MoreLife. Пример состава и цены.',
 price:bundleItems.reduce((sum,{product,quantity})=>sum+product.price*quantity,0),
 image:bundleImage,gallery:[bundleImage],galleryLabels:['Состав набора'],items:bundleItems,
};
const pulseTopUp={...singleProducts.find(product=>product.id==='pulse'),id:'pulse-topup',name:'Пополнение счёта Virena Pulse',price:0};
export const products=[...singleProducts,nutritionDuo,pulseTopUp];
// Training remains in the internal demo catalogue, outside the public marketplace.
const storefrontProducts=products.filter(product=>!['training','pulse-topup'].includes(product.id));
const readRoute=()=>{const q=new URLSearchParams(location.search);return {product:q.get('product')||'',category:q.get('category')||'all',query:q.get('q')||''};};
export const hrefFor=(product='',category='all',query='')=>{const u=new URL(location.href);u.searchParams.set('tab','store');u.searchParams.set('page','shop');for(const key of ['intent','screen','product','category','q','accountScenario','search','marketState','campaign'])u.searchParams.delete(key);if(product)u.searchParams.set('product',product);if(category!=='all')u.searchParams.set('category',category);if(query)u.searchParams.set('q',query);return u.pathname+u.search;};
function Artwork({product}){return product.image?<AssetImage asset={product.image} alt={product.name} />:<div className="store-art-pending"><span aria-hidden="true">{product.name}</span><small>Изображение скоро появится</small></div>;}
function flyToCart(button,source){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const target=[...document.querySelectorAll('.cab-cart-trigger,.store-mobile-nav [aria-label^="Открыть корзину"]')].find(el=>el.getClientRects().length&&el.getBoundingClientRect().top>=0)
  ||document.querySelector('.store-mobile-nav [aria-label^="Открыть корзину"]');
 const art=source?.querySelector('img[data-visible=true],svg[data-visible=true],img,svg');
 if(!target||!art)return;
 const from=button.getBoundingClientRect(),to=target.getBoundingClientRect(),clone=art.cloneNode(true);
 if(!to.width||to.bottom<0||to.top>innerHeight)return;
 const startX=from.left+from.width/2-24,startY=from.top+from.height/2-24,endX=to.left+to.width/2-24-startX,endY=to.top+to.height/2-24-startY;
 clone.removeAttribute('class');clone.removeAttribute('id');clone.setAttribute('aria-hidden','true');clone.setAttribute('alt','');
 Object.assign(clone.style,{position:'fixed',left:startX+'px',top:startY+'px',width:'48px',height:'48px',zIndex:50,pointerEvents:'none',objectFit:'contain',background:'var(--lab-surface)',borderRadius:'12px'});
 document.body.append(clone);
 const motion=clone.animate([{transform:'scale(.85)'},{transform:`translate(${endX*.5}px,${endY*.5-48}px) scale(.8)`},{transform:`translate(${endX}px,${endY}px) scale(.4)`,opacity:0}],{duration:600,easing:'ease-in-out'});
 motion.finished.then(()=>target.animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:180})).catch(()=>{}).finally(()=>clone.remove());
}
function ProductAction({Shared,db,inCart,onAdd,onOpenCart,productName,textAction=false,disabled=false,source,fail=false,onFeedback,labelOverride}){
 const [pending,setPending]=useState(false);
 const submitting=useRef(false);
 const iconOnly=productName&&!textAction;
 const label=inCart?'В корзине':labelOverride||'В корзину';
 return <Shared.Button
  group={db.components.find(c=>c.name===(iconOnly?'Boris / Icon button':'Boris / Button'))}
  choice={{Tone:inCart?'Soft':'Primary',Size:'48'}}
  fixed={!!iconOnly}
  icon={iconOnly?db.components.find(c=>c.name==='Plus')?.id:undefined}
  iconContent={iconOnly&&inCart?<span className="cab-solar-icon" aria-hidden="true" style={{maskImage:`url("${cartIcon}")`,WebkitMaskImage:`url("${cartIcon}")`}}/>:undefined}
  label={label} loading={pending} disabled={disabled}
  ariaLabel={productName?`${label}: ${productName}`:label}
  onClick={async e=>{
   e.stopPropagation();
   if(e.detail>1||submitting.current)return;
   if(inCart){onOpenCart?.();return;}
   if(fail){onFeedback?.('Не удалось добавить товар. Попробуйте ещё раз.');return;}
   const button=e.currentTarget;
   const root=source?.current||button.closest('.store-product')||button.closest('.store-detail');
   submitting.current=true;setPending(true);
   try{
    if(await onAdd()===false)throw new Error();
    flyToCart(button,root);
    onFeedback?.((productName||'Товар')+' в корзине');
   }catch{onFeedback?.('Не удалось добавить товар. Попробуйте ещё раз.');}
   finally{submitting.current=false;setPending(false);}
  }}
 />;
}

function ProductPurchase({Shared,db,product,quantity=0,onAdd,onQuantity,onRemove,onOpenCart,blocked,textAction=true,source,fail,onFeedback,labelOverride}){
 const [quantityPending,setQuantityPending]=useState(false);
 const root=useRef(null),restoreFocus=useRef(false);
 const inCart=quantity>0;
 useLayoutEffect(()=>{
  if(!inCart&&!quantityPending&&restoreFocus.current){restoreFocus.current=false;root.current?.querySelector('button')?.focus();}
 },[inCart,quantityPending]);
 return <div ref={root} className="store-purchase-area profile" data-in-cart={inCart}>
  {inCart&&product.id!=='a-scan'&&onQuantity?<QuantityControl Shared={Shared} db={db} label={`Количество ${product.name}`} value={quantity} increaseDisabled={blocked} onChange={value=>onQuantity(product.id,value)} onPendingChange={setQuantityPending} onRemove={shouldRestoreFocus=>{
   restoreFocus.current=shouldRestoreFocus;
   onRemove?.(product.id);
  }}/>:<ProductAction Shared={Shared} db={db} productName={product.name} textAction={textAction} disabled={blocked} inCart={inCart} source={source} fail={fail} onFeedback={onFeedback} labelOverride={labelOverride} onAdd={()=>onAdd?.(product.id,1)} onOpenCart={onOpenCart}/>}
 </div>;
}

const expertSpecifications = [
 ['Формат', 'Стационарный прибор'],
 ['Назначение', 'Подбор программы'],
 ['Связь с другими приборами', 'Balance получает программу от Expert'],
];

function ProductDetails({product,Shared,db,guest,blocked,signIn,scenario,reviews,eligible,reviewRequest}){
 const productId=product.id;
 const {body,specifications=productId==='expert'?expertSpecifications:[]}=productDescriptions[productId]||{};
 const paragraphs=body?.trim().split(/\n\s*\n/)||[];
 const [tab,setTab]=useState(paragraphs.length?'description':specifications.length?'specs':'reviews'),[all,setAll]=useState(false);
 const [mobile,setMobile]=useState(()=>matchMedia('(max-width:767px)').matches);
 const root=useRef(null);
 useEffect(()=>{
  const media=matchMedia('(max-width:767px)'),update=()=>setMobile(media.matches);
  media.addEventListener('change',update);
  return()=>media.removeEventListener('change',update);
 },[]);
 useEffect(()=>{
  if(!reviewRequest)return;
  setTab('reviews');
  requestAnimationFrame(()=>root.current?.querySelector('[data-section="reviews"]')?.scrollIntoView({block:'start'}));
 },[reviewRequest]);
 const items=[
  paragraphs.length>0&&{value:'description',label:'Описание',content:paragraphs.map((paragraph,index)=><p key={index}>{paragraph}</p>)},
  specifications.length>0&&{value:'specs',label:'Характеристики',content:<><dl>{(all?specifications:specifications.slice(0,10)).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{specifications.length>10&&<CabinetButton Shared={Shared} db={db} size="40" label={all?'Свернуть':'Показать все'} onClick={()=>setAll(!all)}/>}</>},
  {value:'reviews',label:`Отзывы (${reviews.length})`,content:<ProductReviews {...{guest,blocked,signIn,scenario,reviews,eligible}} product={productId}/>},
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
 pulse:['Персональные программы','Запись программы на Balance','Пополнение счёта в магазине'],
};
const pairings={expert:['balance','mini-balance','beauty'],'bio-life':['more-life','neuro-life','deep-sleep'],balance:['expert','mini-balance'],'a-scan':['deep-sleep','bio-life'],pulse:['expert','balance']};
function ProductPage({Shared,db,product,heading,follow,categoryLabel,guest,blocked,orders,isPartner,scenario,onAdd,onQuantity,onRemove,onOpenCart,onPulseTopUp,signIn,quantity,saved,onWish,related}){
 const [sticky,setSticky]=useState(false),[reviewRequest,setReviewRequest]=useState(0),[pulseOpen,setPulseOpen]=useState(false),[message,setMessage]=useState(''),[delivery,setDelivery]=useState(false);
 const purchase=useRef(null),gallery=useRef(null);
 const digital=product.category==='online',pulse=product.id==='pulse',ascan=product.id==='a-scan';
 const unavailable=(!digital&&scenario==='unavailable'),withdrawn=scenario==='withdrawn',loading=scenario==='loading';
 const reviews=reviewsFor(scenario);
 const terms=ascan?ascanTerms({guest,scenario,orders}):{};
 const eligible=!guest&&(scenario==='reviews-eligible'||orders.some(order=>(digital?['paid','delivered','completed'].includes(order.status):['delivered','completed'].includes(order.status)||(order.status==='paid'&&order.delivery?.deliveredAt))&&order.items?.some(item=>item.productId===product.id)));
 const disabled=blocked||unavailable||terms.disabled;
 const price=pulse||terms.renewal?'':priceLabel(product);
 useEffect(()=>{
  const node=purchase.current;if(!node||withdrawn||loading)return;
  const parent=node.closest('.cab-main');
  const observe=new IntersectionObserver(([entry])=>setSticky(!entry.isIntersecting&&entry.boundingClientRect.bottom<=(entry.rootBounds?.top??0)),{root:parent});
  observe.observe(node);return()=>observe.disconnect();
 },[withdrawn,loading]);
 const share=async()=>{
  try{
   const url=new URL(hrefFor(product.id,product.category,''),location.href);
   url.searchParams.delete('visitor');url.searchParams.delete('ref');
   if(isPartner)url.searchParams.set('ref',profileInitialData.personal.partnerId);
   await navigator.clipboard.writeText(url.href);setMessage('Ссылка скопирована');
  }catch{setMessage('Не удалось скопировать ссылку');}
 };
 const buy=<ProductPurchase {...{Shared,db,product,quantity,onAdd,onQuantity,onRemove,onOpenCart}} blocked={disabled} labelOverride={terms.renewal?'Продлить подписку':undefined} source={gallery} fail={scenario==='add-error'} onFeedback={setMessage}/>;
 const controls=pulse?<PulsePurchase {...{Shared,db,blocked,onPulseTopUp}} partner={isPartner} open={pulseOpen} onClose={()=>setPulseOpen(false)} onOpen={()=>setPulseOpen(true)}/>:buy;
 return <div className="store-product-page">
  <nav className="store-breadcrumb" aria-label="Хлебные крошки"><a href={hrefFor('','all','')} onClick={event=>follow(event,'','all')}>Главная</a><Arrow/><a href={hrefFor('',product.category,'')} onClick={event=>follow(event,'',product.category)}>{categoryLabel}</a><Arrow/><span aria-current="page">{product.name}</span></nav>
  {loading?<div className="store-detail store-detail-loading" role="status" aria-busy="true"><span>Загружается товар</span><div/><div/></div>:<>
  {sticky&&!withdrawn&&<div className="store-product-sticky" aria-label="Покупка при прокрутке"><div className="store-sticky-identity"><AssetImage asset={product.image} alt=""/><strong>{product.name}</strong></div>{price&&<span>{price}</span>}{pulse?<CabinetButton Shared={Shared} db={db} label="Пополнить счёт" tone="Primary" disabled={blocked} onClick={()=>setPulseOpen(true)}/>:buy}</div>}
  <div className="store-detail">
   <div ref={gallery}><ProductGallery key={product.id} {...{product,Shared,db,saved,onWish,scenario}}/></div>
   <section className="store-detail-copy"><span className="store-eyebrow">{product.category==='devices'?'Прибор':product.category==='nutrition'?'БАД':categoryLabel}</span><h1 ref={heading} tabIndex={-1}>{product.name}</h1>
    {withdrawn?<p className="store-lead">Товар больше не продаётся</p>:<>
     {reviews.length>0&&<button type="button" className="store-rating-link" onClick={()=>setReviewRequest(n=>n+1)}><RatingStars rating={averageRating(reviews)}/> {averageRating(reviews).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1})} · {reviews.length} {reviews.length===1?'отзыв':'отзыва'}</button>}
     <p className="store-lead">{product.description}</p>
     {price&&<div className="store-product-price-block"><strong>{price}</strong>{ascan&&!terms.text&&<small>за первый год</small>}{isPartner&&product.points!=null&&<small>{product.points} баллов</small>}</div>}
     {terms.text&&<p>{terms.text}</p>}{terms.reason&&<p>{terms.reason}</p>}
     <div className="store-primary-purchase" ref={purchase}>{controls}</div>
     <div className="store-purchase-links">{!digital&&<><span>{unavailable?'Нет в наличии':'В наличии'}</span><button type="button" onClick={()=>setDelivery(true)}>Доставка и оплата</button></>}<button type="button" onClick={share}>Поделиться</button></div>
    </>}
   </section>
  </div>
  {!withdrawn&&productBenefits[product.id]&&<ul className="store-product-benefits" aria-label="Ключевые преимущества">{productBenefits[product.id].map(text=><li key={text}><Shared.Icon name="Auth / Icon / Success"/><span>{text}</span></li>)}</ul>}
  {!withdrawn&&<ProductDetails {...{product,Shared,db,guest,blocked,signIn,scenario,reviews,eligible,reviewRequest}}/>}
  {related}
  </>}
  {delivery&&<ProductDialog Shared={Shared} db={db} title="Доставка и оплата" onClose={()=>setDelivery(false)}><p>Доступные способы и стоимость доставки зависят от адреса. Их можно проверить при оформлении заказа.</p></ProductDialog>}
  {message&&<p className="auth-toast store-product-feedback" role="status">{message}</p>}
 </div>;
}

export default function Storefront({Shared,db,onCountChange,onAdd,onQuantity,onRemove,cartLines=[],referralWelcome,navigate:goToPage,storeGuest=false,onWishlistSignIn,blocked=false,memberState,isPartner=false,orders=[],onPulseTopUp,intent}){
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
 const [route,setRoute]=useState(readRoute),[query,setQuery]=useState(()=>readRoute().query);const heading=useRef(null),moved=useRef(false),skeletonRoot=useRef(null);
 usePageSkeleton(skeletonRoot,route.product,{initial:false});
 useEffect(()=>{const back=()=>{const next=readRoute();setRoute(next);setQuery(next.query);moved.current=true;};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);},[]);
 useEffect(()=>{if(moved.current){heading.current?.focus({preventScroll:true});heading.current?.closest('.cab-main')?.scrollTo(0,0);}},[route.product]);
 const navigate=(product='',category=route.category,q=query)=>{history.pushState({},'',hrefFor(product,category,q));moved.current=true;setRoute({product,category,query:q});setQuery(q);};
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
 const selectedCategory=route.category==='all'?filter:route.category;
 const selected=storefrontProducts.find(p=>p.id===route.product);
 const searchResult=lookup(storefrontProducts,query), visible=searchResult.items.filter(p=>selectedCategory==='all'||selectedCategory===p.category);
 const department=departments[route.category],scenario=new URLSearchParams(location.search).get('marketState');
 const [retry,setRetry]=useState(false);
 const missingCategory=!categories.some(([key])=>key===route.category);
 const errorState=missingCategory||!retry&&['loading','error','empty','offline'].includes(scenario);
 useEffect(()=>{onCountChange?.(route.product||errorState?null:visible.length);},[route.product,errorState,visible.length,onCountChange]);
 const cartQuantity=id=>cartLines.find(line=>line.productId===id)?.quantity??0;
 const selectedQuantity=selected?cartQuantity(selected.id):0;
 const openCart=()=>goToPage?.('cart');
 const cartCount=cartLines.reduce((sum,line)=>sum+line.quantity,0);
 const tabItems=categories.map(([value,label])=>({value,label,count:errorState?undefined:searchResult.items.filter(p=>value==='all'||p.category===value).length}));
 const card=(product,compact=false)=><ProductCard key={product.id} {...{Shared,db,product,compact,blocked,onAdd,onQuantity,onRemove}} saved={!storeGuest&&wishes.ids.includes(product.id)} onWish={()=>toggleWish(product)} onOpenCart={openCart} quantity={cartQuantity(product.id)} href={hrefFor(product.id,route.category,query)} onClick={e=>follow(e,product.id)}/>;
 const notice=blocked?'Покупки недоступны':storeGuest?'':memberState==='frozen'?'Ячейка заморожена':memberState==='grace'?'Льготное окно':scenario==='unpaid'?'Есть неоплаченный заказ':scenario==='expiring'?'Активность заканчивается':memberState==='newcomer'?'До окончания срока активации 7 дней':'';
 const bestsellers=<section className="market-home-block"><h2>Бестселлеры</h2><div className="market-featured">{['expert','bio-life','balance','a-scan','beauty'].map(id=>card(products.find(p=>p.id===id),true))}</div></section>;
 const banners=<CategoryBanners current={department&&!query?route.category:null} onSelect={key=>navigate('',key,'')}/>;
 return <div data-department={!query?route.category:undefined} ref={skeletonRoot} className="store store-embedded"><div className="store-main" key={route.product||'catalog'}>
 {route.product?selected?<ProductPage {...{Shared,db,heading,follow,blocked,orders,isPartner,onAdd,onQuantity,onRemove,onPulseTopUp}}
   key={selected.id} product={selected} categoryLabel={categories.find(([id])=>id===selected.category)?.[1]} guest={storeGuest} signIn={onWishlistSignIn} scenario={scenario} quantity={selectedQuantity}
   saved={!storeGuest&&wishes.ids.includes(selected.id)} onWish={()=>toggleWish(selected)} onOpenCart={openCart}
   related={(pairings[selected.id]||scenario==='withdrawn')&&<section className="store-related profile"><h2>{scenario==='withdrawn'?'Товары категории':'С этим чаще всего покупают'}</h2><div className="store-related-grid">{(pairings[selected.id]||storefrontProducts.filter(p=>p.category===selected.category&&p.id!==selected.id).map(p=>p.id)).map(id=>storefrontProducts.find(p=>p.id===id)).filter(Boolean).sort((a,b)=>Number(!!cartQuantity(a.id))-Number(!!cartQuantity(b.id))).slice(0,8).map(p=>card(p,true))}</div></section>}/>:<EmptyState as="section" className="store-empty" illustration="shop" title="Продукт не найден" titleAs="h1" headingProps={{ref:heading,tabIndex:-1}} description="Возможно, ссылка устарела. Выберите продукт в каталоге."><Button tone="Primary" label="В каталог" onClick={()=>navigate('','all','')}/></EmptyState>:<>
 {!department&&!query&&notice&&<BannerCard kind="marketplace" title={notice} action={<button onClick={()=>goToPage?.(blocked?'support':scenario==='unpaid'?'account-orders':'overview')}>{blocked?'Поддержка':scenario==='unpaid'?'Мои покупки':'Подробнее'}</button>}/>}
 {!department&&!query&&!errorState&&<>{bestsellers}{banners}</>}
 {!query&&!errorState&&<CategoryPromo key={route.category} category={route.category}/>}
 {department&&!query&&<>{banners}<header><h1>{department[0]}</h1><p>{department[1]}</p></header></>}
 {referralWelcome}
 <section ref={catalogRef} tabIndex={-1} className="store-catalog" aria-label="Каталог продуктов">{query&&<h1 className="market-results-heading">Результаты по запросу «{query}»</h1>}{(!department||query)&&<CatalogToolbar Shared={Shared} db={db} leading={!query&&<h1 ref={heading} tabIndex={-1} className="store-catalog-title">{query?'Результаты по запросу «'+query+'»':'Все продукты'}</h1>} expandSearch resetActive={!!query} onReset={()=>navigate('',route.category,'')} items={query&&!errorState?tabItems.filter(t=>t.count||t.value==='all'||t.value===selectedCategory):tabItems} value={selectedCategory} onChange={id=>{if(route.category!=='all')navigate('',id,query);setFilter(id);}} label="Категории" idPrefix="store-tab-" panelId="store-products" query={query} searchLabel="Найти продукт" onQueryChange={value=>{setQuery(value);history.replaceState({},'',hrefFor('',route.category,value));}}/>}
 <div id="store-products" role={department&&!query?undefined:"tabpanel"} aria-labelledby={department&&!query?undefined:'store-tab-'+selectedCategory}>{query&&!errorState&&<p>Найдено: {visible.length}{searchResult.similar?' · Показаны похожие товары':''}</p>}{errorState?<div className="store-empty" role="status"><h2>{missingCategory?'Категория не найдена':{loading:'Загрузка товаров…',error:query?'Поиск временно не работает':'Не удалось загрузить товары',offline:'Нет соединения',empty:'Товары скоро появятся'}[scenario]}</h2>{(missingCategory||scenario==='empty')?<>{banners}<a href={hrefFor('','all','')}>На главную</a></>:scenario==='loading'?<div className="market-skeleton" aria-hidden="true"><i/><i/><i/></div>:<button onClick={()=>setRetry(true)}>Обновить</button>}</div>:visible.length?<div className="store-grid">{visible.map(product=><ProductCard saved={!storeGuest&&wishes.ids.includes(product.id)} onWish={()=>toggleWish(product)} blocked={blocked} textAction={mobileCards} key={product.id} product={product} Shared={Shared} db={db} onAdd={onAdd} onOpenCart={openCart} onQuantity={onQuantity} onRemove={onRemove} quantity={cartQuantity(product.id)} href={hrefFor(product.id,route.category,query)} onClick={e=>follow(e,product.id)}/>)}</div>:<EmptyState className="store-empty" illustration="search" title={selectedCategory!=='all'?'В категории ничего не нашлось':'По запросу «'+query+'» ничего не нашлось'}>{selectedCategory!=='all'&&searchResult.items.length>0&&<button onClick={()=>{setFilter('all');navigate('','all',query);}}>Искать во всех категориях ({searchResult.items.length})</button>}{banners}{bestsellers}<p>Попробуйте другое название или выберите все продукты.</p><Button tone="Primary" label="Сбросить поиск" onClick={()=>{setFilter('all');navigate('','all','');}}/></EmptyState>}</div></section>
 {department&&!query&&!errorState&&<section className="market-category-copy"><h2>О категории</h2><p>{{devices:'Приборы Virena для персональных программ, ухода и отдыха.',nutrition:'Пептидно-аминокислотные комплексы Virena в порционных саше.',online:'Программы A-Scan и Virena Pulse доступны онлайн.'}[route.category]}</p></section>}
 </>}
 </div>
 <nav className="store-mobile-nav" aria-label="Навигация маркетплейса">
  <a href={hrefFor('','all','')} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate('','all','');}} aria-current={route.product?undefined:'page'}><span aria-hidden="true" style={{maskImage:`url("${route.product?shopIcon:selectedShopIcon}")`}}/>Каталог</a>
  <button type="button" onClick={openCart} aria-label={`Открыть корзину, товаров: ${cartCount}`}><span aria-hidden="true" style={{maskImage:`url("${cartIcon}")`}}/>{cartCount>0&&<b className="cab-cart-count" aria-hidden="true">{cartCount}</b>}Корзина</button>
  <button type="button" onClick={()=>goToPage?.('profile')}><span aria-hidden="true" style={{maskImage:`url("${profileIcon}")`}}/>Профиль</button>
 </nav><WishlistNotice notice={wishes.notice}/></div>;
}

const cardSurfaces={'nutrition-duo':'light',expert:'photo',balance:'light',beauty:'dark',water:'light','mini-balance':'dark','deep-sleep':'photo','bio-life':'light','more-life':'photo','neuro-life':'dark',pulse:'dark',training:'light','a-scan':'photo'};
export function ProductCard({product,href,onClick,onAdd,onOpenCart,quantity,Shared,db,textAction=false,compact=false,saved=false,onWish,blocked=false,availability,points,quantityControl,onUnlist,onQuantity,onRemove}){
 const surface=compact?'photo':cardSurfaces[product.id]||'photo';
 const render=surface==='photo'?null:productRenders[`./assets/marketplace-products/renders/${product.id}-${surface}.png`];
 const cover=render||(surface==='photo'?product.gallery[2]:product.gallery[0])||product.image;
 const coverIndex=product.gallery.indexOf(cover);
 const artwork=<AssetImage className={`store-gallery-layer ${render||product.items?'is-render':coverIndex>=2?'is-lifestyle':'is-studio'}`} asset={cover} alt={product.name} data-visible="true"/>;
 return <article data-surface={surface} className={'store-product store-category-'+product.category+(compact?' store-product-compact':'')+(cover?.fullBleed?' has-fullbleed-art':'')+(onUnlist?' is-withdrawn':'')}>
 {onWish&&<WishlistHeart {...{Shared,db,product}} selected={saved} onClick={onWish}/>}
 <a className="store-product-art" href={href} onClick={onClick} tabIndex={-1}>
 {product.id==='nutrition-duo'?<picture><source media="(min-width:701px)" srcSet={bundleCover}/>{artwork}</picture>:artwork}
 </a><div className="store-product-bottom"><div className="store-product-heading"><CategoryLabel category={product.category}/><h2>{href?<a className="store-product-link" href={href} onClick={onClick} aria-label={`Подробнее: ${product.name}`}>{product.name}</a>:product.name}</h2>{availability?<span className="store-wish-availability">{availability}</span>:product.description!=='Приборы Virena'&&<p>{product.description}</p>}{points&&<small className="store-wish-points">{points}</small>}</div><div className="store-product-purchase">{onUnlist?<span className="store-card-action"><CabinetButton {...{Shared,db}} label="Убрать" size="40" onClick={onUnlist}/></span>:<span className="store-product-price">{product.id==='pulse'?'':priceLabel(product)}</span>}{product.id==='pulse'&&href?<a className="store-feature-link" href={href} onClick={onClick}>Пополнить счёт</a>:quantityControl?<span className="store-card-action">{quantityControl}</span>:onAdd&&<div className="store-card-action" data-cart-action="true"><ProductPurchase {...{Shared,db,product,onAdd,onOpenCart,onQuantity,onRemove,quantity,textAction}} blocked={blocked||!!availability}/></div>}</div></div></article>;
}
function ProductGallery({product,Shared,db,saved,onWish,scenario}){
 const [{requested,view},setSelection]=useState({requested:0,view:0});
 const swipeStart=useRef(null);
 const pinchStart=useRef(null);
 const [full,setFull]=useState(false),[zoom,setZoom]=useState(1),[video,setVideo]=useState(false);
 const distance=touches=>Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
 const close=()=>{setFull(false);setZoom(1);};
 const buttons=useRef([]),loaded=useRef(new Set());
 const select=next=>{
  setVideo(false);setZoom(1);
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
 const key=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?count-1:(requested+(e.key==='ArrowRight'?1:count-1))%count;select(next);buttons.current[next]?.focus();};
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
 return <div className="store-expert-gallery profile"><div className="store-detail-art store-detail-generated" onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchCancel={()=>{swipeStart.current=null;}}>{gallery.map((asset,i)=><AssetImage key={i} asset={asset} className={`store-gallery-layer ${order[i]<2&&!product.items?'is-studio':'is-lifestyle'}`} data-visible={view===i} alt={view===i?`${product.name} — ${labels[i]}`:''} aria-hidden={view!==i} loading={i===0?'eager':'lazy'} onLoad={()=>onLoad(i)}/>)}<button type="button" className="store-gallery-open" aria-label="Открыть фото на весь экран" onMouseMove={event=>{const rect=event.currentTarget.getBoundingClientRect();event.currentTarget.parentNode.style.setProperty('--zoom-origin',`${event.clientX-rect.left}px ${event.clientY-rect.top}px`);}} onClick={()=>setFull(true)}/><WishlistHeart {...{Shared,db,product}} selected={saved} onClick={onWish}/>{count>1&&<div className="store-gallery-controls">{[-1,1].map(direction=><Shared.Button key={direction} group={db.components.find(c=>c.name==='Boris / Icon button')} choice={{Tone:'Soft',Size:'48'}} ariaLabel={direction<0?'Предыдущее фото':'Следующее фото'} label={direction<0?'Предыдущее фото':'Следующее фото'} iconContent={<span className={direction<0?'store-gallery-arrow is-prev':'store-gallery-arrow'} aria-hidden="true" dangerouslySetInnerHTML={{__html:chevron.replaceAll('stroke="black"','stroke="currentColor"')}}/>} onClick={()=>select((requested+direction+count)%count)}/>)}</div>}<span className="store-gallery-status" role="status" aria-live="polite">{`${view+1} из ${count}: ${labels[view]}`}</span></div>{count>1&&<div className="store-thumbnails" role="group" aria-label={`Ракурсы ${product.name}`} onKeyDown={key}>{gallery.map((asset,i)=><button type="button" key={i} ref={el=>{buttons.current[i]=el;}} aria-label={labels[i]} aria-pressed={view===i} onClick={()=>select(i)}><AssetImage asset={asset} alt=""/></button>)}{scenario==='video-error'&&<button type="button" aria-label="Воспроизвести видео" onClick={()=>setVideo(true)}>▶</button>}</div>}{video&&<p role="alert">Видео недоступно</p>}
 {full&&<ProductDialog Shared={Shared} db={db} className="store-gallery-full" title={product.name+' · фото'} onClose={close} footer={<>
  <CabinetButton Shared={Shared} db={db} label="Предыдущее фото" size="40" onClick={()=>select((requested-1+count)%count)}/><CabinetButton Shared={Shared} db={db} label="Следующее фото" size="40" onClick={()=>select((requested+1)%count)}/>
 </>}>
  <div className="store-gallery-viewer" tabIndex={0} onKeyDown={key} onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchMove={event=>{if(pinchStart.current&&event.touches.length===2)setZoom(Math.max(1,Math.min(4,pinchStart.current.zoom*distance(event.touches)/pinchStart.current.distance)));}}>
   <AssetImage asset={gallery[requested]} alt={product.name+' — '+labels[requested]} style={{transform:`scale(${zoom})`}}/>
  </div>
 </ProductDialog>}</div>;
}
