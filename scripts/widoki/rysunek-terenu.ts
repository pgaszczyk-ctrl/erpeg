// Bryła z widoku jako obiekt świata: bez trawnika i piany pod spodem, z widokiem trochę bardziej z góry, przycięta do treści.
import { MOTYWY } from '../../src/gen/motywy';
import { wyrzezb } from '../../src/gen/rzezbiarz';
import { nowy, type Obraz } from '../../src/gen/wspolne';
export function rysunekWTerenie(motyw: string, H: number): Obraz {
  const m = MOTYWY[motyw](), k = m.k, w = k.x1 - k.x0, h = k.y1 - k.y0, z = 0.12;
  const o = wyrzezb(m.cz.filter((c) => !c.m.bezTuszu), { ...k, x0: k.x0 - w * z, x1: k.x1 + w * z, y0: k.y0 - h * z, y1: k.y1 + h * z, gora: Math.max(k.gora ?? 0.12, 0.22) }, Math.round(H * (1 + 2 * z)), 3);
  let x0 = o.w, x1 = -1, y0 = o.h, y1 = -1;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) if (o.px[j * o.w + i] >>> 24) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const q = nowy(x1 - x0 + 1, y1 - y0 + 1); for (let j = 0; j < q.h; j++) q.px.set(o.px.subarray((j + y0) * o.w + x0, (j + y0) * o.w + x0 + q.w), j * q.w);
  return q;
}
