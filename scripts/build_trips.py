#!/usr/bin/env python3
"""Размеченные поездки по учебному графу Мангистау: data/trips_train.jsonl, trips_val.jsonl и эталоны trips_gold.jsonl.

Ожидаемые факторы проставлены вручную по замыслу сценария и правилам раздела 4 ТЗ (не из вывода assess).
Справка по маршрутам из Актау (4WD, ориентиры для разметки):
  beket 290 км: 150+45 асфальт, 95 грейдер без связи (95 км, 142,5 мин → no_coverage_long), святыня
  koshkar 17 км асфальт, святыня; shakpak 105+28 грейдер, святыня; sultan_epe +16 грейдер без связи (через shakpak)
  karaman 129+16 грунт (4×4), святыня; sherkala 162+18 грунт (4×4) без связи
  tuzbair 162+68 асфальт + 40 грунт с сором, без связи; boz_view 150+55+60(нет связи)+5+60 бездорожье (4×4, нет связи)
  torysh 105+8 грунт (4×4) без связи; fort_shevchenko 132 асфальт; samal 162+18 грунт без связи
"""
import json
import math

SACRED = ["beket", "shopan", "shakpak", "karaman", "sultan_epe", "koshkar", "oglandy", "kenty"]
TYPES = {"aktau": "settlement", "zhanaozen": "settlement", "shetpe": "settlement", "senek": "settlement",
         "fort_shevchenko": "settlement", "boz_view": "camp"}
CALM = {"temp_c": 18, "gust_m_s": 5, "rain_72h_mm": 0}


def trip(tid, nodes, start="08:00", date="2026-12-10", drive="4WD", rng=700, frac=1.0, vehicles=2, people=2, water=None,
         weather=None, stations=("zhanaozen", "shetpe", "fort_shevchenko"), camps=None, permit=None, windows=None, days=None):
    water = water if water is not None else 5 * people * (len(days) if days else 1)
    d = days or [{"day": 1, "nodes": nodes, "start_at": f"{date}T{start}:00+05:00"}]
    if windows:
        d[0]["night_windows"] = windows
    t = {"trip_id": tid, "days": d, "vehicle": {"drive": drive, "full_range_km": rng, "fuel_fraction": frac},
         "vehicles": vehicles, "people": people, "water_l": water, "weather": weather or CALM,
         "fuel_stations": list(stations), "sacred_points": SACRED, "node_types": TYPES}
    if camps:
        t["camps"] = camps
    if permit:
        t["permit_zones"] = permit
    return t


def F(code, seg, day=1):
    return {"code": code, "segment": seg, "day": day}


def risk(fs):
    c = {f["code"] for f in fs}
    if c & {"fuel_gap", "sor_wet", "vehicle_mismatch"} or {"no_coverage_long", "single_vehicle_offroad"} <= c:
        return "red"
    return "yellow" if c - {"sacred_site_rules"} else "green"


S = []  # (trip, factors, mitigations)
def add(t, fs, ms):
    S.append((t, fs, ms))

SB = F("sacred_site_rules", "beket"); NB = F("no_coverage_long", "senek-beket")
# --- зелёные
add(trip("TR-01", ["aktau", "koshkar"]), [F("sacred_site_rules", "koshkar")], [{"code": "follow_site_rules"}])
add(trip("TR-02", ["aktau", "fort_shevchenko"]), [], [])
add(trip("TR-03", ["aktau", "shakpak"]), [F("sacred_site_rules", "shakpak")], [{"code": "follow_site_rules"}])
add(trip("TR-04", ["aktau", "sherkala"]), [], [])
add(trip("TR-05", ["aktau", "zhanaozen"]), [], [])
add(trip("TR-06", ["aktau", "bozzhyra"]), [], [])
add(trip("TR-07", ["aktau", "karaman"]), [F("sacred_site_rules", "karaman")], [{"code": "follow_site_rules"}])
add(trip("TR-08", ["aktau", "torysh"]), [], [])
# --- без связи на пути к Бекет-Ате (жёлтый)
add(trip("TR-09", ["aktau", "beket"]), [NB, SB], [{"code": "leave_route_plan"}, {"code": "follow_site_rules"}])
add(trip("TR-10", ["aktau", "beket"], people=4), [NB, SB], [{"code": "leave_route_plan"}, {"code": "follow_site_rules"}])
# --- топливо: 290 км без заправок при запасе 300 → 290 > 240
add(trip("TR-11", ["aktau", "beket"], rng=600, frac=0.5, stations=()), [F("fuel_gap", "aktau-beket"), NB, SB],
    [{"code": "fuel_at_start"}, {"code": "leave_route_plan"}, {"code": "follow_site_rules"}])
add(trip("TR-12", ["aktau", "shakpak"], rng=150, frac=1.0, stations=()), [F("fuel_gap", "aktau-shakpak"), F("sacred_site_rules", "shakpak")],
    [{"code": "fuel_at_start"}, {"code": "follow_site_rules"}])  # 133 > 120
