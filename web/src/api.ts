import type { AssessResult, GraphNode, Health, L10n, Profile, SavedTrip, TripInput } from './types';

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

export const fetchHealth = () => get<Health>('/api/health');
export const fetchGraph = () => get<GeoJSON>('/api/graph');
export interface GeoJSON { features: { geometry: { type: string; coordinates: number[] | number[][] }; properties: Record<string, unknown> }[] }

const PKEY = 'safetrip.profile';
export const defaultProfile: Profile = { drive: '4WD', range: '600', car: '', people: 2, vehicles: 1, contactName: '', contactPhone: '' };
export function loadProfile(): Profile {
  try { return { ...defaultProfile, ...JSON.parse(localStorage.getItem(PKEY) || '{}') }; } catch { return defaultProfile; }
}
export function saveProfile(p: Profile) {
  try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch { /* только в памяти */ }
}
export function clearAll() {
  try { ['safetrip.trips', 'safetrip.sos', PKEY].forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
}
