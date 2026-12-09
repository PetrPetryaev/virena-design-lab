import {CabinetControlSize} from "../ds/CabinetControlSize.js";
import DisclosureChevron from '../ds/DisclosureChevron.jsx';
import {SegmentedTabs} from '../ds/SegmentedTabs.jsx';
import './media-catalog.css';
import CatalogPlayMark from './components/CatalogPlayMark.jsx';
import LanguageChips, {LanguageChip} from './components/LanguageChips.jsx';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import CatalogToolbar from '../CatalogToolbar.jsx';
import {marketInviteUrl} from '../storeReferral.js';
import {shareIcon,shareLink} from '../ds/linkActions.js';
import brandMark from '../assets/virena-mark.svg';
import Button from './components/CabinetButton.jsx';
import CabinetDialog from './components/CabinetDialog.jsx';
import EmptyState from '../ds/EmptyState.jsx';
import {profileInitialData,profileName} from './components/profileData.js';
import {useProfileSession} from './components/profileSession.js';
import './learning-resources.css';

const pluralRu=new Intl.PluralRules('ru');
const materialForms={one:'материал',few:'материала',many:'материалов',other:'материала'};
const slideForms={one:'слайд',few:'слайда',many:'слайдов',other:'слайда'};
const languages={RU:'Русский',EN:'English',UK:'Українська',BG:'Български'};
const courseName='Знакомство с кабинетом';
const rankName='3 звезды';
const certificates=[
 {id:'course-vr-100024',category:'Обучение',titles:{RU:courseName,EN:'Getting to know your account'},date:'05.11.2026',number:'VR-L-100024'},
 {id:'rank-vr-100024',category:'Ранги',titles:{RU:rankName,EN:'3 stars'},date:'04.11.2026',number:'VR-R-100024'}
];
const certificateTabs=[{value:'all',label:'Все категории'},{value:'learning',label:'Обучение'},{value:'rank',label:'Ранги'}];
const variants=(...entries)=>Object.fromEntries(entries.map(([language,...pages])=>[language,{pages}]));
const slideData=[
 {id:'about',title:'О компании Virena',versions:variants(
  ['RU',['Virena','Бизнес-центр партнёра'],['Команда','Обучение, приглашения и материалы'],['Личный кабинет','Профиль, структура и финансы']],
  ['EN',['Virena','Partner Business Centre'],['Team','Training, invitations and resources'],['Your account','Profile, team and finances']])},
 {id:'business',title:'Работа с командой',versions:variants(
  ['RU',['Первые шаги','Знакомство с кабинетом'],['Приглашения','Организуйте работу с новыми участниками']],
  ['UK',['Перші кроки','Знайомство з кабінетом']],['BG',['Първи стъпки','Запознаване с кабинета']])},
];
const printData=[
 {id:'stand',category:'Роллапы',title:'Роллап Virena',format:'85 × 200 см',sizeMm:[850,2000],versions:variants(['RU',['Virena','Бизнес-центр']],['EN',['Virena','Business Centre']])},
 {id:'leaflet',category:'Лифлеты',title:'Лифлет о Бизнес-центре',format:'A4, 2 сложения',sizeMm:[297,210],versions:variants(['RU',['Бизнес-центр','Команда и личный кабинет'],['Контакты','Обращайтесь к вашему партнёру']])},
 {id:'photowall',category:'Фотозона',title:'Бренд Virena',format:'300 × 240 см',sizeMm:[3000,2400],versions:variants(['RU',['Virena','']],['EN',['Virena','']])},
 {id:'guide',category:'Журналы и гайды',title:'Гид по кабинету',format:'A4',sizeMm:[210,297],versions:variants(['RU',['Личный кабинет','Краткий путеводитель'],['Команда','Приглашения и структура']])},
];
const available=new Set([...slideData,...printData].flatMap(item=>Object.keys(item.versions)));
const langLabel=lang=>languages[lang]||lang;
const certPrefs='virena-certificate-sharing';
function ResourceCardActions({children}) {
 return <CabinetControlSize.Provider value="40"><div className="resource-card-actions">{children}</div></CabinetControlSize.Provider>;
}

