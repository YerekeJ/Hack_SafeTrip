"""CLI: python -m safetrip assess --trips trips.jsonl [--graph roads.geojson] --out assess.jsonl"""
import argparse
import json
import os
import sys

from .assess import assess_trip
from .graph import Graph

_GEO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data", "geo")
# граф по умолчанию: roads.geojson (OSM), иначе учебный граф Мангистау
DEFAULT_GRAPH = next((os.path.join(_GEO, f) for f in ("roads.geojson", "demo_mangystau.geojson")
                      if os.path.exists(os.path.join(_GEO, f))), os.path.join(_GEO, "roads.geojson"))


def main(argv=None):
    p = argparse.ArgumentParser(prog="safetrip")
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("assess", help="оценить поездки")
    a.add_argument("--trips", required=True)
    a.add_argument("--graph", default=DEFAULT_GRAPH)
    a.add_argument("--out", required=True)
    q = sub.add_parser("ask", help="помощник (модуль коллеги)")
    q.add_argument("--questions", required=True)
    q.add_argument("--graph", default=DEFAULT_GRAPH)
    q.add_argument("--out", required=True)
    q.add_argument("--trips", help="поездки для вопросов с trip_id (необязательно: берутся из data/trips и кэша assess)")
    q.add_argument("--baseline", action="store_true", help="простой базовый вариант для сравнения")
    args = p.parse_args(argv)

    graph = Graph.load(args.graph)
    if args.cmd == "ask":
        from .ask import answer_one, baseline_one, load_kb, load_trips
        kb = load_kb()
        near = (os.path.dirname(os.path.abspath(args.questions)), os.path.dirname(os.path.abspath(args.out)))
        trips = load_trips(args.trips, [d for d in near if not d.startswith('/dev')])
        with open(args.questions, encoding="utf-8") as fin, open(args.out, "w", encoding="utf-8") as fout:
            for n, line in enumerate(fin, 1):
                if not line.strip():
                    continue
                qid = None
                try:
                    q = json.loads(line)
                    qid = q.get("qid")
                    r = baseline_one(q, kb) if args.baseline else answer_one(q, kb, trips, graph)
                except Exception as e:  # плохая запись не роняет пакет
                    print(f"line {n}: {e}", file=sys.stderr)
                    r = {"answer": "", "citations": [], "abstained": True}
                fout.write(json.dumps({"qid": qid, **r}, ensure_ascii=False) + "\n")
        return 0

    from .ask import cache_trips
    trips_in = []
    with open(args.trips, encoding="utf-8") as fin, open(args.out, "w", encoding="utf-8") as fout:
        for n, line in enumerate(fin, 1):
            if not line.strip():
                continue
            try:
                trip = json.loads(line)
                trips_in.append(trip)
                res = assess_trip(trip, graph)
            except Exception as e:  # одна плохая запись не должна ронять весь пакет
                tid = None
                try:
                    tid = json.loads(line).get("trip_id")
                except Exception:
                    pass
                res = {"trip_id": tid, "risk": "insufficient_data", "missing": [f"invalid input: {e}"],
                       "segments": [], "factors": [], "mitigations": []}
                print(f"line {n}: {e}", file=sys.stderr)
            fout.write(json.dumps(res, ensure_ascii=False) + "\n")
    out_dir = os.path.dirname(os.path.abspath(args.out))
    cache_trips(trips_in, None if out_dir.startswith('/dev') else out_dir)
    return 0


if __name__ == "__main__":
    sys.exit(main())
