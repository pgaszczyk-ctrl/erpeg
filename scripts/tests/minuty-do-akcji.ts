// „Minuta do akcji” (atlas łowisk, etap 1): na prawdziwej mapie Lublina (.cache/lublin-full.json z build-maps)
// bohater idzie trasą po drogach; z każdego punktu startu (co 50 m) liczymy, po ilu sekundach marszu mija trop
// scenki (src/scenki/plan.ts – ten sam kod co w grze) + SCENKI.podpowiedzS na przeczytanie podpowiedzi.
// Próg SCENKI.progS. Każdy punkt ponad progiem trafia do raportu z miejscem i przyczyną (dlaczego mijane kratki
// były puste). Liczymy tylko scenki – istniejące łowiska, gangi i zajęte domy dodatkowo skracają ten czas.
// Uruchom: node scripts/tests/minuty-do-akcji.mjs   (TRASA=<nazwa> – jedna trasa)
import { readFileSync, existsSync } from 'node:fs';
import { CityMap, PX_PER_M } from '../../src/map/CityMap';
import { PlanerScenek } from '../../src/scenki/plan';
import { SCENKI, OPISY_SCENEK } from '../../src/content/scenki';
import { PREDKOSC_PIESZO_KMH } from '../../src/czasPodrozy';
import { PRZEJETE } from '../../src/content/przejete';
import { doTraktu, wZakazanym } from '../../src/miejsca/profil';
import { punktPamieci } from '../../src/content/miejscaPamieci';

const M = PX_PER_M;
const V = (PREDKOSC_PIESZO_KMH / 3.6) * M; // px/s
type LL = [number, number];
const TRASY: { nazwa: string; mapa: 'lublin' | 'bezPoi'; pkt: LL[] }[] = [
  { nazwa: 'Lublin – śródmieście', mapa: 'lublin', pkt: [[51.2479, 22.5523], [51.2486, 22.5605], [51.2503, 22.5720], [51.2445, 22.5760]] },
  { nazwa: 'Lublin – Czechów (osiedle)', mapa: 'lublin', pkt: [[51.2690, 22.5480], [51.2735, 22.5530], [51.2760, 22.5600], [51.2700, 22.5650]] },
  { nazwa: 'Lublin – LSM (osiedle)', mapa: 'lublin', pkt: [[51.2380, 22.5300], [51.2420, 22.5380], [51.2350, 22.5450]] },
  { nazwa: 'Nałęczów', mapa: 'lublin', pkt: [[51.2830, 22.2100], [51.2876, 22.2166], [51.2920, 22.2250]] },
  { nazwa: 'Jastków – wieś i pola', mapa: 'lublin', pkt: [[51.3000, 22.4250], [51.3051, 22.4389], [51.3150, 22.4500]] },
  { nazwa: 'Stary Gaj – las', mapa: 'lublin', pkt: [[51.2010, 22.4800], [51.2058, 22.4890], [51.2120, 22.5000]] },
  { nazwa: 'Mapa bez POI – śródmieście', mapa: 'bezPoi', pkt: [[51.2479, 22.5523], [51.2486, 22.5605], [51.2503, 22.5720]] },
];

if (!existsSync('.cache/lublin-full.json')) { console.log('Brak .cache/lublin-full.json – uruchom najpierw: node scripts/build-maps.mjs'); process.exit(1); }
const full = JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8'));
const mapy = { lublin: new CityMap(full), bezPoi: new CityMap({ ...full, pois: [] }, 'bezpoi') };
const planery = { lublin: new PlanerScenek(mapy.lublin), bezPoi: new PlanerScenek(mapy.bezPoi) };

