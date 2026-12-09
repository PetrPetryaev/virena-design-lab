import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from 'playwright';

const server=await preview({preview:{host:'127.0.0.1',port:0,strictPort:false}});
const baseURL='http://127.0.0.1:'+server.httpServer.address().port;
let browser;
try {
 browser=await chromium.launch({channel:'chrome'});
 for(const width of [375,1440]){
  const page=await browser.newPage({baseURL,viewport:{width,height:900}});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
  const ready=()=>page.locator('.auth-form[aria-busy="false"]').waitFor();
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const field=name=>page.getByLabel(name,{exact:true});
  const visit=async path=>{await page.goto(path);await ready();};
  const step=async path=>{await page.waitForURL('**'+path);await ready();};
  async function select(name,value){await field(name).click();await page.getByRole('option',{name:value,exact:true}).click();}
  async function fits(){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'viewport '+width+' '+page.url());}
  await visit('/login');
  await fits();
  if(width===1440){
   const promo=page.locator('.auth-promo');
   await promo.getByRole('button',{name:'Слайд 3 из 3'}).click();
   assert.equal(await promo.getByRole('link',{name:/Подробнее/}).getAttribute('href'),'/forgot-password');
   await visit('/login?scenario=promo-empty');
   assert.equal(await promo.getByRole('button').count(),0);
   assert.ok(await promo.evaluate(async el=>{
    const url=getComputedStyle(el).backgroundImage.match(/url\("(.*?)"\)/)?.[1];
    if(!url)return false;
    const image=new Image();image.src=url;await image.decode();return image.naturalWidth>0;
   }));
   await visit('/login');
  }
  await click('Войти');
  await page.getByText('Укажите email, телефон или логин',{exact:true}).waitFor();
  await field('Email, телефон или логин').fill('VR-100024');
  await click('Войти');
  await page.getByText('Укажите email, телефон или логин',{exact:true}).waitFor();
  await field('Email, телефон или логин').fill('+7 12');
  await click('Войти');
  await page.getByText('Проверьте номер телефона',{exact:true}).waitFor();

  await visit('/r/100245');
  await field('Email').fill('tester@example.test');
  await field('Пароль').fill('Sample2026');
  await page.locator('form [role=checkbox], form input[type=checkbox]').last().click();
  await click('Зарегистрироваться');
  await step('/verify-email');
  await field('Код подтверждения').fill('000000');
  await page.getByText('Неверный код. Попробуйте ещё раз.',{exact:true}).waitFor();
  await field('Код подтверждения').fill('123456');
  await step('/onboarding');
  await field('Имя').fill('Анна');
  await field('Фамилия').fill('Петрова');
  await page.locator('.virena-date [data-type=day]').click();
  await page.keyboard.type('12031990');
  await select('Страна','Россия');await select('Город','Москва');
  await click('Далее');await step('/onboarding/contacts');
  await field('Телефон').fill('9123456789');await click('Получить код из SMS');
  await field('Код из SMS').fill('123456');await click('Подтвердить телефон');
  await step('/onboarding/review');await fits();
  await click('Всё верно');await step('/welcome');await fits();
  await click('Перейти в кабинет');await page.waitForURL('**/complete');
  await visit('/forgot-password');
  await field('Email').fill('tester@example.test');await click('Получить код');
  await step('/recovery-code');await field('Код подтверждения').fill('123456');
  await step('/new-password');await field('Новый пароль').fill('Newpass2027');
  await click('Сохранить пароль');await step('/password-updated');
  await visit('/login');
  await field('Email, телефон или логин').fill('tester@example.test');await field('Пароль').fill('Newpass2027');
  await field('Пароль').press('Enter');await page.waitForURL('**/complete');
  await page.goto('/components');const library=page.locator('main > label select');
  const options=await library.locator('option').evaluateAll(nodes=>nodes.map(node=>node.value));
  for(const option of options){
   await library.selectOption(option);
   if(option==='Virena / Language selector')await page.getByRole('button',{name:'Язык',exact:true}).waitFor();
   else await page.locator('main .preview').first().waitFor();
  }
  await fits();
  await visit('/register?scenario=sponsor-invalid');
  await page.getByText(/Спонсор не найден|Ссылка приглашения недействительна/).first().waitFor();
  await visit('/login?scenario=login-locked');
  await page.getByText(/До следующей попытки/).waitFor();
  await visit('/register?scenario=google-new');
  await page.getByRole('heading',{name:'Завершите регистрацию'}).waitFor();
  await visit('/login?scenario=google-existing');
  await click('Войти через Google');await click('Существующий аккаунт Google');
  await page.waitForURL('**/complete');
  await page.goto('/handoff');
  await page.getByRole('link',{name:'Письма',exact:true}).click();
  const emailLinks=await page.locator('a[href]').evaluateAll(links=>links.map(link=>link.href).filter(href=>new URL(href).pathname.endsWith('.html')&&!href.endsWith('index.html')));
  assert.equal(new Set(emailLinks).size,18,'nine email events in two languages');
  for(const href of emailLinks){
   const response=await page.request.get(href);
   assert.equal(response.status(),200);
   assert.match(await response.text(),/<html[\s>]/i);
  }
  assert.deepEqual(errors,[]);await page.close();
  console.log(width+'px: registration, OTP, onboarding, login, recovery, '+options.length+' component families');
 }
} finally {await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
