import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1440,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
const scenario=value=>p.getByLabel('Сценарий дерева',{exact:true}).selectOption(value);
const button=name=>p.getByRole('button',{name,exact:true});
try {
 await p.goto('http://localhost:5174/?tab=cabinet&page=genealogy');await p.locator('.tree-dashboard').waitFor();
 await button('В правую').click();await button('Отмена').click();assert.equal(await button('В левую').getAttribute('data-tone'),'Primary');
 await button('В правую').click();await button('Изменить').click();assert.equal(await button('В правую').getAttribute('data-tone'),'Primary');
 await button('Найти место').click();await p.waitForFunction(()=>document.querySelector('.genealogy-root [data-login]')?.dataset.login==='sergey_p');
 await scenario('save-error');await button('В левую').click();await button('Изменить').click();await p.getByText('Не удалось изменить сторону.',{exact:false}).waitFor();await button('Отмена').click();assert.equal(await button('В правую').getAttribute('data-tone'),'Primary');
 await scenario('ready');await button('Регистрация участника').click();await button('Зарегистрировать').click();assert.ok(await p.locator('.tree-dialog [aria-invalid=true]').count()>0);
 for(const [name,value] of [['Имя','Иван'],['Фамилия','Иванов'],['Email','ivan@example.com'],['Логин','ivan2026'],['Телефон','9123456789']])await p.getByRole('textbox',{name,exact:true}).fill(value);
 await p.getByRole('combobox',{name:'Город',exact:true}).click();await p.getByRole('option',{name:'Москва',exact:true}).click();
 await p.getByRole('checkbox',{name:'Участник согласен на передачу данных'}).click();await button('Зарегистрировать').click();await p.getByRole('heading',{name:'Участник зарегистрирован',exact:true}).waitFor();await button('Готово').click();assert.equal(await p.locator('[data-login=ivan2026]').count(),0);
 await scenario('extra-slots');await button('Регистрация участника').click();await p.getByRole('combobox',{name:'Тип регистрации'}).click();await p.getByRole('option',{name:'Моя дополнительная ячейка',exact:true}).click();await p.getByRole('textbox',{name:'Логин',exact:true}).fill('ownextra');await button('Зарегистрировать').click();await p.getByRole('heading',{name:'Участник зарегистрирован',exact:true}).waitFor();await button('Готово').click();
 await scenario('slot-taken');await button('Регистрация участника').click();await p.getByRole('combobox',{name:'Тип регистрации'}).click();await p.getByRole('option',{name:'Моя дополнительная ячейка',exact:true}).click();await p.getByRole('textbox',{name:'Логин',exact:true}).fill('slotextra');await button('Зарегистрировать').click();await p.getByText('Эту позицию уже заняли.',{exact:false}).waitFor();assert.equal(await p.getByRole('combobox',{name:'Позиция',exact:true}).textContent(),'Справа');await button('Зарегистрировать').click();await p.getByRole('heading',{name:'Участник зарегистрирован',exact:true}).waitFor();await button('Готово').click();
 await scenario('registration-error');
 await button('Пригласить участника').click();
 const registration=p.getByRole('dialog');
 await registration.getByRole('radio',{name:'Моя нижняя ячейка'}).check();
 await registration.getByRole('textbox',{name:'Логин'}).fill('retry2026');
 await registration.getByRole('button',{name:'Зарегистрировать'}).click();
 await registration.getByRole('alert').filter({hasText:'Не удалось зарегистрировать'}).waitFor();
 assert.equal(await registration.getByRole('textbox',{name:'Логин'}).inputValue(),'retry2026');
 await registration.getByRole('button',{name:/Закрыть/}).click();
 await scenario('own-cells');await p.getByRole('tab',{name:'Слева',exact:true}).click();assert.equal(await p.locator('.genealogy-root [data-login]').getAttribute('data-login'),'alexandra92l');await p.locator('.genealogy-root .genealogy-member').click();await p.getByRole('dialog').waitFor();await button('Закрыть информацию об участнике').click();
 for(const state of ['newcomer','client','deactivated','frozen','grace','partner-no-package','partner']){await p.getByLabel('Участник дерева').selectOption(state);if(['newcomer','client','deactivated'].includes(state))assert.equal(await p.locator('.visual-tree').count(),0);if(state==='frozen')assert.ok(await button('Регистрация участника').isDisabled());}
 for(const value of ['loading','error','denied']){await scenario(value);assert.equal(await p.locator('.genealogy-root').count(),0);await button(value==='loading'?'Повторить загрузку':value==='error'?'Обновить':'К своей ячейке').click();await p.locator('.genealogy-root').waitFor();}
 await scenario('ready');
 for(const width of [1440,375])for(const design of ['original','soft'])for(const theme of ['light','dark']){await p.setViewportSize({width,height:1000});await p.evaluate(({design,theme})=>{document.documentElement.dataset.design=design;document.documentElement.dataset.theme=theme;},{design,theme});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await button('Регистрация участника').click();assert.ok(await p.getByRole('dialog').evaluate(e=>e.scrollWidth<=e.clientWidth));const badFonts=await p.locator('.tree-dialog input,.tree-dialog button').evaluateAll(els=>els.filter(e=>!getComputedStyle(e).fontFamily.includes('Inter')).length);assert.equal(badFonts,0);await button('Закрыть окно').focus();await p.keyboard.press('Shift+Tab');assert.ok(await p.evaluate(()=>!!document.activeElement.closest('dialog')));await button('Закрыть окно').click();await p.waitForFunction(()=>document.querySelector('.genealogy-canvas')?.getAttribute('aria-busy')==='false');await p.screenshot({path:`temp-outputs/genealogy/workspace-${width}-${design}-${theme}.png`});console.log('PASS',width,design,theme);}
 assert.deepEqual(errors,[]);
}finally{await b.close();}
