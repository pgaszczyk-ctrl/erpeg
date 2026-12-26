// Wypożyczalnie na prawdziwych mapach (src/pojazdy/stacje.ts): cały Lublin z okolicą i próbki świata, z wysokościami
// terenu z data/world-sample/terrarium (Tatry). Sprawdza: najwyżej jedna na km² w mieście i na 2 × 2 km poza nim,
// tylko przy drogach dla aut, nigdy w parku narodowym, rezerwacie ani w górach, zawsze wolne miejsce, brak siatki,
// ten sam wynik przy innej kolejności chodzenia. Uruchom: node scripts/tests/wypozyczalnie.mjs [lublin|zakopane|…]
import { existsSync, openSync, readFileSync, readSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { CityMap, PX_PER_M as M, distToPolyline, szerokoscJezdni } from '../../src/map/CityMap';
import { useWorldSource, worldMap } from '../../src/map/world';
import { ZIEMIA } from '../../src/map/flora';
import { Terrain } from '../../src/map/terrain';
import { Stacje, ROZSTAW, naMapie, wGorach, miejska, type Stacja } from '../../src/pojazdy/stacje';
import { klimatWypozyczalni, WARIANTY, PA, PB } from '../../src/pojazdy/wiata';

ZIEMIA.zrodlo = async k => existsSync(`public/ziemia/${k}.bin`) ? new Uint8Array(readFileSync(`public/ziemia/${k}.bin`)) : null;
globalThis.fetch = (() => Promise.reject(new Error('offline'))) as typeof fetch;
/** PNG RGB(A) 8 bit → wysokości Terrarium. */
function terrarium(plik: string) {
  const b = readFileSync(plik), idat: Buffer[] = [];
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), bpp = b[25] === 6 ? 4 : 3;
  for (let o = 8; o < b.length;) { const n = b.readUInt32BE(o); if (b.toString('latin1', o + 4, o + 8) === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + n)); o += 12 + n; }
  const r = inflateSync(Buffer.concat(idat)), st = w * bpp, d = new Uint8Array(st * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const f = r[y * (st + 1)];
    for (let x = 0; x < st; x++) {
      const L = x >= bpp ? d[y * st + x - bpp] : 0, U = y ? d[(y - 1) * st + x] : 0, C = y && x >= bpp ? d[(y - 1) * st + x - bpp] : 0;
      const p = L + U - C, pa = Math.abs(p - L), pb = Math.abs(p - U), pc = Math.abs(p - C);
      d[y * st + x] = r[y * (st + 1) + 1 + x] + [0, L, U, (L + U) >> 1, pa <= pb && pa <= pc ? L : pb <= pc ? U : C][f];
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = d[i * bpp] * 256 + d[i * bpp + 1] + d[i * bpp + 2] / 256 - 32768;
  return out;
}
let terenow = 0;
(Terrain.prototype as unknown as { fetchTile: (x: number, y: number) => Promise<Float32Array> }).fetchTile = async (x, y) => {
  const p = `data/world-sample/terrarium/13/${x}/${y}.png`;
  if (!existsSync(p)) throw new Error('brak');
  terenow++;
  return terrarium(p);
};

let zle = 0;
const blad = (...a: unknown[]) => { zle++; console.log('  BŁĄD', ...a); };

// Klimaty: znane miejsca.
const KLIMATY: [string, number, number, string][] = [
  ['Lublin', 51.25, 22.57, 'mrozny'], ['Zakopane', 49.3, 19.95, 'mrozny'], ['Oslo', 59.9, 10.7, 'mrozny'], ['Moskwa', 55.75, 37.6, 'mrozny'], ['Montreal', 45.5, -73.6, 'mrozny'], ['Sapporo', 43.06, 141.35, 'mrozny'],
  ['Londyn', 51.5, -0.12, 'umiarkowany'], ['Paryż', 48.86, 2.35, 'umiarkowany'], ['Nowy Jork', 40.7, -74, 'umiarkowany'], ['Tokio', 35.68, 139.7, 'umiarkowany'],
  ['Barcelona', 41.4, 2.17, 'sloneczny'], ['Ateny', 37.98, 23.7, 'sloneczny'], ['Kair', 30.04, 31.2, 'sloneczny'], ['Los Angeles', 34.05, -118.2, 'sloneczny'], ['Sydney', -33.9, 151.2, 'sloneczny'],
  ['Singapur', 1.3, 103.8, 'tropikalny'], ['Bangkok', 13.7, 100.5, 'tropikalny'], ['Kigali', -1.95, 30.06, 'tropikalny'], ['Rio', -22.9, -43.2, 'tropikalny'],
];
for (const [n, lat, lon, k] of KLIMATY) if (klimatWypozyczalni(lat, lon) !== k) blad('klimat', n, klimatWypozyczalni(lat, lon), 'zamiast', k);
if (WARIANTY.length !== 12 || new Set(WARIANTY.map((w) => w.id)).size !== 12) blad('nie 12 wiat');
for (const k of ['mrozny', 'umiarkowany', 'sloneczny', 'tropikalny']) if (WARIANTY.filter((w) => w.klimat === k).length !== 3) blad('klimat bez trzech wiat', k);
if (WARIANTY.some((w) => (w.klimat === 'mrozny') !== (w.dodatek === 'kominek'))) blad('kominek tylko i zawsze w mrozie');

const wynik = <T>(g: Generator<void, T>) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
const K = ROZSTAW.miastoM * M;
function przejdz(city: CityMap, R: { x0: number; y0: number; x1: number; y1: number }, odwrotnie = false) {
  const st = new Stacje(), punkty: [number, number][] = [];
  for (let x = R.x0 + K / 2; x < R.x1; x += K) for (let y = R.y0 + K / 2; y < R.y1; y += K) punkty.push([x, y]);
  if (odwrotnie) punkty.reverse();
  let t = 0, naj = 0;
  const suma0 = performance.now();
  for (const [x, y] of punkty) for (let i = 0; i < 400; i++) { const a = performance.now(); st.krok(city, { x, y }, (t += 200)); const d = performance.now() - a; naj = Math.max(naj, d); if (d < 0.5) break; }
  return { st, naj, ms: performance.now() - suma0 };
}

function sprawdz(nazwa: string, city: CityMap, R: { x0: number; y0: number; x1: number; y1: number }) {
  const { st, naj, ms } = przejdz(city, R), l = st.lista, km2 = ((R.x1 - R.x0) * (R.y1 - R.y0)) / K / K;
  const wm = l.filter((s) => s.miasto), poza = l.filter((s) => !s.miasto);
  let miast = 0;
  for (let i = Math.floor(R.x0 / K); i < R.x1 / K; i++) for (let j = Math.floor(R.y0 / K); j < R.y1 / K; j++) if (city.ready({ x0: i * K, y0: j * K, x1: (i + 1) * K, y1: (j + 1) * K }) && wynik(miejska(city, { cx: i, cy: j }))) miast++;
  const id = (s: Stacja) => `${s.id}|${s.x.toFixed(2)}|${s.y.toFixed(2)}|${s.wariant.id}`;
  // Ta sama wiata także wtedy, gdy przed generacją w jej miejscu wczytała się dekoracja terenu.
  const poprzednia = city.przeszkodaDekoracji, pierwsza = l[0];
  if (pierwsza) city.przeszkodaDekoracji = (x, y) => Math.hypot(x - pierwsza.x, y - pierwsza.y) < 15;
  const drugi = przejdz(city, R, true).st.lista.map(id).sort().join('\n');
  city.przeszkodaDekoracji = poprzednia;
  if (drugi !== l.map(id).sort().join('\n')) blad('inny wynik przy innej kolejności');
  let najblizej = Infinity, naFroncie = 0, bokiem = 0;
  const wn: number[] = [];
  for (const s of l) {
    for (const t of l) if (t !== s) najblizej = Math.min(najblizej, Math.hypot(s.x - t.x, s.y - t.y));
    const p = { lat: city.toLatLon(s.x, s.y).lat.toFixed(5), lon: city.toLatLon(s.x, s.y).lon.toFixed(5) };
    if (city.wChronionym(s.x, s.y)) blad('w parku narodowym', p);
    if (wGorach(city, s.x, s.y, s.miasto ? ROZSTAW.goryMiastoM : ROZSTAW.goryPozaM)) blad('w górach', p);
    // Przy drodze: jezdnia (z poboczem) zaczyna się najwyżej 9 m przed całym frontem i front patrzy na nią.
    const drogi = city.query({ x0: s.x - 120, y0: s.y - 120, x1: s.x + 120, y1: s.y + 120 }).lines.filter((q) => ROZSTAW.drogi.includes(q.kind));
    const do_ = (u: number, v: number) => { const p = naMapie(s, u, v); return Math.min(...drogi.map((q) => distToPolyline(q.pts, p.x, p.y) - szerokoscJezdni(q) / 2)); };
    for (const u of [-PA, 0, PA]) { const d = do_(u, PB); if (d > 9.01 * M || d < -0.01) blad('front nie przy jezdni', p, u, (d / M).toFixed(1)); naFroncie = Math.max(naFroncie, d / M); }
    if (do_(0, PB) >= do_(0, -PB)) blad('tyłem do drogi', p);
    if (Math.cos(s.os) < -0.01) blad('tyłem do ekranu', p);
    if (Math.cos(s.os) - 0.35 * Math.sin(s.os) < 0.6) bokiem++;
    for (let u = -PA; u <= PA; u += 6) for (let v = -PB; v <= PB; v += 6) { const q = naMapie(s, u, v); if (city.isBlocked(q.x, q.y) || city.roadAt(q.x, q.y)) { blad('wiata na przeszkodzie albo drodze', p, city.roadAt(q.x, q.y)?.kind); u = 99; break; } }
    wn.push(((s.x / K) % 1 + 1) % 1, ((s.y / K) % 1 + 1) % 1);
  }
  // Nie siatka: położenie w kratce rozrzucone po całej kratce.
  const sr = wn.reduce((a, b) => a + b, 0) / wn.length, od = Math.sqrt(wn.reduce((a, b) => a + (b - sr) ** 2, 0) / wn.length);
  if (wn.length > 16 && od < 0.15) blad('za równo', od);
  if (najblizej < 180 * M) blad('dwie wiaty obok siebie', najblizej / M);
  // (Na mapie świata sąsiednie sektory mają własne kratki, stąd zapas.)
  if (wm.length > miast * 1.3 + 1) blad('więcej niż jedna na kratkę miejską');
  const war: Record<string, number> = {};
  for (const s of l) war[s.wariant.id] = (war[s.wariant.id] ?? 0) + 1;
  console.log(`${nazwa}: ${km2.toFixed(0)} km², kratek miejskich ${miast} → ${wm.length} wiat, poza miastem ${poza.length} (stara siatka co 180 m: do ${Math.round(km2 * 30.9)}); najbliżej ${Math.round(najblizej / M)} m, rozrzut ${od.toFixed(2)}, front do ${naFroncie.toFixed(1)} m od jezdni, lada pod dachem ${bokiem}, najdłuższy krok ${naj.toFixed(0)} ms, razem ${ms.toFixed(0)} ms`, JSON.stringify(war));
  return l;
}

const wybrane = process.argv.slice(2), chce = (n: string) => !wybrane.length || wybrane.includes(n);
if (chce('lublin') && existsSync('.cache/lublin-full.json')) {
  const city = new CityMap(JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8')), 'lublin');
  const l = sprawdz('lublin', city, { x0: city.minX, y0: city.minY, x1: city.width, y1: city.height });
  if (process.env.LISTA) for (const s of l) { const q = city.toLatLon(s.x, s.y); console.log(' ', q.lat.toFixed(5), q.lon.toFixed(5), s.miasto ? 'miasto' : 'poza', s.zrodlo, s.wariant.id); }
}
const pliki: Record<string, string> = {};
for (const n of ['zakopane', 'krakow', 'warszawa', 'barcelona', 'berlin', 'singapur', 'triglav']) pliki[n] = `data/world-sample/${n}.pmtiles`;
for (const n of ['vermont', 'bawaria', 'rwanda', 'nagano']) pliki[n] = `data/world-sample/wsie/${n}.pmtiles`;
for (const [n, plik] of Object.entries(pliki)) {
  if (!chce(n) || !existsSync(plik)) continue;
  const dane = readFileSync(plik), g = Buffer.alloc(127);
  readSync(openSync(plik, 'r'), g, 0, 127, 0);
  const [w, s, e, nn] = [102, 106, 110, 114].map((o) => g.readInt32LE(o) / 1e7);
  useWorldSource({ getKey: () => plik, getBytes: async (o: number, d: number) => ({ data: dane.buffer.slice(dane.byteOffset + o, dane.byteOffset + o + d) as ArrayBuffer }) });
  const city = worldMap(Math.round((s + nn) * 5) / 10, Math.round((w + e) * 5) / 10);
  const a = city.fromLatLon(nn, w), b = city.fromLatLon(s, e), R = { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
  for (let x = R.x0; x < R.x1 + K; x += K) for (let y = R.y0; y < R.y1 + K; y += K) await city.ensure(Math.min(x, R.x1), Math.min(y, R.y1), 10);
  const l = sprawdz(n, city, R);
  if (process.env.LISTA) for (const q of l) { const c = city.toLatLon(q.x, q.y); console.log(' ', c.lat.toFixed(5), c.lon.toFixed(5), q.miasto ? 'miasto' : 'poza', q.zrodlo, q.wariant.id, Math.round(city.terrain?.heightAt(q.x, q.y) ?? NaN)); }
  if (n === 'zakopane') {
    console.log(`  parków/rezerwatów na mapie: ${city.chronione.size}, kafli wysokości ${terenow}`);
    for (const [co, lat, lon] of [['Kasprowy Wierch', 49.2319, 19.9817], ['Kuźnice', 49.2697, 19.9805], ['Morskie Oko', 49.2013, 20.0713], ['Giewont', 49.251, 19.934]] as const) {
      const p = city.fromLatLon(lat, lon), d = Math.min(...l.map((q) => Math.hypot(q.x - p.x, q.y - p.y))) / M;
      console.log(`  ${co}: najbliższa wypożyczalnia ${Math.round(d)} m`);
      if (d < 900) blad(co, 'ma wypożyczalnię obok');
    }
  }
}
console.log(zle ? `ŹLE: ${zle}` : 'OK');
process.exit(zle ? 1 : 0);
