import assert from 'node:assert/strict';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {dirname,posix} from 'node:path';
import {transform} from 'esbuild';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
async function jsxFiles(directory){
 const entries=await readdir(new URL(directory+'/',root),{withFileTypes:true});
 return (await Promise.all(entries.map(entry=>{
  const path=directory+'/'+entry.name;
  return entry.isDirectory()?jsxFiles(path):entry.name.endsWith('.jsx')?[path]:[];
 }))).flat().sort();
}

const files=[...await jsxFiles('src'),...await jsxFiles('auth/src')];
const sources=new Map(await Promise.all(files.map(async path=>[path,await read(path)])));
const imports=new Map([...sources].map(([path,source])=>[path,
 [...source.matchAll(/^import\s+(.*?)\s+from\s+['"](\.\.?\/[^'"]+\.jsx)['"]/gm)]
  .map(([,bindings,module])=>[bindings,posix.normalize(posix.join(dirname(path),module))])]));

function reachable(start,blocked=[]){
 const visited=new Set();
 const pending=[...start];
 while(pending.length){
  const path=pending.pop();
  if(visited.has(path)||blocked.includes(path))continue;
  visited.add(path);
  pending.push(...(imports.get(path)||[]).map(([,target])=>target));
 }
 return visited;
}
const commerce=['src/Storefront.jsx','src/StoreDiscovery.jsx','src/MarketChrome.jsx','src/StoreAccount.jsx',
 'src/StoreInvitation.jsx','src/cabinet/components/Cart.jsx','src/cabinet/components/Checkout.jsx','src/cabinet/components/GuestCheckout.jsx'];
const saleOnly=['src/Storefront.jsx','src/StoreDiscovery.jsx','src/MarketChrome.jsx','src/StoreAccount.jsx','src/StoreInvitation.jsx'];
const productGraphs={
 cabinet:reachable(['src/CabinetShell.jsx'],saleOnly),
 marketplace:reachable(commerce,['src/CabinetShell.jsx']),
 appAuth:reachable(['src/AuthFlow.jsx']),
 standaloneAuth:reachable(['auth/src/AuthFlow.jsx']),
};
productGraphs.marketplace.add('src/CabinetShell.jsx');

const occurrences=new Map();
for(const [path,source] of sources){
 const aliases=new Map();
 for(const [bindings,target] of imports.get(path)){
  const defaultName=bindings.match(/^([\w$]+)(?:,|$)/)?.[1];
  const declaration=sources.get(target)?.match(/export default function ([\w$]+)/)?.[1];
  if(defaultName&&declaration)aliases.set(defaultName,declaration);
  const named=bindings.match(/\{([^}]+)\}/)?.[1]||'';
  for(const binding of named.split(',')){
   const [name,alias]=binding.trim().split(/\s+as\s+/);
   if(alias)aliases.set(alias,name);
  }
 }
 const {code}=await transform(source,{loader:'jsx',jsxFactory:'__coverageJsx',sourcefile:path});
 for(const [,tag] of code.matchAll(/\b__coverageJsx\(\s*([A-Z][\w.$]*)\s*,/g)){
  if(tag==='React.Fragment')continue;
  const key=aliases.get(tag)||tag;
  const byPath=occurrences.get(key)||new Map();
  byPath.set(path,(byPath.get(path)||0)+1);
  occurrences.set(key,byPath);
 }
}

