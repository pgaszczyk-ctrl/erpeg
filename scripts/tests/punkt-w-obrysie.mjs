// Bug report 80 (29 Nov 2026): the band index in pointInRings must give exactly the plain scan's answers.
// Uses the real Lublin index (public/map/lublin.json, built by npm run map). Run:
//   node --experimental-strip-types scripts/tests/punkt-w-obrysie.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pointInRings, CityMap } from '../../src/map/CityMap.ts';
function stary(rings, x, y) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const yi = r[i + 1], yj = r[j + 1];
    if (yi > y !== yj > y) { const xi = r[i], xj = r[j]; if (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; }
  }
  return inside;
}
const city = new CityMap(JSON.parse(fs.readFileSync('public/map/lublin.json', 'utf8')));
const duze = city.areas.filter((a) => a.rings.reduce((s, r) => s + r.length, 0) >= 2048);
assert(duze.length, 'a big outline in the index');
let n = 0, wPlus = 0, tStary = 0, tNowy = 0;
let s = 12345; const los = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
for (const a of duze) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of a.rings) for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
  const pkt = [];
  for (let k = 0; k < 20000; k++) pkt.push([x0 - 50 + los() * (x1 - x0 + 100), y0 - 50 + los() * (y1 - y0 + 100)]);
  // vertices themselves and points on horizontal edges (y exactly a vertex's y)
  for (const r of a.rings.slice(0, 300)) for (let i = 0; i < r.length; i += 2) pkt.push([r[i], r[i + 1]], [r[i] + 0.5, r[i + 1]]);
  let t = performance.now(); const A = pkt.map(([x, y]) => stary(a.rings, x, y)); tStary += performance.now() - t;
  pointInRings(a.rings, 0, 0); // first test only marks the outline
  t = performance.now(); const B = pkt.map(([x, y]) => pointInRings(a.rings, x, y)); tNowy += performance.now() - t;
  for (let k = 0; k < pkt.length; k++) { assert.equal(B[k], A[k], `${a.kind} at ${pkt[k]}`); n++; if (A[k]) wPlus++; }
}
console.log(`${duze.length} big outlines, ${n} points (${wPlus} inside) identical; old ${tStary.toFixed(0)} ms, new ${tNowy.toFixed(0)} ms (incl. index build)`);
console.log('OK');
