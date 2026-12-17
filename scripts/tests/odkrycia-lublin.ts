// Run from the repository after npm run map. No straight-line fallback for missing links.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { CityMap, PX_PER_M as M } from '../../src/map/CityMap';
import { PODLOZE } from '../../src/content/podloze';
import { punktPamieci } from '../../src/content/miejscaPamieci';
import { zadanie } from '../../src/scenes/Odkrycia';
const load = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const index = load('public/map/lublin.json');
const city = new CityMap({ ...load('.cache/lublin-full.json'), odkryciaPx: index.odkryciaPx });
const points = city.odkrycia.query({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height });
assert(points.size > 0);
const reload = new CityMap(index);
const ids = new Set<string>();
for (const p of points) {
  assert(!ids.has(p.id) && !punktPamieci(city, p.x, p.y) && city.isFree(p.x, p.y, 5, 5));
  ids.add(p.id);
  assert.deepEqual(reload.przyOdkryciu(p.x, p.y), p);
  assert.equal(reload.przyOdkryciu(p.x + 23 * M, p.y)?.id, p.id);
  assert.equal(reload.przyOdkryciu(p.x + 25 * M, p.y), undefined);
  assert(city.nearPath(p.x, p.y));
  assert(city.reachesFar(p.x, p.y, 24));
  assert(!city.areaKindsAt(p.x, p.y).includes('cemetery'));
  const q = zadanie(p);
  assert.equal(new Set(q.buttons).size, q.buttons.length);
  assert(q.correct === null || q.buttons[q.correct]);
  if (q.correct !== null) {
    const answer = q.buttons[q.correct];
    if (p.typ === 'zawor') assert.equal(+answer, 2 + ((p.seed >>> 8) % 7));
    if (p.typ === 'poczta') assert.equal(Math.floor(+answer / 10), 10 + (p.seed % 80));
    if (p.typ === 'depesza')
      assert.equal(parseInt(answer.replaceAll(' ', '').replaceAll('·', '0').replaceAll('—', '1'), 2), 15 - ((p.seed % 8) + 1));
  }
}
console.log('Punkty', points.size);
type LL = [number, number];
const routes: Record<string, LL[]> = {
  'Stare Miasto': [
    [51.249, 22.54],
    [51.2484, 22.568],
    [51.2503, 22.572],
    [51.252, 22.594],
  ],
  Rury: [
    [51.227, 22.492],
    [51.234, 22.515],
    [51.239, 22.54],
    [51.237, 22.557],
  ],
  Obrzeża: [
    [51.218, 22.455],
    [51.227, 22.478],
    [51.24, 22.498],
    [51.253, 22.51],
  ],
};
const services = new Set([
  'shop',
  'alchemist',
  'library',
  'university',
  'school',
  'hospital',
  'gear',
  'hotel',
  'bank',
  'merchant',
  'camp',
]);
const paths: Record<string, number[]> = {};

for (const [name, stops] of Object.entries(routes)) {
  const path: number[] = [];
  for (let i = 1; i < stops.length; i++) {
    const leg = city.roadPath(city.fromLatLon(...stops[i - 1]), city.fromLatLon(...stops[i]));
    assert(leg && leg.length >= 8, 'Brak drogi ' + name);
    // Drop arbitrary lat/lon ends. Only connected road vertices may be walked.
    if (path.length) assert.deepEqual(path.slice(-2), leg.slice(2, 4));
    path.push(...leg.slice(path.length ? 4 : 2, -2));
  }
  paths[name] = path;
  let metres = 0;
  for (let i = 0; i + 3 < path.length; i += 2) {
    const ax = path[i],
      ay = path[i + 1],
      dx = path[i + 2] - ax,
      dy = path[i + 3] - ay;
    const L = Math.hypot(dx, dy),
      steps = Math.ceil(L);
    for (let j = 0; j < steps; j++) assert(city.isFree(ax + (j * dx) / steps, ay + (j * dy) / steps, 2, 1.5), 'Blokada ' + name);
    metres += L / M;
  }
  console.log(name, metres.toFixed(1), 'm');
}
// The browser checks the full collision function, visibility, terrain, and actual interaction targets.
writeFileSync(process.env.TRASY || '.cache/odkrycia.json', JSON.stringify({ paths, services: [...services], PODLOZE }));