const namedList=(path,name)=>{
 const source=sources.get(path);
 const declaration=source.match(new RegExp('const '+name+'=(?:new Set\\()?\\[([^\\]]+)\\]'));
 assert.ok(declaration,'Missing list '+name+' in '+path);
 return [...declaration[1].matchAll(/['"]([^'"]+)['"]/g)].map(([,item])=>item);
};
const labelsFor=(id)=>id.replace(/Boris/gi,'Virena').replace(/Борис/gi,'Антон');
const rootMain='src/main.jsx',authMain='auth/src/main.jsx';
const sections=[
 {surface:'app',registry:rootMain,type:'snapshot',names:namedList(rootMain,'catalogFamilies')},
 {surface:'app',registry:rootMain,type:'auth',names:namedList(rootMain,'authPrimitiveNames')},
 {surface:'app',registry:'src/ApplicationCatalog.jsx',type:'application',names:namedList('src/ApplicationCatalog.jsx','applicationFamilies')},
 {surface:'app',registry:'src/cabinet/components/CardCatalog.jsx',type:'card',names:namedList('src/cabinet/components/CardCatalog.jsx','cardFamilies')},
 {surface:'standaloneAuth',registry:authMain,type:'snapshot',names:namedList(authMain,'componentNames').filter(name=>name!=='Virena / Language selector')},
 {surface:'standaloneAuth',registry:authMain,type:'auth',names:namedList(authMain,'authPrimitiveNames')},
 {surface:'standaloneAuth',registry:authMain,type:'application',names:namedList(authMain,'componentNames').filter(name=>name==='Virena / Language selector')},
];
const snapshots={
 app:JSON.parse(await read('public/snapshot.json')),
 standaloneAuth:JSON.parse(await read('auth/public/snapshot.json')),
};

const catalogTags={
 'Boris / Button':['Shared.Button','CabinetButton','ProfileButton'],
 'Boris / Icon button':['Shared.Button','ProfileIconButton'],
 'Boris / Checkbox':['Shared.Toggle'],
 'Boris / Switch':['Shared.Toggle'],
 'Boris / Avatar':['Shared.Avatar','MemberAvatar'],
 'Auth / Input':['Shared.Field','ProfileField'],
 'Auth / Phone':['Shared.Field','ProfileField'],
 'Auth / Select':['Shared.Select','ProfileSelect'],
 'Auth / Account ID':['Shared.Copy'],
 'Auth / Link':[],
 'Auth / Notice':[],
 'Auth / Divider':[],
 'Auth / Flow tabs':['AuthTabs','SegmentedTabs'],
 'Auth / Password rules':[],
 'Auth / Code':[],
 'Auth / Date':['BirthDateField','DateCalendar'],
 'Auth / Sponsor switch':[],
 'Auth / Success':['SuccessMark'],
 'Auth / Toast':[],
 'Virena / Empty state':['EmptyIllustration'],
 'Virena / Error state':['CabinetErrorState'],
 'Virena / Multiline field':['MultilineField'],
 'Virena / File upload':['FileUpload'],
 'Virena / Quantity control':['QuantityControl'],
 'Virena / Secondary action':['CabinetButton','Shared.Button'],
 'Virena / Search':['ExpandingSearch'],
 'Virena / Toolbar':['CatalogToolbar','SegmentedTabs'],
 'Virena / Filters':['ToolbarFilters','FilterChoiceGroup','FilterTrigger'],
 'Virena / Dialog':['CabinetDialog'],
 'Virena / Drawer':['CabinetDialog','ParticipantDetails'],
 'Virena / Product card':['ProductCard'],
 'Virena / Product mini card':['ProductCard'],
 'Virena / Profile menu':['ProfileMenu'],
 'Virena / Action dropdown':['ActionDropdown','SortMenu'],
 'Virena / Tooltip':['FinanceInfo'],
 'Virena / Cabinet shell':['CabinetShell'],
 'Virena / Sidebar item':['SidebarItem'],
 'Virena / Header':['ProductHeader'],
 'Virena / Direction selector':['TreeLegMetrics'],
 'Virena / Profile section':['ProfileCard'],
 'Virena / Status chip':['StatusChip','Shared.Status'],
 'Virena / Filter chips':['FilterChips'],
 'Virena / Language selector':['LanguageSelector','LanguageOptions'],
 'Virena / Data table':['DataTable','MemberTable'],
 'Virena / Media card':['MediaCard'],
 'Virena / Banner card':['BannerCard'],
 'Virena / Profile card':['IdentityCard'],
 'Virena / Sponsor card':['IdentityCard'],
 'Virena / Wallet':['FinanceWallet'],
 'Virena / Achievement badge':['AchievementBadge'],
 'Virena / Rank progress':['RankProgress'],
 'Virena / Package card':['PackageUpgradeCard'],
};
const catalog=sections.flatMap(({surface,registry,type,names})=>names.map(name=>{
 assert.ok(Object.hasOwn(catalogTags,name),'Map React tags for '+name);
 const snapshot=snapshots[surface].components.find(component=>component.name===name);
 if(type==='snapshot')assert.ok(snapshot,'Missing snapshot component '+surface+' '+name);
 return {
  surface,registry,type,name,label:labelsFor(name),reactTags:catalogTags[name],
  figmaNode:snapshot?.id??null,
  snapshotVariants:snapshot?.variants.length??null,
  preview:surface==='app'?'/?tab=components&component='+encodeURIComponent(name):'/components?component='+encodeURIComponent(name),
 };
}));
const catalogNames=new Set(catalog.map(item=>item.name));
assert.deepEqual([...catalogNames].sort(),Object.keys(catalogTags).sort(),'Remove retired React catalog mappings');

