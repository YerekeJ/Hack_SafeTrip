"""Контрольные случаи ТЗ: пример T-001 (5.1), граничные случаи 4.2/4.5, Приложение A, пример 4.7."""
import json
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from safetrip.assess import assess_trip  # noqa: E402
from safetrip.graph import Edge, Graph  # noqa: E402


def graph(*edges, coords=None):
    return Graph([Edge(e) for e in edges], coords or {})


def edge(id, frm, to, km, surface="asphalt", **flags):
    return {"id": id, "from": frm, "to": to, "length_km": km, "surface": surface, **flags}


T001_GRAPH = graph(edge("A-B", "A", "B", 60), edge("B-C", "B", "C", 30, "dirt"))


def t001(**over):
    trip = {"trip_id": "T-001", "days": [{"day": 1, "nodes": ["A", "C"], "start_at": "2026-11-28T14:00:00+05:00",
            "stops": [], "night_windows": [{"node": "C", "sunset_at": "2026-11-28T17:00:00+05:00",
                                            "next_sunrise_at": "2026-11-29T08:00:00+05:00"}]}],
            "vehicle": {"drive": "4WD", "full_range_km": 200, "fuel_fraction": 0.5},
            "vehicles": 1, "people": 2, "water_l": 12, "weather": {"temp_c": 18, "gust_m_s": 3, "rain_72h_mm": 0}}
    trip.update(over)
    return trip


def codes(res):
    return {f["code"] for f in res["factors"]}


class T001(unittest.TestCase):
    def test_example(self):
        r = assess_trip(t001(), T001_GRAPH)
        self.assertEqual(r["risk"], "red")
        self.assertEqual(r["segments"], [{"id": "A-C", "distance_km": 90, "drive_min": 120}])
        self.assertEqual(r["factors"], [{"code": "fuel_gap", "segment": "A-C", "day": 1,
                                         "evidence": {"distance_km": 90, "available_range_km": 100}}])
        self.assertEqual(r["mitigations"], [{"code": "fuel_at_start"}])
        for lang in ("ru", "kk", "en"):
            self.assertTrue(r[f"summary_{lang}"])

    def test_range_exactly_80_percent(self):
        r = assess_trip(t001(vehicle={"drive": "4WD", "full_range_km": 225, "fuel_fraction": 0.5}), T001_GRAPH)
        self.assertEqual((codes(r), r["risk"]), (set(), "green"))

    def test_fuel_station_resets_range(self):
        r = assess_trip(t001(fuel_stations=["B"]), T001_GRAPH)
        self.assertNotIn("fuel_gap", codes(r))


class Sor(unittest.TestCase):
    G = graph(edge("S", "A", "B", 10, "dirt", sor=True))

    def trip(self, rain):
        return t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T09:00:00+05:00"}],
                    weather={"temp_c": 18, "gust_m_s": 3, "rain_72h_mm": rain})

    def test_5mm_no_factor(self):
        self.assertNotIn("sor_wet", codes(assess_trip(self.trip(5), self.G)))

    def test_6mm_red(self):
        r = assess_trip(self.trip(6), self.G)
        self.assertEqual(("sor_wet" in codes(r), r["risk"]), (True, "red"))

    def test_dedup_example_4_7(self):
        """Участок S: 1-й день 0 мм, 2-й день 6 мм → только (T-002, sor_wet, S, 2)."""
        g = graph(edge("S", "A", "B", 10, "dirt", sor=True), edge("S2", "B", "A", 10, "dirt", sor=True))
        trip = t001(trip_id="T-002", days=[
            {"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T09:00:00+05:00"},
            {"day": 2, "nodes": ["B", "A", "B"], "start_at": "2026-11-29T09:00:00+05:00"}],
            weather=[{"day": 1, "rain_72h_mm": 0, "temp_c": 18, "gust_m_s": 3},
                     {"day": 2, "rain_72h_mm": 6, "temp_c": 18, "gust_m_s": 3}])
        r = assess_trip(trip, g)
        sor = [(f["segment"], f["day"]) for f in r["factors"] if f["code"] == "sor_wet"]
        self.assertEqual(sorted(sor), [("S", 2), ("S2", 2)])
        self.assertEqual([f for f in sor if f[0] == "S"], [("S", 2)])


