import {projectTriangleTree,triangleTreePath} from './triangleTree.js';
import {getTriangleSlots} from './triangleCells.js';
import {ownerActivity} from './ownerActivity.js';
import CabinetDialog from './CabinetDialog.jsx';
import PlacementConfirmation from './PlacementConfirmation.jsx';
import React,{useEffect,useRef,useState} from 'react';
import Genealogy from './Genealogy.jsx';
import TreeMemberState from './TreeMemberState.jsx';
import GenealogyCardIdeas from './GenealogyCardIdeas.jsx';
import GenealogyRegistration from './GenealogyRegistration.jsx';
import InviteByEmailDialog from './InviteByEmailDialog.jsx';
import {outermost} from './genealogyData.js';
import {directoryCells as genealogyCells} from './memberDirectory.js';
import {currentPackage} from './memberStates.js';
import {BannerCard} from '../../ds/Cards.jsx';
import EmptyState from '../../ds/EmptyState.jsx';
import CabinetErrorState from './CabinetErrorState.jsx';
import MemberRank from './MemberRank.jsx';
import MemberStatus from './MemberStatus.jsx';
import MemberPackage from './MemberPackage.jsx';
import TreeLegMetrics from '../../ds/TreeLegMetrics.jsx';
import Disclosure from '../../ds/Disclosure.jsx';
import {SegmentedTabs} from '../../ds/SegmentedTabs.jsx';
import './checkout.css';
import './genealogy-workspace.css';

export function TreeDialog({compact=false,...props}){
 return <CabinetDialog {...props} className={`tree-dialog${compact?' tree-confirm-dialog':''}`}/>;
}

