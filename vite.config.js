import {defineConfig,loadEnv,searchForWorkspaceRoot} from 'vite';
import {existsSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {localReviewNotes} from './scripts/local-review-notes.mjs';

const dadataEndpoint='https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/address';

// Vite serves public files by exact path. Resolve the auth build's directory indexes before SPA fallback.
const localAuthRoutes={
 name:'local-auth-routes',
 configureServer(server){
  server.middlewares.use((req,_res,next)=>{
   const match=req.url?.match(/^(\/auth(?:\/[a-zA-Z0-9_-]+)*)\/?(\?.*)?$/);
   if(match&&existsSync(join(server.config.publicDir,match[1],'index.html'))){
    req.url=match[1]+'/index.html'+(match[2]||'');
   }
   next();
  });
 },
};

function localAddressSuggestions(token){
 return {
  name:'local-checkout-address-suggestions',
  configureServer(server){
   // shortcut: loopback-only preview endpoint, use the commerce backend on deployed sites.
   server.middlewares.use('/api/checkout/address',async(req,res)=>{
    const reply=(status,body)=>{
     if(res.destroyed)return;
     res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
     res.end(JSON.stringify(body));
    };
    if(req.method!=='POST')return reply(405,{});
    if(!token)return reply(503,{});
    if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{});
    let query,city,country;
    try{
     let raw='';
     for await(const chunk of req){
      raw+=chunk;
      if(raw.length>4096)return reply(413,{});
     }
     ({query,city,country}=JSON.parse(raw));
     if(![query,city,country].every((value,index)=>typeof value==='string'&&value.trim()&&value.length<=(index===0?300:100))){
      return reply(400,{});
     }
    }catch{
     return reply(400,{});
    }
    const controller=new AbortController();
    res.once('close',()=>controller.abort());
    try{
     const upstream=await fetch(dadataEndpoint,{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',Authorization:'Token '+token},
      body:JSON.stringify({query,count:8,locations:[{country,city},{country,region:city}],to_bound:{value:'house'}}),
      signal:AbortSignal.any([controller.signal,AbortSignal.timeout(4500)]),
     });
     if(!upstream.ok)return reply(502,{});
     const {suggestions}=await upstream.json();
     if(!Array.isArray(suggestions))return reply(502,{});
     return reply(200,{suggestions});
    }catch{
     return reply(502,{});
    }
   });
  },
 };
}

// Paint both entry documents in the saved theme before modules and snapshot.json arrive.
const initialTheme={
 name:'virena-initial-theme',
 transformIndexHtml(){
  return [
   {tag:'style',children:':root{color-scheme:light;background:var(--lab-canvas,Canvas)}:root[data-theme=dark]{color-scheme:dark}',injectTo:'head-prepend'},
   {tag:'script',children:`{
    let theme;
    try{theme=localStorage.getItem('virena-theme')}catch{}
    document.documentElement.dataset.theme=theme==='dark'||(theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
   }`,injectTo:'head-prepend'},
  ];
 },
};

export default defineConfig(({mode,command})=>({
 // Linked node_modules can place Inter outside the checkout.
 server:{fs:{allow:[
  searchForWorkspaceRoot(process.cwd()),
  realpathSync('node_modules/@fontsource/inter/files'),
 ]}},
 base:process.env.DEPLOY_BASE||'/',
 build:{target:'esnext',rollupOptions:{input:{app:'index.html',tasks:'tasks/index.html'}}},
 plugins:[initialTheme,...(command==='serve'?[localAuthRoutes,localReviewNotes(),localAddressSuggestions(loadEnv(mode,process.cwd(),'DADATA_API_TOKEN').DADATA_API_TOKEN?.trim())]:[])],
}));
