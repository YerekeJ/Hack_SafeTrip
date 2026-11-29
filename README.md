# SafeTrip Mangystau

## Что сделано
Экран результата риска на моках (T-001 из ТЗ и пример insufficient_data), kk/ru/en.
Пока нет: формы поездки, SOS, помощника, связи с бэкендом, service worker.

## Запуск
- Docker (основной способ): `docker compose up --build`, затем http://localhost:8080
- Проверка без сети, как у жюри: `docker run --rm --network none safetrip safetrip assess --trips data/trips/sample_t001.jsonl --graph data/geo/sample_t001.geojson --out /dev/stdout`
- Разработка: `cd web && npm ci && npm run dev`
- Ubuntu VM: `sudo bash /path/to/repo/install.sh` (порт 8080, другой: `sudo PORT=8090 bash ...`). Для установки нужен интернет.

## Сторонние компоненты и AI-инструменты
React, Vite, TypeScript, nginx, шрифт Manrope (SIL OFL, через Fontsource). Иллюстрации мест собственные, это не фотографии. Код и черновики переводов подготовлены с помощью Claude (AI); казахский текст требует проверки.

## Данные
- База мест: `data/kb/places.jsonl`, 49 записей (33 святыни, 7 природных мест, 6 памятников истории, 3 посёлка). У каждой записи источники с датами и дата сбора. Проверка: `python3 scripts/validate_kb.py`.
- 42 объекта взяты с сайта Мангистауского историко-культурного заповедника (mangystau.inmap.kz): координаты, район, описание пересказано своими словами. Казахские и английские описания пересказаны по языковым версиям сайта (`translated: source`); у 14 объектов языковых версий нет, приложение показывает русский текст с пометкой.
- Координаты святынь взяты с официальной карты объекта ЮНЕСКО «Rock Mosques and Associated Sacred Sites of Mangystau», остальные из Википедии и путеводителей.
- Тексты на казахском и английском переведены машинно (`translated: machine`) и требуют проверки человеком. Официальных правил посещения святынь на gov.kz и сайте ЮНЕСКО нет, правила взяты из СМИ и туристических порталов.
- Учебный граф `data/geo/demo_mangystau.geojson`: координаты мест из базы, дорожные расстояния и признаки рёбер приблизительные, по путеводителям. Заменяется графом из OSM.

## Расчёт риска (assess)
Python 3.10+, без внешних библиотек.
- Тесты расчёта (контрольные случаи ТЗ): `make test`; тесты SOS: `cd web && npm test`
- Пример T-001: `make demo`
- CLI: `bin/safetrip assess --trips trips.jsonl [--graph roads.geojson] --out assess.jsonl`
  (Windows: `set PYTHONPATH=engine` и `python -m safetrip assess ...`)
- Форматы и принятые толкования ТЗ: engine/FORMAT.md. Меры: data/mitigations.csv.
