const media = import.meta.glob('../assets/library-video/*.{jpg,mp4}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const videos = [
  ['business-center', 337, 'Бизнес-центр', 'Навигация по Бизнес-центру', 'Где найти разделы кабинета, уведомления и настройки профиля.', '0:31'],
  ['profile', 339, 'Бизнес-центр', 'Как изменить личные данные', 'Как открыть форму запроса в профиле и заполнить новые данные.', '0:26'],
  ['invitations', 342, 'Команда', 'Личные приглашения', 'Как проверить статусы приглашённых и кому требуется внимание.', '0:34'],
  ['finances', 343, 'Финансы', 'Баланс и начисления', 'Где увидеть доступный баланс, начисления и ожидаемые поступления.', '0:31'],
].map(([id, source, category, title, description, duration]) => ({
  id, category, title, description, duration,
  type: 'Обучение',
  versions: [{ language: 'Русский', src: media[`../assets/library-video/TES-${source}.mp4`] }],
  poster: media[`../assets/library-video/TES-${source}.jpg`],
}));
