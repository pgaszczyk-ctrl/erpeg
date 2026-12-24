// Bryły (gen/motywy.ts) i całe wnętrza (gen/tla.ts) → public/widoki/rys/<nazwa>.bin. Rysuje kod gry, ale za wolno na telefon
// (do kilkunastu sekund), więc liczymy raz tutaj. Uruchomienie: node scripts/widoki/wypal-rysunki.mjs [nazwa…]  (bez nazw = wszystko)
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOTYWY } from '../../src/gen/motywy';
import { TLA } from '../../src/gen/tla';
import { wyrzezb } from '../../src/gen/rzezbiarz';
import { zapiszRysunek } from '../../src/gen/rysunekBin';
import { WYSOKOSCI } from '../../src/content/widoki';
mkdirSync('public/widoki/rys', { recursive: true });
for (const id of process.argv.slice(2)) {
  const t = performance.now(), M = MOTYWY[id], m = M?.(), o = m ? wyrzezb(m.cz, m.k, Math.round((WYSOKOSCI[id] ?? 0.5) * 290), 3) : TLA[id](), b = zapiszRysunek(o);
  writeFileSync(`public/widoki/rys/${id}.bin`, b); console.log(id.padEnd(16), `${o.w}×${o.h}`, `${(b.length / 1024).toFixed(0)} kB`, `${Math.round(performance.now() - t)} ms`);
}
