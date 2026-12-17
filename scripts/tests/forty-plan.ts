// Forty osadnicze (src/forty/plan.ts) na prawdziwej mapie Lublina (.cache/lublin-full.json): wszystkie kratki 2 km,
// a dla każdego fortu: ≥ minDomow domów, w środku żadnej szkoły/szpitala/usługi, mur nie wchodzi na dom, wodę ani
// pas tranzytu (szosa, droga główna, tory, rzeka), linie tranzytowe całe poza murem i przejezdne, przez bramy da się
// wyjść (flood fill), a z zamkniętymi bramami – nie; ten sam fort dwa razy; brak fortu ≤ 3 km od domu.
// Rysunki w work/forty/*.png (Miłocin i kilka innych). Uruchom: node scripts/tests/forty-plan.mjs
import { readFileSync, mkdirSync } from 'node:fs';
import { CityMap, PX_PER_M } from '../../src/map/CityMap';
import { planujFort, type Fort } from '../../src/forty/plan';
import { terenFortu } from '../../src/forty/teren';
import { FORT, FORT_PILOTAZ } from '../../src/content/forty';
import { sprawdzacz } from './forty-wspolne';

const M = PX_PER_M;
const full = JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8'));
const city = new CityMap(full);
const teren = terenFortu(city);
let zle = 0;
const blad = (...a: unknown[]) => { console.log('BŁĄD', ...a); zle++; };
const K = FORT.kratkaM * M;
const t0 = performance.now();
const forty: Fort[] = [];
const czasy: [number, string][] = [];
const dom = city.fromLatLon(51.2465, 22.5684); // dom gracza w centrum Lublina
for (let cx = Math.floor(city.minX / K); cx <= Math.floor(city.width / K); cx++)
  for (let cy = Math.floor(city.minY / K); cy <= Math.floor(city.height / K); cy++) {
    const tk = performance.now();
    const f = planujFort(city.id, cx, cy, teren, M, dom);
    czasy.push([performance.now() - tk, `${cx},${cy}${f ? ' fort' : ''}`]);
    if (f) forty.push(f);
  }
czasy.sort((a, b) => b[0] - a[0]);
console.log('najdłuższe kratki:', czasy.slice(0, 6).map(([t, k]) => `${k} ${t.toFixed(0)} ms`).join(', '));
// Pilotaż: oba fragmenty Miłocina muszą dać fort.
const piloty: Fort[] = [];
for (const p of FORT_PILOTAZ) {
  const q = city.fromLatLon(p.lat, p.lon);
  const f = planujFort(city.id, Math.floor(q.x / K), Math.floor(q.y / K), teren, M, dom, { ...q, id: p.id, zaloga: p.zaloga });
  if (!f) blad('pilot bez fortu', p.id); else { piloty.push(f); forty.push(f); }
}
const czas = performance.now() - t0;
console.log(`fortów: ${forty.length}, czas ${(czas / 1000).toFixed(1)} s`);

// Ten sam fort drugi raz (nowa mapa, nowy teren).
{
  const c2 = new CityMap(full), t2 = terenFortu(c2);
  // Pilot IDs contain a name instead of grid coordinates. Replay their original seed and location.
  for (const f of [...forty.filter(f => !piloty.includes(f)).slice(0, 6), ...piloty]) {
    const pilot = FORT_PILOTAZ.find(p => f.id === `${c2.id}:fort:pilot-${p.id}`);
    const q = pilot && { ...c2.fromLatLon(pilot.lat, pilot.lon), id: pilot.id, zaloga: pilot.zaloga };
    const [cx, cy] = q ? [Math.floor(q.x / K), Math.floor(q.y / K)] : f.id.split(':fort:')[1].split(',').map(Number);
    const g = planujFort(c2.id, cx, cy, t2, M, dom, q);
    if (!g || JSON.stringify(g.obrys) !== JSON.stringify(f.obrys) || JSON.stringify(g.fort.grupy) !== JSON.stringify(f.fort.grupy)) blad('inny fort przy drugim planowaniu', f.id);
  }
}

const { sprawdz, png } = sprawdzacz(city, teren, blad);
const statystyki: string[] = [];
for (const f of forty) {
  statystyki.push(sprawdz(f));
  if (Math.hypot(f.x - dom.x, f.y - dom.y) < FORT.odDomuKm * 1000 * M) blad(f.id, 'fort za blisko domu');
}
for (const s of statystyki) console.log(' ', s);
if (process.env.DIAG) {
  const udzial = (x: number, y: number, rM: number) => { const r = rM * M; let a = 0; for (const b of teren.budynki({ x0: x - r, y0: y - r, x1: x + r, y1: y + r })) if (Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) < r) a += b.m2; return (100 * a) / (Math.PI * rM * rM); };
  for (const f of forty) console.log('  udział', f.id, [1000, 2000].map((r) => udzial(f.x, f.y, r).toFixed(2) + '%').join('/'), [1000, 2000].map((r) => teren.ileBudynkow(f.x, f.y, r * M)).join('/'));
}

mkdirSync('work/forty', { recursive: true });
const milocin = city.fromLatLon(51.271, 22.314);
const posort = [...forty].sort((a, b) => Math.hypot(a.x - milocin.x, a.y - milocin.y) - Math.hypot(b.x - milocin.x, b.y - milocin.y));
const blisko = posort.filter((f) => Math.hypot(f.x - milocin.x, f.y - milocin.y) < 2500 * M);
console.log(`przy Miłocinie (≤ 2,5 km): ${blisko.length}`);
for (const [i, f] of piloty.entries()) png(`work/forty/pilot-${i + 1}.png`, f);
for (const [i, f] of [...blisko, ...posort.filter((q) => !blisko.includes(q)).slice(0, 4)].entries()) png(`work/forty/${i < blisko.length ? 'milocin' : 'fort'}-${i}.png`, f);
if (!forty.length) blad('żadnego fortu na mapie Lublina');
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
