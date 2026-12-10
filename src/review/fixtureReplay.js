import {stateAction as actionForRoute} from './stateActions.js';

const loopback = new Set(['127.0.0.1', 'localhost', '[::1]']);
export const isFixtureOrigin = url => loopback.has(url.hostname);

export function cabinetReviewStyle(url, before = false) {
  if (url.searchParams.get('tab') === 'cabinet') url.searchParams.set('gumloop', before ? '0' : '1');
  return url;
}

export function prepareFixtureRoute(url) {
  if (/\/auth(?:\/|$)/.test(url.pathname) && !url.pathname.includes('/auth/emails/') && isFixtureOrigin(url)) {
    url.searchParams.set('reviewFixture', '1');
  }
  return url;
}

function matches(value, name) {
  return name === undefined || (name instanceof RegExp ? name.test(value) : value === name);
}

function accessibleName(element) {
  const labelledBy = element.getAttribute('aria-labelledby');
  return element.getAttribute('aria-label')
    || (labelledBy && labelledBy.split(' ').map(id => element.ownerDocument.getElementById(id)?.textContent).join(' ').trim())
    || (element.tagName === 'FIELDSET' && element.querySelector(':scope > legend')?.textContent.trim())
    || (element.labels?.length && [...element.labels].map(label => label.textContent.trim()).join(' '))
    || element.textContent.trim();
}

const selector = {
  button: 'button,[role=button]', input: 'input,textarea,[contenteditable=true]',
  check: 'input[type=checkbox],input[type=radio],[role=checkbox],[role=radio]',
  heading: 'h1,h2,h3,h4,[role=heading]', dialog: '[role=dialog],dialog[open]',
};

function controls(doc) {
  const win = doc.defaultView;
  const find = (css, name, root = doc) => [...root.querySelectorAll(css)].find(element =>
    element.getClientRects().length && win.getComputedStyle(element).visibility === 'visible'
    && matches(accessibleName(element), name));
  async function wait(css, name, root = doc, ready = () => true) {
    const limit = Date.now() + 8000;
    while (doc.defaultView && Date.now() < limit) {
      const element = find(css, name, root);
      if (element && ready(element)) return element;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    throw Error('Fixture control unavailable: ' + (name ?? css));
  }
  const click = async (name, root, css = selector.button) => {
    const element = await wait(css, name, root, node => !node.disabled && node.getAttribute('aria-disabled') !== 'true');
    element.click();
  };
  const check = async (name, root) => {
    const element = await wait(selector.check, name, root);
    if (!(element.checked || element.getAttribute('aria-checked') === 'true')) element.click();
  };
  const fill = async (name, value, root) => {
    const element = await wait(selector.input, name, root);
    element.focus();
    const proto = element instanceof win.HTMLTextAreaElement ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, value);
    element.dispatchEvent(new win.Event('input', {bubbles: true}));
    return element;
  };
  const text = (name, root) => wait('p,span,div,small,[role=alert]', name, root);
  return {find, wait, click, check, fill, text};
}

async function authReplay(control, scenario, path) {
  const {wait, click, check, fill} = control;
  const form = await wait('.auth-form[aria-busy=false]');
  const alert = message => wait('[role=alert]', message, form);
  if (path === 'login') {
    if (scenario === 'google-existing') {
      await click('Войти через Google', form);
      await wait(selector.dialog);
      return;
    }
    await fill('Email, телефон или логин', 'partner@example.com', form);
    await fill('Пароль', 'DemoFixture9', form);
    await click('Войти', form);
    const heading = {'login-unconfirmed': 'Подтвердите email', 'login-incomplete': 'Расскажите о себе'}[scenario];
    if (heading) await wait(selector.heading, heading);
    else await alert(/Аккаунт удалён|Вход временно закрыт|Неверный логин или пароль|Не удалось подключиться/);
  } else if (path === 'register') {
    if (scenario === 'error') {
      await fill('Email', 'partner@example.com', form);
      await fill('Пароль', 'DemoFixture9', form);
      await fill('ID или логин спонсора', '100245', form);
      await check(/Я принимаю условия участия/, form);
    }
    await click('Зарегистрироваться', form);
    await alert(/Аккаунт удалён|Этот email уже зарегистрирован/);
  } else if (['verify-email', 'recovery-code'].includes(path)) {
    await fill('Код подтверждения', '123456', form);
    await alert(/Неверный код|Срок действия/);
  } else if (path === 'new-password') {
    await fill('Новый пароль', 'DemoFixture9', form);
    await click('Сохранить пароль', form);
    await alert(/финансовым паролем/);
  } else {
    await fill('Телефон', '9001234567', form);
    await click('Получить код из SMS', form);
    await alert(/уже зарегистрирован|Аккаунт удалён/);
  }
}

