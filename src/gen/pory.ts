// Generator świata Exp-lore – pory roku na ziemi (właściciel 28.11.2026): trawa, łąki, parki i runo
// wiosną świeżo zielone, jesienią żółknące, zimą (bez śniegu) przyschnięte, szarobure. Pola mają własny miesiąc (pola.ts).

import { hex, mieszaj, skladowe, type Obraz } from './wspolne';
import type { Rodzaj } from './podloze';

export type PoraZiemi = 'wiosna' | 'lato' | 'jesien' | 'zima';

/** Ku jakiemu kolorowi i jak mocno przesuwa się zieleń w danej porze. */
const ODCIEN: Record<PoraZiemi, [number, number] | null> = {
  wiosna: [hex('#8fd052'), 0.14],
  lato: null,
  jesien: [hex('#b09a3c'), 0.4],
  zima: [hex('#8a8466'), 0.62],
};

/** Na jakim podłożu i jak mocno (las iglasty i bagno słabiej, bo ściółka i trzcina). */
const NA_PODLOZU: Partial<Record<Rodzaj, number>> = {
  trawa: 1, laka: 1, park: 1, cmentarz: 1, trakt: 0.7, zarosla: 1, las_lisciasty: 1, mokradlo: 0.6, las_iglasty: 0.5,
};

/** Przebarwia zielone piksele (trawę, kępy, runo) kawałka ziemi według pory roku. */
export function poraNaZiemi(o: Obraz, x0: number, y0: number, rodzajW: (x: number, y: number) => Rodzaj | null, pora: PoraZiemi) {
  const od = ODCIEN[pora];
  if (!od) return;
  const [cel, moc] = od;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const k = j * o.w + i, c = o.px[k];
    if (!(c >>> 24)) continue;
    const r = rodzajW(x0 + i, y0 + j);
    const m = r ? NA_PODLOZU[r] : undefined;
    if (!m) continue;
    const [R, G, B] = skladowe(c);
    // Tylko zieleń (ścieżki, kamienie, groby i woda zostają); zimą też kolorowe kwiatki w trawie (przekwitły).
    const zielen = G >= R + 6 && G >= B;
    if (!zielen && !(pora === 'zima' && Math.max(R, G, B) - Math.min(R, G, B) > 60)) continue;
    // jasne zachowują jasność (przesuwamy barwę, nie gasimy faktury)
    const t = moc * m;
    const nowy = mieszaj(c, cel, t);
    const [r2, g2, b2] = skladowe(nowy), L0 = R + G + B, L1 = r2 + g2 + b2 || 1, f = Math.min(1.25, L0 / L1);
    o.px[k] = ((c >>> 24) << 24 | Math.min(255, b2 * f) << 16 | Math.min(255, g2 * f) << 8 | Math.min(255, r2 * f)) >>> 0;
  }
}
