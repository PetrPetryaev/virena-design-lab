import React from 'react';
import {createRoot} from 'react-dom/client';
import {PublicReviewPage} from './ReviewPage.jsx';
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
 let theme;
 try{theme=localStorage.getItem('virena-theme');}catch{}
 document.documentElement.dataset.theme=['light','dark'].includes(theme)?theme:systemTheme.matches?'dark':'light';
}
applyTheme();
systemTheme.addEventListener('change',applyTheme);
window.addEventListener('storage',event=>{if(!event.key||event.key==='virena-theme')applyTheme();});

createRoot(document.getElementById('root')).render(<PublicReviewPage/>);
