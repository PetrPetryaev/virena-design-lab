import React from 'react';
import './triangle-banner.css';
import triangleArt from '../../assets/triangle-banner.webp';

export default function TriangleBanner({children,art=triangleArt}){
 return <section className="triangle-banner">
  <div className="triangle-banner-content">{children}</div>
  <img className="triangle-banner-art" src={art} alt=""/>
 </section>;
}
