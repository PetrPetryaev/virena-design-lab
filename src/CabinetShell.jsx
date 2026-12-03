import {zoneLabel} from './userTime.js';
import {calendarScenarios,newsScenarios,offersScenarios,ordersScenarios,invitationsScenarios,participantsScenarios,treeScenarios,profileScenarios,overviewScenarios,readCabinetScenario} from './cabinet/scenarios.js';
import usePageSkeleton from './usePageSkeleton.js';
import {isMarketplacePage,isStoreAccountPage,readStoreAccountScenario,storeAccountPages} from './commerceRoutes.js';
import {WishlistIcon} from './WishlistControls.jsx';
import StoreAccount from './StoreAccount.jsx';
import {useProfileSession,updateProfileSession,resetProfileSession} from './cabinet/components/profileSession.js';
import './marketplace.css';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import {memberStates,normalizeMember,currentPackage} from './cabinet/components/memberStates.js';
import {createPortal} from 'react-dom';
import React,{useState,useEffect,useLayoutEffect,useRef,useCallback,useMemo} from 'react';
import logo from './assets/virena-logo.svg';
import globeIcon from './assets/profile-icons/global.svg?raw';
import mark from './assets/virena-mark.svg';
import chevronSource from './assets/navigation/alt-arrow-right-linear.svg?raw';
const compactChevron=chevronSource.replace('<svg ', '<svg aria-hidden="true" ').replace('<path ', '<path vector-effect="non-scaling-stroke" ').replace('stroke="black"','stroke="currentColor"');
import './cabinet.css';
import './cabinet-overview-shell.css';
import './store-iteration.css';
import StoreInvitation from './StoreInvitation.jsx';
import {storeReferrer,rememberStoreInvite} from './storeReferral.js';
import Storefront,{products} from './Storefront.jsx';
import Cart from './cabinet/components/Cart.jsx';
import CabinetDialog from './cabinet/components/CabinetDialog.jsx';
import Checkout from './cabinet/components/Checkout.jsx';
import CheckoutComparison from './cabinet/components/CheckoutComparison.jsx';
import {changeQuantity,emptyCheckout,createDemoOrder,profileDelivery,orderCell} from './cabinet/components/commerceData.js';
import {createTriangleOrders,ownedOrderCells,triangleProducts} from './cabinet/components/commerceData.js';
import {completeTrianglePurchase,getTriangleCells} from './cabinet/components/triangleCells.js';
import Profile from './cabinet/components/Profile.jsx';
import Triangle from './cabinet/components/Triangle.jsx';
import {useTriangleCells} from './cabinet/components/triangleCells.js';
import {partnerPackages} from './cabinet/components/packageData.js';
import ProfileMenu from './cabinet/components/ProfileMenu.jsx';
import EmptyIllustration from './cabinet/components/EmptyIllustration.jsx';
import Invitations from './cabinet/components/Invitations.jsx';
import Finance from './cabinet/components/Finance.jsx';
import KnowledgePage from './cabinet/KnowledgePage.jsx';
import SupportPage from './cabinet/SupportPage.jsx';
import LearningPage from './cabinet/LearningPage.jsx';
import CalendarPage from './cabinet/CalendarPage.jsx';
import Orders from './cabinet/components/Orders.jsx';
import {ordersFor,readSessionOrders,isOrderRemoved} from './cabinet/components/ordersData.js';
import FinanceDesignGallery from './cabinet/components/FinanceDesignGallery.jsx';
import {financeScenarios,makeFinanceSession} from './cabinet/components/financeData.js';
import {initialInvitationView} from './cabinet/components/invitationsData.js';
import Participants from './cabinet/components/Participants.jsx';
import GenealogyWorkspace from './cabinet/components/GenealogyWorkspace.jsx';
import TreeDirections from './cabinet/components/TreeDirections.jsx';
import Offers from './cabinet/components/Offers.jsx';
import {getOffers} from './cabinet/components/offersData.js';
import {profileInitialData} from './cabinet/components/profileData.js';
import {genealogyCells} from './cabinet/components/genealogyData.js';
import {useOffersAccount} from './cabinet/components/useOffersAccount.js';
import {useLocale,setLocale} from './i18n.js';
import ruFlag from 'flag-icons/flags/4x3/ru.svg';
import enFlag from 'flag-icons/flags/4x3/gb.svg';
import LocationsPage from './cabinet/LocationsPage.jsx';
import VideoLibrary from './cabinet/VideoLibrary.jsx';
import News from './cabinet/components/News.jsx';
import {newsItems} from './cabinet/components/newsData.jsx';
import CabinetDestination from './cabinet/components/CabinetDestination.jsx';
import Overview,{profilePhoto,profileInitials,newcomerDemo} from './cabinet/components/Overview.jsx';

function LocalClock(){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{
  const timer=setInterval(()=>setNow(new Date()),1000);
  return ()=>clearInterval(timer);
 },[]);
 return <span className="cab-clock">Время: {now.toTimeString().slice(0,8)} ({zoneLabel(now)})</span>;
}

const solarAssets=import.meta.glob('./assets/navigation/*.svg',{eager:true,query:'?url',import:'default'});
// Navigation shape follows the approved sidebar; labels follow the current BC map.
const pages={
 ...Object.fromEntries(storeAccountPages.map(({key,label,icon})=>[key,[label,icon,'']])),
 overview:['Обзор','Home','Главная кабинета: состояние участника, важные действия и сводка бизнеса.'],
 participants:['Участники','Users','Список участников и подробная информация о структуре.'],
 triangle:['Треугольник','Branch','Мои ячейки'],
 genealogy:['Бинарное дерево','Branch','Дерево структуры, поиск и размещение новых участников.'],
 invitations:['Личные приглашения','plane-3-linear','Приглашённые участники, их этапы и те, кому нужно уделить внимание.'],
 finances:['Финансы','wallet','Начисления, история операций и заявки на вывод.'],
 orders:['Мои покупки','bag-linear','Ваши заказы, оплата, доставка и документы.'],
 shop:['Каталог','shop','Продукты, активность и оформление покупки.'],
 learning:['Обучение','book','Курсы, уроки и результаты обучения.'],
 news:['Новости','notebook-2','Новости компании и продуктов.'],
 offers:['Акции','tag','Действующие предложения и условия участия.'],
 calendar:['Календарь','calendar','Мероприятия и напоминания.'],
 materials:['Презентация','presentation-graph','Слайды, видео, сертификаты и печатные материалы.'],
 locations:['Шоу-румы','map-point','Точки на карте, контакты и часы работы.'],
 knowledge:['База знаний','library','Статьи о продуктах и ответы на вопросы.'],
 profile:['Мой профиль','user-circle','Личные данные, контакты и настройки профиля.'],
 security:['Безопасность','shield','Пароль для входа, финансовый пароль и способы входа.'],
 details:['Реквизиты','document','Реквизиты для выплат.'],
 settings:['Настройки','settings','Язык, тема, уведомления и приватность.'],
 notifications:['Уведомления','Invite','Все уведомления и настройка каналов связи.'],
 checkout:['Оформление заказа','cart','Данные заказа и оплата.'],
 confirmation:['Заказ оформлен','cart','Результат оформления.'],
 cart:['Корзина','cart','Товары и активность, оформление заказа.'],
 support:['Поддержка','chat-round-dots','Обращения в службу поддержки.']
};
const resourcePages={triangle:Triangle,knowledge:KnowledgePage,support:SupportPage,learning:LearningPage,calendar:CalendarPage};
function readCalendarScenario(){
 const value=new URLSearchParams(location.search).get('calendarScenario');
 return Object.hasOwn(calendarScenarios,value)?value:'ready';
}

const moreSections=['news','calendar','materials','locations','knowledge'];
const activeNavIcons={overview:'home-bold',participants:'users-group-two-rounded-bold',genealogy:'git-branch-selected',invitations:'plane-3-bold',finances:'wallet-bold',shop:'shop-bold',learning:'book-bold',news:'notebook-2-bold',offers:'tag-bold',calendar:'calendar-bold',materials:'presentation-graph-bold',locations:'map-point-bold',knowledge:'library-bold',support:'chat-round-dots-bold'};
const profilePages={profile:'personal',security:'security',details:'requisites',settings:'settings'};
const profileTabs=['personal','contacts','security','requisites','successor','settings'];
const paymentOutcomes=['payment-paid','payment-pending','payment-failed'];
const commerceFixtureProducts={
 'bundle-cart':['nutrition-duo'],
 empty:[],single:['expert'],physical:['expert'],digital:['pulse','a-scan'],
 loading:['expert'],error:['expert'],'submit-error':['a-scan'],'fulfillment-error':['expert'],
 'payment-ready':['a-scan'],'payment-balance':['a-scan'],'payment-balance-insufficient':['a-scan'],
 'payment-saved-card':['a-scan'],'payment-failed':['a-scan'],'payment-pending':['a-scan'],'payment-paid':['a-scan'],
 'recipient-ready':['a-scan'],'cells-two':['expert'],'cells-three':['expert'],
 'guest-code':['a-scan'],'guest-email':['a-scan'],'guest-deleted':['a-scan'],
 'recipient-missing':['expert'],'recipient-unverified':['expert'],'recipient-blocked':['expert'],'recipient-rate-limit':['expert'],
 'recipient-own':['expert'],'recipient-error':['expert'],
};
function commerceFixtureLines(scenario){
 const ids=scenario==='many'?products.filter(product=>product.id!=='training').map(product=>product.id):commerceFixtureProducts[scenario];
 return ids?.map(productId=>({productId,quantity:1}));
}
function useStoredCart(key, initial){
 const [entries,setEntries]=useState({});
 const first=useMemo(()=>{
  try {const saved=sessionStorage.getItem(key);return initial(saved===null?null:JSON.parse(saved));}
  catch{return initial(null);}
 },[key]);
 const value=Object.hasOwn(entries,key)?entries[key]:first;
 const setValue=update=>setEntries(previous=>{
  const current=Object.hasOwn(previous,key)?previous[key]:first;
  return {...previous,[key]:typeof update==='function'?update(current):update};
 });
 useEffect(()=>{try{sessionStorage.setItem(key,JSON.stringify(value));}catch{}},[key,value]);
 return [value,setValue];
}
const sessionOrderId=intent=>/^order:(\d+)$/.exec(intent)?.[1];
const readProfileTab=()=>{const q=new URLSearchParams(location.search);return profileTabs.includes(q.get('profileTab'))?q.get('profileTab'):(profilePages[q.get('page')]||'personal');};
const offerProducts = [...new Set(ordersFor().flatMap(order => order.items)
 .filter(item => item.productId && !item.returnedAt && !item.gift).map(item => item.productId))];
