// Mury fortów z różnych stron świata (właściciel 14.12.2026: „mury też inne – w Chinach bardziej z bambusa, w Afryce
// z gliny itd.”). Ta sama technika co rysujMur w rysunki.ts: kolumny (x, y, z0, z1) w px generatora, rzut
// (x + 0,35·z, y − z), światło z północnego zachodu, obrys tylko z góry i z dołu (kawałki łączą się bez szwów).
// Każdy mur ma koronę albo ganek na wysokości `chodnik` (tam chodzą wartownicy) i grubość `grub`.
import { hex, hash } from '../gen/wspolne';
import { zKolumn, rysujMur, MUR, type Kolumna, type Rysunek } from './rysunki';
import type { StylMuru } from '../content/forty';
export type { StylMuru };

/** Wymiary (px generatora; bohater ≈ 27 px). `ganek` > 0 = drewniany pomost od środka, inaczej chód po koronie. */
export const MURY: Record<Exclude<StylMuru, 'kamien' | 'bale'>, { wys: number; grub: number; chodnik: number; ganek: number }> = {
  bambus: { wys: 31, grub: 4.5, chodnik: 20, ganek: 6 },
  glina: { wys: 26, grub: 9, chodnik: 26, ganek: 0 },
  adobe: { wys: 25, grub: 8, chodnik: 25, ganek: 0 },
  laterit: { wys: 27, grub: 9, chodnik: 27, ganek: 0 },
  japonski: { wys: 25, grub: 5, chodnik: 15, ganek: 6 },
  palmy: { wys: 31, grub: 5, chodnik: 20, ganek: 6 },
};

const r5 = (...h: string[]) => h.map(hex);
const BAMBUS = r5('#4f5a22', '#6b7a2e', '#8a9a3c', '#a9b552', '#c6c870');
const SZNUR = r5('#7a5f38', '#a8885a');
const DESKA_B = r5('#8a8a3e', '#a8a650', '#c2bd6a');
const GLINA = r5('#6e3e24', '#8a5130', '#a5663d', '#bf7d4e', '#d49a68');
const PIASEK = r5('#8d7350', '#a88b62', '#c2a476', '#d6bb8c', '#e6cfa3');
const LATERYT = r5('#5a2a1e', '#74372a', '#8e4634', '#a65a44', '#bd7258');
const WAPNO = r5('#bdb5a2', '#d6cfbd', '#ece6d6');
const KAMIEN_J = r5('#4d4f52', '#66686b', '#808285', '#9a9b9c', '#b4b4b2');
const TYNK_J = r5('#b9b3a6', '#d2ccbf', '#e8e3d7', '#f4f0e6');
const DACHOWKA = r5('#30343b', '#40454e', '#545a64', '#6b727d');
const PALMA = r5('#4b3a29', '#634d36', '#7b6145', '#937754', '#a98b66');
const LIANA = r5('#335d27', '#4c7d34', '#6a9a45');
const DREWNO = r5('#4a3220', '#6f4e31', '#8a6642', '#a27a50');

/** Ton lica (0–4): ściany na zachód i południe w świetle, na wschód i północ w cieniu. */
const ton = (nx: number, ny: number) => { const v = -nx * 0.9 + ny * 0.2; return v > 0.45 ? 3 : v > -0.2 ? 2 : 1; };
const lim = (k: number) => Math.max(0, Math.min(4, k));

/** Odcinek muru: od (ax, ay) do (bx, by), s0 = odległość wzdłuż muru, zew = znak normalnej na zewnątrz. */
export interface OdcinekMuru { ax: number; ay: number; bx: number; by: number; s0: number; zew: number }

