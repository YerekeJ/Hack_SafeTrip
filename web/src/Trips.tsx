import { byDanger } from './explain';
import { dict } from './i18n';
import type { Lang, SavedTrip } from './types';

const S = {
  ru: { empty: 'Поездок пока нет. Создайте первую: проверка займёт минуту.', create: 'Создать поездку', del: 'Удалить' },
  kk: { empty: 'Әзірге сапар жоқ. Біріншісін құрыңыз: тексеру бір минут алады.', create: 'Сапар құру', del: 'Жою' },
  en: { empty: 'No trips yet. Create your first one: the check takes a minute.', create: 'Create a trip', del: 'Delete' },
};

export default function Trips({ lang, trips, open, create, remove }:
  { lang: Lang; trips: SavedTrip[]; open: (t: SavedTrip) => void; create: () => void; remove: (id: string) => void }) {
  const s = S[lang], d = dict[lang];
  if (trips.length === 0) return (
    <section className="empty-state"><p>{s.empty}</p><button className="primary" onClick={create}>{s.create}</button></section>
  );
  return (
    <ul className="trip-list">{trips.map((tr) => {
      const km = tr.result.segments.reduce((a, x) => a + x.distance_km, 0);
      return (
        <li key={tr.id}>
          <button className={`trip ${tr.result.risk}`} onClick={() => open(tr)}>
            <span className="trip-risk">{d.level[tr.result.risk]}</span>
            <strong>{tr.title[lang]}</strong>
            {(() => { const f = [...tr.result.factors].sort(byDanger)[0]; return f ? <span className="trip-reason">{d.factors[f.code]}{tr.result.factors.length > 1 ? ` +${tr.result.factors.length - 1}` : ''}</span> : null; })()}
            <span className="muted">{tr.input.days[0].start_at.slice(8, 10)}.{tr.input.days[0].start_at.slice(5, 7)}, {tr.input.days[0].start_at.slice(11, 16)}{km ? ` · ${Math.round(km)} ${d.km}` : ''}</span>
          </button>
          <button className="text del" onClick={() => remove(tr.id)} aria-label={`${s.del}: ${tr.title[lang]}`}>{s.del}</button>
        </li>
      );
    })}</ul>
  );
}
