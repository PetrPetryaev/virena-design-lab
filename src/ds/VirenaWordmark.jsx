import React from 'react';
import wordmark from '../assets/virena-logo.svg';

export default function VirenaWordmark({className,alt='Virena'}){
 return <img className={className} src={wordmark} alt={alt}/>;
}
