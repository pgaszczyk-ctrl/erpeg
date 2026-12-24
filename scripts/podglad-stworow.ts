// Plansza stworów narysowanych kodem (stoi 3 kierunki, krok, zamach, cios): node node_modules/rolldown/bin/cli.mjs scripts/podglad-stworow.ts --file .cache/stwory.mjs --format esm --platform node && node .cache/stwory.mjs wynik.png malpolud,chupacabra
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { renderuj } from '../src/chibi/rysownik';
import { STROJE_STWOROW } from '../src/chibi/strojeStworow';
import { wysokoscStwora } from '../src/chibi/atlasPozy';
import type { RodzajWroga } from '../src/content/fabula';
const SLIME = readFileSync('src/objects/Slime.ts', 'utf8'), skala = (k: string) => +new RegExp(`^  ${k}: \\{.*? scale: ([\\d.]+)`, 'm').exec(SLIME)![1];
const rodzaje = process.argv[3].split(',') as RodzajWroga[], C = 64, S = 4;
const KOL: [number, Record<string, unknown>, number][] = [[0, {}, 0], [0.8, {}, 0], [1.6, {}, 0], [2.6, {}, 0], [3.6, {}, 0], [0.8, { chod: 1 }, 0.25], [0.8, { poza: 'zamach', pochyl: -0.16 }, 0], [0.8, { poza: 'cios', pochyl: 0.24, wypad: 2 }, 0], [1.57, { poza: 'zamach' }, 0]];
const W = C * KOL.length, H = C * rodzaje.length, p = new PNG({ width: W * S, height: H * S }), px = new Uint32Array(p.data.buffer, p.data.byteOffset, W * S * H * S).fill(0xff3f6a45);
rodzaje.forEach((r, j) => KOL.forEach(([kat, o, faza], i) => {
  const st = STROJE_STWOROW[r]!, f = renderuj({ ...st.o, ...o }, kat, faza, wysokoscStwora(st.wys, skala(r), 1));
  const q = new Uint32Array(f.px.buffer, f.px.byteOffset, f.w * f.h), ox = i * C + ((C - f.w) >> 1), oy = (j + 1) * C - 4 - f.h;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const c = q[y * f.w + x]; if (c >>> 24) for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) { const X = (ox + x) * S + a, Y = (oy + y) * S + b; if (X >= 0 && Y >= 0 && X < W * S && Y < H * S) px[Y * W * S + X] = c; } }
}));
writeFileSync(process.argv[2], PNG.sync.write(p));
