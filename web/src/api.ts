import type { AssessResult, GraphNode, L10n, SavedTrip, TripInput } from './types';

async function get<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
export const fetchNodes = () => get<GraphNode[]>('/api/nodes');
export const fetchMitigations = () => get<Record<string, L10n>>('/api/mitigations');
export async function assess(trip: TripInput): Promise<AssessResult> {
  const r = await fetch('/api/assess', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(trip) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || String(r.status));
  return data;
}

const KEY = 'safetrip.trips';
export function loadTrips(): SavedTrip[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function saveTrip(t: SavedTrip) {
  const all = [t, ...loadTrips().filter((x) => x.id !== t.id)].slice(0, 50);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* хранилище недоступно: поездка живёт до перезагрузки */ }
  return all;
}
export function deleteTrip(id: string) {
  const all = loadTrips().filter((x) => x.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* ignore */ }
  return all;
}
