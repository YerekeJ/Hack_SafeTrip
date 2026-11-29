import type { Lang } from './types';
export type Page = 'home' | 'map' | 'create' | 'trips' | 'profile' | 'assistant' | 'sos' | 'risk';
const ru = {
  search: 'Куда едем?', places: 'Куда поехать', fromAktau: 'от Актау', all: 'Все', notFound: 'Такого места пока нет. Проверьте название.', close: 'Закрыть', source: 'Источник', kinds: { all: 'Все', nature: 'Природа', sacred: 'Святыни', museum: 'История', settlement: 'Посёлки' }, hasWarn: 'Есть предупреждения', collected: 'собрано', onlyRu: 'Перевод этой записи пока готовится.', cov: { none: 'Нет связи', partial: 'Связь частично', good: 'Есть связь', unknown: 'Связь: нет данных' }, f: { coverage: 'Связь', safety: 'Безопасность', rules: 'Правила посещения', road: 'Дорога', hours: 'Часы работы', services: 'Что есть' },
  home: 'Главная', map: 'Карта', create: 'Создать', trips: 'Мои поездки', profile: 'Профиль', assistant: 'ИИ-помощник', sos: 'SOS', risk: 'Проверка поездки',
  hero: 'Проверьте маршрут до выезда', heroSub: 'Топливо, связь, закат и дорога', newTrip: 'Создать поездку',
  myTrip: 'Ближайшая поездка', sample: 'Учебный пример', details: 'Причина и что сделать',
  before: 'Перед выездом', tips: ['Заправьте полный бак', 'Возьмите запас воды', 'Сообщите близким, когда вернётесь'],
  online: 'Есть сеть', offline: 'Нет сети', soon: 'Этот раздел сделаем следующим.', back: 'На главную', sosHint: 'Подготовить сообщение о помощи', call: 'Позвонить 112',
};
type T = typeof ru;
export const ui: Record<Lang, T> = {
  ru,
  kk: {
    search: 'Қайда барамыз?', places: 'Қайда баруға болады', fromAktau: 'Ақтаудан', all: 'Барлығы', notFound: 'Мұндай орын әзірге жоқ. Атауын тексеріңіз.', close: 'Жабу', source: 'Дереккөз', kinds: { all: 'Барлығы', nature: 'Табиғат', sacred: 'Киелі орындар', museum: 'Тарих', settlement: 'Елді мекендер' }, hasWarn: 'Ескертулер бар', collected: 'жиналды', onlyRu: 'Бұл жазбаның аудармасы дайындалуда, мәтін орыс тілінде.', cov: { none: 'Байланыс жоқ', partial: 'Байланыс ішінара', good: 'Байланыс бар', unknown: 'Байланыс: дерек жоқ' }, f: { coverage: 'Байланыс', safety: 'Қауіпсіздік', rules: 'Бару ережелері', road: 'Жол', hours: 'Жұмыс уақыты', services: 'Не бар' },
    home: 'Басты бет', map: 'Карта', create: 'Құру', trips: 'Сапарларым', profile: 'Профиль', assistant: 'ЖИ көмекші', sos: 'SOS', risk: 'Сапарды тексеру',
    hero: 'Жолға шығар алдында маршрутты тексеріңіз', heroSub: 'Жанармай, байланыс, күн батуы және жол', newTrip: 'Сапар құру',
    myTrip: 'Жақын сапар', sample: 'Оқу мысалы', details: 'Себебі және не істеу керек',
    before: 'Жолға шығар алдында', tips: ['Бакты толтырыңыз', 'Су қорын алыңыз', 'Қайтатын уақытыңызды жақындарыңызға айтыңыз'],
    online: 'Желі бар', offline: 'Желі жоқ', soon: 'Бұл бөлімді келесі кезекте жасаймыз.', back: 'Басты бетке', sosHint: 'Көмек хабарламасын дайындау', call: '112-ге қоңырау шалу',
  },
  en: {
    search: 'Where to?', places: 'Places to go', fromAktau: 'from Aktau', all: 'See all', notFound: 'No such place yet. Check the spelling.', close: 'Close', source: 'Source', kinds: { all: 'All', nature: 'Nature', sacred: 'Sacred', museum: 'History', settlement: 'Towns' }, hasWarn: 'Has warnings', collected: 'collected', onlyRu: 'A translation of this entry is in progress; the text is in Russian.', cov: { none: 'No signal', partial: 'Partial signal', good: 'Signal', unknown: 'Signal: no data' }, f: { coverage: 'Mobile signal', safety: 'Safety', rules: 'Visiting rules', road: 'Road', hours: 'Opening hours', services: 'Services' },
    home: 'Home', map: 'Map', create: 'Create', trips: 'My trips', profile: 'Profile', assistant: 'AI assistant', sos: 'SOS', risk: 'Trip check',
    hero: 'Check your route before you leave', heroSub: 'Fuel, coverage, sunset and road', newTrip: 'Create a trip',
    myTrip: 'Next trip', sample: 'Training example', details: 'Reason and what to do',
    before: 'Before you leave', tips: ['Fill the tank', 'Take enough water', 'Tell someone when you will be back'],
    online: 'Online', offline: 'Offline', soon: 'We will build this section next.', back: 'Back to home', sosHint: 'Prepare a help message', call: 'Call 112',
  },
};