add(trip("TR-13", ["aktau", "shakpak"], rng=170, frac=1.0, stations=()), [F("sacred_site_rules", "shakpak")], [{"code": "follow_site_rules"}])  # 133 ≤ 136
add(trip("TR-14", ["aktau", "fort_shevchenko"], rng=160, frac=1.0, stations=()), [F("fuel_gap", "aktau-fort_shevchenko")], [{"code": "fuel_at_start"}])  # 132 > 128
add(trip("TR-15", ["aktau", "fort_shevchenko"], rng=165, frac=1.0, stations=()), [], [])  # 132 = 0,8×165 → нет
add(trip("TR-16", ["aktau", "sherkala"], rng=400, frac=0.5, stations=()), [], [])  # 180 ≤ 160? нет: 180 > 160 → см. ниже
S.pop()
add(trip("TR-16", ["aktau", "sherkala"], rng=400, frac=0.5, stations=()), [F("fuel_gap", "aktau-sherkala")], [{"code": "fuel_at_start"}])
add(trip("TR-17", ["aktau", "sherkala"], rng=400, frac=0.5), [], [])  # заправка в Шетпе на 162 км: 162 ≤ 160? нет → разрыв
S.pop()
add(trip("TR-17", ["aktau", "sherkala"], rng=400, frac=0.5), [F("fuel_gap", "aktau-shetpe")], [{"code": "fuel_at_start"}])
add(trip("TR-18", ["aktau", "sherkala"], rng=420, frac=0.5), [], [])  # 162 ≤ 168, затем 18 ≤ 336
# --- привод
add(trip("TR-19", ["aktau", "sherkala"], drive="2WD"), [F("vehicle_mismatch", "shetpe__sherkala")], [{"code": "use_4wd"}])
add(trip("TR-20", ["aktau", "karaman"], drive="2WD"), [F("vehicle_mismatch", "beki__karaman"), F("sacred_site_rules", "karaman")],
    [{"code": "use_4wd"}, {"code": "follow_site_rules"}])
add(trip("TR-21", ["aktau", "torysh"], drive="2WD"), [F("vehicle_mismatch", "north_turn__torysh")], [{"code": "use_4wd"}])
add(trip("TR-22", ["aktau", "shakpak"], drive="2WD"), [F("sacred_site_rules", "shakpak")], [{"code": "follow_site_rules"}])
# --- сор после дождя (граница 5 мм)
add(trip("TR-23", ["aktau", "tuzbair"], weather={**CALM, "rain_72h_mm": 5}), [], [])
add(trip("TR-24", ["aktau", "tuzbair"], weather={**CALM, "rain_72h_mm": 6}), [F("sor_wet", "tuz_turn__tuzbair")], [{"code": "avoid_wet_sor"}])
add(trip("TR-25", ["aktau", "tuzbair"], weather={**CALM, "rain_72h_mm": 12}), [F("sor_wet", "tuz_turn__tuzbair")], [{"code": "avoid_wet_sor"}])
# --- смотровые Бозжыры: бездорожье без связи
nb = F("no_coverage_long", "boz_nocov-boz_view")
add(trip("TR-26", ["aktau", "boz_view"], start="06:00"), [F("long_drive", "day"), nb], [{"code": "split_drive"}, {"code": "leave_route_plan"}])
add(trip("TR-27", ["aktau", "boz_view"], start="06:00", vehicles=1),
    [F("long_drive", "day"), nb, F("single_vehicle_offroad", "bozzhyra__boz_view")],
    [{"code": "split_drive"}, {"code": "leave_route_plan"}, {"code": "second_vehicle"}])
add(trip("TR-28", ["aktau", "boz_view"], start="06:00", drive="2WD"),
    [F("long_drive", "day"), nb, F("vehicle_mismatch", "bozzhyra__boz_view")], [{"code": "split_drive"}, {"code": "leave_route_plan"}, {"code": "use_4wd"}])
add(trip("TR-29", ["bozzhyra", "boz_view"]), [], [])  # 60 км без связи, 240 мин > 120 → есть
S.pop()
add(trip("TR-29", ["bozzhyra", "boz_view"]), [F("no_coverage_long", "bozzhyra-boz_view")], [{"code": "leave_route_plan"}])
add(trip("TR-30", ["bozzhyra", "boz_view"], vehicles=1), [F("no_coverage_long", "bozzhyra-boz_view"), F("single_vehicle_offroad", "bozzhyra__boz_view")],
    [{"code": "leave_route_plan"}, {"code": "second_vehicle"}])
