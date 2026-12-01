export const calendarScenarios = {ready:'Готово', loading:'Загрузка', partial:'Часть событий не загружена', empty:'Нет событий', error:'Ошибка загрузки'};
export const offersScenarios = {
 ready:'Обычный список', loading:'Загрузка', error:'Ошибка загрузки', empty:'Нет акций',
 unavailable:'Все акции недоступны', eligible:'Условия выполнены', 'no-cover':'Без баннера',
 'russian-only':'Перевод отсутствует', 'more-error':'Ошибка дозагрузки архива',
 'all-read':'Все просмотрены', 'many-new':'Больше девяти новых'
};
export const newsScenarios = {
 ready:'Новости', loading:'Загрузка', error:'Ошибка загрузки', empty:'Нет публикаций', single:'Одна публикация',
 'more-error':'Ошибка следующей страницы', 'read-error':'Ошибка отметки о прочтении',
 'no-cover':'Без обложки', 'all-read':'Всё прочитано', 'russian-only':'Только на русском'
};

export const ordersScenarios = {ready:'Готово', empty:'Пусто', single:'Один заказ', many:'Много заказов', long:'Длинные данные', loading:'Загрузка', error:'Ошибка загрузки', 'action-error':'Ошибка действия'};
export const invitationsScenarios = {ready:'Готово', empty:'Пусто', single:'Один', many:'Много', long:'Длинные данные', loading:'Загрузка', error:'Ошибка', calculating:'Идёт расчёт', deleted:'Регистрация удалена', 'action-error':'Ошибка действия'};
export const participantsScenarios = {ready:'Готово', empty:'Пусто', single:'Один участник', long:'Длинные данные', loading:'Загрузка', error:'Ошибка'};
export const treeScenarios = {
 ready:'Готово', empty:'Пустая структура', single:'Один участник', loading:'Загрузка', error:'Ошибка загрузки', denied:'Нет доступа',
 calculating:'Идёт расчёт', 'save-error':'Ошибка сохранения', 'registration-error':'Ошибка регистрации',
 'extra-slots':'Свободные свои ячейки', 'slot-taken':'Место уже заняли', 'own-cells':'Три свои ячейки'
};
export const profileScenarios = {ready:'Готово', empty:'Реквизиты и преемник не указаны', filled:'Реквизиты и преемник заполнены', loading:'Загрузка', error:'Ошибка загрузки'};
export const overviewScenarios = {ready:'Готово', loading:'Загрузка', 'profile-error':'Ошибка профиля', 'sponsor-error':'Ошибка спонсора'};

export function readCabinetScenario(param, scenarios) {
 const value = new URLSearchParams(location.search).get(param);
 return Object.hasOwn(scenarios, value) ? value : 'ready';
}
