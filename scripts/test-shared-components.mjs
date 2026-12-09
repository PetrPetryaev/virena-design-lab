import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const root=process.env.TEST_URL||'http://127.0.0.1:5174/';
const auth=process.env.AUTH_TEST_URL||'http://127.0.0.1:5198/';
const {catalog,assetCatalogs}=JSON.parse(await readFile(new URL('../design-system-coverage.json',import.meta.url),'utf8'));
const {components}=JSON.parse(await readFile(new URL('../public/snapshot.json',import.meta.url),'utf8'));
const legacyStatusId=components.find(component=>component.name==='Boris / Status').id;
const browser=await chromium.launch({channel:'chrome'});
try {
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
  page.setDefaultTimeout(7000);

  for(const url of [new URL('?tab=flows&screen=login',root),new URL('login',auth)]){
   await page.goto(url.href);
   const language=page.locator('.auth-language');
   const trigger=language.getByRole('button',{name:'Язык',exact:true});
   const english=language.getByRole('button',{name:'English',exact:true});
   await trigger.click();
   await english.focus();
   await page.keyboard.press('Escape');
   assert.equal(await english.count(),0);
   assert.ok(await trigger.evaluate(button=>button===document.activeElement));

   await trigger.click();
   await english.click();
   await language.getByRole('button',{name:'Language',exact:true}).click();
   assert.equal(await english.getAttribute('aria-pressed'),'true');
   await language.getByRole('button',{name:'Русский',exact:true}).click();
  }

  async function openComponent(component,requested='Virena / '+component){
   const url=new URL(root);
   const name='Virena / '+component;
   url.searchParams.set('tab','components');
   url.searchParams.set('component',requested);
   await page.goto(url.href);
   await page.getByRole('heading',{name,exact:true}).waitFor();
  }

  await openComponent('Direction selector');
  const radios=page.getByRole('radio');
  assert.ok(await radios.nth(0).isChecked());
  await radios.nth(0).focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await radios.nth(1).isChecked());
  const placements=page.locator('.direction-selector-examples fieldset');
  assert.equal(await placements.nth(1).locator('[data-orientation=vertical]').count(),1);
  assert.equal(await placements.nth(2).locator('input:disabled').count(),2);
  assert.equal(await placements.nth(3).locator('input').count(),0);

  await openComponent('Filter chips');
  const activeFilter=page.getByRole('button',{name:'Снять фильтр: Активные',exact:true});
  await activeFilter.click();
  assert.equal(await activeFilter.count(),0);

  await openComponent('Profile section');
  await page.getByRole('heading',{name:'Личные данные',exact:true}).waitFor();
  await openComponent('Status chip');
  await page.locator('[data-ui=Status]').getByText('Активен',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:/^Virena \/ Status(?: \d+)?$/}).count(),0);
  await openComponent('Status chip','Virena / Status');
  await openComponent('Status chip','Boris / Status');
  await openComponent('Status chip',legacyStatusId);

  await openComponent('Banner card');
  await page.getByLabel('Содержимое').selectOption('marketplace');
  await page.getByRole('button',{name:'Мои покупки',exact:true}).click();
  await page.getByText('Переход в заказы',{exact:true}).waitFor();

  await openComponent('Language selector');
  await page.getByRole('button',{name:'Язык',exact:true}).click();
  await page.getByRole('button',{name:'English',exact:true}).click();
  await page.getByRole('button',{name:'Language',exact:true}).waitFor();

  if(width===1440){
   for(const component of catalog.filter(entry=>entry.surface==='app')){
    await page.goto(new URL(component.preview.slice(1),root).href);
    await page.getByRole('heading',{name:component.label,exact:true}).waitFor();
   }
   for(const assets of assetCatalogs){
    await page.getByRole('button',{name:new RegExp('^'+assets.label)}).click();
    await page.getByRole('heading',{name:assets.heading,exact:true}).waitFor();
    if(assets.label==='Иконки'){
     assert.deepEqual((await page.locator('.current-icon-grid section a').allTextContents()).sort(),assets.entries.map(entry=>entry.label).sort());
    }else assert.equal(await page.locator('.workspace main .grid section').count(),assets.entries.length);
   }

   await page.goto(new URL('components',auth).href);
   const select=page.locator('.handoff-index select').first();
   for(const component of catalog.filter(entry=>entry.surface==='standaloneAuth')){
    await select.selectOption(component.name);
    assert.equal(await select.locator('option:checked').textContent(),component.label);
   }
  }

  assert.deepEqual(errors,[]);
  console.log('PASS shared components and both auth entry points at '+width+'px');
  await page.close();
 }
} finally {
 await browser.close();
}
