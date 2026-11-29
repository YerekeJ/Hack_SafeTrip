#!/usr/bin/env python3
"""Проверка вопросов и эталонов: уникальные qid, языки, ссылки kb:place:<id>#<поле> и calc:<trip_id>#<часть> существуют."""
import json
import re

CALC_PARTS = {"route", "arrival", "sun", "fuel", "coverage", "vehicle", "long_drive", "sor"}
kb = {json.loads(l)["id"]: json.loads(l) for l in open("data/kb/places.jsonl", encoding="utf-8") if l.strip()}
trips = {json.loads(l)["trip_id"] for l in open("data/trips/qa_trips.jsonl", encoding="utf-8") if l.strip()}
qs = [json.loads(l) for f in ("data/qa_train.jsonl", "data/qa_val.jsonl") for l in open(f, encoding="utf-8") if l.strip()]
gold = {json.loads(l)["qid"]: json.loads(l) for l in open("data/qa_gold.jsonl", encoding="utf-8") if l.strip()}
err = []
ids = [q["qid"] for q in qs]
if len(ids) != len(set(ids)):
    err.append("повтор qid")
for q in qs:
    if q["lang"] not in ("ru", "kk", "en"):
        err.append(f"{q['qid']}: язык")
    g = gold.get(q["qid"])
    if not g:
        err.append(f"{q['qid']}: нет эталона")
        continue
    tid = (q.get("context") or {}).get("trip_id")
    if tid and tid not in trips:
        err.append(f"{q['qid']}: нет поездки {tid}")
    for c in g["citations"]:
        m = re.fullmatch(r"kb:place:([a-z0-9_]+)#([a-z_]+)", c)
        if m:
            p = kb.get(m[1])
            if not p or not (p["fields"].get(m[2]) or {}).get("ru"):
                err.append(f"{q['qid']}: нет {c}")
            continue
        m = re.fullmatch(r"calc:([A-Z0-9-]+)#([a-z_]+)", c)
        if m and m[1] in trips and m[2] in CALC_PARTS:
            continue
        err.append(f"{q['qid']}: плохая ссылка {c}")
    if not g["abstained"] and not g["citations"]:
        err.append(f"{q['qid']}: ответ без ссылок")
by = {l: sum(1 for q in qs if q["lang"] == l) for l in ("ru", "kk", "en")}
ab = sum(1 for g in gold.values() if g["abstained"])
print(f"вопросов: {len(qs)} {by}, отказов: {ab} ({ab * 100 // len(qs)}%), ошибок: {len(err)}")
for e in err:
    print("ОШИБКА", e)
raise SystemExit(1 if err else 0)
