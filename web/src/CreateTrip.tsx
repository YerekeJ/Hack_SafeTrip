import { useEffect, useMemo, useState } from 'react';
import { assess, fetchNodes } from './api';
import type { GraphNode, Lang, Profile, SavedTrip, TripInput } from './types';

const S = {
  ru: {
    steps: ['Куда и когда', 'Машина и люди', 'Погода'], step: 'Шаг', of: 'из',
    from: 'Откуда', to: 'Куда едем', pick: 'Выберите место', back: 'Вернуться в тот же день', when: 'Когда выезжаете',
    demo: 'Пока используется учебная схема дорог: расстояния приблизительные.',
    drive4: 'Полный привод', drive2: 'Без полного', fuel: 'Сколько топлива в баке', range: 'На полном баке проезжаете, км',
    approx: 'Сейчас хватит примерно на', people: 'Человек', cars: 'Машин', water: 'Воды с собой, л',
    perPerson: 'л на человека в сутки', low: 'Мало: в жару нужно не меньше 5 л.', stations: 'Где по пути можно заправиться',
    stationsHint: 'Отметьте только те, в которых уверены.', weather: 'Какая погода на маршруте', weatherHint: 'Возьмите из прогноза, пока есть интернет.',
    presets: { calm: 'Обычная', heat: 'Жара', rain: 'Были дожди', wind: 'Сильный ветер' }, exact: 'Указать точно',
    temp: 'Температура, °C', gust: 'Порывы ветра, м/с', rain: 'Осадки за 3 дня, мм',
    next: 'Дальше', prev: 'Назад', check: 'Проверить поездку', checking: 'Проверяю…', km: 'км', l: 'л',
    noGraph: 'Не удалось загрузить места. Запустите приложение через локальный сервер.', error: 'Не удалось проверить поездку. Попробуйте ещё раз.',
    same: 'Точки отправления и назначения совпадают.', needTo: 'Выберите, куда едете.',
  },
  kk: {
    steps: ['Қайда және қашан', 'Көлік және адамдар', 'Ауа райы'], step: 'Қадам', of: '/',
    from: 'Қайдан', to: 'Қайда барамыз', pick: 'Орынды таңдаңыз', back: 'Сол күні қайту', when: 'Қашан шығасыз',
    demo: 'Әзірге оқу жол сызбасы қолданылады: қашықтықтар шамамен.',
    drive4: 'Толық жетек', drive2: 'Толық емес', fuel: 'Бакта қанша жанармай бар', range: 'Толық бакпен жүретін жол, км',
    approx: 'Қазір шамамен жетеді', people: 'Адам', cars: 'Көлік', water: 'Алатын су, л',
    perPerson: 'л адамға тәулігіне', low: 'Аз: ыстықта кемінде 5 л керек.', stations: 'Жолда қай жерде жанармай құюға болады',
    stationsHint: 'Тек сенімді бекеттерді белгілеңіз.', weather: 'Маршрутта ауа райы қандай', weatherHint: 'Интернет барда болжамнан алыңыз.',
    presets: { calm: 'Қалыпты', heat: 'Ыстық', rain: 'Жаңбыр болды', wind: 'Қатты жел' }, exact: 'Нақты көрсету',
    temp: 'Температура, °C', gust: 'Жел екпіні, м/с', rain: '3 күндегі жауын, мм',
    next: 'Әрі қарай', prev: 'Артқа', check: 'Сапарды тексеру', checking: 'Тексеріп жатырмын…', km: 'км', l: 'л',
    noGraph: 'Орындар жүктелмеді. Қолданбаны жергілікті сервер арқылы іске қосыңыз.', error: 'Сапарды тексеру мүмкін болмады. Қайталап көріңіз.',
    same: 'Шығу және бару нүктелері бірдей.', needTo: 'Қайда баратыныңызды таңдаңыз.',
  },
  en: {
    steps: ['Where and when', 'Vehicle and people', 'Weather'], step: 'Step', of: 'of',
    from: 'From', to: 'Where to', pick: 'Choose a place', back: 'Return the same day', when: 'Departure time',
    demo: 'A training road scheme is used for now: distances are approximate.',
    drive4: '4WD', drive2: 'No 4WD', fuel: 'Fuel in the tank', range: 'Range on a full tank, km',
    approx: 'Enough for about', people: 'People', cars: 'Vehicles', water: 'Water you take, l',
    perPerson: 'l per person per day', low: 'Too little: you need at least 5 l in the heat.', stations: 'Where you can refuel on the way',
    stationsHint: 'Tick only the ones you are sure about.', weather: 'Weather on the route', weatherHint: 'Take it from the forecast while you are online.',
    presets: { calm: 'Normal', heat: 'Heat', rain: 'Recent rain', wind: 'Strong wind' }, exact: 'Enter exact values',
    temp: 'Temperature, °C', gust: 'Wind gusts, m/s', rain: 'Rain over 3 days, mm',
    next: 'Next', prev: 'Back', check: 'Check the trip', checking: 'Checking…', km: 'km', l: 'l',
    noGraph: 'Could not load places. Start the app through the local server.', error: 'Could not check the trip. Try again.',
    same: 'Start and destination are the same.', needTo: 'Choose where you are going.',
  },
};
const PRESETS = { calm: ['20', '5', '0'], heat: ['40', '5', '0'], rain: ['15', '8', '10'], wind: ['14', '18', '0'] } as const;
type Preset = keyof typeof PRESETS;