function certificateUrl(record){
 const url=new URL(import.meta.env.BASE_URL,location.origin);
 url.search=new URLSearchParams({tab:'cabinet',page:'certificates',intent:`public:${record.id}`});
 return url.href;
}
function certSettings(){try{return JSON.parse(localStorage.getItem(certPrefs))||{};}catch{return {};}}
function useCertSettings(){
 const [settings,setSettings]=useState(certSettings);
 useEffect(()=>{const sync=event=>{if(event.key===certPrefs)setSettings(certSettings());};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[]);
 const update=(record,enabled)=>setSettings(old=>{const value={...old,[record.id]:enabled};localStorage.setItem(certPrefs,JSON.stringify(value));return value;});
 return [settings,update];
}

function drawPage(title,lines,width,height,style='slide'){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=style==='rank'?'#eaf3ff':'#f2f7fd';ctx.fillRect(0,0,width,height);
 const margin=width*.072;
 ctx.strokeStyle='#2455a5';ctx.lineWidth=width/180;ctx.strokeRect(margin/2,margin/2,width-margin,height-margin);
 ctx.fillStyle='#174279';ctx.textAlign='center';
 ctx.font=`600 ${width*.028}px Arial`;ctx.fillText('VIRENA',width/2,height*.19);
 ctx.font=`700 ${width*.048}px Arial`;ctx.fillText(title,width/2,height*.43,width-margin*2);
 ctx.font=`400 ${width*.023}px Arial`;lines.forEach((line,index)=>ctx.fillText(line,width/2,height*(.57+index*.075),width-margin*2));
 return canvas;
}
function pdfForPages(pages,sizeMm){
 const chunks=['%PDF-1.4\n'],offsets=[0];
 let position=chunks[0].length;
 const push=value=>{chunks.push(value);position+=value.length;};
 const obj=(id,...parts)=>{offsets[id]=position;push(`${id} 0 obj\n`);parts.forEach(push);push('\nendobj\n');};
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>`${i*3+3} 0 R`).join(' ')}] >>`);
 pages.forEach((canvas,index)=>{
  const id=index*3+3;
  const width=sizeMm?sizeMm[0]*72/25.4:841.89;
  const height=sizeMm?sizeMm[1]*72/25.4:width*canvas.height/canvas.width;
  const image=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]),char=>char.charCodeAt(0));
  const commands=`q ${width} 0 0 ${height} 0 0 cm /Im Do Q`;
  obj(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
  obj(id+1,`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /Filter /DCTDecode /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length ${image.length} >>\nstream\n`,image,'\nendstream');
  obj(id+2,`<< /Length ${commands.length} >>\nstream\n${commands}\nendstream`);
 });
 const xref=position;
 push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
 return new Blob(chunks,{type:'application/pdf'});
}
function downloadPages(filename,pages,sizeMm){
 const url=URL.createObjectURL(pdfForPages(pages,sizeMm));
 const link=document.createElement('a');link.href=url;link.download=filename+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function downloadCourseCertificate(name=profileName,date='05.11.2026',title=courseName){
 const cert={...certificates[0],date};
 downloadPages(cert.number,[drawPage(title,[name,date,cert.number],1600,1131)]);
}
export function downloadLessonFile(lesson){
 downloadPages(lesson.id,[drawPage(lesson.title,[lesson.description],1600,1131)]);
}
function MediaFace({title,description,category}){
 return <div className="resource-face" data-category={category}><img src={brandMark} alt=""/>{title&&<strong>{title}</strong>}{description&&<span>{description}</span>}</div>;
}
function LangChips({values,value,onChange}){
 return <LanguageChips items={values} className="resource-languages" label="Языки"
  renderItem={lang=><LanguageChip key={lang} label={lang}
   pressed={onChange?value===lang:undefined} onClick={onChange?()=>onChange(lang):undefined}/>}/>;
}
function LanguageDialog({Shared,db,choices,initial,onClose,onConfirm,latinName,certificate=false}){
 const [language,setLanguage]=useState(initial);
 const missingLatin=certificate&&language==='EN'&&!latinName;
 return <CabinetDialog {...{Shared,db,onClose}} className="resource-language-dialog" title={certificate?'Язык сертификата':'Какой язык скачать?'}
  footer={<Button {...{Shared,db}} tone="Primary" label="Скачать" disabled={missingLatin} onClick={()=>onConfirm(language)}/>}>
  <fieldset aria-label="Язык файла" className="resource-file-languages">
   {[initial,...choices.filter(item=>item!==initial)].map(lang=><label key={lang}><input type="radio" name="material-language" checked={language===lang} onChange={()=>setLanguage(lang)}/><span>{langLabel(lang)} · PDF</span></label>)}
  </fieldset>
  {missingLatin&&<p>Заполните поле «Имя и фамилия латиницей» в личном профиле.</p>}
 </CabinetDialog>;
}
function PublicCertificate({Shared,db,record,enabled,owner,latinName}){
 const [language,setLanguage]=useState('RU');
 useEffect(()=>{if(!enabled)return;const meta=document.createElement('meta');meta.setAttribute('property','og:title');meta.setAttribute('content',`${record.titles[language]} · Virena`);document.head.append(meta);return()=>meta.remove();},[record,language,enabled]);
 if(!enabled)return <EmptyState as="section" className="resource-empty" illustration="search" title="Сертификат недоступен"/>;
 return <section className="resource-library">
  <h2>{record.titles[language]}</h2>
  <LangChips values={Object.keys(record.titles).filter(lang=>lang==='RU'||latinName)} value={language} onChange={setLanguage}/>
  <MediaFace title={record.titles[language]} description={language==='EN'?latinName:owner} category={record.category}/>
  <p>{record.date} · № {record.number}</p>
  <p>Сертификат подтверждён Virena</p>
  <Button {...{Shared,db}} tone="Primary" label="Перейти на сайт Virena" onClick={()=>location.assign(marketInviteUrl(language.toLowerCase()))}/>
 </section>;
}
export function CertificatesPage({Shared,db,intent='',cardsOnly=false}){
 const profile=useProfileSession();
 const personal=profile?.personal||profileInitialData.personal;
 const owner=[personal.firstName,personal.lastName].filter(Boolean).join(' ')||profileName;
 const latinName=personal.latinName||'';
 const [category,setCategory]=useState(intent==='rank'?'rank':'all');
 const [settings,update]=useCertSettings();
 const [sharing,setSharing]=useState(null);
 const [download,setDownload]=useState(()=>certificates.find(record=>intent===`download:${record.id}`)||null);
 const [notice,setNotice]=useState('');
 const cert=certificates.find(record=>intent===`public:${record.id}`);
 if(intent.startsWith('public:'))return <PublicCertificate {...{Shared,db,owner,latinName}} record={cert} enabled={Boolean(cert&&settings[cert.id])}/>;
 const records=intent==='empty'?[]:category==='all'?certificates:certificates.filter(record=>record.category===certificateTabs.find(tab=>tab.value===category)?.label);
 const beginShare=async record=>{
  try{if(await shareLink({title:record.titles.RU,url:certificateUrl(record)})==='copied')setNotice('Ссылка скопирована');}
  catch{setNotice('Не удалось поделиться ссылкой');}
 };
 return <section className="resource-library">
  {!cardsOnly&&<CatalogToolbar {...{Shared,db}} items={certificateTabs} value={category} onChange={setCategory} label="Категории сертификатов" idPrefix="learning-cert-" panelId="certificate-results"/>}
  <div id="certificate-results" role={cardsOnly?undefined:"tabpanel"} aria-labelledby={cardsOnly?undefined:'learning-cert-'+category} className="resource-grid">{records.map(record=><article className="resource-card media-catalog-card" key={record.id}>
   <MediaFace title={record.titles.RU} description={owner} category={record.category}/>
   <div className="resource-card-body media-catalog-copy">
    <h3 className="media-catalog-title">{record.titles.RU}</h3>
    <div className="resource-card-meta"><Shared.Status label={record.category}/><span>{record.date}</span></div>
    <div className="resource-card-tools"><LangChips values={Object.keys(record.titles)}/>
     <ResourceCardActions>
      <Button {...{Shared,db}} label="Скачать PDF" icon="download-minimalistic-linear" tone="Ghost" size="40" onClick={()=>setDownload(record)}/>
      <Button {...{Shared,db}} label="Поделиться" icon={shareIcon} tone="Ghost" size="40" onClick={()=>{setNotice('');setSharing(record);}}/>
     </ResourceCardActions>
    </div>
   </div>
  </article>)}</div>
  {records.length?(!cardsOnly&&<p>Записи с 1 по {records.length} из {records.length}</p>):<EmptyState className="resource-empty" role="status" illustration="materials" title="Сертификатов пока нет" titleAs="h3"/>}
  {sharing&&<CabinetDialog {...{Shared,db}} className="resource-language-dialog" title="Поделиться сертификатом" subtitle={<p>{sharing.titles.RU}</p>}
   notification={notice} onClose={()=>{setSharing(null);setNotice('');}}
   footer={<Button {...{Shared,db}} label="Поделиться ссылкой" tone="Primary" disabled={!settings[sharing.id]} onClick={()=>beginShare(sharing)}/>}>
   <div className="resource-public-toggle"><span>Доступ по ссылке</span><Shared.Toggle group={db.components.find(item=>item.name==='Boris / Switch')} value={Boolean(settings[sharing.id])} onChange={enabled=>{setNotice('');update(sharing,enabled);}} ariaLabel="Доступ по ссылке"/></div>
   {settings[sharing.id]&&<a href={certificateUrl(sharing)}>Открыть публичную страницу</a>}
  </CabinetDialog>}
  {download&&<LanguageDialog {...{Shared,db,latinName}} certificate choices={Object.keys(download.titles)} initial="RU" onClose={()=>setDownload(null)} onConfirm={lang=>{
   downloadPages(download.number,[drawPage(download.titles[lang],[lang==='EN'?latinName:owner,download.date,download.number],1600,1131,download.category==='Ранги'?'rank':'course')]);setDownload(null);
  }}/>}
 </section>;
}

function downloadResource(item,lang){
 const version=item.versions[lang];
 if(!version.pages?.length&&version.url){window.open(version.url,'_blank','noopener,noreferrer');return;}
 const [w,h]=item.sizeMm||[16,9];
 const scale=1600/Math.max(w,h);
 downloadPages(item.id+'-'+lang,version.pages.map(([title,description])=>drawPage(title,[description],Math.round(w*scale),Math.round(h*scale))),item.sizeMm);
}
function MediaViewer({Shared,db,item,initial,onClose,onDownload}){
 const [lang,setLang]=useState(initial),[index,setIndex]=useState(0),[scale,setScale]=useState(1),[grid,setGrid]=useState(false),[playing,setPlaying]=useState(false),[thumbnails,setThumbnails]=useState(false);
 const modal=useRef(null);
 const [full,setFull]=useState(false);
 const pages=item.versions[lang].pages;
 const select=value=>{setLang(value);setIndex(0);};
 const step=delta=>setIndex(previous=>Math.max(0,Math.min(pages.length-1,previous+delta)));
 useEffect(()=>{if(!playing)return;const timer=setInterval(()=>setIndex(prev=>(prev+1)%pages.length),3000);return()=>clearInterval(timer);},[playing,pages.length]);
 useEffect(()=>{
  const dialog=modal.current.closest('dialog');
  const handleKey=event=>{
   if(grid||event.target.closest('input,select,textarea')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
   event.preventDefault();
   step(event.key==='ArrowLeft'?-1:1);
  };
  dialog.addEventListener('keydown',handleKey);
  return ()=>dialog.removeEventListener('keydown',handleKey);
 },[pages.length,grid]);
 useEffect(()=>{
  const sync=()=>setFull(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',sync);
  return ()=>document.removeEventListener('fullscreenchange',sync);
 },[]);
 const leaveFullscreen=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  setFull(false);
 };
 const fullscreen=async()=>{
  if(full){await leaveFullscreen();return;}
  setFull(true);
  try{await modal.current?.requestFullscreen?.();}catch{/* Keep the focused slide view when browser fullscreen is unavailable. */}
 };
 return <CabinetDialog {...{Shared,db,onClose}} title={item.title} subtitle={<small>{item.format||`Слайд ${index+1} из ${pages.length}`}</small>} className={`resource-viewer${full?" is-immersive":""}`}
  headerActions={<LangChips values={Object.keys(item.versions).filter(code=>item.versions[code].pages?.length)} value={lang} onChange={select}/>}
  onSwipe={grid?undefined:step}>
  <div className="resource-viewer-content" ref={modal}>
   {grid?<div className="resource-viewer-grid">{pages.map(([title,description],i)=><button className="resource-preview-button" type="button" key={i} onClick={()=>{setIndex(i);setGrid(false);}}><MediaFace title={title} description={description}/></button>)}</div>:
    <div className="resource-viewer-stage"><div className="resource-stage-image" style={{'--page-ratio':item.sizeMm?item.sizeMm[0]/item.sizeMm[1]:16/9}}><div style={{width:`calc(min(100cqw, 100cqh * var(--page-ratio)) * ${scale})`}}><MediaFace title={pages[index][0]} description={pages[index][1]}/></div></div>
    </div>}
   <div className="resource-viewer-controls">
    <Button {...{Shared,db}} icon="Auth / Icon / Back" label="Предыдущая страница" size="40" disabled={index===0||grid} onClick={()=>step(-1)}/>
    <span aria-live="polite" className="resource-page-count">{index+1} / {pages.length}</span>
    <span className="drawer-next"><Button {...{Shared,db}} icon="Auth / Icon / Back" label="Следующая страница" size="40" disabled={index===pages.length-1||grid} onClick={()=>step(1)}/></span>
    <Button {...{Shared,db}} icon="magnifier-zoom-in-linear" label={scale===1?"Увеличить":"Уменьшить"} size="40" disabled={grid} pressed={scale!==1} onClick={()=>setScale(scale===1?1.5:1)}/>
    {!item.format&&<>
     <Button {...{Shared,db}} icon={playing?'pause-linear':'play-linear'} label={playing?'Приостановить слайд-шоу':'Слайд-шоу'} size="40" pressed={playing} onClick={()=>{setGrid(false);setPlaying(!playing);}}/>
     <Button {...{Shared,db}} icon="full-screen-linear" label={full?"Выйти из полного экрана":"Полный экран"} size="40" pressed={full} onClick={fullscreen}/>
     <Button {...{Shared,db}} icon="widget-linear" label="Все слайды" size="40" pressed={grid} onClick={()=>{setPlaying(false);setGrid(!grid);}}/>
    </>}
    <Button {...{Shared,db}} icon="download-minimalistic-linear" label="Скачать" size="40" onClick={async()=>{if(full)await leaveFullscreen();onDownload(item,lang);}}/>
   </div>
   {pages.length>1&&!grid&&<><button type="button" className="resource-thumbnails-toggle" aria-expanded={thumbnails} onClick={()=>setThumbnails(!thumbnails)}>Миниатюры</button><div className="resource-thumbnails" data-expanded={thumbnails}>{pages.map(([title,description],i)=><button type="button" className="resource-preview-button" key={i} aria-current={i===index?'true':undefined} onClick={()=>{setIndex(i);setGrid(false);}}><MediaFace title={title} description={description}/></button>)}</div></>}
  </div>
 </CabinetDialog>;
}
function MediaLibrary({Shared,db,print,intent='',navigate,cardsOnly=false,showCategories=false}){
 const gumloop=document.documentElement.hasAttribute('data-gumloop-trial');
 const all=print?printData:slideData;
 const route=print?'print-materials':'slides';
 const categories=useMemo(()=>[...new Set(all.map(item=>item.category))],[all]);
 const [query,setQuery]=useState(''),[language,setLanguage]=useState(()=>!cardsOnly&&available.has(document.documentElement.lang.toUpperCase())?document.documentElement.lang.toUpperCase():'all');
 const linked=all.find(item=>[`view:${item.id}`,`download:${item.id}`].includes(intent));
 const start=linked&&{item:linked,lang:Object.keys(linked.versions)[0]};
 const [versions,setVersions]=useState({}),[viewer,setViewer]=useState(intent.startsWith('view:')?start:null),[download,setDownload]=useState(intent.startsWith('download:')?start:null),[shown,setShown]=useState(12);
 const category=print&&categories.includes(intent)?intent:'';
 const needle=query.trim().toLocaleLowerCase('ru');
 const searching=needle.length>=2;
 const matching=all.filter(item=>(!category||item.category===category)&&(language==='all'||item.versions[language])&&(!searching||[item.title,item.category].join(' ').toLocaleLowerCase('ru').includes(needle)));
 const languageValues=[...new Set(all.flatMap(item=>Object.keys(item.versions)))];
 const categoryMode=print&&!category&&!searching&&(!cardsOnly||showCategories);
 const panelId=route+(showCategories?'-categories':'')+'-results';
 const grouped=categories.map(cat=>[cat,matching.filter(item=>item.category===cat)]).filter(([,items])=>items.length);
 const total=categoryMode?grouped.length:matching.length;
 const emptyTitle=searching
  ? print?'Материалы не найдены':'Презентации не найдены'
  : print?'Материалов на выбранном языке пока нет':'Презентаций на выбранном языке пока нет';
 const selectLang=(lang)=>{setLanguage(lang);setShown(12);};
 const changeQuery=value=>{setQuery(value);setShown(12);};
 const reset=()=>{changeQuery('');selectLang('all');};
 const startDownload=(item,lang)=>Object.keys(item.versions).length===1?downloadResource(item,lang):setDownload({item,lang});
 const langTabs={items:[{value:'all',label:'Все'},...languageValues.map(lang=>({value:lang,label:lang}))],value:language,onChange:selectLang,label:'Язык материалов',idPrefix:route+'-lang-',panelId};
 const parentUrl=new URL(location.href);
 parentUrl.searchParams.delete('intent');
 return <section className={'resource-library'+(category?' resource-category-page':'')}>
  {!cardsOnly&&<CatalogToolbar {...{Shared,db,query}} {...(category?{}:langTabs)}
   leading={category&&<nav className="resource-category-path" aria-label="Путь к печатным материалам">
    <a href={parentUrl.href} onClick={event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();changeQuery('');navigate(route);}}}>Печатные материалы</a>
    <DisclosureChevron/><span aria-current="page">{category}</span>
   </nav>}
   actions={category&&<SegmentedTabs {...langTabs} surface="page"/>}
   onQueryChange={changeQuery} searchLabel={print?'Найти материал':'Найти презентацию'}/>}
  <div id={panelId} role={cardsOnly?undefined:'tabpanel'} aria-labelledby={cardsOnly?undefined:route+'-lang-'+language}>
  {!total?<EmptyState className="resource-empty" role={gumloop?'status':undefined} illustration="search" title={emptyTitle} titleAs="h3"><Button {...{Shared,db}} label={gumloop&&searching?'Сбросить поиск и фильтры':'Сбросить фильтры'} onClick={reset}/></EmptyState>:
   <div className="resource-grid">{categoryMode?grouped.slice(0,shown).map(([cat,items])=><article className="resource-card media-catalog-card" key={cat}>
    <button type="button" className="resource-preview-button" aria-label={cat} onClick={()=>navigate(route,cat)}><MediaFace title={items[0].title} description={items[0].format} category={cat}/></button>
    <div className="resource-card-body media-catalog-copy"><h3 className="media-catalog-title">{cat}</h3><p>{items.length} {materialForms[pluralRu.select(items.length)]}</p><div className="resource-card-tools"><LangChips values={[...new Set(items.flatMap(item=>Object.keys(item.versions)))]} onChange={lang=>{selectLang(lang);navigate(route,cat);}}/></div></div>
   </article>):matching.slice(0,shown).map(item=>{
    const choices=Object.keys(item.versions);
    const lang=choices.includes(versions[item.id])?versions[item.id]:choices.includes(language)?language:choices[0];
    const version=item.versions[lang],image=version.pages?.[0];
    const down=choices.some(code=>item.versions[code].pages||item.versions[code].file);
    return <article className="resource-card media-catalog-card" key={item.id}>
     <div className="resource-card-preview">{image?<button type="button" className="resource-preview-button" aria-label={`Открыть: ${item.title}`} onClick={()=>setViewer({item,lang})}>
      <MediaFace title={image[0]} description={image[1]}/>{!print&&<CatalogPlayMark Shared={Shared}/>}
     </button>:<MediaFace title={item.title}/>}</div>
     <div className="resource-card-body media-catalog-copy">
      <h3 className="media-catalog-title">{item.title}</h3>
      {item.category&&<div className="resource-card-meta"><Shared.Status label={item.category}/></div>}
      <p className="media-catalog-description">{print?['PDF',item.format].filter(Boolean).join(' · '):version.pages&&`${version.pages.length} ${slideForms[pluralRu.select(version.pages.length)]}`}</p>
      <div className="resource-card-tools">
       <LangChips values={choices} value={lang} onChange={code=>setVersions(old=>({...old,[item.id]:code}))}/>
       <ResourceCardActions>
        {version.url&&<a href={version.url} rel="noreferrer" target="_blank">{version.url.includes('docs.google.com/presentation')?'Открыть в Google Презентациях':version.url.includes('drive.google.com')?'Открыть на Диске':'Открыть'}</a>}
        {down&&<Button {...{Shared,db}} label="Скачать PDF" icon="download-minimalistic-linear" tone="Ghost" size="40" onClick={()=>startDownload(item,lang)}/>}
       </ResourceCardActions>
      </div>
     </div>
    </article>;
   })}</div>}
  </div>
  {!cardsOnly&&total>0&&<p>Показано {Math.min(shown,total)} из {total}</p>}
  {!cardsOnly&&shown<total&&<Button {...{Shared,db}} label="Показать ещё" onClick={()=>setShown(shown+12)}/>}
  {viewer&&<MediaViewer {...{Shared,db}} item={viewer.item} initial={viewer.lang} onClose={()=>setViewer(null)} onDownload={startDownload}/>}
  {download&&<LanguageDialog {...{Shared,db}} choices={Object.keys(download.item.versions)} initial={download.lang} onClose={()=>setDownload(null)} onConfirm={lang=>{downloadResource(download.item,lang);setDownload(null);}}/>}
 </section>;
}
export const SlidesPage=props=><MediaLibrary {...props}/>;
export const PrintMaterialsPage=props=><MediaLibrary {...props} print/>;
