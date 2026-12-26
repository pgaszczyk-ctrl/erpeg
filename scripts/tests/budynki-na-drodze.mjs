// Buildings a road runs through (map/przejazdy.ts): bridge pylons and toll gates never close a bridge, gateways can be
// walked, ordinary houses stay solid. Real world-map tiles: Puente General Rafael Urdaneta (Maracaibo, fixture),
// Puente de Segovia (Madrid) and an arch over Tatarska street (Kraków) from data/world-sample.
import assert from 'node:assert/strict';
import { readFileSync, openSync, readSync } from 'node:fs';
import { createServer } from 'vite';

globalThis.window ??= globalThis;
globalThis.fetch = async () => ({ ok: false, status: 404 }); // no terrain tiles in this test
const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const plik = (nazwa) => {
  const fd = openSync(`data/world-sample/${nazwa}.pmtiles`);
  return { getKey: () => nazwa, getBytes: async (o, l) => { const b = Buffer.alloc(l); readSync(fd, b, 0, l, o); return { data: b.buffer.slice(b.byteOffset, b.byteOffset + l) }; } };
};
try {
  const W = await vite.ssrLoadModule('/src/map/world.ts');
  const { PX_PER_M } = await vite.ssrLoadModule('/src/map/CityMap.ts');
  const { PMTiles } = await import('pmtiles');
  const HW = 3, HH = 2;
  // The hero's feet box, moved half a metre at a time along the line; steps aside (up to `bok` m) are allowed.
  const przejdz = (m, a, b, bok = 0) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y), u = (b.x - a.x) / L, v = (b.y - a.y) / L;
    for (let s = 0; s <= L; s += PX_PER_M / 2) {
      let ok = false;
      for (let d = 0; d <= bok * PX_PER_M && !ok; d += PX_PER_M / 2)
        for (const z of [d, -d]) if (m.heroFree(a.x + u * s - v * z, a.y + v * s + u * z, HW, HH)) ok = true;
      if (!ok) return `zamknięte po ${Math.round(s / PX_PER_M)} m z ${Math.round(L / PX_PER_M)}`;
    }
    return 'przejście';
  };

  // 1. Maracaibo: all six pylons, on both carriageways' bridge, across a tile edge that cuts the pylons in half.
  const kafle = JSON.parse(readFileSync('scripts/tests/fixtures/maracaibo-most.json'));
  const zwykly = PMTiles.prototype.getZxy;
  PMTiles.prototype.getZxy = async (z, x, y) => (z === 15 && kafle[`${x}/${y}`] ? { data: new Uint8Array(Buffer.from(kafle[`${x}/${y}`], 'base64')).buffer } : undefined);
  W.useWorldSource({ getKey: () => 'fixture' });
  let m = W.worldMap(10.5742, -71.5916);
  const p = (lat, lon) => m.fromLatLon(lat, lon);
  for (let lon = -71.614; lon < -71.528; lon += 0.006) { const q = p(10.5744, lon); await m.ensure(q.x, q.y, 500); }
  const mosty = m.lines.filter((l) => l.bridge && l.kind === 'major');
  assert(mosty.length, 'bridge lines imported');
  // Every bridge line, walked from end to end.
  for (const l of mosty) for (let i = 2; i < l.pts.length; i += 2) {
    const a = { x: l.pts[i - 2], y: l.pts[i - 1] }, b = { x: l.pts[i], y: l.pts[i + 1] };
    if (!m.ready({ x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) }) || l.elevated) continue;
    assert.equal(przejdz(m, a, b), 'przejście', `most ${l.id}`);
  }
  for (const [lat, lon] of [[10.5742, -71.5972], [10.5742, -71.5951], [10.5743, -71.5929], [10.5743, -71.5908], [10.5744, -71.5886], [10.5744, -71.5865]])
    for (const d of [-0.00015, 0, 0.00015]) { const q = p(lat + d, lon); assert(!m.buildingAt(q.x, q.y), `pylon ${lon} is no house`); }
  for (const [lat, lon] of [[10.57342, -71.61406], [10.57601, -71.52886]]) { const q = p(lat, lon); assert(!m.buildingAt(q.x, q.y), 'toll gate is open'); }
  assert(m.buildings.length >= 1, 'ordinary houses on the shore stay');
  console.log(`Maracaibo: ${mosty.length} odcinków mostu, ${m.buildings.length} zwykłych budynków`);
  PMTiles.prototype.getZxy = zwykly;

  // 2. Madrid: the bridge itself is a "building".
  W.useWorldSource(plik('madryt'));
  m = W.worldMap(40.414, -3.7228);
  let q = p(40.414, -3.7228);
  await m.ensure(q.x, q.y, 300);
  assert(!m.buildingAt(q.x, q.y), 'Puente de Segovia is no house');

  // 3. Kraków: a street through a house – the house stays, only the street through it opens.
  W.useWorldSource(plik('krakow'));
  m = W.worldMap(50.05491, 19.92492);
  q = p(50.05491, 19.92492);
  await m.ensure(q.x, q.y, 300);
  const dom = m.buildings.filter((b) => b.przejazdy && b.x0 < q.x && b.x1 > q.x && b.y0 < q.y && b.y1 > q.y)[0];
  assert(dom, 'the house over Tatarska is kept');
  for (const { pts } of dom.przejazdy) for (let i = 2; i < pts.length; i += 2)
    assert.equal(przejdz(m, { x: pts[i - 2], y: pts[i - 1] }, { x: pts[i], y: pts[i + 1] }, 2), 'przejście', 'gateway');
  let mur = 0, wszystkie = 0;
  for (let x = dom.x0; x < dom.x1; x += 4) for (let y = dom.y0; y < dom.y1; y += 4) if (m.buildingAt(x, y) === dom) { wszystkie++; if (m.isBlocked(x, y)) mur++; }
  assert(mur / wszystkie > 0.5, `the rest of the house is solid (${mur}/${wszystkie})`);
  const zPrzejazdem = m.buildings.filter((b) => b.przejazdy).length;
  assert(zPrzejazdem <= 5, 'gateways stay rare');
  console.log(`Kraków: ${m.buildings.length} budynków, z przejazdem ${zPrzejazdem}, mur ${mur}/${wszystkie}`);
  console.log('PASS');
} finally { await vite.close(); }
