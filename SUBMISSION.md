# SUBMISSION — SafeTrip Mangystau

- Репозиторий: https://github.com/YerekeJ/Hack_SafeTrip
- Финальный коммит: см. ниже, обновляется при сдаче (`git rev-parse HEAD`)
- Офлайн-пакет: https://github.com/YerekeJ/Hack_SafeTrip/releases/tag/v1.0-submission → `safetrip-offline.tar.gz`
- SHA-256 пакета: `cd10c35a572c4239acd5e4f6714a61766fdffc71a407c57cda9ce9b7b83ca2de`
- Проверка: `sha256sum safetrip-offline.tar.gz` (Windows: `certutil -hashfile safetrip-offline.tar.gz SHA256`)
- Пересобрать пакет: `make package`

## Как проверить
1. `docker build -t safetrip .`
2. `docker run --rm --network none -v "$PWD/data:/in" safetrip safetrip assess --trips /in/trips_val.jsonl --out /dev/stdout`
3. `docker run --rm --network none -v "$PWD/data:/in" safetrip safetrip ask --questions /in/qa_val.jsonl --out /dev/stdout`
4. Приложение: `docker compose up --build` → http://localhost:8080 (дальше можно включить режим полёта).

## Результаты на собственной валидации
`assess_val.jsonl`, `answers_val.jsonl`, `results/metrics.json` (`make eval`). Сводка и оговорки — в README, раздел «Метрики».

## Состав data/
База мест `kb/places.jsonl`, граф `geo/demo_mangystau.geojson` (+ `geo/sor_manual.geojson`, если есть), `mitigations.csv`, поездки `trips_train/val/gold.jsonl`, вопросы `qa_train/val/gold.jsonl`, схемы `schemas/`.
