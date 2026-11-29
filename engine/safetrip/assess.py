"""Оценка поездки: расстояние, время, 12 факторов риска, уровень и меры (ТЗ 4.1–4.7)."""
from datetime import datetime, timedelta

from . import sun
from .mitigations import measures_for
from .texts import summaries

FOUR_WD = {"4wd", "awd", "4x4"}
NIGHT_TYPES = {"camp", "overnight", "settlement", "village", "ночёвка", "посёлок"}
RED_ALONE = {"fuel_gap", "sor_wet", "vehicle_mismatch"}


def _dt(s):
    return datetime.fromisoformat(s)


def _get(d, path):
    cur = d
    for k in path.split("."):
        if not isinstance(cur, dict) or cur.get(k) is None:
            return None
        cur = cur[k]
    return cur


def _required_missing(trip):
    req = ["days", "vehicle.drive", "vehicle.full_range_km", "vehicle.fuel_fraction", "vehicles", "people", "water_l", "weather"]
    missing = [p for p in req if _get(trip, p) is None]
    w = trip.get("weather")
    if isinstance(w, dict):
        missing += [f"weather.{k}" for k in ("temp_c", "gust_m_s", "rain_72h_mm") if w.get(k) is None]
    for i, day in enumerate(trip.get("days") or []):
        for k in ("day", "nodes", "start_at"):
            if day.get(k) in (None, "", []):
                missing.append(f"days[{i}].{k}")
    return missing


def _weather(trip, day, segment, edge_id):
    """Самая точная запись погоды: ребро+день > участок+день > день > общая."""
    w = trip.get("weather")
    if isinstance(w, dict):
        return w
    best, score = {}, -1
    for rec in w or []:
        if rec.get("day") not in (None, day):
            continue
        s = 0
        if rec.get("day") == day:
            s += 1
        if rec.get("edge") is not None:
            if rec["edge"] != edge_id:
                continue
            s += 4
        if rec.get("segment") is not None:
            if rec["segment"] != segment:
                continue
            s += 2
        if s > score:
            best, score = rec, s
    return best


class _Collector:
    def __init__(self):
        self.items, self.seen = [], set()

    def add(self, code, segment, day, evidence):
        key = (code, segment, day)
        if key in self.seen:
            return
        self.seen.add(key)
        self.items.append({"code": code, "segment": segment, "day": day, "evidence": evidence})


def _r1(x):
    return round(x + 1e-9, 1)


