// Czy każda dekoracja stoi tam, gdzie ma sens (właściciel, 25.12.2026: „żeby nie wyszedł teleskop na środku pola”).
// Cała mapa Lublina i okolic, bez gry. Run: node scripts/tests/dekoracje-miejsca.mjs
import { readFileSync } from 'node:fs';
import { CityMap, PX_PER_M } from '../../src/map/CityMap';
import { dekoracjeW, GDZIE, miejscaW, ZWYKLE, dobierz, type Miejsce } from '../../src/dekoracje/plan';
import { MODELE } from '../../src/dekoracje/modele';
import type { TypDekoracji } from '../../src/loch/wejscieBryla';

let bledy = 0;
const ok = (v: unknown, t: string) => { if (!v) { bledy++; if (bledy < 25) console.log('✗', t); } };
const typy = Object.keys(GDZIE) as TypDekoracji[], niezwykle = typy.filter((t) => !ZWYKLE.has(t));
ok(niezwykle.length === 40, `40 niezwykłych, jest ${niezwykle.length}`);
ok(Object.keys(MODELE).every((t) => t in GDZIE), 'każdy model ma swoje miejsca');
// Środek pola: tylko to, co rolnik tam zostawi.
for (let i = 0; i < 400; i++) for (const z of [true, false]) { const t = dobierz(new Set<Miejsce>(['pole']), z, i / 400); ok(!t || ['stog', 'strach', 'zraszacz'].includes(t), `na środku pola: ${t}`); }

const c = new CityMap(JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8')));
const start = performance.now(), licz = new Map<string, number>(), gdzie = new Map<string, number>(), stoja: { typ: string; x: number; y: number }[] = [];
let pow = 0;
// Śródmieście, Stary Gaj, Zalew, pola koło Jastkowa, Nałęczów, tory na Bronowicach, Czechów, Ogród Saski i park Rury.
for (const [lat, lon] of [[51.247, 22.566], [51.203, 22.49], [51.187, 22.525], [51.304, 22.448], [51.285, 22.21], [51.232, 22.6], [51.275, 22.555], [51.242, 22.548], [51.262, 22.545]]) {
  const p = c.fromLatLon(lat, lon), R = 900 * PX_PER_M;
  pow += (2 * R / PX_PER_M) ** 2 / 1e6;
  for (const w of dekoracjeW(c, { x0: p.x - R, y0: p.y - R, x1: p.x + R, y1: p.y + R })) {
    const x = w.x / 2, y = w.y / 2, t = w.typ as TypDekoracji, m = [...miejscaW(c, x, y)];
    licz.set(t, (licz.get(t) ?? 0) + 1); stoja.push({ typ: t, x, y });
    for (const k of m) gdzie.set(k, (gdzie.get(k) ?? 0) + 1);
    ok(m.some((k) => GDZIE[t][k]), `${t} w miejscu: ${m.join(', ')}`);
    ok(!c.roadAt(x, y) && !c.buildingAt(x, y), `${t} na drodze albo w domu`);
    if (t === 'luneta') ok(m.some((k) => ['widok', 'molo', 'alejka'].includes(k)), 'luneta bez ścieżki i widoku');
    if (t === 'lodka' || t === 'boja' || t === 'batyskaf') ok(c.areaNear(x, y, 30, 'water'), `${t} daleko od wody`);
  }
}
const czas = performance.now() - start, nz = stoja.filter((s) => !ZWYKLE.has(s.typ as TypDekoracji));
const tuz = nz.filter((a, i) => nz.some((b, j) => i !== j && a.typ === b.typ && Math.hypot(a.x - b.x, a.y - b.y) < 100 * PX_PER_M)).length;
console.log('obszar', pow.toFixed(0), 'km²,', stoja.length, 'dekoracji, niezwykłych', nz.length, `(${(nz.length / pow).toFixed(0)} na km²), planowanie ${czas.toFixed(0)} ms`);
console.log('zwykłe:', [...licz].filter(([t]) => ZWYKLE.has(t as TypDekoracji)).sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', '));
console.log('niezwykłe:', [...licz].filter(([t]) => !ZWYKLE.has(t as TypDekoracji)).sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', '));
console.log('miejsca:', [...gdzie].sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', '), '· ten sam rodzaj bliżej niż 100 m:', tuz);
console.log('brak na próbce:', niezwykle.filter((t) => !licz.has(t)).join(', ') || 'nic');
// Wiata pojawia się po dekoracji. Schowana bryła nie może zostawić niewidocznej przeszkody.
const kolizja = stoja.find(({ x, y }) => c.przeszkodaDekoracji?.(x, y));
ok(kolizja, 'próbka zawiera dekorację blokującą przejście');
if (kolizja) {
  const { x, y } = kolizja;
  c.dodajPolane('wiata', { x, y, a: 40, os: Math.PI / 4, b0: -15, b1: 20 });
  const dekor = dekoracjeW(c, { x0: x - 100, y0: y - 100, x1: x + 100, y1: y + 100 });
  ok(!dekor.some(w => w.x === x * 2 && w.y === y * 2), 'dekoracja pod wiatą');
  ok(!c.przeszkodaDekoracji?.(x, y), 'niewidoczna przeszkoda pod wiatą');
}
console.log(bledy ? `BŁĘDÓW ${bledy}` : 'OK');
process.exit(bledy ? 1 : 0);
