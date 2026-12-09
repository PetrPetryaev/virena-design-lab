import React from 'react';
import ProductArt from './ProductArt.jsx';

export default function OrderThumbnails({items}){
 return <div className="order-thumbnails" role="img" aria-label={'Товары: '+items.map(item=>item.name).join(', ')}>
  {items.slice(0,3).map(item=><ProductArt key={item.id} productId={item.productId}/>)}
  {items.length>3&&<span className="order-more">+{items.length-3}</span>}
 </div>;
}
