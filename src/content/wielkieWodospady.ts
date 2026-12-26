import STOPY from './wielkieWodospady.json';
import { bokWodospadu, wysuniecie, type OpisWodospadu, type SkalaWodospadu, type ZielenWodospadu } from '../gen/wodospad';

// ============================================================================
//  WIELKIE WODOSPADY – cuda świata (cudaSwiata.ts, rodzaj 'wodospad') narysowane jako skalna ściana ze spadającą wodą
//  (właściciel, 24.12.2026: „ma być wielki”). Zwykłe wodospady z mapy zostają małe (map/Wodospady.ts).
//
//  Wysokość na ekranie rośnie z pierwiastkiem prawdziwej: Salto Ángel ma ok. 28 postaci wysokości, Niagara 6.
//  `stopa` = punkt pod wodą, znaleziony na prawdziwej mapie gry: najbliżej prawdziwego wodospadu, ale tam, gdzie bohater
//  dojdzie i zobaczy ścianę od południa (node scripts/tests/wielkie-wodospady.mjs; po zmianie listy uruchomić z SZUKAJ=1).
// ============================================================================

interface Wielki {
  /** Prawdziwa wysokość i szerokość (m). */
  m: number; szer: number;
  skala: SkalaWodospadu; zielen: ZielenWodospadu;
  progi?: number[]; strugi?: number;
}
export const WIELKIE_WODOSPADY: Record<string, Wielki> = {
  angel: { m: 979, szer: 12, skala: 'tepui', zielen: 'dzungla', progi: [0.83] },
  tugela: { m: 948, szer: 8, skala: 'granit', zielen: 'trawa', progi: [0.36, 0.55, 0.74, 0.88] },
  iguazu: { m: 82, szer: 210, skala: 'bazalt', zielen: 'dzungla', progi: [0.5], strugi: 9 },
  wiktoria: { m: 108, szer: 210, skala: 'bazalt', zielen: 'dzungla', strugi: 5 },
  niagara: { m: 57, szer: 200, skala: 'granit', zielen: 'trawa' },
  kaieteur: { m: 226, szer: 40, skala: 'tepui', zielen: 'dzungla' },
  gullfoss: { m: 32, szer: 70, skala: 'bazalt', zielen: 'trawa', progi: [0.35] },
  seljalandsfoss: { m: 60, szer: 9, skala: 'bazalt', zielen: 'trawa' },
  skogafoss: { m: 60, szer: 25, skala: 'bazalt', zielen: 'trawa' },
  dettifoss: { m: 44, szer: 90, skala: 'bazalt', zielen: 'brak' },
  yosemite: { m: 739, szer: 10, skala: 'granit', zielen: 'las', progi: [0.59, 0.87] },
  multnomah: { m: 189, szer: 8, skala: 'bazalt', zielen: 'las', progi: [0.86] },
  jogfalls: { m: 253, szer: 70, skala: 'granit', zielen: 'dzungla', strugi: 4 },
  nohkalikai: { m: 340, szer: 14, skala: 'czerwona', zielen: 'dzungla' },
  bangioc: { m: 30, szer: 120, skala: 'wapien', zielen: 'dzungla', progi: [0.35, 0.68], strugi: 6 },
  huangguoshu: { m: 78, szer: 80, skala: 'wapien', zielen: 'dzungla' },
  nachi: { m: 133, szer: 13, skala: 'granit', zielen: 'las' },
  sutherland: { m: 580, szer: 11, skala: 'granit', zielen: 'las', progi: [0.42, 0.85] },
  wallaman: { m: 268, szer: 15, skala: 'czerwona', zielen: 'dzungla' },
  murchison: { m: 43, szer: 10, skala: 'granit', zielen: 'trawa', progi: [0.5] },
  tisissat: { m: 42, szer: 130, skala: 'bazalt', zielen: 'trawa', strugi: 4 },
  ouzoud: { m: 110, szer: 24, skala: 'czerwona', zielen: 'trawa', progi: [0.55], strugi: 3 },
  ren: { m: 23, szer: 150, skala: 'wapien', zielen: 'las', progi: [0.5], strugi: 3 },
  staubbach: { m: 297, szer: 7, skala: 'wapien', zielen: 'las' },
  krimml: { m: 380, szer: 16, skala: 'granit', zielen: 'las', progi: [0.37, 0.63] },
  gavarnie: { m: 422, szer: 9, skala: 'wapien', zielen: 'brak', progi: [0.33] },
  voringsfossen: { m: 182, szer: 14, skala: 'granit', zielen: 'las' },
  plitwice: { m: 78, szer: 60, skala: 'wapien', zielen: 'las', progi: [0.4, 0.75], strugi: 6 },
  siklawa: { m: 70, szer: 14, skala: 'granit', zielen: 'trawa', progi: [0.45] },
  kamienczyk: { m: 27, szer: 8, skala: 'granit', zielen: 'las', progi: [0.33, 0.66] },
};

/** Wysokość bohatera w px generatora (skala.ts W × GEN_DOTS); stała, żeby `stopa` pasowała do rysunku na każdym urządzeniu. */
const BOHATER = 27;
/** Ile postaci wysokości ma wodospad o wysokości m metrów. */
export const postaciWysokosci = (m: number) => Math.max(4.5, 0.9 * Math.sqrt(m));

export function opisRysunku(id: string): OpisWodospadu {
  const w = WIELKIE_WODOSPADY[id];
  let seed = 7;
  for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) % 100003;
  return { h: Math.round(postaciWysokosci(w.m) * BOHATER), w: Math.round(Math.max(10, w.szer * 1.92) * 2), skala: w.skala, zielen: w.zielen, progi: w.progi, strugi: w.strugi, seed };
}

/** Punkt pod wodą: [lat, lon] albo brak, gdy na mapie nie ma dla niego miejsca. */
export const stopaWodospadu = (id: string): [number, number] | undefined => (STOPY as unknown as Record<string, [number, number]>)[id];

/** Szerokość całej ściany (px mapy) i zatoki przed nią, w której nie rosną drzewa. */
export function wymiaryWodospadu(id: string) {
  const o = opisRysunku(id), szer = (o.w * 1.35 + bokWodospadu(o) * 2) / 2;
  const rx = Math.max(Math.min(28, 12 + o.h / 24), Math.min(90, o.w / 2 * 0.62)), ry = Math.max(8, Math.min(20, rx * 0.5));
  return { szer, wys: o.h / 2, rx, ry, woda: o.w / 2, przodem: ry * 2 + 34, /** Wysunięcie boków ściany ku patrzącemu w odległości `od` px mapy od środka wody. */
    kraw: (od: number) => wysuniecie(o, od * 2) / 2 };
}
