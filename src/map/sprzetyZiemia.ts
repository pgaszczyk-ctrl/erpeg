// Ślad brył w kawałku mapy: cień i przyciemniona ziemia pod nagrobkami i sprzętami oraz leżące płyty nagrobne.
// Kształt liczony raz na rodzaj i kąt, potem tylko odbijany (na cmentarzu są setki sztuk). Web Worker, bez DOM-u.
import { ciemniej, hex, mieszaj, type Obraz } from '../gen/wspolne';
import { rysujWejscie, podstawyBryly, type RysunekWejscia, type TypDekoracji } from '../loch/wejscieBryla';
import type { TypSprzetu } from '../dekoracje/sprzety';

/** Rzecz stojąca na mapie, px generatora; `kat` w radianach. */
export interface Sprzet { x: number; y: number; typ: TypSprzetu | TypDekoracji; kat: number; seed: number; skala?: number }

const TUSZ = hex('#1d1a22');
const slady = new Map<string, Int16Array>();
/** Trójki dx, dy, rodzaj (0 = pod bryłą, 1 = tuż obok, 2 = sam cień). */
function slad(w: Sprzet, dl: number) {
  if (/^[np]_/.test(w.typ) && w.seed) w = { ...w, seed: 0 }; // cień nagrobka nie zależy od rysunku kamienia
  const klucz = `${w.typ}|${w.kat.toFixed(3)}|${w.seed}|${w.skala ?? 1}|${dl}`;
  let z = slady.get(klucz);
  if (z) return z;
  const p = podstawyBryly({ typ: w.typ, skala: w.skala ?? 1, seed: w.seed }), c = Math.cos(w.kat), s = Math.sin(w.kat), out: number[] = [];
  const h = Math.max(4, ...p.map((q) => q.h)), R = Math.ceil(Math.max(6, ...p.map((q) => Math.hypot(q.x, q.y) + Math.max(q.rx, q.ry)))) + 3, D = Math.ceil(h * 0.95 * dl);
  for (let dy = -R; dy <= R + D; dy++) for (let dx = -R; dx <= R + D; dx++) {
    let od = 9, cien = false;
    for (const q of p) {
      const px = q.x * c - q.y * s, py = q.x * s + q.y * c;
      for (let k = 0; k <= q.h * 0.95 * dl; k += 1.5) {
        const a = dx - px - k, b = dy - py - k * 0.5, u = a * c + b * s, v = -a * s + b * c, zw = 1 - 0.35 * (k / Math.max(1, q.h * dl));
        // Sprzęty są kanciaste, więc podstawa to zaokrąglony prostokąt, nie elipsa.
        const e = Math.pow(Math.abs(u) / (q.rx * zw), 4) + Math.pow(Math.abs(v) / (q.ry * zw), 4);
        if (!k) od = Math.min(od, (Math.pow(e, 0.25) - 1) * Math.min(q.rx, q.ry));
        if (e < 1) { cien = true; break; }
      }
    }
    if (od < 0) out.push(dx, dy, 0); else if (od < 1.6) out.push(dx, dy, cien ? 3 : 1); else if (cien) out.push(dx, dy, 2);
  }
  slady.set(klucz, z = Int16Array.from(out));
  if (slady.size > 600) slady.delete(slady.keys().next().value!);
  return z;
}
export function sladSprzetu(o: Obraz, X0: number, Y0: number, w: Sprzet, slonce: { dl: number; sila: number } = { dl: 1, sila: 1 }) {
  const z = slad(w, slonce.dl);
  for (let n = 0; n < z.length; n += 3) {
    const i = w.x + z[n] - X0, j = w.y + z[n + 1] - Y0;
    if (i < 0 || j < 0 || i >= o.w || j >= o.h) continue;
    const q = j * o.w + i, r = z[n + 2];
    if (!o.px[q]) continue;
    if (r !== 2) o.px[q] = mieszaj(o.px[q], TUSZ, r === 0 ? 0.42 : 0.24);
    if (r >= 2 && slonce.sila > 0) o.px[q] = slonce.sila >= 1 ? ciemniej(o.px[q]) : mieszaj(o.px[q], ciemniej(o.px[q]), slonce.sila);
  }
}

/** Ten sam ślad jako poziome paski [dx, dy, długość], do malowania na płótnie kawałka (sprzęty stawiane w grze). */
const paski = new Map<string, [number, number, number][]>();
export function paskiSladu(w: Sprzet, dl: number) {
  const klucz = `${w.typ}|${w.kat.toFixed(3)}|${w.seed}|${w.skala ?? 1}|${dl}`;
  let p = paski.get(klucz);
  if (!p) {
    p = [];
    const z = slad(w, dl);
    for (let n = 0; n < z.length; n += 3) {
      const o = p[p.length - 1];
      if (o && o[1] === z[n + 1] && o[0] + o[2] === z[n]) o[2]++; else p.push([z[n], z[n + 1], 1]);
    }
    paski.set(klucz, p);
  }
  return p;
}

const plyty = new Map<string, RysunekWejscia>();
/** Leżąca płyta prosto w ziemi. */
export function polozPlyte(o: Obraz, X0: number, Y0: number, w: Sprzet) {
  const klucz = `${w.typ}|${w.kat.toFixed(3)}|${w.seed}`;
  let r = plyty.get(klucz);
  if (!r) { plyty.set(klucz, r = rysujSprzet(w)); if (plyty.size > 400) plyty.delete(plyty.keys().next().value!); }
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    const c = r.px[j * r.w + i], X = w.x - r.ox + i - X0, Y = w.y - r.oy + j - Y0;
    if (c && X >= 0 && Y >= 0 && X < o.w && Y < o.h) o.px[Y * o.w + X] = c;
  }
}
export const rysujSprzet = (w: Pick<Sprzet, 'typ' | 'kat' | 'seed' | 'skala'>, cwierc = 0, snieg = 0) =>
  rysujWejscie({ id: '', typ: w.typ, x: 0, y: 0, kat: w.kat, skala: w.skala ?? 1, seed: w.seed }, null, cwierc, snieg);
