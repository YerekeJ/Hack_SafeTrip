import { useEffect, useMemo, useState } from 'react';
import { assess, fetchNodes } from './api';
import type { GraphNode, Lang, Profile, SavedTrip, TripInput } from './types';

const S = {
  ru: {
    route: 'Маршрут', from: 'Откуда', to: 'Куда', back: 'Вернуться обратно в тот же день', when: 'Выезд', car: 'Машина',
    drive4: 'Полный привод', drive2: 'Без полного привода', range: 'Запас хода на полном баке, км', fuel: 'Топливо в баке',
    approx: 'хватит примерно на', group: 'Группа', people: 'Человек', cars: 'Машин', water: 'Вода на всю поездку, л',
    perPerson: 'на человека в сутки', weather: 'Погода на маршруте', weatherHint: 'Из прогноза, загруженного до выезда.',
    temp: 'Температура, °C', gust: 'Порывы ветра, м/с', rain: 'Осадки за 3 дня, мм', fuelSt: 'Заправки по пути',
    fuelHint: 'Отметьте, где заправка точно работает.', check: 'Проверить поездку', checking: 'Проверяю…',
    noGraph: 'Не удалось загрузить точки маршрута. Запустите приложение через локальный сервер.', km: 'км', l: 'л',
    error: 'Не удалось проверить поездку', same: 'Выберите разные точки отправления и назначения.',
    demo: 'Учебный граф: расстояния приблизительные.', minus: 'Меньше', plus: 'Больше',
  },
  kk: {
    route: 'Маршрут', from: 'Қайдан', to: 'Қайда', back: 'Сол күні қайту', when: 'Шығу уақыты', car: 'Көлік',
    drive4: 'Толық жетек', drive2: 'Толық жетек жоқ', range: 'Толық бакпен жүріс қоры, км', fuel: 'Бактағы жанармай',
    approx: 'шамамен жетеді', group: 'Топ', people: 'Адам', cars: 'Көлік', water: 'Бүкіл сапарға су, л',
    perPerson: 'адамға тәулігіне', weather: 'Маршруттағы ауа райы', weatherHint: 'Жолға шықпас бұрын жүктелген болжамнан.',
    temp: 'Температура, °C', gust: 'Жел екпіні, м/с', rain: '3 күндегі жауын, мм', fuelSt: 'Жолдағы жанармай бекеттері',
    fuelHint: 'Нақты жұмыс істейтін бекеттерді белгілеңіз.', check: 'Сапарды тексеру', checking: 'Тексеріп жатырмын…',
    noGraph: 'Маршрут нүктелері жүктелмеді. Қолданбаны жергілікті сервер арқылы іске қосыңыз.', km: 'км', l: 'л',
    error: 'Сапарды тексеру мүмкін болмады', same: 'Шығу және бару нүктелері әртүрлі болуы керек.',
    demo: 'Оқу графы: қашықтықтар шамамен.', minus: 'Азайту', plus: 'Көбейту',
  },
  en: {
    route: 'Route', from: 'From', to: 'To', back: 'Return on the same day', when: 'Departure', car: 'Vehicle',
    drive4: '4WD', drive2: 'No 4WD', range: 'Range on a full tank, km', fuel: 'Fuel in the tank',
    approx: 'enough for about', group: 'Group', people: 'People', cars: 'Vehicles', water: 'Water for the whole trip, l',
    perPerson: 'per person per day', weather: 'Weather on the route', weatherHint: 'From the forecast downloaded before departure.',
    temp: 'Temperature, °C', gust: 'Wind gusts, m/s', rain: 'Rain over 3 days, mm', fuelSt: 'Fuel stations on the way',
    fuelHint: 'Tick the ones that are definitely open.', check: 'Check the trip', checking: 'Checking…',
    noGraph: 'Could not load route points. Start the app through the local server.', km: 'km', l: 'l',
    error: 'Could not check the trip', same: 'Choose different start and destination points.',
    demo: 'Training graph: distances are approximate.', minus: 'Fewer', plus: 'More',
  },
};

function tomorrow8() {
  const d = new Date(Date.now() + 5 * 3600e3 + 24 * 3600e3); // время Актау
  return `${d.toISOString().slice(0, 10)}T08:00`;
}
const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));

function Stepper({ label, value, set, min, max, lang }: { label: string; value: number; set: (n: number) => void; min: number; max: number; lang: Lang }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button type="button" aria-label={`${label}: ${S[lang].minus}`} disabled={value <= min} onClick={() => set(value - 1)}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`${label}: ${S[lang].plus}`} disabled={value >= max} onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

