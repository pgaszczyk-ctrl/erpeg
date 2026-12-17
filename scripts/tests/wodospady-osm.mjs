// Check the source fixture independently of the global game index.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const falls = [],
  cliffs = [];
let trail;
for (const row of gunzipSync(readFileSync('data/tatry-osm.geojsonseq.gz')).toString().split('\n')) {
  if (!/waterfall|"cliff"|w33617093/.test(row)) continue;
  const { properties: p, geometry: g, id } = JSON.parse(row.replace(/^\x1e/, ''));
  if (g.type === 'Point' && p.waterway === 'waterfall') {
    const [lon, lat] = g.coordinates;
    falls.push({ node: Number(id.slice(1)), lat, lon, height: parseFloat(p.height) || null });
  }
  if (p.natural === 'cliff' && g.type === 'LineString') cliffs.push({ id, pts: g.coordinates });
  if (id === 'w33617093') trail = g.coordinates;
}
for (const f of falls) {
  const matches = cliffs.find((c) => c.pts.some(([x, y]) => x === f.lon && y === f.lat));
  if (matches) f.cliff = Number(matches.id.slice(1));
}
const main = falls.find((f) => f.node === 3503513134),
  second = falls.find((f) => f.node === 6749758399);
assert.equal(main.height, 70);
assert.ok(main.cliff === 621838972 && main.cliff === second.cliff);
const local = ([lon, lat]) => [(lon - main.lon) * 72860, (main.lat - lat) * 111220];
let dist = Infinity;
for (let i = 1; i < trail.length; i++) {
  const [x, y] = local(trail[i - 1]),
    [a, b] = local(trail[i]),
    dx = a - x,
    dy = b - y;
  const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy)));
  dist = Math.min(dist, Math.hypot(x + t * dx, y + t * dy));
}
console.log(falls.length, 'falls, separation', Math.hypot(...local([second.lon, second.lat])), 'm, trail', dist, 'm');
assert.ok(dist > 13);
