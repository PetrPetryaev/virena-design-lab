import React from 'react';

export default function RoundFlag({src,size=24}){
 return <img src={src} alt="" width={size} height={size} style={{borderRadius:'50%',flex:'none',objectFit:'cover'}}/>;
}
