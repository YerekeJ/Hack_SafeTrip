import type { Lang } from './types';

/** Запись базы мест data/kb/places.jsonl (ТЗ 5, 6.1). */
export interface KbPlace {
  id: string;
  names: { ru: string; kk?: string; en?: string; aliases?: string[] };
  coordinates: [number, number] | null;
  type: 'sacred' | 'nature' | 'settlement' | 'fuel' | 'water' | 'medical' | 'emergency' | 'museum';
  node?: string;
  district?: string | null;
  coverage_level?: 'none' | 'partial' | 'good' | 'unknown';
  distance_km?: number | null;
  date: string;
  sources: { url: string; title?: string; date?: string; fields?: string[] }[];
  fields: Record<string, Partial<Record<Lang, string>>>;
  translated?: Partial<Record<Lang, string>>;
}

export const placeName = (p: KbPlace, lang: Lang) => p.names[lang] || p.names.ru;
export const field = (p: KbPlace, f: string, lang: Lang) => p.fields[f]?.[lang] || '';
/** Текст на нужном языке, иначе русский оригинал с пометкой. */
export const fieldOrRu = (p: KbPlace, f: string, lang: Lang) => {
  const own = p.fields[f]?.[lang];
  if (own) return { text: own, fallback: false };
  const ru = p.fields[f]?.ru || '';
  return { text: ru, fallback: !!ru && lang !== 'ru' };
};
/** Общие правила для святынь без собственных правил (по публикациям о подземных мечетях Мангистау). */
export const GENERAL_RULES: Record<Lang, string> = {
  ru: 'Отдельных правил для этого места не нашли. Общие для святынь Мангистау: покройте голову, закройте плечи и колени, говорите тихо, особенно во время молитвы. Перед входом в мечеть могут попросить снять обувь. Внутри подземных мечетей обычно не фотографируют.',
  kk: 'Бұл орынға арналған жеке ережелер табылмады. Маңғыстаудың киелі орындарына ортақ ережелер: басыңызды жабыңыз, иық пен тізені жабыңыз, әсіресе намаз кезінде ақырын сөйлеңіз. Мешітке кірерде аяқ киімді шешуді сұрауы мүмкін. Жерасты мешіттерінің ішінде әдетте суретке түсірмейді.',
  en: 'No rules specific to this site were found. General rules for Mangystau sacred sites: cover your head, shoulders and knees, and keep quiet, especially during prayer. You may be asked to take off your shoes before entering a mosque. Photography is usually not allowed inside underground mosques.',
};
export const GENERAL_RULES_SOURCE = 'https://www.weproject.media/articles/detail/svyashchennye-podzemnye-mecheti-mangistau-marshrut-istoriya-i-pravila-poseshcheniya/?amp=y';

export async function fetchPlaces(): Promise<KbPlace[]> {
  const r = await fetch('/api/places');
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[-\s'’]/g, '').replace(/[ұү]/g, 'у').replace(/қ/g, 'к').replace(/ғ/g, 'г').replace(/[әа]/g, 'а').replace(/ө/g, 'о')
  .replace(/[іи]/g, 'и').replace(/й/g, 'и').replace(/ң/g, 'н').replace(/һ/g, 'х').replace(/ы/g, 'и');
const LAT: Record<string, string> = { zh: 'ж', sh: 'ш', ch: 'ч', j: 'ж', y: 'и', q: 'к', a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', e: 'е', z: 'з', i: 'и', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', u: 'у', f: 'ф', h: 'х', c: 'к', x: 'кс', w: 'у' };
const cyr = (s: string) => s.replace(/zh|sh|ch|[a-z]/g, (m) => LAT[m] ?? m);

/** Поиск, устойчивый к раскладке и транслиту: «Бозжира», «Bozjyra», «бозжыра» находят одно место. */
export function matches(p: KbPlace, q: string) {
  if (!q.trim()) return true;
  const needle = norm(cyr(norm(q)));
  return [p.names.ru, p.names.kk, p.names.en, ...(p.names.aliases ?? [])].filter(Boolean)
    .some((n) => norm(cyr(norm(n!))).includes(needle));
}
