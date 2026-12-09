import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
const base=process.env.VIRENA_QA_URL||'http://127.0.0.1:5237/';
try{
 for(const width of [1623,390]){
  const page=await browser.newPage({viewport:{width,height:1000}});
  const errors=[];
  page.setDefaultTimeout(8000);
  page.on("pageerror",error=>console.error(error.stack));

  page.on('pageerror',error=>errors.push(error.message));
  const button=name=>page.getByRole('button',{name,exact:true});
  const navigate=async name=>{
   if(width===390)await button('Открыть меню').click();
   await page.locator('.cab-nav').getByRole('button',{name,exact:true}).click();
   if(width===390&&name==='Бинарное дерево'){
    const summary=page.locator('details.tree-summary-disclosure > summary').filter({hasText:'Размещение и показатели'});
    await summary.waitFor();
    if(!await summary.evaluate(el=>el.parentElement.open))await summary.click();
   }
  };
  const leg=side=>{
   const inTree=new URL(page.url()).searchParams.get('page')==='genealogy';
   const root=inTree?page.getByRole('group',{name:'Сторона размещения',exact:true}):page;
   return root.getByRole('radio',{name:'В '+side+' ногу',exact:true});
  };
  const change=async(side,confirm=true)=>{
   await leg(side).locator('..').click();
   await page.getByRole('dialog').getByRole('button',{name:confirm?'Изменить':'Отмена',exact:true}).click();
  };
  const verifyLeg=async side=>{
   const radio=leg(side);
   assert.equal(await radio.isChecked(),true);
   assert.equal(await radio.locator('..').locator('.own-leg-check').isVisible(),true);
  };
  await page.goto(base+'?tab=cabinet&page=triangle&triangleScenario=ready&triangleRun=qa-placement');
  await navigate('Главная');
  await button('Скопировать ID VR-100024').waitFor();
  await change('правую');
  await navigate('Треугольник');
  await page.locator('[data-position=right]').click();
  const details=page.getByRole('tabpanel');
  await details.getByRole('heading',{name:'alexandra92r',exact:true}).waitFor();
  assert.match(await page.locator('[data-position=main]').innerText(),/Кабинет открыт/);
  await change('левую',false);
  await verifyLeg('правую');
  await change('левую');
  await verifyLeg('левую');
  assert.match(await page.locator('[data-position=main]').innerText(),/Кабинет открыт/);
  assert.match(await page.locator('.triangle-placement-caption').innerText(),/правая нога/);
  await details.getByRole('button',{name:'Открыть кабинет этой ячейки'}).click();
  await button('Скопировать ID VR-100026').waitFor();
  await verifyLeg('левую');
  await navigate('Бинарное дерево');
  await page.getByRole('region',{name:'Ваша ячейка',exact:true}).getByText('alexandra92r',{exact:true}).waitFor();
  await verifyLeg('левую');
  await change('правую');
  await navigate('Главная');
  await verifyLeg('правую');
  await change('левую');
  await page.reload();
  await button('Скопировать ID VR-100026').waitFor();
  await verifyLeg('левую');
  await navigate('Треугольник');
  await page.locator('.triangle-placement-caption').filter({hasText:/правая нога/}).waitFor();
  await page.locator('[data-position=main]').click();
  await button('Открыть кабинет этой ячейки').click();
  await button('Скопировать ID VR-100024').waitFor();
  await navigate('Бинарное дерево');
  await page.getByRole('region',{name:'Ваша ячейка',exact:true}).getByText('alexandra92',{exact:true}).waitFor();
  await verifyLeg('правую');
  assert.deepEqual(errors,[]);
  console.log('PASS independent placement, confirmation, navigation and reload at '+width+'px');
  await page.close();
 }
}finally{await browser.close();}
