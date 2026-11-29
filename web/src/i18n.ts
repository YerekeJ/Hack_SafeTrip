import type { Lang, Risk } from './types';
type Dict = {
  title: string; demo: string; level: Record<Risk, string>; why: string; todo: string; route: string;
  km: string; min: string; day: string; segment: string; missing: string; changes: string; fuelNote: string;
  dataDate: string; noDate: string; none: string;
  factors: Record<string, string>; mitigations: Record<string, string>; evidence: Record<string, string>;
};
export const dict: Record<Lang, Dict> = {
  ru: {
    title: 'Проверка поездки', demo: 'Учебный пример',
    level: { red: 'Высокий риск', yellow: 'Есть риски', green: 'Факторов риска не найдено', insufficient_data: 'Недостаточно данных' },
    why: 'Почему', todo: 'Что сделать', route: 'Маршрут', km: 'км', min: 'мин', day: 'День', segment: 'участок',
    missing: 'Заполните поле', changes: 'Фактическая обстановка на маршруте может измениться.',
    fuelNote: 'Запас хода рассчитан приблизительно.', dataDate: 'Дата данных', noDate: 'не указана (учебные данные)', none: 'Предупреждений нет.',
    factors: { fuel_gap: 'Может не хватить топлива' }, mitigations: { fuel_at_start: 'Пополните запас топлива до выезда.' },
    evidence: { distance_km: 'Без заправки', available_range_km: 'Запас хода' },
  },
  kk: {
    title: 'Сапарды тексеру', demo: 'Оқу мысалы',
    level: { red: 'Қауіп жоғары', yellow: 'Қауіп бар', green: 'Қауіп факторлары табылмады', insufficient_data: 'Дерек жеткіліксіз' },
    why: 'Себебі', todo: 'Не істеу керек', route: 'Маршрут', km: 'км', min: 'мин', day: 'Күн', segment: 'бөлік',
    missing: 'Мына өрісті толтырыңыз', changes: 'Жолдағы нақты жағдай өзгеруі мүмкін.',
    fuelNote: 'Жүріс қоры шамамен есептелген.', dataDate: 'Дерек күні', noDate: 'көрсетілмеген (оқу деректері)', none: 'Ескертулер жоқ.',
    factors: { fuel_gap: 'Жанармай жетпеуі мүмкін' }, mitigations: { fuel_at_start: 'Жолға шығар алдында жанармай қорын толықтырыңыз.' },
    evidence: { distance_km: 'Жанармай құюсыз', available_range_km: 'Жүріс қоры' },
  },
  en: {
    title: 'Trip check', demo: 'Training example',
    level: { red: 'High risk', yellow: 'Some risks', green: 'No risk factors found', insufficient_data: 'Not enough data' },
    why: 'Why', todo: 'What to do', route: 'Route', km: 'km', min: 'min', day: 'Day', segment: 'segment',
    missing: 'Fill in the field', changes: 'Actual conditions on the route may change.',
    fuelNote: 'Driving range is an approximation.', dataDate: 'Data date', noDate: 'not set (training data)', none: 'No warnings.',
    factors: { fuel_gap: 'You may run out of fuel' }, mitigations: { fuel_at_start: 'Refuel before departure.' },
    evidence: { distance_km: 'Without a fuel station', available_range_km: 'Available range' },
  },
};
