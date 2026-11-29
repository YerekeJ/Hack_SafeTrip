// Запуск: node --experimental-strip-types src/sos.test.ts
import assert from 'node:assert/strict';
import { buildSos, MAX_SOS, toLatin } from './sos.ts';

const base = { lat: 43.65, lon: 51.17, people: 3, car: 'Toyota Prado белый 4WD', waterL: 6, note: 'Застряли в солончаке' };
const r = buildSos(base);
assert.ok(r.ok);
if (r.ok) {
  assert.equal(r.text, 'SOS 43.65000,51.17000 ppl:3 car:Toyota Prado belyi 4WD water:6L Zastryali v solonchake');
  assert.ok(/^[\x20-\x7E]+$/.test(r.text));
}
assert.equal(toLatin('Көлік батып қалды, Ұзақ'), 'Kolik batyp qaldy, Uzaq');
const long = buildSos({ ...base, note: 'Көлік батып қалды '.repeat(30) });
assert.ok(long.ok && long.text.length <= MAX_SOS && long.truncated && long.text.startsWith('SOS 43.65000,51.17000'));
assert.deepEqual(buildSos({ ...base, lat: null }), { ok: false, missing: ['coords'] });
assert.deepEqual(buildSos({ ...base, lat: 95 }), { ok: false, missing: ['coords'] });
assert.deepEqual(buildSos({ ...base, people: null, waterL: null, car: '  ' }), { ok: false, missing: ['people', 'car', 'water'] });
assert.ok(buildSos({ ...base, waterL: 0 }).ok);
console.log('sos: all tests passed');
