import {addressText,checkoutExampleAddresses,savedAddresses} from './cabinet/components/addressBook.js';
import {phoneExample} from './phone-utils.js';
import {CabinetControlSize} from './ds/CabinetControlSize.js';
import RoundFlag from './ds/RoundFlag.jsx';
import SidebarItem from './ds/SidebarItem.jsx';
import {ProductHeader,HeaderIconButton,headerPopoverTrigger} from './cabinet/components/ProductHeader.jsx';
import {LanguageOptions} from './ds/LanguageSelector.jsx';
import {BannerCard} from './ds/Cards.jsx';
import {partnerPackages} from './cabinet/components/packageData.js';
import {createTriangleOrders,startTriangle,triangleProducts,checkoutQuote,triangleQuote,checkoutPayerCell} from './cabinet/components/commerceData.js';
import Triangle from './cabinet/components/Triangle.jsx';
import {completeTrianglePurchase,configureTriangle,getTriangleCells,useTriangleCells} from './cabinet/components/triangleCells.js';
import {triangleTreePath} from './cabinet/components/triangleTree.js';
import {statusAfterCart,StatusProgress,MarketFooter,WishCount} from './MarketChrome.jsx';
import {ReferralBuilder,NetworkStats,KeyPartners,Upline} from './cabinet/components/PartnerNetworkPages.jsx';
import ContentCardsPage from './cabinet/ContentCardsPage.jsx';
import {CertificatesPage,SlidesPage,PrintMaterialsPage} from './cabinet/LearningResourcePages.jsx';
import triangleIcon from './assets/navigation/git-fork-linear.svg?raw';
import {zoneLabel} from './userTime.js';
import {calendarScenarios,newsScenarios,offersScenarios,ordersScenarios,invitationsScenarios,participantsScenarios,treeScenarios,profileScenarios,overviewScenarios,readCabinetScenario} from './cabinet/scenarios.js';
import usePageSkeleton from './usePageSkeleton.js';
import {isMarketplacePage,isStoreAccountPage,readStoreAccountScenario,storeAccountPages} from './commerceRoutes.js';
import {WishlistIcon} from './WishlistControls.jsx';
import StoreAccount from './StoreAccount.jsx';
import {useProfileSession,getProfileSession,updateProfileSession,resetProfileSession} from './cabinet/components/profileSession.js';
import './marketplace.css';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import {memberStates,normalizeMember,currentPackage} from './cabinet/components/memberStates.js';
import {createPortal} from 'react-dom';
import React,{useState,useEffect,useLayoutEffect,useRef,useCallback,useMemo} from 'react';
import VirenaWordmark from './ds/VirenaWordmark.jsx';
import globeIcon from './assets/profile-icons/global.svg?raw';
import mark from './assets/virena-mark.svg';
import historyClock from './assets/directory-icons/clock-circle-linear.svg?raw';
import historyClockSelected from './assets/directory-icons/clock-circle-bold.svg?raw';
import serviceMark from './assets/directory-icons/wrench-outline.svg?raw';
import treeNavIcon from './assets/navigation/layers-minimalistic-linear.svg?raw';
import DisclosureChevron from './ds/DisclosureChevron.jsx';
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
import {changeQuantity,emptyCheckout,createDemoOrder,profileDelivery,orderCell,ownedOrderCells} from './cabinet/components/commerceData.js';
import Profile from './cabinet/components/Profile.jsx';
import ProfileMenu from './cabinet/components/ProfileMenu.jsx';
import EmptyState from './ds/EmptyState.jsx';
import InviteRecipient from './cabinet/components/InviteRecipient.jsx';
import {useInviteRecords,placedCells,sendLocalInvite,readPlacementSides,savePlacementSides} from './cabinet/components/invitePlacement.js';
import {directoryCells} from './cabinet/components/memberDirectory.js';
import Invitations from './cabinet/components/Invitations.jsx';
import Finance from './cabinet/components/Finance.jsx';
import KnowledgePage from './cabinet/KnowledgePage.jsx';
import SupportPage from './cabinet/SupportPage.jsx';
import LearningPage from './cabinet/LearningPage.jsx';
import LearningProgramPage from './cabinet/LearningProgramPage.jsx';
import CalendarPage from './cabinet/CalendarPage.jsx';
import Orders from './cabinet/components/Orders.jsx';
import {ordersFor,readSessionOrders,isOrderRemoved,returnedQuantity} from './cabinet/components/ordersData.js';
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

import NotificationCenter,{useInbox} from './cabinet/components/NotificationCenter.jsx';
import {StoreSearch,StoreOffers,marketOfferBadge} from './StoreDiscovery.jsx';
import AccessPanel from './cabinet/components/AccessPanel.jsx';
const cabinetClock=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
function LocalClock(){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{
  const timer=setInterval(()=>setNow(new Date()),10000);
  return ()=>clearInterval(timer);
 },[]);
 return <span className="cab-clock">Время GMT+3: {cabinetClock.format(now)}</span>;
}

const solarAssets=import.meta.glob('./assets/navigation/*.svg',{eager:true,query:'?url',import:'default'});
// Navigation shape follows the approved sidebar; labels follow the current BC map.
const pages={
 ...Object.fromEntries(storeAccountPages.map(({key,label,icon})=>[key,[label,icon,'']])),
 overview:['Главная','Home','Главная кабинета: состояние участника, важные действия и сводка бизнеса.'],
 participants:['Участники','Users','Список участников и подробная информация о структуре.'],
 genealogy:['Бинарное дерево','Branch','Дерево структуры, поиск и размещение новых участников.'],
 invitations:['Личные приглашения','plane-3-linear','Приглашённые участники, их этапы и те, кому нужно уделить внимание.'],
 finances:['Финансы','wallet','Начисления, история операций и заявки на вывод.'],
 orders:['Мои покупки','bag-linear','Ваши заказы, оплата, доставка и документы.'],
 shop:['Каталог','shop','Продукты, активность и оформление покупки.'],
 'content-cards':['Карточки контента','presentation-graph',''],
 learning:['Курсы','book','Курсы, уроки и результаты обучения.'],
 news:['Новости','notebook-2','Новости компании и продуктов.'],
 offers:['Акции','tag','Действующие предложения и условия участия.'],
 calendar:['Календарь','calendar','Мероприятия и напоминания.'],
 materials:['Видео','presentation-graph','Слайды, видео, сертификаты и печатные материалы.'],
 triangle:['Треугольник','Branch','Ваши ячейки'],
 'learning-path':['Путь Virena','book',''],
 'speaker-school':['Школа спикеров','book',''],
 'learning-library':['Библиотека','library',''],
 'service-centers':['Сервисные центры','map-point',''],
 locations:['Шоу-румы','map-point','Точки на карте, контакты и часы работы.'],
 knowledge:['База знаний','library','Статьи о продуктах и ответы на вопросы.'],
 profile:['Мой профиль','user-circle','Личные данные, контакты и настройки профиля.'],
 security:['Безопасность','shield','Пароль для входа, финансовый пароль и способы входа.'],
 details:['Реквизиты','document','Реквизиты для выплат.'],
 settings:['Настройки','settings','Язык, тема, уведомления и приватность.'],
 'store-offers':['Акции','tag',''],
 links:['Ваши ссылки','link',''],statistics:['Статистика','presentation-graph',''],'key-partners':['Ключевые партнёры','Users',''],upline:['Моя верхняя линия','Users',''],certificates:['Сертификаты','document',''],slides:['Слайды','presentation-graph',''],'print-materials':['Печатные материалы','document',''],
 access:['Доступ к разделу','shield',''],
 notifications:['Уведомления','Invite','Все уведомления и настройка каналов связи.'],
 checkout:['Оформление заказа','cart','Данные заказа и оплата.'],
 confirmation:['Заказ оформлен','cart','Результат оформления.'],
 cart:['Корзина','cart','Товары и активность, оформление заказа.'],
 support:['Поддержка','chat-round-dots','Обращения в службу поддержки.']
};
const resourcePages={'content-cards':ContentCardsPage,links:ReferralBuilder,statistics:NetworkStats,'key-partners':KeyPartners,upline:Upline,certificates:CertificatesPage,slides:SlidesPage,'print-materials':PrintMaterialsPage,access:AccessPanel,notifications:NotificationCenter,knowledge:KnowledgePage,support:SupportPage,learning:LearningPage,calendar:CalendarPage};
function readCalendarScenario(){
 const value=new URLSearchParams(location.search).get('calendarScenario');
 return Object.hasOwn(calendarScenarios,value)?value:'ready';
}

