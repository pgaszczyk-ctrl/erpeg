// Przejęte budynki (właściciel, 6 Dec 2026): codziennie kilka większych budynków w każdym mieście zajmują chochliki
// albo bandyci (w przyszłości ktoś jeszcze). Są mroczniejsze: wybite albo zabite deskami okna, sadza, dziury w dachu,
// brud i śmieci dookoła, dym. Na razie tylko wygląd – wejście jak do podziemi (schody w dół i w górę) przyjdzie później.

/** Kto zajął budynek. Nowy okupant = nowy wpis w FRAKCJE (+ jego wygląd w gen/przejete.ts). */
export type Frakcja = 'chochliki' | 'bandyci';

export interface OpisFrakcji {
  /** Udział wśród zajętych budynków (wagi, nie muszą się sumować do 1). */
  waga: number;
  nazwa: { pl: string; en: string };
  /** Okna zabite deskami zamiast wybitych (udział okien). */
  deski: number;
  /** W części wybitych okien tli się ciepłe światło (chochliki grzeją się przy ukradzionym metalu). */
  zar: number;
  /** Ciemny odcień, w który wpada cały budynek (mieszany z jego kolorami). */
  ton: string;
  /** Kolor dymu nad dachem. */
  dym: number;
}

export const FRAKCJE: Record<Frakcja, OpisFrakcji> = {
  chochliki: { waga: 1, nazwa: { pl: 'chochliki', en: 'imps' }, deski: 0.15, zar: 0.35, ton: '#2a1a20', dym: 0x3a3034 },
  bandyci: { waga: 1, nazwa: { pl: 'bandyci', en: 'bandits' }, deski: 0.55, zar: 0, ton: '#1e1c1a', dym: 0x4a4744 },
};

export const PRZEJETE = {
  /** Kandydaci: obrys od…do m² (większe budynki; ogromne scalone kwartały pomijamy). */
  minM2: 400,
  maksM2: 9000,
  /** Kratka losowania: w każdej kratce co najwyżej jeden zajęty budynek. */
  kratkaM: 1000,
  /** Zajęty budynek stoi co najmniej tyle od brzegu kratki – więc dwa zajęte dzieli ≥ 2× tyle. */
  odBrzeguM: 150,
  /**
   * Szansa kratki = min(maks, K × kandydaci kratki / kandydaci w 3×3 kratkach wokół): miasteczko razem ok. 1 (czasem 2),
   * duże miasto ok. jednego na każde 3×3 km zabudowy (właściciel: „max kilkanaście w mieście, w małych miasteczkach 1 może 2”).
   */
  K: 0.85,
  maks: 0.75,
  /** Miasteczko (okolica poniżej tylu kandydatów) dostaje więcej: zwykle 1, czasem 2. */
  miasteczkoDo: 400,
  miasteczko: 1.5,
  /** Wieś się nie liczy: okolica musi mieć tylu kandydatów, a sama kratka co najmniej tylu. */
  okolicaOd: 60,
  kratkaOd: 8,
  /** Ile brudu wokół budynku (px generatora od ściany). */
  brudPx: 22,
};
