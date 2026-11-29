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
    factors: {"fuel_gap": "Может не хватить топлива", "no_coverage_long": "Долго без мобильной связи", "sor_wet": "Мокрый сор после дождя", "after_sunset": "Приезд в темноте", "heat_water": "Жара и мало воды", "single_vehicle_offroad": "Одна машина на бездорожье без связи", "vehicle_mismatch": "Нужен полный привод", "long_drive": "Слишком долго за рулём", "wind_dust": "Сильный ветер на открытом участке", "cliff_camp": "Стоянка у обрыва", "permit_required": "Нужен пропуск", "sacred_site_rules": "Святыня: правила посещения"}, mitigations: {},
    evidence: {"distance_km": "Расстояние", "available_range_km": "Запас хода", "drive_min": "В пути", "rain_72h_mm": "Осадки за 72 ч", "limit_mm": "Порог", "arrival": "Прибытие", "sunset": "Закат", "sunrise": "Восход", "temp_c": "Температура", "water_l_per_person_day": "Воды на человека в сутки", "limit_l": "Нужно не меньше", "vehicles": "Машин", "drive": "Привод", "limit_min": "Порог", "gust_m_s": "Порывы ветра", "limit_m_s": "Порог", "cliff_distance_m": "До обрыва", "limit_m": "Нужно не меньше", "place": "Место"},
  },
  kk: {
    title: 'Сапарды тексеру', demo: 'Оқу мысалы',
    level: { red: 'Қауіп жоғары', yellow: 'Қауіп бар', green: 'Қауіп факторлары табылмады', insufficient_data: 'Дерек жеткіліксіз' },
    why: 'Себебі', todo: 'Не істеу керек', route: 'Маршрут', km: 'км', min: 'мин', day: 'Күн', segment: 'бөлік',
    missing: 'Мына өрісті толтырыңыз', changes: 'Жолдағы нақты жағдай өзгеруі мүмкін.',
    fuelNote: 'Жүріс қоры шамамен есептелген.', dataDate: 'Дерек күні', noDate: 'көрсетілмеген (оқу деректері)', none: 'Ескертулер жоқ.',
    factors: {"fuel_gap": "Жанармай жетпеуі мүмкін", "no_coverage_long": "Ұзақ уақыт байланыссыз", "sor_wet": "Жаңбырдан кейінгі дымқыл сор", "after_sunset": "Қараңғыда жету", "heat_water": "Ыстық және су аз", "single_vehicle_offroad": "Байланыссыз жолсыз жерде бір көлік", "vehicle_mismatch": "Толық жетек керек", "long_drive": "Рөлде тым ұзақ", "wind_dust": "Ашық жерде қатты жел", "cliff_camp": "Жар жанындағы тұрақ", "permit_required": "Рұқсат керек", "sacred_site_rules": "Киелі орын: бару ережелері"}, mitigations: {},
    evidence: {"distance_km": "Қашықтық", "available_range_km": "Жүріс қоры", "drive_min": "Жолда", "rain_72h_mm": "72 сағаттағы жауын", "limit_mm": "Шек", "arrival": "Жету", "sunset": "Күн батуы", "sunrise": "Күн шығуы", "temp_c": "Температура", "water_l_per_person_day": "Адамға тәулігіне су", "limit_l": "Кемінде", "vehicles": "Көлік саны", "drive": "Жетек", "limit_min": "Шек", "gust_m_s": "Жел екпіні", "limit_m_s": "Шек", "cliff_distance_m": "Жарға дейін", "limit_m": "Кемінде", "place": "Орын"},
  },
  en: {
    title: 'Trip check', demo: 'Training example',
    level: { red: 'High risk', yellow: 'Some risks', green: 'No risk factors found', insufficient_data: 'Not enough data' },
    why: 'Why', todo: 'What to do', route: 'Route', km: 'km', min: 'min', day: 'Day', segment: 'segment',
    missing: 'Fill in the field', changes: 'Actual conditions on the route may change.',
    fuelNote: 'Driving range is an approximation.', dataDate: 'Data date', noDate: 'not set (training data)', none: 'No warnings.',
    factors: {"fuel_gap": "You may run out of fuel", "no_coverage_long": "Long stretch without coverage", "sor_wet": "Wet salt flat after rain", "after_sunset": "Arrival after dark", "heat_water": "Heat and too little water", "single_vehicle_offroad": "Single vehicle off-road without coverage", "vehicle_mismatch": "4WD required", "long_drive": "Too long behind the wheel", "wind_dust": "Strong wind on open ground", "cliff_camp": "Camp near a cliff", "permit_required": "Permit required", "sacred_site_rules": "Sacred site: visiting rules"}, mitigations: {},
    evidence: {"distance_km": "Distance", "available_range_km": "Available range", "drive_min": "Driving", "rain_72h_mm": "Rain in 72 h", "limit_mm": "Threshold", "arrival": "Arrival", "sunset": "Sunset", "sunrise": "Sunrise", "temp_c": "Temperature", "water_l_per_person_day": "Water per person per day", "limit_l": "At least", "vehicles": "Vehicles", "drive": "Drive", "limit_min": "Threshold", "gust_m_s": "Wind gusts", "limit_m_s": "Threshold", "cliff_distance_m": "To the cliff", "limit_m": "At least", "place": "Place"},
  },
};