export default function CreateTrip({ lang, preset, profile, onDone }: { lang: Lang; preset?: string; profile: Profile; onDone: (t: SavedTrip) => void }) {
  const t = S[lang];
  const [nodes, setNodes] = useState<GraphNode[] | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const [from, setFrom] = useState('aktau');
  const [to, setTo] = useState(preset ?? '');
  const [roundTrip, setRoundTrip] = useState(false);
  const [start, setStart] = useState(tomorrow8());
  const [drive, setDrive] = useState<'4WD' | '2WD'>(profile.drive);
  const [range, setRange] = useState(profile.range);
  const [fuel, setFuel] = useState(100);
  const [people, setPeople] = useState(profile.people);
  const [cars, setCars] = useState(profile.vehicles);
  const [water, setWater] = useState('10');
  const [temp, setTemp] = useState('20');
  const [gust, setGust] = useState('5');
  const [rain, setRain] = useState('0');
  const [stations, setStations] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    fetchNodes().then((ns) => {
      setNodes(ns);
      setStations(ns.filter((n) => n.type === 'settlement').map((n) => n.id));
      if (!ns.some((n) => n.id === 'aktau')) setFrom(ns[0]?.id ?? '');
    }).catch(() => setLoadErr(true));
  }, []);
  useEffect(() => { if (preset) setTo(preset); }, [preset]);

  const name = (n: GraphNode) => n.name?.[lang] ?? n.id;
  const pickable = useMemo(() => (nodes ?? []).filter((n) => n.type !== 'junction'), [nodes]);
  const fuelKm = num(range) !== null ? Math.round((num(range)! * fuel) / 100) : null;
  const perPerson = num(water) !== null && people > 0 ? (num(water)! / people).toFixed(1) : '—';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (from === to) { setErr(t.same); return; }
    setErr(''); setBusy(true);
    const id = `U-${Date.now().toString(36).toUpperCase()}`;
    const input: TripInput = {
      trip_id: id,
      days: [{ day: 1, nodes: roundTrip ? [from, to, from] : [from, to], start_at: `${start}:00+05:00` }],
      vehicle: { drive, full_range_km: num(range), fuel_fraction: fuel / 100 },
      vehicles: cars, people, water_l: num(water),
      weather: { temp_c: num(temp), gust_m_s: num(gust), rain_72h_mm: num(rain) },
      fuel_stations: stations,
      sacred_points: (nodes ?? []).filter((n) => n.type === 'sacred').map((n) => n.id),
      node_types: Object.fromEntries((nodes ?? []).filter((n) => n.type).map((n) => [n.id, n.type!])),
    };
    try {
      const result = await assess(input);
      const byId = (x: string) => nodes?.find((n) => n.id === x);
      const title = Object.fromEntries((['ru', 'kk', 'en'] as Lang[]).map((l) => {
        const nm = (x: string) => byId(x)?.name?.[l] ?? x;
        return [l, `${nm(from)} — ${nm(to)}${roundTrip ? ` — ${nm(from)}` : ''}`];
      })) as SavedTrip['title'];
      onDone({ id, created: new Date().toISOString(), title, input, result });
    } catch {
      setErr(t.error);
    } finally {
      setBusy(false);
    }
  }

  if (loadErr) return <p className="notice">{t.noGraph}</p>;
  if (!nodes) return <p className="muted">…</p>;

  return (
    <form className="create" onSubmit={submit}>
      <fieldset>
        <legend>{t.route}</legend>
        <label className="field">{t.from}
          <select value={from} onChange={(e) => setFrom(e.target.value)}>{pickable.map((n) => <option key={n.id} value={n.id}>{name(n)}</option>)}</select>
        </label>
        <label className="field">{t.to}
          <select value={to} onChange={(e) => setTo(e.target.value)} required>
            <option value="" disabled>—</option>
            {pickable.filter((n) => n.id !== from).map((n) => <option key={n.id} value={n.id}>{name(n)}</option>)}
          </select>
        </label>
        <label className="toggle"><input type="checkbox" checked={roundTrip} onChange={(e) => setRoundTrip(e.target.checked)} /> {t.back}</label>
        <p className="hint">{t.demo}</p>
      </fieldset>

      <fieldset>
        <legend>{t.when}</legend>
        <input className="field-input" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required aria-label={t.when} />
      </fieldset>

      <fieldset>
        <legend>{t.car}</legend>
        <div className="segmented" role="radiogroup" aria-label={t.car}>
          {(['4WD', '2WD'] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={drive === d} onClick={() => setDrive(d)}>{d === '4WD' ? t.drive4 : t.drive2}</button>
          ))}
        </div>
        <label className="field">{t.range}<input inputMode="numeric" value={range} onChange={(e) => setRange(e.target.value)} /></label>
        <label className="field">{t.fuel}: <b>{fuel}%</b>
          <input type="range" min={0} max={100} step={5} value={fuel} onChange={(e) => setFuel(Number(e.target.value))} />
        </label>
        {fuelKm !== null && <p className="hint">{t.approx} {fuelKm} {t.km}</p>}
      </fieldset>

      <fieldset>
        <legend>{t.group}</legend>
        <Stepper label={t.people} value={people} set={setPeople} min={1} max={30} lang={lang} />
        <Stepper label={t.cars} value={cars} set={setCars} min={1} max={10} lang={lang} />
        <label className="field">{t.water}<input inputMode="decimal" value={water} onChange={(e) => setWater(e.target.value)} /></label>
        <p className="hint">≈ {perPerson} {t.l} {t.perPerson}</p>
      </fieldset>

      <fieldset>
        <legend>{t.weather}</legend>
        <p className="hint">{t.weatherHint}</p>
        <div className="grid3">
          <label className="field">{t.temp}<input inputMode="decimal" value={temp} onChange={(e) => setTemp(e.target.value)} /></label>
          <label className="field">{t.gust}<input inputMode="decimal" value={gust} onChange={(e) => setGust(e.target.value)} /></label>
          <label className="field">{t.rain}<input inputMode="decimal" value={rain} onChange={(e) => setRain(e.target.value)} /></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t.fuelSt}</legend>
        <p className="hint">{t.fuelHint}</p>
        {nodes.filter((n) => n.type === 'settlement').map((n) => (
          <label key={n.id} className="toggle">
            <input type="checkbox" checked={stations.includes(n.id)}
              onChange={(e) => setStations(e.target.checked ? [...stations, n.id] : stations.filter((x) => x !== n.id))} /> {name(n)}
          </label>
        ))}
      </fieldset>

      {err && <p className="notice" role="alert">{err}</p>}
      <button className="primary submit" disabled={busy || !to}>{busy ? t.checking : t.check}</button>
    </form>
  );
}
