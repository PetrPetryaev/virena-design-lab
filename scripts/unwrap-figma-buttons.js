// Invoked by verify-figma-button-wrappers.py with an exact batch from the approved manifest.
if (figma.root.name !== 'Virena · Web Design System') throw Error('Unexpected Figma file');
if (!['inspect', 'apply', 'verify'].includes(MODE)) throw Error('Unknown mode');
const sets = {'Button':'6:33', 'Icon button':'6:83', 'Sidebar item':'583:85578'};
const results = [];
const box = node => [node.x, node.y, node.width, node.height];
const near = (a,b) => a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<=.05);
const pixels = node => node.exportAsync({format:'PNG'});
const equalPixels = (a,b) => a.length===b.length && a.every((v,i)=>v===b[i]);
const transform = node => node.absoluteTransform.flat();
const snapshot = node => ({
  box:box(node), matrix:node.relativeTransform, constraints:node.constraints,
  placement:node.layoutPositioning, sizing:[node.layoutSizingHorizontal,node.layoutSizingVertical],
  grid:node.parent.layoutMode==='GRID' && node.layoutPositioning!=='ABSOLUTE'
    ? [node.gridRowAnchorIndex,node.gridColumnAnchorIndex,node.gridRowSpan,node.gridColumnSpan,node.gridChildHorizontalAlign,node.gridChildVerticalAlign] : null,
  limits:[node.minWidth,node.maxWidth,node.minHeight,node.maxHeight]
});
function position(node, parent, state) {
  const autoLayout=parent.layoutMode && parent.layoutMode!=='NONE';
  if (autoLayout && node.layoutPositioning!==state.placement) node.layoutPositioning=state.placement;
  if(state.grid){
    const [r,c,rs,cs,x,y]=state.grid;
    node.setGridChildPosition(r,c);
    node.gridRowSpan=rs;node.gridColumnSpan=cs;
    node.gridChildHorizontalAlign=x;node.gridChildVerticalAlign=y;
  }
  ['minWidth','maxWidth','minHeight','maxHeight'].forEach((key,index)=>{
    if(node[key]!==state.limits[index]) node[key]=state.limits[index];
  });
  if(node.width!==state.box[2] || node.height!==state.box[3]) node.resize(state.box[2],state.box[3]);
  if(node.constraints.horizontal!==state.constraints.horizontal || node.constraints.vertical!==state.constraints.vertical) node.constraints=state.constraints;
  if ((autoLayout || state.sizing[0]!=='FILL') && node.layoutSizingHorizontal!==state.sizing[0]) node.layoutSizingHorizontal=state.sizing[0];
  if ((autoLayout || state.sizing[1]!=='FILL') && node.layoutSizingVertical!==state.sizing[1]) node.layoutSizingVertical=state.sizing[1];
  if ((!autoLayout || state.placement==='ABSOLUTE') && !near(node.relativeTransform.flat(),state.matrix.flat())) node.relativeTransform=state.matrix;
}
function overrides(node) {
  return JSON.stringify(node.overrides.filter(o=>o.id!==node.id).map(o=>[o.id,[...o.overriddenFields].sort()]).sort());
}
function descendantsOf(node) {
  const nodes=[...(node.children || [])];
  for (let index=0;index<nodes.length;index++) {
    const children=nodes[index].children;
    if(children) for(const child of children) nodes.push(child);
  }
  return nodes;
}
async function properties(node) {
  try { return JSON.stringify(node.componentProperties); }
  catch(error) {
    if(!String(error).includes('Component set for node has existing errors'))throw error;
    // Legacy sets sometimes expose their variant and overrides only in the REST export.
    const doc=(await node.exportAsync({format:'JSON_REST_V1'})).document;
    if(doc.type!=='INSTANCE'||!doc.componentId||!Array.isArray(doc.overrides))throw error;
    return JSON.stringify([doc.componentId,doc.componentProperties,doc.overrides,doc.children,
      doc.boundVariables,doc.explicitVariableModes,node.componentPropertyReferences]);
  }
}
function activePaints(node) {
  return ['fills','strokes','effects'].some(k=>!Array.isArray(node[k])||node[k].some(v=>v.visible!==false && v.opacity!==0));
}
function belongs(node,ancestor) {
  for(let p=node;p&&p.type!=='PAGE';p=p.parent) if(p.id===ancestor)return true;
  return false;
}
for (const entry of BATCH) {
  const {wrapper:old,instance:id,root,family}=entry;
  let revert=null;
  try {
    const [host,node]=await Promise.all([figma.getNodeByIdAsync(old),figma.getNodeByIdAsync(id)]);
    if (!node || node.type!=='INSTANCE' || !belongs(node,root)) throw Error('Instance or screen changed');
    const master=await node.getMainComponentAsync();
    if (!master || (entry.expectedMaster ? master.id!==entry.expectedMaster : master.parent.id!==sets[family])) throw Error('Component family changed');
    if (MODE==='verify') {
      if(host || !entry.parent || node.parent.id!==entry.parent || node.parent.children.indexOf(node)!==entry.index) throw Error('Expected direct instance at recorded index');
      if(!near(box(node),entry.bounds)||!near(transform(node),entry.world)||node.layoutSizingHorizontal!==entry.sizing[0]||node.layoutSizingVertical!==entry.sizing[1]||master.id!==entry.master)throw Error('Recorded geometry, sizing or variant changed');
      results.push({wrapper:old,instance:id,status:'verified'});continue;
    }
    if (!host || host.type!=='FRAME' || host.children.length!==1 || host.children[0].id!==id) throw Error('Wrapper changed');
    const parent=host.parent;
    if(entry.expectedMaster){
      if(host.id.includes(';') || parent.type==='INSTANCE' || parent.type==='SLOT') throw Error('Instance or slot owns the layout');
      if(host.overflowDirection!=='NONE'||host.scrollBehavior==='FIXED'||host.scrollBehavior==='STICKY_SCROLLS') throw Error('Scroll behavior');
      const uniqueBinding=Object.entries(host.boundVariables||{}).some(([key,value])=>
        JSON.stringify(value)!==JSON.stringify(node.boundVariables?.[key]) &&
        !(key.endsWith('Radius') && !host.clipsContent && !activePaints(host)));
      if(Object.keys(host.componentPropertyReferences||{}).length||Object.keys(host.explicitVariableModes||{}).length||uniqueBinding)throw Error('Component property or variable binding');
      if(host.getSharedPluginDataKeys?.('virena')?.length)throw Error('Wrapper carries metadata');
      if(host.layoutMode!=='NONE' && (host.paddingLeft||host.paddingRight||host.paddingTop||host.paddingBottom))throw Error('Auto Layout padding');
      if(host.clipsContent && !node.clipsContent)throw Error('Wrapper clips content');
      if(host.blendMode!=='PASS_THROUGH'&&host.blendMode!=='NORMAL')throw Error('Wrapper blend mode');
    }
    if (!parent.children || (parent.layoutMode==='GRID' && !entry.allowGrid) || !host.visible || host.locked || host.isMask || host.opacity!==1 || host.rotation || host.reactions.length || host.annotations?.length || activePaints(host)) throw Error('Wrapper acquired behavior or styling');
    if ((typeof PINNED!=='undefined' && PINNED.includes(old)) || ['width','height','minWidth','maxWidth','minHeight','maxHeight'].some(k=>host.boundVariables?.[k]))throw Error('Pinned or variable-sized wrapper');
    if (!near(box(node),[0,0,host.width,host.height]))throw Error('Child no longer fills wrapper');
    const idx=parent.children.indexOf(host), world=transform(node), before=box(host),container=box(parent);
    const row={wrapper:old,instance:id,parent:parent.id,index:idx,master:master.id,bounds:before,world,sizing:[host.layoutSizingHorizontal,host.layoutSizingVertical]};
    if(MODE==='inspect'){results.push({...row,status:'ready'});continue;}
    const style=await properties(node), edits=overrides(node), events=JSON.stringify(node.reactions);
    const neighbors=parent.children.filter(n=>n!==host&&n.visible).map(n=>[n,box(n)]);
    const a=await pixels(host), hostState=snapshot(host), childState=snapshot(node);
    const grid=parent.layoutMode==='GRID';
    async function tracks() {
      // Native grid sizing proxies can throw when serialized in the desktop plugin.
      const data=(await parent.exportAsync({format:'JSON_REST_V1'})).document;
      const keys=['gridRowCount','gridColumnCount','gridRowsSizing','gridColumnsSizing','gridRowGap','gridColumnGap','gridAutoTracks','gridItemsPositioning'];
      if(keys.some(key=>data[key]===undefined))throw Error('Grid definition unavailable');
      return JSON.stringify(keys.map(key=>data[key]));
    }
    const gridBefore=grid && await tracks();
    // An instance override can depend on the path inside its owning component.
    if(entry.ownerType==='COMPONENT') {
      const owner=await figma.getNodeByIdAsync(root);
      const consumers=await owner.getInstancesAsync();
      const affected=[old,id,...descendantsOf(node).map(c=>c.id.split(';').pop())];
      if(consumers.some(c=>c.overrides.some(o=>o.id.split(';').some(part=>affected.includes(part))))) throw Error('Consumer overrides depend on this path');
    }
    revert=()=>{
      host.appendChild(node);
      if(grid)position(host,parent,hostState);
      position(node,host,childState);
      host.visible=true;
      if(!near(box(host),before)||host.children[0].id!==id||!near(transform(node),world))throw Error('Original placement not restored');
    };
    host.visible=false;
    if(grid)host.layoutPositioning='ABSOLUTE';
    parent.insertChild(idx,node);
    position(node,parent,hostState);
    if(!near(box(node),before)||!near(transform(node),world)||!near(box(parent),container)||neighbors.some(([n,b])=>!near(box(n),b)))throw Error('Layout changed');
    if(style!==(await properties(node))||edits!==overrides(node)||events!==JSON.stringify(node.reactions)||node.id!==id)throw Error('Properties, overrides or interactions changed');
    if(grid && ((await tracks())!==gridBefore || JSON.stringify(snapshot(node).grid)!==JSON.stringify(hostState.grid)))throw Error('Grid tracks or cell changed');
    const b=await pixels(node);
    if(!equalPixels(a,b))throw Error('Rendering changed');
    if(node.parent!==parent||parent.children[idx].id!==id||host.children.length)throw Error('Stack order changed');
    host.remove();
    revert=null;
    results.push({...row,status:'applied',pngBytes:a.length});
  } catch(error) {
    if(revert) revert();
    results.push({wrapper:old,instance:id,status:'retained',reason:String(error.message||error)});
  }
}
return results;
