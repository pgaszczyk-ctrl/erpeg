import type { RodzajWroga } from '../../content/fabula';
import type { Zywiol } from '../../content/zywioly';

export type Ranga = 1 | 2 | 3 | 4 | 5;
export type GatunekGrupy = 'glut' | 'bandyta' | 'kopacz' | 'wilk' | 'szczur';

// Próby B19, stałe dla wszystkich zestawów. HP przed trudnością i lokalnymi modyfikatorami. Na I
// (także po odwrocie z II) życie pochodzi wprost z ENEMY_KINDS.
// IV i V bije wyraźnie mocniej niż III (właściciel, 25.12.2026). Te same liczby ma serwer drużyn: docs/sql/glebokosc_157.sql.
export const RANGI = {
  1: { hp: null, cios: 1,    tempo: 1,    odpoczynek: 1,    opor: 0,     drugiOpor: 0 },
  2: { hp: 40,   cios: 1.18, tempo: 1.04, odpoczynek: 0.96, opor: 0,     drugiOpor: 0 },
  3: { hp: 74,   cios: 1.45, tempo: 1.09, odpoczynek: 0.90, opor: 1 / 3, drugiOpor: 0 },
  4: { hp: 100,  cios: 1.70, tempo: 1.14, odpoczynek: 0.84, opor: 3 / 4, drugiOpor: 1 / 4 },
  5: { hp: 150,  cios: 1.95, tempo: 1.18, odpoczynek: 0.80, opor: 1,     drugiOpor: 1 / 3 },
} as const;

// Promień wejścia od środka miejsca. Pościg ogranicza też teren i bezpieczne
// strefy. Współczynniki nie przyspieszają zapowiedzi ciosów ani pocisków.
export const ROLE = {
  bazowa:      { hp: 1,    cios: 1,    tempo: 1,    wejscieM: 10, poscigM: 26 },
  psotnik:     { hp: 1.2,  cios: 1,    tempo: 1,    wejscieM:  9, poscigM: 19 },
  miotacz:     { hp: 0.85, cios: 1.15, tempo: 1,    wejscieM: 17, poscigM: 19 },
  dobosz:      { hp: 2,    cios: 1.8,  tempo: 0.95, wejscieM: 15, poscigM: 17 },
  tarczownik:  { hp: 1.3,  cios: 1,    tempo: 0.85, wejscieM:  9, poscigM: 18 },
  kusznik:     { hp: 0.85, cios: 1.2,  tempo: 0.9,  wejscieM: 17, poscigM: 19 },
  nozownik:    { hp: 0.9,  cios: 1.05, tempo: 1.15, wejscieM: 12, poscigM: 26 },
  osilek:      { hp: 1.2,  cios: 1.35, tempo: 0.85, wejscieM: 10, poscigM: 18 },
  wynurzenie:  { hp: 0.9,  cios: 1,    tempo: 1,    wejscieM: 15, poscigM: 22 },
  szarza:      { hp: 1,    cios: 1.2,  tempo: 1,    wejscieM: 10, poscigM: 24 },
  skalny:      { hp: 1.35, cios: 1.15, tempo: 0.85, wejscieM:  9, poscigM: 16 },
  nagonka:     { hp: 1.1,  cios: 1,    tempo: 1,    wejscieM:  9, poscigM: 22 },
  flanka:      { hp: 0.9,  cios: 1,    tempo: 1.12, wejscieM: 13, poscigM: 26 },
  skok:        { hp: 0.7,  cios: 0.95, tempo: 1,    wejscieM: 15, poscigM: 24 },
  dowodca:     { hp: 1.53, cios: 1.1,  tempo: 1,    wejscieM: 12, poscigM: 21 },
} as const;

export type Rola = keyof typeof ROLE;
type Miejsce = Rola | readonly [Rola, Rola];

interface Rodzina {
  lider: RodzajWroga;
  kontra: Zywiol;
  opory: readonly [Zywiol, Zywiol, Zywiol];
  warta?: { hp: Partial<Record<Ranga, number>>; dobosz: Partial<Record<Ranga, number>> };
  sklad: Record<Exclude<Ranga, 1>, readonly Miejsce[]>;
}

