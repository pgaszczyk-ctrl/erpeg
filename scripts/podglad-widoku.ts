// Podgląd widoku spod wodospadu (bez gry): node node_modules/rolldown/bin/cli.mjs scripts/podglad-widoku.ts --file .cache/widok.mjs --format esm --platform node --external pngjs && node .cache/widok.mjs wynik.png angel 0,2600,5000,7400,12000 [szer]
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { rysujWodospad } from '../src/gen/wodospad';
import { bocznieUrwiska, kameraWidoku, przygotujScene, rysujWidok } from '../src/gen/widokWodospadu';
import { nowy } from '../src/gen/wspolne';
import { opisRysunku } from '../src/content/wielkieWodospady';
import { renderuj } from '../src/chibi/rysownik';
import { STROJE_STWOROW } from '../src/chibi/strojeStworow';
const [, , plik, id, czasy, szer] = process.argv, W = +(szer ?? 480), H = 290, T = czasy.split(',').map(Number);
const f = renderuj({ ...STROJE_STWOROW.wojownik!.o }, Math.PI, 0, 27), bohater = { w: f.w, h: f.h, px: new Uint32Array(f.px.buffer, f.px.byteOffset, f.w * f.h) };
const d = opisRysunku(id), t0 = performance.now(), s = przygotujScene(d, rysujWodospad(d), bocznieUrwiska(d).map(rysujWodospad), bohater);
const t1 = performance.now(), kol = Math.min(3, T.length), wier = Math.ceil(T.length / kol), out = new PNG({ width: W * kol, height: H * wier }), Q = new Uint32Array(out.data.buffer, out.data.byteOffset, out.width * out.height);
T.forEach((t, n) => { const o = nowy(W, H); rysujWidok(o, s, kameraWidoku(s, t), t); for (let y = 0; y < H; y++) Q.set(o.px.subarray(y * W, y * W + W), ((n / kol | 0) * H + y) * out.width + (n % kol) * W); });
writeFileSync(plik, PNG.sync.write(out));
console.log(id, 'przygotowanie', Math.round(t1 - t0), 'ms; klatka', Math.round((performance.now() - t1) / T.length), 'ms');

const o = nowy(W, H), t2 = performance.now(); for (let i = 0; i < 40; i++) rysujWidok(o, s, kameraWidoku(s, i * 300), i * 300); console.log('średnio', ((performance.now() - t2) / 40).toFixed(1), 'ms');
