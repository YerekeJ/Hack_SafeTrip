"""Меры из data/mitigations.csv (ТЗ 4.7): каждому фактору — хотя бы одна мера."""
import csv
import math
import os
from datetime import datetime

CSV = os.environ.get("SAFETRIP_MITIGATIONS") or os.path.join(
    os.path.dirname(__file__), "..", "..", "data", "mitigations.csv")


def load(path=CSV):
    with open(path, encoding="utf-8") as f:
        return {r["code"]: r for r in csv.DictReader(f)}


def measures_for(factors, trip):
    out, seen = [], set()
    first_start = None
    days = sorted(trip["days"], key=lambda d: d["day"])
    if days and days[0].get("nodes"):
        first_start = str(days[0]["nodes"][0])
    for fc in factors:
        code, place, ev = fc["code"], fc["segment"], fc["evidence"]
        param = None
        if code == "fuel_gap":
            m = "fuel_at_start" if place.split("-")[0] == first_start else "carry_fuel"
        elif code == "after_sunset":
            m = "depart_earlier"
            late = datetime.fromisoformat(ev["arrival"]) - datetime.fromisoformat(ev["sunset"])
            param = math.ceil(late.total_seconds() / 60)
        elif code == "heat_water":
            m = "add_water"
            need = 5 * int(trip["people"]) * len(days) - float(trip["water_l"])
            param = math.ceil(need)
        else:
            m = {"no_coverage_long": "leave_route_plan", "sor_wet": "avoid_wet_sor",
                 "single_vehicle_offroad": "second_vehicle", "vehicle_mismatch": "use_4wd",
                 "long_drive": "split_drive", "wind_dust": "avoid_wind", "cliff_camp": "move_camp",
                 "permit_required": "check_permit", "sacred_site_rules": "follow_site_rules"}[code]
        if (m, place) in seen:
            continue
        seen.add((m, place))
        rec = {"code": m}
        if param is not None:
            rec["param"] = param
        out.append(rec)
    return out