// All scenarios below are fixtures. No registration requests or account mutations.
function fixture(member,scenario,activeCell,financeScenario,invitationCells){
 let list=genealogyCells.map(c=>({...c}));
 if(scenario==='empty'||scenario==='extra-slots'||scenario==='slot-taken')list=list.slice(0,1).map(c=>({...c,points:[0,0],counts:[0,0]}));
 if(scenario==='single'||scenario==='registration-error')list=list.slice(0,2).map(c=>({...c,points:c.path?[0,0]:[2400,0],counts:c.path?[0,0]:[1,0]}));
 if(scenario==='cell-states'){
  const states={L:'blocked',R:'inactive',LL:'deactivated',LR:'client',RL:'inheritance'};
  list=list.map(c=>states[c.path]?{...c,state:states[c.path],deadline:'',personal:c.path!=='R'&&c.personal,pack:c.path==='LR'?null:c.pack,points:c.path==='LR'?[null,null]:c.points}:c);
 }
 if(scenario==='own-cells'){
  list=list.map(c=>['L','R'].includes(c.path)?{...c,login:`alexandra92${c.path.toLowerCase()}`,name:list[0].name,personal:true,ownExtra:true,photo:null}:c);
 }
 for(const cell of [...invitationCells].sort((a,b)=>a.path.length-b.path.length)){
  if(!cell.path||list.some(c=>c.path===cell.path)||!list.some(c=>c.path===cell.path.slice(0,-1)))continue;
  list=list.map(node=>{
   if(!cell.path.startsWith(node.path))return node;
   const side=cell.path[node.path.length];
   return {...node,counts:node.counts.map((count,index)=>count+(side===['L','R'][index]?1:0))};
  });
  list.push(cell);
 }
 if(activeCell){
  const activeOwner=list.find(c=>c.path===activeCell);
  if(activeOwner)list=list.filter(c=>c.path.startsWith(activeCell)).map(c=>{
   const sponsoredHere=c.sponsor?.path===activeCell&&c.sponsor.login===activeOwner.login;
   const sponsor=c.sponsor;
   return {...c,path:c.path.slice(activeCell.length),personal:c.path===activeCell||sponsoredHere,
    sponsor:sponsor&&{...sponsor,path:sponsor.path?.startsWith(activeCell)?sponsor.path.slice(activeCell.length):undefined}};
  });
 }
 list[0]={...list[0],state:member==='partner-no-package'?'partner':member,pack:activeCell?list[0].pack:currentPackage(member,financeScenario),points:member==='frozen'||member==='partner-no-package'||(!activeCell&&financeScenario==='empty')?[0,0]:list[0].points,steps:member==='frozen'?0:list[0].steps};
 return list;
}
export default function GenealogyWorkspace({Shared,db,photo,member='partner',scenario='ready',financeScenario='ready',navigate,activeCell='',setActiveCell,session,setSession,icon,triangle,onReturnList,invitationCells=[],invitationNotes={},onInvite,onReview}){
 const {sides,registered}=session;
 const setSides=update=>setSession(p=>({...p,sides:update(p.sides)}));
 const setRegistered=update=>setSession(p=>({...p,registered:update(p.registered)}));
 const [modal,setModal]=useState(null),[toast,setToast]=useState(''),[recovered,setRecovered]=useState(false),[navigation,setNavigation]=useState(null),[operationError,setOperationError]=useState('');
 const timer=useRef(null);
 useEffect(()=>{setRecovered(false);setModal(null);setOperationError('');setNavigation(null);},[scenario,member,activeCell]);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const notify=text=>{setToast(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),3500);};
 const invitationIntent=new URLSearchParams(location.search).get('intent')||'';
 const legacyCell=session.invitationCell;
 const targetId=invitationIntent.startsWith('invitation:')?invitationIntent.slice('invitation:'.length):null;
 const linked=triangle&&['ready','own-cells'].includes(scenario)&&!/^(participant|invitation|register)/.test(invitationIntent);
 const cells=linked?projectTriangleTree(triangle,genealogyCells,getTriangleSlots(triangle.scenario)):fixture(member,scenario,activeCell,financeScenario,targetId===legacyCell?.path?[...invitationCells,legacyCell]:invitationCells);
 for(const cell of cells){
  if(cell.personal&&Object.hasOwn(invitationNotes,cell.id))cell.note=invitationNotes[cell.id].text;
 }
 const target=targetId===null?null:cells.find(c=>c.id===targetId)||(targetId===legacyCell?.path?cells.find(c=>c.path===targetId&&c.login===legacyCell.login):null);
 const targetOutside=targetId!==null&&!target;
 const owner=cells[0],side=sides[activeCell]||(activeCell==='R'?'R':'L');
 const branches=linked?triangle.cells.map(cell=>({value:triangleTreePath(cell),label:cell.position})):
  scenario==='own-cells'?['','L','R'].map(path=>({value:path,label:path==='L'?'Слева':path==='R'?'Справа':'Основная'})):[];
 const pending=registered.filter(r=>r.owner===owner.login);
 const next=outermost(side,cells),slots=['L','R'].filter(s=>!cells.some(c=>c.path===s));
 const primary=!activeCell;
 const blocked=['newcomer','client','deactivated'].includes(member),frozen=member==='frozen',notice=ownerActivity[member];
 useEffect(()=>{
  if(blocked||frozen||['loading','error','denied'].includes(scenario))return;
  if(invitationIntent==='register')setModal({kind:'invite'});
  if(invitationIntent==='register-extra'&&!activeCell&&slots.length)setModal({kind:'register'});
 },[invitationIntent,scenario,member,activeCell]);
 const Button=({label,onClick,tone='Outline',disabled=false,size='48',icon})=><Shared.Button group={db.components.find(c=>c.name==='Boris / Button')} choice={{Tone:tone,Size:size}} label={label} onClick={onClick} disabled={disabled} iconContent={icon?<Shared.Icon name={icon}/>:undefined}/>;
 const [narrow,setNarrow]=useState(()=>matchMedia('(max-width: 720px)').matches);
 useEffect(()=>{
  const query=matchMedia('(max-width: 720px)');
  const resize=event=>setNarrow(event.matches);
  query.addEventListener('change',resize);
  return ()=>query.removeEventListener('change',resize);
 },[]);
 const context=`${scenario}-${member}-${activeCell}`;
 const go=path=>setNavigation({path,context,at:Date.now()});
 const changeSide=value=>{if(value!==side){setOperationError('');setModal({kind:'placement',side:value});}};
 const retry=()=>setRecovered(true);
 const scenarioError=['error','denied'].includes(scenario)&&!recovered;
 const changeInviteKind=kind=>setModal({kind});
 const typeControl=primary?<fieldset className="tree-slot-choice"><legend>Тип</legend>
  <label className="checkout-choice"><input type="radio" name="tree-invite-kind" checked={modal?.kind==='invite'} onChange={()=>changeInviteKind('invite')}/>Новый участник</label>
  <label className="checkout-choice"><input type="radio" name="tree-invite-kind" checked={modal?.kind==='register'} disabled={!slots.length} onChange={()=>changeInviteKind('register')}/>Моя нижняя ячейка</label>
 </fieldset>:null;
 if(new URLSearchParams(location.search).get('cards')==='ideas')return <GenealogyCardIdeas Shared={Shared} db={db} photo={photo}/>;
 return <section className="genealogy tree-workspace" data-member={member} aria-label="Управление структурой">
  {blocked?<EmptyState className="tree-content-state" illustration="participants" title={member==='newcomer'?'Структура появится после первой покупки':member==='client'?'Доступно партнёрам':'Ячейка деактивирована'} description={member==='deactivated'?notice.description:'Оплатите активность, чтобы открыть свою структуру.'}><Button tone="Primary" label={member==='deactivated'?notice.cta:member==='client'?'Стать партнёром — 120 € в год':'Оплатить активность — 120 €'} onClick={()=>member==='deactivated'?navigate(notice.page,notice.intent):navigate('shop','activity')}/></EmptyState>
  :scenario==='loading'&&!recovered?<div className="tree-content-state" role="status" aria-busy="true"><h2>Загружаем структуру</h2><div className="tree-skeleton"/><div className="tree-skeleton"/><Button label="Повторить загрузку" onClick={retry}/></div>
  :scenarioError?<CabinetErrorState Shared={Shared} db={db} title={scenario==='denied'?'Этот участник не в вашей структуре':'Структура временно недоступна'} description={scenario==='denied'?'Можно смотреть только свою ячейку и участников под ней.':'Попробуйте через минуту.'} label={scenario==='denied'?'К своей ячейке':'Обновить'} onRetry={retry}/>
  :<>
   {notice&&<div className="overview-comparison tree-notice"><BannerCard member={member} attention title={member==='partner-no-package'?'Без статуса':notice.title} description={notice.description+(frozen?' Дерево доступно для просмотра.':member==='partner-no-package'?' Объём идёт вверх по структуре.':'')} icon={icon(notice.icon)} action={<Button tone="White" label={frozen?'Вернуться за 240 €':member==='partner-no-package'?'Как получить статус':notice.cta} onClick={()=>navigate(notice.page,notice.intent)}/>}/></div>}
   {scenario==='calculating'&&<p className="tree-state-note" role="status">Идёт расчёт. Данные обновятся до 10:00 GMT+3.</p>}
   {targetOutside&&<p className="tree-state-note" role="status">Этот участник не в вашей структуре.</p>}
   <section className="tree-dashboard tree-workspace-summary" aria-label="Сводка ветки">
    <div className="tree-branch-heading"><h2 className="tree-branch-title">Следующее место</h2>
     {branches.length>1&&<SegmentedTabs items={branches} value={activeCell} onChange={setActiveCell} label="Мои ветки" className="tree-branch-tabs" idPrefix="tree-branch-" panelId="tree-branch-panel"/>}
    </div>
    <div id="tree-branch-panel" role={branches.length>1?'tabpanel':undefined} aria-labelledby={branches.length>1?'tree-branch-'+activeCell:undefined} className="tree-summary-header">
     <div className="tree-summary-badges"><span className="tree-branch-identity"><strong>{owner.login}</strong><MemberRank rank={owner.rank}/></span><MemberStatus state={owner.state} Shared={Shared}/><MemberPackage pack={owner.pack} empty="Без статуса"/><TreeMemberState cell={owner} Shared={Shared}/></div>
     <p>Закрыто шагов: <strong>{owner.steps}</strong> · Всего участников: <strong>{owner.counts[0]+owner.counts[1]}</strong></p>
    </div>
    {!frozen&&onInvite&&<div className="tree-summary-actions">
     <Button size="40" label="Пригласить участника" tone="Primary" onClick={()=>setModal({kind:'invite'})}/>
    </div>}
    <Disclosure className="tree-summary-disclosure" summary="Размещение и показатели" open={!narrow}>
     <div className="tree-summary-details">
      <TreeLegMetrics points={owner.points} counts={owner.counts} unit="баллы" showStrength compactStrength placementSide={side} db={db} onSelect={changeSide} disabled={frozen} radioName="dashboard-placement"
       group={{className:'tree-dashboard-placement',label:<span className="profile-visually-hidden">Сторона размещения</span>}}/>
      <div className="tree-summary-next">
       <div className="tree-next-copy">
       <p>{frozen?'Доступно после восстановления активности':`${side==='L'?'Левая':'Правая'} нога · уровень ${next.path.length+1}`}</p>
       <p>Встанет под <strong>{next.login}</strong> · {primary&&next.path===''?'спонсорская':'внутренняя'}</p>
       </div>
       {!frozen&&<Button size="40" tone="Soft" label="В дерево" icon="Virena / Navigation icon / Branch" onClick={()=>go(next.path)}/>}
      </div>
     </div>
    </Disclosure>
   </section>
   {cells.length===1&&<div className="tree-empty-note"><p>Пока в структуре никого нет. Приглашённый появится после первой оплаты.</p></div>}
   {pending.length>0&&<div className="tree-pending"><Button label={`Ожидают первой оплаты: ${pending.length}`} onClick={()=>setModal({kind:'pending'})}/></div>}
   <Genealogy onReturnList={onReturnList} key={`${scenario}-${member}-${activeCell}-${targetId??''}`} Shared={Shared} db={db} photo={photo} cells={cells} initialPath={target?.path} placementSide={side} navigation={navigation?.context===context?navigation:null} placementDisabled={frozen} onPlacementChange={changeSide} onOwnSlot={primary&&!frozen?slot=>setModal({kind:'register',slot}):undefined}/>
  </>}
  {modal&&['invite','register','success'].includes(modal.kind)&&<InviteByEmailDialog {...{Shared,db,side,onInvite,onReview,typeControl,photo}}
   forecast="Место определится в момент первой покупки." sponsor={{login:owner.login,name:owner.name,path:activeCell}} onClose={()=>setModal(null)}
   ownCell={modal.kind==='register'&&<GenealogyRegistration Shared={Shared} db={db} owner={owner} slots={slots} initialSlot={modal.slot} registered={[...cells,...registered]} fail={scenario==='registration-error'} collision={scenario==='slot-taken'}
    onComplete={record=>{setRegistered(p=>[...p,{...record,owner:owner.login}]);setModal({kind:'success',...record});}}/>}
   ownResult={modal.kind==='success'&&<div className="tree-dialog-copy"><p>Ячейка <strong>{modal.login}</strong> появится в структуре после первой оплаты. Выбранная позиция проверяется при оплате.</p><p>Если оплаты не будет 7 дней, регистрация удалится.</p></div>}/>}
  {modal?.kind==='placement'&&<PlacementConfirmation Shared={Shared} db={db} side={modal.side} error={operationError} onClose={()=>setModal(null)} onConfirm={()=>{if(scenario==='save-error'){setOperationError('Не удалось изменить сторону. Прежний выбор сохранён. Попробуйте ещё раз.');return;}setSides(p=>({...p,[activeCell]:modal.side}));setModal(null);notify('Сторона размещения изменена');}}/>}
  {modal?.kind==='pending'&&<TreeDialog title="Ожидают первой оплаты" Shared={Shared} db={db} onClose={()=>setModal(null)}>
   <div className="tree-dialog-copy"><p>Дополнительные ячейки появятся в дереве после первой оплаты. Выбранная позиция проверяется при оплате.</p>{pending.map(record=><p key={record.login}><strong>{record.login}</strong> · {record.slot}</p>)}</div>
  </TreeDialog>}
  {toast&&<div className="auth-toast" role="status">{toast}</div>}
 </section>;
}
