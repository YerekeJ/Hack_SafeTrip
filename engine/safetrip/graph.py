"""Граф дорог: направленные рёбра из GeoJSON, кратчайший путь (ТЗ 4.1)."""
import heapq
import json
import os

SPEED = {"asphalt": 60, "grader": 40, "dirt": 30, "offroad": 15}
SURFACE_ALIASES = {
    "асфальт": "asphalt", "paved": "asphalt", "грейдер": "grader", "gravel": "grader",
    "грунт": "dirt", "ground": "dirt", "unpaved": "dirt", "бездорожье": "offroad", "track": "offroad",
}
FLAGS = ("offroad", "requires_4wd", "no_coverage", "sor", "open_terrain", "restricted")


class Edge:
    __slots__ = ("id", "frm", "to", "length_km", "surface", "flags", "cliff_m", "geom")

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
        self.geom = None

    @property
    def drive_min(self):
        return 60.0 * self.length_km / SPEED[self.surface]


def _seg_cross(p1, p2, q1, q2):
    def o(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    d1, d2, d3, d4 = o(q1, q2, p1), o(q1, q2, p2), o(p1, p2, q1), o(p1, p2, q2)
    return (d1 > 0) != (d2 > 0) and (d3 > 0) != (d4 > 0)


def _in_ring(pt, ring):
    x, y, inside = pt[0], pt[1], False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def line_hits_polygon(line, rings):
    """Линия ребра заходит в полигон: вершина внутри или пересечение с границей."""
    outer = [tuple(c[:2]) for c in rings[0]]
    if any(_in_ring(tuple(c[:2]), outer) for c in line):
        return True
    for a, b in zip(line, line[1:]):
        for q1, q2 in zip(outer, outer[1:] + outer[:1]):
            if _seg_cross(tuple(a[:2]), tuple(b[:2]), q1, q2):
                return True
    return False


def load_sor_polygons(path):
    """data/geo/sor_manual.geojson: Polygon/MultiPolygon с properties.name, нарисованные по спутнику."""
    with open(path, encoding="utf-8") as f:
        gj = json.load(f)
    polys = []
    for feat in gj.get("features", []):
        g = feat.get("geometry") or {}
        name = (feat.get("properties") or {}).get("name") or "sor"
        if g.get("type") == "Polygon":
            polys.append((name, g["coordinates"]))
        elif g.get("type") == "MultiPolygon":
            polys += [(name, c) for c in g["coordinates"]]
    return polys


class Graph:
    def __init__(self, edges, coords, nodes=None):
        self.nodes = nodes or {}  # node -> {"name": {...}, "type": ...}
        self.edges = {e.id: e for e in edges}
        self.out = {}
        for e in edges:
            self.out.setdefault(e.frm, []).append(e)
        self.coords = coords  # node -> (lon, lat)

    @classmethod
    def load(cls, path, sor_path=None):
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
            e.geom = geom.get("coordinates") if geom.get("type") == "LineString" else None
            if geom.get("type") == "LineString" and len(geom.get("coordinates", [])) >= 2:
                coords.setdefault(e.frm, tuple(geom["coordinates"][0][:2]))
                coords.setdefault(e.to, tuple(geom["coordinates"][-1][:2]))
        g = cls(edges, coords, nodes)
        if sor_path is None:
            cand = os.path.join(os.path.dirname(os.path.abspath(path)), "sor_manual.geojson")
            sor_path = cand if os.path.exists(cand) else None
        if sor_path:
            g.apply_sor(load_sor_polygons(sor_path))
        return g

    def apply_sor(self, polygons):
        """Ставит признак sor рёбрам, которые заходят в нарисованные полигоны соров."""
        hit = []
        for e in self.edges.values():
            if e.geom and any(line_hits_polygon(e.geom, rings) for _, rings in polygons):
                e.flags["sor"] = True
                hit.append(e.id)
        self.sor_from_polygons = hit
        return hit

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
