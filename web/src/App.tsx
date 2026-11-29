import { useEffect, useState } from 'react';
import Home from './Home';
import { dict } from './i18n';
import { t001 } from './mocks';
import RiskScreen from './RiskScreen';
import type { Lang } from './types';
import { ui, type Page } from './ui';

const icons: Record<string, string> = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14',
  create: 'M12 5v14M5 12h14',
  trips: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  profile: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9c1-4 4-6 8-6s7 2 8 6',
};
const tabs = ['home', 'map', 'create', 'trips', 'profile'] as const;

export default function App() {
  const [lang, setLang] = useState<Lang>('ru');
  const [page, setPage] = useState<Page>('home');
  const [online, setOnline] = useState(navigator.onLine);
  const t = ui[lang];

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { window.scrollTo(0, 0); }, [page]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  return (
    <main>
      <header>
        <div>
          <h1>{page === 'home' ? 'SafeTrip Mangystau' : t[page]}</h1>
          <span className={`net ${online ? 'on' : ''}`}>● {online ? t.online : t.offline}</span>
        </div>
        <div className="top">
          <button className="lang" aria-label="Тіл / Язык / Language" onClick={() => setLang(lang === 'ru' ? 'kk' : lang === 'kk' ? 'en' : 'ru')}>{lang.toUpperCase()}</button>
          <button className="sos" aria-label={t.sosHint} onClick={() => setPage('sos')}>SOS</button>
        </div>
      </header>

      {page === 'home' && <Home lang={lang} go={setPage} />}
      {page === 'risk' && <RiskScreen result={t001} lang={lang} />}
      {page !== 'home' && page !== 'risk' && (
        <section className="card">
          <p>{t.soon}</p>
          {page === 'sos' && <p><a className="call" href="tel:112">{t.call}</a></p>}
          <button onClick={() => setPage('home')}>← {t.back}</button>
        </section>
      )}

      <footer>{dict[lang].changes}<br />{dict[lang].dataDate}: {dict[lang].noDate}</footer>

      {page !== 'assistant' && (
        <button className="fab" aria-label={t.assistant} onClick={() => setPage('assistant')}>✦</button>
      )}
      <nav className="tabs">{tabs.map((p) => (
        <button key={p} className={p === 'create' ? 'plus' : ''} aria-current={p === page ? 'page' : undefined} onClick={() => setPage(p)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[p]} /></svg>
          <span>{t[p]}</span>
        </button>
      ))}</nav>
    </main>
  );
}
