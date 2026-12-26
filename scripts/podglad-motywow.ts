// Plansza brył do widoków cudów: bash .cache/pm.sh wynik.png piramidy,eiffel [wysokość] [kolumny]
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { MOTYWY } from '../src/gen/motywy';
import { wyrzezb } from '../src/gen/rzezbiarz';
const [, , plik, ids, hh, kk] = process.argv, H = +(hh ?? 180), I = ids === '*' ? Object.keys(MOTYWY) : ids.split(','), kol = +(kk ?? 5), O = I.map((id) => { const t = performance.now(), m = MOTYWY[id](), o = wyrzezb(m.cz, m.k, H, 3); console.log(id, o.w, 'x', o.h, Math.round(performance.now() - t), 'ms', m.cz.length); return o; });
const W = Math.max(...O.map((o) => Math.min(o.w, 420))) + 8, out = new PNG({ width: W * kol, height: (H + 8) * Math.ceil(O.length / kol) }), Q = new Uint32Array(out.data.buffer, out.data.byteOffset, out.width * out.height).fill(0xffd8c8a8);
O.forEach((o, i) => { const X = (i % kol) * W + 4 + Math.max(0, (W - 8 - o.w) >> 1), Y = Math.floor(i / kol) * (H + 8) + 4; for (let y = 0; y < o.h; y++) for (let x = 0; x < Math.min(o.w, 420); x++) if (o.px[y * o.w + x] >>> 24) Q[(Y + y) * out.width + X + x] = o.px[y * o.w + x]; });
writeFileSync(plik, PNG.sync.write(out));