let zle = 0, bledy = 0;
const tylko = process.env.TRASA;
const typy: Record<string, number> = {};
let planyMs = 0, planow = 0;
for (const t of TRASY) {
  if (tylko && !t.nazwa.includes(tylko)) continue;
  const city = mapy[t.mapa], planer = planery[t.mapa];
  // Trasa po drogach gry (roadPath), odcinek po odcinku.
  const pts: number[] = [];
  for (let i = 0; i + 1 < t.pkt.length; i++) {
    const a = city.fromLatLon(...t.pkt[i]), b = city.fromLatLon(...t.pkt[i + 1]);
    const path = city.roadPath(a, b) ?? [a.x, a.y, b.x, b.y];
    pts.push(...(pts.length ? path.slice(2) : path));
  }
  // Próbki co 10 m.
  const probki: { x: number; y: number; s: number }[] = [];
  let s = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3], L = Math.hypot(bx - ax, by - ay);
    for (let u = 0; u < L; u += 10 * M) probki.push({ x: ax + ((bx - ax) * u) / L, y: ay + ((by - ay) * u) / L, s: s + u });
    s += L;
  }
  const dl = s;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of probki) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const m = 300 * M;
  const t0 = performance.now();
  const przed = planer.powody.size;
  const sc = planer.w({ x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m });
  planyMs += performance.now() - t0; planow += Math.ceil((x1 - x0 + 2 * m) / planer.komorka + 1) * Math.ceil((y1 - y0 + 2 * m) / planer.komorka + 1);
  void przed;
  for (const q of sc) {
    typy[q.typ] = (typy[q.typ] ?? 0) + 1;
    // Wykluczenia: rekwizyt i grupa nigdy przy szkole/szpitalu/policji/świątyni, w miejscu pamięci ani w pasie neutralnym traktu.
    for (const z of [q, q.elita, ...q.czlonkowie]) {
      if (wZakazanym(city, z.x, z.y) || punktPamieci(city, z.x, z.y)) { console.log('BŁĄD zakazane miejsce', q.id); bledy++; }
    }
    if (doTraktu(city, q.x, q.y, SCENKI.odTraktuM * 2 * M) < SCENKI.odTraktuM * M) { console.log('BŁĄD rekwizyt przy trakcie', q.id); bledy++; }
    if (city.isBlocked(q.x, q.y)) { console.log('BŁĄD rekwizyt w ścianie', q.id); bledy++; }
  }
  const W = SCENKI.widacM * M;
  const trafienia = probki.filter((p) => sc.some((q) => [q.droga, ...q.tropy, ...q.slady].some((z) => Math.hypot(z.x - p.x, z.y - p.y) < W))).map((p) => p.s);
  let maks = 0;
  const ponad: string[] = [];
  const uzasadnione = new Set<number>();
  for (let start = 0; start < dl; start += 50 * M) {
    const h = trafienia.find((v) => v >= start);
    if (h === undefined) {
      if (dl - start > (SCENKI.progS - SCENKI.podpowiedzS) * V) { ponad.push(`start ${(start / M).toFixed(0)} m: do końca trasy brak tropu`); maks = Infinity; }
      continue; // końcówka trasy krótsza niż minuta – nie da się zmierzyć
    }
    const sek = (h - start) / V + SCENKI.podpowiedzS;
    maks = Math.max(maks, sek);
    if (sek > SCENKI.progS) {
      const p = probki.find((q) => q.s >= start)!, ll = city.toLatLon(p.x, p.y);
      const K = planer.komorka, cx = Math.floor(p.x / K), cy = Math.floor(p.y / K);
      // Uzasadniona luka: odcinek przechodzi obok strefy wyłączonej (szkoła, uczelnia, szpital, policja, świątynia).
      const strefy = city.places.filter((q) => PRZEJETE.zakazaneWokol[q.kind] && Math.hypot(q.door.x - p.x, q.door.y - p.y) < (PRZEJETE.zakazaneWokol[q.kind] + 120) * M).map((q) => q.name);
      if (strefy.length) uzasadnione.add(start);
      ponad.push(`start ${(start / M).toFixed(0)} m (${ll.lat.toFixed(5)}, ${ll.lon.toFixed(5)}): ${sek.toFixed(0)} s – kratka: ${planer.powody.get(`${cx},${cy}`) ?? 'scenka obok trasy, trop poza zasięgiem wzroku'}${strefy.length ? ` · strefy wyłączone: ${[...new Set(strefy)].slice(0, 3).join(', ')}` : ''}`);
    }
  }
  const ok = maks <= SCENKI.progS;
  const tylkoStrefy = !ok && Number.isFinite(maks) && ponad.length === uzasadnione.size;
  if (!ok && !tylkoStrefy) zle++;
  console.log(`${ok ? 'OK ' : tylkoStrefy ? 'RAPORT (strefa wyłączona)' : 'ZA DŁUGO'} ${t.nazwa}: trasa ${(dl / M / 1000).toFixed(2)} km, scenek w okolicy ${sc.length}, najdłużej ${Number.isFinite(maks) ? maks.toFixed(0) : '∞'} s do tropu`);
  for (const l of ponad.slice(0, 6)) console.log('   ', l);
}
console.log('Ryga i inne miejsca świata: brak próbki mapy w data/world-sample (trzeba wyciąć workflowem „World map sample”) – nie zmierzono.');
console.log('Rodzaje scenek:', Object.entries(typy).map(([k, v]) => `${OPISY_SCENEK[k].nr} ${k}: ${v}`).join(', '));
console.log(`Planowanie: średnio ${(planyMs / Math.max(1, planow)).toFixed(1)} ms na kratkę ${SCENKI.kratkaM} m`);
if (bledy) console.log(`${bledy} błędów wykluczeń`);
if (zle) console.log(`${zle} tras ponad ${SCENKI.progS} s`);
// Od 13.12.2026 scenek jest mniej (decyzja właściciela) – czasy są tylko raportem; błędem są wykluczenia.
if (bledy) process.exit(1);
console.log('OK');
