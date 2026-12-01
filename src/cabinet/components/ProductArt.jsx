import React from 'react';
import {AssetImage, products} from '../../Storefront.jsx';
import logo from '../../assets/virena-logo.svg';
import './product-art.css';

export default function ProductArt({productId, alt = ''}) {
  const product = products.find(p => p.id === productId);
  return <span className="order-art">
    {product?.image ? <AssetImage asset={product.image} alt={alt}/> : <img src={logo} className="product-art-fallback" alt={alt}/>}
  </span>;
}
