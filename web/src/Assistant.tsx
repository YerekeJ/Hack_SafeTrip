import { useEffect, useRef, useState } from 'react';
import type { KbPlace } from './places';
import type { Lang, SavedTrip } from './types';

const S = {
  ru: {
    intro: 'Отвечаю по базе мест и расчёту вашей поездки. Работаю без интернета. Если данных нет, так и скажу.',
    about: 'Вопрос о поездке', none: 'Без поездки', ph: 'Спросите про место или поездку', send: 'Спросить',
    nodata: 'Нет данных', src: 'Источник', calc: 'Расчёт поездки', openCalc: 'Открыть расчёт', thinking: 'Ищу…',
    err: 'Помощник не отвечает. Запустите приложение через локальный сервер.', clear: 'Очистить',
    sugg: ['Можно ли фотографировать в Бекет-Ате?', 'Успею до заката?', 'Будет ли связь по дороге?', 'Хватит топлива?', 'Что взять в Бозжыру за въезд?'],
    fields: { description: 'описание', rules: 'правила', safety: 'безопасность', road: 'дорога', opening_hours: 'часы работы', services: 'услуги', coverage: 'связь' },
    parts: { route: 'маршрут', fuel: 'топливо', coverage: 'связь', vehicle: 'привод', long_drive: 'время за рулём', sor: 'сор' },
  },
  kk: {
    intro: 'Орындар базасы мен сапарыңыздың есебі бойынша жауап беремін. Интернетсіз жұмыс істеймін. Дерек болмаса, солай айтамын.',
    about: 'Сапар туралы сұрақ', none: 'Сапарсыз', ph: 'Орын немесе сапар туралы сұраңыз', send: 'Сұрау',
    nodata: 'Дерек жоқ', src: 'Дереккөз', calc: 'Сапар есебі', openCalc: 'Есепті ашу', thinking: 'Іздеп жатырмын…',
    err: 'Көмекші жауап бермейді. Қолданбаны жергілікті сервер арқылы іске қосыңыз.', clear: 'Тазалау',
    sugg: ['Бекет атада суретке түсіруге бола ма?', 'Күн батпай жетемін бе?', 'Жолда байланыс бола ма?', 'Жанармай жете ме?'],
    fields: { description: 'сипаттама', rules: 'ережелер', safety: 'қауіпсіздік', road: 'жол', opening_hours: 'жұмыс уақыты', services: 'қызметтер', coverage: 'байланыс' },
    parts: { route: 'маршрут', fuel: 'жанармай', coverage: 'байланыс', vehicle: 'жетек', long_drive: 'рөлдегі уақыт', sor: 'сор' },
  },
  en: {
    intro: 'I answer from the places database and your trip calculation. I work offline. If there is no data, I will say so.',
    about: 'Question about a trip', none: 'No trip', ph: 'Ask about a place or your trip', send: 'Ask',
    nodata: 'No data', src: 'Source', calc: 'Trip calculation', openCalc: 'Open calculation', thinking: 'Searching…',
    err: 'The assistant is not responding. Start the app through the local server.', clear: 'Clear',
    sugg: ['Can I take photos at Beket-Ata?', 'Will I make it before sunset?', 'Will there be signal on the way?', 'Is my fuel enough?'],
    fields: { description: 'description', rules: 'rules', safety: 'safety', road: 'road', opening_hours: 'hours', services: 'services', coverage: 'signal' },
    parts: { route: 'route', fuel: 'fuel', coverage: 'signal', vehicle: 'drive', long_drive: 'driving time', sor: 'salt flat' },
  },
};
interface Msg { who: 'me' | 'bot'; text: string; citations?: string[]; abstained?: boolean; tripId?: string; error?: boolean }

