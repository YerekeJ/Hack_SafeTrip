import { useEffect, useState } from 'react';
import { deleteTrip, fetchMitigations, fetchNodes, loadProfile, loadTrips, saveTrip } from './api';
import MapScreen from './MapScreen';
import Profile from './Profile';
import CreateTrip from './CreateTrip';
import Assistant from './Assistant';
import Home from './Home';
import PlanBanner from './PlanBanner';
import { loadPlan, type ActivePlan } from './plan';
import { fetchPlaces, type KbPlace } from './places';
import SOS from './SOS';
import Trips from './Trips';
import { dict } from './i18n';
import { t001 } from './mocks';
import RiskScreen from './RiskScreen';
import type { GraphNode, L10n, Lang, SavedTrip } from './types';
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
  const [trips, setTrips] = useState<SavedTrip[]>(loadTrips);
  const [current, setCurrent] = useState<SavedTrip | null>(null);
  const [preset, setPreset] = useState<string | undefined>();
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [profile, setProfile] = useState(loadProfile);
  const [plan, setPlan] = useState<ActivePlan | null>(loadPlan);
  const [places, setPlaces] = useState<KbPlace[]>([]);
  useEffect(() => { fetchPlaces().then(setPlaces).catch(() => {}); }, []);
  const [texts, setTexts] = useState<Record<string, L10n>>({});
  useEffect(() => {
    fetchNodes().then(setNodes).catch(() => {});
    fetchMitigations().then(setTexts).catch(() => {});
  }, []);
  const openTrip = (tr: SavedTrip | null) => { setCurrent(tr); setPage('risk'); };
  const create = (place?: string) => { setPreset(place); setPage('create'); };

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

      {page === 'home' && <Home lang={lang} create={create}
        banner={plan ? <PlanBanner lang={lang} plan={plan} setPlan={setPlan} onSos={() => setPage('sos')} /> : null} />}
      {page === 'risk' && (current
        ? <RiskScreen result={current.result} lang={lang} title={current.title[lang]} nodes={nodes} texts={texts} startAt={current.input.days[0].start_at}
            onEdit={() => create(current.input.days[0].nodes[1])} onSos={() => setPage('sos')}
            trip={current} places={places} profile={profile} setProfile={setProfile} onPlan={setPlan} />
        : <RiskScreen result={t001} lang={lang} title={`${dict[lang].demo} T-001`} texts={texts} startAt="2026-11-28T14:00:00+05:00" onEdit={() => create()} />)}
      {page === 'create' && <CreateTrip lang={lang} preset={preset} profile={profile} onDone={(tr) => { setTrips(saveTrip(tr)); openTrip(tr); }} />}
      {page === 'trips' && <Trips lang={lang} trips={trips} open={openTrip} create={() => create()} remove={(id) => setTrips(deleteTrip(id))} />}
      {page === 'sos' && <SOS lang={lang} trip={current ?? trips[0]} nodes={nodes} profile={profile} />}
      {page === 'map' && <MapScreen lang={lang} trip={current ?? trips[0]} create={create} />}
      {page === 'profile' && <Profile lang={lang} setLang={setLang} profile={profile} setProfile={setProfile} onCleared={() => { setTrips([]); setCurrent(null); setProfile(loadProfile()); }} />}
      {page === 'assistant' && <Assistant lang={lang} trips={trips} current={current} places={places} openTrip={openTrip} />}
      {!['home', 'risk', 'create', 'trips', 'sos', 'map', 'profile', 'assistant'].includes(page) && (
        <section className="card">
          <p>{t.soon}</p>
          <button onClick={() => setPage('home')}>← {t.back}</button>
        </section>
      )}


      {!['assistant', 'create', 'sos'].includes(page) && (
        <button className="fab" aria-label={t.assistant} onClick={() => setPage('assistant')}>✦</button>
      )}
      <nav className="tabs">{tabs.map((p) => (
        <button key={p} className={p === 'create' ? 'plus' : ''} aria-current={p === page ? 'page' : undefined} onClick={() => (p === 'create' ? create() : setPage(p))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[p]} /></svg>
          <span>{t[p]}</span>
        </button>
      ))}</nav>
    </main>
  );
}
