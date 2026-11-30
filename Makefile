GRAPH ?= data/geo/demo_mangystau.geojson
.PHONY: test demo eval package check

test:            ## тесты расчёта и помощника (контрольные случаи ТЗ)
	cd engine && python3 -m unittest discover -s tests

demo:            ## пример T-001 из ТЗ
	bin/safetrip assess --trips data/trips/sample_t001.jsonl --graph data/geo/sample_t001.geojson --out /tmp/assess_t001.jsonl && cat /tmp/assess_t001.jsonl

check:           ## проверка данных: база мест, вопросы
	python3 scripts/validate_kb.py && python3 scripts/validate_qa.py

eval:            ## результаты и метрики на собственной валидации
	mkdir -p results
	python3 scripts/run_eval.py --graph $(GRAPH)

package:         ## офлайн-пакет и SHA-256
	python3 scripts/make_package.py
