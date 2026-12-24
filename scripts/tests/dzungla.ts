// Dżungla z mapy satelitarnej (src/map/dzungla.ts). node scripts/tests/dzungla.mjs; SWIAT=1 = też prawdziwa mapa przy Salto Ángel.
import assert from 'node:assert/strict';
import type { VectorTile } from '@mapbox/vector-tile';
import { lasZSatelity, wLesie, zarosnietaSkala } from '../../src/map/dzungla';

const kafel = (r: number[][], kind = 'forest') => ({ layers: { landcover: { length: 1, extent: 256, feature: () => ({ type: 3, properties: { kind }, loadGeometry: () => [r.map(([x, y]) => ({ x, y }))] }) } } }) as unknown as VectorTile;
// Kafelek z15 = 1 jednostka kafelka z7. Las to lewa połowa kafelka 10/20.
const pol = kafel([[0, 0], [10.5, 0], [10.5, 256], [0, 256], [0, 0]]);
const las = lasZSatelity(pol, 15, 10, 20);
assert(wLesie(las, 0.25, 0.5) && !wLesie(las, 0.75, 0.5));
assert(las.flat().every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1));
assert.equal(lasZSatelity(pol, 15, 11, 20).length, 0, 'sąsiad poza lasem');
assert.equal(lasZSatelity(kafel([[0, 0], [256, 0], [256, 256], [0, 256]], 'grassland'), 15, 10, 20).length, 0, 'łąka to nie las');
assert.equal(lasZSatelity(null, 15, 10, 20).length, 0, 'brak kafelka: mapa zostaje, jaka była');
const caly = lasZSatelity(kafel([[0, 0], [256, 0], [256, 256], [0, 256]]), 15, 10, 20);
assert.deepEqual(caly[0].map((p) => p.join()).sort(), ['0,0', '0,1', '1,0', '1,1']);
assert(zarosnietaSkala(caly, [[0, 0], [1, 0], [1, 0.6], [0, 0.6]]), 'płaskowyż „goła skała” pod lasem');
assert(!zarosnietaSkala(caly, [[0.4, 0.4], [0.6, 0.4], [0.6, 0.6], [0.4, 0.6]]), 'mała skała zostaje skałą');
assert(!zarosnietaSkala(las, [[0.6, 0], [1, 0], [1, 1], [0.6, 1]]), 'skała poza lasem zostaje skałą');
assert(!zarosnietaSkala([], [[0, 0], [1, 0], [1, 1], [0, 1]]));
console.log('✓ wycinanie lasu i skał');

if (process.env.SWIAT) {
  const { mapaSwiata, M } = await import('./mapa-swiata');
  const kto = async (nazwa: string, lat: number, lon: number) => {
    const c = mapaSwiata(lat, lon), at = c.fromLatLon(lat, lon);
    await c.ensure(at.x, at.y, 700 * M);
    const ile: Record<string, number> = {};
    for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const k = c.surfaceAt(at.x + i * 60 * M, at.y + j * 60 * M); ile[k] = (ile[k] ?? 0) + 1; }
    console.log(nazwa, ile, 'skał:', c.areas.filter((a) => a.kind === 'rock').length);
    return ile.las ?? 0;
  };
  assert(await kto('Auyán-tepui (płaskowyż)', 5.952, -62.56) > 300);
  assert(await kto('dolina pod Salto Ángel', 5.975, -62.52) > 300);
  assert(await kto('Amazonia koło Manaus', -2.6, -60.4) > 250);
  assert(await kto('Tatry, Kasprowy (bez zmian)', 49.232, 19.982) < 400);
  assert(await kto('Kair (pustynia i miasto)', 30.05, 31.24) < 20);
}
console.log('PASS');
