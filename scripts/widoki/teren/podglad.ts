// Podgląd bryły na jej obrysie: node .cache/podglad-teren.mjs eiffel out.png [skala]
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { NA_MAPIE } from './budowle';
import { podstawa, rzut } from './rzut';
import { surowe } from './osm';
const [, , id, plik] = process.argv, t0 = Date.now(), md = NA_MAPIE[id](), r = rzut(md), P = md.ppm ?? 3.84, M = 40;
const X0 = Math.min(r.x0, r.cx0) - M, Y0 = Math.min(r.y0, r.cy0) - M, X1 = Math.max(r.x0 + r.o.w, r.cx0 + r.cw * 2) + M, Y1 = Math.max(r.y0 + r.o.h, r.cy0 + r.ch * 2) + M, W = X1 - X0, H = Y1 - Y0, p = new PNG({ width: W, height: H }), Q = new Uint32Array(p.data.buffer, p.data.byteOffset, W * H).fill(0xff6f9a86);
const kr = 4 / 1.92, b = podstawa(md, kr);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = i + X0, y = j + Y0, a = Math.floor((x - r.cx0) / 2), c = Math.floor((y - r.cy0) / 2), u = Math.floor(x / P / kr) - b.x0, v = Math.floor(y / P / kr) - b.z0;
  if (u >= 0 && v >= 0 && u < b.w && v < b.h && b.t[v * b.w + u]) Q[j * W + i] = 0xff7f8fd0;
  if (a >= 0 && c >= 0 && a < r.cw && c < r.ch && r.cien[c * r.cw + a]) Q[j * W + i] = 0xff4c6a5c;
  const e = x - r.x0, f = y - r.y0; if (e >= 0 && f >= 0 && e < r.o.w && f < r.o.h && r.o.px[f * r.o.w + e] >>> 24) Q[j * W + i] = r.o.px[f * r.o.w + e];
}
void surowe;
// Bohater dla skali: 24 × 11 px mapy.
for (let j = -48; j < 0; j++) for (let i = -11; i < 11; i++) { const k = (-Y0 + Math.round((md.cz.reduce((s, q) => Math.max(s, q.box[5]), 0) + 6) * P) + j) * W + (i - X0); if (k > 0 && k < Q.length) Q[k] = j < -28 ? 0xff3050c0 : 0xffc05030; }
writeFileSync(plik, PNG.sync.write(p)); console.log(id, r.o.w, r.o.h, Date.now() - t0, 'ms');
