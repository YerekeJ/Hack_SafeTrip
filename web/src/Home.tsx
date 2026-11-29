import { useEffect, useState } from 'react';
import Art, { artFor } from './Art';
import { dict } from './i18n';
import { fetchPlaces, field, fieldOrRu, GENERAL_RULES, GENERAL_RULES_SOURCE, matches, placeName, type KbPlace } from './places';
import type { Lang } from './types';
import type { ReactNode } from 'react';
import { ui, type Page } from './ui';

export default function Home({ lang, create, banner }: { lang: Lang; create: (place?: string) => void; banner?: ReactNode }) {
  const t = ui[lang];
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'nature' | 'sacred' | 'museum' | 'settlement'>('all');
  const [open, setOpen] = useState<KbPlace | null>(null);
  const [places, setPlaces] = useState<KbPlace[] | null>(null);
  useEffect(() => { fetchPlaces().then(setPlaces).catch(() => setPlaces([])); }, []);
  const shown = (places ?? []).filter((p) => p.type !== 'settlement' && (kind === 'all' || p.type === kind) && matches(p, query));
  const label = (p: KbPlace) => ({ sacred: t.kinds.sacred, nature: t.kinds.nature, museum: t.kinds.museum, settlement: t.kinds.settlement } as Record<string, string>)[p.type] ?? '';

  return (
    <>
      {banner}
      <section className="hero">
        <Art id="hero" />
        <div className="hero-text">
          <h2>{t.hero}</h2>
          <p>{t.heroSub}</p>
        </div>
      </section>
      <input className="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} />

      <div className="row-head"><h3>{t.places}</h3></div>
      <div className="chips">{(['all', 'sacred', 'nature', 'museum'] as const).map((k) => (
        <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>{t.kinds[k]}</button>
      ))}</div>
      {places === null ? <p className="muted">…</p> : shown.length === 0 ? <p className="empty">{t.notFound}</p> : (
        <div className="places">{shown.map((p) => (
          <button key={p.id} className="place" onClick={() => setOpen(p)}>
            <Art id={artFor(p.id, p.type)} />
            <span className="place-body">
              <span className="place-type">{label(p)}</span>
              <strong>{placeName(p, lang)}</strong>
              {p.distance_km ? <span>≈ {p.distance_km} {dict[lang].km} {t.fromAktau}</span> : null}
              {p.coverage_level && p.coverage_level !== 'unknown' && <span className={`cov ${p.coverage_level}`}>{t.cov[p.coverage_level]}</span>}
            </span>
          </button>
        ))}</div>
      )}

      {open && (
        <dialog ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={() => setOpen(null)} aria-label={placeName(open, lang)}>
          <Art id={artFor(open.id, open.type)} />
          <button className="close" onClick={() => setOpen(null)} aria-label={t.close}>✕</button>
          <div className="sheet">
            <span className="place-type">{label(open)}</span>
            <h2>{placeName(open, lang)}</h2>
            {(() => { const d = fieldOrRu(open, 'description', lang); return d.text ? <p className="lead">{d.text}{d.fallback && <span className="hint block">{t.onlyRu}</span>}</p> : null; })()}
            {open.district && <p className="muted">{open.district}</p>}
            {([['coverage', t.f.coverage], ['safety', t.f.safety], ['rules', t.f.rules], ['road', t.f.road], ['opening_hours', t.f.hours], ['services', t.f.services]] as const).map(([k, title]) => {
              const v = fieldOrRu(open, k, lang);
              return v.text ? <section key={k} className={`fact ${k}`}><h4>{title}</h4><p>{v.text}</p></section> : null;
            })}
            {open.type === 'sacred' && !fieldOrRu(open, 'rules', lang).text && (
              <section className="fact rules"><h4>{t.f.rules}</h4><p>{GENERAL_RULES[lang]} <a href={GENERAL_RULES_SOURCE} target="_blank" rel="noreferrer">{t.source}</a></p></section>
            )}
            <details className="src">
              <summary>{t.source}: {open.sources.length}, {t.collected} {open.date}</summary>
              <ul>{open.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title || new URL(s.url).hostname}</a>{s.date ? `, ${s.date}` : ''}</li>)}</ul>
            </details>
            {open.node && <button className="primary" onClick={() => { const n = open.node!; setOpen(null); create(n); }}>{t.newTrip}</button>}
          </div>
        </dialog>
      )}
    </>
  );
}
