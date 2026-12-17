// Bundle like levels-f2.ts. Uses only the checked-in Zakopane and Terrarium samples.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { surface } from './world-f2';
import { PX_PER_M as m } from '../../src/map/CityMap';
import { generate, simulate } from '../../src/map/stada';
import { localFalls } from '../../src/map/progi';
import { Terrain } from '../../src/map/terrain';

delete process.env.WORLD_URL;
const city = await surface('zakopane', 49.2141556, 20.0439611, 2750);
const { PNG } = createRequire(import.meta.url)('pngjs');
Object.assign(Terrain, { prepared: false });
const terrain = new Terrain((x, y) => city.toLatLon(x, y), m);
const missing: string[] = [];
// Keep the game's slope and interpolation code. Node has no browser PNG decoder.
Object.assign(terrain, {
  async fetchTile(x: number, y: number) {
    const file = 'data/world-sample/terrarium/13/' + x + '/' + y + '.png';
    try {
      const { data } = PNG.sync.read(readFileSync(file));
      return Float32Array.from({ length: 65536 }, (_, i) =>
        data[4*i]*256 + data[4*i+1] + data[4*i+2]/256 - 32768);
    } catch (e) {
      missing.push(file);
      throw e;
    }
  },
});
const r = 2600 * m;
await terrain.load({ x0: -r, x1: r, y0: -r, y1: r });
assert.deepEqual(missing, [], 'incomplete terrain fixture');
assert(terrain.heightAt(0, 0) > 1500);
city.terrain = terrain;

city.waterfalls = localFalls(city, 0, 0, m);
const lips = city.waterfalls.filter(f => Math.hypot(f.x, f.y) < 12*m);
assert.equal(lips.length, 2, 'both Siklawa channels');
assert(Math.hypot(lips[0].x-lips[1].x, lips[0].y-lips[1].y) > 4*m);
for (const f of lips) {
  assert(city.atFall(f.x, f.y));
  assert(!city.heroFree(f.x, f.y, 2, 1.5));
}

// Sample the mapped trail by the waterfall at intervals no greater than half a metre.
let samples = 0, closest = Infinity;
for (const { kind, pts } of city.lines) {
  if (kind !== 'path') continue;
  for (let k = 2; k < pts.length; k += 2) {
    const dx = pts[k]-pts[k-2], dy = pts[k+1]-pts[k-1];
    const steps = Math.ceil(Math.hypot(dx, dy) / (0.5*m));
    for (let i = 0; i < steps; i++) {
      const x = pts[k-2]+dx*i/steps, y = pts[k-1]+dy*i/steps;
      const d = Math.hypot(x, y)/m;
      if (d > 75) continue;
      samples++;
      closest = Math.min(closest, d);
      assert(city.heroFree(x, y, 2, 1.5), 'blocked trail at ' + [x, y]);
    }
  }
}
assert(samples > 150 && closest < 20, 'missing nearby trail');

let sheep = 0, chamois = 0;
for (let i = -14; i < 14; i++) {
  for (let j = -14; j < 14; j++) {
    const herd = generate(city, i, j);
    if (!herd) continue;
    if (herd.goat) chamois++;
    else sheep++;
    for (let k = 0; k < 100; k++) {
      simulate(herd, 0.05, herd.x + 5, herd.y);
      for (const animal of herd.members) assert(herd.ground.free(animal.x, animal.y));
    }
  }
}
assert(sheep > 0 && chamois > 0);
console.log('Tatry', { channels: lips.length, samples, closest, sheep, chamois });
