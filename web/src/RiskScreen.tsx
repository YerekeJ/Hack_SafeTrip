import { dict } from './i18n';
import type { AssessResult, Lang } from './types';

const icon = { red: '⛔', yellow: '⚠️', green: '✅', insufficient_data: '❔' };

export default function RiskScreen({ result, lang }: { result: AssessResult; lang: Lang }) {
  const t = dict[lang];
  const summary = result[`summary_${lang}`];
  return (
    <>
      <section className={`level ${result.risk}`} role="status">
        <span aria-hidden="true">{icon[result.risk]}</span>
        <h2>{t.level[result.risk]}</h2>
      </section>

      {result.risk === 'insufficient_data' ? (
        <section className="card">
          <h3>{t.missing}</h3>
          {result.missing?.map((m) => <p key={m}><code>{m}</code></p>)}
        </section>
      ) : (
        <>
          {summary && <p className="summary">{summary}</p>}
          <section className="card">
            <h3>{t.why}</h3>
            {result.factors.length === 0 && <p>{t.none}</p>}
            {result.factors.map((f) => (
              <div key={`${f.code}-${f.segment}-${f.day}`}>
                <strong>{t.factors[f.code] ?? f.code}</strong>
                <p className="muted">{t.day} {f.day} · {t.segment} {f.segment}</p>
                <dl>
                  {Object.entries(f.evidence).map(([k, v]) => (
                    <div key={k}><dt>{t.evidence[k] ?? k}</dt><dd>{v}{k.endsWith('_km') ? ` ${t.km}` : ''}</dd></div>
                  ))}
                </dl>
              </div>
            ))}
          </section>
          {result.mitigations.length > 0 && (
            <section className="card">
              <h3>{t.todo}</h3>
              <ul>{result.mitigations.map((m) => <li key={m.code}>{t.mitigations[m.code] ?? m.code}</li>)}</ul>
            </section>
          )}
          <section className="card">
            <h3>{t.route}</h3>
            {result.segments.map((s) => <p key={s.id}>{s.id}: {s.distance_km} {t.km}, {s.drive_min} {t.min}</p>)}
          </section>
        </>
      )}
    </>
  );
}
