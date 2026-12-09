import {copyFile,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig,searchForWorkspaceRoot} from 'vite';
import {authPaths} from './src/auth-fixtures.js';

const staticRoutes=[...Object.values(authPaths),'/components','/handoff','/complete','/activity','/marketplace','/r/100245','/r/invalid'];

export default defineConfig({
 resolve:{dedupe:['react']},
 server:{fs:{allow:[searchForWorkspaceRoot(process.cwd()),fileURLToPath(new URL('../src',import.meta.url))]}},
 build:{target:'esnext'},
 plugins:[{
  name:'auth-static-routes',
  apply:'build',
  async writeBundle({dir}){
   // Mail clients need an inline CTA style. The web preview and exported emails share its source.
   const emails=join(dir,'emails');
   const css=await readFile(join(emails,'actions.css'),'utf8');
   const actionStyle=css.match(/^\.email-action\s*\{([^}]+)\}\s*$/)?.[1].trim().replace(/\s*;\s*/g,';');
   if(!actionStyle)throw new Error('Invalid email action style');
   await Promise.all((await readdir(emails)).filter(name=>name.endsWith('.html')).map(async name=>{
    const path=join(emails,name),html=await readFile(path,'utf8');
    if(html.includes('class="email-action"'))await writeFile(path,html
     .replace('<link rel="stylesheet" href="actions.css">','')
     .replaceAll('class="email-action"','style="'+actionStyle+'"'));
   }));
   await Promise.all(staticRoutes.map(async route=>{
    const folder=join(dir,route.slice(1));
    await mkdir(folder,{recursive:true});
    await copyFile(join(dir,'index.html'),join(folder,'index.html'));
   }));
  },
 }],
});
