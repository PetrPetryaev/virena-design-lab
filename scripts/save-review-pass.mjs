// Capture with npm run review:capture, then seal that pass with npm run review:save -- DIRECTORY VERSION.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,rename,open,unlink} from 'node:fs/promises';
import {join} from 'node:path';

const [directory,version]=process.argv.slice(2);
assert.ok(directory && version?.trim(),'Укажите каталог полного захвата и уникальное название версии');
const manifest=new URL('../src/review/continuousCaptures.json',import.meta.url);
const assets=new URL('../public/review-captures/',import.meta.url);
const lock=new URL('./continuousCaptures.lock',manifest);
const handle=await open(lock,'wx');
try{
 const previous=JSON.parse(await readFile(manifest,'utf8'));
 assert.ok(![previous.before?.version,previous.after?.version].includes(version),'Имя версии уже используется');
 const registry=JSON.parse(await readFile(new URL('../design-system-screens.json',import.meta.url)));
 const scenarios=JSON.parse(await readFile(new URL('../design-system-scenarios.json',import.meta.url)));
 const expected=new Set([...registry.screens,...scenarios.cabinet.states,...scenarios.marketplace.states].map(row=>row.nodeId));
 const report=JSON.parse(await readFile(join(directory,'web-status.json')));
 assert.equal(report.captured,expected.size,'Нужен полный проход всех состояний');
 const states={};
 await mkdir(assets,{recursive:true});
 for(const row of report.states){
  assert.ok(expected.delete(row.id)&&!row.pending&&!row.error&&row.status===200,'Не проверено состояние '+row.id);
  const bytes=await readFile(join(directory,'web',row.id.replace(':','-')+'.jpg'));
  let width=0;
  for(let i=2;i+8<bytes.length && bytes[i]===0xff;){
   const marker=bytes[i+1];
   if([0xc0,0xc1,0xc2].includes(marker)){width=bytes.readUInt16BE(i+7);break;}
   if(marker===0xda||marker===0xd9)break;
   i+=2+bytes.readUInt16BE(i+2);
  }
  assert.equal(width,1440,'Нужен снимок 1440 px для '+row.id);
  const image=createHash('sha256').update(bytes).digest('hex')+'.jpg';
  const target=new URL(image,assets);
  try{await writeFile(target,bytes,{flag:'wx'});}catch(e){
   if(e.code!=='EEXIST')throw e;
   assert.ok((await readFile(target)).equals(bytes),'Повреждён файл '+image);
  }
  states[row.id]={image,...(row.action||row.stateAction?{action:row.action||row.stateAction}:{})};
 }
 assert.equal(expected.size,0);
 const next={version,states};
 const passes=previous.before?{before:previous.after||previous.before,after:next}:{before:next,after:null};
 const staging=new URL('./continuousCaptures.json.tmp',manifest);
 await writeFile(staging,JSON.stringify(passes,null,2)+'\n');
 await rename(staging,manifest);
 console.log('Сохранено состояний:',Object.keys(states).length,'·',version);
}finally{await handle.close();await unlink(lock);}
