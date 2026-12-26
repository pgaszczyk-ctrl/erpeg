// Podgląd odmian trawy, mchu, gołej ziemi i plaż (bez gry). node node_modules/rolldown/bin/cli.mjs scripts/podglad-ziemi.ts --file .cache/pz.mjs --format esm --platform node && node .cache/pz.mjs wynik.png [trawy|mech|gola|plaze]
import { writeFileSync } from 'node:fs';
import { png } from './png';
import { nowy, hex, type Obraz } from '../src/gen/wspolne';
import { TRAWY, kolorGolej, kolorMchu, kolorPlazy, kolorTrawy, type BarwyZiemi, type OdmianaTrawy } from '../src/gen/ziemie';
import { kolorPodloza } from '../src/gen/podloze';
import { posiejRuno, runo } from '../src/gen/runo';
const [, , out, co = 'mech'] = process.argv, B = 200, b = (c: string, j: string): BarwyZiemi => ({ c: hex(c), j: hex(j) });
type M = [string, (x: number, y: number) => number, OdmianaTrawy?];
const isl = b('#3a3b40', '#c8a870'), popiol = b('#3c3b40', '#77757a');
const Z: Record<string, M[]> = {
  mech: [['babelkowy', (x, y) => kolorMchu('babelkowy', x, y)], ['na lawie 60%', (x, y) => kolorMchu('babelkowy', x, y, 0.5) || kolorGolej('lawa', x, y, popiol)], ['dywan', (x, y) => kolorMchu('dywan', x, y)],
    ['las 35%', (x, y) => kolorMchu('dywan', x, y, 0.35) || kolorPodloza('las_iglasty', x, y)], ['las 12%', (x, y) => kolorMchu('dywan', x, y, 0.12) || kolorPodloza('las_lisciasty', x, y)], ['porosty', (x, y) => kolorMchu('porosty', x, y)]],
  gola: [['Landmannalaugar', (x, y) => kolorGolej('zwir', x, y, isl)], ['lawa', (x, y) => kolorGolej('lawa', x, y, popiol)], ['rumosz', (x, y) => kolorGolej('rumosz', x, y, b('#6a6660', '#b8b2a6'))], ['Sahara', (x, y) => kolorGolej('piasek', x, y, b('#b98a4c', '#ecc88a'))],
    ['Uluru', (x, y) => kolorGolej('ziemia', x, y, b('#8f3f22', '#cf7440'))], ['glina', (x, y) => kolorGolej('glina', x, y, b('#8f7a58', '#cdb88e'))], ['sol', (x, y) => kolorGolej('sol', x, y, popiol)]],
  plaze: (['zlota', 'biala', 'czarna', 'czerwona', 'szara'] as const).map((s): M => [s, (x, y) => kolorPlazy(s, x, y)]),
  trawy: (Object.keys(TRAWY) as OdmianaTrawy[]).map((o): M => [o, (x, y) => kolorTrawy(o, x, y, o === 'spinifex' ? b('#8f3f22', '#cf7440') : b('#7a6a4a', '#b8a47c')), o]),
};
const L = Z[co], K = Math.min(L.length, 4), o: Obraz = nowy(K * B, Math.ceil(L.length / K) * B);
L.forEach(([, f, odm], i) => {
  const ox = i % K * B, oy = Math.floor(i / K) * B, k = nowy(B, B);
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) k.px[y * B + x] = f(x + 300, y + 700);
  if (odm) for (const q of (posiejRuno as (...a: unknown[]) => ReturnType<typeof posiejRuno>)(300, 700, B, B, () => 'trawa', () => 0, false, () => odm)) (runo as (...a: unknown[]) => void)(k, q.x - 300, q.y - 700, q.rodzaj, q.seed, 0, odm);
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) o.px[(oy + y) * o.w + ox + x] = x === B - 1 || y === B - 1 ? 0xffffffff : k.px[y * B + x];
});
writeFileSync(out, png(o, 2));
console.log(L.map((q) => q[0]).join(' | '));
