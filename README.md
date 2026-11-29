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
- База мест: `data/kb/places.jsonl`, 19 записей (9 святынь, 6 природных мест, 2 памятника истории, 3 посёлка), отобраны самые известные места с точными координатами, описанием и дорогой. У каждой записи источники с датами и дата сбора. Проверка: `python3 scripts/validate_kb.py`.
- Часть объектов взята с сайта Мангистауского историко-культурного заповедника (mangystau.inmap.kz): координаты, район, описание пересказано своими словами. Казахские и английские описания пересказаны по языковым версиям сайта (`translated: source`); у трёх объектов языковых версий нет, их тексты переведены машинно (`translated: machine`).
- Координаты святынь взяты с официальной карты объекта ЮНЕСКО «Rock Mosques and Associated Sacred Sites of Mangystau», остальные из Википедии и путеводителей.
- Тексты на казахском и английском переведены машинно (`translated: machine`) и требуют проверки человеком. Официальных правил посещения святынь на gov.kz и сайте ЮНЕСКО нет, правила взяты из СМИ и туристических порталов.
- Связь: у каждого места поле `coverage` и уровень `coverage_level` (none/partial/good/unknown). Источники: туроператор Tour-Mangystau (по местам, без разбивки по операторам; возможна заинтересованность), Kcell о 4G в городах, СМИ и акимат. Официальных карт покрытия по трассам нет; за пределами городов и республиканских трасс приложение исходит из того, что связи может не быть. В графе признак `no_coverage` проставлен по этим данным.
- Учебный граф `data/geo/demo_mangystau.geojson`: координаты мест из базы, дорожные расстояния и признаки рёбер приблизительные, по путеводителям. Заменяется графом из OSM.

- Вопросы помощника: 90 (по 30 на ru/kk/en), из них 15 с отказом; 30 отложены для проверки (`data/qa_val.jsonl`). Эталоны в `data/qa_gold.jsonl`, проверка: `python3 scripts/validate_qa.py`. Казахские формулировки требуют проверки носителем.

## Расчёт риска (assess)
Python 3.10+, без внешних библиотек.
- Тесты расчёта (контрольные случаи ТЗ): `make test`; тесты SOS: `cd web && npm test`
- Пример T-001: `make demo`
- CLI: `bin/safetrip assess --trips trips.jsonl [--graph roads.geojson] --out assess.jsonl`
  (Windows: `set PYTHONPATH=engine` и `python -m safetrip assess ...`)
- Форматы и принятые толкования ТЗ: engine/FORMAT.md. Меры: data/mitigations.csv.