export default function Assistant({ lang, trips, current, places, openTrip }:
  { lang: Lang; trips: SavedTrip[]; current?: SavedTrip | null; places: KbPlace[]; openTrip: (t: SavedTrip) => void }) {
  const t = S[lang];
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [tripId, setTripId] = useState<string>(current?.id ?? trips[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [openSrc, setOpenSrc] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy]);
  const trip = trips.find((x) => x.id === tripId);

  async function ask(q: string) {
    if (!q.trim() || busy) return;
    setMsgs((m) => [...m, { who: 'me', text: q }]); setText(''); setBusy(true);
    try {
      const r = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, question: q, context: trip ? { trip_id: trip.id, now: trip.input.days[0].start_at } : {}, trip: trip?.input }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setMsgs((m) => [...m, { who: 'bot', text: d.answer, citations: d.citations, abstained: d.abstained, tripId: trip?.id }]);
    } catch {
      setMsgs((m) => [...m, { who: 'bot', text: t.err, error: true }]);
    } finally { setBusy(false); }
  }

  const label = (c: string) => {
    const kb = c.match(/^kb:place:([a-z0-9_]+)#(\w+)$/);
    if (kb) {
      const p = places.find((x) => x.id === kb[1]);
      return `${p ? p.names[lang] || p.names.ru : kb[1]} · ${t.fields[kb[2] as keyof typeof t.fields] ?? kb[2]}`;
    }
    const cc = c.match(/^calc:([^#]+)#(\w+)$/);
    return cc ? `${t.calc} · ${t.parts[cc[2] as keyof typeof t.parts] ?? cc[2]}` : c;
  };

  function Source({ c, m }: { c: string; m: Msg }) {
    const kb = c.match(/^kb:place:([a-z0-9_]+)#(\w+)$/);
    if (kb) {
      const p = places.find((x) => x.id === kb[1]);
      if (!p) return null;
      const f = p.fields[kb[2]];
      const srcs = p.sources.filter((s) => !s.fields || s.fields.includes(kb[2]));
      return (
        <div className="src-card">
          <p>{f?.[lang] || f?.ru}</p>
          <p className="muted">{t.src}: {(srcs.length ? srcs : p.sources).slice(0, 3).map((s, i) => (
            <span key={s.url}>{i ? ', ' : ''}<a href={s.url} target="_blank" rel="noreferrer">{s.title || new URL(s.url).hostname}</a>{s.date ? ` (${s.date})` : ''}</span>
          ))}</p>
        </div>
      );
    }
    const tr = trips.find((x) => x.id === m.tripId);
    return tr ? <div className="src-card"><button className="secondary" onClick={() => openTrip(tr)}>{t.openCalc}: {tr.title[lang]}</button></div> : null;
  }

  return (
    <div className="chat">
      <p className="hint">{t.intro}</p>
      {trips.length > 0 && (
        <label className="field">{t.about}
          <select value={tripId} onChange={(e) => setTripId(e.target.value)}>
            <option value="">{t.none}</option>
            {trips.map((x) => <option key={x.id} value={x.id}>{x.title[lang]}, {x.input.days[0].start_at.slice(8, 10)}.{x.input.days[0].start_at.slice(5, 7)}</option>)}
          </select>
        </label>
      )}
      <div className="msgs" aria-live="polite">
        {msgs.length === 0 && (
          <div className="sugg">{t.sugg.filter((s, i) => trip || i === 0 || i === 4).map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.who} ${m.abstained ? 'abst' : ''} ${m.error ? 'err' : ''}`}>
            {m.abstained && <span className="tag">{t.nodata}</span>}
            <p>{m.text}</p>
            {m.citations && m.citations.length > 0 && (
              <div className="cits">{m.citations.map((c) => {
                const key = `${i}|${c}`;
                return (
                  <div key={c}>
                    <button className="cit" aria-expanded={openSrc === key} onClick={() => setOpenSrc(openSrc === key ? null : key)}>{label(c)}</button>
                    {openSrc === key && <Source c={c} m={m} />}
                  </div>
                );
              })}</div>
            )}
          </div>
        ))}
        {busy && <div className="msg bot"><p className="muted">{t.thinking}</p></div>}
        <div ref={end} />
      </div>
      <form className="ask-bar" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.ph} aria-label={t.ph} />
        <button className="primary" disabled={busy || !text.trim()}>{t.send}</button>
      </form>
      {msgs.length > 0 && <button className="text" onClick={() => setMsgs([])}>{t.clear}</button>}
    </div>
  );
}