def assess_trip(trip, graph, include_edges=False):
    trip_id = trip.get("trip_id")
    missing = _required_missing(trip)
    if missing:
        return {"trip_id": trip_id, "risk": "insufficient_data", "missing": missing,
                "segments": [], "factors": [], "mitigations": []}

    days = sorted(trip["days"], key=lambda d: d["day"])
    veh = trip["vehicle"]
    fuel_nodes = {str(x) for x in trip.get("fuel_stations", [])}
    sacred = {str(x) for x in trip.get("sacred_points", [])}
    permit = {str(x) for x in trip.get("permit_zones", [])}
    node_types = {str(k): str(v).lower() for k, v in (trip.get("node_types") or {}).items()}
    windows = {}
    for d in days:
        for w in d.get("night_windows") or []:
            windows.setdefault(str(w["node"]), []).append((_dt(w["sunset_at"]), _dt(w["next_sunrise_at"])))
    f = _Collector()
    segments, steps = [], []  # steps: (day, segment, edge)
    arrivals = []  # (day, node, datetime)
    missing = []

    for d in days:
        nodes = [str(n) for n in d["nodes"]]
        t = _dt(d["start_at"])
        stops = {}
        for s in d.get("stops") or []:
            stops[str(s["node"])] = stops.get(str(s["node"]), 0) + float(s.get("duration_min", 0))
        day_drive = 0.0
        for a, b in zip(nodes, nodes[1:]):
            path = graph.shortest(a, b)
            if path is None:
                missing.append(f"route {a}->{b}")
                continue
            sid = f"{a}-{b}"
            dist = sum(e.length_km for e in path)
            drive = sum(e.drive_min for e in path)
            segments.append({"id": sid, "day": d["day"], "distance_km": _r1(dist), "drive_min": round(drive),
                             "edges": [e.id for e in path]})
            for e in path:
                steps.append((d["day"], sid, e))
            t += timedelta(minutes=drive)
            segments[-1]["arrive_at"] = t.isoformat()
            day_drive += drive
            arrivals.append((d["day"], b, t))
            t += timedelta(minutes=stops.get(b, 0))
        if day_drive > 480:
            f.add("long_drive", "day", d["day"], {"drive_min": round(day_drive), "limit_min": 480})

    if missing:
        return {"trip_id": trip_id, "risk": "insufficient_data", "missing": missing,
                "segments": [], "factors": [], "mitigations": []}

    # fuel_gap: интервалы между доступными заправками
    avail = float(veh["full_range_km"]) * float(veh["fuel_fraction"])
    start_node = steps[0][2].frm if steps else None
    run, run_start = 0.0, start_node
    for i, (day, _, e) in enumerate(steps):
        run += e.length_km
        last = i == len(steps) - 1
        if e.to in fuel_nodes or last:
            if run > 0.8 * avail:
                f.add("fuel_gap", f"{run_start}-{e.to}", day,
                      {"distance_km": _r1(run), "available_range_km": _r1(avail)})
            if e.to in fuel_nodes:
                avail, run, run_start = float(veh["full_range_km"]), 0.0, e.to

    # no_coverage_long: смежные рёбра без связи суммируются до первого ребра с покрытием
    run_km = run_min = 0.0
    run_start = None
    for i, (day, _, e) in enumerate(steps):
        if e.flags["no_coverage"]:
            if run_start is None:
                run_start = e.frm
            run_km += e.length_km
            run_min += e.drive_min
        nxt_covered = i == len(steps) - 1 or not steps[i + 1][2].flags["no_coverage"]
        if run_start is not None and nxt_covered:
            if run_km > 100 or run_min > 120:
                f.add("no_coverage_long", f"{run_start}-{e.to}", day,
                      {"distance_km": _r1(run_km), "drive_min": round(run_min)})
            run_km = run_min = 0.0
            run_start = None

    single = int(trip["vehicles"]) == 1
    is4wd = str(veh["drive"]).lower() in FOUR_WD
    for day, sid, e in steps:
        w = _weather(trip, day, sid, e.id)
        rain, gust = w.get("rain_72h_mm"), w.get("gust_m_s")
        if e.flags["sor"] and rain is not None and rain > 5:
            f.add("sor_wet", e.id, day, {"rain_72h_mm": rain, "limit_mm": 5})
        if single and e.flags["offroad"] and e.flags["no_coverage"]:
            f.add("single_vehicle_offroad", e.id, day, {"vehicles": 1})
        if e.flags["requires_4wd"] and not is4wd:
            f.add("vehicle_mismatch", e.id, day, {"drive": veh["drive"]})
        if e.flags["open_terrain"] and gust is not None and gust > 15:
            f.add("wind_dust", e.id, day, {"gust_m_s": gust, "limit_m_s": 15})
        if e.flags["restricted"] or e.id in permit or e.to in permit:
            f.add("permit_required", e.id, day, {})
        if e.to in sacred:
            f.add("sacred_site_rules", e.to, day, {"place": e.to})
    for s in sorted(sacred):
        if start_node == s:
            f.add("sacred_site_rules", s, days[0]["day"], {"place": s})

    # heat_water
    n_days = len(days)
    per_person = float(trip["water_l"]) / int(trip["people"]) / n_days
    for d in days:
        hot = [(sid, e) for day, sid, e in steps if day == d["day"]
               and (_weather(trip, day, sid, e.id).get("temp_c") or -99) > 38]
        if hot and per_person < 5:
            f.add("heat_water", hot[0][0], d["day"],
                  {"temp_c": _weather(trip, d["day"], hot[0][0], hot[0][1].id)["temp_c"],
                   "water_l_per_person_day": round(per_person, 2), "limit_l": 5})

    # after_sunset: прибытие в место ночёвки или посёлок строго между закатом и восходом
    for day, node, t in arrivals:
        night_point = node in windows or node_types.get(node) in NIGHT_TYPES
        if not night_point:
            continue
        wins = windows.get(node)
        if not wins and node in graph.coords:
            lon, lat = graph.coords[node]
            wins = []
            for dd in (t.date() - timedelta(days=1), t.date()):
                ss, sr = sun.sunset(dd, lat, lon), sun.sunrise(dd + timedelta(days=1), lat, lon)
                if ss and sr:
                    wins.append((ss, sr))
        for ss, sr in wins or []:
            if ss < t < sr:
                f.add("after_sunset", node, day, {"arrival": t.isoformat(), "sunset": ss.isoformat(),
                                                   "sunrise": sr.isoformat()})
                break

    # cliff_camp
    for c in trip.get("camps") or []:
        dist = c.get("cliff_distance_m")
        if dist is not None and dist < 30:
            f.add("cliff_camp", str(c.get("id") or c.get("node")), c.get("day", days[-1]["day"]),
                  {"cliff_distance_m": dist, "limit_m": 30})

    codes = {x["code"] for x in f.items}
    if codes & RED_ALONE or {"no_coverage_long", "single_vehicle_offroad"} <= codes:
        risk = "red"
    elif codes - {"sacred_site_rules"}:
        risk = "yellow"
    else:
        risk = "green"

    mitigations = measures_for(f.items, trip)
    out = {"trip_id": trip_id, "risk": risk,
           "segments": [{k: s[k] for k in (("id", "distance_km", "drive_min", "edges", "arrive_at") if include_edges
                                            else ("id", "distance_km", "drive_min"))} for s in segments],
           "factors": f.items, "mitigations": mitigations}
    out.update(summaries(risk, f.items, avail_start=float(veh["full_range_km"]) * float(veh["fuel_fraction"])))
    return out
