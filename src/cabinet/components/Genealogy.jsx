import CabinetButton from './CabinetButton.jsx';
import BackButton from '../../ds/BackButton.jsx';
import ExpandingSearch from '../../ExpandingSearch.jsx';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import MemberOwnBadge from './MemberOwnBadge.jsx';
import MemberPackage from './MemberPackage.jsx';
import {flushSync} from 'react-dom';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {genealogyCells as defaultCells, activityLabel, legLabel, outermost, calculationLabel} from './genealogyData.js';
import './genealogy.css';
import breadcrumbChevron from '../../assets/navigation/alt-arrow-right-linear.svg?raw';
import TreeMemberState from './TreeMemberState.jsx';
import MemberAvatar from './MemberAvatar.jsx';
import TreeMemberNode from './TreeMemberNode.jsx';
import MemberRank from './MemberRank.jsx';
import {memberStates as statusLabels} from './MemberStatus.jsx';
import ParticipantDetails from './ParticipantDetails.jsx';

// Product components: the snapshot has no binary-tree node or connector family.
function TreeArrow({direction='right',Shared}){return <span className={`genealogy-arrow arrow-${direction}`} aria-hidden="true"><Shared.Icon name="Auth / Icon / Back"/></span>;}
function TreeNavIcon({Shared,direction}){return <span className={`genealogy-nav-icon nav-${direction}`} aria-hidden="true"><Shared.Icon name={direction==='home'?'Virena / Navigation icon / Home':'Auth / Icon / Back'}/></span>;}
function Avatar({cell,photo,Shared}){return <MemberAvatar cell={cell} photo={photo} Shared={Shared} size={36}/>;}
function OwnMemberCard({cell,photo,Shared,db,onDetails,side,disabled,onChange}){
 return <div className="genealogy-node is-own"><section className={`genealogy-member own-tree-card state-${cell.state}`} aria-label="Ваша ячейка">
  <div className="own-card-header"><Avatar Shared={Shared} cell={cell} photo={photo}/><div className="genealogy-identity"><strong>{cell.name||cell.login}</strong><span>{cell.login}</span></div><Shared.Button group={db.components.find(c=>c.name==='Boris / Icon button')} choice={{Tone:'Ghost',Size:'40'}} ariaLabel={`Подробная информация: ${cell.login}`} iconContent={<Shared.Icon name="Auth / Icon / Info"/>} onClick={()=>onDetails(cell)}/></div>
  <div className="own-card-meta"><MemberPackage pack={cell.pack} empty="Без статуса"/><MemberOwnBadge/><span className="genealogy-you">Ваша ячейка</span><MemberRank rank={cell.rank}/></div>
  <div className="own-card-summary"><div className="tree-own-totals"><span><strong>{cell.counts[0]+cell.counts[1]}</strong> участников</span><span><strong>{cell.steps}</strong> шагов</span></div><TreeMemberState cell={cell} Shared={Shared}/></div>
  <TreeLegMetrics points={cell.points} counts={cell.counts} unit="баллы" valueLabel="Остаток" showStrength={!disabled} className="own-card-legs" placementSide={side} db={db} onSelect={onChange} disabled={disabled}
   group={{className:'own-card-placement',label:<>Куда направлять новых приглашённых: <span aria-live="polite">выбрано {side==='L'?'лево':'право'}</span></>}}/>
 </section></div>;
}

