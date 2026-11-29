export type Lang = 'ru' | 'kk' | 'en';
export type Risk = 'red' | 'yellow' | 'green' | 'insufficient_data';
export type L10n = Record<Lang, string>;
export interface Factor { code: string; segment: string; day: number; evidence: Record<string, number | string> }
export interface AssessResult {
  trip_id: string;
  risk: Risk;
  segments: { id: string; distance_km: number; drive_min: number; edges?: string[]; arrive_at?: string }[];
  factors: Factor[];
  mitigations: { code: string; param?: number }[];
  summary_ru?: string; summary_kk?: string; summary_en?: string;
  /** Предложение (в ТЗ имя поля не задано): недостающие поля при insufficient_data */
  missing?: string[];
}
export interface GraphNode { id: string; name: L10n | null; type: string | null; coords?: [number, number] | null }
export interface TripInput {
  trip_id: string;
  days: { day: number; nodes: string[]; start_at: string; stops?: { node: string; duration_min: number }[] }[];
  vehicle: { drive: string; full_range_km: number | null; fuel_fraction: number | null };
  vehicles: number | null; people: number | null; water_l: number | null;
  weather: { temp_c: number | null; gust_m_s: number | null; rain_72h_mm: number | null };
  fuel_stations: string[]; sacred_points: string[]; node_types: Record<string, string>;
}
export interface SavedTrip { id: string; created: string; title: L10n; input: TripInput; result: AssessResult }
export interface Profile {
  drive: '4WD' | '2WD'; range: string; car: string; people: number; vehicles: number;
  contactName: string; contactPhone: string;
}
export interface Health { ok: boolean; graph: string; nodes: number; edges: number; updated?: string | null; note?: string | null }
