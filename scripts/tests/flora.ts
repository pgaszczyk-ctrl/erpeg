// Flora świata (content/flora.ts, map/flora.ts, public/ziemia): node scripts/tests/flora.mjs; CZAS=1 = też czas malowania kawałka.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { unzlibSync } from 'fflate';
import { FLORA } from '../../src/content/flora';
import { ZIEMIA, floraKawalka, floraW, profilW, wczytajFlore } from '../../src/map/flora';
import { GATUNKI } from '../../src/gen/drzewa';
import { TRAWY, jestMech, kolorMchu } from '../../src/gen/ziemie';
import { RODZAJE, ziemia, type Zlecenie } from '../../src/map/ziemia09';

ZIEMIA.zrodlo = async (k) => (existsSync(`public/ziemia/${k}.bin`) ? new Uint8Array(readFileSync(`public/ziemia/${k}.bin`)) : null);
for (const f of FLORA) {
  assert(TRAWY[f.runi], f.id);
  for (const w of [f.las, f.zarosla, f.park, f.trawa, f.mokradlo]) if (w) {
    for (const [g] of w) assert(GATUNKI[g], `${f.id}: ${g}`);
    assert(Math.abs(w.reduce((a, [, v]) => a + v, 0) - 1) < 0.011, `${f.id}: wagi ${w}`);
  }
}
assert.equal(new Set(FLORA.map((f) => f.id)).size, FLORA.length);
const licz = new Map<number, number>();
for (const p of readdirSync('public/ziemia')) {
  const b = unzlibSync(new Uint8Array(readFileSync(`public/ziemia/${p}`)));
  assert.equal(b.length, 90000, p);
  for (let i = 0; i < 10000; i++) { assert(b[i] === 255 || b[i] < FLORA.length, `${p}: profil ${b[i]}`); assert(b[10000 + i] <= 100 && b[20000 + i] <= 100 && b[30000 + i] <= 7); if (b[i] !== 255) licz.set(b[i], (licz.get(b[i]) ?? 0) + 1); }
}
assert.deepEqual(FLORA.filter((_, i) => !licz.get(i)).map((f) => f.id), [], 'każdy profil gdzieś rośnie');
// Miejsca, o które pytał właściciel, i po jednym z innych stron świata.
for (const [n, lat, lon, id] of [['Landmannalaugar', 63.983, -19.06, 'islandia'], ['środek Islandii', 64.65, -18.4, 'islandia'], ['Azory', 37.76, -25.32, 'laurowy'], ['Tarnica', 49.075, 22.726, 'buczyna'], ['Lublin', 51.25, 22.57, 'europa'],
  ['Serengeti', -2.33, 34.83, 'sawanna'], ['Sahara', 23, 10, 'pustynia'], ['Uluru', -25.34, 131.03, 'australia_sucha'], ['Salto Ángel', 5.97, -62.53, 'dzungla_ameryki'], ['Kioto', 35.01, 135.67, 'azja_wschodnia'], ['Bora-Bora', -16.5, -151.74, 'wulkaniczna'], ['Patagonia', -50.5, -70, 'patagonia']] as const) {
  await wczytajFlore(lat, lon);
  assert.equal(floraW(lat, lon)?.profil.id, id, n);
  assert.equal(profilW(lat, lon), profilW(lat, lon));
}
assert.equal(floraW(0, -30), null, 'środek oceanu');
// Udział mchu jest naprawdę udziałem.
for (const u of [0.1, 0.35, 0.6]) { let n = 0; for (let y = 0; y < 900; y += 3) for (let x = 0; x < 900; x += 3) if (jestMech(x, y, u)) n++; assert(Math.abs(n / 90000 - u) < 0.09, `mech ${u}: ${(n / 90000).toFixed(2)}`); }
assert.equal(kolorMchu('babelkowy', 5, 5, 0), 0);
// Kawałki sąsiednie i liczone osobno łączą się bez szwu; granica regionów też.
const G = 2, KOL = 111320 * 1.92, mapa = (lat: number, lon: number) => ({ id: `w:${lat},${lon}`, toLatLon: (x: number, y: number) => ({ lat: lat - y / KOL, lon: lon + x / KOL / Math.cos(lat * Math.PI / 180) }) });
const zlec = (m: ReturnType<typeof mapa>, mx: number, my: number, N: number, r: string): Zlecenie => ({ ids: new Uint8Array((N + 80) ** 2).fill(RODZAJE.indexOf(r as never)), S: N + 80, X0: mx * G, Y0: my * G, N, budynki: [], noc: false, sciete: [], tory: [], perony: [], pola: [], miesiac: 6, zebrane: [], dojrzale: 0, miasto: 'srednie', klimat: 'umiarkowany', flora: floraKawalka(m, mx - 24, my - 24, mx + N / G + 24, my + N / G + 24, G) });
for (const [lat, lon, r] of [[63.983, -19.06, 'gola'], [63.9, -18.5, 'trawa'], [47.86, -123.93, 'las_iglasty'], [-2.33, 34.83, 'trawa']] as const) {
  await wczytajFlore(lat, lon);
  const m = mapa(lat, lon), caly = ziemia(zlec(m, 0, 0, 256, r)), pol = ziemia(zlec(m, 64, 0, 128, r));
  let zle = 0;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) if (caly.px[y * 256 + 128 + x] !== pol.px[y * 128 + x]) zle++;
  // Rośliny i korony wchodzą z marginesu, więc sam brzeg wycinka może się różnić.
  assert(zle < 128 * 128 * 0.03, `szew ${lat},${lon} ${r}: ${zle}`);
  assert.deepEqual(caly.drzewa.filter((t) => t.x >= 128 && t.y < 128 && t.x < 250).length, pol.drzewa.filter((t) => t.x < 250).length);
}
if (process.env.CZAS) for (const [n, lat, lon, r] of [['Lublin', 51.25, 22.57, 'las_lisciasty'], ['Lublin trawa', 51.25, 22.57, 'trawa'], ['lawa z mchem', 63.983, -19.06, 'gola'], ['trawa islandzka', 63.9, -18.5, 'trawa'], ['las deszczowy', 47.86, -123.93, 'las_iglasty'], ['spinifex', -25.34, 131.03, 'trawa']] as const) {
  await wczytajFlore(lat, lon);
  const z = zlec(mapa(lat, lon), 0, 0, 1024, r); ziemia(z); const t = performance.now(); ziemia(z); console.log(n.padEnd(18), (performance.now() - t).toFixed(0), 'ms');
}
console.log('PASS', FLORA.length, 'profili,', [...licz.values()].reduce((a, b) => a + b, 0), 'kratek lądu');
