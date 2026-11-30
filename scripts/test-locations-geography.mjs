import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
try {
 for(const width of [390,1343]){
  const page=await browser.newPage({viewport:{width,height:844}});
  const url=new URL(process.env.TEST_URL||'http://127.0.0.1:5187/');
  url.search=new URLSearchParams({tab:'cabinet',page:'locations',city:'Москва'});
  await page.goto(url.href);
  const picker=page.getByRole('button',{name:/Выбрать страну или город/});
  const dialog=page.getByRole('dialog');
  const select=async(label,value,query)=>{
   const field=dialog.getByRole('combobox',{name:label,exact:true});
   await field.click();if(query)await field.fill(query);
   await dialog.getByRole('option',{name:value,exact:true}).click();
  };
  const apply=()=>dialog.getByRole('button',{name:'Применить'}).click();
  assert.equal(await picker.getAttribute('data-tone'),'Ghost');
  await picker.click();
  await select('Страна','Австрия','авст');
  assert.equal(await dialog.getByRole('combobox',{name:'Город'}).inputValue(),'Вена');
  await dialog.getByRole('button',{name:'Закрыть окно'}).click();
  assert.match(await picker.innerText(),/Москва/);
  for(const [label,value,expected] of [['Город','Все города','Россия'],['Страна','Все страны','Все страны'],['Город','Москва','Москва, Россия'],['Страна','Австрия','Вена, Австрия'],['Город','Все города','Австрия'],['Город','Вена','Вена, Австрия']]){
   await picker.click();await select(label,value);await apply();await dialog.waitFor({state:'hidden'});
   assert.equal((await picker.innerText()).trim(),expected);
  }
  await page.getByRole('switch',{name:'Есть сервис'}).click();
  assert.match(await picker.innerText(),/Вена/);
  assert.equal(await page.locator('.locations-result').innerText(),'Найдена 1 точка');
  await page.close();
  console.log(width+' px: all locations, country, city, cancel and service passed');
 }
} finally {await browser.close();}
