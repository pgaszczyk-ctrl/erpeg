// Forty osadnicze na mapach świata (próbki PMTiles z data/world-sample i data/world-sample/wsie): każda próbka
// staje się mapą świata jak w grze (src/map/world.ts), planer stawia forty w kratkach 3 km, których środek leży
// w próbce, i sprawdza je tymi samymi regułami co test Lublina (forty-wspolne.ts). Wypisuje kraj, region
// i załogę każdego fortu (krasnoludy tylko w Europie). Rysunki w work/forty/swiat-<próbka>-<n>.png.
// Uruchom: node scripts/tests/forty-swiat.mjs [próbka…]
import { readFileSync, readdirSync, existsSync, mkdirSync, openSync, readSync } from 'node:fs';
import { PX_PER_M } from '../../src/map/CityMap';
import { useWorldSource, worldMap } from '../../src/map/world';
import { planujFort, type Fort } from '../../src/forty/plan';
import { terenFortu } from '../../src/forty/teren';
import { FORT, ZALOGI, wEuropie } from '../../src/content/forty';
import { krajWPunkcie } from '../../src/kraj';
import { stylRegionu } from '../../src/content/styleRegionow';
import { sprawdzacz } from './forty-wspolne';
import { rng } from '../../src/rng';
import { hashSiedliska } from '../../src/siedliska/plan';

// Wysokości terenu nie są potrzebne (i nie ma do nich sieci): od razu „brak danych”.
globalThis.fetch = (() => Promise.reject(new Error('offline'))) as typeof fetch;

const M = PX_PER_M;
const katalogi = ['data/world-sample', 'data/world-sample/wsie'].filter((d) => existsSync(d));
const pliki = katalogi.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.pmtiles')).map((f) => `${d}/${f}`));
const wybrane = process.argv.slice(2);
mkdirSync('work/forty', { recursive: true });

function granice(plik: string) {
  const b = Buffer.alloc(127);
  readSync(openSync(plik, 'r'), b, 0, 127, 0);
  const r = (o: number) => b.readInt32LE(o) / 1e7;
  return { w: r(102), s: r(106), e: r(110), n: r(114) };
}

