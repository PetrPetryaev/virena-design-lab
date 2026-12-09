const sidePath={main:'',left:'L',right:'R'};

export function triangleTreePath(cell){
 return sidePath[cell.role];
}

const remainingDays=new Intl.NumberFormat('ru-RU',{style:'unit',unit:'day',unitDisplay:'long'});
const dayPlural=new Intl.PluralRules('ru-RU');

export function triangleActivity(cell){
 return {
  state:cell.state==='partner-no-package'?'partner':cell.state,
  deadline:cell.days==null?undefined:
   `${dayPlural.select(cell.days)==='one'?'Остался':'Осталось'} ${remainingDays.format(cell.days)}`,
 };
}

function ownedTreeCell(cell,path,main,mainRecord){
 const isMain=cell.id===main.id;
 return {
  ...(isMain&&mainRecord),
  id:cell.id, path, login:cell.login, name:cell.name, personal:true, own:true, ownExtra:!isMain,
  ...triangleActivity(cell),
  pack:cell.state==='partner-no-package'?null:cell.pack,
  rank:cell.rank, steps:cell.steps, points:cell.legs,
  ...(!isMain&&{sponsor:{login:main.login,path:''}}),
 };
}

// The sample branches belong to the seeded accounts. Opening the same position
// in another scenario does not give the new account that sample branch.
export function projectTriangleTree(triangle,directory,seededSlots){
 const main=triangle.slots[0];
 const active=triangle.active;
 const path=triangleTreePath(active);
 const mainRecord=directory.find(cell=>cell.path==='');
 const cells=[ownedTreeCell(main,'',main,mainRecord)];
 for(const slot of triangle.slots.slice(1)){
  const position=triangleTreePath(slot);
  if(slot.id&&(slot.state!=='registered'||slot.id===active.id)){
   cells.push(ownedTreeCell(slot,position,main,mainRecord));
   if(seededSlots.some(seed=>seed.role===slot.role&&seed.id===slot.id&&seed.login===slot.login)){
    cells.push(...directory.filter(cell=>!cell.own&&cell.path.startsWith(position)&&cell.path.length>position.length));
   }
  }else if(slot.unavailable){
   cells.push({path:position,login:slot.login,points:[null,null],counts:[0,0],sponsor:{login:'—'},personal:false,unavailable:true});
  }
 }
 const scope=cells.filter(cell=>cell.path.startsWith(path));
 return scope.map(cell=>{
  const sponsor=cell.sponsor;
  const sponsorPath=typeof sponsor?.path==='string'&&sponsor.path.startsWith(path)?sponsor.path.slice(path.length):undefined;
  return {
   ...cell,
   path:cell.path.slice(path.length),
   personal:cell.own||Boolean(cell.personal&&sponsorPath===''),
   ...(sponsor&&{sponsor:{...sponsor,path:sponsorPath}}),
   ...(cell.own&&{counts:['L','R'].map(side=>scope.filter(child=>child.path.startsWith(cell.path+side)).length)}),
  };
 });
}