export function rysujMurRegionu(odcinki: OdcinekMuru[], styl: Exclude<StylMuru, 'kamien' | 'bale'>): Rysunek {
  const P = MURY[styl], T = P.grub;
  const kol: Kolumna[] = [];
  for (const q of odcinki) {
    const L = Math.hypot(q.bx - q.ax, q.by - q.ay);
    if (L < 0.01) continue;
    const dx = (q.bx - q.ax) / L, dy = (q.by - q.ay) / L, nx = -dy * q.zew, ny = dx * q.zew; // n = na zewnątrz
    const tz = ton(nx, ny), tw = ton(-nx, -ny);
    const at = (u: number, w: number) => ({ x: q.ax + dx * u + nx * w, y: q.ay + dy * u + ny * w });
    // Drewniany pomost od środka (bambus, palmy, mur japoński): deski na wysokości chodnika i słupy.
    const ganek = (u: number, s: number, deski: number[], slup: number[]) => {
      for (let w = T / 2; w <= T / 2 + P.ganek + 1e-6; w += 0.5) {
        const p = at(u, -w), kraj = w > T / 2 + P.ganek - 0.6;
        kol.push({ ...p, z0: P.chodnik - 2, z1: P.chodnik, kolor: () => deski[0], wierzch: kraj ? deski[0] : deski[(Math.floor(w * 2) % 3 + 3) % 3] });
        if (kraj && s % 12 < 1.2) kol.push({ ...p, z0: 0, z1: P.chodnik - 2, kolor: (z) => slup[z % 6 === 0 ? 0 : 1], wierzch: slup[1] });
      }
    };
    for (let u = 0; u <= L; u += 0.5) {
      const s = q.s0 + u;
      if (styl === 'bambus' || styl === 'palmy') {
        // Tyczki (bambus: zielone z kolankami, ścięte ukośnie, wiązane sznurem) albo pnie palm (słoje, pnącza).
        const D = styl === 'bambus' ? 2.5 : 4, nr = Math.floor(s / D), uu = (s % D) / D;
        const kr = uu < 0.14 ? 0 : uu < 0.45 ? 3 : uu < 0.8 ? 2 : 1;
        const h = styl === 'bambus'
          ? P.wys - Math.floor(uu * 3) - Math.floor(hash(nr, 1, 811) * 4)
          : P.wys - Math.floor(hash(nr, 1, 812) * 3) - (Math.abs(uu - 0.5) > 0.4 ? 1 : 0);
        const pnacze = hash(nr, 2, 813) < 0.45, faza = hash(nr, 3, 814) * 11;
        const kolor = (z: number) => {
          if (styl === 'bambus') {
            if ((z >= 8 && z < 10) || (z >= h - 10 && z < h - 8)) return SZNUR[(z + nr) % 2];
            if (z % 7 === 0) return BAMBUS[lim(kr - 2)];
            if (z % 7 === 1) return BAMBUS[lim(kr + 1)];
            return BAMBUS[kr];
          }
          if (pnacze && Math.abs(((z + uu * 4 + faza) % 11) - 5.5) < 0.8) return LIANA[(z + nr) % 3];
          if (z % 3 === 0) return PALMA[lim(kr - 1)];
          return PALMA[kr];
        };
        const wierzch = styl === 'bambus' ? (uu > 0.3 && uu < 0.7 ? BAMBUS[0] : BAMBUS[4]) : (pnacze && uu < 0.5 ? LIANA[2] : PALMA[3]);
        for (let w = -T / 2; w <= T / 2 + 1e-6; w += 0.5) kol.push({ ...at(u, w), z0: 0, z1: h, kolor, wierzch });
        ganek(u, s, styl === 'bambus' ? DESKA_B : DREWNO.slice(1), styl === 'bambus' ? BAMBUS.slice(1) : DREWNO);
        continue;
      }
      if (styl === 'japonski') {
        // Cokół z ciosanych kamieni (szerszy), biały tynk z ciemną belką, daszek z dachówki nad koroną.
        const B = T + 6, H0 = 11, w0 = -B / 2;
        for (let w = w0; w <= B / 2 + 1e-6; w += 0.5) {
          const zew = w > 0, wGorze = Math.abs(w) <= T / 2;
          const t0 = zew ? tz : tw;
          const kamien = (z: number) => {
            const rz = Math.floor(z / 4), b = hash(Math.floor((s + rz * 5) / 7), rz, 821);
            if (z % 4 === 3 || (s + rz * 5) % 7 < 0.8) return KAMIEN_J[lim(t0 - 2)];
            return KAMIEN_J[lim(t0 + (b < 0.3 ? -1 : b > 0.8 ? 1 : 0))];
          };
          if (!wGorze) { kol.push({ ...at(u, w), z0: 0, z1: H0 - Math.floor((Math.abs(w) - T / 2) / 1.5), kolor: kamien, wierzch: KAMIEN_J[4] }); continue; }
          kol.push({
            ...at(u, w), z0: 0, z1: P.wys,
            kolor: (z) => z < H0 ? kamien(z) : z < H0 + 2 ? DREWNO[0] : (s % 24 < 0.8 && z < P.wys - 3 ? DREWNO[1] : TYNK_J[lim(t0)]),
            wierzch: TYNK_J[3],
          });
        }
        for (let w = -T / 2 - 2.5; w <= T / 2 + 2.5 + 1e-6; w += 0.5) {
          const brzeg = Math.abs(w) > T / 2 + 1.8, grzbiet = Math.abs(w) < 0.6;
          kol.push({ ...at(u, w), z0: P.wys - (brzeg ? 1 : 0), z1: P.wys + 3 - Math.floor(Math.abs(w) / 2.2), kolor: () => DACHOWKA[0], wierzch: grzbiet ? DACHOWKA[3] : DACHOWKA[s % 3 < 1 ? 1 : 2] });
        }
        ganek(u, s, DREWNO.slice(1), DREWNO);
        continue;
      }
      // Mury pełne z chodnikiem po koronie: glina, suszona cegła, lateryt.
      for (let w = -T / 2; w <= T / 2 + 1e-6; w += 0.5) {
        const zew = w > 0, brzeg = Math.abs(w) >= T / 2 - 0.25, t0 = zew ? tz : tw;
        let h = P.wys, kolor: (z: number) => number, wierzch: number;
        if (styl === 'glina') {
          // Ubijana glina: zaokrąglona korona, smugi deszczu, stożkowe sterczyny od zewnątrz.
          const sp = s % 12, stozek = zew && w > T / 2 - 3 && Math.abs(sp - 6) < 2.5;
          h = P.wys - (brzeg ? 1 : 0) + (stozek ? Math.round(6 - Math.abs(sp - 6) * 2.4) : 0);
          const smuga = hash(Math.floor(s / 3), 1, 831) < 0.3;
          kolor = (z) => GLINA[lim(t0 + (smuga && z > h - 9 ? -1 : 0) + (z < 2 ? -1 : 0))];
          wierzch = stozek ? GLINA[4] : GLINA[3];
        } else if (styl === 'adobe') {
          // Suszona cegła pod tynkiem, schodkowe blanki od zewnątrz.
          const sp = s % 10, blank = zew && w > T / 2 - 2.6 && sp < 6;
          h = P.wys + (blank ? [2, 4, 6, 6, 4, 2][Math.floor(sp)] : 0);
          kolor = (z) => {
            const rz = Math.floor(z / 4), lata = hash(Math.floor(s / 9), Math.floor(z / 8), 841) < 0.3;
            if (!lata && (z % 4 === 3 || (s + (rz % 2) * 4) % 8 < 0.8)) return PIASEK[lim(t0 - 1)];
            return PIASEK[lim(t0 + (lata ? 1 : 0))];
          };
          wierzch = blank ? PIASEK[4] : PIASEK[3];
        } else {
          // Lateryt: czerwone porowate bloki na wapiennej zaprawie, bielona korona, półokrągłe blanki.
          const sp = s % 9, blank = zew && w > T / 2 - 2.6 && sp < 6;
          h = P.wys + (blank ? Math.round(Math.sqrt(Math.max(0, 9 - (sp - 3) ** 2)) * 1.6) : 0);
          kolor = (z) => {
            if (z >= P.wys - 3) return WAPNO[lim(t0 - 1)];
            const rz = Math.floor(z / 5);
            if (z % 5 === 4 || (s + (rz % 2) * 4) % 9 < 0.8) return WAPNO[0];
            return LATERYT[lim(t0 + (hash(Math.floor(s), z, 851) < 0.14 ? -2 : 0))];
          };
          wierzch = blank ? WAPNO[2] : WAPNO[1];
        }
        kol.push({ ...at(u, w), z0: 0, z1: h, kolor, wierzch });
      }
      // Glina: drewniane kołki (jak w murach Sahelu) wystające od zewnątrz w dwóch rzędach.
      if (styl === 'glina' && s % 9 < 0.5)
        for (const zk of [11, 19]) for (let w = T / 2 + 0.5; w <= T / 2 + 2.5; w += 0.5)
          kol.push({ ...at(u, w), z0: zk, z1: zk + 1, kolor: () => DREWNO[0], wierzch: DREWNO[2] });
    }
  }
  return zKolumn(kol);
}

