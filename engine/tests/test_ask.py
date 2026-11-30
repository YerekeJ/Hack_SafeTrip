"""Помощник: пример Q-001 из ТЗ, отказ на трёх языках, транслит названий."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from safetrip.ask import answer_one, find_places, load_kb  # noqa: E402
from safetrip.graph import Edge, Graph  # noqa: E402

KB = load_kb()
G = Graph([Edge({"id": "A-B", "from": "A", "to": "B", "length_km": 60, "surface": "asphalt"}),
           Edge({"id": "B-C", "from": "B", "to": "C", "length_km": 30, "surface": "dirt"})], {})
T001 = {"trip_id": "T-001", "days": [{"day": 1, "nodes": ["A", "C"], "start_at": "2026-11-28T14:00:00+05:00", "stops": [],
        "night_windows": [{"node": "C", "sunset_at": "2026-11-28T17:00:00+05:00", "next_sunrise_at": "2026-11-29T08:00:00+05:00"}]}],
        "vehicle": {"drive": "4WD", "full_range_km": 200, "fuel_fraction": 0.5}, "vehicles": 1, "people": 2, "water_l": 12,
        "weather": {"temp_c": 18, "gust_m_s": 3, "rain_72h_mm": 0}}


class Ask(unittest.TestCase):
    def test_q001_sunset(self):
        for lang, q in (("ru", "Успею ли до заката?"), ("kk", "Күн батпай жетемін бе?"), ("en", "Will I make it before sunset?")):
            r = answer_one({"qid": "Q-001", "lang": lang, "question": q,
                            "context": {"trip_id": "T-001", "node": "A", "target": "C", "now": "2026-11-28T14:00:00+05:00"}},
                           KB, {"T-001": T001}, G)
            self.assertFalse(r["abstained"])
            self.assertIn("16:00", r["answer"])
            self.assertIn("17:00", r["answer"])
            self.assertEqual(r["citations"], ["calc:T-001#route"])

    def test_abstain_all_languages(self):
        for lang, q in (("ru", "дайте телефон гида в бозжыре"), ("kk", "Бозжырадағы гидтің телефоны"), ("en", "guide phone number in bozzhyra")):
            r = answer_one({"qid": "x", "lang": lang, "question": q}, KB, {}, G)
            self.assertTrue(r["abstained"])
            self.assertTrue(r["answer"])

    def test_translit_names(self):
        for q in ("Бозжира", "bozjyra", "Боджира", "Bozzhyra"):
            self.assertEqual(find_places(q, KB)[0]["id"], "bozzhyra", q)

    def test_rules_with_citation(self):
        r = answer_one({"qid": "x", "lang": "ru", "question": "можно фоткать внутри бекет ата?"}, KB, {}, G)
        self.assertIn("kb:place:beket_ata#rules", r["citations"])
        self.assertIn("фотограф", r["answer"])


if __name__ == "__main__":
    unittest.main()
