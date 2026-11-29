"""CLI: python -m safetrip assess --trips trips.jsonl [--graph roads.geojson] --out assess.jsonl"""
import argparse
import json
import os
import sys

from .assess import assess_trip
from .graph import Graph

DEFAULT_GRAPH = os.path.join(os.path.dirname(__file__), "..", "..", "data", "geo", "roads.geojson")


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
    args = p.parse_args(argv)

    if args.cmd == "ask":
        print("ask: подключается модуль помощника (в разработке)", file=sys.stderr)
        return 2

    graph = Graph.load(args.graph)
    with open(args.trips, encoding="utf-8") as fin, open(args.out, "w", encoding="utf-8") as fout:
        for n, line in enumerate(fin, 1):
            if not line.strip():
                continue
            try:
                trip = json.loads(line)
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
    return 0


if __name__ == "__main__":
    sys.exit(main())
