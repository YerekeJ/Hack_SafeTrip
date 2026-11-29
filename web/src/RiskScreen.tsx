import { dict } from './i18n';
import type { AssessResult, GraphNode, L10n, Lang } from './types';

const icon = { red: '⛔', yellow: '⚠️', green: '✅', insufficient_data: '❔' };
const PARAM_UNIT: Record<string, L10n> = {
  depart_earlier: { ru: 'мин раньше', kk: 'мин ерте', en: 'min earlier' },
  add_water: { ru: 'л добавить', kk: 'л қосу', en: 'l to add' },
};
const FIELD: Record<string, L10n> = {
  water_l: { ru: 'Вода на поездку', kk: 'Сапарға су', en: 'Water for the trip' },
  people: { ru: 'Число людей', kk: 'Адам саны', en: 'Number of people' },
  vehicles: { ru: 'Число машин', kk: 'Көлік саны', en: 'Number of vehicles' },
  'vehicle.full_range_km': { ru: 'Запас хода на полном баке', kk: 'Толық бакпен жүріс қоры', en: 'Range on a full tank' },
  'vehicle.fuel_fraction': { ru: 'Топливо в баке', kk: 'Бактағы жанармай', en: 'Fuel in the tank' },
  'vehicle.drive': { ru: 'Привод', kk: 'Жетек', en: 'Drive' },
  weather: { ru: 'Погода', kk: 'Ауа райы', en: 'Weather' },
  'weather.temp_c': { ru: 'Температура', kk: 'Температура', en: 'Temperature' },
  'weather.gust_m_s': { ru: 'Порывы ветра', kk: 'Жел екпіні', en: 'Wind gusts' },
  'weather.rain_72h_mm': { ru: 'Осадки за 3 дня', kk: '3 күндегі жауын', en: 'Rain over 3 days' },
};
const fmtTime = (v: string) => (/^\d{4}-\d\d-\d\dT/.test(v) ? v.slice(11, 16) + (v.slice(8, 10) ? `, ${v.slice(8, 10)}.${v.slice(5, 7)}` : '') : v);

export default function RiskScreen({ result, lang, title, nodes = [], texts = {} }:
  { result: AssessResult; lang: Lang; title?: string; nodes?: GraphNode[]; texts?: Record<string, L10n> }) {
  const t = dict[lang];
  const nm = (id: string) => id.split('-').map((x) => nodes.find((n) => n.id === x)?.name?.[lang] ?? x).join(' — ');
  const where = (seg: string) => (seg === 'day' ? '' : nodes.length ? nm(seg) : seg.replace(/__/g, ' → '));
  const summary = result[`summary_${lang}`];
  return (
    <>
      {title && <p className="trip-title">{title}</p>}
      <section className={`level ${result.risk}`} role="status">
        <span aria-hidden="true">{icon[result.risk]}</span>
        <h2>{t.level[result.risk]}</h2>
      </section>

      {result.risk === 'insufficient_data' ? (
        <section className="card">
          <h3>{t.missing}</h3>
          {result.missing?.map((m) => <p key={m}><b>{FIELD[m]?.[lang] ?? m}</b></p>)}
        </section>
      ) : (
        <>
          {result.mitigations.length > 0 && (
            <section className="card todo">
              <h3>{t.todo}</h3>
              <ul>{result.mitigations.map((m) => (
                <li key={m.code + (m.param ?? '')}>{texts[m.code]?.[lang] ?? t.mitigations[m.code] ?? m.code}
                  {m.param !== undefined && <b> ({m.param} {PARAM_UNIT[m.code]?.[lang] ?? ''})</b>}</li>
              ))}</ul>
            </section>
          )}
          <section className="card">
            <h3>{t.why}</h3>
            {result.factors.length === 0 && <p>{t.none}</p>}
            {result.factors.map((f) => (
              <div className="factor" key={`${f.code}-${f.segment}-${f.day}`}>
                <strong>{t.factors[f.code] ?? f.code}</strong>
                <p className="muted">{t.day} {f.day}{where(f.segment) && `: ${where(f.segment).replace(/ — /g, ' → ')}`}</p>
                {Object.keys(f.evidence).length > 0 && f.code !== 'sacred_site_rules' && (
                  <dl>{Object.entries(f.evidence).map(([k, v]) => (
                    <div key={k}><dt>{t.evidence[k] ?? k}</dt>
                      <dd>{typeof v === 'string' ? fmtTime(v) : v}{k.endsWith('_km') ? ` ${t.km}` : k.endsWith('_min') ? ` ${t.min}` : ''}</dd></div>
                  ))}</dl>
                )}
              </div>
            ))}
          </section>
          {summary && <p className="summary">{summary}</p>}
          <section className="card">
            <h3>{t.route}</h3>
            {result.segments.map((s) => <p key={s.id}>{nodes.length ? nm(s.id).replace(/ — /g, ' → ') : s.id}: {s.distance_km} {t.km}, {Math.floor(s.drive_min / 60)} {({ ru: 'ч', kk: 'сағ', en: 'h' })[lang]} {s.drive_min % 60} {t.min}</p>)}
          </section>
        </>
      )}
    </>
  );
}
