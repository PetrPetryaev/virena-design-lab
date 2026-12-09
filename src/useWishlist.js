import {useEffect,useRef,useState,useSyncExternalStore} from 'react';

export const WISHLIST_LIMIT=100;
const defaults=['balance','bio-life'];
const empty=[];
const fixtures={
 empty, unavailable:['training','water'],
 limit:[...defaults,...Array.from({length:98},(_,i)=>'archive-'+(i+1))],
};
const key='virena-wishlist-v1:VR-100024';
const event='virena-wishlist-change';
const memory=new Map();
const limitNotice='В списке желаний может быть до 100 товаров';

function read(scope){
 if(memory.has(scope))return memory.get(scope);
 if(scope in fixtures)return fixtures[scope];
 try{
  const ids=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(ids)){
   const clean=[...new Set(ids.filter(id=>typeof id==='string'&&id))].slice(0,WISHLIST_LIMIT);
   memory.set(scope,clean);
   return clean;
  }
 }catch{}
 return defaults;
}
function subscribe(update){
 function sync(e){if(e.key===key||e.key===null){memory.delete('ready');update();}}
 window.addEventListener(event,update);
 window.addEventListener('storage',sync);
 return ()=>{window.removeEventListener(event,update);window.removeEventListener('storage',sync);};
}
function write(scope,ids){
 memory.set(scope,ids);
 if(scope==='ready')try{localStorage.setItem(key,JSON.stringify(ids));}catch{}
 window.dispatchEvent(new Event(event));
}
export function useWishlist(scenario='ready'){
 const scope=Object.hasOwn(fixtures,scenario)?scenario:'ready';
 const ids=useSyncExternalStore(subscribe,()=>read(scope));
 const [notice,setNotice]=useState(null);
 const timer=useRef(null);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 function notify(text,undo){
  clearTimeout(timer.current);
  setNotice({text,undo});
  timer.current=setTimeout(()=>setNotice(null),undo?7000:4000);
 }
 function add(id,index=0){
  const current=read(scope);
  if(current.includes(id))return true;
  if(current.length>=WISHLIST_LIMIT){notify(limitNotice);return false;}
  const next=current.slice();
  next.splice(index,0,id);
  write(scope,next);
  return true;
 }
 function remove(id){
  const current=read(scope),index=current.indexOf(id);
  if(index<0)return;
  write(scope,current.filter(entry=>entry!==id));
  notify('Удалено из списка желаний',()=>{if(add(id,index))setNotice(null);});
 }
 return {ids,add,remove,notify,notice};
}

let pendingProduct;
export function requestWishlistSignIn(productId,start){pendingProduct=productId;start?.();}
export function takePendingWish(){const id=pendingProduct;pendingProduct=undefined;return id;}
