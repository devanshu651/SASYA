"""Check the C++ JSON template without executing board code."""
import ast
import datetime
import json
import pathlib
import re

source = (pathlib.Path(__file__).parents[1] / 'SasyaDevice' / 'Reading.h').read_text()
block = source.split('const int length = std::snprintf(', 1)[1].split('eventId, capturedAt', 1)[0]
template = ''.join(ast.literal_eval(s) for s in re.findall(r'"(?:[^"\\]|\\.)*"', block))
reading = json.loads(template % ('boot-test-1', '2026-12-29T08:00:05Z', 28.5, 75.0, 'false', 'simulated'))
assert set(reading) == {'device_id', 'lot_id', 'event_id', 'captured_at', 'temperature_c', 'humidity_pct', 'fan_on', 'source'}
assert reading['device_id'] == 'ESP-01' and reading['lot_id'] == 'LOT-001'
assert reading['source'] == 'simulated' and reading['event_id'] == 'boot-test-1'
assert type(reading['fan_on']) is bool and reading['fan_on'] is False
assert type(reading['temperature_c']) is float and reading['temperature_c'] == 28.5
assert type(reading['humidity_pct']) is float and reading['humidity_pct'] == 75
assert reading['captured_at'].endswith('Z')
datetime.datetime.fromisoformat(reading['captured_at'].replace('Z', '+00:00'))
print('v1 JSON template check passed. Board/runtime execution remains pending.')
