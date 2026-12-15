// Przejęte budynki (właściciel, 6 Dec 2026): codziennie kilka większych budynków w każdym mieście zajmują chochliki
// albo bandyci (w przyszłości ktoś jeszcze). Są mroczniejsze: wybite albo zabite deskami okna, sadza, dziury w dachu,
// brud i śmieci dookoła, dym. Wejście jak do lochu: wnętrze z obrysu OSM (src/loch/dom.ts, content/lochy.ts DOM).

/** Kto zajął budynek. Nowy okupant = nowy wpis w FRAKCJE (+ jego wygląd w gen/przejete.ts). */
export type Frakcja = 'chochliki' | 'bandyci' | 'krasnoludy' | 'rabusie' | 'kajmany';

/** Litera frakcji w id lochu domu (src/loch/mapa.ts). */
export const LITERA_FRAKCJI: Record<Frakcja, string> = { chochliki: 'c', bandyci: 'b', krasnoludy: 'k', rabusie: 'r', kajmany: 'a' };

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
  // Krasnoludy (forty, etap 6): tylko dom rady i mur fortu – nigdy nie zajmują zwykłych domów (waga 0).
  krasnoludy: { waga: 0, nazwa: { pl: 'krasnoludy', en: 'dwarves' }, deski: 0, zar: 0.5, ton: '#3a2a1a', dym: 0x6a5a4a },
  // Parowi Rabusie z Doliny (forty Ameryki Pn.): też tylko dom rady i mur.
  kajmany: { waga: 0, nazwa: { pl: 'kajmany', en: 'caimans' }, deski: 0.2, zar: 0, ton: '#1e2a1a', dym: 0x4a5a44 },
  rabusie: { waga: 0, nazwa: { pl: 'rabusie z Doliny', en: 'valley robbers' }, deski: 0.4, zar: 0.2, ton: '#2a1e18', dym: 0x5a524a },
};

export const PRZEJETE = {
  /** Kandydaci: obrys od…do m² (właściciel: „resztę losuj” – każdy dom, bez szop; ogromne scalone kwartały pomijamy). */
  minM2: 50,
  maksM2: 9000,
  /** Kratka losowania: w każdej kratce co najwyżej jeden zajęty budynek. */
  kratkaM: 1000,
  /** Zajęty budynek stoi co najmniej tyle od brzegu kratki – więc dwa zajęte dzieli ≥ 2× tyle. */
  odBrzeguM: 150,
  /**
   * Szansa kratki = min(maks, K × kandydaci kratki / kandydaci w 3×3 kratkach wokół): miasteczko razem ok. 1 (czasem 2),
   * duże miasto ok. jednego na każde 3×3 km zabudowy (właściciel: „max kilkanaście w mieście, w małych miasteczkach 1 może 2”).
   */
  K: 0.8,
  maks: 0.75,
  /** Miasteczko (okolica poniżej tylu kandydatów) dostaje więcej: zwykle 1, czasem 2. */
  miasteczkoDo: 400,
  miasteczko: 1.2,
  /** Wieś też (właściciel: „w Jastkowie, jeśli jest 100 domów, to jeden może być zajęty”); przysiółek nie: okolica musi
   * mieć tylu kandydatów, a sama kratka co najmniej tylu. */
  okolicaOd: 25,
  kratkaOd: 6,
  /**
   * Zakazane (właściciel: „z OSM bierz tylko zakazane typy jak szpital itd.”): budynki miejsc tych rodzajów i ich teren –
   * każdy budynek, którego środek leży bliżej niż tyle metrów od drzwi takiego miejsca (szpital to zwykle kilka budynków).
   */
  zakazaneWokol: { hospital: 140, school: 70, university: 90, police: 50, church: 45 } as Record<string, number>,
  /** Zakazane po nazwie budynku z OSM. */
  zakazanaNazwa: /szpital|klinik|przychodn|hospital|clinic|szkoł|szkol|przedszkol|liceum|technikum|gimnazj|school|kindergarten|uniwersyt|politechn|akademi|universit|college|kości|kosciol|cerkie|cerkw|kaplic|klasztor|synagog|meczet|church|chapel|monaster|mosque|policj|komend|police|wojsk|jednostka|koszar|military|barracks|muzeum|museum|pomnik|memorial/i,
  /** Ile brudu wokół budynku (px generatora od ściany). */
  brudPx: 22,
};
