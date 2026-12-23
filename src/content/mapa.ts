// ============================================================================
//  EKRAN MAPY (🗺 albo M): przybliżenia i co na którym widać.
// ============================================================================

/**
 * Przybliżenia od najbliższego (przebudowa mapy, właściciel, 23.12.2026: „każdy poziom jest nieczytelny”): trzy
 * poziomy, a na każdym tylko to, co znamy – odwiedzone miejsca i to, co przepisano z cudzej mapy. `km` = połowa
 * krótszego boku widoku.
 *  - dzielnica: mapa gry; `ulice` = najmniejsza waga ulicy z podpisem (3 = większe i deptaki);
 *  - okolica, świat: z ogólnych kafli mapy świata, tak samo dla każdego miejsca na Ziemi; `nazwy` = o ile
 *    dokładniejsze kafle dają nazwy, `odkrywaKm` / `odkrywaPx` = ile widać wokół znanego miejsca (km, najmniej px).
 */
export type PoziomMapy = {
  id: 'dzielnica' | 'okolica' | 'swiat';
  nazwa: { pl: string; en: string };
  km: number;
  ulice?: number;
  nazwy?: number;
  odkrywaKm?: number;
  odkrywaPx?: number;
};
export const SKALE_MAPY: PoziomMapy[] = [
  { id: 'dzielnica', nazwa: { pl: 'Dzielnica', en: 'District' }, km: 0.9, ulice: 3 },
  { id: 'okolica', nazwa: { pl: 'Okolica', en: 'Region' }, km: 60, nazwy: 1, odkrywaKm: 5, odkrywaPx: 20 },
  { id: 'swiat', nazwa: { pl: 'Świat', en: 'World' }, km: 400, nazwy: 1, odkrywaKm: 20, odkrywaPx: 26 },
];

/**
 * Widok „Świat” (właściciel, 13.10.2026: „ma się centrować na fragment mapy, w którym jesteśmy i który znamy”):
 * tyle, by zmieścić wszystko, co znamy (najmniej `minKm`, najwyżej `maksKm`), ze środkiem na bohaterze.
 * Poznany teren pokazujemy orientacyjnie – z kratek tej wielkości, nie dokładną trasą.
 */
export const KRAJ_WIDOK = { minKm: 400, maksKm: 6000, zapas: 1.25 };
export const POZNANE_KRATKA_KM = { okolica: 2, swiat: 8 };

/** Własne miejsca gracza (gwiazdki, stawiane dotknięciem mapy; zapis postaci: `wlasneMiejsca`). */
export const WLASNE_MIEJSCA = { maks: 100, nazwaZnakow: 32 };

/**
 * Pieszo między mapą Lublina a mapą świata (zgłoszenia 45, 47, 48, 50): kto dojdzie do Lublina z innego
 * miasta, wchodzi na prawdziwą mapę Lublina (bruk, zadania, stałe postacie), gdy jest `wejscieM` za jej
 * granicą; kto pcha się przez granicę Lublina na zewnątrz (punkt `wyjscieM` przed nim jest poza nią),
 * po `wyjscieS` sekundach wychodzi na mapę świata.
 */
export const GRANICA = { wejscieM: 80, wyjscieM: 15, wyjscieS: 1 };

/**
 * HUD, plakietka w prawym górnym rogu (spec. „nowy HUD”, 5.10.2026): druga linia mówi, gdzie jesteśmy.
 * Konkretne miejsce (ulica) tylko po rozmowie z kimś – ważne do `wiedzaM` od miejsca rozmowy;
 * inaczej „w mieście / za miastem · gdzieś na północy” od środka miejscowości.
 * Promienie „w mieście” (metry): Lublin, wsie i miasteczka z mapy Lublina, duże miasta z mapy świata, mapy stacji.
 */
/**
 * Mapy świata (zgłoszenie 67): nazwę miejscowości gra sprawdza dopiero, gdy bohater zagada przechodnia.
 * Pamięta ją, dopóki jest w jej granicach albo `pamietajM` od miejsca pytania; na odpowiedź czeka najwyżej `czekajMs`.
 */
export const MIEJSCOWOSC = { pamietajM: 2500, czekajMs: 3000 };

export const MIEJSCE_HUD = {
  wiedzaM: 300, lublinM: 5500, wsM: 900, miastoM: 4000, miasteczkoM: 1000, centrum: 0.15,
  /** Miejscowości z mapy Lublina, które są miastami (reszta to wsie: „we wsi / za wsią”). */
  miasta: ['Nałęczów'],
};

/**
 * MAPA PODRÓŻNIKA (właściciel, 13.10.2026): to nie przedmiot – u woźnicy/konduktora, kapitana portu albo
 * w bibliotece płacisz `cena` („No tak, nowe miejsce. Przepisz sobie z mojej mapy, co gdzie jest”) i na twojej
 * mapie zostają na zawsze ikonki najwyżej `maksIkon` dworców kolejowych, autobusowych i portów do `promienKm`
 * od tego miejsca (najbliższy każdego rodzaju, reszta rozrzucona). W innych stronach przepisuje się od nowa.
 * Dotknięcie ikonki → „Prowadź” = strzałka do tego miejsca (nie liczy się do limitu zadań).
 * Dane dworców doczytywane tylko dla posiadaczy mapy (src/huby.ts).
 */
export const MAPA_PODROZNIKA = {
  cena: 300,
  promienKm: 50,
  /** Znowu przepisać można, gdy bohater jest dalej niż ta część promienia od miejsca każdego przepisania. */
  nowaOd: 0.6,
  /** Ile miejsc z jednej mapy (właściciel: „max 6, najlepiej oddalonych od siebie, przynajmniej 1 z każdego rodzaju”). */
  maksIkon: 6,
  /** Doszedłeś do celu, gdy jesteś tyle metrów od niego. */
  doszedlM: 60,
  /** Cel z drzwiami (sklep, szpital…): dopiero tak blisko drzwi. */
  doDrzwiM: 28,
  kolor: '#ffffff',
};
