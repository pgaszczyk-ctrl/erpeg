import { surface } from './world-f2';
import assert from 'node:assert/strict';
import { PX_PER_M as m } from '../../src/map/CityMap';
import { worldMap } from '../../src/map/world';

for (const [name, lat, lon, cases] of [
  [
    'berlin',
    52.52,
    13.405,
    [
      [1, 52.515138, 13.406877],
      [-1, 52.521451, 13.415849],
    ],
  ],
  [
    'singapur',
    1.285,
    103.86,
    [
      [1, 1.287358, 103.860884],
      [-1, 1.281319, 103.853169],
    ],
  ],
] as const) {
  const map = await surface(name, lat, lon, 1800);
  const c = map.crossings!;
  const second = worldMap(lat + 0.01, lon - 0.01);
  second.terrain = null;
  const anchor = second.fromLatLon(lat, lon);
  await second.ensure(anchor.x, anchor.y, 1650 * m);
  for (const [level, y, x] of cases) {
    const p = map.fromLatLon(y, x),
      a = c.at(level, p.x, p.y)!;
    assert(a);
    for (const dir of [1, -1]) {
      const at = (s: number) => a.at(dir === 1 ? s : a.length - s);
      let active = 0,
        prev = at(-4 * m);
      for (let s = -4 * m + 0.47; s < a.length + 4 * m; s += 0.47) {
        const q = at(s);
        const next = c.step(active as 0 | 1 | -1, prev.x, prev.y, q.x, q.y, 2);
        assert.equal(next, s < 0 || s > a.length ? 0 : level, name + ' ' + level + ' at ' + s / m);
        if (next) {
          assert.equal(c.at(next, q.x, q.y), a);
          assert.equal(map.waterDepth(q.x, q.y, next), 0);
        } else assert(map.heroFree(q.x, q.y, 2, 1.5));
        active = next!;
        prev = q;
      }
    }
    const mid = a.at(a.length / 2),
      side = a.at(a.length / 2, a.width + 20 * m);
    assert.equal(c.step(level, mid.x, mid.y, side.x, side.y, 2), null);
    const ll = map.toLatLon(mid.x, mid.y),
      q = second.fromLatLon(ll.lat, ll.lon);
    assert(a.key);
    const restored = second.crossings!.at(level, q.x, q.y, a.key)!;
    assert.equal(second.crossings!.restore(level, q.x, q.y, '-60,0'), 0);
    assert(restored && Math.abs(restored.length - a.length) < 3 * m);
    console.log(
      name,
      level,
      (a.length / m).toFixed(1),
      a.segments.length,
      'segments, both directions, save, reprojection PASS',
    );
  }
}
