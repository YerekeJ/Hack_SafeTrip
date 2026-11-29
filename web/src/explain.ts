/** Человеческие формулировки результатов расчёта: одна короткая фраза на фактор, числа только из расчёта. */
import type { Factor, Lang, Risk } from './types';

const U = {
  ru: { h: 'ч', m: 'мин', km: 'км' },
  kk: { h: 'сағ', m: 'мин', km: 'км' },
  en: { h: 'h', m: 'min', km: 'km' },
};
export function dur(min: number, lang: Lang) {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? `${h} ${U[lang].h}${m ? ` ${m} ${U[lang].m}` : ''}` : `${m} ${U[lang].m}`;
}
export const hhmm = (iso: string) => iso.slice(11, 16);
export const km = (v: number, lang: Lang) => `${Math.round(v)} ${U[lang].km}`;

type Fn = (e: Record<string, number | string>, lang: Lang) => string;
const n = (v: number | string) => Number(v);

export const factorText: Record<string, Record<Lang, Fn>> = {
  fuel_gap: {
    ru: (e) => `${km(n(e.distance_km), 'ru')} без заправки, а топлива хватит примерно на ${km(n(e.available_range_km), 'ru')}.`,
    kk: (e) => `${km(n(e.distance_km), 'kk')} жанармай бекетсіз, ал жанармай шамамен ${km(n(e.available_range_km), 'kk')} жетеді.`,
    en: (e) => `${km(n(e.distance_km), 'en')} with no fuel stop, but your fuel lasts about ${km(n(e.available_range_km), 'en')}.`,
  },
  no_coverage_long: {
    ru: (e) => `${km(n(e.distance_km), 'ru')} (${dur(n(e.drive_min), 'ru')}) без мобильной связи.`,
    kk: (e) => `${km(n(e.distance_km), 'kk')} (${dur(n(e.drive_min), 'kk')}) ұялы байланыссыз.`,
    en: (e) => `${km(n(e.distance_km), 'en')} (${dur(n(e.drive_min), 'en')}) without mobile signal.`,
  },
  sor_wet: {
    ru: (e) => `За 3 дня выпало ${e.rain_72h_mm} мм осадков: сор может быть вязким.`,
    kk: (e) => `3 күнде ${e.rain_72h_mm} мм жауын жауды: сор батпақ болуы мүмкін.`,
    en: (e) => `${e.rain_72h_mm} mm of rain in 3 days: the salt flat may be soft.`,
  },
  after_sunset: {
    ru: (e) => `Приедете в ${hhmm(String(e.arrival))}, а солнце сядет в ${hhmm(String(e.sunset))}.`,
    kk: (e) => `${hhmm(String(e.arrival))}-де жетесіз, ал күн ${hhmm(String(e.sunset))}-де батады.`,
    en: (e) => `You arrive at ${hhmm(String(e.arrival))}, sunset is at ${hhmm(String(e.sunset))}.`,
  },
  heat_water: {
    ru: (e) => `Жара ${e.temp_c} °C, а воды ${e.water_l_per_person_day} л на человека в сутки. Нужно не меньше 5 л.`,
    kk: (e) => `Ыстық ${e.temp_c} °C, ал су адамға тәулігіне ${e.water_l_per_person_day} л. Кемінде 5 л керек.`,
    en: (e) => `${e.temp_c} °C heat and ${e.water_l_per_person_day} l of water per person per day. You need at least 5 l.`,
  },
  single_vehicle_offroad: {
    ru: () => 'Бездорожье без связи, а машина одна: помочь будет некому.',
    kk: () => 'Байланыссыз жолсыз жер, ал көлік біреу: көмектесетін ешкім болмайды.',
    en: () => 'Off-road with no signal and only one vehicle: nobody can help.',
  },
  vehicle_mismatch: {
    ru: () => 'Этот участок проходим только на полном приводе.',
    kk: () => 'Бұл бөліктен тек толық жетекті көлік өтеді.',
    en: () => 'This stretch is passable only with 4WD.',
  },
  long_drive: {
    ru: (e) => `${dur(n(e.drive_min), 'ru')} за рулём за день. Безопасно не больше 8 ч.`,
    kk: (e) => `Бір күнде ${dur(n(e.drive_min), 'kk')} рөлде. Қауіпсіз шегі 8 сағ.`,
    en: (e) => `${dur(n(e.drive_min), 'en')} of driving in one day. The safe limit is 8 h.`,
  },
  wind_dust: {
    ru: (e) => `Порывы ветра до ${e.gust_m_s} м/с на открытой местности.`,
    kk: (e) => `Ашық жерде жел екпіні ${e.gust_m_s} м/с дейін.`,
    en: (e) => `Wind gusts up to ${e.gust_m_s} m/s on open ground.`,
  },
  cliff_camp: {
    ru: (e) => `Стоянка в ${e.cliff_distance_m} м от края обрыва.`,
    kk: (e) => `Тұрақ жар жиегінен ${e.cliff_distance_m} м жерде.`,
    en: (e) => `The camp is ${e.cliff_distance_m} m from a cliff edge.`,
  },
  permit_required: {
    ru: () => 'Для въезда в эту зону нужен пропуск.',
    kk: () => 'Бұл аймаққа кіру үшін рұқсат керек.',
    en: () => 'You need a permit to enter this zone.',
  },
  sacred_site_rules: {
    ru: () => 'По пути святыня. Узнайте правила посещения заранее.',
    kk: () => 'Жолда киелі орын бар. Бару ережелерін алдын ала біліңіз.',
    en: () => 'A sacred site is on the way. Learn its visiting rules in advance.',
  },
};

export function explain(f: Factor, lang: Lang) {
  try { return factorText[f.code]?.[lang](f.evidence, lang) ?? ''; } catch { return ''; }
}

export const verdict: Record<Risk, Record<Lang, string>> = {
  red: { ru: 'Так ехать опасно. Сначала выполните шаги ниже.', kk: 'Бұлай бару қауіпті. Алдымен төмендегі қадамдарды орындаңыз.', en: 'Driving like this is dangerous. Do the steps below first.' },
  yellow: { ru: 'Ехать можно, если учесть риски ниже.', kk: 'Төмендегі қауіптерді ескерсеңіз, баруға болады.', en: 'You can go if you account for the risks below.' },
  green: { ru: 'Серьёзных рисков не нашли. Счастливого пути.', kk: 'Елеулі қауіп табылмады. Жолыңыз болсын.', en: 'No serious risks found. Have a good trip.' },
  insufficient_data: { ru: 'Не хватает данных, чтобы оценить поездку.', kk: 'Сапарды бағалауға дерек жеткіліксіз.', en: 'Not enough data to assess the trip.' },
};

/** Самые опасные факторы идут первыми. */
const ORDER = ['vehicle_mismatch', 'sor_wet', 'fuel_gap', 'single_vehicle_offroad', 'no_coverage_long', 'heat_water', 'after_sunset',
  'long_drive', 'wind_dust', 'cliff_camp', 'permit_required', 'sacred_site_rules'];
export const byDanger = (a: Factor, b: Factor) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code);
