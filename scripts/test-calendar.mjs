import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome'});const base=process.env.BASE_URL||'http://127.0.0.1:5187/';
try{for(const width of [1720,1100,900,390,375]){const yekaterinburg=width!==375;const p=await b.newPage({timezoneId:yekaterinburg?'Asia/Yekaterinburg':'Europe/Berlin',viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date('2026-11-30T12:00:00Z'));await p.goto(base+'?tab=cabinet&page=calendar');await p.evaluate(()=>{localStorage.removeItem('virena-calendar-view');localStorage.removeItem('virena-calendar-hidden')});await p.reload();await p.locator('.calendar-page').waitFor();
 const measure=()=>p.locator('.cal-main').evaluate(root=>[root,root.querySelector('#calendar-content'),...root.querySelectorAll('.cal-period-buttons button, [role=tab]')].map(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10)}));
 const settle=async()=>{let previous,stable=0;for(let i=0;i<60&&stable<5;i++){await p.waitForTimeout(50);const current=JSON.stringify(await measure());stable=current===previous?stable+1:0;previous=current;}assert.ok(stable>=5,'calendar geometry did not settle');};
 const modes=['Месяц','День','Неделя','Список'];
 let baseline;for(const name of modes){await p.getByRole('tab',{name,exact:true}).click();await settle();const current=await measure();if(baseline)assert.deepEqual(current,baseline,`geometry changed in ${name} at ${width}px`);else baseline=current;if(name==='День'||name==='Неделя'){const scroller=p.locator('#calendar-content .fc-scroller').filter({has:p.locator('.fc-timegrid-body')}).first();const scroll=await scroller.evaluate(el=>{el.scrollTop=el.scrollHeight;return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight}});assert.ok(scroll.max>0&&scroll.top===scroll.max,'all hours must be reachable by scrolling');assert.deepEqual(await measure(),baseline,`geometry changed after scrolling ${name} at ${width}px`);}}
 await p.getByRole('tab',{name:width<768?'Список':'Месяц',exact:true}).click();
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow');
 if(width<768){assert.equal(await p.getByRole('tab',{name:'Список'}).getAttribute('aria-selected'),'true');await p.getByRole('button',{name:'Фильтры',exact:true}).click()}else {assert.equal(await p.getByRole('tab',{name:'Месяц'}).getAttribute('aria-selected'),'true');const sidebar=p.locator('.cal-sidebar'),header=sidebar.locator('.cal-mini-header');const geometry=await sidebar.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,radius:parseFloat(getComputedStyle(el).borderTopLeftRadius)}));assert.ok(geometry.radius>0,'sidebar should be rounded');assert.ok(geometry.scroll<=geometry.width,'sidebar content should fit');assert.ok(await header.evaluate(el=>el.scrollWidth<=el.clientWidth),'month heading should fit');assert.match(await header.innerText(),/ноябрь 2026/i);assert.equal(await sidebar.getByRole('heading',{name:'События'}).isVisible(),true);}
 const filters=width<768?p.getByRole('dialog'):p.locator('.cal-sidebar');await filters.getByLabel('Все события').uncheck();if(width<768)await filters.getByRole('button',{name:'Показать результаты'}).click();for(const [tab,selector] of [['Месяц','.fc-daygrid-day'],['День','.fc-timegrid-col[data-date]'],['Неделя','.fc-timegrid-col[data-date]'],['Список','.fc-list-empty']]){if(!modes.includes(tab))continue;await p.getByRole('tab',{name:tab,exact:true}).click();await p.locator(selector).first().waitFor();assert.equal(await p.locator('.fc-event').count(),0);assert.deepEqual(await measure(),baseline);}if(width<768)await p.getByRole('button',{name:'Фильтры',exact:true}).click();await filters.getByRole('checkbox',{name:'Вебинары',exact:true}).check();if(width<768)await filters.getByRole('button',{name:'Показать результаты'}).click();
 await p.reload();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('virena-calendar-hidden')).length),4);await p.getByRole('button',{name:'Следующий период'}).click();await p.getByRole('tab',{name:'Список'}).click();const event=p.locator('.fc-list-event').filter({hasText:'Вебинар по продукту'}).first();await event.click();const dialog=p.getByRole('dialog');assert.match(await dialog.innerText(),/Вебинар по продукту/);assert.match(await dialog.locator('.cal-detail-when').innerText(),yekaterinburg?/22:00–23:30.*UTC\+5/:/18:00–19:30.*UTC\+1/);await dialog.getByRole('button',{name:'Напомнить'}).click();assert.match(await p.getByRole('dialog').last().innerText(),/Подключение Telegram пока недоступно/);await p.keyboard.press('Escape');await p.getByRole('dialog',{name:'Подключите Telegram, чтобы получать напоминания'}).waitFor({state:'hidden'});await p.keyboard.press('Escape');await p.getByRole('dialog').waitFor({state:'hidden'});
 await p.getByRole('tab',{name:'Месяц'}).click();assert.equal(await p.locator('.fc-daygrid-day').count(),42);await p.getByRole('tab',{name:'День'}).click();assert.equal(await p.locator('.fc-timegrid-col[data-date]').count(),1);if(width>=768){await p.getByRole('tab',{name:'Неделя'}).click();assert.equal(await p.locator('.fc-timegrid-col[data-date]').count(),7)}else{
   await p.getByRole('tab',{name:'Месяц'}).click();
   const sunday=p.locator('.fc-daygrid-day[data-date="2026-12-06"]');
   await sunday.locator('.fc-event').getByText('Вебинар по продукту',{exact:true}).waitFor();
   await sunday.locator('.fc-event').filter({hasText:'Вебинар по продукту'}).press('Enter');
   await p.getByRole('dialog',{name:'Вебинар по продукту'}).waitFor();
   await p.keyboard.press('Escape');
   await p.getByRole('dialog').waitFor({state:'hidden'});
   await sunday.locator('.cal-month-date').click();
   await p.getByRole('dialog',{name:'6 декабря 2026 г.'}).getByRole('button',{name:/Вебинар по продукту/}).waitFor();
   await p.keyboard.press('Escape');
   await p.getByRole('dialog').waitFor({state:'hidden'});
   await p.locator('.fc-daygrid-day[data-date="2026-12-07"] .cal-month-date').press('Enter');
   await p.getByText('В этот день событий нет',{exact:true}).waitFor();
   await p.keyboard.press('Escape');
   await p.evaluate(()=>localStorage.setItem('virena-calendar-view','"week"'));
   await p.reload();
   const week=p.locator('.fc-timeGridWeek-view');
   await week.waitFor();
   assert.equal(await p.getByRole('tab',{name:'Неделя'}).getAttribute('aria-selected'),'true');
   assert.equal(await week.locator('.fc-timegrid-col[data-date]').count(),7);
   const timed=week.locator('.fc-timegrid-event').filter({hasText:'Вебинар по продукту'});
   assert.match(await timed.textContent(),yekaterinburg?/22:00/:/18:00/);
   await timed.click();
   await p.getByRole('dialog',{name:'Вебинар по продукту'}).waitFor();
   await p.keyboard.press('Escape');
   await p.getByRole('dialog').waitFor({state:'hidden'});
   await p.setViewportSize({width:900,height:900});
   await week.waitFor();
   await p.setViewportSize({width,height:900});
   await week.waitFor();

 }if(width>=1100){
   const mini=p.locator('.cal-sidebar');
   const clockGrid=p.locator('.fc-timegrid-body');
   const position=()=>clockGrid.evaluate(el=>[el.closest('.fc-scroller').scrollTop,el.getBoundingClientRect().y]);
   await clockGrid.evaluate(el=>el.closest('.fc-scroller').scrollTop=160);
   const before=await position();
   await mini.getByRole('button',{name:'16 декабря 2026 г.',exact:true}).click();
   const marked=p.locator('.fc-timegrid-col.cal-picked-day[data-date="2026-12-16"]');
   await marked.waitFor();assert.equal(await p.locator('.fc-col-header-cell.cal-picked-day').count(),1);
   assert.deepEqual(await position(),before);
   const weekColor=await mini.locator('[data-week]').first().evaluate(e=>getComputedStyle(e).backgroundColor);
   assert.equal(await marked.evaluate(e=>getComputedStyle(e).backgroundColor),weekColor);
   assert.equal(await marked.evaluate(e=>getComputedStyle(e).animationDuration),'1.5s');
   const name=await marked.evaluate(e=>getComputedStyle(e).animationName);
   await mini.getByRole('button',{name:'16 декабря 2026 г.',exact:true}).click();
   assert.notEqual(await marked.evaluate(e=>getComputedStyle(e).animationName),name);
   await marked.waitFor({state:'detached',timeout:5500});
   const todayButton=p.getByRole('button',{name:'Сегодня',exact:true});
   const todayColumn=p.locator('.fc-timegrid-col.cal-picked-day[data-date="2026-11-30"]');
   await todayButton.click();
   await todayColumn.waitFor();
   const pulse=await todayColumn.evaluate(e=>getComputedStyle(e).animationName);
   await todayButton.click();
   assert.notEqual(await todayColumn.evaluate(e=>getComputedStyle(e).animationName),pulse);
   await todayColumn.waitFor({state:'detached',timeout:3500});
 }
 if(width<768){await p.getByRole('button',{name:'Выбрать дату'}).click();assert.equal(await p.getByRole('dialog',{name:'Выберите дату'}).isVisible(),true);await p.keyboard.press('Escape')}assert.deepEqual(errors,[]);console.log('PASS calendar',width);await p.close()}}finally{await b.close()}
