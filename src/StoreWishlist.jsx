import React,{useState} from 'react';
import DataTable from './ds/DataTable.jsx';
import CatalogToolbar from './CatalogToolbar.jsx';
import {cardPoints} from './storePrices.js';
import {departments} from './storeDiscovery.js';
import {formatPrice} from './numberFormat.js';
import {products,ProductCard,AssetImage,hrefFor} from './Storefront.jsx';
import {WishlistNotice} from './WishlistControls.jsx';
import {useWishlist} from './useWishlist.js';
import CabinetButton from './cabinet/components/CabinetButton.jsx';
import QuantityControl from './ds/QuantityControl.jsx';

import devicesBanner from './assets/marketplace-products/wishlist-devices.webp';
import nutritionBanner from './assets/marketplace-products/wishlist-nutrition.webp';
import onlineBanner from './assets/marketplace-products/wishlist-online.webp';
const banners=[['devices',devicesBanner],['nutrition',nutritionBanner],['online',onlineBanner]];
const views=[{value:'cards',label:'Карточки'},{value:'table',label:'Таблица'}];
const archived=products.find(product=>product.id==='training');

export default function StoreWishlist({Shared,db,scenario='ready',cartLines=[],onAdd,onQuantity,onRemove,navigate,blocked=false,showPoints=false}){
 const wishes=useWishlist(scenario);
 const [view,setView]=useState('cards');
 const entries=wishes.ids.map(id=>{
  const product=products.find(item=>item.id===id);
  const withdrawn=!product||id==='training';
  const unavailable=scenario==='unavailable'&&id==='water';
  const quantity=cartLines.find(line=>line.productId===id)?.quantity??0;
  return {id,quantity,product:product??{...archived,name:'Архивный товар № '+id.replace('archive-','')},withdrawn,unavailable};
 });
 const available=entries.filter(item=>!item.unavailable&&!item.withdrawn&&item.id!=='pulse');
 const addAll=()=>{
  if(blocked)return;
  for(const item of available)onAdd(item.id,1);
  const count=available.length;
  const noun={one:'товар',few:'товара',many:'товаров'}[new Intl.PluralRules('ru').select(count)];
  wishes.notify(`Добавлено ${count} ${noun}`);
 };
 const availability=row=>row.withdrawn?'Товар больше не продаётся':row.unavailable?'Нет в наличии':undefined;
 const points=row=>showPoints&&!row.withdrawn?cardPoints(row.product):null;
 const quantityControl=row=>!blocked&&!row.withdrawn&&!row.unavailable&&row.quantity>0&&onQuantity&&<QuantityControl {...{Shared,db}} value={row.quantity} label={'Количество '+row.product.name} onChange={value=>onQuantity(row.id,value)} onRemove={onRemove&&(()=>onRemove(row.id))}/>;
 const columns=[
  {key:'kind',label:'Товар',width:'minmax(0, 2fr)',render:row=><div className="wish-row-product">
   <AssetImage asset={row.product.image} alt=""/><div className="ds-table-stack">{row.withdrawn?<strong>{row.product.name}</strong>:<strong><a href={hrefFor(row.id)}>{row.product.name}</a></strong>}
   <small>{row.withdrawn?availability(row):row.product.description}</small></div></div>},
  {key:'price',label:'Цена',render:row=><div className="ds-table-stack">{row.withdrawn?'—':row.id==='pulse'?'Пополнение':formatPrice(row.product.price)}{points(row)&&<small>{points(row)}</small>}{row.unavailable&&<small>{availability(row)}</small>}</div>},
  {key:'actions',label:'Действия',width:'minmax(210px,auto)',render:row=><div className="wish-row-actions">
   {!row.withdrawn&&(row.id==='pulse'?<CabinetButton {...{Shared,db}} size="40" href={hrefFor('pulse')} label="Пополнить счёт"/>:quantityControl(row)||<CabinetButton {...{Shared,db}} size="40" label={row.quantity?'В корзине':'В корзину'} disabled={blocked||row.unavailable} onClick={()=>row.quantity?navigate('cart'):onAdd(row.id,1)}/>)}
   <CabinetButton {...{Shared,db}} size="40" tone="Ghost" label="Убрать" ariaLabel={'Убрать из списка желаний: '+row.product.name} onClick={()=>wishes.remove(row.id)}/></div>},
 ];
 return <section className="store store-embedded store-wishlist">
  <div className="store-wish-tools"><h2>{entries.length?'Список желаний':'В списке желаний пока пусто'}</h2></div>
  {entries.length?<>
   <CatalogToolbar {...{Shared,db}} items={views} value={view} onChange={setView} label="Вид списка желаний" idPrefix="wish-view-" panelId="wish-products" trailing={<CabinetButton {...{Shared,db}} label="Всё в корзину" ariaLabel="Добавить всё в корзину" disabled={blocked||!available.length} tone="Primary" onClick={addAll}/>}/>
   <div id="wish-products" role="tabpanel" aria-labelledby={'wish-view-'+view}>{view==='table'?<div className="wish-table"><DataTable {...{Shared,columns}} label="Товары в списке желаний" layout="records" rows={entries}/></div>:<div className="store-related wish-mini-grid">{entries.map(row=>{
   const {id,product,withdrawn,quantity}=row;
   return <ProductCard key={id} {...{Shared,db,product,quantity,blocked}} compact href={withdrawn?undefined:hrefFor(id)} saved
    availability={availability(row)} points={points(row)} quantityControl={quantityControl(row)}
    onWish={withdrawn?undefined:()=>wishes.remove(id)} onUnlist={withdrawn?()=>wishes.remove(id):undefined}
    onAdd={withdrawn?undefined:onAdd} onOpenCart={()=>navigate('cart')}/>;
  })}</div>}</div></>:<div className="wish-categories">{banners.map(([key,image])=><a key={key} className={'wish-category store-category-'+key} href={hrefFor('',key)}>
   <img className="wish-category-product" src={image} alt=""/><span>{departments[key][1]}</span></a>)}</div>}
  <WishlistNotice notice={wishes.notice}/>
 </section>;
}