function tomorrow8() {
  const d = new Date(Date.now() + 5 * 3600e3 + 24 * 3600e3);
  return `${d.toISOString().slice(0, 10)}T08:00`;
}
const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v.replace(',', '.'))) ? null : Number(v.replace(',', '.')));

function Stepper({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button type="button" aria-label={`${label} −`} disabled={value <= min} onClick={() => set(value - 1)}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`${label} +`} disabled={value >= max} onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

export default function CreateTrip({ lang, preset, profile, onDone }: { lang: Lang; preset?: string; profile: Profile; onDone: (t: SavedTrip) => void }) {
  const t = S[lang];
  const [step, setStep] = useState(0);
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
  const [water, setWater] = useState(String(profile.people * 5));
  const [wx, setWx] = useState<Preset | null>('calm');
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
  useEffect(() => { if (preset) { setTo(preset); setStep(0); } }, [preset]);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const name = (n: GraphNode) => n.name?.[lang] ?? n.id;
  const places = useMemo(() => (nodes ?? []).filter((n) => n.type !== 'junction'), [nodes]);
  const fuelKm = num(range) !== null ? Math.round((num(range)! * fuel) / 100) : null;
  const perDay = num(water) !== null && people > 0 ? num(water)! / people : null;
  const usePreset = (p: Preset) => { setWx(p); [setTemp, setGust, setRain].forEach((f, i) => f(PRESETS[p][i])); };

  function next() {
    if (step === 0) {
      if (!to) { setErr(t.needTo); return; }
      if (from === to) { setErr(t.same); return; }
    }
    setErr(''); setStep(step + 1);
  }

  async function submit() {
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
      const nm = (x: string, l: Lang) => nodes?.find((n) => n.id === x)?.name?.[l] ?? x;
      const title = Object.fromEntries((['ru', 'kk', 'en'] as Lang[]).map((l) =>
        [l, `${nm(from, l)} → ${nm(to, l)}${roundTrip ? ` → ${nm(from, l)}` : ''}`])) as SavedTrip['title'];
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
    <div className="wizard">
      <div className="progress" aria-label={`${t.step} ${step + 1} ${t.of} 3`}>
        {t.steps.map((s, i) => (
          <button key={s} type="button" className={i === step ? 'on' : i < step ? 'done' : ''} disabled={i > step} onClick={() => setStep(i)}>
            <span>{i + 1}</span>{s}
          </button>
        ))}
      </div>

      {step === 0 && (<>
        <h2 className="q">{t.to}</h2>
        <div className="place-grid" role="radiogroup" aria-label={t.to}>
          {places.filter((n) => n.id !== from).map((n) => (
            <button key={n.id} type="button" role="radio" aria-checked={to === n.id} className={`pick ${n.type}`} onClick={() => { setTo(n.id); setErr(''); }}>{name(n)}</button>
          ))}
        </div>
        <label className="field">{t.from}
          <select value={from} onChange={(e) => setFrom(e.target.value)}>{places.map((n) => <option key={n.id} value={n.id}>{name(n)}</option>)}</select>
        </label>
        <label className="toggle"><input type="checkbox" checked={roundTrip} onChange={(e) => setRoundTrip(e.target.checked)} /> {t.back}</label>
        <label className="field">{t.when}<input className="field-input" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required /></label>
        <p className="hint">{t.demo}</p>
      </>)}

      {step === 1 && (<>
        <div className="segmented" role="radiogroup" aria-label="drive">
          {(['4WD', '2WD'] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={drive === d} onClick={() => setDrive(d)}>{d === '4WD' ? t.drive4 : t.drive2}</button>
          ))}
        </div>
        <label className="field">{t.fuel}<span className="big-value">{fuel}%</span>
          <input type="range" min={0} max={100} step={5} value={fuel} onChange={(e) => setFuel(Number(e.target.value))} />
        </label>
        {fuelKm !== null && <p className="hint">{t.approx} {fuelKm} {t.km}</p>}
        <label className="field">{t.range}<input inputMode="numeric" value={range} onChange={(e) => setRange(e.target.value)} /></label>
        <div className="card-soft">
          <Stepper label={t.people} value={people} set={setPeople} min={1} max={30} />
          <Stepper label={t.cars} value={cars} set={setCars} min={1} max={10} />
        </div>
        <label className="field">{t.water}<input inputMode="decimal" value={water} onChange={(e) => setWater(e.target.value)} /></label>
        {perDay !== null && <p className={perDay < 5 ? 'hint warn' : 'hint'}>≈ {perDay.toFixed(1)} {t.perPerson}{perDay < 5 ? `. ${t.low}` : ''}</p>}
        <fieldset className="plain-set">
          <legend>{t.stations}</legend>
          <p className="hint">{t.stationsHint}</p>
          {nodes.filter((n) => n.type === 'settlement').map((n) => (
            <label key={n.id} className="toggle">
              <input type="checkbox" checked={stations.includes(n.id)} onChange={(e) => setStations(e.target.checked ? [...stations, n.id] : stations.filter((x) => x !== n.id))} /> {name(n)}
            </label>
          ))}
        </fieldset>
      </>)}

      {step === 2 && (<>
        <h2 className="q">{t.weather}</h2>
        <p className="hint">{t.weatherHint}</p>
        <div className="presets" role="radiogroup" aria-label={t.weather}>
          {(Object.keys(PRESETS) as Preset[]).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={wx === p} onClick={() => usePreset(p)}>{t.presets[p]}</button>
          ))}
        </div>
        <details className="exact" open={wx === null}>
          <summary>{t.exact}: {temp} °C, {gust} {({ ru: 'м/с', kk: 'м/с', en: 'm/s' })[lang]}, {rain} {({ ru: 'мм', kk: 'мм', en: 'mm' })[lang]}</summary>
          <div className="grid3">
            <label className="field">{t.temp}<input inputMode="decimal" value={temp} onChange={(e) => { setTemp(e.target.value); setWx(null); }} /></label>
            <label className="field">{t.gust}<input inputMode="decimal" value={gust} onChange={(e) => { setGust(e.target.value); setWx(null); }} /></label>
            <label className="field">{t.rain}<input inputMode="decimal" value={rain} onChange={(e) => { setRain(e.target.value); setWx(null); }} /></label>
          </div>
        </details>
      </>)}

      {err && <p className="notice" role="alert">{err}</p>}
      <div className="wizard-nav">
        {step > 0 && <button type="button" className="secondary" onClick={() => { setErr(''); setStep(step - 1); }}>{t.prev}</button>}
        {step < 2
          ? <button type="button" className="primary" onClick={next}>{t.next}</button>
          : <button type="button" className="primary" disabled={busy} onClick={submit}>{busy ? t.checking : t.check}</button>}
      </div>
    </div>
  );
}
