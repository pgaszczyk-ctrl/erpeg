// Co widzi satelita (landcover, z7) i co ma OSM (z14: landuse) pod każdym cudem świata. Sam odczyt mapy gry.
import './mapa-swiata';
import { kafelSwiata } from '../../src/map/world';
import { CUDA } from '../../src/content/cudaSwiata';
const punkt = (lat: number, lon: number, z: number) => { const n = 2 ** z, r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n]; };
async function kind(warstwa: string, lat: number, lon: number, z: number) {
  const [x, y] = punkt(lat, lon, z), t = await kafelSwiata(z, Math.floor(x), Math.floor(y)).catch(() => undefined);
  if (t === undefined) return 'BŁĄD';
  const l = t?.layers[warstwa]; if (!l) return 'brak';
  let w = 'brak'; const px = (x % 1) * l.extent, py = (y % 1) * l.extent;
  for (let i = 0; i < l.length; i++) {
    const f = l.feature(i); if (f.type !== 3) continue;
    let c = false;
    for (const r of f.loadGeometry()) for (let a = 0, b = r.length - 1; a < r.length; b = a++) if (r[a].y > py !== r[b].y > py && px < (r[b].x - r[a].x) * (py - r[a].y) / (r[b].y - r[a].y) + r[a].x) c = !c;
    if (c) w = String(f.properties.kind);
  }
  return w;
}
const t0 = Date.now(), wiersze: string[][] = [];
let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (i < CUDA.length && Date.now() - t0 < 85000) { const c = CUDA[i++]; const [s, o] = await Promise.all([kind('landcover', c.lat, c.lon, 7), kind('landuse', c.lat, c.lon, 14)]); wiersze.push([c.rodzaj, c.id, c.kraj, s, o]); } }));
const lp = (k: number) => Object.entries(wiersze.reduce((m, w) => { m[w[k]] = (m[w[k]] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', ');
console.log(wiersze.length, 'z', CUDA.length, `${((Date.now() - t0) / 1000).toFixed(0)} s`); console.log('SATELITA:', lp(3)); console.log('OSM:', lp(4));
for (const s of new Set(wiersze.map((w) => w[3]))) console.log(`\n[${s}]`, wiersze.filter((w) => w[3] === s).slice(0, 26).map((w) => `${w[1]}(${w[4]})`).join(' '));
