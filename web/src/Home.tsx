import { useState } from 'react';
import Art from './Art';
import { byDanger } from './explain';
import { dict } from './i18n';
import { t001 } from './mocks';
import { places, type Place } from './places';
import type { Lang, SavedTrip } from './types';
import { ui, type Page } from './ui';

export default function Home({ lang, go, latest, openTrip, create }:
  { lang: Lang; go: (p: Page) => void; latest?: SavedTrip; openTrip: (t: SavedTrip | null) => void; create: (place?: string) => void }) {
  const t = ui[lang];
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | Place['kind']>('all');
  const [open, setOpen] = useState<Place | null>(null);
  const seg = t001.segments[0];
  const norm = (s: string) => s.toLowerCase().replace(/[-\s]/g, '').replace(/ұ/g, 'у').replace(/й/g, 'и');
  const shown = places.filter((p) => (kind === 'all' || p.kind === kind) && Object.values(p.name).some((n) => norm(n).includes(norm(query))));

  return (
    <>
      <section className="hero">
        <Art id="hero" />
        <div className="hero-text">
          <h2>{t.hero}</h2>
          <p>{t.heroSub}</p>
        </div>
      </section>
      <input className="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} />

      <div className="row-head"><h3>{t.places}</h3></div>
      <div className="chips">{(['all', 'nature', 'sacred'] as const).map((k) => (
        <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>{t.kinds[k]}</button>
      ))}</div>
      {shown.length === 0 ? <p className="empty">{t.notFound}</p> : (
        <div className="places">{shown.map((p) => (
          <button key={p.id} className="place" onClick={() => setOpen(p)}>
            <Art id={p.id} />
            <span className="place-body">
              <strong>{p.name[lang]}</strong>
              <span>≈ {p.km} {dict[lang].km} {t.fromAktau}</span>
              <em>{p.warn[lang]}</em>
            </span>
          </button>
        ))}</div>
      )}

      <div className="row-head"><h3>{t.myTrip}</h3><button className="text" onClick={() => go('trips')}>{t.all}</button></div>
      {latest ? (
        <button className={`trip ${latest.result.risk}`} onClick={() => openTrip(latest)}>
          <span className="trip-risk">{dict[lang].level[latest.result.risk]}</span>
          <strong>{latest.title[lang]}</strong>
          {(() => { const f = [...latest.result.factors].sort(byDanger)[0]; return f ? <span className="trip-reason">{dict[lang].factors[f.code]}</span> : null; })()}
          <span className="muted">{latest.input.days[0].start_at.slice(8, 10)}.{latest.input.days[0].start_at.slice(5, 7)}, {latest.input.days[0].start_at.slice(11, 16)}</span>
        </button>
      ) : (
        <button className="trip red" onClick={() => openTrip(null)}>
          <span className="trip-risk">{dict[lang].level[t001.risk]}</span>
          <strong>{t.sample} {t001.trip_id}</strong>
          <span>{seg.id}, {seg.distance_km} {dict[lang].km}, {seg.drive_min} {dict[lang].min}</span>
        </button>
      )}

      <div className="row-head"><h3>{t.before}</h3></div>
      <div className="checks">{t.tips.map((x) => (
        <label key={x}><input type="checkbox" /> <span>{x}</span></label>
      ))}</div>

      {open && (
        <dialog ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={() => setOpen(null)} aria-label={open.name[lang]}>
          <Art id={open.id} />
          <button className="close" onClick={() => setOpen(null)} aria-label={t.close}>✕</button>
          <div className="sheet">
            <h2>{open.name[lang]}</h2>
            <ul>{open.facts[lang].map((f) => <li key={f}>{f}</li>)}</ul>
            <p className="muted">{t.source}: <a href={open.source} target="_blank" rel="noreferrer">{open.sourceName}</a>, {open.date}</p>
            <button className="primary" onClick={() => { const id = open.id === 'beket' ? 'beket' : open.id; setOpen(null); create(id); }}>{t.newTrip}</button>
          </div>
        </dialog>
      )}
    </>
  );
}