let zle = 0;
const podsumowanie: string[] = [];
for (const plik of pliki) {
  const nazwa = plik.split('/').pop()!.replace('.pmtiles', '');
  if (wybrane.length && !wybrane.includes(nazwa)) continue;
  const dane = readFileSync(plik);
  useWorldSource({
    getKey: () => plik,
    getBytes: async (offset: number, length: number) => ({ data: dane.buffer.slice(dane.byteOffset + offset, dane.byteOffset + offset + length) as ArrayBuffer }),
  });
  const g = granice(plik);
  const lat = (g.s + g.n) / 2, lon = (g.w + g.e) / 2;
  const city = worldMap(lat, lon);
  const a = city.fromLatLon(g.n, g.w), b = city.fromLatLon(g.s, g.e);
  const R = { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
  const t0 = performance.now();
  // Cała próbka: kafle gry po 1 km.
  const K1 = 1000 * M;
  for (let x = R.x0; x < R.x1 + K1; x += K1) for (let y = R.y0; y < R.y1 + K1; y += K1) await city.ensure(Math.min(x, R.x1), Math.min(y, R.y1), 10);
  // Poza próbką nie ma danych: okolica przy krawędzi wyglądałaby na pustą. Kółko odludzia musi leżeć w próbce.
  const teren0 = terenFortu(city);
  const wProbce = (x: number, y: number, r: number) => x - r >= R.x0 && x + r <= R.x1 && y - r >= R.y0 && y + r <= R.y1;
  const teren = { ...teren0, ileBudynkow: (x: number, y: number, r: number) => (wProbce(x, y, r) ? teren0.ileBudynkow(x, y, r) : 1e9), udzial: (x: number, y: number, r: number) => (wProbce(x, y, r) ? teren0.udzial!(x, y, r) : 1e9) };
  const udzial = (x: number, y: number, rM: number) => {
    const r = rM * M; let a = 0;
    for (const b of teren.budynki({ x0: x - r, y0: y - r, x1: x + r, y1: y + r })) if (Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) < r) a += b.m2;
    return (100 * a) / (Math.PI * rM * rM);
  };
  /** Dlaczego kratka bez fortu (DIAG=1): domy, ziarna, największe skupisko, budynki w 1 i 2 km od niego. */
  const diag = (cx: number, cy: number) => {
    const F = FORT, K = F.kratkaM * M, m = 200 * M;
    const wsz = teren.budynki({ x0: cx * K - m, y0: cy * K - m, x1: (cx + 1) * K + m, y1: (cy + 1) * K + m });
    const domy = wsz.filter((b) => b.rola === 'dom' && b.m2 >= F.minM2 && b.m2 <= F.maksM2);
    const szopy = wsz.filter((b) => b.rola === 'szopa').length;
    const ziarna = domy.filter((b) => { const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; return x > cx * K + F.odBrzeguM * M && x < (cx + 1) * K - F.odBrzeguM * M && y > cy * K + F.odBrzeguM * M && y < (cy + 1) * K - F.odBrzeguM * M; });
    let naj = 0, przy = '';
    for (const st of ziarna.slice(0, 40)) {
      const w = new Set([st]);
      let dalej = true;
      while (dalej && w.size < F.domow[1]) {
        dalej = false;
        for (const b of domy) if (!w.has(b) && [...w].some((q) => Math.hypot(Math.max(0, q.x0 - b.x1, b.x0 - q.x1), Math.max(0, q.y0 - b.y1, b.y0 - q.y1)) <= F.grupujM * M)) { w.add(b); dalej = true; break; }
      }
      if (w.size > naj) {
        naj = w.size;
        const l = [...w], sx = l.reduce((a, b) => a + (b.x0 + b.x1) / 2, 0) / l.length, sy = l.reduce((a, b) => a + (b.y0 + b.y1) / 2, 0) / l.length;
        przy = F.odludzie.map(([r]) => teren.ileBudynkow(sx, sy, r * M)).join('/') + ' udział ' + [1000, 2000].map((r) => udzial(sx, sy, r).toFixed(1) + '%').join('/');
      }
    }
    const los = rng(hashSiedliska(`${city.id}:fort:${cx},${cy}:v${F.wersja}`))() <= F.szansa ? 'los TAK' : 'los nie';
    return `${los}, budynków ${wsz.length}, domów ${domy.length}, szop<50m² ${szopy}, ziaren ${ziarna.length}, największe skupisko ${naj}, budynków w 1/2 km ${przy}`;
  };
  const K = FORT.kratkaM * M;
  const forty: Fort[] = [];
  let kratek = 0;
  for (let cx = Math.floor(R.x0 / K); cx <= Math.floor(R.x1 / K); cx++)
    for (let cy = Math.floor(R.y0 / K); cy <= Math.floor(R.y1 / K); cy++) {
      const sx = (cx + 0.5) * K, sy = (cy + 0.5) * K;
      if (sx < R.x0 || sx > R.x1 || sy < R.y0 || sy > R.y1) continue;
      kratek++;
      const f = planujFort(city.id, cx, cy, teren, M, null);
      if (f) forty.push(f);
      else if (process.env.DIAG) console.log('  kratka', cx, cy, diag(cx, cy));
    }
  let bledow = 0;
  const { sprawdz, png } = sprawdzacz(city, teren, (...x: unknown[]) => { console.log('BŁĄD', nazwa, ...x); bledow++; });
  const kraj = krajWPunkcie(lat, lon), region = stylRegionu(lat, lon).id, europa = wEuropie(lat, lon);
  console.log(`${nazwa}: ${kraj ?? '?'} / ${region}${europa ? ' / Europa' : ''}, budynków ${city.buildings.length}, kratek ${kratek}, fortów ${forty.length} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  forty.forEach((f, i) => {
    const s = sprawdz(f), ll = city.toLatLon(f.x, f.y);
    const z = f.fort.zaloga;
    if (z === 'tryby' && !wEuropie(ll.lat, ll.lon)) { console.log('BŁĄD', nazwa, f.id, 'krasnoludy poza Europą'); bledow++; }
    console.log(`  ${ll.lat.toFixed(4)},${ll.lon.toFixed(4)} ${ZALOGI[z].nazwa.pl} | ${s}`);
    png(`work/forty/swiat-${nazwa}-${i}.png`, f);
  });
  zle += bledow;
  podsumowanie.push(`${nazwa.padEnd(14)} ${(kraj ?? '?').padEnd(3)} ${region.padEnd(17)} bud. ${String(city.buildings.length).padStart(6)}  kratek ${kratek}  fortów ${forty.length}  ${forty.map((f) => f.fort.zaloga).join(',')}${bledow ? `  BŁĘDÓW ${bledow}` : ''}`);
}
console.log('\n' + podsumowanie.join('\n'));
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
