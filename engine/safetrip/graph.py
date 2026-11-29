"""Граф дорог: направленные рёбра из GeoJSON, кратчайший путь (ТЗ 4.1)."""
import heapq
import json

SPEED = {"asphalt": 60, "grader": 40, "dirt": 30, "offroad": 15}
SURFACE_ALIASES = {
    "асфальт": "asphalt", "paved": "asphalt", "грейдер": "grader", "gravel": "grader",
    "грунт": "dirt", "ground": "dirt", "unpaved": "dirt", "бездорожье": "offroad", "track": "offroad",
}
FLAGS = ("offroad", "requires_4wd", "no_coverage", "sor", "open_terrain", "restricted")


class Edge:
    __slots__ = ("id", "frm", "to", "length_km", "surface", "flags", "cliff_m")

    def __init__(self, p):
        self.id = str(p["id"])
        self.frm = str(p["from"])
        self.to = str(p["to"])
        self.length_km = float(p["length_km"])
        s = str(p.get("surface", "")).lower()
        self.surface = SURFACE_ALIASES.get(s, s)
        if self.surface not in SPEED:
            raise ValueError(f"edge {self.id}: unknown surface {p.get('surface')!r}")
        self.flags = {f: bool(p.get(f, False)) for f in FLAGS}
        self.cliff_m = p.get("cliff_distance_m")

    @property
    def drive_min(self):
        return 60.0 * self.length_km / SPEED[self.surface]


class Graph:
    def __init__(self, edges, coords, nodes=None):
        self.nodes = nodes or {}  # node -> {"name": {...}, "type": ...}
        self.edges = {e.id: e for e in edges}
        self.out = {}
        for e in edges:
            self.out.setdefault(e.frm, []).append(e)
        self.coords = coords  # node -> (lon, lat)

    @classmethod
    def load(cls, path):
        with open(path, encoding="utf-8") as f:
            gj = json.load(f)
        edges, coords, nodes = [], {}, {}
        for feat in gj.get("features", []):
            p = feat.get("properties") or {}
            if "from" not in p:
                if p.get("node_id") and (feat.get("geometry") or {}).get("type") == "Point":
                    coords[str(p["node_id"])] = tuple(feat["geometry"]["coordinates"][:2])
                    nodes[str(p["node_id"])] = {"name": p.get("name"), "type": p.get("type")}
                continue
            e = Edge(p)
            edges.append(e)
            geom = feat.get("geometry") or {}
            if geom.get("type") == "LineString" and len(geom.get("coordinates", [])) >= 2:
                coords.setdefault(e.frm, tuple(geom["coordinates"][0][:2]))
                coords.setdefault(e.to, tuple(geom["coordinates"][-1][:2]))
        return cls(edges, coords, nodes)

    def shortest(self, src, dst):
        """Кратчайший по длине путь; при равной длине — лексикографически первая последовательность ID рёбер."""
        if src == dst:
            return []
        best = {src: (0.0, ())}
        heap = [(0.0, (), src)]
        while heap:
            d, path, node = heapq.heappop(heap)
            if best.get(node) != (d, path):
                continue
            if node == dst:
                return [self.edges[i] for i in path]
            for e in self.out.get(node, []):
                cand = (round(d + e.length_km, 9), path + (e.id,))
                if e.to not in best or cand < best[e.to]:
                    best[e.to] = cand
                    heapq.heappush(heap, (cand[0], cand[1], e.to))
        return None
