// Budowle z prawdziwych obrysów do widoku „Popatrz”, z ośmiu stron → public/widoki/rys/<id>@<strona>.bin.  node scripts/widoki/strony.mjs [id…]
import { writeFileSync } from 'node:fs';
import { WYSOKOSCI } from '../../../src/content/widoki';
import { zapiszRysunek } from '../../../src/gen/rysunekBin';
import { wyrzezb, type Czesc } from '../../../src/gen/rzezbiarz';
import { NA_MAPIE } from './budowle';
import { CUD } from './miejsca';
const id = process.argv[2], strony = process.argv[3] ? process.argv[3].split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6, 7];
const cz = [id, ...Object.keys(CUD).filter((k) => CUD[k] === id && !k.startsWith('mastaby'))].flatMap((k) => NA_MAPIE[k]().cz);
// Kula zamiast pudełka: tak rzeźbiarz pomija dalekie części.
const C = cz.map((c): Czesc => { const b = c.box, x = (b[0] + b[3]) / 2, y = (b[1] + b[4]) / 2, z = (b[2] + b[5]) / 2; return { d: c.d, m: c.m, b: [x, y, z, Math.hypot(b[3] - x, b[4] - y, b[5] - z)] }; });
const X0 = Math.min(...cz.map((c) => c.box[0])), X1 = Math.max(...cz.map((c) => c.box[3])), Z0 = Math.min(...cz.map((c) => c.box[2])), Z1 = Math.max(...cz.map((c) => c.box[5])), cx = (X0 + X1) / 2, cz0 = (Z0 + Z1) / 2;
const S = C.map((c, i): Czesc => { const q = cz[i].d, w = c.m.w, k = c.m.k; return { d: (x, y, z) => q(x + cx, y, z + cz0), b: [c.b![0] - cx, c.b![1], c.b![2] - cz0, c.b![3]], m: { ...c.m, w: w && ((x, y, z, a, b, d) => w(x + cx, y, z + cz0, a, b, d)), k: k && ((x, y, z, a, b, d) => k(x + cx, y, z + cz0, a, b, d)) } }; });
const gora = id === 'angkor' || id === 'borobudur' || id === 'koloseum' || id === 'malbork' || id === 'persepolis' ? 0.3 : id === 'eiffel' || id === 'sagrada' ? 0.06 : 0.17;
for (const s of strony) {
  const t = performance.now(), bok = s * Math.PI / 4, cb = Math.cos(bok), sb = Math.sin(bok), cg = Math.cos(gora), sg = Math.sin(gora); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (const c of cz) { const b = c.box; for (const x of [b[0] - cx, b[3] - cx]) for (const z of [b[2] - cz0, b[5] - cz0]) for (const y of [Math.max(0, b[1]), b[4]]) { const u = x * cb - z * sb, v = -x * sb * sg + y * cg - z * cb * sg; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } }
  // Szerokie budowle: najwyżej prawie cały kadr telefonu.
  const H = Math.round(Math.min(290 * (id === 'bled' ? 0.42 : id === 'montsaintmichel' ? 0.72 : WYSOKOSCI[id] ?? 0.6) * 1.12, 486 * (v1 - v0) / (u1 - u0))), Zs = Math.hypot(X1 - X0, Z1 - Z0) / 2 + (v1 - v0) * 0.5;
  const o = wyrzezb(S, { x0: u0, x1: u1, y0: v0, y1: v1, gora, bok, zas: Zs, kroki: 170, dal: Zs * 1.7, srodek: true }, H, 3);
  writeFileSync(`public/widoki/rys/${id}@${s}.bin`, zapiszRysunek(o)); console.log(id.padEnd(16), s, `${o.w}×${o.h}`, Math.round(performance.now() - t), 'ms');
}
