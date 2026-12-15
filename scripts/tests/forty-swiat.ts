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
import { FORT, ZALOGI, wEuropie, stylMuru, obszarSwiata } from '../../src/content/forty';
import { krajWPunkcie } from '../../src/kraj';
import { stylRegionu } from '../../src/content/styleRegionow';
import { sprawdzacz } from './forty-wspolne';
import { rng } from '../../src/rng';
import { hashSiedliska } from '../../src/siedliska/plan';

// Wysokości terenu nie są potrzebne (i nie ma do nich sieci): od razu „brak danych”.
globalThis.fetch = (() => Promise.reject(new Error('offline'))) as typeof fetch;

const M = PX_PER_M;

// Obszary świata i ich mury (content/forty.ts obszarSwiata): znane miejsca, każde w swoim obszarze.
const MIEJSCA: [string, number, number, string][] = [
  ['Lublin', 51.25, 22.57, 'europa'], ['Reykjavik', 64.15, -21.94, 'europa'], ['Stambuł (Europa)', 41.01, 28.98, 'europa'],
  ['Ankara', 39.93, 32.86, 'bliski_wschod'], ['Kair', 30.04, 31.24, 'bliski_wschod'], ['Marrakesz', 31.63, -8.0, 'bliski_wschod'],
  ['Teheran', 35.69, 51.39, 'bliski_wschod'], ['Taszkent', 41.3, 69.24, 'bliski_wschod'], ['Rijad', 24.71, 46.68, 'bliski_wschod'],
  ['Nairobi', -1.29, 36.82, 'afryka'], ['Lagos', 6.52, 3.38, 'afryka'], ['Kapsztad', -33.92, 18.42, 'afryka'], ['Kigali', -1.95, 30.06, 'afryka'],
  ['Delhi', 28.61, 77.21, 'indie'], ['Mumbaj', 19.08, 72.88, 'indie'], ['Kolombo', 6.93, 79.85, 'indie'], ['Katmandu', 27.72, 85.32, 'indie'], ['Dhaka', 23.81, 90.41, 'indie'],
  ['Pekin', 39.9, 116.4, 'chiny'], ['Kanton', 23.13, 113.26, 'chiny'], ['Yangshuo', 24.78, 110.49, 'chiny'], ['Lhasa', 29.65, 91.1, 'chiny'], ['Ułan Bator', 47.89, 106.91, 'chiny'], ['Tajpej', 25.03, 121.57, 'chiny'], ['Kaszgar', 39.47, 75.99, 'chiny'],
  ['Tokio', 35.68, 139.69, 'japonia'], ['Sapporo', 43.06, 141.35, 'japonia'], ['Seul', 37.57, 126.98, 'japonia'], ['Okinawa', 26.33, 127.8, 'japonia'],
  ['Bangkok', 13.76, 100.5, 'azja_pd_wsch'], ['Hanoi', 21.03, 105.85, 'azja_pd_wsch'], ['Dżakarta', -6.2, 106.85, 'azja_pd_wsch'], ['Manila', 14.6, 120.98, 'azja_pd_wsch'], ['Rangun', 16.84, 96.17, 'azja_pd_wsch'],
  ['Meksyk', 19.43, -99.13, 'meksyk_andy'], ['Oaxaca', 17.06, -96.72, 'meksyk_andy'], ['Lima', -12.05, -77.04, 'meksyk_andy'], ['La Paz', -16.5, -68.15, 'meksyk_andy'], ['Hawana', 23.11, -82.37, 'meksyk_andy'], ['Santiago', -33.45, -70.67, 'meksyk_andy'],
  ['Manaus', -3.12, -60.02, 'brazylia'], ['São Paulo', -23.55, -46.63, 'brazylia'], ['Porto Alegre', -30.03, -51.23, 'brazylia'],
  ['Nowy Jork', 40.71, -74.0, 'ameryka_pn'], ['Vermont', 44.29, -72.6, 'ameryka_pn'], ['Toronto', 43.65, -79.38, 'ameryka_pn'], ['Los Angeles', 34.05, -118.24, 'ameryka_pn'],
  ['Sydney', -33.87, 151.21, 'inne'], ['Buenos Aires', -34.6, -58.38, 'inne'], ['Nowosybirsk', 55.03, 82.92, 'inne'], ['Władywostok', 43.12, 131.89, 'inne'],
];
let zleObszary = 0;
for (const [n, lat, lon, ma] of MIEJSCA) {
  const jest = obszarSwiata(lat, lon);
  if (jest !== ma) { console.log('BŁĄD obszar', n, 'jest', jest, 'powinien', ma); zleObszary++; }
}
if (stylMuru('tryby', { lat: 51.25, lon: 22.57 }) !== 'kamien' || stylMuru('choragwie', { lat: 51.25, lon: 22.57 }) !== 'bale' || stylMuru('choragwie', { lat: 39.9, lon: 116.4 }) !== 'bambus') { console.log('BŁĄD stylMuru'); zleObszary++; }
console.log(`obszary świata: ${MIEJSCA.length - zleObszary}/${MIEJSCA.length} miejsc w swoim obszarze`);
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
  // Mapa jak w grze: środek zaokrąglony do 0,1° (travel.ts), od niego liczą się kratki fortów – te same forty co w grze.
  const city = worldMap(Math.round(lat * 10) / 10, Math.round(lon * 10) / 10);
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
        const ll = city.toLatLon(sx, sy);
        przy = `(${ll.lat.toFixed(4)},${ll.lon.toFixed(4)}) ` + F.odludzie.map(([r]) => teren.ileBudynkow(sx, sy, r * M)).join('/') + ' udział ' + [1000, 2000].map((r) => udzial(sx, sy, r).toFixed(1) + '%').join('/');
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
  // PILOT=lat,lon: fort pilota w tym punkcie (jak `?fortPilot` w grze testowej), okolica poza próbką liczy się jak pusta.
  if (process.env.PILOT) {
    const [pl, po] = process.env.PILOT.split(',').map(Number), q = city.fromLatLon(pl, po);
    const f = planujFort(city.id, Math.floor(q.x / K), Math.floor(q.y / K), teren0, M, null, { x: q.x, y: q.y, id: 'test' });
    console.log('pilot', f ? `${f.fort.zaloga} ${f.fort.mur} domów ${f.fort.domy.length}` : 'brak fortu');
    if (f) forty.push(f);
  }
  let bledow = 0;
  const { sprawdz, png } = sprawdzacz(city, teren, (...x: unknown[]) => { console.log('BŁĄD', nazwa, ...x); bledow++; });
  const kraj = krajWPunkcie(lat, lon), region = stylRegionu(lat, lon).id, europa = wEuropie(lat, lon);
  console.log(`${nazwa}: ${kraj ?? '?'} / ${region}${europa ? ' / Europa' : ''}, budynków ${city.buildings.length}, kratek ${kratek}, fortów ${forty.length} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  forty.forEach((f, i) => {
    const s = sprawdz(f), ll = city.toLatLon(f.x, f.y);
    const z = f.fort.zaloga;
    if (z === 'tryby' && !wEuropie(ll.lat, ll.lon)) { console.log('BŁĄD', nazwa, f.id, 'krasnoludy poza Europą'); bledow++; }
    // Każda załoga tylko w swoim obszarze (planer sprawdza środek skupiska, test środek fortu – sąsiedztwo granicy pomijamy).
    const zO = ZALOGI[z].obszar;
    if (zO && !zO(ll.lat, ll.lon)) { console.log('BŁĄD', nazwa, f.id, 'załoga', z, 'poza swoim obszarem', obszarSwiata(ll.lat, ll.lon)); bledow++; }
    // Mur wg obszaru świata (krasnoludy zawsze kamień); planer liczy go od środka skupiska, test od środka fortu.
    if (f.fort.mur !== stylMuru(z, ll) && f.fort.mur !== stylMuru(z, null)) { console.log('BŁĄD', nazwa, f.id, 'mur', f.fort.mur, 'a obszar', obszarSwiata(ll.lat, ll.lon)); bledow++; }
    console.log(`  ${ll.lat.toFixed(4)},${ll.lon.toFixed(4)} ${ZALOGI[z].nazwa.pl} · mur ${f.fort.mur} (${obszarSwiata(ll.lat, ll.lon)}) | ${s}`);
    png(`work/forty/swiat-${nazwa}-${i}.png`, f);
  });
  zle += bledow;
  podsumowanie.push(`${nazwa.padEnd(14)} ${(kraj ?? '?').padEnd(3)} ${region.padEnd(17)} bud. ${String(city.buildings.length).padStart(6)}  kratek ${kratek}  fortów ${forty.length}  ${forty.map((f) => `${f.fort.zaloga}/${f.fort.mur}`).join(',')}${bledow ? `  BŁĘDÓW ${bledow}` : ''}`);
}
console.log('\n' + podsumowanie.join('\n'));
if (zle || zleObszary) { console.log(`${zle + zleObszary} błędów`); process.exit(1); }
console.log('OK');