# --- закат (окна заданы явно), прибытие в посёлок
W = [{"node": "fort_shevchenko", "sunset_at": "2026-12-10T17:00:00+05:00", "next_sunrise_at": "2026-12-11T08:00:00+05:00"}]
add(trip("TR-31", ["aktau", "fort_shevchenko"], start="14:48", windows=W), [], [])  # прибытие 17:00 ровно
add(trip("TR-32", ["aktau", "fort_shevchenko"], start="15:48", windows=W), [F("after_sunset", "fort_shevchenko")], [{"code": "depart_earlier", "param": 60}])
add(trip("TR-33", ["aktau", "fort_shevchenko"], start="22:18", windows=W), [F("after_sunset", "fort_shevchenko")], [{"code": "depart_earlier", "param": 450}])  # 00:30
add(trip("TR-34", ["aktau", "fort_shevchenko"], start="05:48", windows=W), [], [])  # 08:00 ровно восход
# --- жара и вода
H = {"temp_c": 40, "gust_m_s": 5, "rain_72h_mm": 0}
add(trip("TR-35", ["aktau", "fort_shevchenko"], weather=H, people=3, water=12), [F("heat_water", "aktau-fort_shevchenko")], [{"code": "add_water", "param": 3}])
add(trip("TR-36", ["aktau", "fort_shevchenko"], weather=H, people=3, water=15), [], [])
add(trip("TR-37", ["aktau", "fort_shevchenko"], weather={**H, "temp_c": 38}, people=3, water=6), [], [])  # 38 не выше 38
# --- ветер на открытом участке
add(trip("TR-38", ["aktau", "tuzbair"], weather={**CALM, "gust_m_s": 16}), [F("wind_dust", "tuz_turn__tuzbair")], [{"code": "avoid_wind"}])
add(trip("TR-39", ["aktau", "tuzbair"], weather={**CALM, "gust_m_s": 15}), [], [])
add(trip("TR-40", ["aktau", "samal"], weather={**CALM, "gust_m_s": 20}), [F("wind_dust", "shetpe__samal")], [{"code": "avoid_wind"}])
# --- стоянка у обрыва
add(trip("TR-41", ["aktau", "bozzhyra"], camps=[{"id": "K1", "node": "bozzhyra", "day": 1, "cliff_distance_m": 29}]),
    [F("cliff_camp", "K1")], [{"code": "move_camp"}])
add(trip("TR-42", ["aktau", "bozzhyra"], camps=[{"id": "K1", "node": "bozzhyra", "day": 1, "cliff_distance_m": 30}]), [], [])
# --- пропуск
add(trip("TR-43", ["aktau", "bozzhyra"], permit=["bozzhyra"]), [F("permit_required", "boz_turn__bozzhyra")], [{"code": "check_permit"}])
# --- долгий день: туда и обратно на Бекет-Ату
add(trip("TR-44", ["aktau", "beket", "aktau"], start="06:00"),
    [F("long_drive", "day"), F("no_coverage_long", "senek-senek"), SB], [{"code": "split_drive"}, {"code": "leave_route_plan"}, {"code": "follow_site_rules"}])
# --- недостаточно данных
t = trip("TR-45", ["aktau", "beket"]); del t["vehicle"]["fuel_fraction"]; add(t, None, None)
t = trip("TR-46", ["aktau", "sherkala"]); t["weather"] = {"temp_c": 20, "gust_m_s": None, "rain_72h_mm": 0}; add(t, None, None)
# --- Султан-эпе через Шакпак-Ату: две святыни
add(trip("TR-47", ["aktau", "sultan_epe"]), [F("sacred_site_rules", "shakpak"), F("sacred_site_rules", "sultan_epe")], [{"code": "follow_site_rules"}])
add(trip("TR-48", ["aktau", "airakty"], drive="2WD"), [], [])
add(trip("TR-49", ["aktau", "tuzbair"], weather={"temp_c": 40, "gust_m_s": 18, "rain_72h_mm": 9}, people=2, water=6),
    [F("sor_wet", "tuz_turn__tuzbair"), F("wind_dust", "tuz_turn__tuzbair"), F("heat_water", "aktau-tuzbair")],
    [{"code": "avoid_wet_sor"}, {"code": "avoid_wind"}, {"code": "add_water", "param": 4}])
add(trip("TR-50", ["aktau", "koshkar"], drive="2WD", vehicles=1, people=1, water=3), [F("sacred_site_rules", "koshkar")], [{"code": "follow_site_rules"}])

VAL = {"TR-04", "TR-09", "TR-13", "TR-17", "TR-20", "TR-24", "TR-27", "TR-32", "TR-35", "TR-38", "TR-41", "TR-44", "TR-46", "TR-47", "TR-49"}
with open("data/trips_train.jsonl", "w", encoding="utf-8") as tr, open("data/trips_val.jsonl", "w", encoding="utf-8") as va, \
        open("data/trips_gold.jsonl", "w", encoding="utf-8") as go:
    for t, fs, ms in S:
        (va if t["trip_id"] in VAL else tr).write(json.dumps(t, ensure_ascii=False) + "\n")
        g = {"trip_id": t["trip_id"], "risk": "insufficient_data" if fs is None else risk(fs), "factors": fs or [], "mitigations": ms or []}
        go.write(json.dumps(g, ensure_ascii=False) + "\n")
print(len(S), "поездок; val", len(VAL))
