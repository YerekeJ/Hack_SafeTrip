export type Lang = 'ru' | 'kk' | 'en';
export type Risk = 'red' | 'yellow' | 'green' | 'insufficient_data';
export interface AssessResult {
  trip_id: string;
  risk: Risk;
  segments: { id: string; distance_km: number; drive_min: number }[];
  factors: { code: string; segment: string; day: number; evidence: Record<string, number | string> }[];
  mitigations: { code: string }[];
  summary_ru?: string; summary_kk?: string; summary_en?: string;
  /** Предложение (в ТЗ имя поля не задано): недостающие поля при insufficient_data */
  missing?: string[];
}
