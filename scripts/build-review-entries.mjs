import {access,copyFile,mkdir,writeFile} from 'node:fs/promises';
import {authPaths} from '../auth/src/auth-fixtures.js';

const dist=new URL('../dist/',import.meta.url);
const entries={
 'tes-255':{tab:'store',page:'shop'},
 'tes-342':{tab:'cabinet',page:'invitations'},
 'tes-344':{tab:'cabinet',page:'orders'},
 bc:{},
};
const termsEntries=['bc','tes-342','tes-344'];
const termsFiles=['expert-week-ru.txt','expert-week-en.txt'];

function legacyDestination(current,{tab:defaultTab,page:defaultPage},authPaths){
 const target=new URL('../',current);
 target.search=current.search;
 target.hash=current.hash;
 const params=target.searchParams;
 const tab=params.get('tab');
 const screen=params.get('screen');

 if(params.get('offer'))return target;

 if(tab==='flows'&&Object.hasOwn(authPaths,screen)){
  target.pathname+='auth'+authPaths[screen]+'/';
  return target;
 }

 if(!tab&&!params.get('page')&&defaultPage){
  params.set('tab',defaultTab);
  params.set('page',defaultPage);
 }else if(!tab&&defaultTab==='store'){
  params.set('tab','store');
 }
 return target;
}

await access(new URL('index.html',dist));
for(const [name,defaults] of Object.entries(entries)){
 const directory=new URL(name+'/',dist);
 const query=new URLSearchParams(defaults).toString();
 const fallback=query?'../?'+query.replaceAll('&','&amp;'):'../';
 await mkdir(directory,{recursive:true});
 await writeFile(new URL('index.html',directory),`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Virena</title>
<script>
const destination=(${legacyDestination.toString()})(new URL(location.href),${JSON.stringify(defaults)},${JSON.stringify(authPaths)});
location.replace(destination.href);
</script>
</head>
<body><a href="${fallback}">Открыть Virena</a></body>
</html>
`);
}

for(const name of termsEntries){
 const directory=new URL(name+'/offers/',dist);
 await mkdir(directory,{recursive:true});
 for(const filename of termsFiles){
  await copyFile(new URL('offers/'+filename,dist),new URL(filename,directory));
 }
}
