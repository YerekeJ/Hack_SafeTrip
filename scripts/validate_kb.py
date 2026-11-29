#!/usr/bin/env python3
"""Проверка базы мест data/kb/places.jsonl по ТЗ (5, 6.1): уникальные ID, координаты, источник и дата, языки полей."""
import json
import re
import sys

PATH = sys.argv[1] if len(sys.argv) > 1 else "data/kb/places.jsonl"
TYPES = {"sacred", "nature", "settlement", "fuel", "water", "medical", "emergency", "museum"}
LANGS = {"ru", "kk", "en"}
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

errors, warns, ids = [], [], set()
with open(PATH, encoding="utf-8") as f:
    for n, line in enumerate(f, 1):
        if not line.strip():
            continue
        try:
            r = json.loads(line)
        except json.JSONDecodeError as e:
            errors.append(f"{n}: не JSON: {e}")
            continue
        pid = r.get("id")
        where = f"{n} ({pid})"
        if not pid or not re.fullmatch(r"[a-z0-9_]+", pid):
            errors.append(f"{where}: id обязателен, только a-z0-9_")
        if pid in ids:
            errors.append(f"{where}: повтор id")
        ids.add(pid)
        names = r.get("names") or {}
        if not names.get("ru"):
            errors.append(f"{where}: нет names.ru")
        c = r.get("coordinates")
        if c is not None:
            if not (isinstance(c, list) and len(c) == 2 and 46 <= c[0] <= 57 and 40 <= c[1] <= 46):
                errors.append(f"{where}: координаты [долгота, широта] вне Мангистау: {c}")
        else:
            warns.append(f"{where}: нет координат")
        if r.get("type") not in TYPES:
            errors.append(f"{where}: type из {sorted(TYPES)}")
        if not DATE.match(str(r.get("date", ""))):
            errors.append(f"{where}: date ГГГГ-ММ-ДД (дата сбора)")
        srcs = r.get("sources") or []
        if not srcs or not all(s.get("url", "").startswith("http") for s in srcs):
            errors.append(f"{where}: нужен хотя бы один источник с url")
        fields = r.get("fields") or {}
        if not (fields.get("description") or {}).get("ru"):
            errors.append(f"{where}: нет fields.description.ru")
        for fname, val in fields.items():
            if not isinstance(val, dict) or not set(val) <= LANGS:
                errors.append(f"{where}: fields.{fname} должен быть {{ru,kk,en}}")
        if r.get("type") == "sacred" and not (fields.get("rules") or {}).get("ru"):
            warns.append(f"{where}: у святыни нет правил посещения")
        tr = r.get("translated") or {}
        for lang in ("kk", "en"):
            if any((v or {}).get(lang) for v in fields.values()) and lang not in tr:
                warns.append(f"{where}: укажите translated.{lang} (human|machine_checked|machine)")

print(f"мест: {len(ids)}, ошибок: {len(errors)}, предупреждений: {len(warns)}")
for e in errors:
    print("ОШИБКА", e)
for w in warns:
    print("внимание", w)
sys.exit(1 if errors else 0)
