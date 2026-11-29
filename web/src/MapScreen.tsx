import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchGraph, type GeoJSON } from './api';
import type { L10n, Lang, SavedTrip } from './types';

const S = {
  ru: {
    layers: 'Слои', route: 'Мой маршрут', nocov: 'Нет связи', sor: 'Соры', fwd: 'Только 4×4', legend: 'Покрытие дорог',
    surf: { asphalt: 'Асфальт', grader: 'Грейдер', dirt: 'Грунт', offroad: 'Бездорожье' },
    types: { settlement: 'Посёлок', nature: 'Природа', sacred: 'Святыня', camp: 'Стоянка', junction: 'Развилка' },
    go: 'Поехать сюда', roads: 'Дороги отсюда', close: 'Закрыть', zoomIn: 'Приблизить', zoomOut: 'Отдалить', reset: 'Показать всё',
    note: 'Схема без подложки: работает без интернета.', km: 'км', fail: 'Не удалось загрузить карту. Запустите приложение через локальный сервер.',
    flags: { no_coverage: 'нет связи', sor: 'сор', requires_4wd: 'нужен 4×4', restricted: 'нужен пропуск' }, noRoute: 'Создайте поездку, чтобы увидеть её на карте.',
  },
  kk: {
    layers: 'Қабаттар', route: 'Менің маршрутым', nocov: 'Байланыс жоқ', sor: 'Сорлар', fwd: 'Тек 4×4', legend: 'Жол жабыны',
    surf: { asphalt: 'Асфальт', grader: 'Грейдер', dirt: 'Топырақ', offroad: 'Жолсыз' },
    types: { settlement: 'Елді мекен', nature: 'Табиғат', sacred: 'Киелі орын', camp: 'Тұрақ', junction: 'Айрық' },
    go: 'Осында бару', roads: 'Осыдан шығатын жолдар', close: 'Жабу', zoomIn: 'Жақындату', zoomOut: 'Алыстату', reset: 'Барлығын көрсету',
    note: 'Негізсіз сызба: интернетсіз жұмыс істейді.', km: 'км', fail: 'Карта жүктелмеді. Қолданбаны жергілікті сервер арқылы іске қосыңыз.',
    flags: { no_coverage: 'байланыс жоқ', sor: 'сор', requires_4wd: '4×4 керек', restricted: 'рұқсат керек' }, noRoute: 'Картада көру үшін сапар құрыңыз.',
  },
  en: {
    layers: 'Layers', route: 'My route', nocov: 'No coverage', sor: 'Salt flats', fwd: '4×4 only', legend: 'Road surface',
    surf: { asphalt: 'Asphalt', grader: 'Graded', dirt: 'Dirt', offroad: 'Off-road' },
    types: { settlement: 'Town', nature: 'Nature', sacred: 'Sacred site', camp: 'Camp', junction: 'Junction' },
    go: 'Go here', roads: 'Roads from here', close: 'Close', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Show all',
    note: 'Schematic without a base map: works offline.', km: 'km', fail: 'Could not load the map. Start the app through the local server.',
    flags: { no_coverage: 'no coverage', sor: 'salt flat', requires_4wd: '4×4 needed', restricted: 'permit needed' }, noRoute: 'Create a trip to see it on the map.',
  },
};
const SURF_COLOR: Record<string, string> = { asphalt: '#0f3d5c', grader: '#4f7f94', dirt: '#b0874f', offroad: '#b3261e' };
const TYPE_COLOR: Record<string, string> = { settlement: '#0f3d5c', nature: '#1e6b45', sacred: '#7a4fb0', camp: '#b0874f', junction: '#8a99a3' };

interface Node { id: string; x: number; y: number; name: L10n | null; type: string }
interface Edge { key: string; ids: string[]; a: string; b: string; km: number; surface: string; flags: Record<string, boolean> }
type Box = { x: number; y: number; w: number; h: number };

function build(gj: GeoJSON) {
  const pts: Record<string, [number, number]> = {};
  const meta: Record<string, { name: L10n | null; type: string }> = {};
  const edges: Record<string, Edge> = {};
  for (const f of gj.features) {
    const p = f.properties;
    if (f.geometry.type === 'Point' && p.node_id) {
      pts[String(p.node_id)] = f.geometry.coordinates as [number, number];
      meta[String(p.node_id)] = { name: (p.name as L10n) ?? null, type: String(p.type ?? 'junction') };
    } else if (f.geometry.type === 'LineString' && p.from) {
      const c = f.geometry.coordinates as number[][];
      const a = String(p.from), b = String(p.to);
      pts[a] ??= c[0] as [number, number]; pts[b] ??= c[c.length - 1] as [number, number];
      const key = [a, b].sort().join('|');
      const flags = Object.fromEntries(['offroad', 'requires_4wd', 'no_coverage', 'sor', 'open_terrain', 'restricted'].map((k) => [k, !!p[k]]));
      if (edges[key]) edges[key].ids.push(String(p.id));
      else edges[key] = { key, ids: [String(p.id)], a, b, km: Number(p.length_km), surface: String(p.surface), flags };
    }
  }
  const ll = Object.values(pts);
  const lat0 = ll.reduce((s, p) => s + p[1], 0) / Math.max(ll.length, 1);
  const k = Math.cos((lat0 * Math.PI) / 180);
  const nodes: Node[] = Object.entries(pts).map(([id, [lon, lat]]) => ({ id, x: lon * k * 100, y: -lat * 100, ...(meta[id] ?? { name: null, type: 'junction' }) }));
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const w0 = Math.max(...xs) - Math.min(...xs), h0 = Math.max(...ys) - Math.min(...ys);
  const padL = Math.max(15, w0 * 0.06), padR = Math.max(60, w0 * 0.22), padY = Math.max(25, h0 * 0.15);
  const full: Box = { x: Math.min(...xs) - padL, y: Math.min(...ys) - padY, w: w0 + padL + padR, h: h0 + 2 * padY };
  return { nodes, edges: Object.values(edges), full };
}

