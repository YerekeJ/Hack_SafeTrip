/** План для близкого: контрольное время, текст сообщения, активная поездка и отметка «Я на связи». */
import type { GraphNode, Lang, Profile, SavedTrip } from './types';

export interface ActivePlan { tripId: string; title: string; deadline: string; phone: string; name: string; sentAt: string; lastCheckIn?: string }
const KEY = 'safetrip.plan';

export function loadPlan(): ActivePlan | null {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
export function savePlan(p: ActivePlan | null) {
  try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch { /* только в памяти */ }
}

/** Контрольное время: последнее прибытие + 2 часа, вверх до получаса. */
export function suggestDeadline(trip: SavedTrip): string {
  const last = [...trip.result.segments].reverse().find((s) => s.arrive_at)?.arrive_at;
  const base = last ? new Date(last).getTime() : new Date(trip.input.days[0].start_at).getTime() + 8 * 3600e3;
  const t = base + 2 * 3600e3;
  const half = 30 * 60e3;
  const local = new Date(Math.ceil(t / half) * half + 5 * 3600e3).toISOString();
  return local.slice(0, 16); // для input datetime-local, время Актау
}
const fmt = (local: string) => `${local.slice(8, 10)}.${local.slice(5, 7)} ${local.slice(11, 16)}`;

export function planMessage(trip: SavedTrip, profile: Profile, deadline: string, nodes: GraphNode[], lang: Lang): string {
  const nm = (id: string) => nodes.find((n) => n.id === id)?.name?.[lang] ?? id;
  const start = trip.input.days[0].start_at;
  const car = profile.car || trip.input.vehicle.drive;
  const KM = { ru: 'км', kk: 'км', en: 'km' }[lang];
  const BACK = { ru: 'и обратно', kk: 'және кері', en: 'and back' }[lang];
  const nocov = trip.result.factors.filter((f) => f.code === 'no_coverage_long').map((f) => {
    const [a, b] = f.segment.split('-');
    const stretch = a === b ? `${nm(a)} — ${nm(trip.input.days[0].nodes[1])} ${BACK}` : `${nm(a)} — ${nm(b)}`;
    return `${stretch} (~${Math.round(Number(f.evidence.distance_km))} ${KM})`;
  });
  const T = {
    ru: `SafeTrip. Еду: ${trip.title.ru}. Выезд ${fmt(start)}. Вернусь и выйду на связь до ${fmt(deadline)}. Машина: ${car}, нас ${trip.input.people}.${nocov.length ? ` Без связи: ${nocov.join(', ')}.` : ''} Если я не выйду на связь до ${fmt(deadline)}, позвони 112 и передай это сообщение.`,
    kk: `SafeTrip. Барамын: ${trip.title.kk}. Шығу ${fmt(start)}. ${fmt(deadline)} дейін қайтып, хабарласамын. Көлік: ${car}, бізде ${trip.input.people} адам.${nocov.length ? ` Байланыссыз: ${nocov.join(', ')}.` : ''} Егер ${fmt(deadline)} дейін хабарласпасам, 112-ге қоңырау шалып, осы хабарламаны айт.`,
    en: `SafeTrip. Trip: ${trip.title.en}. Leaving ${fmt(start)}. I will be back in touch by ${fmt(deadline)}. Car: ${car}, ${trip.input.people} people.${nocov.length ? ` No signal: ${nocov.join(', ')}.` : ''} If I am not in touch by ${fmt(deadline)}, call 112 and pass on this message.`,
  };
  return T[lang];
}
export const okMessage: Record<Lang, (t: string) => string> = {
  ru: (t) => `SafeTrip: я на связи, всё хорошо. Поездка: ${t}.`,
  kk: (t) => `SafeTrip: байланыстамын, бәрі жақсы. Сапар: ${t}.`,
  en: (t) => `SafeTrip: I am in touch, all good. Trip: ${t}.`,
};
export const smsHref = (phone: string, body: string) => `sms:${phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body)}`;
