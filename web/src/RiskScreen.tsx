import { useEffect, useState } from 'react';
import { packing } from './packing';
import type { KbPlace } from './places';
import PlanShare from './PlanShare';
import type { ActivePlan } from './plan';
import { byDanger, dur, explain, km, verdict } from './explain';
import { dict } from './i18n';
import type { AssessResult, GraphNode, L10n, Lang, Profile, SavedTrip } from './types';

const S = {
  ru: {
    todo: 'Что сделать перед выездом', pack: 'Что взять с собой', why: 'Почему', route: 'Как поедете', depart: 'Выезд', more: 'Ещё', total: 'Всего',
    edit: 'Изменить поездку', sos: 'Подготовить SOS', fix: 'Заполните, чтобы проверить поездку', note: 'Обстановка на маршруте может измениться: дороги, погода и работа заправок проверяются на месте.',
    of: 'из', done: 'выполнено',
  },
  kk: {
    todo: 'Жолға шықпас бұрын не істеу керек', pack: 'Не алу керек', why: 'Себебі', route: 'Қалай барасыз', depart: 'Шығу', more: 'Тағы', total: 'Барлығы',
    edit: 'Сапарды өзгерту', sos: 'SOS дайындау', fix: 'Сапарды тексеру үшін толтырыңыз', note: 'Жолдағы жағдай өзгеруі мүмкін: жол, ауа райы және жанармай бекеттері орнында тексеріледі.',
    of: '/', done: 'орындалды',
  },
  en: {
    todo: 'Before you leave', pack: 'What to take', why: 'Why', route: 'Your route', depart: 'Departure', more: 'More', total: 'Total',
    edit: 'Edit trip', sos: 'Prepare SOS', fix: 'Fill in to check the trip', note: 'Conditions may change: check roads, weather and fuel stations on site.',
    of: 'of', done: 'done',
  },
};
const PARAM: Record<string, L10n> = {
  depart_earlier: { ru: 'на {n} мин', kk: '{n} мин ерте', en: 'by {n} min' },
  add_water: { ru: 'ещё {n} л', kk: 'тағы {n} л', en: '{n} l more' },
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
const ICON = { red: '!', yellow: '!', green: '✓', insufficient_data: '?' };

export default function RiskScreen({ result, lang, title, nodes = [], texts = {}, startAt, onEdit, onSos, trip, places = [], profile, setProfile, onPlan }: {
  result: AssessResult; lang: Lang; title?: string; nodes?: GraphNode[]; texts?: Record<string, L10n>;
  startAt?: string; onEdit?: () => void; onSos?: () => void;
  trip?: SavedTrip; places?: KbPlace[]; profile?: Profile; setProfile?: (p: Profile) => void; onPlan?: (p: ActivePlan) => void;
}) {
  const packKey = trip ? `safetrip.pack.${trip.id}` : '';
  const [packed, setPacked] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(packKey) || '[]'); } catch { return []; } });
  useEffect(() => { if (packKey) try { localStorage.setItem(packKey, JSON.stringify(packed)); } catch { /* ignore */ } }, [packed, packKey]);
  const pack = trip ? packing(trip, places, lang) : [];
  const t = S[lang], d = dict[lang];
  const [checked, setChecked] = useState<string[]>([]);
  const name = (id: string) => nodes.find((n) => n.id === id)?.name?.[lang] ?? id;
  const BACK = { ru: 'туда и обратно', kk: 'бару-қайту', en: 'there and back' };
  const where = (seg: string) => {
    if (seg === 'day') return '';
    const parts = (seg.includes('__') ? seg.split('__') : seg.split('-')).map(name);
    return parts.length === 2 && parts[0] === parts[1] ? `${parts[0]}, ${BACK[lang]}` : parts.join(' → ');
  };
  const factors = [...result.factors].sort(byDanger);
  const main = factors.filter((f) => f.code !== 'sacred_site_rules');

  // Хронология: точки и время прибытия по накопленному времени в пути
  const stops: { name: string; time?: string; km?: number; min?: number }[] = [];
  if (result.segments.length) {
    let tm = startAt ? new Date(startAt).getTime() : NaN;
    const first = result.segments[0].id.split('-')[0];
    stops.push({ name: name(first), time: startAt?.slice(11, 16) });
    for (const s of result.segments) {
      tm += s.drive_min * 60e3;
      const to = s.id.split('-').slice(-1)[0];
      const at = s.arrive_at ? s.arrive_at.slice(11, 16) : Number.isNaN(tm) ? undefined : new Date(tm + 5 * 3600e3).toISOString().slice(11, 16);
      stops.push({ name: name(to), time: at, km: s.distance_km, min: s.drive_min });
    }
  }
  const totalKm = result.segments.reduce((a, s) => a + s.distance_km, 0);
  const totalMin = result.segments.reduce((a, s) => a + s.drive_min, 0);

  return (
    <div className="risk">
      <section className={`verdict ${result.risk}`} role="status">
        {title && <p className="verdict-title">{title}</p>}
        <div className="verdict-row">
          <span className="verdict-icon" aria-hidden="true">{ICON[result.risk]}</span>
          <h2>{d.level[result.risk]}</h2>
        </div>
        <p>{verdict[result.risk][lang]}</p>
        {main[0] && <p className="verdict-main">{d.factors[main[0].code]}{main.length > 1 ? ` · ${t.more} ${main.length - 1}` : ''}</p>}
      </section>

      {result.risk === 'insufficient_data' ? (
        <section className="block">
          <h3>{t.fix}</h3>
          <ul className="plain">{result.missing?.map((m) => <li key={m}>{FIELD[m]?.[lang] ?? m}</li>)}</ul>
          {onEdit && <button className="primary" onClick={onEdit}>{t.edit}</button>}
        </section>
      ) : (<>
        {result.mitigations.length > 0 && (
          <section className="block">
            <div className="block-head"><h3>{t.todo}</h3><span className="muted">{checked.length} {t.of} {result.mitigations.length}</span></div>
            <ul className="checklist">{result.mitigations.map((m) => {
              const key = m.code + (m.param ?? '');
              const p = m.param !== undefined && PARAM[m.code] ? ` ${PARAM[m.code][lang].replace('{n}', String(m.param))}` : '';
              return (
                <li key={key}>
                  <label>
                    <input type="checkbox" checked={checked.includes(key)} onChange={(e) => setChecked(e.target.checked ? [...checked, key] : checked.filter((x) => x !== key))} />
                    <span>{(texts[m.code]?.[lang] ?? m.code).replace(/\.$/, '')}{p && <b>{p}</b>}.</span>
                  </label>
                </li>
              );
            })}</ul>
          </section>
        )}

        {factors.length > 0 && (
          <section className="block">
            <h3>{t.why}</h3>
            <ul className="reasons">{factors.map((f) => (
              <li key={`${f.code}-${f.segment}-${f.day}`} className={f.code === 'sacred_site_rules' ? 'info' : ''}>
                <strong>{d.factors[f.code] ?? f.code}</strong>
                <p>{explain(f, lang)}</p>
                {where(f.segment) && <span className="muted">{where(f.segment)}</span>}
              </li>
            ))}</ul>
          </section>
        )}

        {stops.length > 1 && (
          <section className="block">
            <div className="block-head"><h3>{t.route}</h3><span className="muted">{km(totalKm, lang)}, {dur(totalMin, lang)}</span></div>
            <ol className="timeline">{stops.map((s, i) => (
              <li key={i}>
                <span className="tl-time">{s.time ?? ''}</span>
                <span className="tl-dot" aria-hidden="true" />
                <span className="tl-body"><b>{s.name}</b>{s.km !== undefined && <span className="muted">{km(s.km, lang)}, {dur(s.min!, lang)}</span>}</span>
              </li>
            ))}</ol>
          </section>
        )}

        {pack.length > 0 && (
          <section className="block">
            <div className="block-head"><h3>{t.pack}</h3><span className="muted">{packed.filter((x) => pack.some((i) => i.id === x)).length} {t.of} {pack.length}</span></div>
            <ul className="checklist">{pack.map((i) => (
              <li key={i.id}><label>
                <input type="checkbox" checked={packed.includes(i.id)} onChange={(e) => setPacked(e.target.checked ? [...packed, i.id] : packed.filter((x) => x !== i.id))} />
                <span>{i.text}{i.why && <small className="why">{i.why}</small>}</span>
              </label></li>
            ))}</ul>
          </section>
        )}

        {trip && profile && setProfile && onPlan && <PlanShare lang={lang} trip={trip} profile={profile} setProfile={setProfile} nodes={nodes} onActivated={onPlan} />}

        <div className="actions">
          {onEdit && <button className="secondary" onClick={onEdit}>{t.edit}</button>}
          {onSos && <button className="secondary" onClick={onSos}>{t.sos}</button>}
        </div>
      </>)}
      <p className="hint">{t.note}</p>
    </div>
  );
}
