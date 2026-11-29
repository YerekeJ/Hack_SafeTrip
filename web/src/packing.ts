/** Что взять с собой: список под конкретную поездку из её данных, результата расчёта и базы мест. */
import type { KbPlace } from './places';
import type { Lang, SavedTrip } from './types';

export interface PackItem { id: string; text: string; why?: string }
type L = Record<Lang, string>;
const T = (o: L, lang: Lang) => o[lang];

/** Узлы, через которые проходит маршрут (по рёбрам «a__b»), включая точки поездки. */
export function routeNodes(trip: SavedTrip): string[] {
  const out = new Set<string>(trip.input.days.flatMap((d) => d.nodes));
  for (const s of trip.result.segments) for (const e of s.edges ?? []) e.split('__').forEach((n) => out.add(n));
  return [...out];
}

export function packing(trip: SavedTrip, places: KbPlace[], lang: Lang): PackItem[] {
  const inp = trip.input, res = trip.result;
  const codes = new Set(res.factors.map((f) => f.code));
  const nodes = routeNodes(trip);
  const onRoute = places.filter((p) => p.node && nodes.includes(p.node));
  const days = Math.max(1, inp.days.length);
  const people = inp.people ?? 1;
  const temp = inp.weather.temp_c ?? 20;
  const perDay = temp > 30 ? 5 : 3;
  const needWater = perDay * people * days;
  const items: PackItem[] = [];
  const add = (id: string, text: L, why?: L) => items.push({ id, text: T(text, lang), why: why && T(why, lang) });

  add('water', {
    ru: `Вода: не меньше ${needWater} л на группу${inp.water_l != null ? ` (у вас ${inp.water_l} л)` : ''}`,
    kk: `Су: топқа кемінде ${needWater} л${inp.water_l != null ? ` (сізде ${inp.water_l} л)` : ''}`,
    en: `Water: at least ${needWater} l for the group${inp.water_l != null ? ` (you have ${inp.water_l} l)` : ''}`,
  }, {
    ru: `${perDay} л на человека в сутки${temp > 30 ? ' в жару' : ''}`,
    kk: `адамға тәулігіне ${perDay} л${temp > 30 ? ' ыстықта' : ''}`,
    en: `${perDay} l per person per day${temp > 30 ? ' in the heat' : ''}`,
  });
  if (codes.has('fuel_gap') || inp.fuel_stations.length === 0)
    add('fuel', { ru: 'Канистра с топливом', kk: 'Жанармай канистрі', en: 'A spare fuel can' },
      { ru: 'на маршруте мало заправок', kk: 'жолда бекет аз', en: 'few fuel stations on the route' });
  if (codes.has('no_coverage_long'))
    add('power', { ru: 'Пауэрбанк и заряженный телефон', kk: 'Пауэрбанк және зарядталған телефон', en: 'A power bank and a charged phone' },
      { ru: 'долго без связи: план отправьте близкому заранее', kk: 'ұзақ байланыссыз: жоспарды алдын ала жіберіңіз', en: 'long stretch without signal: send your plan in advance' });
  if (codes.has('after_sunset') || res.segments.some((s) => s.arrive_at && Number(s.arrive_at.slice(11, 13)) >= 17))
    add('light', { ru: 'Фонарик или налобный фонарь', kk: 'Шам немесе маңдай шамы', en: 'A torch or headlamp' },
      { ru: 'приедете в темноте или ближе к закату', kk: 'қараңғыда немесе күн батарда жетесіз', en: 'you arrive after or close to sunset' });
  if (codes.has('sor_wet') || codes.has('vehicle_mismatch') || onRoute.some((p) => /внедорож|грунт/i.test(p.fields.road?.ru ?? '') || /внедорож/i.test(p.fields.safety?.ru ?? '')))
    add('recovery', { ru: 'Лопата, трос и компрессор', kk: 'Күрек, арқан және компрессор', en: 'A shovel, tow rope and compressor' },
      { ru: 'грунтовки или сор: можно застрять', kk: 'топырақ жол немесе сор: батып қалуы мүмкін', en: 'dirt roads or salt flats: you may get stuck' });
  if (onRoute.some((p) => p.type === 'sacred'))
    add('modest', { ru: 'Платок или головной убор, закрытая одежда', kk: 'Орамал немесе бас киім, жабық киім', en: 'A headscarf or cap, clothes covering shoulders and knees' },
      { ru: `на маршруте святыня: ${onRoute.filter((p) => p.type === 'sacred').map((p) => p.names[lang] || p.names.ru).join(', ')}`,
        kk: `жолда киелі орын: ${onRoute.filter((p) => p.type === 'sacred').map((p) => p.names[lang] || p.names.ru).join(', ')}`,
        en: `sacred site on the route: ${onRoute.filter((p) => p.type === 'sacred').map((p) => p.names[lang] || p.names.ru).join(', ')}` });
  const paid = onRoute.filter((p) => /платн/i.test(p.fields.safety?.ru ?? ''));
  if (paid.length)
    add('fee', { ru: 'Оплата въезда в природный парк (приложение банка или наличные), сохраните чек', kk: 'Табиғи паркке кіру ақысы (банк қосымшасы немесе қолма-қол), түбіртекті сақтаңыз', en: 'Nature park entry fee (bank app or cash), keep the receipt' },
      { ru: paid.map((p) => p.names.ru).join(', '), kk: paid.map((p) => p.names.kk || p.names.ru).join(', '), en: paid.map((p) => p.names.en || p.names.ru).join(', ') });
  if (onRoute.some((p) => /обув/i.test(p.fields.safety?.ru ?? '') || /крут/i.test(p.fields.safety?.ru ?? '')))
    add('shoes', { ru: 'Устойчивая обувь', kk: 'Берік аяқ киім', en: 'Sturdy shoes' }, { ru: 'крутые спуски и склоны', kk: 'тік түсу жолдары', en: 'steep descents and slopes' });
  if (temp > 25)
    add('sun', { ru: 'Головной убор, очки, крем от солнца', kk: 'Бас киім, көзілдірік, күннен қорғайтын крем', en: 'Hat, sunglasses, sunscreen' });
  if (temp < 10)
    add('warm', { ru: 'Тёплая одежда: в степи ветрено', kk: 'Жылы киім: далада жел соғады', en: 'Warm clothes: the steppe is windy' });
  add('kit', { ru: 'Аптечка, запасное колесо, домкрат', kk: 'Дәрі қобдишасы, қосалқы дөңгелек, домкрат', en: 'First-aid kit, spare wheel, jack' });
  return items;
}