class AfterSunset(unittest.TestCase):
    def run_at(self, start, km):
        g = graph(edge("A-C", "A", "C", km))
        return assess_trip(t001(days=[{"day": 1, "nodes": ["A", "C"], "start_at": start, "night_windows": [
            {"node": "C", "sunset_at": "2026-11-28T17:00:00+05:00", "next_sunrise_at": "2026-11-29T08:00:00+05:00"}]}],
            vehicle={"drive": "4WD", "full_range_km": 2000, "fuel_fraction": 1}), g)

    def test_0030_yellow(self):
        r = self.run_at("2026-11-28T22:30:00+05:00", 120)  # 2 ч → 00:30
        self.assertEqual((codes(r), r["risk"]), ({"after_sunset"}, "yellow"))
        self.assertEqual(r["mitigations"], [{"code": "depart_earlier", "param": 450}])

    def test_exactly_sunset(self):
        self.assertNotIn("after_sunset", codes(self.run_at("2026-11-28T16:00:00+05:00", 60)))

    def test_exactly_sunrise(self):
        self.assertNotIn("after_sunset", codes(self.run_at("2026-11-29T07:00:00+05:00", 60)))

    def test_t001_arrival_1600(self):
        self.assertNotIn("after_sunset", codes(assess_trip(t001(), T001_GRAPH)))

    def test_astronomical_when_no_window(self):
        g = graph(edge("A-C", "A", "C", 60), coords={"C": (51.2, 43.65)})  # около Актау
        trip = t001(days=[{"day": 1, "nodes": ["A", "C"], "start_at": "2026-11-28T20:00:00+05:00"}],
                    node_types={"C": "settlement"}, vehicle={"drive": "4WD", "full_range_km": 2000, "fuel_fraction": 1})
        self.assertIn("after_sunset", codes(assess_trip(trip, g)))


class Coverage(unittest.TestCase):
    def test_single_vehicle_offroad_120km_red(self):
        g = graph(edge("X", "A", "B", 120, "offroad", offroad=True, no_coverage=True))
        trip = t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T06:00:00+05:00"}],
                    vehicle={"drive": "4WD", "full_range_km": 2000, "fuel_fraction": 1})
        r = assess_trip(trip, g)
        self.assertTrue({"no_coverage_long", "single_vehicle_offroad"} <= codes(r))
        self.assertEqual(r["risk"], "red")

    def test_adjacent_edges_summed(self):
        g = graph(edge("X1", "A", "B", 60, no_coverage=True), edge("X2", "B", "C", 50, no_coverage=True))
        trip = t001(days=[{"day": 1, "nodes": ["A", "C"], "start_at": "2026-11-28T08:00:00+05:00"}],
                    vehicle={"drive": "4WD", "full_range_km": 2000, "fuel_fraction": 1}, vehicles=2)
        r = assess_trip(trip, g)
        self.assertEqual([(f["code"], f["segment"]) for f in r["factors"]], [("no_coverage_long", "A-C")])
        self.assertEqual(r["risk"], "yellow")


class Other(unittest.TestCase):
    def base(self, **over):
        g = graph(edge("A-B", "A", "B", 10))
        trip = t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T09:00:00+05:00"}])
        trip.update(over)
        return assess_trip(trip, g)

    def test_cliff_30_and_29(self):
        self.assertNotIn("cliff_camp", codes(self.base(camps=[{"id": "K1", "cliff_distance_m": 30}])))
        r = self.base(camps=[{"id": "K1", "cliff_distance_m": 29}])
        self.assertEqual((codes(r), r["risk"]), ({"cliff_camp"}, "yellow"))

    def test_sacred_only_green(self):
        r = self.base(sacred_points=["B"])
        self.assertEqual((codes(r), r["risk"]), ({"sacred_site_rules"}, "green"))

    def test_heat_water(self):
        r = self.base(weather={"temp_c": 39, "gust_m_s": 3, "rain_72h_mm": 0}, water_l=8)
        self.assertEqual(codes(r), {"heat_water"})
        self.assertEqual(r["mitigations"], [{"code": "add_water", "param": 2}])

    def test_vehicle_mismatch(self):
        g = graph(edge("A-B", "A", "B", 10, "dirt", requires_4wd=True))
        trip = t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T09:00:00+05:00"}],
                    vehicle={"drive": "2WD", "full_range_km": 500, "fuel_fraction": 1})
        self.assertEqual(assess_trip(trip, g)["risk"], "red")

    def test_long_drive(self):
        g = graph(edge("A-B", "A", "B", 490))
        trip = t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T05:00:00+05:00"}],
                    vehicle={"drive": "4WD", "full_range_km": 2000, "fuel_fraction": 1})
        r = assess_trip(trip, g)
        self.assertEqual([(f["code"], f["segment"], f["day"]) for f in r["factors"]], [("long_drive", "day", 1)])

    def test_wind_and_permit(self):
        g = graph(edge("A-B", "A", "B", 10, open_terrain=True, restricted=True))
        trip = t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T09:00:00+05:00"}],
                    weather={"temp_c": 18, "gust_m_s": 16, "rain_72h_mm": 0})
        self.assertEqual(codes(assess_trip(trip, g)), {"wind_dust", "permit_required"})

    def test_missing_field(self):
        trip = t001()
        del trip["vehicle"]["fuel_fraction"]
        r = assess_trip(trip, T001_GRAPH)
        self.assertEqual((r["risk"], r["missing"]), ("insufficient_data", ["vehicle.fuel_fraction"]))

    def test_missing_weather_value(self):
        r = assess_trip(t001(weather={"temp_c": 18, "gust_m_s": None, "rain_72h_mm": 0}), T001_GRAPH)
        self.assertEqual((r["risk"], r["missing"]), ("insufficient_data", ["weather.gust_m_s"]))

    def test_tie_lexicographic(self):
        g = graph(edge("b2", "A", "B", 5), edge("a1", "A", "B", 5))
        trip = t001(days=[{"day": 1, "nodes": ["A", "B"], "start_at": "2026-11-28T09:00:00+05:00"}])
        r = assess_trip(trip, g)
        self.assertEqual(r["segments"][0]["distance_km"], 5)


