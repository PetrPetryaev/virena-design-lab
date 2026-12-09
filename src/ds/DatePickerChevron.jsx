import React from 'react';
import arrow from '../assets/navigation/alt-arrow-right-linear.svg';

const directions={right:0,down:90,left:180,up:270};

export default function DatePickerChevron({orientation='left',size=24,className,style}){
 return <span aria-hidden="true" className={className} style={{
  ...style,display:'block',width:size,height:size,backgroundColor:'currentColor',
  mask:`url("${arrow}") center / contain no-repeat`,
  transform:`rotate(${directions[orientation]}deg)`,
 }}/>;
}
