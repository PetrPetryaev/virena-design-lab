import {copyFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {defineConfig} from 'vite';
import {authPaths} from './src/auth-fixtures.js';

const staticRoutes=[...Object.values(authPaths),'/components','/handoff','/complete','/activity','/marketplace','/r/100245','/r/invalid'];

export default defineConfig({
 build:{target:'esnext'},
 plugins:[{
  name:'auth-static-routes',
  apply:'build',
  async writeBundle({dir}){
   await Promise.all(staticRoutes.map(async route=>{
    const folder=join(dir,route.slice(1));
    await mkdir(folder,{recursive:true});
    await copyFile(join(dir,'index.html'),join(folder,'index.html'));
   }));
  },
 }],
});