export default function MapScreen({ lang, trip, create }: { lang: Lang; trip?: SavedTrip; create: (place?: string) => void }) {
  const t = S[lang];
  const [gj, setGj] = useState<GeoJSON | null>(null);
  const [err, setErr] = useState(false);
  const [layers, setLayers] = useState({ route: true, nocov: true, sor: true, fwd: false });
  const [sel, setSel] = useState<Node | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);

  useEffect(() => { fetchGraph().then(setGj).catch(() => setErr(true)); }, []);
  const g = useMemo(() => (gj ? build(gj) : null), [gj]);
  useEffect(() => { if (g) setBox(g.full); }, [g]);
  const routeIds = useMemo(() => new Set(trip?.result.segments.flatMap((s) => s.edges ?? []) ?? []), [trip]);

  if (err) return <p className="notice">{t.fail}</p>;
  if (!g || !box) return <p className="muted">…</p>;
  const byId = Object.fromEntries(g.nodes.map((n) => [n.id, n]));
  const scale = box.w / 360; // единица толщины линий и шрифта относительно экрана
  const nm = (n: Node) => (n.name?.[lang] ?? n.id).replace(/\s*\(.*\)$/, '');
  // Подписи без наложений: сначала посёлки, затем святыни и природа; не помещается — подпись скрыта до приближения
  const PRI: Record<string, number> = { settlement: 0, sacred: 1, nature: 2, camp: 3, junction: 4 };
  const fs = 12 * scale, placed: [number, number, number, number][] = [];
  const shownLabel = new Set<string>();
  for (const n of [...g.nodes].sort((a, b) => (PRI[a.type] ?? 5) - (PRI[b.type] ?? 5))) {
    if ((n.type === 'junction' || n.type === 'camp') && box.w >= g.full.w / 2.5) continue;
    const r: [number, number, number, number] = [n.x + 9 * scale, n.y - fs * 0.8, n.x + 9 * scale + nm(n).length * fs * 0.58, n.y + fs * 0.35];
    if (placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
    placed.push(r); shownLabel.add(n.id);
  }

  const zoom = (f: number, cx = box.x + box.w / 2, cy = box.y + box.h / 2) => {
    const w = Math.min(Math.max(box.w * f, g.full.w / 12), g.full.w * 2);
    const h = (box.h * w) / box.w;
    setBox({ x: cx - ((cx - box.x) * w) / box.w, y: cy - ((cy - box.y) * h) / box.h, w, h });
  };
  const toSvg = (cx: number, cy: number) => {
    const r = svg.current!.getBoundingClientRect();
    const s = Math.max(box.w / r.width, box.h / r.height);
    return { x: box.x + (cx - r.left - (r.width - box.w / s) / 2) * s, y: box.y + (cy - r.top - (r.height - box.h / s) / 2) * s, s };
  };
  const onDown = (e: React.PointerEvent) => { pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved.current = false; };
  const onMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const ps = [...pointers.current.values()];
    if (ps.length === 2) {
      const other = ps.find((p) => p !== prev)!;
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y), d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 0 && d1 > 0) { const c = toSvg((e.clientX + other.x) / 2, (e.clientY + other.y) / 2); zoom(d0 / d1, c.x, c.y); }
    } else {
      const { s } = toSvg(0, 0);
      const dx = (e.clientX - prev.x) * s, dy = (e.clientY - prev.y) * s;
      if (Math.abs(dx) + Math.abs(dy) > 0) { moved.current = moved.current || Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > 3; setBox({ ...box, x: box.x - dx, y: box.y - dy }); }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: React.PointerEvent) => { pointers.current.delete(e.pointerId); };
  const onWheel = (e: React.WheelEvent) => { const c = toSvg(e.clientX, e.clientY); zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, c.x, c.y); };

  const out = sel ? g.edges.filter((e) => e.a === sel.id || e.b === sel.id) : [];
  const chip = (k: keyof typeof layers, label: string) => (
    <button key={k} aria-pressed={layers[k]} onClick={() => setLayers({ ...layers, [k]: !layers[k] })}>{label}</button>
  );

  return (
    <div className="map-page">
      <div className="chips" role="group" aria-label={t.layers}>
        {chip('route', t.route)}{chip('nocov', t.nocov)}{chip('sor', t.sor)}{chip('fwd', t.fwd)}
      </div>
      {layers.route && routeIds.size === 0 && <p className="hint">{t.noRoute}</p>}
      <div className="map-wrap" style={{ aspectRatio: `${g.full.w} / ${g.full.h}` }}>
        <svg ref={svg} className="map" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} preserveAspectRatio="xMidYMid meet"
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel} role="img" aria-label={t.legend}>
          {layers.nocov && g.edges.filter((e) => e.flags.no_coverage).map((e) => (
            <line key={`nc${e.key}`} x1={byId[e.a].x} y1={byId[e.a].y} x2={byId[e.b].x} y2={byId[e.b].y} stroke="#b3261e" strokeOpacity=".18" strokeWidth={14 * scale} strokeLinecap="round" />
          ))}
          {layers.route && g.edges.filter((e) => e.ids.some((i) => routeIds.has(i))).map((e) => (
            <line key={`r${e.key}`} x1={byId[e.a].x} y1={byId[e.a].y} x2={byId[e.b].x} y2={byId[e.b].y} stroke="#e3a21a" strokeWidth={9 * scale} strokeLinecap="round" />
          ))}
          {g.edges.map((e) => {
            const dim = layers.fwd && !e.flags.requires_4wd;
            return (
              <line key={e.key} x1={byId[e.a].x} y1={byId[e.a].y} x2={byId[e.b].x} y2={byId[e.b].y} stroke={SURF_COLOR[e.surface] ?? '#555'}
                strokeOpacity={dim ? 0.2 : 1} strokeWidth={(e.surface === 'asphalt' ? 3.5 : 2.5) * scale}
                strokeDasharray={e.surface === 'offroad' ? `${4 * scale} ${3 * scale}` : undefined} strokeLinecap="round" />
            );
          })}
          {layers.sor && g.edges.filter((e) => e.flags.sor).map((e) => (
            <circle key={`s${e.key}`} cx={(byId[e.a].x + byId[e.b].x) / 2} cy={(byId[e.a].y + byId[e.b].y) / 2} r={6 * scale} fill="#f6f3ea" stroke="#b0874f" strokeWidth={1.5 * scale} />
          ))}
          {g.nodes.map((n) => (
            <g key={n.id} className="map-node" onClick={() => { if (!moved.current) setSel(n); }}>
              <circle cx={n.x} cy={n.y} r={(n.type === 'junction' ? 3 : 7) * scale} fill={n.type === 'junction' ? '#fff' : TYPE_COLOR[n.type] ?? '#555'}
                stroke={sel?.id === n.id ? '#e3a21a' : '#fff'} strokeWidth={(sel?.id === n.id ? 3 : 2) * scale} />
              <circle cx={n.x} cy={n.y} r={16 * scale} fill="transparent" />
              {shownLabel.has(n.id) && (
                <text x={n.x + 10 * scale} y={n.y + 4 * scale} fontSize={12 * scale} className="map-label">{nm(n)}</text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className="map-zoom">
          <button aria-label={t.zoomIn} onClick={() => zoom(1 / 1.5)}>+</button>
          <button aria-label={t.zoomOut} onClick={() => zoom(1.5)}>−</button>
          <button aria-label={t.reset} onClick={() => setBox(g.full)}>⤢</button>
      </div>

      <details className="legend">
        <summary>{t.legend}</summary>
        <ul>
          {Object.entries(t.surf).map(([k, v]) => <li key={k}><i style={{ background: SURF_COLOR[k] }} />{v}</li>)}
          <li><i className="nc" />{t.nocov}</li><li><i className="sr" />{t.sor}</li><li><i className="rt" />{t.route}</li>
          {Object.entries(t.types).filter(([k]) => k !== 'junction').map(([k, v]) => <li key={k}><i className="dot" style={{ background: TYPE_COLOR[k] }} />{v}</li>)}
        </ul>
      </details>
      <p className="hint">{t.note}</p>

      {sel && (
        <section className="map-sheet" aria-label={nm(sel)}>
          <button className="close" onClick={() => setSel(null)} aria-label={t.close}>✕</button>
          <span className="muted">{t.types[sel.type as keyof typeof t.types] ?? sel.type}</span>
          <h2>{nm(sel)}</h2>
          {out.length > 0 && (<>
            <h3>{t.roads}</h3>
            <ul>{out.map((e) => {
              const other = byId[e.a === sel.id ? e.b : e.a];
              const fl = Object.entries(t.flags).filter(([k]) => e.flags[k]).map(([, v]) => v);
              return <li key={e.key}>{nm(other)}: {e.km} {t.km}, {t.surf[e.surface as keyof typeof t.surf] ?? e.surface}{fl.length ? `, ${fl.join(', ')}` : ''}</li>;
            })}</ul>
          </>)}
          {sel.type !== 'junction' && <button className="primary" onClick={() => create(sel.id)}>{t.go}</button>}
        </section>
      )}
    </div>
  );
}
