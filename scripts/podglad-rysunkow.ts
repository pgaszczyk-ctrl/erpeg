// Plansza gotowych rysunków z public/widoki/rys: node .cache/pr.mjs wynik.png a,b,c [kolumny] [skala w dół]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { PNG } from 'pngjs';
import { czytajRysunek } from '../src/gen/rysunekBin';
const [, , plik, ids, kk, ss] = process.argv, O = ids.split(',').filter((i) => existsSync(`public/widoki/rys/${i}.bin`)).map((i) => czytajRysunek(new Uint8Array(readFileSync(`public/widoki/rys/${i}.bin`)))), kol = +(kk ?? 3), S = +(ss ?? 1), W = Math.max(...O.map((o) => o.w)) / S + 6, H = Math.max(...O.map((o) => o.h)) / S + 6, out = new PNG({ width: Math.round(W * kol), height: Math.round(H * Math.ceil(O.length / kol)) }), Q = new Uint32Array(out.data.buffer, out.data.byteOffset, out.width * out.height).fill(0xffd8c8a8);
O.forEach((o, i) => { const X = Math.round((i % kol) * W + 3), Y = Math.round(Math.floor(i / kol) * H + 3); for (let y = 0; y < o.h / S; y++) for (let x = 0; x < o.w / S; x++) { const c = o.px[Math.floor(y * S) * o.w + Math.floor(x * S)]; if (c >>> 24) Q[(Y + y) * out.width + X + x] = c; } });
writeFileSync(plik, PNG.sync.write(out));
