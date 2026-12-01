import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {reviewIssues} from '../src/review/groups.js';

const root=new URL(process.env.BASE_URL||'http://127.0.0.1:4173/');
const base=new URL('tasks/',root);
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base.href);
 const index=page.getByRole('navigation',{name:'Дизайн-задачи'});
 assert.equal(await index.locator('a').count(),reviewIssues.length);
 const counts={};
 for(const {id} of reviewIssues){
  await page.goto(base.href+'?issue='+id);
  const select=page.getByRole('combobox',{name:'Состояние экрана'});
  await select.waitFor();
  counts[id]=await select.locator('option').count();
  assert.ok(counts[id]>0,id);
  const frame=page.locator('iframe');
  assert.ok((await frame.getAttribute('src')).startsWith(root.href));
  await page.waitForFunction(()=>document.querySelector('iframe')?.contentDocument?.querySelector('#root')?.textContent?.trim().length>0);
  assert.equal(await page.locator('.review-sidebar').count(),0);
 }
 await page.goto(base.href+'?issue=TES-348');
 const select=page.getByRole('combobox',{name:'Состояние экрана'});
 const initial=await select.inputValue();
 const next=page.getByRole('button',{name:'Следующее состояние'});
 await next.click();
 const chosen=await select.inputValue();
 assert.notEqual(chosen,initial);
 await page.getByRole('button',{name:'Телефон',exact:true}).click();
 assert.equal(new URL(page.url()).searchParams.get('state'),chosen);
 assert.equal(new URL(page.url()).searchParams.get('device'),'mobile');
 await page.reload();
 assert.equal(await select.inputValue(),chosen);
 await page.getByRole('button',{name:'Предыдущее состояние'}).click();
 assert.equal(await select.inputValue(),initial);
 await page.goBack();
 assert.equal(await select.inputValue(),chosen);
 await page.setViewportSize({width:390,height:844});
 const controls=await page.locator('.review-controls').boundingBox();
 assert.ok(controls.x>=0&&controls.x+controls.width<=391&&controls.y+controls.height<=845);
 assert.equal(await page.frameLocator('iframe').locator('body').evaluate(()=>innerWidth),390);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify(counts));
}finally{await browser.close();}
