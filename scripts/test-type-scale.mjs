import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {chromium} from 'playwright';

const base=process.env.VIRENA_QA_URL||'http://127.0.0.1:5237/';
const {screens}=JSON.parse(readFileSync(new URL('../design-system-screens.json',import.meta.url),'utf8'));
const pages=new Map();
for(const {route} of screens){
 const url=new URL(route,base);
 const key=[url.pathname,url.searchParams.get('tab'),url.searchParams.get('page')].join('|');
 if(!pages.has(key))pages.set(key,route);
}
const emailRoutes=readdirSync(new URL('../auth/public/emails/',import.meta.url))
 .filter(file=>file.endsWith('.html'))
 .map(file=>file==='index.html'?'/auth/emails/':'/auth/emails/'+file);
const routes=[...new Set([...pages.values(),...emailRoutes,'?tab=cabinet&page=overview&authReview=email-reminder',
 '?tab=cabinet&page=notifications&intent=settings','?tab=store&page=shop&product=balance','?tab=flows&screen=login'])];

function unexpectedSizes() {
 const standard=parseFloat(getComputedStyle(document.documentElement).fontSize);
 const allowed=[.75,.875,1,1.25].map(scale=>standard*scale);
 const unexpected=new Set();
 const nodes=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 function check(el) {
  if(!el.getClientRects().length || el.closest('style,script,noscript'))return;
  const style=getComputedStyle(el);
  if(style.visibility!=='visible'||allowed.includes(parseFloat(style.fontSize)))return;
  unexpected.add(style.fontSize+' '+el.tagName+' '+el.classList.value+' '+(el.textContent||el.placeholder||'').trim().slice(0,28));
 }
 while(nodes.nextNode())if(nodes.currentNode.textContent.trim())check(nodes.currentNode.parentElement);
 for(const el of document.querySelectorAll('input:not([type=hidden]),select,textarea'))if(el.value||el.placeholder)check(el);
 return [...unexpected];
}

async function checkOverviewRoles(page) {
 const overview='?tab=cabinet&page=overview&member=partner';
 const roles=[
  ['.pd-identity-heading .overview-chip',12,16],
  ['.pd-overview-card h2',16,24],
  ['.pd-metric-summary dt',14,20],
  ['.finance-metric-facts dt',14,20],
  ['.pd-metric-summary dd:first-of-type',20,28],
  ['.pd-overview-legs .genealogy-leg-stat>b',20,28],
  ['.pd-overview-list small',14,20]
 ];
 await page.goto(new URL(overview,base).href);
 for(const [selector,size,line] of roles){
  const element=page.locator(selector).first();
  await element.waitFor();
  const actual=await element.evaluate(el=>{
   const style=getComputedStyle(el);
   return [parseFloat(style.fontSize),parseFloat(style.lineHeight)].map(value=>Math.round(value));
  });
  assert.deepEqual(actual,[size,line],selector);
 }
 await page.goto(new URL(overview+'&authReview=email-reminder',base).href);
 for(const label of ['Подтвердите email',/^Скоро сгорит/]){
  const heading=page.getByRole('heading',{name:label,exact:true});
  await heading.waitFor();
  const actual=await heading.evaluate(el=>{
   const title=getComputedStyle(el);
   const description=getComputedStyle(el.nextElementSibling);
   return [title.fontSize,title.lineHeight,description.fontSize,description.lineHeight].map(value=>Math.round(parseFloat(value)));
  });
  assert.deepEqual(actual,[20,28,14,20],String(label));
 }
 const card=page.locator('.pd-overview-finances [data-disclosure=card]');
 await card.locator('summary').click();
 const comparison=await card.locator('.disclosure-body p').evaluate(el=>[getComputedStyle(el).fontSize,getComputedStyle(el).lineHeight]);
 assert.deepEqual(comparison,['14px','20px']);
 for(const selector of ['.cab-nav-item','.cab-nav-item.nested','.cab-section-menu>summary','.cab-collapse-slot .cab-sidebar-toggle']){
  assert.equal(await page.locator(selector).first().evaluate(el=>getComputedStyle(el).fontSize),'16px',selector);
 }
 for(const [selector,radius] of [['.pd-overview-legs .genealogy-leg-stat','24px'],['.pd-placement-note','24px'],['.pd-overview-primary [data-disclosure=card]','16px']]){
  assert.ok(await page.locator(selector).evaluateAll((els,r)=>els.length && els.every(el=>getComputedStyle(el).borderRadius===r),radius),selector);
 }
 for(const [label,destination] of [['Все заказы','orders'],['Вся команда','invitations'],['Открыть календарь','calendar']]){
  await page.goto(new URL(overview,base).href);
  const action=page.getByRole('button',{name:label,exact:true});
  await action.waitFor();
  assert.equal(await action.getAttribute('data-tone'),'Ghost',label);
  await action.click();
  await page.waitForURL(url=>url.searchParams.get('page')===destination);
 }
}

const browser=await chromium.launch({channel:'chrome'});
const failures=[];
try {
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(10_000);
  for(const route of routes){
   const response=await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
   assert(response?.ok(),route);
   await page.waitForFunction(()=>document.body.innerText.trim().length>10);
   await page.locator('.page-skeleton').first().waitFor({state:'hidden',timeout:5000});
   await page.waitForFunction(()=>document.fonts.status==='loaded');
   const unexpected=await page.evaluate(unexpectedSizes);
   if(unexpected.length)failures.push({width,route,unexpected});
  }
  await checkOverviewRoles(page);
  await page.close();
 }
}finally{await browser.close()}
assert.equal(failures.length,0,JSON.stringify(failures,null,2));
console.log(`Typography verified on ${routes.length} routes at 1440 and 390 px`);
