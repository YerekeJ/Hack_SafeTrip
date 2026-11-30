#!/usr/bin/env python3
"""Автоматическая оценка ответов помощника по шкале ТЗ +1 / 0 / −2 (приближение; спорные случаи проверять вручную).

+1: верно отвечено (ссылки пересекаются с эталоном и все числа эталона есть в ответе) или верный отказ;
 0: отказ там, где был ответ, или ответ без нужных ссылок/чисел;
−2: ответ там, где нужен отказ, или ответ с числами, которых нет в эталоне (опровергаемое утверждение).
"""
import json
import re
import sys

ans_path, q_path = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "data/qa_val.jsonl"
gold = {json.loads(l)["qid"]: json.loads(l) for l in open("data/qa_gold.jsonl", encoding="utf-8") if l.strip()}
qs = {json.loads(l)["qid"]: json.loads(l) for l in open(q_path, encoding="utf-8") if l.strip()}
ans = {json.loads(l)["qid"]: json.loads(l) for l in open(ans_path, encoding="utf-8") if l.strip()}
nums = lambda s: set(re.findall(r"\d+(?:[.,:]\d+)?", s.replace(",", ".")))
per, rows = {}, []
for qid, q in qs.items():
    g, a = gold[qid], ans.get(qid, {"answer": "", "citations": [], "abstained": True})
    if g["abstained"]:
        sc = 1 if a["abstained"] else -2
    elif a["abstained"]:
        sc = 0
    else:
        cit_ok = bool(set(a["citations"]) & set(g["citations"]))
        gn, an = nums(g["answer"]), nums(a["answer"])
        if cit_ok and gn <= an:
            sc = 1
        elif an - gn and gn and not (gn & an):
            sc = -2
        else:
            sc = 0
    per.setdefault(q["lang"], []).append(sc)
    rows.append((qid, sc))
out = {l: round(sum(v) / len(v), 3) for l, v in sorted(per.items())}
out["all"] = round(sum(s for _, s in rows) / len(rows), 3)
out["n"] = len(rows)
out["abstain_ok"] = sum(1 for qid, s in rows if gold[qid]["abstained"] and s == 1)
out["abstain_total"] = sum(1 for qid in qs if gold[qid]["abstained"])
print(json.dumps(out, ensure_ascii=False))
if "-v" in sys.argv:
    for qid, s in rows:
        if s < 1:
            print(s, qid, "|", qs[qid]["question"], "|", ans.get(qid, {}).get("answer", "")[:140])