/** Wymiary każdego muru (px generatora): wysokość, grubość, wysokość chodnika, szerokość ganku od środka (0 = po koronie). */
export function wymiaryMuru(styl: StylMuru): { wys: number; grub: number; chodnik: number; ganek: number } {
  if (styl === 'kamien') return { wys: MUR.kamien.wys, grub: MUR.kamien.grub, chodnik: MUR.kamien.chodnik, ganek: 0 };
  if (styl === 'bale') return { wys: MUR.bale.wys, grub: MUR.bale.grub, chodnik: MUR.bale.chodnik, ganek: MUR.bale.ganek };
  return MURY[styl];
}

/** Rysunek kawałka muru fortu w danym stylu. */
export function rysujMurStylu(odcinki: OdcinekMuru[], styl: StylMuru): Rysunek {
  if (styl === 'kamien' || styl === 'bale') return rysujMur(odcinki, styl === 'kamien');
  return rysujMurRegionu(odcinki, styl);
}

/** Odległość drogi wartowników od osi muru do środka fortu (px generatora): na koronie przy wewnętrznej krawędzi
 *  albo środkiem ganku. */
export function wsunWartownikow(styl: StylMuru): number {
  const P = wymiaryMuru(styl);
  return P.ganek > 0 ? P.grub / 2 + P.ganek / 2 : 1.5;
}