function readOffersScenario() {
 const value = new URLSearchParams(location.search).get('offersScenario');
 return Object.hasOwn(offersScenarios,value) ? value : 'ready';
}
function getNewsScenario(params) {
 const value=params.get('newsScenario');
 return Object.hasOwn(newsScenarios,value)?value:'ready';
}
export default function CabinetShell({Shared,db,dark,onTheme,onLogout,design,settingsTarget,marketplace=false,storeGuest=false,onStoreGuestChange,onAuth}){
 const root=useRef(null),drawer=useRef(null),menuButton=useRef(null),wasMobileOpen=useRef(false),pop=useRef(null),languageMenu=useRef(null);
 const [page,setPage]=useState(()=>{const key=new URLSearchParams(location.search).get('page');return key==='cart'?'shop':pages[key]?key:'overview'});
 const [checkoutStudy,setCheckoutStudy]=useState(()=>new URLSearchParams(location.search).get('checkoutStudy')==='1');
 const commerceParams=new URLSearchParams(location.search);
 const tri=useTriangleCells();
 const triangleHistory=commerceParams.has('triangleScenario');
 const scope=triangleHistory?':triangle:'+tri.scenario+(tri.run?':'+tri.run:''):'';
 const sessionOrdersKey='virena-checkout-orders'+scope;
 const cellScope=scope+(tri.active.isMain?'':':'+tri.active.id);
 const [accountScenario,setAccountScenario]=useState(()=>readStoreAccountScenario(page,commerceParams));
 const referringPartner=marketplace?storeReferrer(commerceParams):null;
 const incomingRef=commerceParams.get('ref');
 useEffect(()=>{if(incomingRef&&referringPartner)rememberStoreInvite(referringPartner.id);},[incomingRef,referringPartner]);
 const requestedCheckout=commerceParams.get('checkoutScenario');
 const fixture=commerceParams.get('commerceScenario');
 const reviewFixture=marketplace&&(fixture==='many'||Object.hasOwn(commerceFixtureProducts,fixture))?fixture:null;
 const checkoutEntry=page==='checkout'&&marketplace&&['recipient-ready','cells-two','cells-three','payment-paid'].includes(requestedCheckout)?requestedCheckout:null;
 const [ordersScenario,setOrdersScenario]=useState(()=>readCabinetScenario('ordersScenario',ordersScenarios));
 const [dismissClearedCart,setDismissClearedCart]=useState(false);
 const [clearCartOpen,setClearCartOpen]=useState(false),[cartOpen,setCartOpen]=useState(()=>new URLSearchParams(location.search).get('page')==='cart');
 useEffect(()=>{const url=new URL(location.href);if(url.searchParams.get('page')==='cart'&&!url.searchParams.has('commerceScenario')){url.searchParams.set('page','shop');url.searchParams.set('tab','store');history.replaceState({},'',url);acceptedUrl.current=url.href;}},[]);
 const [deliveryProfile,setDeliveryProfile]=useState(undefined);
 const freshCheckout=()=>emptyCheckout(storeGuest?null:deliveryProfile);
 const initialCheckout=()=>{
  const draft=freshCheckout();
  const resumeId=page==='checkout'&&!storeGuest&&/^resume-triangle:(\d+)$/.exec(commerceParams.get('intent')||'')?.[1];
  if(resumeId){
   try {
    const stored=readSessionOrders(sessionStorage.getItem(sessionOrdersKey)).find(order=>order.id===resumeId&&order.status==='awaiting'&&order.cellId===tri.active.id);
    if(stored?.triangleDraft)return {...stored.triangleDraft,step:'pay'};
   }catch{}
  }
  if(page==='checkout'&&!storeGuest&&/^pay-order:\d+$/.test(commerceParams.get('intent')||''))return {...draft,step:'pay',payment:'external',committedRecipient:orderCell()};
  if(!reviewFixture||page!=='checkout'||storeGuest)return draft;
  const stage=commerceParams.get('checkoutStage');
  if(stage==='card')return {...draft,step:'pay',committedRecipient:orderCell(),payment:reviewFixture==='payment-saved-card'?'saved-card':'external'};
  if(stage==='pickup')return {...draft,fulfillment:'showroom'};
  if(stage==='other')return {...draft,forOther:true,account:'VR-100081'};
  return draft;
 };
 const saveDeliveryProfile=({country,city,address,postalCode})=>{
  const location={country,city,address,postalCode};
  setDeliveryProfile(location);
  setCheckoutDraft(d=>d.regionEdited?d:{...d,...profileDelivery(location)});
 };
 const [cartLines,setCartLines]=useStoredCart('virena-checkout-cart'+cellScope,saved=>{
  if(reviewFixture)return commerceFixtureLines(reviewFixture);
  if(Array.isArray(saved)){
   const valid=saved.filter(line=>(products.some(product=>product.id===line?.productId)||['activity','pulse-top-up'].includes(line?.productId))&&Number.isSafeInteger(line.quantity)&&line.quantity>0);
   if(valid.length||!checkoutEntry)return valid;
  }
  if(tri.active.isMain&&tri.scenario==='no-triangle-free')return [{productId:'a-scan',quantity:1}];
  return checkoutEntry?[{productId:checkoutEntry==='payment-paid'?'a-scan':'expert',quantity:1}]:[];
 });
 const [triangle,setTriangle]=useStoredCart('virena-checkout-triangle'+cellScope,saved=>saved&&Array.isArray(saved.left)&&Array.isArray(saved.right)?saved:null);
 const [checkoutDraft,setCheckoutDraft]=useState(initialCheckout);
 const [commerceScenario,setCommerceScenario]=useState(()=>reviewFixture||(marketplace&&paymentOutcomes.includes(requestedCheckout)?requestedCheckout:checkoutEntry||'ready')),[sessionOrders,setSessionOrders]=useState(()=>{
  try{return readSessionOrders(sessionStorage.getItem(sessionOrdersKey));}catch{return [];}
 });
 const [commerceToast,setCommerceToast]=useState('');const commerceTimer=useRef(null),placingOrder=useRef(false);
 const notifyCommerce=message=>{clearTimeout(commerceTimer.current);setCommerceToast(message);commerceTimer.current=setTimeout(()=>setCommerceToast(''),3000);};
 useEffect(()=>()=>clearTimeout(commerceTimer.current),[]);
 const [cartAnimation,setCartAnimation]=useState(0);
 const cartCount=cartLines.reduce((n,l)=>n+l.quantity,0);
 const [badgeCount,setBadgeCount]=useState(cartCount),[badgeClosing,setBadgeClosing]=useState(false);
 useLayoutEffect(()=>{if(cartCount){setBadgeCount(cartCount);setBadgeClosing(false);return;}if(!badgeCount)return;setBadgeClosing(true);const timer=setTimeout(()=>{setBadgeCount(0);setBadgeClosing(false);},180);return()=>clearTimeout(timer);},[cartCount]);
 const addProduct=(id,quantity=1)=>{if(!products.some(p=>p.id===id)||!Number.isSafeInteger(quantity)||quantity<1)return;setCartLines(lines=>changeQuantity(lines,id,(lines.find(l=>l.productId===id)?.quantity||0)+quantity));setCartAnimation(n=>n+1);setCommerceScenario(value=>paymentOutcomes.includes(value)?value:'ready');};
 const onSetQuantity=(id,quantity)=>{setCartLines(lines=>changeQuantity(lines,id,quantity));setCommerceScenario(value=>paymentOutcomes.includes(value)?value:'ready');};
 const removeProduct=id=>{setCartLines(lines=>lines.filter(line=>line.productId!==id));setCommerceScenario(value=>paymentOutcomes.includes(value)?value:'ready');notifyCommerce('Товар удалён из корзины');};
 const payingOrderId=page==='checkout'?/^pay-order:(\d+)$/.exec(commerceParams.get('intent'))?.[1]:null;
 const existingPayment=payingOrderId&&sessionOrders.find(order=>order.id===payingOrderId);
 const unpaidOrder=payingOrderId&&!isOrderRemoved(payingOrderId)&&ordersFor('unpaid').find(order=>order.id===payingOrderId&&order.status==='awaiting');
 const resumedTriangleId=page==='checkout'?/^resume-triangle:(\d+)$/.exec(commerceParams.get('intent'))?.[1]:null;
 const resumedTriangleOrder=resumedTriangleId&&sessionOrders.find(order=>order.id===resumedTriangleId&&order.status==='awaiting'&&order.cellId===tri.active.id&&!isOrderRemoved(order.id));
 const resumedGroup=resumedTriangleOrder?sessionOrders.filter(order=>order.paymentGroupId===resumedTriangleOrder.paymentGroupId&&order.status==='awaiting'&&!isOrderRemoved(order.id)):[];
 const orderCartLines=order=>(order?.items||[]).map(({productId,quantity,unitCents})=>({
  productId,quantity,...(productId==='pulse-top-up'?{unitCents}:{}),
 }));
 const checkoutTriangle=resumedGroup.length===3?{
  left:orderCartLines(resumedGroup.find(order=>order.cellRole==='left')),
  right:orderCartLines(resumedGroup.find(order=>order.cellRole==='right')),
 }:resumedTriangleId?null:triangle;
 const checkoutLines=payingOrderId?orderCartLines(unpaidOrder):resumedTriangleId?orderCartLines(resumedGroup.length===3?resumedTriangleOrder:null):cartLines;
 const withTriangleOrders=order=>order?.paymentGroupId?{...order,triangleOrders:sessionOrders.filter(item=>item.paymentGroupId===order.paymentGroupId)}:order;
 const pendingTriangleOrder=sessionOrders.find(order=>order.status==='pending'&&order.paymentGroupId&&order.cellRole==='main'&&order.cellId===tri.active.id);
 const pendingCartOrder=withTriangleOrders(!reviewFixture&&(triangle&&pendingTriangleOrder||sessionOrders.find(order=>order.status==='pending'
  &&(order.cellId??orderCell().id)===tri.active.id&&!order.paymentGroupId
  &&(order.referringPartner?.id??null)===(referringPartner?.id??null)
  &&order.items.length===cartLines.length&&order.items.every(item=>cartLines.some(line=>line.productId===item.productId&&line.quantity===item.quantity)))));
 const triangleAwaiting=checkoutTriangle&&(resumedTriangleOrder||sessionOrders.find(order=>order.cellRole==='main'&&order.status==='awaiting'&&order.cellId===tri.active.id));
 const nextOrderId=()=>1+sessionOrders.reduce((max,order)=>Math.max(max,Number(order.id)),Date.now());
 const saveCheckoutOrders=orders=>{
  try{sessionStorage.setItem(sessionOrdersKey,JSON.stringify(orders));}catch{}
  setSessionOrders(orders);
 };
 const commitTriangleOrders=draft=>{
  if(!checkoutTriangle||!tri.active.isMain||![checkoutLines,checkoutTriangle.left,checkoutTriangle.right].every(lines=>lines.length))return false;
  if(pendingTriangleOrder){nav('confirmation','order:'+pendingTriangleOrder.id);return false;}
  const cells=ownedOrderCells('cells-three');
  const nextId=nextOrderId();
  const ids=cells.map((cell,index)=>sessionOrders.find(order=>triangleAwaiting&&order.paymentGroupId===triangleAwaiting.paymentGroupId&&order.cellId===cell.id)?.id??String(nextId+index));
  const orders=createTriangleOrders(checkoutLines,products,draft,checkoutTriangle,ids).map((order,index)=>{
   const {id,login,name}=index===0?tri.active:cells[index];
   return {...order,status:'awaiting',cellId:id,recipient:{id,login,name},...(index===0?{triangleDraft:draft}:{}),...(referringPartner?{referringPartner}:{})};
  });
  saveCheckoutOrders([...orders,...sessionOrders.filter(order=>!ids.includes(order.id))]);
 };
 const invalidateTriangleOrders=()=>{
  if(!triangleAwaiting)return;
  saveCheckoutOrders(sessionOrders.map(order=>order.paymentGroupId===triangleAwaiting.paymentGroupId?{...order,status:'unavailable',reason:'Одно из мест под основной ячейкой уже занято.'}:order));
 };
 const confirmFixturePayment=status=>{
  if(placingOrder.current||existingPayment||!checkoutLines.length||!['paid','pending'].includes(status))return;
  placingOrder.current=true;
  if(checkoutTriangle){
   const group=triangleAwaiting?sessionOrders.filter(order=>order.paymentGroupId===triangleAwaiting.paymentGroupId):[];
   if(group.length!==3){placingOrder.current=false;return;}
   const free=getTriangleCells().slots.slice(1).every(slot=>!slot.id&&!slot.unavailable);
   const lowers=group.filter(order=>order.cellRole!=='main').map(order=>({
    ...order.recipient,role:order.cellRole,state:order.items.some(item=>item.productId==='activity')?'partner':'client',
   }));
   if(!free||status==='paid'&&!completeTrianglePurchase(lowers)){
    invalidateTriangleOrders();
    placingOrder.current=false;
    setTriangle(null);
    setCheckoutDraft(freshCheckout());
    nav('cart');
    notifyCommerce('Треугольник сейчас собрать нельзя: одно из мест уже занято. Товары основной ячейки остались в корзине.');
    return;
   }
   const paidAt=new Date().toISOString();
   saveCheckoutOrders(sessionOrders.map(order=>order.paymentGroupId===triangleAwaiting.paymentGroupId?{...order,status,...(status==='paid'?{date:paidAt}:{})}:order));
   if(status==='paid'){
    const matchesCart=cartLines.length===checkoutLines.length&&cartLines.every(line=>checkoutLines.some(item=>
     item.productId===line.productId&&item.quantity===line.quantity&&item.unitCents===line.unitCents));
    if(matchesCart)setCartLines([]);
    setTriangle(null);
   }
   setCheckoutDraft(freshCheckout());
   nav('confirmation','order:'+triangleAwaiting.id);
   queueMicrotask(()=>{placingOrder.current=false;});
   return;
  }
  const nextId=nextOrderId();
  const order={...createDemoOrder(checkoutLines,triangleProducts(products),checkoutDraft,payingOrderId||String(nextId)),status,...(triangleHistory?{cellId:tri.active.id}:{}),...(referringPartner?{referringPartner}: {})};
  saveCheckoutOrders([order,...sessionOrders]);
  if(status==='paid'&&!payingOrderId)setCartLines([]);
  setCheckoutDraft(freshCheckout());
  nav('confirmation','order:'+order.id);
  queueMicrotask(()=>{placingOrder.current=false;});
 };
 const changeCommerceScenario=value=>{setCommerceScenario(value);setCheckoutDraft(freshCheckout());if(['empty','single','many','physical','digital','fulfillment-error','recipient-ready','cells-two','cells-three','guest-code','guest-email','guest-deleted','payment-ready','payment-failed','payment-pending','payment-paid','payment-balance','payment-balance-insufficient','payment-saved-card'].includes(value))setCartLines(value==='empty'?[]:(value==='many'?products.filter(p=>p.id!=='training'):(value==='digital'||value==='recipient-ready'||value.startsWith('payment-')||value.startsWith('guest-'))?products.filter(p=>p.category==='online'&&p.id!=='training'):products.filter(p=>p.id==='expert')).map(p=>({productId:p.id,quantity:1})));};
 const [financeHistoryCount,setFinanceHistoryCount]=useState(null);
 const [financeIdeas,setFinanceIdeas]=useState(()=>new URLSearchParams(location.search).has('financeIdeas'));
 const [financeView,setFinanceView]=useState(()=>new URLSearchParams(location.search).get('financeView')==='history'?'history':'overview');
 const [tip,setTip]=useState(null);
 const {photo:sessionPhoto}=useProfileSession();
 const defaultAvatarPhoto=commerceParams.get('avatar')==='empty'||commerceParams.get('member')==='newcomer'?'':profilePhoto;
 const avatarPhoto=sessionPhoto===undefined?defaultAvatarPhoto:sessionPhoto;
 const setAvatarPhoto=photo=>updateProfileSession({photo});
 const [profileTab,setProfileTab]=useState(readProfileTab),[profileScenario,setProfileScenario]=useState(()=>readCabinetScenario('profileScenario',profileScenarios));
 const leaveGuard=useRef(null),acceptedUrl=useRef(location.href);
 const registerGuard=useCallback(fn=>{leaveGuard.current=fn;},[]);
 const guarded=action=>leaveGuard.current?leaveGuard.current(action):action();
 const logout=()=>guarded(()=>{
  resetProfileSession();
  try{sessionStorage.removeItem(sessionOrdersKey);sessionStorage.removeItem('virena-read-news');}catch{}
  setReadNews([]);
  setSessionOrders([]);
  setLearningSession({complete:[],passed:false});
  setSupportSession([]);
  setPopup('');
  onLogout();
 });
 const changeProfileTab=useCallback(value=>{setProfileTab(value);const url=new URL(location.href);url.searchParams.set('profileTab',value);history.pushState({},'',url);acceptedUrl.current=url.href;},[]);
 useEffect(()=>{const listener=e=>{if(leaveGuard.current){e.preventDefault();leaveGuard.current(e.detail);}};window.addEventListener('virena:leave-cabinet',listener);return()=>window.removeEventListener('virena:leave-cabinet',listener);},[]);
 const [learningSession,setLearningSession]=useState(()=>{
  const params=new URLSearchParams(location.search);
  const count=params.get('page')==='learning'?params.get('learningCompleted'):null;
  return {complete:/^[1-3]$/.test(count)?Array.from({length:Number(count)},(_,i)=>i):[],passed:false};
 });
 const [supportSession,setSupportSession]=useState([]);
 const [catalogCount,setCatalogCount]=useState(products.length);
 const [overviewScenario,setOverviewScenario]=useState(()=>readCabinetScenario('overviewScenario',overviewScenarios));
 const [financeScenario,setFinanceScenario]=useState(()=>readCabinetScenario('financeScenario',financeScenarios)),[financeSession,setFinanceSession]=useState(()=>makeFinanceSession(financeScenario));
 const [invitationsScenario,setInvitationsScenario]=useState(()=>readCabinetScenario('invitationsScenario',invitationsScenarios));
 const [invitationsView,setInvitationsView]=useState(initialInvitationView);
 const [invitationsSession,setInvitationsSession]=useState({notes:{},reminders:{}});
 const [participantsScenario,setParticipantsScenario]=useState(()=>readCabinetScenario('participantsScenario',participantsScenarios));
 const [participantsView,setParticipantsView]=useState({scope:'all',query:'',side:[],state:[],pack:[],page:1,pageSize:10,sortKey:'',sortDirection:'asc'}),participantsScroll=useRef(0);
 useLayoutEffect(()=>{if(page==='participants'){const el=root.current?.querySelector('.cab-main');if(el)el.scrollTop=participantsScroll.current;}},[page]);
 const [treeSession,setTreeSession]=useState({sides:{},registered:[]});
 const [treeScenario,setTreeScenario]=useState(()=>readCabinetScenario('treeScenario',treeScenarios)),[treeCell,setTreeCell]=useState('');
 const [member,setMember]=useState(()=>normalizeMember(new URLSearchParams(location.search).get('member')));
 const changeMember=value=>{setMember(value);setFinanceSession(makeFinanceSession(financeScenario));const url=new URL(location.href);url.searchParams.set('member',value);history.replaceState({},'',url);};
 const [intent,setIntent]=useState(()=>new URLSearchParams(location.search).get('intent')||'');
 const blocked=commerceParams.get('accountAccess')==='blocked';
 const accountRole=(marketplace&&!commerceParams.has('member'))?'client':memberStates[member]?.partner?'partner':'client';
 const firstSelfPurchase=!sessionOrders.some(order=>order.status==='paid'&&(!order.cellId||order.cellId===tri.active.id)&&(!order.recipient?.id||order.recipient.id===tri.active.id)&&order.items.some(item=>item.productId!=='activity'));
 const triangleCandidate=triangleHistory&&tri.active.isMain&&!storeGuest&&firstSelfPurchase&&tri.scenario.startsWith('no-triangle-');
 const triangleOccupied=triangleCandidate&&tri.slots.slice(1).some(slot=>slot.id||slot.unavailable);
 const triangleEligible=triangleCandidate&&!triangleOccupied&&tri.scenario==='no-triangle-free';
 const handleOrderAction=(action,order)=>{
  if(blocked)return;
  if(action==='pay'&&order.paymentGroupId){
   const group=sessionOrders.filter(item=>item.paymentGroupId===order.paymentGroupId&&item.status==='awaiting'&&!isOrderRemoved(item.id));
   const main=group.find(item=>item.cellRole==='main');
   if(group.length!==3||!main?.triangleDraft||main.cellId!==tri.active.id){
    notifyCommerce('Этот заказ нельзя оплатить.');
    return;
   }
   setCheckoutDraft({...main.triangleDraft,step:'pay'});
   setCommerceScenario('ready');
   nav('checkout','resume-triangle:'+main.id,{fromOrderHistory:true});
   return;
  }
  if(action==='pay'){setCheckoutDraft({...freshCheckout(),step:'pay',payment:'external',committedRecipient:orderCell()});setCommerceScenario('ready');nav('checkout','pay-order:'+order.id,{fromOrderHistory:true});return;}
  const available=order.items.filter(item=>!item.gift&&products.some(product=>product.id===item.productId));
  if(!available.length){notifyCommerce('Товаров из заказа больше нет в продаже');return;}
  for(const item of available)addProduct(item.productId,item.quantity);
  nav('cart');
 };
 const orderId=sessionOrderId(intent);
 const confirmedOrder=withTriangleOrders(sessionOrders.find(order=>order.id===orderId));
 const clearOrderSelection=()=>{
  const url=new URL(location.href);
  url.searchParams.delete('intent');
  history.replaceState(history.state,'',url);
  acceptedUrl.current=url.href;
  setIntent('');
 };
 const [readNews,setReadNews]=useState(()=>{
  try {
   const saved=JSON.parse(sessionStorage.getItem('virena-read-news')||'[]');
   return Array.isArray(saved)?saved.filter(id=>newsItems.some(item=>item.id===id)):[];
  } catch {return [];}
 });
 const markNewsRead=useCallback(id=>{
  if(newsItems.some(item=>item.id===id))setReadNews(ids=>ids.includes(id)?ids:[...ids,id]);
 },[]);
 useEffect(()=>{try{sessionStorage.setItem('virena-read-news',JSON.stringify(readNews));}catch{}},[readNews]);
 const [calendarScenario,setCalendarScenario]=useState(readCalendarScenario);
 const [calendarRetrying,setCalendarRetrying]=useState(false);
 const changeCalendarScenario=value=>{
  setCalendarRetrying(false);
  setCalendarScenario(value);
  const url=new URL(location.href);
  if(value==='ready')url.searchParams.delete('calendarScenario');
  else url.searchParams.set('calendarScenario',value);
  history.replaceState(history.state,'',url);
  acceptedUrl.current=url.href;
 };
 useEffect(()=>{
  if(!calendarRetrying||page!=='calendar')return;
  const timer=setTimeout(()=>changeCalendarScenario('ready'),420);
  return ()=>clearTimeout(timer);
 },[calendarRetrying,page]);
 const [newsScenario,setNewsScenario]=useState(()=>getNewsScenario(new URLSearchParams(location.search)));
 const [newsRetrying,setNewsRetrying]=useState(false);
 const [newsReadError,setNewsReadError]=useState(false);
 const changeNewsScenario=value=>{
  setNewsRetrying(false);
  setNewsReadError(false);
  setNewsScenario(value);
  const url=new URL(location.href);
  if(value==='ready')url.searchParams.delete('newsScenario');
  else url.searchParams.set('newsScenario',value);
  history.replaceState(history.state,'',url);
  acceptedUrl.current=url.href;
 };
 useEffect(()=>{
  if(!newsRetrying)return;
  const timer=setTimeout(()=>changeNewsScenario('ready'),420);
  return ()=>clearTimeout(timer);
 },[newsRetrying]);
 const publishedNews=newsItems.filter(item=>Date.parse(item.date+'T00:00:00+03:00')<=Date.now());
 const newsFeed=newsScenario==='empty'?[]:newsScenario==='single'?publishedNews.slice(0,1):publishedNews;
 const visibleReadIds=newsScenario==='all-read'?newsFeed.map(item=>item.id):readNews;
 const unreadNews=newsFeed.filter(item=>!visibleReadIds.includes(item.id));
 const articleId=page==='news'&&intent.startsWith('article:')?intent.slice(8):'';
 const newsArticleLoaded=!!articleId&&!['loading','error','all-read'].includes(newsScenario)&&newsFeed.some(item=>item.id===articleId);
 useEffect(()=>{if(newsArticleLoaded)markNewsRead(articleId);},[articleId,newsArticleLoaded,markNewsRead]);
 const readAllNews=()=>{
  if(newsScenario==='read-error'&&!newsReadError){setNewsReadError(true);return;}
  setNewsReadError(false);
  setReadNews(ids=>[...new Set([...ids,...newsFeed.map(item=>item.id)])]);
 };
 const offersAccount=useOffersAccount();
 const language=useLocale();
 const [offersScenario,setOffersScenario]=useState(readOffersScenario);
 const [retryingOffers,setRetryingOffers]=useState(false);
 const changeOffersScenario=value=>{
  const url=new URL(location.href);
  if(value==='ready')url.searchParams.delete('offersScenario');
  else url.searchParams.set('offersScenario',value);
  history.replaceState(history.state,'',url);
  acceptedUrl.current=url.href;
  setRetryingOffers(false);
  setOffersScenario(value);
 };
 useEffect(()=>{
  if(!retryingOffers)return;
  const timer=setTimeout(()=>changeOffersScenario('ready'),420);
  return ()=>clearTimeout(timer);
 },[retryingOffers]);
 const offerCountry=deliveryProfile?.country||profileInitialData.personal.country;
 const offerStars=memberStates[member]?.package?genealogyCells[0].rank:0;
 const offersPartner=useMemo(()=>({country:offerCountry,stars:offerStars,products:offerProducts}),[offerCountry,offerStars]);
 const activeOffers=useMemo(()=>getOffers({tab:'active',scenario:offersScenario,partner:offersPartner,language}),[offersScenario,offersPartner,language,page]);
 const seenOffers=offersScenario==='all-read'?activeOffers.map(item=>item.id):offersAccount.seenIds;
 const newOffers=retryingOffers||['loading','error'].includes(offersScenario)?0:activeOffers.filter(item=>!seenOffers.includes(item.id)&&(offersAccount.showUnavailable||!item.reasons.length)).length;
 const [unreadNotifications,setUnreadNotifications]=useState(true);
 const [mobile,setMobile]=useState(false),[collapsed,setCollapsed]=useState(()=>window.matchMedia('(max-width: 1200px)').matches),[more,setMore]=useState(moreSections.includes(page)),[popup,setPopup]=useState(()=>{const value=new URLSearchParams(location.search).get('menu');return ['profile','language','notifications'].includes(value)?value:'';});
 useEffect(()=>{if(moreSections.includes(page))setMore(true);},[page]);
 useEffect(()=>{const query=window.matchMedia('(max-width: 1200px)');const update=e=>setCollapsed(e.matches);query.addEventListener('change',update);return()=>query.removeEventListener('change',update);},[]);
 useEffect(()=>{const query=window.matchMedia('(min-width: 721px)');const update=e=>{if(e.matches)setMobile(false);};query.addEventListener('change',update);return()=>query.removeEventListener('change',update);},[]);
 const ResourcePage=resourcePages[page];
 const nav=(key,purpose='',entryState={})=>{
  if(key==='shop'&&purpose==='triangle-purchase'){
   const url=new URL(location.href);
   url.searchParams.set('tab','store');url.searchParams.set('page','cart');url.searchParams.set('member','partner');url.searchParams.delete('intent');
   location.assign(url.href);return;
  }
  if(isStoreAccountPage(key)&&key===page){setPopup('');return;}
  if(key==='cart'){setPopup('');setMobile(false);setCartOpen(true);return;}
  if(marketplace&&storeGuest&&!isMarketplacePage(key,purpose)){onAuth?.('overview');return;}
  guarded(()=>{setCartOpen(false);setIntent(purpose);setTip(null);setFinanceIdeas(false);setFinanceView('overview');setPage(key);setCheckoutStudy(false);setMobile(false);setPopup('');const url=new URL(location.href);url.searchParams.set('tab',isMarketplacePage(key,purpose)?'store':'cabinet');url.searchParams.set('page',key);for(const param of ['product','category','q','financeView','financeIdeas','checkoutStudy','checkoutScenario','menu','calendarView','event','offersTab','financeTab','accountScenario'])url.searchParams.delete(param);if(key!=='news')url.searchParams.delete('newsScenario');if(key!=='offers')url.searchParams.delete('offersScenario');if(key!=='calendar')url.searchParams.delete('calendarScenario');if(key==='shop'&&purpose.startsWith('product:')){url.searchParams.set('product',purpose.slice(8));url.searchParams.delete('intent');}else if(purpose)url.searchParams.set('intent',purpose);else url.searchParams.delete('intent');if(profilePages[key]){setProfileTab(profilePages[key]);url.searchParams.set('profileTab',profilePages[key]);}else url.searchParams.delete('profileTab');history.pushState(entryState,'',url);acceptedUrl.current=url.href;window.dispatchEvent(new PopStateEvent('popstate'));});};
 useEffect(()=>{const back=()=>{const target=location.href,targetState=history.state;const apply=()=>{history.replaceState(targetState,'',target);acceptedUrl.current=target;const q=new URLSearchParams(location.search);setAccountScenario(readStoreAccountScenario(q.get('page'),q));setOffersScenario(readOffersScenario());setRetryingOffers(false);setCalendarScenario(readCalendarScenario());setCalendarRetrying(false);setNewsScenario(getNewsScenario(q));setNewsRetrying(false);setNewsReadError(false);setMember(normalizeMember(q.get('member')));setIntent(q.get('intent')||'');setCheckoutStudy(q.get('checkoutStudy')==='1');setCartOpen(q.get('page')==='cart');setPage(q.get('page')==='cart'?'shop':pages[q.get('page')]?q.get('page'):'overview');if(q.get('page')==='cart'&&!q.has('commerceScenario')){const url=new URL(location.href);url.searchParams.set('page','shop');url.searchParams.set('tab','store');history.replaceState({},'',url);acceptedUrl.current=url.href;}setProfileTab(readProfileTab());setFinanceView(q.get('financeView')==='history'?'history':'overview');setFinanceIdeas(q.has('financeIdeas'));setMobile(false);setPopup('');};if(leaveGuard.current&&target!==acceptedUrl.current){history.replaceState({},'',acceptedUrl.current);leaveGuard.current(apply);}else apply();};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);},[]);
 useLayoutEffect(()=>{const update=()=>{if(root.current)root.current.style.setProperty('--cabinet-height',`${innerHeight-root.current.getBoundingClientRect().top}px`);};update();const ro=new ResizeObserver(update);const header=document.querySelector('#root>header');if(header)ro.observe(header);const toolbar=document.querySelector('.cab-overview-toolbar,.cab-profile-toolbar');if(toolbar)ro.observe(toolbar);window.addEventListener('resize',update);return()=>{ro.disconnect();window.removeEventListener('resize',update);};},[page]);
 useEffect(()=>{if(popup==='notifications'&&pop.current?.querySelector('[aria-controls="cab-notifications-panel"]:focus-visible'))pop.current.querySelector('.cab-notifications-menu button')?.focus();},[popup]);
 useEffect(()=>{if(!popup)return;const outside=e=>{if(!pop.current?.contains(e.target)&&!languageMenu.current?.contains(e.target))setPopup('');};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[popup]);
 useLayoutEffect(()=>{
  if(mobile)drawer.current?.querySelector('.cab-mobile-close')?.focus({preventScroll:true});
  else if(wasMobileOpen.current)menuButton.current?.focus({preventScroll:true});
  wasMobileOpen.current=mobile;
 },[mobile]);
 useEffect(()=>{
  const key=e=>{
   if(e.key==='Escape'){
    if(popup){const trigger=popup==='language'?languageMenu.current?.querySelector('[aria-controls="cab-language-panel"]'):popup==='notifications'?pop.current?.querySelector('[aria-controls="cab-notifications-panel"]'):null;setPopup('');trigger?.focus();return;}
    if(mobile)setMobile(false);
   }
   if(!mobile||e.key!=='Tab')return;
   const panel=drawer.current;
   const controls=[...panel.querySelectorAll('a[href],button:not(:disabled)')]
    .filter(control=>control.getClientRects().length&&!control.closest('[inert]'));
   const active=document.activeElement;
   if(!panel.contains(active)||active===controls.at(e.shiftKey?0:-1)){
    e.preventDefault();
    controls.at(e.shiftKey?-1:0)?.focus();
   }
  };
  document.addEventListener('keydown',key);
  return()=>document.removeEventListener('keydown',key);
 },[mobile,popup]);
 const icon=name=>{if(name==='alt-arrow-right')return <span className="cab-chevron" aria-hidden="true" dangerouslySetInnerHTML={{__html:compactChevron}}/>;const url=solarAssets['./assets/navigation/'+name+'-linear.svg'];return url?<span className="cab-solar-icon" aria-hidden="true" style={{maskImage:'url('+JSON.stringify(url)+')',WebkitMaskImage:'url('+JSON.stringify(url)+')'}}/>:<Shared.Icon name={name}/>;};
 const showTip=e=>{if(!collapsed||mobile)return;const button=e.target.closest('.cab-nav-item');if(!button)return;const r=button.getBoundingClientRect();setTip({label:button.getAttribute('aria-label')||button.textContent.trim(),x:r.right+12,y:Math.max(24,Math.min(innerHeight-24,r.top+r.height/2))});};
 const changeFinanceView=view=>{setFinanceIdeas(false);setFinanceView(view);setMobile(false);setTip(null);const url=new URL(location.href);url.searchParams.delete('financeIdeas');if(view==='history')url.searchParams.set('financeView','history');else url.searchParams.delete('financeView');if(url.href!==location.href)history.pushState({},'',url);acceptedUrl.current=url.href;};
 const item=(key,nested=false)=><button key={key} type="button" data-section={key} aria-label={pages[key][0]} aria-describedby={collapsed&&tip?.label===pages[key][0]?'cab-nav-tooltip':undefined} className={'cab-nav-item'+(nested?' nested':'')} aria-current={page===key&&(key!=='finances'||financeView==='overview')?'page':undefined} onClick={()=>nav(key)}>{page===key&&(key!=='finances'||financeView==='overview')&&activeNavIcons[key]?<span className="cab-nav-filled" data-icon={key}><Shared.Icon name={activeNavIcons[key]}/></span>:icon(pages[key][1])}<span>{key==='invitations'?'Приглашения':pages[key][0]}{key==='offers'&&newOffers>0&&<small className="cab-nav-count" aria-label={`Новых акций: ${newOffers}`}>{newOffers>9?'9+':newOffers}</small>}{key==='news'&&unreadNews.length>0&&<small className="cab-nav-count" aria-label={`Непрочитанных: ${unreadNews.length}`}>{unreadNews.length>9?'9+':unreadNews.length}</small>}</span></button>;
 const accountAvatar=()=><button className="cab-avatar" aria-haspopup="menu" aria-controls="cab-account-actions" aria-label="Меню профиля" aria-expanded={popup==='profile'} onClick={()=>setPopup(popup==='profile'?'':'profile')}><>{avatarPhoto?<img src={avatarPhoto} alt=""/>:<span className="cab-avatar-initials">{profileInitials}</span>}</></button>;
 const iconButton=(label,child,action,expanded,controls)=><Shared.Button group={db.components.find(c=>c.name==='Boris / Icon button')} choice={{Tone:design==='soft'?'Soft':'Outline',Size:'40'}} ariaLabel={label} ariaExpanded={expanded} ariaControls={controls} iconContent={child} onClick={action}/>;
 usePageSkeleton(root,[page,profileTab,financeView,page==='knowledge'?'':intent].join(':'),{enabled:!['overview','locations','calendar'].includes(page)&&(page!=='news'||newsScenario==='ready')&&(page!=='offers'||offersScenario==='ready'),selector:profilePages[page]||isStoreAccountPage(page)?'.profile-content':'.cab-main',loading:(profilePages[page]?profileScenario:({overview:overviewScenario,participants:participantsScenario,genealogy:treeScenario,invitations:invitationsScenario,finances:financeScenario,orders:ordersScenario,checkout:commerceScenario,confirmation:commerceScenario}[page]))==='loading'});
 return <>{tri.notice&&page!=='triangle'&&<div className="auth-toast" role="status">{tri.notice}</div>}{commerceToast&&!cartOpen&&createPortal(<div className="auth-toast" role="status">{commerceToast}</div>,document.body)}{settingsTarget&&createPortal(<>{page==='calendar'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние календаря" value={calendarScenario} onChange={e=>changeCalendarScenario(e.target.value)}>{Object.entries(calendarScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='offers'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние акций" value={offersScenario} onChange={e=>changeOffersScenario(e.target.value)}>{Object.entries(offersScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='news'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние новостей" value={newsScenario} onChange={e=>changeNewsScenario(e.target.value)}>{Object.entries(newsScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{(['shop','cart','checkout','confirmation'].includes(page))&&<div className="cab-overview-toolbar">{marketplace&&<label>Посетитель<select aria-label="Посетитель каталога" value={storeGuest?'guest':'signed-in'} onChange={e=>onStoreGuestChange?.(e.target.value==='guest')}><option value="signed-in">Авторизован</option><option value="guest">Гость</option></select></label>}<label>Состояние<select aria-label="Состояние корзины" value={commerceScenario} onChange={e=>changeCommerceScenario(e.target.value)}>{Object.entries({ready:'Основной сценарий',empty:'Пусто',single:'Один товар',many:'Все товары',physical:'Физический товар',digital:'Онлайн-продукты',loading:'Загрузка',error:'Ошибка загрузки','submit-error':'Ошибка оформления','fulfillment-error':'Ошибка получения','payment-ready':'Платёжная форма · тестовые данные','payment-balance':'Балансовый счёт · тестовый остаток','payment-balance-insufficient':'Балансовый счёт · недостаточно средств','payment-saved-card':'Сохранённая карта · тестовый номер','payment-failed':'Платёж отклонён · сценарий','payment-pending':'Платёж проверяется · сценарий','payment-paid':'Платёж подтверждён · сценарий','recipient-ready':'Другой получатель · VR-100081','cells-two':'Свои ячейки · основная и правая','cells-three':'Свои ячейки · три позиции','guest-code':'Короткая регистрация · проверка телефона','guest-email':'Короткая регистрация · существующий email','guest-deleted':'Короткая регистрация · удалённый аккаунт','recipient-missing':'Получатель не найден','recipient-unverified':'Email получателя не подтверждён','recipient-blocked':'Получатель заблокирован','recipient-rate-limit':'Лимит поиска получателя'}).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='orders'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние покупок" value={ordersScenario} onChange={e=>setOrdersScenario(e.target.value)}>{Object.entries(ordersScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='finances'&&!financeIdeas&&<div className="cab-overview-toolbar"><a href="?tab=cabinet&page=finances&financeIdeas=1">50 вариантов дизайна</a><label>Владелец<select aria-label="Владелец финансов" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Состояние<select aria-label="Состояние финансов" value={financeScenario} onChange={e=>{setFinanceScenario(e.target.value);setFinanceSession(makeFinanceSession(e.target.value));}}>{Object.entries(financeScenarios).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>}{page==='invitations'&&<div className="cab-overview-toolbar"><label>Владелец<select aria-label="Владелец приглашений" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Состояние<select aria-label="Состояние приглашений" value={invitationsScenario} onChange={e=>setInvitationsScenario(e.target.value)}>{Object.entries(invitationsScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='participants'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние списка участников" value={participantsScenario} onChange={e=>setParticipantsScenario(e.target.value)}>{Object.entries(participantsScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='genealogy'&&new URLSearchParams(location.search).get('cards')!=='ideas'&&<div className="cab-overview-toolbar"><a href="?tab=cabinet&page=genealogy&cards=ideas">Варианты карточки ↗</a><label>Участник<select aria-label="Участник дерева" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Сценарий<select aria-label="Сценарий дерева" value={treeScenario} onChange={e=>{setTreeScenario(e.target.value);setTreeCell('');}}>{Object.entries(treeScenarios).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>}{profilePages[page]&&<div className="cab-overview-toolbar cab-profile-toolbar"><label>Фото<select aria-label="Фото профиля" value={avatarPhoto?'loaded':'empty'} onChange={e=>setAvatarPhoto(e.target.value==='empty'?'':profilePhoto)}><option value="loaded">Загружено</option><option value="empty">Без фото</option></select></label><label>Состояние профиля<select aria-label="Состояние профиля" value={profileScenario} onChange={e=>setProfileScenario(e.target.value)}>{Object.entries(profileScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='overview'&&<div className="cab-overview-toolbar"><label>Участник<select aria-label="Участник" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Состояние<select aria-label="Состояние" value={overviewScenario} onChange={e=>setOverviewScenario(e.target.value)}>{Object.entries(overviewScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}</>,settingsTarget)}<div ref={root} data-design-revision="after" className={'cabinet'+(marketplace?' marketplace profile':'')+(collapsed?' is-collapsed':'')+(mobile?' menu-open':'')}>
 {!marketplace&&mobile&&<div className="cab-scrim" aria-hidden="true" onClick={()=>setMobile(false)}/>}
 {!marketplace&&<aside onPointerOver={showTip} onPointerLeave={()=>setTip(null)} onFocusCapture={showTip} onBlurCapture={()=>setTip(null)} onScroll={()=>setTip(null)} ref={drawer} id="cab-navigation" className="cab-sidebar" aria-label="Разделы кабинета" role={mobile?'dialog':undefined} aria-modal={mobile||undefined}>
 <a className="cab-brand" href="?tab=cabinet&page=overview" aria-label="Virena – на главную" style={{textDecoration:'none'}} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();nav('overview');}}><img className="cab-wordmark" src={logo} alt=""/><img className="cab-mark" src={mark} alt=""/><span>Бизнес-центр</span></a>
 <button className="cab-mobile-close cab-icon-button" aria-label="Закрыть навигацию" onClick={()=>setMobile(false)}><Shared.Icon name="Cross"/></button>
 <nav className="cab-nav" aria-label="Основная навигация">
 {item('overview')}
 {item('participants')}
 {item('genealogy')}
 {accountRole==='partner'&&item('triangle')}
 {item('invitations')}
 {item('finances')}
 <div className="cab-nav-group" data-open={page==='finances'} inert={page!=='finances'||undefined} aria-hidden={page!=='finances'}><div><button type="button" className="cab-nav-item nested" aria-label="История финансов" aria-current={page==='finances'&&financeView==='history'?'page':undefined} onClick={()=>changeFinanceView('history')}><span className={financeView==='history'?'cab-nav-filled':'cab-nav-icon'}><Shared.Icon name={financeView==='history'?'clock-circle-bold':'clock-circle-linear'}/></span><span>История</span></button></div></div>
 <div className="cab-nav-purchases" role="group" aria-label="Покупки">{item('orders')}{item('offers')}</div>{item('learning')}
 <button className="cab-nav-item cab-more" aria-expanded={more} aria-controls="cab-more" aria-label="Другие разделы" onClick={()=>{setTip(null);setMore(!more);}}>{icon('widget')}<span>Другие разделы</span><i className={'cab-disclosure'+(more?' expanded':'')}>{icon('alt-arrow-right')}</i></button>
 <div id="cab-more" className="cab-nav-group" data-open={more} inert={!more||undefined} aria-hidden={!more}><div>{moreSections.map(key=>item(key,true))}</div></div>
 </nav>
 <div className="cab-sidebar-bottom"><div className="cab-mobile-sidebar-actions"><button className="cab-nav-item" onClick={()=>{onTheme();}}><Shared.Icon name={dark?'sun-linear':'moon-linear'}/><span>{dark?'Светлая тема':'Тёмная тема'}</span></button><button className="cab-nav-item" onClick={()=>nav('notifications')}><Shared.Icon name="bell-linear"/><span>Уведомления</span></button><button className="cab-nav-item" onClick={()=>nav('shop')}>{icon('Grid')}<span>Сервисы</span></button></div><div className="cab-language-menu" ref={languageMenu}><button type="button" className="cab-nav-item" aria-label="Язык" aria-expanded={popup==='language'} aria-controls="cab-language-panel" onClick={()=>setPopup(popup==='language'?'':'language')}><span className="demo-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:globeIcon}}/><span>Язык</span></button>{popup==='language'&&<div id="cab-language-panel" className="cab-popover cab-language-popover">{[['ru','Русский',ruFlag],['en','English',enFlag]].map(([code,label,flag])=><button key={code} type="button" className="cab-language-option" aria-pressed={language===code} onClick={()=>{setLocale(code);setPopup('');languageMenu.current?.querySelector('button')?.focus();}}><img src={flag} alt=""/><span>{label}</span>{language===code&&<Shared.Icon name="check-circle-linear"/>}</button>)}</div>}</div>{item('support')}<div className="cab-collapse-slot"><button type="button" className="cab-sidebar-toggle" aria-label={collapsed?'Развернуть меню':'Свернуть меню'} title={collapsed?'Развернуть меню':'Свернуть меню'} aria-expanded={!collapsed} onClick={()=>{setTip(null);setCollapsed(!collapsed);}}>{icon(collapsed?'panel-left-open':'panel-left-close')}<span className="cab-collapse-label">Свернуть меню</span></button></div></div>
 </aside>}
 <div className="cab-body" inert={mobile||undefined}>
 <header className="cab-header">
 {marketplace&&<><a className="marketplace-brand" href="?tab=store&page=shop" aria-label="Virena – на главную" onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();nav('shop');}}><img src={logo} alt=""/></a></>}
 {!marketplace&&<a className="cab-mobile-brand" href="?tab=cabinet&page=overview" aria-label="Virena – на главную" onClick={e=>{e.preventDefault();nav('overview');}}><img src={logo} alt=""/></a>}
 {!marketplace&&<button ref={menuButton} className="cab-mobile-menu cab-icon-button" aria-label="Открыть меню" aria-expanded={mobile} aria-controls="cab-navigation" onClick={()=>setMobile(true)}>{icon('panel-left-open')}</button>}
 <h1 className="cab-title">{!marketplace&&page==='overview'?`Здравствуйте, ${newcomerDemo.name.split(' ')[0]}!`:profilePages[page]?'Мой профиль':page==='finances'&&financeIdeas?'Финансы · варианты':page==='finances'&&financeView==='history'?'История операций':pages[page][0]}{page==='finances'&&financeView==='history'&&financeHistoryCount!==null&&<span className="cab-title-count" aria-live="polite">{financeHistoryCount}</span>}{page==='shop'&&!intent&&catalogCount!==null&&<span className="cab-title-count" aria-live="polite">{catalogCount}</span>}</h1>
 <div className="cab-top-actions" ref={pop}>
 {marketplace&&!storeGuest&&<span className="marketplace-mobile-home">{iconButton('Бизнес-центр',<Shared.Icon name="home-linear"/>,()=>nav('overview'))}</span>}
 {!marketplace&&<span className="cab-mobile-market">{iconButton('Маркетплейс',icon('shop'),()=>nav('shop'))}</span>}
 <span className="cab-desktop">{(!marketplace||!storeGuest)&&<CabinetButton Shared={Shared} db={db} label={marketplace?"Бизнес-центр":"Маркетплейс"} tone="Soft" size="40" leadingIcon={marketplace?"home-linear":"shop-linear"} leadingIconContent={marketplace?<Shared.Icon name="home-linear"/>:icon('shop')} onClick={()=>nav(marketplace?'overview':'shop')}/>}</span>
 <span className="cab-desktop">{iconButton(dark?'Светлая тема':'Тёмная тема',<Shared.Icon name={dark?'sun-linear':'moon-linear'}/>,onTheme)}</span>

 {marketplace&&!storeGuest&&<span className="cab-wishlist-trigger">{iconButton('Список желаний',<WishlistIcon/>,()=>nav('account-wishlist'))}</span>}
 {marketplace&&<span className={isStoreAccountPage(page)?'cab-cart-trigger cab-account-cart':'cab-cart-trigger'}>{iconButton(cartCount?`Корзина · ${cartCount} товаров`:'Корзина',icon('cart'),()=>nav('cart'))}{(cartCount>0||badgeCount>0)&&<span key={cartAnimation} className={'cab-cart-badge'+(badgeClosing?' is-closing':cartAnimation?' is-added':'')} aria-hidden="true"><span className="cab-cart-count">{cartCount||badgeCount}</span></span>}</span>}
 {marketplace&&storeGuest&&<CabinetButton Shared={Shared} db={db} label="Войти" tone="Soft" size="40" onClick={()=>onAuth?.(isStoreAccountPage(page)?'account':'store')}/>}
 {marketplace&&!storeGuest&&<>{accountAvatar()}<ProfileMenu triangle={accountRole==='partner'?tri:undefined} open={popup==='profile'} Shared={Shared} photo={avatarPhoto} page={page} marketplace navigate={nav} onClose={()=>setPopup('')} onLogout={logout} dark={dark} onTheme={onTheme} onServices={()=>setPopup('services')}/></>}
 {!marketplace&&<><span className="cab-desktop">{iconButton('Сервисы',icon('Grid'),()=>setPopup(popup==='services'?'':'services'))}</span>
 <span className="cab-notification-control">{iconButton(unreadNotifications?'Уведомления: 2 непрочитанных':'Уведомления',<Shared.Icon name="bell-linear"/>,()=>{setUnreadNotifications(false);setPopup(popup==='notifications'?'':'notifications');},popup==='notifications','cab-notifications-panel')}{unreadNotifications&&<span className="cab-notification-dot" aria-hidden="true"/>}</span>
 {accountAvatar()}
 <ProfileMenu triangle={accountRole==='partner'?tri:undefined} open={popup==='profile'} Shared={Shared} photo={avatarPhoto} page={page} member={member} rank={offerStars} treeScenario={treeScenario} onOwnCells={path=>{setTreeScenario('own-cells');setTreeCell(path);nav('genealogy','own-cells');}} navigate={nav} onClose={()=>setPopup('')} onLogout={logout} dark={dark} onTheme={onTheme} onServices={()=>setPopup('services')}/>
 {popup&&popup!=='profile'&&popup!=='language'&&<div className={'cab-popover'+(popup==='notifications'?' cab-profile-menu cab-notifications-menu':'')} id={popup==='notifications'?'cab-notifications-panel':undefined} key={popup}>
 {popup==='notifications'?<><button type="button" className="cab-notification-row" onClick={()=>nav('news',unreadNews.length?'article:'+unreadNews[0].id:'')}>{icon('document')}<span>Новости и объявления компании{unreadNews.length>0&&<> · {unreadNews[0].title}</>}</span></button><div className="cab-notification-row cab-notification-static">{icon('book')}<span>Обновлены материалы для участников</span></div><div className="cab-notification-actions"><button type="button" onClick={()=>nav('notifications')}>Все уведомления</button><button type="button" onClick={()=>nav('settings')}>Настроить уведомления</button></div></>:<><strong>Сервисы</strong><button onClick={()=>nav('shop')}>Магазин</button></>}
 </div>}
 </>}
 </div>
 </header>
 <main className="cab-main" key={isStoreAccountPage(page)?'store-account':profilePages[page]?'profile':page}>
 {!marketplace&&<h1 className="cab-mobile-title">{profilePages[page]?'Мой профиль':page==='finances'&&financeIdeas?'Финансы · варианты':page==='finances'&&financeView==='history'?'История операций':pages[page][0]}</h1>}
 <>{isStoreAccountPage(page)?<StoreAccount triangleCell={triangleHistory||!tri.active.isMain?tri.active:undefined} triangleHistory={triangleHistory} {...{Shared,db,page,storeGuest,registerGuard,sessionOrders,orderId,blocked,cartLines}} onAdd={addProduct} onQuantity={onSetQuantity} onRemove={removeProduct} role={accountRole} onCloseLinkedOrder={clearOrderSelection} onOrderAction={handleOrderAction} onProduct={id=>nav('shop','product:'+id)} navigate={nav} photo={avatarPhoto} scenario={accountScenario} onSignIn={()=>onAuth?.('account')}/>:ResourcePage?<ResourcePage {...{Shared,db,member,intent}} {...(page==='learning'?{session:learningSession,setSession:setLearningSession}:page==='support'?{supportSession,setSupportSession}:page==='calendar'?{scenario:calendarRetrying?'loading':calendarScenario,onRetry:()=>setCalendarRetrying(true)}:{})} navigate={nav}/>:profilePages[page]?<Profile accountRole={accountRole} navigate={nav} intent={intent} deliveryProfile={deliveryProfile} onSaveDeliveryProfile={saveDeliveryProfile} photo={avatarPhoto} Shared={Shared} db={db} initialTab={profileTab} dark={dark} onTheme={onTheme} registerGuard={registerGuard} onTabChange={changeProfileTab} scenario={profileScenario}/>:page==='overview'?<Overview invitationsScenario={invitationsScenario} intent={intent} financeScenario={financeScenario} financeSession={financeSession} photo={avatarPhoto} key={member} member={member} Shared={Shared} db={db} icon={icon} navigate={nav} scenario={overviewScenario} placementSide={treeSession.sides['']||'L'} onPlacementChange={side=>setTreeSession(s=>({...s,sides:{...s.sides,'':side}}))}/>:page==='finances'&&financeIdeas?<FinanceDesignGallery Shared={Shared} db={db} navigate={nav}/>:page==='finances'?<Finance placementSide={treeSession.sides['']||'L'} onPlacementChange={side=>setTreeSession(s=>({...s,sides:{...s.sides,'':side}}))} onHistoryCountChange={setFinanceHistoryCount} view={financeView} onViewChange={changeFinanceView} Shared={Shared} db={db} key={financeScenario+'-'+member} scenario={financeScenario} member={member} session={financeSession} setSession={setFinanceSession} navigate={nav} icon={icon} intent={intent}/>:page==='invitations'?<Invitations icon={icon} key={invitationsScenario+'-'+member} Shared={Shared} db={db} scenario={invitationsScenario} member={member} view={invitationsView} setView={setInvitationsView} session={invitationsSession} setSession={setInvitationsSession} navigate={nav} intent={intent} onShowTree={cell=>{setTreeScenario('ready');setTreeCell('');setTreeSession(s=>({...s,invitationCell:cell}));nav('genealogy','invitation:'+cell.path);}}/>:page==='offers'?<Offers {...{Shared,db,intent}} {...offersAccount} seenIds={seenOffers} scenario={retryingOffers?'loading':offersScenario} partner={offersPartner} language={offersScenario==='russian-only'?'en':language} navigate={nav} onRetry={()=>setRetryingOffers(true)}/>:page==='locations'?<LocationsPage {...{Shared,db,intent}} service={intent==='service'} navigate={nav}/>:page==='materials'?<VideoLibrary {...{Shared,db,intent}} navigate={nav}/>:page==='news'?<News Shared={Shared} db={db} items={newsFeed} readIds={visibleReadIds} articleId={articleId} readError={newsReadError} onReadAll={readAllNews} onRetry={()=>setNewsRetrying(true)} onOpen={id=>nav('news','article:'+id)} onBack={()=>{if(newsScenario==='error'||newsScenario==='loading')changeNewsScenario('ready');nav('news');}} navigate={nav} scenario={newsRetrying?'loading':newsScenario}/>:page==='participants'?<Participants intent={intent} view={participantsView} setView={setParticipantsView} key={participantsScenario} Shared={Shared} db={db} scenario={participantsScenario} onShowTree={path=>{participantsScroll.current=root.current?.querySelector('.cab-main')?.scrollTop||0;setTreeScenario('ready');setTreeCell('');nav('genealogy','participant:'+path);}}/>:page==='genealogy'?(new URLSearchParams(location.search).has('tree-study')?<TreeDirections photo={avatarPhoto}/>:<GenealogyWorkspace onReturnList={intent.startsWith('invitation:')?()=>nav('invitations'):intent.startsWith('participant:')?()=>nav('participants'):undefined} Shared={Shared} db={db} photo={avatarPhoto} member={member} financeScenario={financeScenario} scenario={treeScenario} navigate={nav} activeCell={treeCell} setActiveCell={setTreeCell} session={treeSession} setSession={setTreeSession} icon={icon}/>):page==='orders'?<Orders triangleCell={triangleHistory||!tri.active.isMain?tri.active:undefined} triangleHistory={triangleHistory} role={accountRole} Shared={Shared} db={db} key={ordersScenario} scenario={ordersScenario} navigate={nav} sessionOrders={storeGuest?undefined:sessionOrders} orderId={orderId} onCloseLinkedOrder={clearOrderSelection}/>:checkoutStudy&&page==='checkout'?<CheckoutComparison Shared={Shared} db={db}/>:page==='checkout'&&payingOrderId&&!existingPayment&&!unpaidOrder?<section className="profile-card profile-empty"><h2>Этот заказ нельзя оплатить</h2><CabinetButton Shared={Shared} db={db} label="К моим покупкам" onClick={()=>nav('account-orders')}/></section>:['checkout','confirmation'].includes(page)?<Checkout triangle={checkoutTriangle} {...{setTriangle,triangleOccupied}} triangleCell={triangleHistory||!tri.active.isMain?tri.active:undefined} onTriangleCommit={commitTriangleOrders} onTriangleUnavailable={invalidateTriangleOrders} onBackToOrders={payingOrderId||resumedTriangleId?()=>history.state?.fromOrderHistory?history.back():nav('account-orders'):undefined} blocked={blocked} referringPartner={referringPartner} deliveryProfile={deliveryProfile} Shared={Shared} db={db} lines={checkoutLines} draft={checkoutDraft} setDraft={setCheckoutDraft} navigate={(key,purpose)=>nav(key==='orders'?'account-orders':key,purpose)} onFixturePaid={confirmFixturePayment} guest={storeGuest} onSignIn={()=>onAuth?.('checkout','login')} onGuestVerified={({email,phone,birthDate})=>{updateProfileSession({needsPersonalData:true,personalComplete:false,personal:{firstName:'',lastName:'',country:'',city:'',birthDate},contacts:{email,phone},phoneVerified:true,emailVerified:false,photo:''});onStoreGuestChange?.(false);setCheckoutDraft(d=>({...d,recipient:'',country:'',city:'',address:'',postal:'',pickupName:'',pickupPhone:'',addressMode:'edit'}));}} order={page==='confirmation'?confirmedOrder:payingOrderId?existingPayment:pendingCartOrder} confirmation={page==='confirmation'||(payingOrderId?!!existingPayment:!!pendingCartOrder)} scenario={commerceScenario}/>: (page==='shop'&&['upgrade','packages','activity','renewal','restore'].includes(intent))?<CabinetDestination Shared={Shared} db={db} page={page} intent={intent} navigate={nav} pack={currentPackage(member,financeScenario)}/>:page==='shop'&&!intent?<Storefront onWishlistSignIn={()=>onAuth?.('store')} {...{storeGuest,blocked}} referralWelcome={referringPartner&&<StoreInvitation partner={referringPartner}/>} Shared={Shared} db={db} onCountChange={setCatalogCount} onAdd={addProduct} onQuantity={onSetQuantity} onRemove={removeProduct} cartLines={cartLines} navigate={nav}/>:<section className="cab-placeholder"><EmptyIllustration kind={page}/><h2>{page==='overview'?'Ваш Бизнес-центр':'Раздел готовится'}</h2><p>{page==='shop'&&intent==='restore'?'Восстановление активности · 240 €':page==='shop'&&intent==='renewal'?'Продление в льготном окне · 240 €':page==='shop'&&intent==='upgrade'?'Апгрейд партнёрского пакета':page==='shop'&&intent==='activity'?'Оплата годовой активности · 120 €':page==='shop'&&intent==='packages'?'Выбор партнёрского пакета':page==='finances'&&intent.startsWith('invitee:')?'Отчёт по приглашённому: '+intent.slice(8):pages[page][2]}</p><span>Содержимое появится в следующих обновлениях.</span>
 {page==='overview'&&<div className="cab-start-links">{['genealogy','profile','orders'].map(key=><button key={key} onClick={()=>nav(key)}>{pages[key][0]} {icon('alt-arrow-right')}</button>)}</div>}
 </section>}</>
 <footer className="cab-footer"><span>© Virena{marketplace?' · Маркетплейс':''}</span>{!marketplace&&<LocalClock/>}</footer>
 </main>
 </div>

 {cartOpen&&<div className="profile genealogy" style={{display:'contents'}}><CabinetDialog Shared={Shared} db={db} title="Корзина" className="cart-modal-dialog" notification={commerceToast} dismissRequested={dismissClearedCart} onClose={()=>{setCartOpen(false);setDismissClearedCart(false);}} headerActions={cartLines.length>0&&<CabinetButton Shared={Shared} db={db} label="Очистить" tone="Soft" size="40" leadingIcon="Boris / Icon / Trash action" leadingIconContent={<Shared.Icon name="Boris / Icon / Trash action"/>} onClick={()=>setClearCartOpen(true)}/>}><Cart {...{triangle,setTriangle,triangleEligible,triangleOccupied}} setLines={setCartLines} triangleActivityPaid={['partner','partner-no-package','grace'].includes(tri.active.state)} triangleStatusThreshold={partnerPackages[0].threshold*100} onWishlistSignIn={()=>onAuth?.('store')} onAdd={addProduct} {...{storeGuest,blocked}} referringPartner={referringPartner} Shared={Shared} db={db} modal lines={cartLines} scenario={commerceScenario} onRetry={()=>setCommerceScenario('ready')} onQuantity={onSetQuantity} onRemove={removeProduct} onCheckout={()=>{setCheckoutDraft(d=>({...d,step:'recipient'}));nav('checkout');}} navigate={key=>key==='shop'?setCartOpen(false):nav(key)}/></CabinetDialog></div>}
 {clearCartOpen&&<div className="profile genealogy" style={{display:'contents'}}><CabinetDialog Shared={Shared} db={db} title="Очистить корзину?" className="cart-clear-dialog" onClose={()=>setClearCartOpen(false)} footer={<><CabinetButton Shared={Shared} db={db} label="Отмена" onClick={()=>setClearCartOpen(false)}/><CabinetButton Shared={Shared} db={db} label="Очистить" tone="Primary" onClick={()=>{setCartLines([]);setTriangle(null);setCommerceScenario('ready');setClearCartOpen(false);setDismissClearedCart(true);notifyCommerce('Корзина очищена');}}/></>}><p>Все товары будут удалены из корзины.</p></CabinetDialog></div>}
 {tip&&collapsed&&!mobile&&createPortal(<div id="cab-nav-tooltip" role="tooltip" className="cab-nav-tooltip" style={{left:tip.x,top:tip.y}}>{tip.label}</div>,document.body)}
 </div></>;
}
