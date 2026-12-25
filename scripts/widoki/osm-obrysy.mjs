// Prawdziwe obrysy z mapy świata (budynki i ich części z wysokościami, drogi, woda, place) wokół dużych cudów, w metrach od środka
// (x na wschód, y na południe) → .cache/osm.json. Na nich stoją bryły w świecie gry.  node scripts/widoki/osm-obrysy.mjs [id,id]
import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import * as PbfM from 'pbf';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const Pbf = PbfM.PbfReader ?? PbfM.Pbf ?? PbfM.default, pm = new PMTiles('https://pub-e885d1b5314941a1bc22df18bed8e25d.r2.dev/world-20261103.pmtiles');
const zr = readFileSync('scripts/widoki/teren/miejsca.ts', 'utf8'), tylko = process.argv[2]?.split(','), O = existsSync('.cache/osm.json') ? JSON.parse(readFileSync('.cache/osm.json', 'utf8')) : {};
const L = [...zr.matchAll(/^ {2}(\w+): \[([-\d.]+), ([-\d.]+)\]/gm)].map((m) => [m[1], +m[2], +m[3]]).filter(([i]) => !tylko || tylko.includes(i));
const jeden = async ([id, la, lo]) => {
  const R0 = id === 'piramidy' ? 820 : id === 'wielkimur' ? 1500 : 260, n = 2 ** 15, X = (lo + 180) / 360 * n, s = Math.sin(la * Math.PI / 180), Y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n, mpt = 40075016 * Math.cos(la * Math.PI / 180) / n, R = R0 / mpt, out = [];
  for (let y = Math.floor(Y - R); y <= Math.floor(Y + R); y++) for (let x = Math.floor(X - R); x <= Math.floor(X + R); x++) {
    const t = await pm.getZxy(15, x, y); if (!t) continue;
    for (const [w, l] of Object.entries(new VectorTile(new Pbf(new Uint8Array(t.data))).layers)) if (/building|landuse|roads|water|pois/.test(w)) for (let i = 0; i < l.length; i++) {
      const f = l.feature(i), g = f.loadGeometry().map((r) => r.map((p) => [+((x + p.x / l.extent - X) * mpt).toFixed(1), +((y + p.y / l.extent - Y) * mpt).toFixed(1)]));
      if (g.some((r) => r.some(([a, b]) => Math.hypot(a, b) < R0 - 30))) out.push({ w, id: f.id, t: f.type, p: f.properties, g });
    }
  }
  O[id] = out;
};
for (let i = 0; i < L.length; i += 3) await Promise.all(L.slice(i, i + 3).map(jeden));
writeFileSync('.cache/osm.json', JSON.stringify(O));
for (const id in O) { const b = O[id].filter((q) => q.w === 'buildings'); console.log(id.padEnd(15), 'bud', b.length, 'części', b.filter((q) => q.p.kind === 'building_part').length, 'z wys.', b.filter((q) => q.p.height).length, 'max', Math.max(0, ...b.map((q) => +q.p.height || 0))); }