// I pochodzi z mapy. Od II pierwsze miejsce to główny cel, w V czempion.
// Para w jednym miejscu oznacza dwa zamienne warianty, po jednym na spotkanie.
const wataha: Rodzina['sklad'] = {
  2: ['nagonka', 'flanka', 'nagonka', ['flanka', 'nagonka']],
  3: ['skok', 'nagonka', 'flanka', 'flanka', ['skok', 'nagonka']],
  4: ['skok', 'nagonka', 'flanka', 'skok', 'flanka', ['nagonka', 'skok']],
  5: ['dowodca', 'skok', 'flanka', 'skok', 'flanka', ['nagonka', 'skok']],
};

export const RODZINY: Record<GatunekGrupy, Rodzina> = {
  glut: {
    lider: 'wielki_glut', kontra: 'mroz', opory: ['ogien', 'fizyczny', 'magia'],
    // HP podąża za rangą. Po odwrocie role i kolejność ocalałych pozostają z oryginalnej fali.
    warta: { hp: { 3: 94, 4: 127, 5: 160 }, dobosz: { 3: 0, 4: 1, 5: 1 } },
    sklad: {
      2: ['psotnik', 'miotacz', 'psotnik', ['miotacz', 'psotnik']],
      3: ['dobosz', 'psotnik', 'flanka', 'miotacz', ['psotnik', 'miotacz']],
      4: ['psotnik', 'dobosz', 'flanka', 'miotacz', 'psotnik', ['flanka', 'miotacz']],
      5: ['dowodca', 'dobosz', 'dobosz', 'flanka', 'psotnik', ['psotnik', 'miotacz']],
    },
  },
  bandyta: {
    lider: 'herszt', kontra: 'piorun', opory: ['fizyczny', 'ogien', 'magia'],
    sklad: {
      2: ['tarczownik', 'kusznik', 'tarczownik', ['kusznik', 'tarczownik']],
      3: ['tarczownik', 'kusznik', 'nozownik', 'tarczownik', ['nozownik', 'kusznik']],
      4: ['osilek', 'tarczownik', 'nozownik', 'kusznik', 'tarczownik', ['nozownik', 'kusznik']],
      5: ['dowodca', 'tarczownik', 'nozownik', 'kusznik', 'osilek', ['tarczownik', 'kusznik']],
    },
  },
  kopacz: {
    lider: 'stary_kopacz', kontra: 'swiatlo', opory: ['fizyczny', 'piorun', 'mroz'],
    sklad: {
      2: ['wynurzenie', 'szarza', 'wynurzenie', ['szarza', 'wynurzenie']],
      3: ['skalny', 'wynurzenie', 'flanka', 'szarza', ['wynurzenie', 'szarza']],
      4: ['skalny', 'wynurzenie', 'flanka', 'szarza', 'skalny', ['szarza', 'wynurzenie']],
      5: ['dowodca', 'wynurzenie', 'flanka', 'szarza', 'skalny', ['wynurzenie', 'skalny']],
    },
  },
  wilk: { lider: 'warg', kontra: 'ogien', opory: ['mroz', 'fizyczny', 'piorun'], sklad: {
    ...wataha,
    // Silniejsze ugryzienia od szczurów. Lżejszy skoczek daje czas na reakcję.
    2: ['skok', 'skok', 'nagonka', ['nagonka', 'skok']],
    4: ['skok', 'skok', 'flanka', 'skok', 'flanka', ['nagonka', 'skok']],
  } },
  szczur: { lider: 'szczurzy_krol', kontra: 'mroz', opory: ['swiatlo', 'fizyczny', 'magia'], sklad: wataha },
};

/** Także dla czempiona. Inne rodziny i samodzielny strażnik kampanii mają własny balans. */
export function bazaHpFali(kind: RodzajWroga, ranga: Ranga) {
  const hp = kind === 'glut' || kind === RODZINY.glut.lider ? RODZINY.glut.warta?.hp[ranga] : undefined;
  return hp ?? RANGI[ranga].hp;
}

/** Od trzech gwiazdek jeden dobosz tłumi zwykłe ciosy. Drugi opór nigdy nie odbiera kontry mrozem. */
export function oporWarty(fala: Ranga, ranga: Ranga, i: number, drugi: boolean, typ: number): Zywiol | undefined {
  const dobosz = RODZINY.glut.warta?.dobosz[fala];
  if (ranga < 3 || dobosz == null) return;
  if (i === dobosz) return 'fizyczny';
  if (i === 0 && drugi) return typ < .5 ? 'ogien' : 'magia';
}
