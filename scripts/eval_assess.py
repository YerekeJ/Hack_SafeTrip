#!/usr/bin/env python3
"""Метрики assess по разделу 10 ТЗ: macro-F1 по трём уровням, micro-F1 по факторам и мерам, recall и FPR для red."""
import json
import sys

pred = {json.loads(l)["trip_id"]: json.loads(l) for l in open(sys.argv[1], encoding="utf-8") if l.strip()}
trips = [json.loads(l)["trip_id"] for l in open(sys.argv[2], encoding="utf-8") if l.strip()]
gold = {json.loads(l)["trip_id"]: json.loads(l) for l in open("data/trips_gold.jsonl", encoding="utf-8") if l.strip()}


def f1(tp, fp, fn):
    p = tp / (tp + fp) if tp + fp else 1.0
    r = tp / (tp + fn) if tp + fn else 1.0
    return 2 * p * r / (p + r) if p + r else 0.0


levels = ["red", "yellow", "green"]
pairs = [(gold[t]["risk"], pred.get(t, {}).get("risk")) for t in trips]
lv = [(g, p) for g, p in pairs if g in levels]
macro = sum(f1(sum(1 for g, p in lv if g == c and p == c), sum(1 for g, p in lv if g != c and p == c),
               sum(1 for g, p in lv if g == c and p != c)) for c in levels) / 3
red_tp = sum(1 for g, p in lv if g == "red" and p == "red")
red_n = sum(1 for g, _ in lv if g == "red")
neg = sum(1 for g, _ in lv if g != "red")
fpr = sum(1 for g, p in lv if g != "red" and p == "red") / neg if neg else 0.0


def keys(d, kind):
    out = set()
    for t in trips:
        for x in (d.get(t) or {}).get(kind, []):
            out.add((t, x["code"], x["segment"], x["day"]) if kind == "factors" else (t, x["code"], x.get("param")))
    return out


res = {}
for kind in ("factors", "mitigations"):
    G, P = keys(gold, kind), keys(pred, kind)
    res[f"micro_f1_{kind}"] = round(f1(len(G & P), len(P - G), len(G - P)), 3)
    if "-v" in sys.argv:
        for x in sorted(G - P):
            print("пропущено", kind, x)
        for x in sorted(P - G):
            print("лишнее  ", kind, x)
insuf = [(g, p) for g, p in pairs if g == "insufficient_data"]
print(json.dumps({"n": len(trips), "macro_f1_levels": round(macro, 3), **res,
                  "recall_red": round(red_tp / red_n, 3) if red_n else None, "fpr_red": round(fpr, 3),
                  "insufficient_data_ok": f"{sum(1 for g, p in insuf if p == g)}/{len(insuf)}",
                  "level_errors": [(t, g, p) for t, (g, p) in zip(trips, pairs) if g != p]}, ensure_ascii=False))
