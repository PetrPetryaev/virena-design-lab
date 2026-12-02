import {formatUserTime} from '../../userTime.js';
import {ownerActivity} from './ownerActivity.js';
import CabinetDialog from './CabinetDialog.jsx';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import React,{useEffect,useRef,useState} from 'react';
import Genealogy from './Genealogy.jsx';
import GenealogyCardIdeas from './GenealogyCardIdeas.jsx';
import GenealogyRegistration from './GenealogyRegistration.jsx';
import {outermost,formatPoints,activityLabel,dataAsOf} from './genealogyData.js';
import {directoryCells as genealogyCells} from './memberDirectory.js';
import {currentPackage} from './memberStates.js';
import {BannerCard} from './Cards.jsx';
import EmptyIllustration from './EmptyIllustration.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import './genealogy-workspace.css';

export function TreeDialog({compact=false,...props}){
 return <CabinetDialog {...props} className={`tree-dialog${compact?' tree-confirm-dialog':''}`}/>;
}

// All scenarios below are fixtures. No registration requests or account mutations.
function fixture(member,scenario,activeCell,financeScenario){
 let list=genealogyCells.map(c=>({...c}));
 if(scenario==='empty'||scenario==='extra-slots'||scenario==='slot-taken')list=list.slice(0,1).map(c=>({...c,points:[0,0],counts:[0,0]}));
 if(scenario==='single')list=list.slice(0,2).map(c=>({...c,points:c.path?[0,0]:[2400,0],counts:c.path?[0,0]:[1,0]}));
 if(scenario==='own-cells'){
  list=list.map(c=>['L','R'].includes(c.path)?{...c,login:`alexandra92${c.path.toLowerCase()}`,name:list[0].name,personal:true,ownExtra:true,photo:null}:c);
 }
 if(activeCell){
  list=list.filter(c=>c.path.startsWith(activeCell)).map(c=>({...c,path:c.path.slice(activeCell.length),personal:c.path===activeCell,photo:null,sponsor:{login:'alexandra92'}}));
 }
 list[0]={...list[0],state:member==='partner-no-package'?'partner':member,pack:activeCell?list[0].pack:currentPackage(member,financeScenario),points:member==='frozen'||member==='partner-no-package'||(!activeCell&&financeScenario==='empty')?[0,0]:list[0].points};
 return list;
}
export default function GenealogyWorkspace({Shared,db,photo,member='partner',scenario='ready',financeScenario='ready',navigate,activeCell='',setActiveCell,session,setSession,icon,onReturnList}){
 const {sides,registered}=session;
 const setSides=update=>setSession(p=>({...p,sides:update(p.sides)}));
 const setRegistered=update=>setSession(p=>({...p,registered:update(p.registered)}));
 const [modal,setModal]=useState(null),[toast,setToast]=useState(''),[recovered,setRecovered]=useState(false),[navigation,setNavigation]=useState(null),[operationError,setOperationError]=useState('');
 const timer=useRef(null);
 useEffect(()=>{setRecovered(false);setModal(null);setOperationError('');setNavigation(null);},[scenario,member,activeCell]);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const notify=text=>{setToast(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),3500);};
 const cells=fixture(member,scenario,activeCell,financeScenario);
 const invitationIntent=new URLSearchParams(location.search).get('intent')||'';
 if(invitationIntent.startsWith('invitation:')&&session.invitationCell){const incoming=session.invitationCell;if(!cells.some(c=>c.path===incoming.path))cells.push(incoming);}
 const owner=cells[0],side=sides[activeCell]||(activeCell==='R'?'R':'L');
 const pending=registered.filter(r=>r.owner===owner.login);
 const next=outermost(side,cells),slots=['L','R'].filter(s=>!cells.some(c=>c.path===s));
 const blocked=['newcomer','client','deactivated'].includes(member),frozen=member==='frozen',notice=ownerActivity[member];
 useEffect(()=>{if(!blocked&&!frozen&&['register','register-extra'].includes(invitationIntent)&&!['loading','error','denied'].includes(scenario))setModal({kind:'register'});},[invitationIntent,scenario,member,activeCell]);
 const Button=({label,onClick,tone='Outline',disabled=false})=><Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:tone,Size:'48'}} label={label} onClick={onClick} disabled={disabled}/>;
 const context=`${scenario}-${member}-${activeCell}`;
 const go=path=>setNavigation({path,context,at:Date.now()});
 const retry=()=>setRecovered(true);
 const scenarioError=['error','denied'].includes(scenario)&&!recovered;
 if(new URLSearchParams(location.search).get('cards')==='ideas')return <GenealogyCardIdeas Shared={Shared} db={db} photo={photo}/>;
 return <section className="genealogy tree-workspace" data-member={member} aria-label="Управление структурой">
  {blocked?<div className="tree-content-state"><EmptyIllustration kind="participants"/><h2>{member==='newcomer'?'Структура появится после первой оплаты':member==='client'?'Генеалогия доступна партнёрам':'Ячейка деактивирована'}</h2><p>{member==='deactivated'?notice.description:'Оплатите активность, чтобы открыть свою структуру.'}</p><Button tone="Primary" label={member==='deactivated'?notice.cta:member==='client'?'Стать партнёром – 120 € в год':'Оплатить активность – 120 €'} onClick={()=>member==='deactivated'?navigate(notice.page,notice.intent):navigate('shop','activity')}/></div>
  :scenario==='loading'&&!recovered?<div className="tree-content-state" role="status" aria-busy="true"><h2>Загружаем структуру</h2><div className="tree-skeleton"/><div className="tree-skeleton"/><Button label="Повторить загрузку" onClick={retry}/></div>
  :scenarioError?<CabinetErrorState Shared={Shared} db={db} title={scenario==='denied'?'Этот участник не в вашей структуре':'Структура временно недоступна'} description={scenario==='denied'?'Можно смотреть только свою ячейку и участников под ней.':'Попробуйте через минуту.'} label={scenario==='denied'?'К своей ячейке':'Обновить'} onRetry={retry}/>
  :<>
   {scenario==='own-cells'&&<div className="tree-own-cells" aria-label="Мои ячейки">{[['','Основная'],['L','Слева'],['R','Справа']].map(([path,label])=><Button key={path} label={`alexandra92${path.toLowerCase()} · ${label}`} tone={activeCell===path?'Primary':'Soft'} onClick={()=>setActiveCell(path)}/>)}</div>}
   {notice&&<div className="overview-comparison tree-notice"><BannerCard member={member} attention title={notice.title} description={notice.description+(frozen?' Приглашения остановлены, дерево доступно для просмотра.':member==='partner-no-package'?' Баллы в ваши ноги не засчитываются. Объём идёт вверх по структуре.':'')} icon={icon(notice.icon)} action={<Button tone="White" label={notice.cta} onClick={()=>navigate(notice.page,notice.intent)}/>}/></div>}
   {scenario==='calculating'&&<p className="tree-state-note" role="status">Идёт расчёт. Баллы и шаги обновятся до {formatUserTime('2026-11-05T10:00:00+03:00',{timeStyle:'short'})}. Сейчас показан расчёт на {dataAsOf}.</p>}
   {cells.length===1&&<div className="tree-empty-note"><p>Пока в структуре никого нет. Зарегистрируйте участника – он появится после первой оплаты.</p></div>}
   {pending.length>0&&<div className="tree-pending"><Button label={`Ожидают первой оплаты: ${pending.length}`} onClick={()=>setModal({kind:'pending'})}/></div>}
   <Genealogy onReturnList={onReturnList} key={`${scenario}-${member}-${activeCell}`} Shared={Shared} db={db} photo={photo} cells={cells} placementSide={side} navigation={navigation?.context===context?navigation:null} placementDisabled={frozen} onPlacementChange={value=>{if(value===side)return;setOperationError('');setModal({kind:'placement',side:value});}}/>
  </>}
  {modal?.kind==='placement'&&<PlacementConfirmation Shared={Shared} db={db} side={modal.side} error={operationError} onClose={()=>setModal(null)} onConfirm={()=>{if(scenario==='save-error'){setOperationError('Не удалось изменить сторону. Прежний выбор сохранён. Попробуйте ещё раз.');return;}setSides(p=>({...p,[activeCell]:modal.side}));setModal(null);notify('Сторона размещения изменена');}}/>}
  {modal&&modal.kind!=='placement'&&<TreeDialog title={modal.kind==='pending'?'Ожидают первой оплаты':modal.kind==='success'?'Участник зарегистрирован':'Регистрация участника'} Shared={Shared} db={db} onClose={()=>setModal(null)}>
   {modal.kind==='pending'?<div className="tree-dialog-copy"><p>Эти участники ещё не занимают место в дереве. После первой оплаты система разместит их по выбранной на тот момент стороне.</p>{pending.map(record=><p key={record.login}><strong>{record.login}</strong> · зарегистрирован · осталось 7 дней</p>)}</div>:modal.kind==='success'?<div className="tree-dialog-copy"><p><strong>{modal.login}</strong> появится в структуре после первой оплаты – покупки или активности.</p><p>Если оплаты не будет 7 дней, регистрация удалится.</p>{modal.extra&&<p>Место под основной ячейкой проверяется повторно при оплате.</p>}<Button label="Готово" tone="Primary" onClick={()=>setModal(null)}/></div>
   :<GenealogyRegistration Shared={Shared} db={db} owner={owner} side={side} slots={slots} initialExtra={invitationIntent==='register-extra'} extraAllowed={!activeCell&&slots.length>0} registered={[...cells,...registered]} fail={scenario==='registration-error'} collision={scenario==='slot-taken'} Button={Button} onComplete={record=>{setRegistered(p=>[...p,{...record,owner:owner.login}]);setModal({kind:'success',...record});notify('Регистрация не отправлена');}}/>}
  </TreeDialog>}
  {toast&&<div className="auth-toast" role="status">{toast}</div>}
 </section>;
}
