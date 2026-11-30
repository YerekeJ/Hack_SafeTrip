# Форматы входа assess (наше предложение, согласовать с коллегой)

## Ребро графа (Feature с LineString в geo/roads.geojson)
properties: id, from, to, length_km, surface (asphalt|grader|dirt|offroad; понимает и «асфальт/грейдер/грунт/бездорожье»),
флаги true/false: offroad, requires_4wd, no_coverage, sor, open_terrain, restricted.
Координаты узлов берутся из концов линии (порядок «долгота, широта»).

## Поездка (строка trips_*.jsonl), сверх полей примера T-001
- stops: [{"node": "B", "duration_min": 30}]: время остановки входит в прибытие, но не в время за рулём
- fuel_stations: ["B"]: доступные по сценарию заправки (узлы)
- node_types: {"C": "settlement"}: settlement|camp|overnight; для after_sunset без night_windows
- camps: [{"id": "K1", "node": "C", "day": 1, "coordinates": [lon, lat], "cliff_distance_m": 29}]
- permit_zones: ["E7"]: рёбра или узлы с пропуском (дополнительно к флагу restricted)
- sacred_points: ["BEKET"]: узлы сакральных объектов
- weather: объект для всей поездки или список [{"day": 2, "segment"|"edge": "...", "temp_c", "gust_m_s", "rain_72h_mm"}]

## Решения, где ТЗ допускает толкование
- Участок (segments[].id) = пара соседних обязательных точек «A-C».
- Место фактора: ребро (sor_wet, single_vehicle_offroad, vehicle_mismatch, wind_dust, permit_required),
  интервал «начало-конец» (fuel_gap, no_coverage_long), узел (after_sunset, sacred_site_rules),
  стоянка (cliff_camp), "day" (long_drive), первый жаркий участок дня (heat_water).
- Участок без связи продолжается через границы участков и дней.
- Нет обязательного поля или пути: insufficient_data и список missing.
- Закат без night_windows: алгоритм NOAA по координатам узла, UTC+5.

## Вопросы помощника (data/qa_*.jsonl)
- qa_train.jsonl и qa_val.jsonl: {qid, lang, question, context{now, trip_id?}, type}. qa_val (каждый третий базовый вопрос, 30 шт.) не используется для настройки.
- qa_gold.jsonl: {qid, answer, citations[], abstained}.
- Ссылки: kb:place:<id>#<поле> (поля description, rules, safety, road, opening_hours, services) и calc:<trip_id>#<часть>,
  части: route (км, время, прибытие), arrival, sun (закат в точке), fuel, coverage, vehicle, long_drive, sor.
- Поездки для вопросов с расчётом: data/trips/qa_trips.jsonl (QT-1…QT-5). Цифры в эталонах посчитаны движком assess.
- Проверка: python3 scripts/validate_qa.py

## Соры, нарисованные вручную (data/geo/sor_manual.geojson)
- FeatureCollection из Polygon или MultiPolygon, у каждого `properties.name` (например «Тузбаир»).
- Рисуются по спутниковой подложке на geojson.io: только видимая граница сора, без запаса.
- Если файл лежит рядом с графом, `Graph.load` сам ставит `sor=true` всем рёбрам, которые заходят в полигон
  (вершина внутри или пересечение границы). Затем sor_wet считается как обычно: осадки за 72 ч больше 5 мм.
