// The map turns dark one hour after sunset and light at sunrise, anywhere on Earth. Run: node --experimental-strip-types scripts/tests/nocna-mapa.mjs
import assert from 'node:assert/strict';
import { nocnaMapa, wysokoscSlonca } from '../../src/content/slonce.ts';
const MIN = 60000;
for (const [n, lat, lon] of [['Lublin', 51.25, 22.57], ['Sydney', -33.87, 151.21], ['Quito', -0.18, -78.47], ['San Francisco', 37.77, -122.42]]) {
  for (const dzien of ['2026-03-20', '2026-06-21', '2026-12-23']) {
    const t0 = Date.parse(`${dzien}T00:00:00Z`);
    let zachod = 0, wschod = 0, ciemna = 0, jasna = 0;
    for (let t = t0; t < t0 + 1440 * 2 * MIN; t += MIN) {
      const a = (q) => wysokoscSlonca(lat, lon, new Date(q)) < -0.833, m = (q) => nocnaMapa(lat, lon, new Date(q));
      if (!zachod && a(t) && !a(t - MIN)) zachod = t;
      if (zachod && !ciemna && m(t)) ciemna = t;
      if (ciemna && !wschod && !a(t)) wschod = t;
      if (ciemna && !jasna && !m(t)) jasna = t;
    }
    assert.ok(zachod && ciemna && jasna);
    assert.equal((ciemna - zachod) / MIN, 60, `${n} ${dzien}`);
    assert.equal(jasna, wschod, `${n} ${dzien}`);
  }
}
assert.equal(nocnaMapa(78.2, 15.6, new Date('2026-12-23T12:00Z')), true); // polar night
assert.equal(nocnaMapa(78.2, 15.6, new Date('2026-06-21T00:00Z')), false); // midnight sun
assert.equal(nocnaMapa(NaN, NaN), false);
console.log('OK');
