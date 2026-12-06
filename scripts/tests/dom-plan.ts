// Wnętrza zajętych domów (src/loch/dom.ts) z prawdziwych budynków Lublina: każde piętro spójne, schody na inne piętra
// osiągalne z wejścia piętra, klatka schodowa w tym samym miejscu piętro wyżej/niżej, skrzynia na najtrudniejszym piętrze,
// klasy trudności według zasady właściciela. Uruchom: node scripts/tests/dom-plan.mjs
import { readFileSync } from 'node:fs';
import { CityMap } from '../../src/map/CityMap';
import { Przejecia, ustawDzienPrzejec } from '../../src/przejete';
import { cechyDomu, klasaPietra, pietroSkrzyni, planDomu, ustawProstowanie } from '../../src/loch/dom';
import { podloga, type PlanLochu } from '../../src/loch/plan';

const full = JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8'));
const city = new CityMap(full);
let zle = 0, domow = 0, pieter = 0, piwnic = 0;
const blad = (...a: unknown[]) => { console.log('BŁĄD', ...a); zle++; };
const osiagalne = (p: PlanLochu, s: { x: number; y: number }) => {
  const d = new Int32Array(p.w * p.h).fill(-1), q = [s.y * p.w + s.x];
  d[q[0]] = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % p.w, y = (c - x) / p.w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (podloga(p, nx, ny) && d[ny * p.w + nx] < 0) { d[ny * p.w + nx] = 0; q.push(ny * p.w + nx); } } }
  return (t: { x: number; y: number }) => d[t.y * p.w + t.x] >= 0;
};
const t0 = performance.now();
const budynki: { b: (typeof city.buildings)[number]; f: 'chochliki' | 'bandyci' }[] = [];
for (let d = 1; d <= 6; d++) {
  ustawDzienPrzejec(`2026-12-${d}`);
  const pz = new Przejecia(city);
  for (const x of pz.policz({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height })) budynki.push({ b: x.b, f: x.frakcja });
}
let wysokich = 0;
for (const { b, f } of budynki) {
  const seed = b.id * 7919 + 13;
  // Część testu: udajemy też wyższe budynki (Lublin w OSM rzadko ma building:levels).
  const osm = b.levels > 1 ? b.levels : (seed % 4) + 1;
  if (osm > 1) wysokich++;
  const c = cechyDomu(seed, osm);
  if (c.klasa < 1 || c.klasa > 3) blad('klasa poza 1–3', c.klasa);
  if (c.piwnica && c.pieter > 1) blad('piwnica w piętrowym');
  const o = { rings: b.rings, drzwi: city.entranceOf(b), frakcja: f, ...c };
  const poziomy = [...(c.piwnica ? [0] : []), ...Array.from({ length: c.pieter }, (_, i) => i + 1)];
  const plany = new Map<number, PlanLochu>();
  for (const n of poziomy) {
    const p = planDomu(o, seed, n);
    plany.set(n, p);
    pieter++;
    if (n === 0) piwnic++;
    const ok = osiagalne(p, p.schody);
    if (!podloga(p, p.schody.x, p.schody.y)) blad(b.id, n, 'schody nie na podłodze');
    if (!ok(p.start)) blad(b.id, n, 'start nieosiągalny');
    if (p.zejscie && !ok(p.zejscie)) blad(b.id, n, 'schody w górę nieosiągalne');
    if (p.piwnica && !ok(p.piwnica)) blad(b.id, n, 'zejście do piwnicy nieosiągalne');
    if (p.maSkrzynie && !ok(p.skrzynia)) blad(b.id, n, 'skrzynia nieosiągalna');
    if (p.maSkrzynie !== (n === pietroSkrzyni(c))) blad(b.id, n, 'skrzynia na złym piętrze');
    if (p.klasa !== klasaPietra(c.klasa, n)) blad(b.id, n, 'zła klasa');
    if ((n === 1) !== true && p.piwnica) blad(b.id, n, 'piwnica poza parterem');
    if (n === 1 && !!p.piwnica !== c.piwnica) blad(b.id, 'parter bez zejścia do piwnicy');
    if (n >= 1 && (n < c.pieter) !== !!p.zejscie) blad(b.id, n, 'schody w górę nie tam');
    for (let i = 0; i < p.w * p.h; i++) if (p.siatka[i] && !ok({ x: i % p.w, y: Math.floor(i / p.w) })) { blad(b.id, n, 'odcięta podłoga'); break; }
    if (p.w > 110 || p.h > 110) blad(b.id, n, 'za duże', p.w, p.h);
    if (!p.komnaty.length) blad(b.id, n, 'bez pokoi');
  }
  // Klatka schodowa: schody w górę z piętra n są tam, gdzie schody w dół na piętrze n+1; do piwnicy – jak schody piwnicy.
  for (const n of poziomy) {
    const p = plany.get(n)!;
    if (p.zejscie) { const w = plany.get(n + 1)!; if (w.schody.x !== p.zejscie.x || w.schody.y !== p.zejscie.y) blad(b.id, n, 'klatka schodowa nie pasuje'); }
    if (p.piwnica) { const w = plany.get(0)!; if (w.schody.x !== p.piwnica.x || w.schody.y !== p.piwnica.y) blad(b.id, 'piwnica nie pod schodami'); }
  }
  domow++;
}
// Schodki na ścianach: narożniki obrysu podłogi parteru (mniej = prostsze ściany). Porównanie z wnętrzem nieobróconym.
const rogi = (p: PlanLochu) => {
  let n = 0;
  for (let y = 0; y <= p.h; y++) for (let x = 0; x <= p.w; x++) {
    const a = podloga(p, x - 1, y - 1) ? 1 : 0, b2 = podloga(p, x, y - 1) ? 1 : 0, c2 = podloga(p, x - 1, y) ? 1 : 0, d2 = podloga(p, x, y) ? 1 : 0;
    const s = a + b2 + c2 + d2;
    if (s === 1 || s === 3) n++;
  }
  return n;
};
let rPo = 0, rPrzed = 0;
for (const { b, f } of budynki) {
  const seed = b.id * 7919 + 13, c = cechyDomu(seed, 1);
  const o = { rings: b.rings, drzwi: city.entranceOf(b), frakcja: f, ...c, pieter: 1, piwnica: false };
  ustawProstowanie(false); rPrzed += rogi(planDomu(o, seed, 1));
  ustawProstowanie(true); rPo += rogi(planDomu(o, seed, 1));
}
console.log(`narożniki ścian (z działowymi): przed obrotem ${rPrzed}, po ${rPo} (${((rPo / rPrzed) * 100).toFixed(0)} %)`);
console.log(`${domow} domów (${wysokich} piętrowych), ${pieter} pięter, ${piwnic} piwnic, ${(performance.now() - t0).toFixed(0)} ms`);
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
