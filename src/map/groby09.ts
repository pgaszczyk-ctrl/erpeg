// Groby na cmentarzach (właściciel, 27.10.2026: cmentarz ma wyglądać jak cmentarz, nie park; 25.12.2026: „przerysować, bo są
// równiutkie; muszą być pod kątem, mieć płyty gdzieniegdzie, połamane, bez symboli religijnych”). Cmentarz dzieli się na
// kwatery (kratka świata), każda z własnym kątem rzędów, a w niej kamienie dodatkowo same się poprzekręcały. Tu powstaje
// tylko lista: modele są w src/dekoracje/sprzety.ts, płyty maluje w ziemi ziemia09, stojące kamienie stawia Sprzety.
// Czysto z miejsca na mapie, bez DOM-u (Web Worker), więc sąsiednie kawałki widzą te same groby.
import { hash, type Rodzaj } from '../gen';
import type { TypNagrobka, TypPlyty } from '../dekoracje/sprzety';

/** Kwatera i odstępy w px generatora (2 na px mapy); `zajete` = udział zajętych miejsc, `puste` = grupki pustych. */
export const GROBY = { kwatera: 118, odKraju: 11, kolumna: 18, rzad: 33, zajete: 0.84, puste: 0.2, samaPlyta: 0.13, samKamien: 0.27 };
/** Kąt co 15°: dzięki temu te same obrazki służą wielu grobom. */
export const KROK_KATA = Math.PI / 12;

const KAMIENIE: [TypNagrobka, number][] = [['n_luk', 24], ['n_prosty', 18], ['n_skos', 13], ['n_zlamany', 11], ['n_bluszcz', 9], ['n_zebatka', 8], ['n_glaz', 7], ['n_obelisk', 5], ['n_kolumna', 5]];
const PLYTY: [TypPlyty, number][] = [['p_cala', 36], ['p_pekla', 20], ['p_rama', 18], ['p_ziemna', 14], ['p_zapadla', 12]];
const los = <T>(l: [T, number][], u: number): T => {
  let r = u * l.reduce((a, [, w]) => a + w, 0);
  for (const [t, w] of l) if ((r -= w) <= 0) return t;
  return l[0][0];
};

export interface Grob { x: number; y: number; kat: number; seed: number; kamien?: TypNagrobka; plyta?: TypPlyty }

/** Groby, których podstawa leży w prostokącie (z zapasem na płytę); `rodzajW` = rodzaj ziemi w px generatora. */
export function grobyW(X0: number, Y0: number, X1: number, Y1: number, rodzajW: (x: number, y: number) => Rodzaj | string | null): Grob[] {
  const { kwatera: K, odKraju, kolumna, rzad } = GROBY, out: Grob[] = [];
  const cm = (x: number, y: number) => rodzajW(Math.round(x), Math.round(y)) === 'cmentarz';
  for (let ky = Math.floor(Y0 / K); ky <= Math.floor(Y1 / K); ky++) for (let kx = Math.floor(X0 / K); kx <= Math.floor(X1 / K); kx++) {
    const sx = (kx + 0.5) * K, sy = (ky + 0.5) * K;
    // Sąsiednie kwatery mają różne kąty: −45°…+15° (przód zwrócony między południe a wschód, tak go widać z kamery).
    const kw = Math.floor(hash(kx, ky, 4501) * 5) - 3, kat = kw * KROK_KATA + (hash(kx, ky, 4502) - 0.5) * 0.12, c = Math.cos(kat), s = Math.sin(kat);
    const n = Math.ceil(K / rzad) + 1, m = Math.ceil(K / kolumna) + 1, faza = hash(kx, ky, 4503) * kolumna, zapuszczona = hash(kx, ky, 4504) < 0.3;
    for (let j = -n; j <= n; j++) for (let i = -m; i <= m; i++) {
      const id = (kx * 73 + i) | 0, jd = (ky * 71 + j) | 0;
      const u = i * kolumna + faza + (hash(id, jd, 4505) - 0.5) * 5, v = j * rzad + (hash(id, jd, 4506) - 0.5) * 8 + Math.sin(i * 0.8 + ky) * 2;
      const x = Math.round(sx + u * c - v * s), y = Math.round(sy + u * s + v * c);
      if (x < X0 || y < Y0 || x >= X1 || y >= Y1) continue;
      if (Math.abs(x - sx) > K / 2 - odKraju || y - sy < -K / 2 + odKraju - 4 || y - sy > K / 2 - odKraju - 13) continue; // między kwaterami biegną alejki
      if (hash(Math.floor(x / 44), Math.floor(y / 52), 4507) < GROBY.puste ? hash(id, jd, 4508) < 0.62 : hash(id, jd, 4508) > GROBY.zajete) continue;
      // Kamień poprzekręcany względem rzędu: zwykle zgodnie, co trzeci o krok w bok.
      const t = hash(id, jd, 4509), k = Math.max(-3, Math.min(1, kw + (t < 0.17 ? -1 : t > 0.83 ? 1 : 0))), kk = k * KROK_KATA, ck = Math.cos(kk), sk = Math.sin(kk);
      const na = (a: number, b: number) => cm(x + a * ck - b * sk, y + a * sk + b * ck);
      if (!na(-8, -4) || !na(8, -4) || !na(-8, 19) || !na(8, 19) || !na(0, 8)) continue;
      const los1 = hash(id, jd, 4510), seed = Math.floor(hash(id, jd, 4511) * 6);
      const rodzinny = hash(id, jd, 4512) < 0.035 && na(-16, 0) && na(16, 0);
      let kamien = los1 < GROBY.samaPlyta ? undefined : rodzinny ? 'n_rodzinny' as const : los(KAMIENIE, hash(id, jd, 4513));
      if (kamien && zapuszczona && hash(id, jd, 4514) < 0.4) kamien = (['n_zlamany', 'n_skos', 'n_bluszcz'] as const)[Math.floor(hash(id, jd, 4515) * 3)];
      let plyta = los1 > 1 - GROBY.samKamien ? undefined : los(PLYTY, hash(id, jd, 4516));
      if (plyta && zapuszczona && hash(id, jd, 4517) < 0.45) plyta = hash(id, jd, 4518) < 0.6 ? 'p_pekla' : 'p_zapadla';
      if (kamien === 'n_zlamany' && plyta === 'p_cala') plyta = 'p_pekla';
      out.push({ x, y, kat: k, seed, kamien, plyta });
    }
  }
  return out.sort((a, b) => a.y - b.y);
}
