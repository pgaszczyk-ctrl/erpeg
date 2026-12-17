// Bundle like levels-f2.ts. WORLD_URL enables additional live archive checks.
import { surface } from './world-f2';
import { generate, region, simulate } from '../../src/map/stada';
import { localFalls } from '../../src/map/progi';
import { Terrain } from '../../src/map/terrain';
import { PX_PER_M as m } from '../../src/map/CityMap';

import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { PNG } = createRequire(import.meta.url)('pngjs');
const remote = process.env.WORLD_URL;
delete process.env.WORLD_URL;
const c = await surface('triglav', 46.38, 13.835, 2000);
Terrain.prepared = false;
const tr = new Terrain((x, y) => c.toLatLon(x, y), m);
// Replace only browser PNG decoding, keeping game interpolation, slopes and habitats.
Object.assign(tr, {
  async fetchTile(x: number, y: number) {
    const root = process.env.TERRAIN_URL ?? 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
    const { data } = PNG.sync.read(
      Buffer.from(await (await fetch(root + '/13/' + x + '/' + y + '.png')).arrayBuffer()),
    );
    return Float32Array.from(
      { length: 65536 },
      (_, i) => data[4 * i] * 256 + data[4 * i + 1] + data[4 * i + 2] / 256 - 32768,
    );
  },
});
await tr.load({ x0: -2100 * m, x1: 2100 * m, y0: -2100 * m, y1: 2100 * m });
c.terrain = tr;
let sheep = 0,
  goats = 0;
for (let i = -10; i < 10; i++)
  for (let j = -10; j < 10; j++) {
    const h = generate(c, i, j);
    if (!h) continue;
    if (h.goat) goats++;
    else sheep++;
    for (let k = 0; k < 100; k++) {
      simulate(h, 0.05, h.x + 5, h.y);
      for (const a of h.members) assert(h.ground.free(a.x, a.y));
    }
  }
console.log('Triglav', tr.heightAt(0, 0), { sheep, goats });
assert(goats > 0 && sheep > 0);
assert(!region(63.53, -19.51).chamois);
if (remote) {
  process.env.WORLD_URL = remote;
  for (const [lat, lon] of [
    [63.5321038, -19.511292],
    [45.57463, -122.10817],
  ]) {
    const map = await surface('', lat, lon, 350);
    map.waterfalls = localFalls(map, 0, 0, m);
    const f = map.waterfalls.find((f) => Math.hypot(f.x, f.y) < 16 * m);
    console.log(lat, lon, map.lines.filter((l) => l.kind === 'river' || l.kind === 'stream').length, 'channels', f);
    assert(f);
    if (f) {
      assert(!map.heroFree(f.x, f.y, 2, 1.5));
      assert(!map.atFall(f.x, f.y, 1));
    }
  }
}