function MiniMemberCard({cell,onOpen,onDetails,Shared}){
 const title=(cell.personal&&cell.name)||cell.login;
 const days=cell.deadlineOrder??cell.days;
 const status=cell.state==='grace'&&Number.isInteger(days)?`Продлить · ${days} дн.`:statusLabels[cell.state]||activityLabel(cell);
 return <div className={`genealogy-node node-mini state-${cell.state}`}>
  <TreeMemberNode cell={cell} Shared={Shared} title={<>{title}{cell.rank>0&&<MemberRank rank={cell.rank}/>}</>} showAvatar={false}
   subtitle={status}
   label={`Открыть ветку ${cell.login}`} tooltip={[title,title!==cell.login&&cell.login,activityLabel(cell)].filter(Boolean).join(' · ')}
   onClick={onOpen} onContextMenu={e=>{e.preventDefault();onDetails(cell);}}/>
 </div>;
}
function MemberCard({cells,cell, compact, onOpen, root, onDetails, Shared, db, boundary, photo, company=false}) {
 const timer=useRef(null), held=useRef(false), start=useRef(null);
 const cancel=()=>clearTimeout(timer.current);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const pointerDown=e=>{held.current=false;if(e.pointerType!=='touch')return;start.current={x:e.clientX,y:e.clientY};timer.current=setTimeout(()=>{held.current=true;onDetails(cell);},550);};
 const pointerMove=e=>{if(start.current&&Math.hypot(e.clientX-start.current.x,e.clientY-start.current.y)>10)cancel();};
 const below=cells.filter(c=>c.path.startsWith(cell.path)&&c.path.length>cell.path.length);
 const extraLevels=below.length?Math.max(...below.map(c=>c.path.length-cell.path.length)):0;
 const visibleName = cell.personal && cell.state!=='inactive' ? cell.name : '';
 return <div className={`genealogy-node ${boundary&&extraLevels>0?'has-hidden-levels':''} ${compact?'node-compact':''} ${cell.path===''?'is-own':''}`}><button type="button" className={`genealogy-member ${compact ? 'is-compact' : ''} state-${cell.state}`} onClick={e=>{if(held.current){held.current=false;e.preventDefault();return;}if(root)onDetails(cell);else onOpen();}} onContextMenu={e=>{e.preventDefault();cancel();onDetails(cell);}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={cancel} onPointerCancel={cancel} aria-label={`${root ? 'Информация об участнике' : 'Открыть ветку'} ${cell.login}`} data-login={cell.login}>
  <span className="genealogy-member-head">
   <Avatar Shared={Shared} cell={cell} photo={photo}/>
   <span className="genealogy-identity"><strong title={visibleName||cell.login}>{visibleName||cell.login}</strong><span title={visibleName?cell.login:'Участник структуры'}>{visibleName?cell.login:'Участник структуры'}</span></span>
  </span>
  <span className="genealogy-card-meta"><MemberPackage pack={cell.pack} empty={cell.state==='client'?'—':'Без статуса'}/>{!company&&cell.path===''&&<MemberOwnBadge/>}{cell.ownExtra&&<span className="genealogy-you">Ваша ячейка</span>}<MemberRank rank={cell.rank}/></span>
  {cell.path===''&&<span className="tree-own-totals"><span><strong>{cell.counts[0]+cell.counts[1]}</strong> участников</span><span><strong>{cell.steps}</strong> шагов</span></span>}
  <TreeLegMetrics points={cell.points} counts={cell.counts} unit="баллы" showStrength compactStrength/>

 <span className="tree-card-facts"><span>Шагов: {cell.state==='client'?'—':cell.steps}</span>{!company&&cell.personal&&!cell.ownExtra&&cell.path&&<span>Лично приглашённый</span>}{cell.personal&&cell.purchases>0&&<span>Покупает</span>}</span>
 <TreeMemberState cell={cell} Shared={Shared}/>
 </button>{boundary&&extraLevels>0&&<button type="button" className={`genealogy-more ${boundary}`} onClick={onOpen} aria-label={`Открыть следующие ${extraLevels} уровня под ${cell.login}`}>Ещё {extraLevels} ур. <TreeArrow Shared={Shared} direction="down"/></button>}<span className="genealogy-info"><Shared.Button group={db.components.find(c=>c.name==='Boris / Icon button')} choice={{Tone:'Ghost',Size:'40'}} ariaLabel={`Подробная информация: ${cell.login}`} iconContent={<Shared.Icon name="Auth / Icon / Info"/>} onClick={()=>onDetails(cell)}/></span></div>;
}

export default function Genealogy({Shared, db, photo, cells=defaultCells, initialPath, placementSide='L', navigation, placementDisabled=false, onPlacementChange,onReturnList,onOwnSlot,onCellDetails,onVacantSelect,isVacantAvailable,hideSearch=false,boundaryLabel='Ваша ячейка · начало доступной структуры'}) {
 const [rootPath, setRootPath] = useState(()=>{
  const intent=new URLSearchParams(location.search).get('intent')||'';
  const path=initialPath??(intent.startsWith('participant:')?intent.slice('participant:'.length):'');
  return cells.some(c=>c.path===path)?path:'';
 });
 const [viewSize,setViewSize]=useState('');
 const drilldown=parseInt(viewSize,10)<=700;
 const [highlight,setHighlight]=useState(null),completedNavigation=useRef(null),boardRef=useRef(null);
 const [selected,setSelected]=useState(()=>{
  const intent=new URLSearchParams(location.search).get('intent');
  return cells.find(cell=>intent==='member:'+cell.path)||null;
 });
 const showDetails=onCellDetails||setSelected;
 const vacantAction=path=>onVacantSelect&&isVacantAvailable?.(path)&&<CabinetButton {...{Shared,db}} size="40" tone="Primary" label="Выбрать" ariaLabel="Выбрать позицию" onClick={()=>onVacantSelect(path)}/>;
 const [busy,setBusy]=useState(false);
 const [compactView,setCompactView]=useState(()=>window.innerHeight<1000);
 const scene=useRef(null),locked=useRef(false),alive=useRef(true),animations=useRef([]);
 const [links,setLinks]=useState([]);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;animations.current.forEach(a=>a.cancel());};},[]);
 const [query, setQuery] = useState('');
 const [searchOpen, setSearchOpen] = useState(false);
 const canvas = useRef(null), pan=useRef(null);
 const panStart=e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,input,label,a'))return;pan.current={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop};e.currentTarget.setPointerCapture(e.pointerId);};
 const panMove=e=>{if(!pan.current)return;e.currentTarget.scrollLeft=pan.current.left+pan.current.x-e.clientX;e.currentTarget.scrollTop=pan.current.top+pan.current.y-e.clientY;};
 const panEnd=()=>{pan.current=null;};
 const current = cells.find(c=>c.path === rootPath);
 const rootButton = useRef(null);
 useEffect(()=>{
  const viewport=canvas.current;
  const center=()=>{viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2;const height=viewport.clientHeight;setViewSize(`${viewport.clientWidth}:${height}`);setCompactView(height<740);};
  const observer=new ResizeObserver(center);observer.observe(viewport);center();
  return ()=>observer.disconnect();
 },[]);
 const open = async path => {
  if(locked.current||path===rootPath||!cells.some(c=>c.path===path))return;
  setHighlight(null);
  const travelY=path.length<rootPath.length?-28:28;
  const update=()=>{setRootPath(path);setSearchOpen(false);setQuery('');};
  if(drilldown||window.matchMedia('(prefers-reduced-motion: reduce)').matches){update();if(drilldown)boardRef.current?.scrollIntoView({block:'start'});requestAnimationFrame(()=>rootButton.current?.querySelector('button')?.focus({preventScroll:true}));return;}
  locked.current=true;setBusy(true);
  try{
   const leave=scene.current.animate([{opacity:1,transform:'translate(0, 0)'},{opacity:0,transform:`translateY(${-travelY}px)`}],{duration:160,easing:'ease-in',fill:'forwards'});
   animations.current=[leave];await leave.finished;if(!alive.current)return;
   flushSync(update);leave.cancel();
   const enter=scene.current.animate([{opacity:0,transform:`translateY(${travelY}px)`},{opacity:1,transform:'translate(0, 0)'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
   animations.current=[enter];await enter.finished;enter.cancel();
   rootButton.current?.querySelector('button')?.focus({preventScroll:true});
  }catch(error){if(error.name!=='AbortError')throw error;}
  finally{locked.current=false;if(alive.current)setBusy(false);}
 };
 useEffect(()=>{
  if(drilldown)return;
  const measure=()=>{
   const el=scene.current;if(!el)return;const box=el.getBoundingClientRect();const paths=[];
   const root=el.querySelector('.genealogy-root .genealogy-member');
   el.querySelectorAll('.genealogy-slot.has-parent').forEach(slot=>{
    const path=slot.dataset.treePath;const target=slot.querySelector('.genealogy-member,.genealogy-vacant');
    const parentPath=path.slice(0,-1);const parent=parentPath===rootPath?root:el.querySelector(`[data-tree-path="${parentPath}"] .genealogy-member`);
    if(!parent||!target)return;const a=parent.getBoundingClientRect(),b=target.getBoundingClientRect();
    if(slot.parentElement.classList.contains('level-3')){const x=b.left+b.width/2-box.left,y=a.bottom-box.top,endY=b.top-box.top;paths.push({path,d:`M ${x} ${y} V ${endY}`});return;}
    const left=path.endsWith('L'),x=(left?a.left:a.right)-box.left,y=a.top+a.height*.52-box.top;
    const endX=b.left+b.width/2-box.left,endY=b.top-box.top;const sign=left?-1:1;const radius=Math.min(24,Math.abs(endX-x),Math.max(0,endY-y));
    paths.push({path,d:`M ${x} ${y} H ${endX-sign*radius} Q ${endX} ${y} ${endX} ${y+radius} V ${endY}`});
   });setLinks(paths);
  };const observer=new ResizeObserver(measure);observer.observe(scene.current);scene.current.querySelectorAll('.genealogy-member,.genealogy-vacant').forEach(node=>observer.observe(node));measure();return()=>observer.disconnect();
 },[rootPath,compactView,viewSize,current.points[0],current.points[1]]);
 const results = useMemo(()=>{
  const q=query.trim().toLocaleLowerCase('ru');
  return q.length<3 ? [] : cells.filter(c=>`${c.login} ${c.personal ? c.name : ''}`.toLocaleLowerCase('ru').includes(q)).slice(0,10);
 },[query,cells]);

 useEffect(()=>{
  if(!navigation||completedNavigation.current===navigation||busy)return;
  if(rootPath!==navigation.path){open(navigation.path);return;}
  completedNavigation.current=navigation;
  setHighlight(`${navigation.path}${placementSide}`);
 },[navigation,busy,rootPath,placementSide]);
 useEffect(()=>setHighlight(null),[placementSide]);
 useEffect(()=>{
  if(!highlight||busy)return;
  const frame=requestAnimationFrame(()=>{const viewport=canvas.current,target=viewport?.querySelector(`[data-tree-path="${highlight}"] .genealogy-vacant`);if(!target)return;boardRef.current?.scrollIntoView({block:'start',behavior:'instant'});const v=viewport.getBoundingClientRect(),t=target.getBoundingClientRect(),free=v.height-0-32;viewport.scrollTo({left:viewport.scrollLeft+t.left-v.left-(v.width-t.width)/2,top:viewport.scrollTop+t.top-v.top-Math.max(16,(free-t.height)/2),behavior:'instant'});target.focus({preventScroll:true});});return()=>cancelAnimationFrame(frame);
 },[highlight,navigation,viewSize,busy]);

 const path = Array.from({length:rootPath.length+1},(_,i)=>cells.find(c=>c.path===rootPath.slice(0,i))).filter(Boolean);
 const shortPath = path.length>4 ? [path[0],null,...path.slice(-2)] : path;
 const parent=path.at(-2);
 const nextPath = `${outermost(placementSide,cells).path}${placementSide}`;
 const treeNavigation=<nav className="genealogy-navigation" aria-label="Навигация по структуре">{[
   ['Начало','',rootPath==='','home'],
   ['Выше',rootPath.slice(0,-1),rootPath==='','up'],
   ['Внизу слева',outermost('L',cells).path,!cells.some(c=>c.path==='L'),'down-left'],
   ['Внизу справа',outermost('R',cells).path,!cells.some(c=>c.path==='R'),'down-right']
  ].map(([label,target,disabled,direction])=><Shared.Button key={label} group={db.components.find(c=>c.name===(drilldown?'Boris / Icon button':'Boris / Button'))} choice={{Tone:'Soft',Size:'40'}} label={drilldown?undefined:label} ariaLabel={label} iconContent={<TreeNavIcon Shared={Shared} direction={direction}/>} disabled={disabled||busy} onClick={()=>{canvas.current.scrollTo({top:0,behavior:'instant'});open(target);}}/>)}</nav>;
 return <div ref={boardRef} className={`genealogy visual-tree ${drilldown?'is-drilldown':''} ${compactView?'is-short':''}`}>
  <div className="genealogy-tools">
   <div className="genealogy-location-panel">{onReturnList&&<div className="genealogy-return genealogy-return-mobile"><BackButton {...{Shared,db}} label="В таблицу" onClick={onReturnList}/></div>}<div className="genealogy-location"><nav aria-label="Путь в дереве">{shortPath.map((c,i)=><React.Fragment key={c?.path??'ellipsis'}>{i>0&&<span className="genealogy-breadcrumb-chevron" aria-hidden="true" dangerouslySetInnerHTML={{__html:breadcrumbChevron.replace('stroke="black"','stroke="currentColor"')}}/>}{c?<button type="button" onClick={()=>open(c.path)} aria-current={c.path===rootPath?'location':undefined} aria-label={c.login}>{c.login}</button>:<span>…</span>}</React.Fragment>)}</nav><span aria-live="polite">Уровень {rootPath.length}{rootPath&&` · ${legLabel(rootPath).toLocaleLowerCase('ru')}`}</span></div>

  {!drilldown&&treeNavigation}
   </div>
   {!hideSearch&&<div className="genealogy-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setSearchOpen(false);}} onFocus={()=>setSearchOpen(true)} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.querySelector('input')?.focus();setSearchOpen(false);}if(e.key==='ArrowDown'&&e.target.tagName==='INPUT'){e.preventDefault();e.currentTarget.querySelector('.genealogy-result')?.focus();}}}>
    <ExpandingSearch {...{Shared,db}} label="Поиск по структуре" value={query} onChange={value=>{setQuery(value);setSearchOpen(Boolean(value));}}/>
    {searchOpen && query.trim().length>0 && <div className="genealogy-results" role="region" aria-label="Результаты поиска">
     {query.trim().length<3 ? <p role="status">Введите не менее 3 символов</p> : results.length ? results.map(c=><button type="button" className="genealogy-result" key={c.path} onClick={()=>{showDetails(c);setSearchOpen(false);}}><strong>{c.login}</strong>{c.personal && <span>{c.name}</span>}<small>{legLabel(c.path)} · уровень {c.path.length}</small></button>) : <p role="status">В вашей структуре не найдено</p>}
    </div>}
   </div>}
  </div>
  <div className="genealogy-viewport" onPointerDown={panStart} onPointerMove={panMove} onPointerUp={panEnd} onPointerCancel={panEnd} ref={canvas} tabIndex={drilldown?undefined:0} role="region" aria-label={drilldown?"Бинарное дерево":"Бинарное дерево, прокручиваемая область"}>
   <div className="genealogy-board-space"><div ref={scene} className="genealogy-canvas" aria-busy={busy} inert={busy||undefined}>
    {!drilldown&&<svg className="genealogy-links" aria-hidden="true">{links.map(link=><path key={link.path} d={link.d} data-branch={link.path} className={!placementDisabled&&rootPath===''&&link.path===placementSide?'is-placement-selected':undefined}/>)}</svg>}

    <div className="genealogy-ancestry">
     {rootPath.length>1&&<button type="button" className="genealogy-ancestor-more" onClick={()=>open('')}><TreeArrow Shared={Shared} direction="up"/>Ещё {rootPath.length-1} {rootPath.length===2?'уровень':'уровня'} выше · {hideSearch?'к вершине ветки':'к вашей ячейке'}</button>}
     {rootPath?<button type="button" className="genealogy-ancestor" aria-label={`Выше: ${path.at(-2).login}`} onClick={()=>open(rootPath.slice(0,-1))}><span className="genealogy-parent-person"><Avatar Shared={Shared} cell={parent} photo={parent.path===''?photo:parent.personal?parent.photo:null}/><span><strong title={parent.personal?parent.name:parent.login}>{parent.personal?parent.name:parent.login}</strong>{parent.personal&&<small>{parent.login}</small>}</span></span><span className="genealogy-up-action" aria-hidden="true"><TreeArrow Shared={Shared} direction="up"/></span></button>:<span className="genealogy-boundary">{boundaryLabel}</span>}
    </div>
    <div className={`genealogy-root ${rootPath?'has-ancestors':'is-own-root'}`} ref={rootButton}>{onReturnList&&<div className="genealogy-return genealogy-return-card"><BackButton {...{Shared,db}} label="В таблицу" onClick={onReturnList}/></div>}{rootPath===''&&onPlacementChange?<OwnMemberCard cell={current} photo={photo} Shared={Shared} db={db} onDetails={showDetails} side={placementSide} disabled={placementDisabled} onChange={onPlacementChange}/>:<MemberCard company={hideSearch} cells={cells} Shared={Shared} db={db} onDetails={showDetails} cell={current} photo={current.path===''?photo:current.personal?current.photo:null} root onOpen={()=>rootPath && open(rootPath.slice(0,-1))}/>}</div>
    {drilldown?<nav className="tree-branches" aria-label="Ветви выбранной ячейки">
     {['L','R'].map(side=>{
      const target=rootPath+side;
      const child=cells.find(c=>c.path===target);
      const label=side==='L'?'Левая ветвь':'Правая ветвь';
      return child?<button type="button" key={side} onClick={()=>open(target)}>
       <Avatar cell={child} photo={child.personal?child.photo:null} Shared={Shared}/>
       <span><small>{label}</small><strong>{child.personal?child.name||child.login:child.login}</strong></span>
       <MemberRank rank={child.rank}/><TreeMemberState cell={child} Shared={Shared}/><TreeNavIcon Shared={Shared} direction={side==='L'?'down-left':'down-right'}/>
      </button>:<div key={side} data-tree-path={target}><span className={`genealogy-vacant ${highlight===target?'is-forecast-highlight':''}`} tabIndex={highlight===target?-1:undefined} aria-label={highlight===target?'Место следующего приглашённого':undefined}><small>{label}</small>Свободная позиция{!placementDisabled&&target===nextPath&&<strong>Сюда встанет следующий</strong>}{!rootPath&&onOwnSlot&&<button type="button" className="tree-vacant-action" onClick={()=>onOwnSlot(side)}>Можно занять своей нижней ячейкой</button>}{vacantAction(target)}</span></div>;
     })}
    </nav>:(parseInt(viewSize,10)>=900?[1,2,3]:[1,2]).map(level=><div key={level} className={`genealogy-level level-${level}`} style={{'--tree-columns':2**level}}>{Array.from({length:2**level},(_,i)=>{
     const relative=i.toString(2).padStart(level,'0').replaceAll('0','L').replaceAll('1','R');
     const fullPath=rootPath+relative;
     const c=cells.find(c=>c.path===fullPath);
     const parent=cells.some(c=>c.path===fullPath.slice(0,-1));
     return <div key={relative} className={`genealogy-slot leg-${relative[0]==='L'?'left':'right'} ${parent?'has-parent':''}`} data-tree-path={fullPath}>
      {c?(level===3?<MiniMemberCard cell={c} Shared={Shared} db={db} onDetails={showDetails} onOpen={()=>open(c.path)}/>:<MemberCard company={hideSearch} cells={cells} Shared={Shared} db={db} onDetails={showDetails} cell={c} photo={c.personal?c.photo:null} onOpen={()=>open(c.path)}/>):<div className={`genealogy-vacant ${highlight===fullPath?'is-forecast-highlight':''}`} tabIndex={highlight===fullPath?-1:undefined} aria-label={highlight===fullPath?'Место следующего приглашённого':undefined} title="Свободная позиция"><span>Свободная позиция</span>{!placementDisabled&&fullPath===nextPath&&<strong>Сюда встанет следующий</strong>}{fullPath.length===1&&onOwnSlot&&<button type="button" className="tree-vacant-action" onClick={()=>onOwnSlot(fullPath)}>Можно занять своей нижней ячейкой</button>}{vacantAction(fullPath)}</div>}
     </div>;
    })}</div>)}
   </div></div>
  </div>
 <div className="genealogy-board-footer">
  {drilldown&&treeNavigation}
  <p className="genealogy-calculation">{calculationLabel}</p>
 </div>
 {selected&&<ParticipantDetails origin="tree" photo={selected.path===''?photo:selected.personal?selected.photo:null} cell={selected} cells={cells} Shared={Shared} db={db} onClose={()=>setSelected(null)} onNavigate={open}/>}
 </div>;
}
