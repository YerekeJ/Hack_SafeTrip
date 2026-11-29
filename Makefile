.PHONY: test demo
test:
	cd engine && python3 -m unittest discover -s tests
demo:
	bin/safetrip assess --trips data/trips/sample_t001.jsonl --graph data/geo/sample_t001.geojson --out /tmp/assess_t001.jsonl && cat /tmp/assess_t001.jsonl
