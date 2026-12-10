export function stateAction(q){
 if(q.get('treeScenario')==='registration-error')return 'tree-registration-error';
 if(q.get('marketState')==='reviews-eligible'&&!q.has('productStage'))return 'review-form';
 if(q.get('marketState')==='reviews-error'&&!q.has('productStage'))return 'review-error';
 if(q.get('marketState')==='add-error'&&!q.has('productStage'))return 'add-error';
 if(q.get('offersScenario')==='more-error')return 'offer-more-error';
 if(q.get('invitationsScenario')==='action-error'&&q.get('intent')==='irina_demo')return 'reminder-error';
 if(q.get('invitationsScenario')==='action-error')return 'invitation-note-error';
 if(q.get('invitationsScenario')==='deleted'&&!q.get('intent'))return 'invitation-deleted';
 if(q.get('treeScenario')==='save-error')return 'placement-error';
 if(q.get('treeScenario')==='slot-taken')return 'tree-slot-taken';
 const triangle=q.get('triangleScenario');
 if(q.get('page')==='cart'&&triangle==='no-triangle-free'&&!q.has('cartStage'))return 'triangle-cart';
 if(['switch-error','open-error','login-error','transfer-error','statistics-error'].includes(triangle))return 'triangle-'+triangle;
 return '';
}

export function prepareStateAction(query,action){
 if(action==='reminder-error')query.set('inviteReview','1');
 if(['invitation-note-error','invitation-deleted'].includes(action))query.set('intent','irina_demo');
 if(action==='tree-slot-taken')query.set('intent','register-extra');
}
export const actionLabels={
  "tree-registration-error": "В форме приглашения выберите «Моя нижняя ячейка», введите логин и подтвердите регистрацию.",
  "review-form": "Откройте вкладку «Отзывы» и нажмите «Написать отзыв».",
  "review-error": "Откройте вкладку «Отзывы».",
  "add-error": "Нажмите «В корзину» в карточке товара.",
  "offer-more-error": "Нажмите «Показать ещё».",
  "reminder-error": "Нажмите «Напомнить», «Просмотреть» и «Зафиксировать напоминание».",
  "invitation-note-error": "Измените личную заметку и выйдите из поля.",
  "invitation-deleted": "Откройте приглашение irina_demo.",
  "tree-slot-taken": "Введите логин и нажмите «Зарегистрировать».",
  "placement-error": "Выберите правую ногу и подтвердите изменение.",
  "triangle-cart": "Включите «Строю треугольник».",
  "triangle-switch-error": "Выберите правую ячейку и откройте её кабинет.",
  "triangle-open-error": "Выберите левое место, введите логин новой ячейки и подтвердите.",
  "triangle-login-error": "Выберите левое место и откройте ячейку с логином test755.",
  "triangle-transfer-error": "Выберите правую ячейку и нажмите «Перевести в эту ячейку».",
  "triangle-statistics-error": "Откройте статистику по всем ячейкам."
};
