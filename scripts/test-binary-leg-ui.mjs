import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const base=process.env.BASE_URL||'http://127.0.0.1:5187/';
try {for(const width of [1720,390])for(const colorScheme of ['light','dark']){
 const page=await browser.newPage({colorScheme,viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
 let firstStyles,overviewCards,financeCards;for(const route of ['overview','finances','genealogy']){
  await page.goto(`${base}?tab=cabinet&page=${route}&overviewLayout=cover`);const legs=page.locator({overview:'.pd-overview-legs',finances:'.fd-legs',genealogy:'.own-card-legs'}[route]).first();await legs.waitFor();
  const legText=await legs.innerText();
  assert.match(legText,route==='genealogy'?/600 баллов/:/600 BV/);
  assert.match(legText,route==='genealogy'?/159,95 балла/:/159,95 BV/);
  assert.match(legText,{overview:/Слабее/,finances:/Слабая/,genealogy:/Слабее · усилить/}[route]);
  assert.ok(await legs.evaluate(el=>el.scrollWidth<=el.clientWidth),`${route} legs overflow ${width}`);
  if(route!=='genealogy'){
   const [left,right]=await legs.locator('.genealogy-leg-stat').evaluateAll(cards=>cards.map(card=>[
    ...card.querySelectorAll(':scope > b, .tree-leg-strength-label, .genealogy-stat-people')
   ].map(row=>row.getBoundingClientRect().top)));
   assert.deepEqual(left,right,'Balances, statuses and participant counts should align across legs');
   assert.ok(left[0]<left[1]&&left[1]<left[2],'The balance should lead a single column of metrics');
   if(route==='finances')await page.locator('.fd-binary .finance-metric-highlight').getByText('140,05 BV',{exact:true}).waitFor();
  }
  const styles=await legs.locator('.tree-leg-strength-label.is-weaker').evaluate(el=>{const c=getComputedStyle(el);return [c.fontSize,c.color,c.backgroundColor,c.padding,c.fontWeight]});if(firstStyles)assert.deepEqual(styles,firstStyles,`${route} strength style differs`);else firstStyles=styles;console.log(width,route,'strength',styles.join(' '));
  const cards=await legs.locator('.genealogy-leg-stat').evaluateAll(nodes=>nodes.map(node=>{const s=getComputedStyle(node);return [s.backgroundColor,s.borderColor,s.borderWidth,s.borderRadius,s.boxShadow]}));
  if(route==='overview')overviewCards=cards;
  if(route==='finances')financeCards=cards;
  const right=legs.getByRole('radio',{name:'В правую ногу'}),left=legs.getByRole('radio',{name:'В левую ногу'});
  assert.ok(await left.isChecked());
  await right.locator('..').click();
  let confirmation=page.getByRole('dialog');
  assert.match(await confirmation.innerText(),/Новая сторона[\s\S]*Правая нога/);
  await confirmation.getByRole('button',{name:'Отмена'}).click();
  assert.ok(await left.isChecked(),'Cancel must preserve selected side');
  await right.focus();await page.keyboard.press('Space');
  confirmation=page.getByRole('dialog');await confirmation.getByRole('button',{name:'Изменить',exact:true}).click();
  assert.ok(await right.isChecked(),'Confirm must select the other side');
  await left.locator('..').click();await page.getByRole('dialog').getByRole('button',{name:'Изменить',exact:true}).click();
  assert.ok(await left.isChecked());

  if(route==='genealogy'){
   assert.deepEqual(cards,financeCards,'Tree and finance cards use the same surface and selection styling');
   const selectedStyle=variants=>variants.map(([,border,width,,shadow])=>[border,width,shadow]);
   assert.deepEqual(selectedStyle(cards),selectedStyle(overviewCards),'Overview uses the same selection emphasis');
   assert.deepEqual(await legs.evaluate(node=>[getComputedStyle(node).padding,getComputedStyle(node).backgroundColor]),['0px','rgba(0, 0, 0, 0)']);
   assert.equal(await legs.evaluate(node=>getComputedStyle(node).columnGap),'8px');
   const geometry=()=>legs.evaluate(el=>[el.closest('.own-tree-card'),...el.querySelectorAll('.genealogy-leg-stat,.genealogy-leg-label,b,.tree-leg-strength-label,.genealogy-stat-people')].map(node=>{
    const rect=node.getBoundingClientRect(),origin=el.getBoundingClientRect();
    return [rect.x-origin.x,rect.y-origin.y,rect.width,rect.height];
   }));
   const headingTops=await legs.locator('.genealogy-leg-label').evaluateAll(nodes=>nodes.map(node=>{
    const range=document.createRange();range.selectNodeContents(node.firstChild);return range.getBoundingClientRect().top;
   }));
   assert.equal(headingTops[0],headingTops[1],'Leg names should share a baseline');
   const strongBadge=legs.locator('.tree-leg-strength-label:not(.is-weaker)');
   assert.ok(await strongBadge.evaluate(node=>getComputedStyle(node).backgroundColor!==getComputedStyle(node.parentElement).backgroundColor));
   if(width===390){
    const branches=page.getByRole('navigation',{name:'Ветви выбранной ячейки'});
    const leftBranch=branches.getByRole('button',{name:/Левая ветвь/});
    const rightBranch=branches.getByRole('button',{name:/Правая ветвь/});
    const [leftBox,rightBox]=await Promise.all([leftBranch.boundingBox(),rightBranch.boundingBox()]);
    assert.ok(leftBox&&rightBox&&leftBox.y===rightBox.y&&leftBox.x+leftBox.width<=rightBox.x,'Mobile branches should sit side by side');
    const path=page.getByRole('navigation',{name:'Путь в дереве'});
    const own=path.getByRole('button',{name:'alexandra92',exact:true});
    await leftBranch.click();
    await page.locator('.genealogy-root.has-ancestors').getByRole('button',{name:/Информация об участнике/}).waitFor();
    assert.notEqual(await own.getAttribute('aria-current'),'location');
    await own.click();
    await legs.waitFor();
   }else{
    const smallValues=await page.locator('button.genealogy-member .genealogy-leg-stat>b:visible').evaluateAll(nodes=>nodes.map(node=>{
     const range=document.createRange();range.selectNodeContents(node);
     const lines=new Set(Array.from(range.getClientRects(),rect=>rect.top)).size;
     const number=node.querySelector('span')?.previousSibling??node.firstChild;
     range.selectNodeContents(number);
     const numberLines=new Set(Array.from(range.getClientRects(),rect=>rect.top)).size;
     range.selectNodeContents(node);
     return {size:getComputedStyle(node).fontSize,lines,numberLines,fits:range.getBoundingClientRect().width<=node.clientWidth+1};
    }));
    assert.ok(smallValues.length>0&&smallValues.every(value=>value.size==='18px'&&value.lines<=2&&value.numberLines===1&&value.fits),'The number must stay on one line and the full value must fit even when the written unit wraps');
    const compactPairs=page.locator('button.genealogy-member .genealogy-metrics:visible');
    for(const pair of await compactPairs.all()){
     const counts=await pair.locator('.genealogy-stat-people').evaluateAll(nodes=>nodes.map(node=>{
      const label=node.querySelector('abbr'),value=node.querySelector('strong');
      return label.innerText==='Уч.:' && label.offsetWidth>0 && node.querySelector('.leg-count-full').offsetWidth===0 &&
       Math.abs(label.getBoundingClientRect().top-value.getBoundingClientRect().top)<1 && node.scrollWidth<=node.clientWidth;
     }));
     assert.deepEqual(counts,[true,true],'Both compact counts should fit on one line');
    }
   }
   const initial=await geometry();
   for(const name of ['В правую ногу','В левую ногу']){
    const radio=legs.getByRole('radio',{name});
    await radio.locator('..').click();
    await page.getByRole('dialog').getByRole('button',{name:'Изменить',exact:true}).click();
    assert.ok(await radio.isChecked());
    assert.deepEqual(await geometry(),initial,'Card geometry changed after selecting '+name);
   }
   await page.locator('.genealogy-root').getByRole('button',{name:/Подробная информация/}).click();const dialog=page.getByRole('dialog');await dialog.waitFor();assert.match(await dialog.innerText(),/600 (?:BV|баллов)/);assert.match(await dialog.innerText(),/159,95 (?:BV|балла)/);assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),'details overflow');await dialog.getByRole('button',{name:'Закрыть информацию об участнике'}).click();
  } else {
   const card=route==='overview'?page.locator('.pd-overview-binary'):page.locator('.fd-binary');
   const details=card.locator('details');
   await details.locator('summary').click();
   assert.equal(await details.evaluate(el=>el.open),true);
   await details.getByText(route==='overview'?'Следующий расчёт':'Последний расчёт',{exact:true}).waitFor();
   if(route==='finances')assert.ok(await card.getByRole('button',{name:/210 баллов левой ноги.*сгорят/}).isVisible());
   await details.locator('summary').click();
  }
 }
 await page.goto(`${base}?tab=cabinet&page=finances`);await page.getByLabel('Состояние финансов').selectOption('empty',{force:true});await page.locator('.fd-binary').getByRole('button',{name:'В дерево'}).click();const sameSession=page.locator('.own-card-legs');await sameSession.waitFor();assert.match(await sameSession.innerText(),/0 (?:BV|баллов)/);
 await page.goto(`${base}?tab=cabinet&page=genealogy&member=partner-no-package`);const empty=page.locator('.own-card-legs');await empty.waitFor();assert.doesNotMatch(await empty.innerText(),/Слабее|Сильнее/);assert.match(await empty.innerText(),/0 (?:BV|баллов)/);
 await page.goto(`${base}?tab=cabinet&page=overview&overviewLayout=cover`);
 const overview=page.locator('.pd-overview-legs').first();await overview.waitFor();
 await overview.getByRole('radio',{name:'В правую ногу'}).locator('..').click();
 await page.getByRole('dialog').getByRole('button',{name:'Изменить',exact:true}).click();
 await page.locator('.pd-overview-binary').getByRole('button',{name:'Открыть бинарное дерево'}).click();
 const tree=page.locator('.own-card-legs');await tree.waitFor();
 assert.ok(await tree.getByRole('radio',{name:'В правую ногу'}).isChecked(),'Overview selection should reach tree');
 const navigate=async section=>{if(width===390)await page.getByRole('button',{name:'Открыть меню'}).click();await page.locator(`.cab-nav-item[data-section="${section}"]`).click();};
 await navigate('finances');const finance=page.locator('.fd-legs').first();await finance.waitFor();
 assert.ok(await finance.getByRole('radio',{name:'В правую ногу'}).isChecked(),'Tree selection should reach finances');
 await finance.getByRole('radio',{name:'В левую ногу'}).locator('..').click();
 await page.getByRole('dialog').getByRole('button',{name:'Изменить',exact:true}).click();
 await navigate('overview');const returned=page.locator('.pd-overview-legs').first();await returned.waitFor();
 assert.ok(await returned.getByRole('radio',{name:'В левую ногу'}).isChecked(),'Finance selection should reach overview');
 assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,colorScheme);
}}finally{await browser.close()}
