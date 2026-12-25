import { rurociagWzdluz, rownolegla, dlugosc, wycinek, hash, type Obraz } from '../gen';
import type { Sprzet } from './sprzetyZiemia';

// Steampunkowe wyposażenie peronów (overhaul 09, właściciel 5.10.2026: „peron/dworzec musi być bardziej
// steampunkowy: rury, para, soczewki, lunety”). Wszystko liczone w px generatora, bez DOM-u (Web Worker):
// mosiężny rurociąg wzdłuż tylnej krawędzi peronu (zawory, manometry, studzienki – z nich para), latarnie
// sygnałowe z kolorowymi soczewkami, luneta na trójnogu na końcu peronu i parowy zegar-manometr pośrodku.

/** Peron do wyposażenia: oś (łamana), po której stronie leży tor (+1 = po prawej od kierunku osi), szerokość. */
export interface Peron09 { os: number[]; tor: 1 | -1; szer: number; seed: number }

export const DWORZEC = {
  /** Co ile px generatora latarnia z soczewką. */
  latarniaCo: 44,
  /** Rura: odsunięcie od tylnej krawędzi peronu (px generatora). */
  rnaOdKrawedzi: 4,
};


/** Maluje wyposażenie peronu; zwraca miejsca, z których bucha para (px generatora). */
export function wyposazPeron(o: Obraz, X0: number, Y0: number, p: Peron09, postaw: (s: Sprzet) => void): [number, number][] {
  const L = dlugosc(p.os);
  if (L < 40) return [];
  const tyl = -p.tor; // strona z dala od toru
  // Kąt osi peronu w danym miejscu, przodem ku patrzącemu.
  const katOsi = (l: number[], s: number) => { const [ax, ay] = punkt(l, Math.max(0, s - 3)), [bx, by] = punkt(l, s + 3); let a = Math.atan2(by - ay, bx - ax); if (Math.cos(a) < -0.01) a -= Math.sign(a) * Math.PI; return a; };
  // 1. Rurociąg wzdłuż tylnej krawędzi, oba końce w studzienkach.
  const rura = rownolegla(wycinek(p.os, 10, L - 10), tyl * (p.szer / 2 - DWORZEC.rnaOdKrawedzi));
  const para = rurociagWzdluz(o, rura, X0, Y0, p.seed, 'ziemia', 'ziemia');
  // 2. Żeliwno-szklana wiata nad środkiem peronu (gdy peron jest dość długi i szeroki).
  const w0 = L * 0.32, w1 = L * 0.68;
  const wiata = L > 100 && p.szer > 14;
  if (wiata) for (let s = w0 + 12; s < w1; s += 24) { const [x, y] = punkt(p.os, s); postaw({ x: Math.round(x), y: Math.round(y), typ: 'wiata', kat: katOsi(p.os, s), seed: 0 }); }
  // 3. Latarnie sygnałowe z soczewkami (bliżej toru, rzędem, poza wiatą), kolory na zmianę; co druga paruje.
  const linia = rownolegla(p.os, p.tor * (p.szer / 2 - 7));
  let n = 0;
  for (let s = 22; s < L - 22; s += DWORZEC.latarniaCo, n++) {
    if (wiata && s > w0 - 6 && s < w1 + 6) continue;
    const [x, y] = punkt(linia, s);
    postaw({ x: Math.round(x), y: Math.round(y), typ: 'sygnal', kat: -0.3, seed: (n + (p.seed & 1)) % 3 });
    if (n % 2 === 0) para.push([Math.round(x - 8), Math.round(y - 25)]);
  }
  // 4. Parowy zegar-manometr na słupie (tył, przy rurze; przy wiacie – przed nią) – z niego też para.
  {
    const [x, y] = punkt(rownolegla(p.os, tyl * (p.szer / 2 - 11)), wiata ? w0 - 14 : L / 2);
    postaw({ x: Math.round(x), y: Math.round(y), typ: 'zegar_peron', kat: -0.35, seed: 0 });
    para.push([Math.round(x - 10), Math.round(y - 29)]);
  }
  // 5. Luneta na trójnogu na jednym końcu peronu, patrzy wzdłuż toru.
  {
    const s = hash(p.seed, 3, 9) < 0.5 ? 14 : L - 14;
    const [x, y] = punkt(p.os, s);
    const [x2] = punkt(p.os, s + (s < L / 2 ? -6 : 6));
    postaw({ x: Math.round(x), y: Math.round(y), typ: 'luneta', kat: x2 > x ? -0.5 : 0.25, seed: 1, skala: 0.8 });
  }
  return para;
}

/** Punkt łamanej w długości łuku s. */
export function punkt(pts: number[], s: number): [number, number] {
  let acc = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3], l = Math.hypot(bx - ax, by - ay);
    if (acc + l >= s && l > 0) { const t = (s - acc) / l; return [ax + (bx - ax) * t, ay + (by - ay) * t]; }
    acc += l;
  }
  return [pts[pts.length - 2], pts[pts.length - 1]];
}
