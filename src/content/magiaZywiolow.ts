// ============================================================================
//  MAGIA ŻYWIOŁÓW – efekty lodu, prądu i ognia (worek na później, punkt 7; owner, 3 Dec 2026)
//
//  Działa na każde trafienie bohatera, które niesie żywioł `mroz` / `piorun` / `ogien`
//  (esencja wtarta w broń, moc przedmiotu, atak specjalny). Zwykły atak = lżejszy efekt, mocny = silniejszy.
//  Wszystkie czasy w ms – wartości STARTOWE do testów balansu, zmieniaj tylko tutaj.
// ============================================================================

import type { RodzajWroga } from './fabula';

export const MAGIA_ZYWIOLOW = {
  lod: {
    /** Zwykły: spowolnienie ruchu. */
    zwolnienieMs: 1500,
    /** Mnożnik prędkości ruchu podczas spowolnienia. */
    zwolnienieRuch: 0.45,
    /** Mocny: unieruchomienie (wróg dalej atakuje cele w zasięgu). */
    unieruchomienieMs: 1000,
  },
  prad: {
    /** Zwykły: spowolnienie ruchu i tempa ataków. */
    zwolnienieMs: 1000,
    zwolnienieRuch: 0.6,
    /** Mnożnik tempa ataku (zapowiedź i odpoczynek trwają dłużej: 1 / tempo). */
    zwolnienieAtaku: 0.55,
    /** Mocny: przerywa przygotowywany atak i ogłusza. */
    ogluszenieMs: 750,
  },
  ogien: {
    /** Czas podpalenia pierwszego celu: zwykły / mocny atak. */
    paliMs: 3000,
    paliMocnyMs: 4000,
    /** Ile celów łącznie może podpalić jedno trafienie (ze wszystkimi przeskokami). */
    celowZwykly: 2,
    celowMocny: 3,
    /** Po tylu ms od podpalenia płomień szuka kolejnego celu. */
    przeskokPoMs: 1000,
    /** Promień szukania kolejnego celu (w wysokościach bohatera, jak zasięgi ataków). */
    przeskokPromienW: 2.2,
    /** Każdy kolejny cel w łańcuchu pali się krócej: czas × to. */
    krocejNastepny: 0.65,
    /** Co ile ms pali się „tik” obrażeń. */
    tikMs: 500,
    /** Obrażenia jednego tiku jako część obrażeń trafienia, które podpaliło. */
    tikCzesc: 0.12,
    /** Drewniane stwory (driady, treefolki): obrażenia od podpalenia × to (na wierzch odporności z zywioly.ts). */
    drewnianeMnoznik: 1.6,
  },
  /** Po mocnym lodzie albo mocnym prądzie: tyle ms ochrony przed kolejnym mocnym efektem OBU żywiołów
   *  (w tym czasie mocny atak daje tylko zwykły efekt) – żeby nie blokować wroga w nieskończoność. */
  ochronaMs: 2500,
};

/** Nie zapalają się i nie przekazują płomienia (od ognia dostają tylko trochę – ODPORNOSCI w zywioly.ts). */
export const NIEPALNE: readonly RodzajWroga[] = ['szkielet'];
/** Palą się mocniej (te same limity przeskoków). */
export const DREWNIANE: readonly RodzajWroga[] = ['driada'];
