// Podgląd wielkich wodospadów z postacią dla skali: node node_modules/rolldown/bin/cli.mjs scripts/podglad-wodospadow.ts --file .cache/wodospady.mjs --format esm --platform node && node .cache/wodospady.mjs wynik.png [id,id]
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { rysujWodospad } from '../src/gen/wodospad';
import { WIELKIE_WODOSPADY, opisRysunku } from '../src/content/wielkieWodospady';
const id = process.argv[3]?.split(',') ?? Object.keys(WIELKIE_WODOSPADY);
const r = id.map((k) => { const t = performance.now(), q = rysujWodospad(opisRysunku(k)); console.log(k, q.sciana.w, q.sciana.h, Math.round(performance.now() - t), 'ms'); return q; });
const G = 24, W = r.reduce((a, q) => a + q.sciana.w + G, G), H = Math.max(...r.map((q) => q.sciana.h)) + 60;
const p = new PNG({ width: W, height: H }), px = new Uint32Array(p.data.buffer, p.data.byteOffset, W * H).fill(0xff3a7050);
let x0 = G;
for (const q of r) {
  const y0 = H - 40 - q.sciana.h;
  for (const [o, ox, oy] of [[q.sciana, 0, 0], [q.woda[0], q.wx, q.wy]] as const) for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.px[y * o.w + x]; if (c >>> 24) px[(y0 + oy + y) * W + x0 + ox + x] = c; }
  // Bohater: 27 px generatora.
  for (let y = 0; y < 27; y++) for (let x = 0; x < 12; x++) px[(y0 + q.ky + 6 + y) * W + x0 + q.kx + 30 + x] = y < 11 ? 0xff80a8e0 : 0xff3030c0;
  x0 += q.sciana.w + G;
}
writeFileSync(process.argv[2], PNG.sync.write(p));
