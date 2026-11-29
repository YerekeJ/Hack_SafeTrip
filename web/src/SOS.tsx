import { useEffect, useMemo, useState } from 'react';
import { buildSos, MAX_SOS } from './sos';
import type { GraphNode, Lang, Profile, SavedTrip } from './types';

const S = {
  ru: {
    call: 'Позвонить 112', callHint: 'Есть связь? Сразу звоните. Сообщение ниже нужно, если звонок не проходит.',
    where: 'Где вы', gps: 'Определить по GPS', gpsBusy: 'Определяю…', gpsFail: 'GPS недоступен. Введите координаты или выберите ближайшую точку.',
    near: 'Или ближайшая точка маршрута', manual: 'Ввести координаты вручную', lat: 'Широта', lon: 'Долгота', group: 'Группа и машина', people: 'Человек', car: 'Машина (марка, цвет, номер)',
    water: 'Осталось воды, л', what: 'Что случилось', whatPh: 'Например: застряли в соре, все целы', msg: 'Сообщение',
    status: 'Подготовлено к отправке', copy: 'Копировать', copied: 'Скопировано. Вставьте в SMS, когда появится сеть.', sms: 'Открыть SMS',
    copyFail: 'Не удалось скопировать. Выделите текст и скопируйте вручную.', len: 'символов', cut: 'Описание сокращено до лимита.',
    need: { coords: 'Укажите координаты', people: 'Укажите число людей', car: 'Опишите машину', water: 'Укажите остаток воды' },
    plan: 'Маршрут и контрольное время', ret: 'Контрольное время возвращения', retHint: 'Хранится только на этом устройстве. Скажите его близким до выезда.',
    noTrip: 'Поездка не выбрана', share: 'Отправить план близкому', planText: 'Moi marshrut', back: 'Vernus do',
    noDelivery: 'Приложение не отправляет сообщения само и не доставляет их в 112.',
  },
  kk: {
    call: '112-ге қоңырау шалу', callHint: 'Байланыс болса, бірден қоңырау шалыңыз. Төмендегі хабарлама қоңырау өтпеген жағдайға.',
    where: 'Қай жердесіз', gps: 'GPS арқылы анықтау', gpsBusy: 'Анықтап жатырмын…', gpsFail: 'GPS қолжетімсіз. Координаттарды енгізіңіз немесе жақын нүктені таңдаңыз.',
    near: 'Немесе маршруттың жақын нүктесі', manual: 'Координаттарды қолмен енгізу', lat: 'Ендік', lon: 'Бойлық', group: 'Топ және көлік', people: 'Адам', car: 'Көлік (маркасы, түсі, нөмірі)',
    water: 'Қалған су, л', what: 'Не болды', whatPh: 'Мысалы: сорға батып қалдық, бәрі аман', msg: 'Хабарлама',
    status: 'Жіберуге дайын', copy: 'Көшіру', copied: 'Көшірілді. Желі пайда болғанда SMS-ке қойыңыз.', sms: 'SMS ашу',
    copyFail: 'Көшіру мүмкін болмады. Мәтінді белгілеп, қолмен көшіріңіз.', len: 'таңба', cut: 'Сипаттама шекке дейін қысқартылды.',
    need: { coords: 'Координаттарды көрсетіңіз', people: 'Адам санын көрсетіңіз', car: 'Көлікті сипаттаңыз', water: 'Қалған суды көрсетіңіз' },
    plan: 'Маршрут және бақылау уақыты', ret: 'Қайтудың бақылау уақыты', retHint: 'Тек осы құрылғыда сақталады. Жолға шықпас бұрын жақындарыңызға айтыңыз.',
    noTrip: 'Сапар таңдалмаған', share: 'Жоспарды жақынға жіберу', planText: 'Menin marshrutym', back: 'Qaitamyn',
    noDelivery: 'Қолданба хабарламаны өзі жібермейді және 112-ге жеткізбейді.',
  },
  en: {
    call: 'Call 112', callHint: 'If you have signal, call right away. The message below is for when calls do not go through.',
    where: 'Where you are', gps: 'Use GPS', gpsBusy: 'Locating…', gpsFail: 'GPS is unavailable. Enter coordinates or pick the nearest point.',
    near: 'Or the nearest route point', manual: 'Enter coordinates manually', lat: 'Latitude', lon: 'Longitude', group: 'Group and vehicle', people: 'People', car: 'Vehicle (make, colour, plate)',
    water: 'Water left, l', what: 'What happened', whatPh: 'For example: stuck in a salt flat, everyone is fine', msg: 'Message',
    status: 'Ready to send', copy: 'Copy', copied: 'Copied. Paste it into an SMS when you have signal.', sms: 'Open SMS',
    copyFail: 'Could not copy. Select the text and copy it manually.', len: 'characters', cut: 'The description was shortened to fit.',
    need: { coords: 'Enter coordinates', people: 'Enter the number of people', car: 'Describe the vehicle', water: 'Enter the water left' },
    plan: 'Route and return time', ret: 'Planned return time', retHint: 'Stored only on this device. Tell someone before you leave.',
    noTrip: 'No trip selected', share: 'Send the plan to someone', planText: 'My route', back: 'Back by',
    noDelivery: 'The app does not send messages itself and does not deliver them to 112.',
  },
};
const KEY = 'safetrip.sos';
type Draft = { lat: string; lon: string; people: string; car: string; water: string; note: string; returnAt: string };
function load(): Partial<Draft> {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v.replace(',', '.'))) ? null : Number(v.replace(',', '.')));

