// Zajęte budynki (src/przejete.ts) na prawdziwej mapie Lublina (.cache/lublin-full.json z build-maps):
// ile dziennie w Lublinie i w okolicznych miasteczkach, odstępy ≥ 300 m, ten sam dzień = te same budynki,
// nigdy budynek z miejscem gry (szkoła, sklep, szpital…). Uruchom: node scripts/tests/przejete.mjs
import { readFileSync } from 'node:fs';
import { CityMap, PX_PER_M } from '../../src/map/CityMap';
import { Przejecia, ustawDzienPrzejec } from '../../src/przejete';
import { PRZEJETE } from '../../src/content/przejete';
const pole = (r: number[]) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += (r[j] - r[i]) * (r[j + 1] + r[i + 1]) / 2; return Math.abs(a); };
const powierzchnie: number[] = [];

const full = JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8'));
let zle = 0;
const blad = (...a: unknown[]) => { console.log('BŁĄD', ...a); zle++; };
const city = new CityMap(full);
const zMiejscem = new Set(city.places.map((p) => p.building).filter(Boolean));
// Lublin: granica miasta (ramka) i miasteczka z kółek wokół (Garbów, Jastków, Nałęczów, Motycz).
const ll = (lat: number, lon: number) => city.fromLatLon(lat, lon);
const ramkaWokol = (lat: number, lon: number, km: number) => { const p = ll(lat, lon), r = km * 1000 * PX_PER_M; return { x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r }; };
const MIEJSCA: [string, number, number, number][] = [['Lublin', 51.2465, 22.5684, 7], ['Nałęczów', 51.2853, 22.2161, 2], ['Garbów', 51.3528, 22.3436, 2], ['Jastków', 51.3051, 22.4389, 2]];
const wyniki: Record<string, number[]> = {};
const t0 = performance.now();
for (let d = 1; d <= 30; d++) {
  ustawDzienPrzejec(`2026-12-${d}`);
  const p = new Przejecia(city);
  for (const [nazwa, lat, lon, km] of MIEJSCA) {
    const box = ramkaWokol(lat, lon, km);
    const lista = p.policz(box).filter(({ b }) => { const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; return x >= box.x0 && x < box.x1 && y >= box.y0 && y < box.y1; });
    (wyniki[nazwa] ??= []).push(lista.length);
    for (const { b } of lista) {
      if (zMiejscem.has(b)) blad('budynek z miejscem gry zajęty', b.id);
      if (b.name && PRZEJETE.zakazanaNazwa.test(b.name)) blad('zakazany budynek po nazwie', b.name);
      const sx = (b.x0 + b.x1) / 2, sy = (b.y0 + b.y1) / 2;
      for (const q of city.places) { const r = PRZEJETE.zakazaneWokol[q.kind]; if (r && Math.hypot(q.door.x - sx, q.door.y - sy) < r * PX_PER_M) blad('przy zakazanym miejscu', q.kind, q.name); }
      powierzchnie.push(Math.round(pole(b.rings[0]) / PX_PER_M ** 2));
    }
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i].b, c = lista[j].b;
      const dist = Math.hypot((a.x0 + a.x1 - c.x0 - c.x1) / 2, (a.y0 + a.y1 - c.y0 - c.y1) / 2) / PX_PER_M;
      if (dist < 290) blad(nazwa, 'za blisko', dist.toFixed(0), 'm');
    }
  }
  // Ten sam dzień od nowa = te same budynki.
  if (d === 3) {
    const a = p.lista().map((x) => x.b.id).sort().join(), q = new Przejecia(city);
    q.policz({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height });
    p.policz({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height });
    if (q.lista().map((x) => x.b.id).sort().join() !== p.lista().map((x) => x.b.id).sort().join()) blad('ten sam dzień, inne budynki');
    void a;
  }
}
for (const [n, v] of Object.entries(wyniki)) {
  const sr = v.reduce((a, b) => a + b, 0) / v.length;
  console.log(`${n}: średnio ${sr.toFixed(1)}, min ${Math.min(...v)}, maks ${Math.max(...v)} (30 dni)`);
}
powierzchnie.sort((a, b) => a - b);
console.log(`powierzchnie zajętych (m²): mediana ${powierzchnie[powierzchnie.length >> 1]}, do 200 m²: ${powierzchnie.filter((x) => x <= 200).length} z ${powierzchnie.length}`);
console.log(`czas ${(performance.now() - t0).toFixed(0)} ms`);
if (wyniki.Lublin && (Math.max(...wyniki.Lublin) > 20)) blad('Lublin: za dużo zajętych');
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