const partnerPages=new Set(['genealogy','triangle','participants','invitations','links','statistics','key-partners','upline']);
const cabinetGroups={
 purchases:['offers','orders','locations'],
 business:['genealogy','triangle','invitations','links','key-partners','upline','statistics','finances'],
 learning:['learning-path','learning','speaker-school','learning-library'],
 presentation:['slides','materials','certificates','print-materials','content-cards'],
 support:['service-centers','support'],
};
const sidebarLabels={'service-centers':'Сервисы',support:'Обращения',invitations:'Приглашения','key-partners':'Партнёры',upline:'Верхняя линия','print-materials':'Печать'};
const sidebarIcons={genealogy:treeNavIcon,triangle:triangleIcon,'service-centers':serviceMark.replaceAll('"black"','"currentColor"')};
const themeOptions=[['light','Светлая тема','sun-linear'],['dark','Тёмная тема','moon-linear'],['system','Системная тема','monitor']];
const activeNavIcons={overview:'home-bold',participants:'users-group-two-rounded-bold',invitations:'plane-3-bold',finances:'wallet-bold',shop:'shop-bold',learning:'book-bold',news:'notebook-2-bold',offers:'tag-bold',calendar:'calendar-bold',materials:'presentation-graph-bold',locations:'map-point-bold',knowledge:'library-bold',support:'chat-round-dots-bold'};
const profilePages={profile:'personal',security:'security',details:'requisites',settings:'settings'};
const profileTabs=['personal','contacts','security','requisites','successor','settings'];
const paymentOutcomes=['payment-paid','payment-pending','payment-failed'];
const commerceFixtureProducts={
 'bundle-cart':['nutrition-duo'],
 empty:[],single:['expert'],physical:['expert'],digital:['a-scan'],
 loading:['expert'],error:['expert'],'submit-error':['a-scan'],'fulfillment-error':['expert'],
 'payment-ready':['a-scan'],'payment-balance':['a-scan'],'payment-balance-insufficient':['a-scan'],
 'payment-saved-card':['a-scan'],'payment-failed':['a-scan'],'payment-pending':['a-scan'],'payment-paid':['a-scan'],
 'recipient-ready':['a-scan'],'cells-two':['expert'],'cells-three':['expert'],
 'guest-code':['a-scan'],'guest-email':['a-scan'],'guest-deleted':['a-scan'],
 'recipient-missing':['expert'],'recipient-unverified':['expert'],'recipient-blocked':['expert'],'recipient-rate-limit':['expert'],
 'recipient-own':['expert'],'recipient-error':['expert'],
};
function commerceFixtureLines(scenario){
 const ids=scenario==='many'?products.filter(product=>!['training','pulse','pulse-topup'].includes(product.id)).map(product=>product.id):commerceFixtureProducts[scenario];
 return ids?.map(productId=>({productId,quantity:1}));
}
const baseSessionOrdersKey='virena-checkout-orders';
const marketCellKey='virena-market-offer-cell';
function readMarketCell(){
 try{const path=sessionStorage.getItem(marketCellKey);return path==='L'||path==='R'?path:'';}catch{return '';}
}
function useStoredCart(key, initial, isolated=false){
 const [entries,setEntries]=useState({});
 const first=useMemo(()=>{
  if(isolated)return initial(null);
  try {const saved=sessionStorage.getItem(key);return initial(saved===null?null:JSON.parse(saved));}
  catch{return initial(null);}
 },[key,isolated]);
 const value=Object.hasOwn(entries,key)?entries[key]:first;
 const setValue=update=>setEntries(previous=>{
  const current=Object.hasOwn(previous,key)?previous[key]:first;
  return {...previous,[key]:typeof update==='function'?update(current):update};
 });
 useEffect(()=>{if(!isolated)try{sessionStorage.setItem(key,JSON.stringify(value));}catch{}},[key,value,isolated]);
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
export default function CabinetShell(props){
 return <CabinetControlSize.Provider value="48"><CabinetContent {...props}/></CabinetControlSize.Provider>;
}

function isRecipientCartReview(params){
 const fixture=params.get('commerceScenario');
 return params.get('page')==='checkout'&&params.get('tab')==='store'&&(
  (params.get('checkoutStage')==='other'&&fixture?.startsWith('recipient-'))||
  (!params.get('checkoutStage')&&['cells-two','cells-three'].includes(fixture))
 );
}
function CabinetContent({Shared,db,dark,onTheme,onLogout,design,settingsTarget,marketplace=false,storeGuest=false,onStoreGuestChange,onAuth}){
 const root=useRef(null),drawer=useRef(null),menuButton=useRef(null),wasMobileOpen=useRef(false),pop=useRef(null),languageMenu=useRef(null);
 const [page,setPage]=useState(()=>{const params=new URLSearchParams(location.search),key=params.get('page');return key==='cart'||isRecipientCartReview(params)?'shop':pages[key]?key:'overview'});
 const [checkoutStudy,setCheckoutStudy]=useState(()=>new URLSearchParams(location.search).get('checkoutStudy')==='1');
 const commerceParams=new URLSearchParams(location.search);
 const [marketReview]=useState(()=>marketplace&&commerceParams.get('marketReview')==='1');
 const cartStage=marketplace&&commerceParams.get('page')==='cart'?commerceParams.get('cartStage'):null;
 const tri=useTriangleCells();
 const triangleHistory=commerceParams.has('triangleScenario');
 const scope=triangleHistory?':triangle:'+tri.scenario+(tri.run?':'+tri.run:''):'';
 const sessionOrdersKey=baseSessionOrdersKey+scope+(marketReview?':review':'');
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
 const [wishSignInOpen,setWishSignInOpen]=useState(false);
 const [clearCartOpen,setClearCartOpen]=useState(()=>cartStage==='clear'),[cartOpen,setCartOpen]=useState(()=>marketplace&&(commerceParams.get('page')==='cart'||commerceParams.get('intent')==='open-cart'||isRecipientCartReview(commerceParams)));
 const [deliveryProfile,setDeliveryProfile]=useState(undefined);
 const freshCheckout=()=>{
  const draft=emptyCheckout(storeGuest?null:deliveryProfile);
  const {guestAccount,personal}=getProfileSession();
  return !storeGuest&&guestAccount?{...draft,guestAccount,payerCell:'',recipientChosen:false,recipient:personal.firstName?[personal.firstName,personal.lastName].filter(Boolean).join(' '):'',country:deliveryProfile?.country||personal.country,city:deliveryProfile?.city||personal.city,addressMode:deliveryProfile?.address?'profile':'edit'}:draft;
 };
 const initialCheckout=()=>{
  const draft=freshCheckout();
  if(page==='checkout'&&commerceParams.has('checkoutStage')&&history.state?.checkoutFlow?.draft)return {...draft,...history.state.checkoutFlow.draft};
  const resumeId=page==='checkout'&&!storeGuest&&/^resume-triangle:(\d+)$/.exec(commerceParams.get('intent')||'')?.[1];
  if(resumeId){
   try{
    const stored=readSessionOrders(sessionStorage.getItem(sessionOrdersKey)).find(order=>order.id===resumeId&&order.status==='awaiting'&&order.cellId===tri.active.id);
    if(stored?.triangleDraft)return {...stored.triangleDraft,step:'pay'};
   }catch{}
  }
  if(page==='checkout'&&!storeGuest&&/^pay-order:\d+$/.test(commerceParams.get('intent')||''))return {...draft,step:'pay',payment:'external',committedRecipient:orderCell()};
  if(!reviewFixture||(page!=='checkout'&&!isRecipientCartReview(commerceParams))||storeGuest)return draft;
  const fixtureDraft={...draft,recipientChosen:true,payerCell:orderCell().id};
  const stage=commerceParams.get('checkoutStage');
  if(stage==='payment'&&reviewFixture==='payment-balance')return {...fixtureDraft,payment:'balance'};
  if(stage==='submit-error'&&reviewFixture==='submit-error')return {...fixtureDraft,payment:'external'};
  if(stage==='bonus'&&reviewFixture==='digital')return {...fixtureDraft,payment:'external',useBonus:true,bonusAmount:'10'};
  if(stage==='card'||stage==='result')return {...fixtureDraft,step:'pay',committedRecipient:orderCell(),payment:reviewFixture==='payment-saved-card'?'saved-card':'external'};
  if(['fulfillment','pickup'].includes(stage)&&!deliveryProfile&&!getProfileSession().guestAccount){
   const addresses=savedAddresses(checkoutExampleAddresses);
   const selected=stage==='fulfillment'&&(addresses.find(a=>a.primary)||addresses[0]);
   return {...fixtureDraft,country:selected?.country||'Германия',city:selected?.city||'Берлин',address:selected?addressText(selected.street,selected.apartment):'',postal:selected?.postal||'',
    regionEdited:true,fulfillment:stage==='pickup'?'showroom':'delivery',addressMode:'profile',reviewAddressBook:true,
    addressDetails:selected||null,deliveryName:selected?.recipient||'',deliveryPhone:selected?.phone||'',deliveryOther:!!selected&&selected.recipient!==draft.recipient,
    pickupName:draft.recipient,pickupPhone:'+49 '+phoneExample('Германия')};
  }
  if(stage==='pickup')return {...fixtureDraft,fulfillment:'showroom'};
  if(stage==='other')return {...draft,recipientChosen:true,forOther:true,recipientLookupRequested:true,account:reviewFixture==='recipient-own'?orderCell().id:reviewFixture==='recipient-missing'?'3000099':'3000098'};
  if(stage||['cells-two','cells-three'].includes(reviewFixture))return {...draft,recipientChosen:true};
  return draft;
 };
 const saveDeliveryProfile=({country,city,address,postalCode})=>{
  const location={country,city,address,postalCode};
  setDeliveryProfile(location);
  setCheckoutDraft(d=>d.regionEdited?d:{...d,...profileDelivery(location)});
 };
 const [cartLines,setCartLines]=useStoredCart('virena-checkout-cart'+cellScope,saved=>{
  if(page==='checkout'&&history.state?.checkoutFlow?.lines)return history.state.checkoutFlow.lines;
  if(reviewFixture)return commerceFixtureLines(reviewFixture);
  const valid=Array.isArray(saved)?saved.filter(line=>(products.some(product=>product.id===line?.productId)||triangleHistory&&line?.productId==='activity')&&Number.isSafeInteger(line.quantity)&&line.quantity>0&&line.productId!=='pulse'&&(line.productId!=='pulse-topup'||(Number.isSafeInteger(line.unitCents)&&line.unitCents>0&&line.quantity===1))).map(line=>line.productId==='a-scan'?{...line,quantity:1}:line):[];
  if(saved===null&&triangleHistory&&tri.active.isMain&&tri.scenario==='no-triangle-free')return [{productId:'a-scan',quantity:1}];
  return checkoutEntry&&!valid.length?[{productId:checkoutEntry==='payment-paid'?'a-scan':'expert',quantity:1}]:valid;
 },marketReview);
 const [triangle,setTriangle]=useStoredCart('virena-checkout-triangle'+cellScope,saved=>{
  if(page==='checkout'&&history.state?.checkoutFlow?.triangle)return history.state.checkoutFlow.triangle;
  if(cartStage==='triangle'&&tri.scenario==='no-triangle-free')return startTriangle();
  return saved&&Array.isArray(saved.left)&&Array.isArray(saved.right)?saved:null;
 },marketReview||cartStage==='triangle');
 const [checkoutDraft,setCheckoutDraft]=useState(initialCheckout);
 const [commerceScenario,setCommerceScenario]=useState(()=>reviewFixture||(marketplace&&paymentOutcomes.includes(requestedCheckout)?requestedCheckout:checkoutEntry||'ready')),[sessionOrders,setSessionOrders]=useState(()=>{
  if(page==='checkout'&&!storeGuest&&commerceParams.get('checkoutStage')==='result'&&['payment-paid','payment-pending'].includes(reviewFixture)){
   const order=createDemoOrder(cartLines,triangleProducts(products),checkoutDraft,'765001');
   return [{...order,status:reviewFixture==='payment-paid'?'paid':'pending'}];
  }
  if(marketReview)return [];
  try{return readSessionOrders(sessionStorage.getItem(sessionOrdersKey));}catch{return [];}
 });
 const [commerceToast,setCommerceToast]=useState('');const commerceTimer=useRef(null),placingOrder=useRef(false);
 const notifyCommerce=(message,duration=3000)=>{clearTimeout(commerceTimer.current);setCommerceToast(message);commerceTimer.current=setTimeout(()=>setCommerceToast(''),duration);};
 useEffect(()=>()=>clearTimeout(commerceTimer.current),[]);
 const [cartAnimation,setCartAnimation]=useState(0);
 const cartCount=cartLines.reduce((n,l)=>n+l.quantity,0);
 const [badgeCount,setBadgeCount]=useState(cartCount),[badgeClosing,setBadgeClosing]=useState(false);
 useLayoutEffect(()=>{if(cartCount){setBadgeCount(cartCount);setBadgeClosing(false);return;}if(!badgeCount)return;setBadgeClosing(true);const timer=setTimeout(()=>{setBadgeCount(0);setBadgeClosing(false);},180);return()=>clearTimeout(timer);},[cartCount]);
 const preserveCartScenario=value=>paymentOutcomes.includes(value)||['cells-two','cells-three'].includes(value)?value:'ready';
 const addProduct=(id,quantity=1)=>{
  if(id==='pulse'){nav('shop','product:pulse');return;}
  const product=products.find(p=>p.id===id);
  if(!product||id==='pulse-topup'||blocked||!Number.isSafeInteger(quantity)||quantity<1)return;
  const add=lines=>changeQuantity(lines,id,(lines.find(l=>l.productId===id)?.quantity||0)+quantity);
  setCartLines(add);setCartAnimation(n=>n+1);setCommerceScenario(preserveCartScenario);
  const progress=statusAfterCart(currentPackage(member,financeScenario),add(cartLines),checkoutDraft.forOther,financeScenario);
  let message=product.name+' в корзине';
  if(!storeGuest&&accountRole==='partner'&&progress.next){
   message+=product.category==='online'?'. В сумму для статуса не входит':progress.remains?'. До статуса «'+progress.next.name+'» осталось '+progress.remains+' €':'. После оплаты — статус «'+progress.earned.name+'»';
  }
  notifyCommerce(message);
 };
 function onPulseTopUp(unitCents){
  if(blocked||!Number.isSafeInteger(unitCents)||unitCents<=0)return;
  setCartLines(lines=>[...lines.filter(l=>l.productId!=='pulse-topup'),{productId:'pulse-topup',quantity:1,unitCents}]);
  setCheckoutDraft(freshCheckout());setCartAnimation(n=>n+1);setCommerceScenario('ready');notifyCommerce('Пополнение добавлено в корзину');
 }
 const onSetQuantity=(id,quantity)=>{setCartLines(lines=>changeQuantity(lines,id,quantity));setCommerceScenario(preserveCartScenario);};
 const removeProduct=id=>{
  const index=cartLines.findIndex(line=>line.productId===id);
  if(index<0)return;
  const removed=cartLines[index];
  setCartLines(lines=>lines.filter(line=>line.productId!==id));setCommerceScenario(preserveCartScenario);
  notifyCommerce(<>{'Товар удалён из корзины · '}<button type="button" className="auth-link" onClick={()=>{setCartLines(lines=>lines.some(line=>line.productId===id)?lines:[...lines.slice(0,index),removed,...lines.slice(index)]);notifyCommerce('Товар возвращён в корзину');}}>Вернуть</button></>,7000);
 };
 const payingOrderId=page==='checkout'?/^pay-order:(\d+)$/.exec(commerceParams.get('intent'))?.[1]:null;
 const existingPayment=payingOrderId&&sessionOrders.find(order=>order.id===payingOrderId);
 const unpaidOrder=payingOrderId&&(marketReview||!isOrderRemoved(payingOrderId))&&ordersFor('unpaid').find(order=>order.id===payingOrderId&&order.status==='awaiting');
 const resumedTriangleId=page==='checkout'?/^resume-triangle:(\d+)$/.exec(commerceParams.get('intent'))?.[1]:null;
 const resumedTriangleOrder=resumedTriangleId&&sessionOrders.find(order=>order.id===resumedTriangleId&&order.status==='awaiting'&&order.cellId===tri.active.id&&!isOrderRemoved(order.id));
 const resumedGroup=resumedTriangleOrder?sessionOrders.filter(order=>order.paymentGroupId===resumedTriangleOrder.paymentGroupId&&order.status==='awaiting'&&!isOrderRemoved(order.id)):[];
 const orderCartLines=order=>(order?.items||[]).map(({productId,quantity,unitCents,bv})=>({
  productId,quantity,bv:order.unknownBV?null:bv,...(productId==='pulse-topup'&&Number.isSafeInteger(unitCents)?{unitCents}:{}),
 }));
 const checkoutTriangle=resumedGroup.length===3?{
  left:orderCartLines(resumedGroup.find(order=>order.cellRole==='left')),
  right:orderCartLines(resumedGroup.find(order=>order.cellRole==='right')),
 }:resumedTriangleId||payingOrderId||reviewFixture?null:triangle;
 const checkoutLines=payingOrderId?orderCartLines(unpaidOrder):resumedTriangleId?orderCartLines(resumedGroup.length===3?resumedTriangleOrder:null):cartLines;
 const withTriangleOrders=order=>order?.paymentGroupId?{...order,triangleOrders:sessionOrders.filter(item=>item.paymentGroupId===order.paymentGroupId)}:order;
 const pendingTriangleOrder=sessionOrders.find(order=>order.status==='pending'&&order.paymentGroupId&&order.cellRole==='main'&&order.cellId===tri.active.id);
 const pendingCartOrder=withTriangleOrders(!reviewFixture&&(triangle&&pendingTriangleOrder||sessionOrders.find(order=>order.status==='pending'
  &&(order.cellId??orderCell().id)===tri.active.id&&!order.paymentGroupId
  &&(order.referringPartner?.id??null)===(referringPartner?.id??null)
  &&order.items.length===cartLines.length&&order.items.every(item=>cartLines.some(line=>line.productId===item.productId&&line.quantity===item.quantity&&(line.productId!=='pulse-topup'||line.unitCents===item.unitCents))))));
 const triangleAwaiting=checkoutTriangle&&(resumedTriangleOrder||sessionOrders.find(order=>order.cellRole==='main'&&order.status==='awaiting'&&order.cellId===tri.active.id));
 const nextOrderId=()=>{
  const used=new Set(sessionOrders.map(order=>Number(order.id)).filter(id=>id>=300001&&id<=999999));
  let next=Math.max(300000,...used)+1;
  if(next>999997)next=300001;
  while(used.has(next)||used.has(next+1)||used.has(next+2))next++;
  return next;
 };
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
   return {...order,status:'awaiting',cellId:id,payerCellId:tri.active.id,recipient:{id,login,name},...(index===0?{triangleDraft:draft}:{}),...(referringPartner?{referringPartner}:{})};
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
  const order={...createDemoOrder(checkoutLines,triangleProducts(products),checkoutDraft,payingOrderId||String(nextId)),status,...(triangleHistory||!tri.active.isMain?{cellId:tri.active.id}:{}),...(referringPartner?{referringPartner}: {})};
  saveCheckoutOrders([order,...sessionOrders]);
  if(status==='paid'&&!payingOrderId)setCartLines([]);
  setCheckoutDraft(freshCheckout());
  nav('confirmation','order:'+order.id);
  queueMicrotask(()=>{placingOrder.current=false;});
 };
 const changeCommerceScenario=value=>{setCommerceScenario(value);setCheckoutDraft(freshCheckout());if(['empty','single','many','physical','digital','fulfillment-error','recipient-ready','cells-two','cells-three','guest-code','guest-email','guest-deleted','payment-ready','payment-failed','payment-pending','payment-paid','payment-balance','payment-balance-insufficient','payment-saved-card'].includes(value))setCartLines(value==='empty'?[]:(value==='many'?products.filter(p=>!['training','pulse','pulse-topup'].includes(p.id)):(value==='digital'||value==='recipient-ready'||value.startsWith('payment-')||value.startsWith('guest-'))?products.filter(p=>p.category==='online'&&!['training','pulse','pulse-topup'].includes(p.id)):products.filter(p=>p.id==='expert')).map(p=>({productId:p.id,quantity:1})));};
 const [financeHistoryCount,setFinanceHistoryCount]=useState(null);
 const [financeIdeas,setFinanceIdeas]=useState(()=>new URLSearchParams(location.search).has('financeIdeas'));
 const [financeView,setFinanceView]=useState(()=>new URLSearchParams(location.search).get('financeView')==='history'?'history':'overview');
 const [tip,setTip]=useState(null);
 const {photo:sessionPhoto,emailVerified,createdAtCheckout,personal:sessionPersonal,guestAccount}=useProfileSession();
 const defaultAvatarPhoto=commerceParams.get('avatar')==='empty'||commerceParams.get('member')==='newcomer'?'':profilePhoto;
 const avatarPhoto=sessionPhoto===undefined?defaultAvatarPhoto:sessionPhoto;
 const setAvatarPhoto=photo=>updateProfileSession({photo});
 const [profileTab,setProfileTab]=useState(readProfileTab),[profileScenario,setProfileScenario]=useState(()=>readCabinetScenario('profileScenario',profileScenarios));
 const leaveGuard=useRef(null),acceptedUrl=useRef(location.href);
 const registerGuard=useCallback(fn=>{leaveGuard.current=fn;},[]);
 const guarded=action=>leaveGuard.current?leaveGuard.current(action):action();
 const logout=()=>guarded(()=>{
  tri.select(tri.slots[0].id);
  try{sessionStorage.removeItem(marketCellKey);}catch{}
  setMarketCell('');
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
 const [invitationsSession,setInvitationsSession]=useState(()=>{
  try{return {...{notes:{},reminders:{}},...JSON.parse(localStorage.getItem('virena-invitations-session')||'{}')};}
  catch{return {notes:{},reminders:{}};}
 });
 useEffect(()=>{try{localStorage.setItem('virena-invitations-session',JSON.stringify(invitationsSession));}catch{}},[invitationsSession]);
 const [participantsScenario,setParticipantsScenario]=useState(()=>readCabinetScenario('participantsScenario',participantsScenarios));
 const [participantsView,setParticipantsView]=useState({scope:'all',query:'',side:[],state:[],pack:[],page:1,pageSize:10,sortKey:'',sortDirection:'asc'}),participantsScroll=useRef(0);
 useLayoutEffect(()=>{if(page==='participants'){const el=root.current?.querySelector('.cab-main');if(el)el.scrollTop=participantsScroll.current;}},[page]);
 const [treeSession,setTreeSession]=useState(()=>({sides:readPlacementSides(),registered:[]}));
 const invitationRecords=useInviteRecords();
 const invitationCells=useMemo(()=>placedCells(invitationRecords),[invitationRecords]);
 const inviteSponsor={login:genealogyCells[0].login,name:genealogyCells[0].name,path:''};
 useEffect(()=>{savePlacementSides(treeSession.sides);},[treeSession.sides]);
 useEffect(()=>{
  const sync=e=>{if(e.key==='virena-local-placement-v1')setTreeSession(s=>({...s,sides:readPlacementSides()}));};
  window.addEventListener('storage',sync);return ()=>window.removeEventListener('storage',sync);
 },[]);
 const [treeScenario,setTreeScenario]=useState(()=>readCabinetScenario('treeScenario',treeScenarios)),[treeCell,setTreeCell]=useState('');
 const [marketCell,setMarketCell]=useState(readMarketCell);
 const triangleCellPath=triangleTreePath(tri.active);
 const placementSide=treeSession.sides[triangleCellPath]||(triangleCellPath==='R'?'R':'L');
 const onPlacementChange=(side,path=triangleCellPath)=>setTreeSession(s=>({...s,sides:{...s.sides,[path]:side}}));
 function selectOwnCell(path){
  setTreeCell(path);
  const triangleCell=tri.cells.find(cell=>triangleTreePath(cell)===path);
  if(triangleCell)tri.select(triangleCell.id);
  setMarketCell(path);
  try{sessionStorage.setItem(marketCellKey,path);}catch{}
 }
 const [headerTheme,setHeaderTheme]=useState(()=>localStorage.getItem('virena-theme')||'system');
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
 const resultOrder=page==='checkout'&&commerceParams.get('checkoutStage')==='result'?sessionOrders.find(order=>order.id==='765001'):null;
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
 const marketEligiblePartner=!storeGuest&&!blocked&&accountRole==='partner';
 const marketAccountCell=marketEligiblePartner&&!guestAccount?(triangleCellPath||marketCell):'';
 const marketIdentity=ownedOrderCells('cells-three',guestAccount)[marketAccountCell==='L'?1:marketAccountCell==='R'?2:0];
 const marketRank=marketEligiblePartner&&memberStates[member]?.package?(genealogyCells.find(cell=>cell.path===marketAccountCell)?.rank||0):0;
 const marketCountry=sessionPersonal?.country||profileInitialData.personal.country;
 const marketPurchases=useMemo(()=>{
  if(storeGuest)return [];
  const records=[...(!guestAccount&&!marketAccountCell?ordersFor():[]),...sessionOrders];
  return [...new Set(records.filter(order=>['paid','partial','returned'].includes(order.status)&&(order.recipient?order.recipient.id===marketIdentity?.id:!marketAccountCell))
   .flatMap(order=>order.items).filter(item=>item.productId&&!item.gift&&returnedQuantity(item)<item.quantity).map(item=>item.productId))];
 },[storeGuest,guestAccount,marketAccountCell,sessionOrders,marketIdentity?.id]);
 const marketEligibility={country:marketCountry,stars:marketRank,products:marketPurchases};
 const marketOfferState=commerceParams.get('offerState');
 const marketOfferCount=!marketplace||marketOfferState==='empty'?'':marketOfferBadge({storeGuest:storeGuest||marketOfferState==='user-missing',blocked,accountRole,eligibility:marketEligibility,language,offerAccount:offersAccount});
 const inbox=useInbox(accountRole!=='partner');
 const [mobile,setMobile]=useState(false),[collapsed,setCollapsed]=useState(()=>window.matchMedia('(max-width: 1200px)').matches),[popup,setPopup]=useState(()=>{const value=new URLSearchParams(location.search).get('menu');return ['profile','language','notifications','services','theme'].includes(value)?value:'';});

 useEffect(()=>{const query=window.matchMedia('(max-width: 1200px)');const update=e=>setCollapsed(e.matches);query.addEventListener('change',update);return()=>query.removeEventListener('change',update);},[]);
 useEffect(()=>{const query=window.matchMedia('(min-width: 721px)');const update=e=>{if(e.matches)setMobile(false);};query.addEventListener('change',update);return()=>query.removeEventListener('change',update);},[]);
 const ResourcePage=resourcePages[page];
 const openMarketOffers=()=>{
  if(page!=='store-offers'){nav('store-offers');return;}
  if(!['campaign','offerTab','offerState'].some(key=>commerceParams.has(key)))return;
  const url=new URL(location.href);
  for(const key of ['campaign','offerTab','offerState'])url.searchParams.delete(key);
  location.assign(url.href);
 };
 const nav=(key,purpose='',entryState={},financeTarget='overview')=>{
  if(key==='shop'&&purpose==='triangle-purchase'){
   const url=new URL(location.href);
   url.searchParams.set('tab','store');url.searchParams.set('page','cart');url.searchParams.set('member','partner');url.searchParams.delete('intent');
   location.assign(url.href);return;
  }
  if(isStoreAccountPage(key)&&key===page){setPopup('');return;}
  if(key==='cart'){
   const url=new URL(location.href);
   if(url.searchParams.get('page')!=='cart'){
    const previous=location.href;
    url.searchParams.set('tab','store');url.searchParams.set('page','cart');
    for(const param of ['product','intent','checkoutStage'])url.searchParams.delete(param);
    history.pushState({cartReturn:previous},'',url);acceptedUrl.current=url.href;
   }
   setPopup('');setMobile(false);setCartOpen(true);return;
  }
  if(marketplace&&storeGuest&&!isMarketplacePage(key,purpose)){onAuth?.('overview');return;}
  guarded(()=>{setCartOpen(false);setIntent(purpose);setTip(null);setFinanceIdeas(false);setFinanceView(financeTarget);setPage(key);setCheckoutStudy(false);setMobile(false);setPopup('');const url=new URL(location.href);url.searchParams.set('tab',isMarketplacePage(key,purpose)?'store':'cabinet');url.searchParams.set('page',key);url.searchParams.delete('checkoutStage');if(key==='checkout'&&entryState.checkoutStage)url.searchParams.set('checkoutStage',entryState.checkoutStage);for(const param of ['product','category','q','financeView','financeIdeas','checkoutStudy','checkoutScenario','menu','calendarView','event','offersTab','financeTab','accountScenario','campaign','offerTab','offerState'])url.searchParams.delete(param);if(key==='finances'&&financeTarget==='history')url.searchParams.set('financeView','history');if(key!=='news')url.searchParams.delete('newsScenario');if(key!=='offers')url.searchParams.delete('offersScenario');if(key!=='calendar')url.searchParams.delete('calendarScenario');if(key==='shop'&&purpose.startsWith('product:')){url.searchParams.set('product',purpose.slice(8));url.searchParams.delete('intent');}else if(purpose)url.searchParams.set('intent',purpose);else url.searchParams.delete('intent');if(profilePages[key]){const nextTab=key==='profile'&&purpose==='verify'?'contacts':profilePages[key];setProfileTab(nextTab);url.searchParams.set('profileTab',nextTab);}else url.searchParams.delete('profileTab');history.pushState(entryState,'',url);acceptedUrl.current=url.href;window.dispatchEvent(new PopStateEvent('popstate'));});};
 useEffect(()=>{const back=()=>{const target=location.href,targetState=history.state;const apply=()=>{history.replaceState(targetState,'',target);acceptedUrl.current=target;const q=new URLSearchParams(location.search);configureTriangle(q.get('triangleScenario')||'ready',q.get('triangleRun')||'');setAccountScenario(readStoreAccountScenario(q.get('page'),q));setOffersScenario(readOffersScenario());setRetryingOffers(false);setCalendarScenario(readCalendarScenario());setCalendarRetrying(false);setNewsScenario(getNewsScenario(q));setNewsRetrying(false);setNewsReadError(false);setMember(normalizeMember(q.get('member')));setIntent(q.get('intent')||'');setCheckoutStudy(q.get('checkoutStudy')==='1');setCartOpen(q.get('page')==='cart'||q.get('intent')==='open-cart'||isRecipientCartReview(q));setPage(q.get('page')==='cart'||isRecipientCartReview(q)?'shop':pages[q.get('page')]?q.get('page'):'overview');setProfileTab(readProfileTab());setFinanceView(q.get('financeView')==='history'?'history':'overview');setFinanceIdeas(q.has('financeIdeas'));setMobile(false);setPopup('');};if(leaveGuard.current&&target!==acceptedUrl.current){history.replaceState({},'',acceptedUrl.current);leaveGuard.current(apply);}else apply();};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);},[]);
 useLayoutEffect(()=>{const update=()=>{if(root.current)root.current.style.setProperty('--cabinet-height',`${innerHeight-root.current.getBoundingClientRect().top}px`);};update();const ro=new ResizeObserver(update);const header=document.querySelector('#root>header');if(header)ro.observe(header);const toolbar=document.querySelector('.cab-overview-toolbar,.cab-profile-toolbar');if(toolbar)ro.observe(toolbar);window.addEventListener('resize',update);return()=>{ro.disconnect();window.removeEventListener('resize',update);};},[page]);
 const marketThemeOpen=marketplace&&popup==='market-theme';
 const closeMarketTheme=useCallback(()=>{setPopup('profile');requestAnimationFrame(()=>pop.current?.querySelector('[aria-controls="market-theme-menu"]')?.focus());},[]);
 const headerPopoverId=marketThemeOpen?'cab-account-actions':{profile:'cab-account-actions',notifications:'cab-notifications-panel',services:'cab-services-menu',theme:'cab-theme-menu','market-language':'market-language-panel'}[popup];
 useEffect(()=>{if(marketThemeOpen)pop.current?.querySelector('#market-theme-menu button[aria-pressed="true"]')?.focus();},[marketThemeOpen]);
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
    if(marketThemeOpen){closeMarketTheme();return;}
    if(popup){const trigger=popup==='language'?languageMenu.current?.querySelector('[aria-controls="cab-language-panel"]'):headerPopoverTrigger(pop.current,headerPopoverId);setPopup('');trigger?.focus();return;}
    if(mobile)setMobile(false);
   }
   if(!mobile||e.key!=='Tab')return;
   const panel=drawer.current;
   const controls=[...panel.querySelectorAll('a[href],button:not(:disabled),summary')]
    .filter(control=>control.getClientRects().length&&!control.closest('[inert]'));
   const active=document.activeElement;
   if(!panel.contains(active)||active===controls.at(e.shiftKey?0:-1)){
    e.preventDefault();
    controls.at(e.shiftKey?-1:0)?.focus();
   }
  };
  document.addEventListener('keydown',key);
  return()=>document.removeEventListener('keydown',key);
 },[mobile,popup,marketThemeOpen,headerPopoverId,closeMarketTheme]);
 const icon=name=>{if(name==='alt-arrow-right')return <span className="cab-chevron" aria-hidden="true" dangerouslySetInnerHTML={{__html:compactChevron}}/>;const url=solarAssets['./assets/navigation/'+name+'-linear.svg'];return url?<span className="cab-solar-icon" aria-hidden="true" style={{maskImage:'url('+JSON.stringify(url)+')',WebkitMaskImage:'url('+JSON.stringify(url)+')'}}/>:<Shared.Icon name={name}/>;};
 const showTip=e=>{if(!collapsed||mobile)return;const button=e.target.closest('.cab-nav-item');if(!button)return;const r=button.getBoundingClientRect();setTip({label:button.getAttribute('aria-label')||button.textContent.trim(),x:r.right+12,y:Math.max(24,Math.min(innerHeight-24,r.top+r.height/2))});};
 const changeFinanceView=view=>{setFinanceIdeas(false);setFinanceView(view);setMobile(false);setTip(null);const url=new URL(location.href);url.searchParams.delete('financeIdeas');if(view==='history')url.searchParams.set('financeView','history');else url.searchParams.delete('financeView');if(url.href!==location.href)history.pushState({},'',url);acceptedUrl.current=url.href;};
 const item=(key,nested=false,label=sidebarLabels[key]||pages[key][0])=>{
  const active=page===key&&(key!=='finances'||financeView==='overview');
  const glyph=sidebarIcons[key]?<span className="cab-nav-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:sidebarIcons[key]}}/>
   :active&&activeNavIcons[key]?<span className="cab-nav-filled" data-icon={key}><Shared.Icon name={activeNavIcons[key]}/></span>:icon(pages[key][1]);
  const count=key==='offers'?newOffers:key==='news'?unreadNews.length:0;
  return <SidebarItem key={key} data-section={key} label={label} icon={glyph} active={active} nested={nested}
   count={count} countLabel={key==='offers'?`Новых акций: ${count}`:`Непрочитанных: ${count}`}
   aria-describedby={collapsed&&tip?.label===label?'cab-nav-tooltip':undefined} onClick={()=>nav(key)}/>;
 };
 const historySelected=page==='finances'&&financeView==='history'&&!financeIdeas;
 const navGroup=(label,iconName,keys,always=false)=><details className="cab-section-menu" open={always||keys.includes(page)||undefined}>
  <summary aria-label={label} onClick={e=>{if(!e.currentTarget.parentElement.open){e.preventDefault();e.currentTarget.parentElement.open=true;nav(keys[0]);}}}>{icon(iconName)}<span>{label}</span><DisclosureChevron/></summary>{keys.flatMap(key=>key==='finances'?[<SidebarItem key="finance-history" data-section="finance-history" label="Операции" nested active={historySelected} onClick={()=>nav('finances','',{},'history')} icon={<span className={historySelected?'cab-nav-filled':'cab-nav-icon'} aria-hidden="true" dangerouslySetInnerHTML={{__html:(historySelected?historyClockSelected:historyClock).replaceAll('"black"','"currentColor"')}}/>}/>,item(key,true)]:[item(key,true)])}
 </details>;
 const openService=id=>nav('access',id);
 const openCart=()=>nav('shop','open-cart');
 const openTheme=()=>setPopup(popup==='theme'?'':'theme');
 const selectTheme=value=>{onTheme(value);setHeaderTheme(value);if(marketThemeOpen)closeMarketTheme();else setPopup('');};
 const renderThemeOptions=()=>themeOptions.map(([value,label,iconName])=><button type="button" key={value} aria-pressed={headerTheme===value} onClick={()=>selectTheme(value)}>{icon(iconName)}{label}</button>);
 const ownCells=path=>{if(path===null){nav('triangle');return;}if(path)setTreeScenario('own-cells');selectOwnCell(path);nav('genealogy',path?'own-cells':'');};
 const accountAvatar=()=><button className="cab-avatar" data-account-state={marketplace?undefined:member==='grace'||member==='partner-no-package'||member==='newcomer'?'attention':member==='frozen'||member==='deactivated'?'inactive':'ready'} aria-haspopup="menu" aria-controls="cab-account-actions" aria-label="Меню профиля" aria-expanded={popup==='profile'||marketThemeOpen} onClick={()=>setPopup(popup==='profile'||marketThemeOpen?'':'profile')}><>{avatarPhoto?<img src={avatarPhoto} alt=""/>:<span className="cab-avatar-initials">{profileInitials}</span>}</></button>;
 const headerAction=(label,icon,onClick,{expanded,controls,className,badge,children}={})=><HeaderIconButton Shared={Shared}
  group={db.components.find(c=>c.name==='Boris / Icon button')} tone={design==='soft'?'Soft':'Outline'}
  tooltip={marketplace} {...{label,icon,onClick,expanded,controls,className,badge,children}}/>;
 const headerTitle=!marketplace&&page==='overview'?`Здравствуйте, ${newcomerDemo.name.split(' ')[0]}!`:profilePages[page]?'Мой профиль':page==='finances'&&financeIdeas?'Финансы · варианты':page==='finances'&&financeView==='history'?'История операций':pages[page][0];
 const headerCount=page==='finances'&&financeView==='history'?financeHistoryCount:page==='shop'&&!intent?catalogCount:null;
 const cartLabel=cartCount?`Корзина · ${cartCount} товаров`:'Корзина';
 const badgeText=count=>count>99?'99+':count;
 usePageSkeleton(root,[page,profileTab,financeView,page==='knowledge'?'':intent].join(':'),{enabled:!['overview','locations','service-centers','calendar'].includes(page)&&(page!=='news'||newsScenario==='ready')&&(page!=='offers'||offersScenario==='ready'),selector:profilePages[page]||isStoreAccountPage(page)?'.profile-content':'.cab-main',loading:(profilePages[page]?profileScenario:({overview:overviewScenario,participants:participantsScenario,genealogy:treeScenario,invitations:invitationsScenario,finances:financeScenario,orders:ordersScenario,checkout:commerceScenario,confirmation:commerceScenario}[page]))==='loading'});
 const reviewInvite=record=>nav('invitations',record.id);
 const reviewEnabled=commerceParams.get('inviteReview')==='1';
 if(!marketplace&&blocked)return <AccessPanel Shared={Shared} db={db} standalone intent="blocked" onExit={logout}/>;
 if(!marketplace&&page==='access'&&commerceParams.get('surface')==='product')return <AccessPanel Shared={Shared} db={db} standalone intent={intent} navigate={nav}/>;
 if(reviewEnabled&&page==='invitations'&&intent.startsWith('accept-invitation:')){
  const record=invitationRecords.find(r=>r.id===intent.slice('accept-invitation:'.length));
  return <InviteRecipient key={intent} {...{record,Shared,db}} onReturn={()=>record?reviewInvite(record):nav('invitations')}/>;
 }
 const rhythmTrial=(commerceParams.get('rhythm')==='1'||(!marketplace&&commerceParams.get('gumloop')==='1'))&&(page==='overview'||(page==='notifications'&&intent==='settings'));
 return <>{tri.notice&&page!=='triangle'&&<div className="auth-toast" role="status">{tri.notice}</div>}{commerceToast&&!cartOpen&&createPortal(<div className="auth-toast" role="status">{commerceToast}</div>,document.body)}{settingsTarget&&createPortal(<>{reviewEnabled&&page==='invitations'&&invitationRecords.length>0&&<div className="cab-overview-toolbar"><label>Открыть ссылку из письма<select value="" onChange={event=>nav('invitations','accept-invitation:'+event.target.value)}><option value="" disabled>Выберите приглашённого</option>{invitationRecords.map(record=><option key={record.id} value={record.id}>{record.name} · {record.email}</option>)}</select></label></div>}{page==='calendar'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние календаря" value={calendarScenario} onChange={e=>changeCalendarScenario(e.target.value)}>{Object.entries(calendarScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='offers'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние акций" value={offersScenario} onChange={e=>changeOffersScenario(e.target.value)}>{Object.entries(offersScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='news'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние новостей" value={newsScenario} onChange={e=>changeNewsScenario(e.target.value)}>{Object.entries(newsScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{(['shop','cart','checkout','confirmation'].includes(page))&&<div className="cab-overview-toolbar">{marketplace&&<label>Посетитель<select aria-label="Посетитель каталога" value={storeGuest?'guest':'signed-in'} onChange={e=>onStoreGuestChange?.(e.target.value==='guest')}><option value="signed-in">Авторизован</option><option value="guest">Гость</option></select></label>}<label>Состояние<select aria-label="Состояние корзины" value={commerceScenario} onChange={e=>changeCommerceScenario(e.target.value)}>{Object.entries({ready:'Основной сценарий',empty:'Пусто',single:'Один товар',many:'Все товары',physical:'Физический товар',digital:'Программное обеспечение',loading:'Загрузка',error:'Ошибка загрузки','submit-error':'Ошибка оформления','fulfillment-error':'Ошибка получения','payment-ready':'Платёжная форма · тестовые данные','payment-balance':'Балансовый счёт · тестовый остаток','payment-balance-insufficient':'Балансовый счёт · недостаточно средств','payment-saved-card':'Сохранённая карта · тестовый номер','payment-failed':'Платёж отклонён · сценарий','payment-pending':'Платёж проверяется · сценарий','payment-paid':'Платёж подтверждён · сценарий','recipient-ready':'Другой получатель · VR-100081','cells-two':'Свои ячейки · основная и правая','cells-three':'Свои ячейки · три позиции','guest-code':'Короткая регистрация · проверка телефона','guest-email':'Короткая регистрация · существующий email','guest-deleted':'Короткая регистрация · удалённый аккаунт','recipient-missing':'Получатель не найден','recipient-unverified':'Email получателя не подтверждён','recipient-blocked':'Получатель заблокирован','recipient-rate-limit':'Лимит поиска получателя'}).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='orders'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние покупок" value={ordersScenario} onChange={e=>setOrdersScenario(e.target.value)}>{Object.entries(ordersScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='finances'&&!financeIdeas&&<div className="cab-overview-toolbar"><a href="?tab=cabinet&page=finances&financeIdeas=1">50 вариантов дизайна</a><label>Владелец<select aria-label="Владелец финансов" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Состояние<select aria-label="Состояние финансов" value={financeScenario} onChange={e=>{setFinanceScenario(e.target.value);setFinanceSession(makeFinanceSession(e.target.value));}}>{Object.entries(financeScenarios).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>}{page==='invitations'&&<div className="cab-overview-toolbar"><label>Владелец<select aria-label="Владелец приглашений" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Состояние<select aria-label="Состояние приглашений" value={invitationsScenario} onChange={e=>setInvitationsScenario(e.target.value)}>{Object.entries(invitationsScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='participants'&&<div className="cab-overview-toolbar"><label>Состояние<select aria-label="Состояние списка участников" value={participantsScenario} onChange={e=>setParticipantsScenario(e.target.value)}>{Object.entries(participantsScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='genealogy'&&new URLSearchParams(location.search).get('cards')!=='ideas'&&<div className="cab-overview-toolbar"><a href="?tab=cabinet&page=genealogy&cards=ideas">Варианты карточки ↗</a><label>Участник<select aria-label="Участник дерева" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Сценарий<select aria-label="Сценарий дерева" value={treeScenario} onChange={e=>{setTreeScenario(e.target.value);setTreeCell('');}}>{Object.entries(treeScenarios).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>}{profilePages[page]&&<div className="cab-overview-toolbar cab-profile-toolbar"><label>Фото<select aria-label="Фото профиля" value={avatarPhoto?'loaded':'empty'} onChange={e=>setAvatarPhoto(e.target.value==='empty'?'':profilePhoto)}><option value="loaded">Загружено</option><option value="empty">Без фото</option></select></label><label>Состояние профиля<select aria-label="Состояние профиля" value={profileScenario} onChange={e=>setProfileScenario(e.target.value)}>{Object.entries(profileScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}{page==='overview'&&<div className="cab-overview-toolbar"><label>Участник<select aria-label="Участник" value={member} onChange={e=>changeMember(e.target.value)}>{Object.entries(memberStates).map(([key,state])=><option key={key} value={key}>{state.label}</option>)}</select></label><label>Состояние<select aria-label="Состояние" value={overviewScenario} onChange={e=>setOverviewScenario(e.target.value)}>{Object.entries(overviewScenarios).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>}</>,settingsTarget)}<div ref={root} data-cabinet-page={page} data-design-revision="after" data-rhythm-trial={rhythmTrial||undefined} className={'cabinet'+(marketplace?' marketplace profile':'')+(collapsed?' is-collapsed':'')+(mobile?' menu-open':'')}>
 {!marketplace&&<div className="cab-scrim" aria-hidden="true" onClick={()=>setMobile(false)}/>}
 {!marketplace&&<aside onPointerOver={showTip} onPointerLeave={()=>setTip(null)} onFocusCapture={showTip} onBlurCapture={()=>setTip(null)} onScroll={()=>setTip(null)} ref={drawer} id="cab-navigation" className="cab-sidebar" aria-label="Разделы кабинета" role={mobile?'dialog':undefined} aria-modal={mobile||undefined}>
 <a className="cab-brand" href="?tab=cabinet&page=overview" aria-label="Virena – на главную" style={{textDecoration:'none'}} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();nav('overview');}}><VirenaWordmark className="cab-wordmark" alt=""/><img className="cab-mark" src={mark} alt=""/><span>Бизнес-центр</span></a>
 <button className="cab-mobile-close cab-icon-button" aria-label="Закрыть навигацию" onClick={()=>setMobile(false)}><Shared.Icon name="Cross"/></button>
 <nav className="cab-nav" aria-label="Основная навигация">
  {item('overview')}
  {navGroup('Покупки','bag-linear',cabinetGroups.purchases)}
  {item('calendar')}{item('news')}
  {accountRole==='partner'&&navGroup('Мой бизнес','widget',cabinetGroups.business,true)}
  {navGroup('Обучение','book',cabinetGroups.learning)}
  {navGroup('Презентация','presentation-graph',cabinetGroups.presentation)}
  {item('knowledge')}
  {navGroup('Поддержка','chat-round-dots',cabinetGroups.support)}
  {accountRole!=='partner'&&<CabinetButton Shared={Shared} db={db} size="40" label="Стать партнёром" tone="Primary" onClick={()=>nav('shop','activity')}/>}
 </nav>
 <div className="cab-sidebar-bottom"><div className="cab-mobile-sidebar-actions"><button className="cab-nav-item" onClick={()=>{onTheme();}}><Shared.Icon name={dark?'sun-linear':'moon-linear'}/><span>{dark?'Светлая тема':'Тёмная тема'}</span></button><button className="cab-nav-item" onClick={()=>nav('notifications')}><Shared.Icon name="bell-linear"/><span>Уведомления</span></button><button className="cab-nav-item" onClick={()=>nav('shop')}>{icon('shop')}<span>Маркетплейс</span></button></div><div className="cab-language-menu" ref={languageMenu}><button type="button" className="cab-nav-item" aria-label="Язык" aria-expanded={popup==='language'} aria-controls="cab-language-panel" onClick={()=>setPopup(popup==='language'?'':'language')}><span className="demo-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:globeIcon}}/><span>Язык</span></button>{popup==='language'&&<div id="cab-language-panel" className="cab-popover cab-language-popover"><LanguageOptions value={language} className="cab-language-option"
  icons={{ru:<RoundFlag src={ruFlag}/>,en:<RoundFlag src={enFlag}/>}}
  selectedIcon={<Shared.Icon name="check-circle-linear"/>}
  onChange={code=>{setLocale(code);setPopup('');languageMenu.current?.querySelector('button')?.focus();}}/></div>}</div><div className="cab-collapse-slot"><button type="button" className="cab-sidebar-toggle" aria-label={collapsed?'Развернуть меню':'Свернуть меню'} title={collapsed?'Развернуть меню':'Свернуть меню'} aria-expanded={!collapsed} onClick={()=>{setTip(null);setCollapsed(!collapsed);}}>{icon(collapsed?'panel-left-open':'panel-left-close')}<span className="cab-collapse-label">Свернуть меню</span></button></div></div>
 </aside>}
 <div className="cab-body" inert={mobile||undefined}>
 <ProductHeader {...{marketplace,mobile,menuButton}} title={headerTitle} count={headerCount} actionsRef={pop} popoverId={headerPopoverId} secondaryPopoverId={marketThemeOpen?'market-theme-menu':undefined}
  onHome={()=>nav(marketplace?'shop':'overview')} menuIcon={icon('panel-left-open')} onMenu={()=>setMobile(true)}>
 {marketplace&&!storeGuest&&!blocked&&member!=='deactivated'&&page!=='confirmation'&&!(page==='checkout'&&checkoutDraft.step==='pay')&&<StatusProgress scenario={financeScenario} Shared={Shared} db={db} current={accountRole==='partner'?currentPackage(member,financeScenario):null} lines={cartLines} forOther={checkoutDraft.forOther} member={member} navigate={nav}/>}
 {marketplace&&<StoreSearch Shared={Shared} db={db} onOpen={()=>setPopup('')}/>}
 {marketplace&&<>{headerAction('Акции',icon('tag'),openMarketOffers,{
  className:'market-action-count',
  badge:marketOfferCount&&<small className="cab-nav-count"
   aria-label={`${storeGuest?'Действующих':'Новых'} акций: ${marketOfferCount}`}>{marketOfferCount}</small>,
 })}</>}
 {!marketplace&&headerAction(cartLabel,icon('cart'),openCart,{
  className:'cab-bc-cart cab-desktop',badge:cartCount>0&&<small className="cab-nav-count" aria-hidden="true">{badgeText(cartCount)}</small>,
 })}
 {marketplace&&headerAction('Список желаний',<WishlistIcon/>,()=>storeGuest?setWishSignInOpen(true):nav('account-wishlist'),{
  className:'cab-wishlist-trigger',badge:!storeGuest&&<WishCount/>,
 })}
 {marketplace&&headerAction(cartLabel,icon('cart'),()=>nav('cart'),{
  className:isStoreAccountPage(page)?'cab-cart-trigger cab-account-cart':'cab-cart-trigger',
  badge:(cartCount>0||badgeCount>0)&&<span key={cartAnimation} className={'cab-cart-badge'+(badgeClosing?' is-closing':cartAnimation?' is-added':'')} aria-hidden="true"><span className="cab-nav-count">{badgeText(cartCount||badgeCount)}</span></span>,
 })}
 {marketplace&&headerAction('Язык',<span className="demo-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:globeIcon}}/>,()=>setPopup(popup==='market-language'?'':'market-language'),{
  expanded:popup==='market-language',controls:'market-language-panel',
 })}
 {(!marketplace||storeGuest)&&headerAction('Тема',<Shared.Icon name={dark?'sun-linear':'moon-linear'}/>,openTheme,{
  className:marketplace?undefined:'cab-desktop',expanded:popup==='theme',controls:'cab-theme-menu',
 })}
 {marketplace&&storeGuest&&<CabinetButton Shared={Shared} db={db} label="Войти" tone="Primary" size="40" onClick={()=>onAuth?.(isStoreAccountPage(page)?'account':'store')}/>}
 {marketplace&&popup==='market-language'&&<div id="market-language-panel" className="cab-popover cab-language-popover" data-header-popover>
  <LanguageOptions value={language} className="cab-language-option" icons={{ru:<RoundFlag src={ruFlag}/>,en:<RoundFlag src={enFlag}/>}}
   selectedIcon={<Shared.Icon name="check-circle-linear"/>} onChange={code=>{setLocale(code);setPopup('');headerPopoverTrigger(pop.current,'market-language-panel')?.focus();}}/>
 </div>}
 {marketplace&&!storeGuest&&<><span className="market-account-trigger" data-header-tooltip="Меню профиля">{accountAvatar()}</span>
  <ProfileMenu open={popup==='profile'||marketThemeOpen} themeOpen={marketThemeOpen} Shared={Shared} photo={avatarPhoto} page={page} marketplace member={accountRole==='partner'?member:'client'} rank={accountRole==='partner'?offerStars:0} treeScenario={treeScenario} activeCell={triangleCellPath||treeCell} triangleCells={tri.cells} onOwnCells={ownCells} navigate={nav} onClose={()=>setPopup('')} onLogout={logout} dark={dark} onThemeMenu={()=>marketThemeOpen?closeMarketTheme():setPopup('market-theme')}/>
  {marketThemeOpen&&<div id="market-theme-menu" className="cab-popover" data-header-popover>
   <div className="cab-chrome-menu" role="group" aria-label="Тема интерфейса">
    <button type="button" className="market-theme-back" onClick={closeMarketTheme}>{icon('arrow-left')}К профилю</button>
    {renderThemeOptions()}
   </div>
  </div>}
 </>}
 {!marketplace&&<>{headerAction('Сервисы',icon('Grid'),()=>setPopup(popup==='services'?'':'services'),{className:'cab-desktop',expanded:popup==='services',controls:'cab-services-menu'})}
 {headerAction(inbox.count?'Уведомления: '+inbox.count+' непрочитанных':'Уведомления',<Shared.Icon name="bell-linear"/>,()=>setPopup(popup==='notifications'?'':'notifications'),{
  className:'cab-notification-control',expanded:popup==='notifications',controls:'cab-notifications-panel',
  badge:inbox.count>0&&<b className="cab-cart-count" aria-hidden="true">{inbox.count}</b>,
  children:<>{popup==='notifications'&&<div className="cab-popover cab-notifications-menu" data-header-popover id="cab-notifications-panel">
   <NotificationCenter Shared={Shared} db={db} compact inbox={inbox} navigate={nav} restricted={accountRole!=='partner'}/>
  </div>}</>,
 })}
 {accountAvatar()}
 <ProfileMenu open={popup==='profile'} Shared={Shared} photo={avatarPhoto} page={page} member={member} rank={offerStars} treeScenario={treeScenario} activeCell={triangleCellPath||treeCell} triangleCells={tri.cells} onOwnCells={ownCells} onThemeMenu={openTheme} onCabinetCart={openCart} navigate={nav} onClose={()=>setPopup('')} onLogout={logout} dark={dark} onTheme={onTheme} onServices={()=>setPopup('services')}/>
 {popup==='services'&&<div className="cab-popover" data-header-popover id="cab-services-menu">
 <div className="cab-chrome-menu" role="group" aria-label="Сервисы">
  <button type="button" onClick={()=>nav('shop')}>{icon('shop')}Маркетплейс</button><button type="button" onClick={()=>openService('pulse')}>{icon('headphones-round')}Virena Pulse</button><button type="button" onClick={()=>openService('a-scan')}><Shared.Icon name="phone-linear"/>A-Scan</button>
 </div>
 </div>}
 </>}
 {popup==='theme'&&(!marketplace||storeGuest)&&<div className="cab-popover" data-header-popover id="cab-theme-menu">
  <div className="cab-chrome-menu" role="group" aria-label="Тема интерфейса">{renderThemeOptions()}</div>
 </div>}
 </ProductHeader>
 <main className="cab-main" key={isStoreAccountPage(page)?'store-account':profilePages[page]?'profile':page}>
 {page==='overview'&&((createdAtCheckout&&emailVerified===false)||['email-reminder','email-resend-error'].includes(commerceParams.get('authReview'))&&emailVerified!==true)&&<div className="overview email-reminder"><BannerCard label="Подтвердите email" title="Подтвердите email" description="Подтвердите адрес, указанный при регистрации в магазине." icon={icon('letter-linear')} action={<div className="email-reminder-actions">
  <CabinetButton Shared={Shared} db={db} label="Перейти к подтверждению" tone="Primary" onClick={()=>nav('profile','verify')}/>
  <CabinetButton Shared={Shared} db={db} label="Отправить письмо повторно" onClick={()=>{
   if(commerceParams.get('authReview')==='email-resend-error'){notifyCommerce('Не удалось отправить письмо повторно. Попробуйте позже.');return;}
   if(!(getProfileSession().emailResendAt>Date.now()))updateProfileSession({emailResendAt:Date.now()+60000});
   nav('profile','verify');
  }}/>
 </div>}/></div>}

 {!marketplace&&<h1 className="cab-mobile-title">{profilePages[page]?'Мой профиль':page==='finances'&&financeIdeas?'Финансы · варианты':page==='finances'&&financeView==='history'?'История операций':pages[page][0]}{commerceParams.get('gumloop')==='1'&&headerCount!=null&&<span className="cab-title-count" aria-live="polite">{headerCount}</span>}</h1>}
 <>{!marketplace&&accountRole!=='partner'&&partnerPages.has(page)?<AccessPanel Shared={Shared} db={db} intent="activity" navigate={nav}/>:page==='triangle'?<Triangle photo={avatarPhoto} {...{Shared,db,navigate:nav,onPlacementChange,onCellSelect:selectOwnCell}} placementSides={treeSession.sides}/>:page==='service-centers'?<LocationsPage {...{Shared,db}} service navigate={nav}/>:page==='learning-library'?<VideoLibrary {...{Shared,db,intent}} navigate={nav}/>:['learning-path','speaker-school'].includes(page)?<LearningProgramPage {...{page,Shared,db}} navigate={nav}/>:isStoreAccountPage(page)?<StoreAccount triangleCell={triangleHistory||!tri.active.isMain?tri.active:undefined} triangleHistory={triangleHistory} {...{Shared,db,page,storeGuest,registerGuard,sessionOrders,orderId,blocked,cartLines}} onAdd={addProduct} onQuantity={onSetQuantity} onRemove={removeProduct} role={accountRole} onCloseLinkedOrder={clearOrderSelection} onOrderAction={handleOrderAction} onProduct={id=>nav('shop','product:'+id)} navigate={nav} photo={avatarPhoto} scenario={accountScenario} onSignIn={()=>onAuth?.('account')}/>:page==='store-offers'?<StoreOffers Shared={Shared} db={db} storeGuest={storeGuest} blocked={blocked} accountRole={accountRole} eligibility={marketEligibility} offerAccount={offersAccount} onSignIn={()=>onAuth?.('account')} shareRef={marketEligiblePartner&&!memberStates[member]?.locked?profileInitialData.personal.partnerId:''}/>:ResourcePage?<ResourcePage {...{Shared,db,member,intent,inbox,invitationRecords,blocked,storeGuest,accountRole,restricted:accountRole!=='partner'}} {...(page==='content-cards'?{news:newsFeed,readIds:visibleReadIds,offerProps:{partner:offersPartner,language,seenIds:seenOffers},session:learningSession,setSession:setLearningSession}:page==='learning'?{session:learningSession,setSession:setLearningSession}:page==='support'?{supportSession,setSupportSession}:page==='upline'?{icon,lowerCell:!!triangleCellPath,onOpenMainCell:()=>{selectOwnCell('');nav('genealogy');}}:page==='calendar'?{scenario:calendarRetrying?'loading':calendarScenario,onRetry:()=>setCalendarRetrying(true)}:{})} navigate={nav}/>:profilePages[page]?<Profile accountRole={accountRole} navigate={nav} intent={intent} deliveryProfile={deliveryProfile} onSaveDeliveryProfile={saveDeliveryProfile} photo={avatarPhoto} Shared={Shared} db={db} initialTab={profileTab} dark={dark} onTheme={onTheme} registerGuard={registerGuard} onTabChange={changeProfileTab} scenario={profileScenario}/>:page==='overview'?<Overview {...{ordersScenario,sessionOrders,triangleHistory}} onInvite={sendLocalInvite} onReview={reviewInvite} inviteSponsor={inviteSponsor} invitationsScenario={invitationsScenario} intent={intent} financeScenario={financeScenario} financeSession={financeSession} triangleCell={tri.active.isMain?undefined:tri.active} photo={avatarPhoto} key={member} member={member} Shared={Shared} db={db} icon={icon} navigate={nav} scenario={overviewScenario} {...{placementSide,onPlacementChange}}/>:page==='finances'&&financeIdeas?<FinanceDesignGallery Shared={Shared} db={db} navigate={nav}/>:page==='finances'?<Finance {...{placementSide,onPlacementChange}} onHistoryCountChange={setFinanceHistoryCount} view={financeView} onViewChange={changeFinanceView} Shared={Shared} db={db} key={financeScenario+'-'+member} scenario={financeScenario} profileScenario={profileScenario} member={member} session={financeSession} setSession={setFinanceSession} navigate={nav} icon={icon} intent={intent}/>:page==='invitations'?<Invitations photo={avatarPhoto} placementSides={treeSession.sides} invitationRecords={invitationRecords} treeCells={[...directoryCells,...invitationCells]} placementSide={treeSession.sides['']||'L'} inviteSponsor={inviteSponsor} onInvite={sendLocalInvite} icon={icon} key={invitationsScenario+'-'+member} Shared={Shared} db={db} scenario={invitationsScenario} member={member} view={invitationsView} setView={setInvitationsView} session={invitationsSession} setSession={setInvitationsSession} navigate={nav} intent={intent} onShowTree={cell=>{setTreeScenario('ready');setTreeCell('');setTreeSession(s=>({...s,invitationCell:cell}));nav('genealogy','invitation:'+cell.id);}}/>:page==='offers'?<Offers shareRef={memberStates[member]?.partner&&!memberStates[member]?.locked?profileInitialData.personal.partnerId:''} {...{Shared,db,intent}} {...offersAccount} seenIds={seenOffers} scenario={retryingOffers?'loading':offersScenario} partner={offersPartner} language={offersScenario==='russian-only'?'en':language} navigate={nav} onRetry={()=>setRetryingOffers(true)}/>:page==='locations'?<LocationsPage {...{Shared,db,intent}} service={intent==='service'} navigate={nav}/>:page==='materials'?<VideoLibrary {...{Shared,db,intent}} navigate={nav}/>:page==='news'?<News Shared={Shared} db={db} items={newsFeed} readIds={visibleReadIds} articleId={articleId} readError={newsReadError} onReadAll={readAllNews} onRetry={()=>setNewsRetrying(true)} onOpen={id=>nav('news','article:'+id)} onBack={()=>{if(newsScenario==='error'||newsScenario==='loading')changeNewsScenario('ready');nav('news');}} navigate={nav} scenario={newsRetrying?'loading':newsScenario}/>:page==='participants'?<Participants intent={intent} view={participantsView} setView={setParticipantsView} key={participantsScenario} Shared={Shared} db={db} scenario={participantsScenario} onShowTree={path=>{participantsScroll.current=root.current?.querySelector('.cab-main')?.scrollTop||0;setTreeScenario('ready');setTreeCell('');nav('genealogy','participant:'+path);}}/>:page==='genealogy'?(new URLSearchParams(location.search).has('tree-study')?<TreeDirections photo={avatarPhoto}/>:<GenealogyWorkspace invitationNotes={invitationsSession.notes} onInvite={sendLocalInvite} onReview={reviewInvite} invitationCells={invitationCells} onReturnList={intent.startsWith('invitation:')?()=>nav('invitations'):intent.startsWith('participant:')?()=>nav('participants'):undefined} Shared={Shared} db={db} photo={avatarPhoto} member={member} financeScenario={financeScenario} scenario={treeScenario} navigate={nav} triangle={triangleCellPath||commerceParams.has('triangleScenario')?tri:undefined} activeCell={triangleCellPath||treeCell} setActiveCell={selectOwnCell} session={treeSession} setSession={setTreeSession} icon={icon}/>):page==='orders'?<Orders triangleCell={triangleHistory||!tri.active.isMain?tri.active:undefined} triangleHistory={triangleHistory} role={accountRole} Shared={Shared} db={db} key={ordersScenario} scenario={ordersScenario} navigate={nav} sessionOrders={storeGuest?undefined:sessionOrders} orderId={orderId} onCloseLinkedOrder={clearOrderSelection}/>:checkoutStudy&&page==='checkout'?<CheckoutComparison Shared={Shared} db={db}/>:page==='checkout'&&payingOrderId&&!existingPayment&&!unpaidOrder?<section className="profile-card profile-empty"><h2>Этот заказ нельзя оплатить</h2><CabinetButton Shared={Shared} db={db} label="К моим покупкам" onClick={()=>nav('account-orders')}/></section>:['checkout','confirmation'].includes(page)?<Checkout showPoints={marketEligiblePartner} triangle={checkoutTriangle} {...{setTriangle,triangleOccupied}} triangleCell={triangleHistory||!tri.active.isMain?tri.active:undefined} onTriangleCommit={commitTriangleOrders} onTriangleUnavailable={invalidateTriangleOrders} onBackToOrders={payingOrderId||resumedTriangleId?()=>history.state?.fromOrderHistory?history.back():nav('account-orders'):undefined} blocked={blocked} referringPartner={referringPartner} deliveryProfile={deliveryProfile} Shared={Shared} db={db} lines={checkoutLines} draft={checkoutDraft} setDraft={setCheckoutDraft} navigate={(key,purpose)=>nav(key==='orders'?'account-orders':key,purpose)} onFixturePaid={confirmFixturePayment} guest={storeGuest} onSignIn={()=>onAuth?.('checkout','login')} onGuestVerified={({email,phone,birthDate})=>{
  const guestAccount={id:'3100246',login:'100246',name:email,email,phone};
  updateProfileSession({createdAtCheckout:true,guestAccount,needsPersonalData:true,personalComplete:false,personal:{firstName:'',lastName:'',country:'',city:'',address:'',postalCode:'',birthDate,partnerId:guestAccount.id,login:guestAccount.login},contacts:{email,phone},phoneVerified:true,emailVerified:false,photo:''});
  onStoreGuestChange?.(false);
  setCheckoutDraft(d=>({...d,guestAccount,payerCell:'',recipientChosen:false,recipient:'',country:'',city:'',address:'',postal:'',pickupName:'',pickupPhone:phone,addressMode:'edit'}));
 }} order={resultOrder??(page==='confirmation'?confirmedOrder:payingOrderId?existingPayment:pendingCartOrder)} confirmation={!!resultOrder||page==='confirmation'||(payingOrderId?!!existingPayment:!!pendingCartOrder)} scenario={commerceScenario}/>: (page==='shop'&&['upgrade','packages','activity','renewal','restore'].includes(intent))?<CabinetDestination Shared={Shared} db={db} page={page} intent={intent} navigate={nav} pack={currentPackage(member,financeScenario)}/>:page==='shop'&&(!intent||intent==='new-order')?<Storefront intent={intent} onPulseTopUp={onPulseTopUp} isPartner={marketEligiblePartner} memberState={member} orders={[...sessionOrders,...ordersFor('ready',true)]} onWishlistSignIn={()=>onAuth?.('store')} {...{storeGuest,blocked}} referralWelcome={referringPartner&&<StoreInvitation partner={referringPartner}/>} Shared={Shared} db={db} onCountChange={setCatalogCount} onAdd={addProduct} onQuantity={onSetQuantity} onRemove={removeProduct} cartLines={cartLines} navigate={nav}/>:<EmptyState as="section" className="cab-placeholder" illustration={page} title={page==='overview'?'Ваш Бизнес-центр':'Раздел готовится'} description={page==='shop'&&intent==='restore'?'Восстановление активности · 240 €':page==='shop'&&intent==='renewal'?'Продление в льготном окне · 240 €':page==='shop'&&intent==='upgrade'?'Апгрейд партнёрского пакета':page==='shop'&&intent==='activity'?'Оплата годовой активности · 120 €':page==='shop'&&intent==='packages'?'Выбор партнёрского пакета':page==='finances'&&intent.startsWith('invitee:')?'Отчёт по приглашённому: '+intent.slice(8):pages[page][2]}><span>Содержимое появится в следующих обновлениях.</span>

 </EmptyState>}</>
 <footer className="cab-footer">{marketplace?<MarketFooter Shared={Shared} db={db}/>:<span>© Virena</span>}{!marketplace&&<LocalClock/>}</footer>
 </main>
 {!marketplace&&page==='overview'&&<nav className="cab-overview-bottom" aria-label="Быстрые действия">
  <button type="button" onClick={()=>nav('orders')}>{icon('bag-linear')}<span>Заказ</span></button>
  <button type="button" disabled={accountRole!=='partner'||member==='frozen'} onClick={()=>nav('overview','invite')}>{icon('plane-3-linear')}<span>Пригласить</span></button>
  <button type="button" disabled={accountRole!=='partner'||member==='frozen'} onClick={()=>nav('finances','withdraw')}>{icon('wallet')}<span>Вывод</span></button>
  <button type="button" onClick={()=>nav('support')}>{icon('chat-round-dots')}<span>Поддержка</span></button>
 </nav>}
 </div>

 {wishSignInOpen&&<div className="profile genealogy" style={{display:'contents'}}><CabinetDialog Shared={Shared} db={db} title="Войдите" onClose={()=>setWishSignInOpen(false)} footer={<CabinetButton Shared={Shared} db={db} label="Войти" tone="Primary" onClick={()=>{setWishSignInOpen(false);onAuth?.('store');}}/>}><p>Войдите, чтобы пользоваться списком желаний.</p></CabinetDialog></div>}
 {cartOpen&&<div className="profile genealogy" style={{display:'contents'}}><CabinetDialog Shared={Shared} db={db} title="Корзина" className="cart-modal-dialog" notification={commerceToast} dismissRequested={dismissClearedCart} onClose={()=>{
    setCartOpen(false);setDismissClearedCart(false);
    if(new URLSearchParams(location.search).get('page')==='cart'){
     if(history.state?.cartReturn)history.back();
     else{const url=new URL(location.href);url.searchParams.set('page','shop');url.searchParams.delete('cartStage');history.replaceState({},'',url);acceptedUrl.current=url.href;}
    }
   }} headerActions={cartLines.length>0&&<CabinetButton Shared={Shared} db={db} label="Очистить" tone="Soft" size="40" leadingIcon="Boris / Icon / Trash action" leadingIconContent={<Shared.Icon name="Boris / Icon / Trash action"/>} onClick={()=>setClearCartOpen(true)}/>}><Cart draft={checkoutDraft} setDraft={setCheckoutDraft} deliveryProfile={deliveryProfile} activeCell={triangleHistory||!tri.active.isMain?tri.active:undefined} showPoints={marketEligiblePartner} statusProgress={!storeGuest&&!blocked&&member!=='deactivated'?statusAfterCart(accountRole==='partner'?currentPackage(member,financeScenario):null,cartLines,checkoutDraft.forOther,financeScenario):null} {...{triangle,setTriangle,triangleEligible,triangleOccupied}} setLines={setCartLines} triangleActivityPaid={['partner','partner-no-package','grace'].includes(tri.active.state)} triangleStatusThreshold={partnerPackages[0].threshold*100} onWishlistSignIn={()=>onAuth?.('store')} onAdd={addProduct} {...{storeGuest,blocked}} referringPartner={referringPartner} Shared={Shared} db={db} modal lines={cartLines} scenario={commerceScenario} onRetry={()=>setCommerceScenario('ready')} onQuantity={onSetQuantity} onRemove={removeProduct} onCheckout={()=>{
    const draft={...checkoutDraft,step:'recipient'};
    setCheckoutDraft(draft);
    if(storeGuest){nav('checkout');return;}
    const catalog=triangleProducts(products);
    const quote=triangle?triangleQuote(cartLines,catalog,draft,triangle):checkoutQuote(cartLines,catalog,draft);
    const payer=triangle||triangleHistory||!tri.active.isMain?tri.active:checkoutPayerCell(draft,commerceScenario);
    const buyer=draft.forOther&&!triangle?{...draft.recipientCell,payer}:payer;
    nav('checkout','',{checkoutStage:quote.physical?'fulfillment':'payment',checkoutFlow:{draft,applied:{buyer},lines:cartLines,triangle}});
   }} navigate={key=>key==='shop'?setCartOpen(false):nav(key)}/></CabinetDialog></div>}
 {clearCartOpen&&<div className="profile genealogy" style={{display:'contents'}}><CabinetDialog Shared={Shared} db={db} title="Очистить корзину?" className="cart-clear-dialog" onClose={()=>setClearCartOpen(false)} footer={dismiss=><><CabinetButton Shared={Shared} db={db} label="Отмена" onClick={dismiss}/><CabinetButton Shared={Shared} db={db} label="Очистить" tone="Primary" onClick={()=>{setCartLines([]);setTriangle(null);setCommerceScenario('ready');setClearCartOpen(false);setDismissClearedCart(true);notifyCommerce('Корзина очищена');}}/></>}><p>Все товары будут удалены из корзины.</p></CabinetDialog></div>}
 {tip&&collapsed&&!mobile&&createPortal(<div id="cab-nav-tooltip" role="tooltip" className="cab-nav-tooltip" style={{left:tip.x,top:tip.y}}>{tip.label}</div>,document.body)}
 </div></>;
}