export default function SOS({ lang, trip, nodes, profile }: { lang: Lang; trip?: SavedTrip; nodes: GraphNode[]; profile: Profile }) {
  const t = S[lang];
  const saved = useMemo(load, []);
  const [d, setD] = useState<Draft>({
    lat: saved.lat ?? '', lon: saved.lon ?? '', note: saved.note ?? '', car: saved.car || profile.car || '',
    people: saved.people ?? String(trip?.input.people ?? ''), water: saved.water ?? String(trip?.input.water_l ?? ''),
    returnAt: saved.returnAt ?? '',
  });
  const [gps, setGps] = useState<'idle' | 'busy' | 'fail'>('idle');
  const [copy, setCopy] = useState<'' | 'ok' | 'fail'>('');
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => { setD({ ...d, [k]: e.target.value }); setCopy(''); };
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* только в памяти */ } }, [d]);

  const res = buildSos({ lat: num(d.lat), lon: num(d.lon), people: num(d.people), car: d.car.trim() || (trip ? `${trip.input.vehicle.drive} x${trip.input.vehicles ?? 1}` : ''), waterL: num(d.water), note: d.note });
  const routeNodes = trip ? [...new Set(trip.input.days.flatMap((x) => x.nodes))] : [];
  const pts = nodes.filter((n) => n.coords && (routeNodes.length === 0 || routeNodes.includes(n.id)));
  const nm = (id: string) => nodes.find((n) => n.id === id)?.name?.[lang] ?? id;

  function locate() {
    if (!navigator.geolocation) { setGps('fail'); return; }
    setGps('busy');
    navigator.geolocation.getCurrentPosition(
      (p) => { setD({ ...d, lat: p.coords.latitude.toFixed(5), lon: p.coords.longitude.toFixed(5) }); setGps('idle'); },
      () => setGps('fail'), { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 });
  }
  async function doCopy(text: string) {
    try { await navigator.clipboard.writeText(text); setCopy('ok'); } catch { setCopy('fail'); }
  }
  const planText = trip
    ? `${t.planText}: ${trip.title[lang]}, ${trip.input.days[0].start_at.slice(0, 16).replace('T', ' ')}.${d.returnAt ? ` ${t.back} ${d.returnAt.replace('T', ' ')}.` : ''}`
    : '';

  return (
    <div className="sos-page">
      <a className="call" href="tel:112">{t.call}</a>
      <p className="hint center">{t.callHint}</p>

      <label className="field sos-what">{t.what}<textarea rows={2} value={d.note} onChange={set('note')} placeholder={t.whatPh} /></label>

      <fieldset className="panel">
        <legend>{t.where}</legend>
        <button type="button" className="secondary wide" onClick={locate} disabled={gps === 'busy'}>{gps === 'busy' ? t.gpsBusy : t.gps}</button>
        {gps === 'fail' && <p className="notice">{t.gpsFail}</p>}
        {pts.length > 0 && (
          <label className="field">{t.near}
            <select value="" onChange={(e) => { const n = pts.find((x) => x.id === e.target.value); if (n?.coords) setD({ ...d, lon: String(n.coords[0]), lat: String(n.coords[1]) }); }}>
              <option value="">—</option>
              {pts.map((n) => <option key={n.id} value={n.id}>{n.name?.[lang] ?? n.id}</option>)}
            </select>
          </label>
        )}
        <details className="exact" open={!d.lat && !d.lon ? false : true}>
        <summary>{t.manual}</summary>
        <div className="grid2">
          <label className="field">{t.lat}<input inputMode="decimal" value={d.lat} onChange={set('lat')} placeholder="43.65" /></label>
          <label className="field">{t.lon}<input inputMode="decimal" value={d.lon} onChange={set('lon')} placeholder="51.17" /></label>
        </div>
        </details>
      </fieldset>

      <section className="sos-out" aria-live="polite">
        <div className="sos-status"><span>{t.msg}</span>{res.ok && <b>{t.status}</b>}</div>
        {res.ok ? (<>
          <output className="sos-text">{res.text}</output>
          <p className="hint">{res.text.length}/{MAX_SOS} {t.len}{res.truncated ? `. ${t.cut}` : ''}</p>
          <div className="sos-actions">
            <button type="button" className="primary" onClick={() => doCopy(res.text)}>{t.copy}</button>
            <a className="secondary" href={`sms:?body=${encodeURIComponent(res.text)}`}>{t.sms}</a>
          </div>
          {copy && <p className={copy === 'ok' ? 'ok-msg' : 'notice'}>{copy === 'ok' ? t.copied : t.copyFail}</p>}
        </>) : (
          <ul className="need">{res.missing.map((m) => <li key={m}>{t.need[m]}</li>)}</ul>
        )}
        <p className="hint">{t.noDelivery}</p>
      </section>


      <fieldset className="panel">
        <legend>{t.group}</legend>
        <div className="grid2">
          <label className="field">{t.people}<input inputMode="numeric" value={d.people} onChange={set('people')} /></label>
          <label className="field">{t.water}<input inputMode="decimal" value={d.water} onChange={set('water')} /></label>
        </div>
        <label className="field">{t.car}<input value={d.car} onChange={set('car')} /></label>
      </fieldset>

      <fieldset className="panel">
        <legend>{t.plan}</legend>
        {trip ? (
          <p><b>{trip.title[lang]}</b><br />
            <span className="muted">{trip.input.days[0].start_at.slice(8, 10)}.{trip.input.days[0].start_at.slice(5, 7)}, {trip.input.days[0].start_at.slice(11, 16)}</span></p>
        ) : <p className="muted">{t.noTrip}</p>}
        <label className="field">{t.ret}<input type="datetime-local" value={d.returnAt} onChange={set('returnAt')} /></label>
        <p className="hint">{t.retHint}</p>
        {trip && <a className="secondary wide" href={`sms:${profile.contactPhone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(planText)}`}>{t.share}{profile.contactName ? `: ${profile.contactName}` : ''}</a>}
      </fieldset>
    </div>
  );
}
