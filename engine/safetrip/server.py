"""Локальный сервер для демо: раздаёт фронт и отвечает на POST /api/assess. Работает без интернета."""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from .assess import assess_trip
from .graph import Graph
from .mitigations import load as load_mitigations
from .ask import answer_one, load_kb, load_trips

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STATIC = os.environ.get("SAFETRIP_STATIC", os.path.join(ROOT, "web", "dist"))
GRAPH_PATH = os.environ.get("SAFETRIP_GRAPH") or next(
    p for p in (os.path.join(ROOT, "data", "geo", "roads.geojson"),
                os.path.join(ROOT, "data", "geo", "demo_mangystau.geojson"),
                os.path.join(ROOT, "data", "geo", "sample_t001.geojson")) if os.path.exists(p))
GRAPH = Graph.load(GRAPH_PATH)
KB = load_kb()
with open(GRAPH_PATH, encoding="utf-8") as _f:
    _meta = json.load(_f)
GRAPH_UPDATED = _meta.get("updated")
GRAPH_NOTE = _meta.get("note")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=STATIC, **kw)

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            return self._json(200, {"ok": True, "graph": os.path.basename(GRAPH_PATH),
                                    "nodes": len(set(GRAPH.out) | {e.to for e in GRAPH.edges.values()}),
                                    "edges": len(GRAPH.edges),
                                    "updated": GRAPH_UPDATED, "note": GRAPH_NOTE})
        if self.path == "/api/nodes":
            ids = sorted(set(GRAPH.out) | {e.to for e in GRAPH.edges.values()})
            return self._json(200, [{"id": i, **GRAPH.nodes.get(i, {"name": None, "type": None}),
                                     "coords": GRAPH.coords.get(i)} for i in ids])
        if self.path == "/api/graph":
            with open(GRAPH_PATH, "rb") as fh:
                body = fh.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/geo+json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return None
        if self.path == "/api/places":
            kb = os.path.join(ROOT, "data", "kb", "places.jsonl")
            items = []
            if os.path.exists(kb):
                with open(kb, encoding="utf-8") as fh:
                    items = [json.loads(l) for l in fh if l.strip()]
            return self._json(200, items)
        if self.path == "/api/mitigations":
            return self._json(200, {k: {l: v[f"text_{l}"] for l in ("ru", "kk", "en")} for k, v in load_mitigations().items()})
        if not self.path.startswith("/api/") and not os.path.exists(os.path.join(STATIC, self.path.split("?")[0].lstrip("/"))):
            self.path = "/index.html"  # маршруты одностраничного приложения
        return super().do_GET()

    def do_POST(self):
        if self.path == "/api/ask":
            try:
                n = int(self.headers.get("Content-Length", 0))
                body = json.loads(self.rfile.read(n) or b"{}")
                trips = load_trips()
                if isinstance(body.get("trip"), dict) and body["trip"].get("trip_id"):
                    trips[body["trip"]["trip_id"]] = body["trip"]
                q = {"qid": body.get("qid", "ui"), "lang": body.get("lang", "ru"), "question": body.get("question", ""),
                     "context": body.get("context") or {}}
                return self._json(200, answer_one(q, KB, trips, GRAPH))
            except Exception as e:
                return self._json(400, {"error": str(e)})
        if self.path != "/api/assess":
            return self._json(404, {"error": "not found"})
        try:
            n = int(self.headers.get("Content-Length", 0))
            trip = json.loads(self.rfile.read(n) or b"{}")
            return self._json(200, assess_trip(trip, GRAPH, include_edges=True))
        except Exception as e:
            return self._json(400, {"error": str(e)})


def main():
    port = int(os.environ.get("PORT", "8080"))
    print(f"SafeTrip: http://localhost:{port}  (граф: {GRAPH_PATH})", flush=True)
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()


if __name__ == "__main__":
    main()
