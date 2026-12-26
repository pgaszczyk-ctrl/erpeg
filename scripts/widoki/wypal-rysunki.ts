// Bryły (gen/motywy.ts) i całe wnętrza (gen/tla.ts) → public/widoki/rys/<nazwa>.bin. Rysuje kod gry, ale za wolno na telefon
// (do kilkunastu sekund), więc liczymy raz tutaj. Uruchomienie: node scripts/widoki/wypal-rysunki.mjs [nazwa…]  (bez nazw = wszystko)
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOTYWY } from '../../src/gen/motywy';
import { TLA } from '../../src/gen/tla';
import { wyrzezb, type KadrBryly } from '../../src/gen/rzezbiarz';
import { zapiszRysunek } from '../../src/gen/rysunekBin';
import { WIDOKI, WYSOKOSCI } from '../../src/content/widoki';
/** Bryła ciągnąca się za kadr: rysunek od razu tak szeroki jak najszerszy ekran (reszta to lustrzane odbicie w silniku). */
function szeroko(id: string, k: KadrBryly, H: number): KadrBryly {
  const q = Object.values(WIDOKI).flatMap((w) => w.motywy ?? []).find((w) => w.id === id && w.dalej); if (!q) return k;
  const w = k.x1 - k.x0, ma = 700 * (k.y1 - k.y0) / H, d = ma - w; if (d <= 0) return k;
  return q.dalej === 'oba' ? { ...k, x0: k.x0 - d / 2, x1: k.x1 + d / 2 } : q.dalej === 'lewo' ? { ...k, x0: k.x0 - d * 0.6 } : { ...k, x1: k.x1 + d * 0.5 };
}
mkdirSync('public/widoki/rys', { recursive: true });
for (const id of process.argv.slice(2)) {
  const t = performance.now(), M = MOTYWY[id], m = M?.(), H = Math.round((WYSOKOSCI[id] ?? 0.5) * 290), o = m ? wyrzezb(m.cz, szeroko(id, m.k, H), H, 3) : TLA[id](), b = zapiszRysunek(o);
  writeFileSync(`public/widoki/rys/${id}.bin`, b); console.log(id.padEnd(16), `${o.w}×${o.h}`, `${(b.length / 1024).toFixed(0)} kB`, `${Math.round(performance.now() - t)} ms`);
}