class SorPolygons(unittest.TestCase):
    def test_edge_into_polygon_gets_sor(self):
        from safetrip.graph import line_hits_polygon
        sq = [[[53.0, 44.0], [53.2, 44.0], [53.2, 44.1], [53.0, 44.1], [53.0, 44.0]]]
        self.assertTrue(line_hits_polygon([[52.9, 44.05], [53.1, 44.05]], sq))   # конец внутри
        self.assertTrue(line_hits_polygon([[52.9, 44.05], [53.3, 44.05]], sq))   # проходит насквозь
        self.assertFalse(line_hits_polygon([[52.0, 44.05], [52.5, 44.05]], sq))  # мимо

    def test_graph_load_reads_sor_manual(self):
        d = tempfile.mkdtemp()
        gj = {"type": "FeatureCollection", "features": [
            {"type": "Feature", "geometry": {"type": "LineString", "coordinates": [[52.9, 44.05], [53.1, 44.05]]},
             "properties": edge("E1", "A", "B", 20, "dirt")},
            {"type": "Feature", "geometry": {"type": "LineString", "coordinates": [[52.0, 44.05], [52.5, 44.05]]},
             "properties": edge("E2", "C", "D", 40)}]}
        sor = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"name": "Тузбаир"},
               "geometry": {"type": "Polygon", "coordinates": [[[53.0, 44.0], [53.2, 44.0], [53.2, 44.1], [53.0, 44.1], [53.0, 44.0]]]}}]}
        json.dump(gj, open(f"{d}/roads.geojson", "w"))
        json.dump(sor, open(f"{d}/sor_manual.geojson", "w"), ensure_ascii=False)
        g = Graph.load(f"{d}/roads.geojson")
        self.assertEqual((g.edges["E1"].flags["sor"], g.edges["E2"].flags["sor"]), (True, False))


class CLI(unittest.TestCase):
    def test_cli_t001(self):
        d = tempfile.mkdtemp()
        gj = {"type": "FeatureCollection", "features": [
            {"type": "Feature", "geometry": {"type": "LineString", "coordinates": [[51.0, 43.6], [51.5, 43.7]]},
             "properties": edge("A-B", "A", "B", 60)},
            {"type": "Feature", "geometry": {"type": "LineString", "coordinates": [[51.5, 43.7], [51.8, 43.8]]},
             "properties": edge("B-C", "B", "C", 30, "dirt")}]}
        with open(f"{d}/g.geojson", "w") as f:
            json.dump(gj, f)
        with open(f"{d}/t.jsonl", "w") as f:
            f.write(json.dumps(t001()) + "\n" + "{bad json\n")
        subprocess.run([sys.executable, "-m", "safetrip", "assess", "--trips", f"{d}/t.jsonl", "--graph",
                        f"{d}/g.geojson", "--out", f"{d}/o.jsonl"], check=True,
                       cwd=os.path.join(os.path.dirname(__file__), ".."), capture_output=True)
        out = [json.loads(l) for l in open(f"{d}/o.jsonl", encoding="utf-8")]
        self.assertEqual([o["risk"] for o in out], ["red", "insufficient_data"])


if __name__ == "__main__":
    unittest.main()
