// Film widoku spod wodospadu (surowe klatki na wyjście): node .cache/film.mjs angel 800 450 | ffmpeg -f rawvideo -pix_fmt rgba -s 800x450 -r 25 -i - film.mp4
import { writeSync } from 'node:fs';
import { rysujWodospad } from '../src/gen/wodospad';
import { bocznieUrwiska, kameraWidoku, przygotujScene, rysujWidok, WIDOK_MS } from '../src/gen/widokWodospadu';
import { nowy } from '../src/gen/wspolne';
import { opisRysunku } from '../src/content/wielkieWodospady';
import { renderuj } from '../src/chibi/rysownik';
import { STROJE_STWOROW } from '../src/chibi/strojeStworow';
const [, , id, w, h] = process.argv, W = +w, H = +h, f = renderuj({ ...STROJE_STWOROW.wojownik!.o }, Math.PI, 0, 27);
const d = opisRysunku(id), s = przygotujScene(d, rysujWodospad(d), bocznieUrwiska(d).map(rysujWodospad), { w: f.w, h: f.h, px: new Uint32Array(f.px.buffer, f.px.byteOffset, f.w * f.h) }), o = nowy(W, H);
for (let t = 0; t < WIDOK_MS + 1500; t += 40) { rysujWidok(o, s, kameraWidoku(s, t), t); const b = Buffer.from(o.px.buffer); for (let i = 0; i < b.length;) { try { i += writeSync(1, b, i); } catch { /* potok zajęty */ } } }
