# SafeTrip Mangystau

## Что сделано
Экран результата риска на моках (T-001 из ТЗ и пример insufficient_data), kk/ru/en.
Пока нет: формы поездки, SOS, помощника, связи с бэкендом, service worker.

## Запуск
- Разработка: `cd web && npm ci && npm run dev`
- Ubuntu VM: `sudo bash /path/to/repo/install.sh` (порт 8080, другой: `sudo PORT=8090 bash ...`). Для установки нужен интернет.

## Сторонние компоненты и AI-инструменты
React, Vite, TypeScript, nginx, шрифт Manrope (SIL OFL, через Fontsource). Иллюстрации мест собственные, это не фотографии. Код и черновики переводов подготовлены с помощью Claude (AI); казахский текст требует проверки.

## Данные
Учебный пример из ТЗ и три места на главной (web/src/places.ts, с источниками; проверить).

## Расчёт риска (assess)
Python 3.10+, без внешних библиотек.
- Тесты (контрольные случаи ТЗ): `make test`
- Пример T-001: `make demo`
- CLI: `bin/safetrip assess --trips trips.jsonl [--graph roads.geojson] --out assess.jsonl`
  (Windows: `set PYTHONPATH=engine` и `python -m safetrip assess ...`)
- Форматы и принятые толкования ТЗ: engine/FORMAT.md. Меры: data/mitigations.csv.
