import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base = process.env.TEST_URL || 'http://127.0.0.1:5174';
const start = (scenario, intent = 'identity', extra = '') =>
  `${base}/?tab=cabinet&page=finances&financeScenario=${scenario}&intent=${intent}${extra}`;
const browser = await chromium.launch({channel:'chrome'});
const options = {exact:true};
const pending = 'Документы отправлены на проверку. Обычно она занимает до 3 рабочих дней. Мы сообщим результат уведомлением.';
const testPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlpxQAAAABJRU5ErkJggg==','base64');

try {
  for (const viewport of [{width:1440,height:1000},{width:390,height:844}]) {
    const page = await browser.newPage({viewport});
    page.setDefaultTimeout(8000);
    const errors = [];
    const writes = [];
    page.on('pageerror', error=>errors.push(error.message));
    page.on('request', request=>{if (request.method() !== 'GET') writes.push(request.url());});
    await page.emulateMedia({reducedMotion:'reduce'});
    const dialog = page.getByRole('dialog');
    const button = name => dialog.getByRole('button',{name,...options});
    const heading = name => dialog.getByRole('heading',{name,...options}).waitFor();
    const choose = async (name, value) => {
      await dialog.getByRole('combobox',{name,...options}).click();
      await page.getByRole('option',{name:value,...options}).click();
    };
    const upload = label => dialog.locator(`input[type="file"][aria-label="${label}"]`);
    async function checkDocumentCards(){
      const cards=await dialog.locator('.identity-uploads .profile-request-dropzone').evaluateAll(rows=>rows.map(row=>{
        const css=getComputedStyle(row);
        return ['Top','Right','Bottom','Left'].every(side=>css['border'+side+'Width']==='1px') && row.scrollWidth<=row.clientWidth+1;
      }));
      assert.deepEqual(cards,[true,true]);
    }
    const submit = () => button('Продолжить').click();

    await page.goto(start('verification','withdraw'));
    await heading('Налоговый статус и документ');
    await submit();
    await dialog.getByText('Выберите налоговый статус.',options).first().waitFor();
    await choose('Налоговый статус','Компания');
    await choose('Тип документа','ID-карта');
    await submit();
    await dialog.getByText('Укажите налоговый номер.',options).first().waitFor();
    await dialog.getByRole('textbox',{name:'Налоговый номер'}).fill('TEST-9330');
    await choose('Налоговый статус','ИП или самозанятый');
    assert.equal(await dialog.getByRole('textbox',{name:'Налоговый номер'}).inputValue(),'');
    await dialog.getByRole('textbox',{name:'Налоговый номер'}).fill('TEST-7330');
    await submit();
    await heading('Фото документа');
    assert.equal(await dialog.getByText('Фотография или PDF',options).count(),2);

    await checkDocumentCards();
    await upload('Лицевая сторона').setInputFiles({name:'tes733-private-front.png', mimeType:'image/png', buffer:testPng});
    await submit();
    await dialog.getByText('Выберите файл.',options).waitFor();
    await upload('Оборотная сторона').setInputFiles({name:'invalid.txt', mimeType:'text/plain', buffer:Buffer.from('bad')});
    await dialog.getByText('Выберите изображение или PDF.',options).waitFor();
    await button('Использовать тестовые файлы').click();
    await dialog.getByRole('img',{name:'Предпросмотр: оборотная сторона'}).waitFor();
    await checkDocumentCards();
    assert.equal(await dialog.getByText('tes733-private-front.png',options).count(),1);
    assert.equal(await dialog.getByRole('button',{name:'Заменить',...options}).count(),2);
    await dialog.getByRole('button',{name:'Удалить tes733-private-front.png',...options}).click();
    assert.equal(await dialog.getByRole('button',{name:'Выбрать файл',...options}).count(),1);
    assert.equal(await dialog.getByRole('button',{name:'Заменить',...options}).count(),1);
    await button('Назад').click();
    await choose('Тип документа','Вид на жительство');
    await submit();
    await heading('Фото документа');
    assert.equal(await dialog.getByRole('button',{name:'Выбрать файл',...options}).count(),2);
    await button('Назад').click();
    await choose('Тип документа','Водительское удостоверение');
    await submit();
    assert.equal(await dialog.getByRole('button',{name:'Выбрать файл',...options}).count(),2);
    await button('Назад').click();
    await choose('Налоговый статус','Физическое лицо');
    assert.equal(await dialog.getByRole('textbox',{name:'Налоговый номер'}).count(),0);
    await choose('Тип документа','Паспорт');
    await submit();
    await heading('Фото документа');
    assert.equal(await dialog.getByRole('button',{name:'Выбрать файл',...options}).count(),1);
    await upload('Страница с фото').setInputFiles({name:'tes733-private-passport.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n')});
    await submit();
    await heading('Селфи с документом');
    await dialog.getByText('Фотография',options).waitFor();
    await button('Отправить на проверку').click();
    await dialog.getByText('Выберите файл.',options).waitFor();
    await upload('Селфи с документом').setInputFiles({name:'invalid.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n')});
    await dialog.getByText('Выберите изображение.',options).waitFor();
    await button('Использовать тестовый файл').click();
    await dialog.getByRole('img',{name:'Предпросмотр: селфи с документом'}).waitFor();
    const overflow = await dialog.evaluate(node=>node.getBoundingClientRect().right>innerWidth || node.scrollWidth>node.clientWidth);
    assert.equal(overflow,false);
    await button('Отправить на проверку').click();
    await dialog.getByText(pending,options).waitFor();
    await button('К финансам').click();
    await dialog.waitFor({state:'hidden'});
    assert.equal(await page.getByRole('button',{name:'Заявка на вывод',...options}).count(),0);
    const saved = await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]));
    assert.doesNotMatch(saved,/tes733-private|TEST-7330/);

    await page.goto(start('verification-rejected'));
    await dialog.getByText(/фото оборотной стороны ID-карты обрезан край/).waitFor();
    await button('Загрузить заново').click();
    await heading('Замените фото документа');
    assert.equal(await dialog.locator('input[type="file"]').count(),1);
    assert.equal(await upload('Оборотная сторона').count(),1);
    await button('Отправить повторно').click();
    await dialog.getByText('Выберите файл.',options).waitFor();
    await button('Использовать тестовый файл').click();
    await button('Отправить повторно').click();
    await dialog.getByText(pending,options).waitFor();

    await page.goto(start('verification-rejected','identity','&identityStep=retry'));
    await heading('Замените фото документа');
    await button('Назад').click();
    await heading('Проверка отклонена');

    await page.goto(start('verification-approved'));
    await button('Заявка на вывод').click();
    await heading('Заявка на вывод');
    await dialog.getByRole('textbox',{name:'Сумма, €'}).waitFor();
    assert.deepEqual(writes,[]);
    assert.deepEqual(errors,[]);
    console.log(`TES-733 ${viewport.width}px: validation, document switching, selfie, pending, replacement, withdrawal and local-only files passed`);
    await page.close();
  }
} finally {
  await browser.close();
}