const callsites=[...occurrences].sort(([a],[b])=>a.localeCompare(b,'en')).map(([tag,files])=>{
 const catalogFamilies=[...catalogNames].filter(name=>catalogTags[name].includes(tag));
 const evidence=[...files].map(([file,count])=>{
  const cabinetLanguage=tag==='LanguageOptions'&&file==='src/CabinetShell.jsx';
  const surfaces=cabinetLanguage?['cabinet']:Object.entries(productGraphs)
   .filter(([,paths])=>paths.has(file)).map(([surface])=>surface);
  return {file,count,surfaces};
 });
 const uses=evidence.reduce((sum,item)=>sum+item.count,0);
 return {tag,uses,catalogFamilies,evidence};
}).filter(({uses,catalogFamilies})=>uses>1||catalogFamilies.length);
const iconPaths=['navigation','directory-icons','tree-icons'];
const [navigation,directory,tree]=await Promise.all(iconPaths.map(async path=>JSON.parse(await read('src/assets/'+path+'/sources.json'))));
const metadata=new Map([...navigation.icons,...Object.entries(directory.icons).map(([name,id])=>({name,id})),...tree.icons]
 .map(icon=>[(icon.asset||icon.name+'.svg').replace(/\.svg$/,''),icon]));
const iconInventory=new Map();
for(const folder of [...iconPaths].sort()){
 const assets=(await readdir(new URL('src/assets/'+folder+'/',root))).filter(name=>name.endsWith('.svg')).sort();
 for(const file of assets){
  const key=file.slice(0,-4);
  const original=metadata.get(key);
  const label=original?.name||key;
  iconInventory.set(label,{label,file:'src/assets/'+folder+'/'+file,figmaNode:original?.id??null});
 }
}
const assetCatalogs=[
 {label:'Иконки',heading:'Иконки Solar',entries:[...iconInventory.values()].sort((a,b)=>a.label.localeCompare(b.label))},
 {label:'Иллюстрации',heading:'Иллюстрации',entries:snapshots.app.components
  .filter(component=>/\/ Artwork \/|\/ Product image \/|Promo \/ Image/.test(component.name))
  .flatMap(component=>component.variants.map(variant=>({label:labelsFor(variant.name),name:component.name,figmaNode:variant.id})))},
];
const manifest={
 scope:'Virena cabinet, marketplace and app/standalone authentication React sources',
 method:'JSX calls compiled with esbuild. Surface paths are static JSX import reachability from the product entry points, plus the shared cabinet/marketplace shell. Variants reached only by a specific prop are represented by their React family. Empty surface lists identify catalog, review or otherwise unclassified usage. Repeated tags can include screen composables and internal parts; an empty catalogFamilies list is a review candidate.',
 catalog,
 assetCatalogs,
 callsites,
};
const output=JSON.stringify(manifest,null,2)+'\n';
const path='design-system-coverage.json';
if(process.argv.includes('--check'))assert.equal(await read(path),output,'Run node scripts/design-system-coverage.mjs to update the manifest');
else await writeFile(new URL(path,root),output);
console.log(catalog.length+' catalog entries, '+callsites.length+' repeated or mapped React tags');