const authActions = {
  'login': ['deleted', 'inheritance', 'error', 'network', 'login-unconfirmed', 'login-incomplete', 'google-existing'],
  'register': ['deleted', 'error'],
  'verify-email': ['invalid-code', 'expired'],
  'recovery-code': ['invalid-code', 'expired'],
  'new-password': ['financial-password'],
  'onboarding/contacts': ['phone-existing', 'deleted'],
};

export async function replayFixture(doc, route, {hasAction, stateAction} = {}) {
  const url = new URL(route, doc.URL);
  if ((!hasAction && !stateAction) || !isFixtureOrigin(url) || url.href !== doc.URL) return;
  const params = new URLSearchParams(url.search);
  if (['invitation-note-error', 'invitation-deleted'].includes(stateAction)) params.delete('intent');
  if ((stateAction ?? '') !== actionForRoute(params)) throw Error('Unexpected action for fixture route');
  const control = controls(doc);
  const {find, wait, click, check, fill, text} = control;
  const scenario = url.searchParams.get('scenario');
  const authPath = url.pathname.match(/\/auth\/(.+?)\/?$/)?.[1];
  const dialog = name => wait(selector.dialog, name);
  if (hasAction) {
    if (authActions[authPath]?.includes(scenario)) {
      await authReplay(control, scenario, authPath);
    } else if (url.searchParams.get('page') === 'checkout' && url.searchParams.get('commerceScenario') === 'payment-paid') {
      await click('Заполнить тестовой картой');
      await check('Я принимаю условия продажи');
      await click(/^Оплатить /);
      await wait(selector.heading, 'Оплата прошла');
    } else throw Error('Unknown fixture route: ' + url.pathname);
  }

  switch (stateAction) {
    case 'tree-registration-error': {
      if (!find(selector.dialog)) await click('Пригласить участника');
      const panel = await dialog();
      await check('Моя нижняя ячейка', panel);
      const registration = await dialog();
      await fill('Логин', 'retry2026', registration);
      await click('Зарегистрировать', registration);
      await text(/Не удалось зарегистрировать/, registration);
      break;
    }
    case 'review-form':
    case 'review-error': {
      const reviews = await wait('[role=tab],details[data-section=reviews] > summary', /^Отзывы/);
      if (reviews.getAttribute('aria-selected') !== 'true' && !reviews.closest('details[open]')) reviews.click();
      if (stateAction === 'review-form') {
        await click('Написать отзыв');
        await wait('textarea', /^Отзыв(?: \*)?$/);
      } else await text('Не удалось загрузить отзывы');
      break;
    }
    case 'add-error':
      await click(/В корзину/, await wait('.store-purchase-area'));
      await text('Не удалось добавить товар. Попробуйте ещё раз.');
      break;
    case 'offer-more-error':
      await click('Показать ещё');
      await text('Не удалось загрузить ещё акции');
      break;
    case 'reminder-error':
      await click('Напомнить');
      await click('Просмотреть');
      await click('Зафиксировать напоминание');
      await text('Не удалось сохранить напоминание. Попробуйте ещё раз.');
      break;
    case 'invitation-note-error':
      (await fill('Личная заметка', 'Проверить статус приглашения')).blur();
      await text(/Не удалось сохранить заметку/);
      break;
    case 'invitation-deleted':
      await wait(selector.heading, /Регистрация удалена/);
      break;
    case 'tree-slot-taken': {
      const panel = await dialog();
      await fill('Логин', 'test742', panel);
      await click('Зарегистрировать', panel);
      await text(/Это место уже занято/, panel);
      break;
    }
    case 'triangle-cart':
      await check('Строю треугольник');
      await wait('#triangle-cart-left');
      break;
    case 'triangle-statistics-error':
      await click('Статистика по всем ячейкам');
      await text(/Не удалось загрузить статистику/);
      break;
    case 'triangle-transfer-error':
    case 'triangle-switch-error':
      await click(undefined, doc, '[data-position=right] button');
      if (stateAction === 'triangle-transfer-error') {
        await click('Перевести в эту ячейку');
        await text(/Не удалось загрузить условия перевода/);
      } else {
        await click('Открыть кабинет этой ячейки');
        await text(/Не удалось перейти в ячейку/);
      }
      break;
    case 'triangle-open-error':
    case 'triangle-login-error': {
      await click(undefined, doc, '[data-position=left] button');
      await click('Открыть ячейку');
      const panel = await dialog('Открыть ячейку');
      await fill('Логин новой ячейки', 'test755', panel);
      await click('Открыть ячейку', panel);
      await text(stateAction === 'triangle-login-error' ? 'Логин занят' : 'Не удалось открыть ячейку. Повторите попытку.', panel);
      break;
    }
    case 'placement-error': {
      const group = await wait('[role=group],fieldset', 'Сторона размещения');
      await check('В правую ногу', group);
      await click('Изменить', await dialog());
      await text(/Не удалось изменить сторону/);
      break;
    }
  }
}
