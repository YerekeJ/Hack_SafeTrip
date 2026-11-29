/** SOS-текст по ТЗ 4.10: латиница, не длиннее 160 символов. Координаты и данные о группе в начале, обрезается описание. */
const MAP: Record<string, string> = {
  а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q',
  л: 'l', м: 'm', н: 'n', ң: 'ng', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h',
  һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
export const MAX_SOS = 160;

export function toLatin(s: string): string {
  return [...s].map((c) => {
    const m = MAP[c.toLowerCase()];
    if (m === undefined) return c;
    return c === c.toLowerCase() ? m : m.charAt(0).toUpperCase() + m.slice(1);
  }).join('').normalize('NFKD').replace(/[^A-Za-z0-9 .,:;!?+\-/()]/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface SosInput { lat: number | null; lon: number | null; people: number | null; car: string; waterL: number | null; note: string }
export type SosResult = { ok: true; text: string; truncated: boolean } | { ok: false; missing: ('coords' | 'people' | 'car' | 'water')[] };

export function buildSos(i: SosInput): SosResult {
  const missing: ('coords' | 'people' | 'car' | 'water')[] = [];
  const validCoords = i.lat !== null && i.lon !== null && Math.abs(i.lat) <= 90 && Math.abs(i.lon) <= 180;
  if (!validCoords) missing.push('coords');
  if (!i.people || i.people < 1) missing.push('people');
  if (!toLatin(i.car)) missing.push('car');
  if (i.waterL === null || i.waterL < 0) missing.push('water');
  if (missing.length) return { ok: false, missing };
  const head = `SOS ${i.lat!.toFixed(5)},${i.lon!.toFixed(5)} ppl:${i.people} car:${toLatin(i.car).slice(0, 30)} water:${i.waterL}L`;
  const note = toLatin(i.note);
  const full = note ? `${head} ${note}` : head;
  const text = full.slice(0, MAX_SOS).trim();
  return { ok: true, text, truncated: full.length > MAX_SOS };
}
