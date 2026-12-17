// Bundle with rolldown --platform node --format esm. No game account or server.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { FetchSource } from 'pmtiles';
import { worldMap, useWorldSource } from '../../src/map/world';
import { podworka, residential } from '../../src/map/podworka';
import { przedszkole } from '../../src/map/nauka';
import { PX_PER_M as m, wadeFactor } from '../../src/map/CityMap';
import { PODLOZE } from '../../src/content/podloze';
const tests: Record<string, number[]> = {
  berlin: [52.52, 13.405, 52.523726097, 13.399879956, 52.522, 13.417],
  singapur: [1.285, 103.86, 1.278, 103.847, 1.294, 103.855],
  barcelona: [41.406, 2.13, 41.39, 2.11, 41.419371602, 2.149756924],
  christchurch: [-43.53, 172.6, -43.543248819, 172.581727212, -43.53679542, 172.606375668],
};
export async function surface(name: string, lat: number, lon: number, r: number) {
  if (process.env.WORLD_URL) useWorldSource(new FetchSource(process.env.WORLD_URL));
  else {
    const data = readFileSync('data/world-sample/' + name + '.pmtiles');
    useWorldSource({
      getKey: () => name,
      getBytes: async (o, n) => ({
        data: data.buffer.slice(data.byteOffset + o, data.byteOffset + o + n) as ArrayBuffer,
      }),
    });
  }
  const map = worldMap(lat, lon);
  map.terrain = null;
  await map.ensure(0, 0, r * m);
  return map;
}
for (const name of process.argv.slice(2)) {
  const [lat, lon, a, b, c, d] = tests[name];
  const radius = Math.max(1800, Math.abs(b - d) * 58000 * Math.cos((lat * Math.PI) / 180) + 440);
  const map = await surface(name, lat, lon, radius);
  const rect = { x0: -6000, y0: -6000, x1: 6000, y1: 6000 };
  const pts = [...map.odkrycia.query(rect)];
  console.log(
    name,
    map.lines.length,
    map.buildings.length,
    pts.length,
    map.places.length,
    'libraries',
    map.places.filter((p) => p.kind === 'library').length,
    'kindergarten',
    map.places.filter((p) => p.isced === 'kindergarten').length,
  );
  assert(pts.length > 0);
  assert(map.places.some((p) => p.kind === 'library'));
  assert(map.places.some((p) => p.isced === 'kindergarten' && przedszkole(p)));
  const homes = map.buildings.filter((b) => !b.open && !b.addresses.length && residential(map, b));
  let yards = 0;
  for (let x = -6; x < 6; x++)
    for (let y = -6; y < 6; y++) {
      const items = podworka(map, 512 * x, 512 * y, 512, [], [], 2, []);
      for (const p of items) assert(!map.isBlocked(p.x, p.y) && !map.buildingAt(p.x, p.y));
      yards += items.length;
    }
  console.log('unaddressed residential candidates', homes.length, 'yard spans', yards);
  assert(homes.length && yards);

  assert.equal(pts.length, new Set(pts.map((p) => p.id)).size);
  for (const p of pts) assert(map.isFree(p.x, p.y, 5, 5) && map.nearPath(p.x, p.y) && map.reachesFar(p.x, p.y, 24));
  if (name === 'singapur' || name === 'berlin') {
    const again = worldMap(lat, lon);
    again.terrain = null;
    for (const x of [900, -900]) for (const y of [900, -900]) await again.ensure(x * m, y * m, 899 * m);
    const signature = (c: typeof map) =>
      [...c.odkrycia.query(rect)].map((p) => [p.id, p.x, p.y, p.typ].join('/')).sort();
    assert.deepEqual(signature(map), signature(again), 'discovery changed after reverse approach');
  }
  const path = map.roadPath(map.fromLatLon(a, b), map.fromLatLon(c, d))?.slice(2, -2);
  assert(path && path.length > 6, 'no path');
  const gaps: number[] = [],
    seen = new Set<string>();
  let level: 0 | 1 | -1 = 0,
    px = path[0],
    py = path[1];
  let time = 0,
    total = 0,
    last = 0,
    blocked = 0,
    lastAdded = 0,
    maxAdded = 0,
    added = 0;
  const services = map.places.filter(
    (p) =>
      ['shop', 'library', 'alchemist', 'bank', 'gear', 'hotel', 'school', 'hospital', 'university'].includes(p.kind) &&
      map.isFree(p.door.x, p.door.y, 2, 1.5),
  );
  for (let i = 0; i + 3 < path.length; i += 2) {
    const dx = path[i + 2] - path[i],
      dy = path[i + 3] - path[i + 1],
      len = Math.hypot(dx, dy),
      n = Math.ceil(len);
    for (let j = 0; j < n; j++) {
      const x = path[i] + (dx * j) / n,
        y = path[i + 1] + (dy * j) / n;
      const next: 0 | 1 | -1 | null = map.crossings!.step(level, px, py, x, y, 2);
      if (next === null || (!next && !map.heroFree(x, y, 2, 1.5))) {
        if (!blocked)
          console.log(
            'blocked',
            i,
            map.toLatLon(x, y),
            x,
            y,
            level,
            next,
            map.waterDepth(x, y),
            map.crossings!.pillar(x, y, 2),
          );
        blocked++;
      }
      level = next ?? level;
      px = x;
      py = y;
      const p = map.przyOdkryciu(x, y);
      // Face the target. Exclude interactions through a building even when both
      // ends fit in the action radius. Use a denser ray than the fog renderer.
      const clear = (q: { x: number; y: number }) => {
        const n = Math.ceil(Math.hypot(q.x - x, q.y - y));
        for (let i = 1; i < n; i++) if (map.buildingAt(x + ((q.x - x) * i) / n, y + ((q.y - y) * i) / n)) return false;
        return true;
      };
      const q = p && Math.hypot(p.x - x, p.y - y) <= 36 && clear(p) ? p : undefined;
      const s = services.find(
        (p) => Math.abs(p.door.x - x) < 36 && Math.hypot(p.door.x - x, p.door.y - y) <= 36 && clear(p.door),
      );
      const key = level ? undefined : (q?.id ?? (s && [s.door.x, s.door.y].join(':')));
      if (key && !seen.has(key)) {
        seen.add(key);
        if (q) {
          added++;
          maxAdded = Math.max(maxAdded, time - lastAdded);
          lastAdded = time;
        }
        gaps.push(time - last);
        last = time;
      }
      total += len / n / m;
      const depth = map.waterDepth(x, y, level);
      time += len / n / 32 / (level ? 1 : depth ? wadeFactor(depth) : PODLOZE[map.surfaceAt(x, y)]);
    }
  }
  gaps.push(time - last);
  assert.equal(blocked, 0);
  assert(Math.max(...gaps) <= 180);
  console.log(name, {
    m: Math.round(total),
    seconds: time.toFixed(1),
    total: seen.size,
    added,
    maxNewOnly: Math.max(maxAdded, time - lastAdded).toFixed(1),
    max: Math.max(...gaps).toFixed(1),
    blocked,
  });
}
