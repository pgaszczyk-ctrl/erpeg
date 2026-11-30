// Unit test of the distance-as-time formatter (owner, 30 Nov 2026: „gracz nie widzi kilometrów, tylko czas”).
// node --experimental-strip-types scripts/tests/czas-podrozy.mjs
import assert from 'node:assert/strict';
import { formatCzasPodrozy as f, formatCzasKrotki as k, ustawJezykCzasu, pxNaSekunde, PREDKOSC_PIESZO_KMH } from '../../src/czasPodrozy.ts';

ustawJezykCzasu('pl');
const przypadki = [
  [400, 60, '<1 min'],        // poniżej 1 min
  [999, 60, '<1 min'],
  [1000, 60, 'ok. 1 min'],
  [7400, 60, 'ok. 7 min'],    // 1–60 min, pełne minuty
  [60000, 60, 'ok. 60 min'],
  [100000, 60, 'ok. 1 h 40 min'], // > 60 min: godziny i minuty co 5 min
  [92000, 60, 'ok. 1 h 30 min'],
  [120000, 60, 'ok. 2 h'],    // pełna godzina bez „0 min”
  [595000, 60, 'ok. 9 h 55 min'],
  [730000, 60, 'ok. 12 h'],   // 10 h i więcej: pełne godziny
  [100000, 150, 'ok. 40 min'], // kolej
  [300000, 150, 'ok. 2 h'],
];
for (const [m, v, ocz] of przypadki) assert.equal(f(m, v), ocz, `${m} m przy ${v} km/h`);
assert.equal(f(7400), 'ok. 7 min', 'domyślnie pieszo 60 km/h');
assert.equal(k(100000), '1 h 40 min');
assert.equal(k(300), '<1 min');
ustawJezykCzasu('en');
assert.equal(f(7400), 'about 7 min');
assert.equal(f(300), '<1 min');
ustawJezykCzasu('pl');
// 60 km/h = 16,67 m/s ≈ 32 px/s at 1.92 px/m; 1 km in 60 s.
assert.equal(PREDKOSC_PIESZO_KMH, 60);
assert.ok(Math.abs(pxNaSekunde(60) - 32) < 0.01, `${pxNaSekunde(60)} px/s`);
assert.ok(Math.abs((1000 * 1.92) / pxNaSekunde(60) - 60) < 1e-9);
console.log(`czas-podrozy: ${przypadki.length + 8} sprawdzeń OK`);
