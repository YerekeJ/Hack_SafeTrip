#!/usr/bin/env python3
"""Прогон на валидации: assess_val.jsonl, answers_val.jsonl, базовый вариант помощника, метрики и время → results/metrics.json."""
import argparse
import json
import subprocess
import sys
import time

ap = argparse.ArgumentParser()
ap.add_argument("--graph", default="data/geo/demo_mangystau.geojson")
a = ap.parse_args()


def run(cmd):
    t = time.perf_counter()
    subprocess.run(cmd, check=True)
    return time.perf_counter() - t


def count(path):
    return sum(1 for l in open(path, encoding="utf-8") if l.strip())


m = {}
t = run(["bin/safetrip", "assess", "--trips", "data/trips_val.jsonl", "--graph", a.graph, "--out", "assess_val.jsonl"])
m["assess_sec_per_trip"] = round(t / count("data/trips_val.jsonl"), 3)
m["assess_val"] = json.loads(subprocess.run([sys.executable, "scripts/eval_assess.py", "assess_val.jsonl", "data/trips_val.jsonl"],
                                            capture_output=True, text=True, check=True).stdout)
t = run(["bin/safetrip", "assess", "--trips", "data/trips_train.jsonl", "--graph", a.graph, "--out", "results/assess_train.jsonl"])
m["assess_train"] = json.loads(subprocess.run([sys.executable, "scripts/eval_assess.py", "results/assess_train.jsonl", "data/trips_train.jsonl"],
                                              capture_output=True, text=True, check=True).stdout)
t = run(["bin/safetrip", "ask", "--questions", "data/qa_val.jsonl", "--graph", a.graph, "--out", "answers_val.jsonl"])
m["ask_sec_per_question"] = round(t / count("data/qa_val.jsonl"), 3)
m["ask_val"] = json.loads(subprocess.run([sys.executable, "scripts/eval_ask.py", "answers_val.jsonl", "data/qa_val.jsonl"],
                                         capture_output=True, text=True, check=True).stdout)
run(["bin/safetrip", "ask", "--baseline", "--questions", "data/qa_val.jsonl", "--graph", a.graph, "--out", "results/answers_val_baseline.jsonl"])
m["ask_val_baseline"] = json.loads(subprocess.run([sys.executable, "scripts/eval_ask.py", "results/answers_val_baseline.jsonl", "data/qa_val.jsonl"],
                                                  capture_output=True, text=True, check=True).stdout)
json.dump(m, open("results/metrics.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps(m, ensure_ascii=False, indent=1))
