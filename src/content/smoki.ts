// ============================================================================
//  SMOKI – gatunki i ich ataki (zadanie „smoki_gatunki_ataki” z czatu 🎨 Grafika, decyzje właściciela 7.10.2026).
//  Smok to wpis w danych: gatunek + lista ataków z wagami. Atak to moduł (objects/SmokAI.ts).
//  Wszystkie liczby (zasięgi, obrażenia, czasy) są tu, w jednej tabeli – wartości startowe do strojenia na teście.
//  W = wzrost bohaterki w punktach mapy (zasięgi podane w jej wzrostach).
//  Obrażenia: ułamek pełnego zdrowia gracza (0,08 = 8 %), mnożone przez trudność (TRUDNOSC_SMOKOW).
// ============================================================================

export type AtakSmoka = 'ugryzienie' | 'ogien' | 'kwas' | 'dym' | 'lot';
export type GatunekId = 'lesny' | 'ognisty' | 'kwasowy' | 'trujacy' | 'gorski' | 'cien';

export interface Gatunek {
  nazwa: string;
  /** Zabarwienie zaślepki (do czasu rysunków grafika, zamówienia 15/15b). */
  kolor: number;
  /** Punkty życia (jak u innych wrogów, nie rosną z poziomem bohaterki). */
  zycie: number;
  /** Chód (px/s przy prędkości gracza 60 – skalowane jak u wrogów) i promień, w którym zauważa gracza (w W). */
  predkosc: number;
  wykrycie: number;
  /** Ataki specjalne z wagami (ugryzienie ma każdy). */
  ataki: Partial<Record<Exclude<AtakSmoka, 'ugryzienie'>, number>>;
  /** Fazy (boss „Cień smoka”): od jakiej części życia (1 → 0) dochodzą ataki. */
  fazy?: { odZycia: number; ataki: Partial<Record<Exclude<AtakSmoka, 'ugryzienie'>, number>> }[];
  /** Odporny na swój żywioł (na przyszłość: esencje i magia). */
  odporny?: 'ogien' | 'kwas' | 'trucizna';
  lup: { luska: [number, number]; zloto: [number, number]; exp: number };
  /** Wielkość względem zwykłego smoka-zaślepki. */
  skala: number;
}

export const GATUNKI_SMOKOW: Record<GatunekId, Gatunek> = {
  lesny: { nazwa: 'Smok leśny', kolor: 0x7fbf6a, zycie: 120, predkosc: 18, wykrycie: 6, ataki: {}, lup: { luska: [1, 2], zloto: [10, 25], exp: 60 }, skala: 0.9 },
  kwasowy: { nazwa: 'Smok kwasowy', kolor: 0xc8e04a, zycie: 200, predkosc: 16, wykrycie: 7, ataki: { kwas: 1 }, odporny: 'kwas', lup: { luska: [2, 3], zloto: [20, 40], exp: 100 }, skala: 1 },
  trujacy: { nazwa: 'Smok trujący', kolor: 0x9a86b0, zycie: 200, predkosc: 16, wykrycie: 7, ataki: { dym: 1 }, odporny: 'trucizna', lup: { luska: [2, 3], zloto: [20, 40], exp: 100 }, skala: 1 },
  ognisty: { nazwa: 'Smok ognisty', kolor: 0xff8a5a, zycie: 300, predkosc: 17, wykrycie: 8, ataki: { ogien: 1 }, odporny: 'ogien', lup: { luska: [3, 4], zloto: [30, 60], exp: 150 }, skala: 1.1 },
  gorski: { nazwa: 'Smok górski', kolor: 0x8fa8c8, zycie: 300, predkosc: 15, wykrycie: 9, ataki: { lot: 1 }, lup: { luska: [3, 4], zloto: [30, 60], exp: 150 }, skala: 1.15 },
  // Boss z historii (Mag Albrecht): ataki dochodzą w fazach (właściciel 7.10: „ataki w fazach”). Życie liczy historia (SMOK_CIOSOW).
  cien: {
    nazwa: 'Cień smoka', kolor: 0xffffff, zycie: 0, predkosc: 15, wykrycie: 10, ataki: { ogien: 1 },
    fazy: [{ odZycia: 0.66, ataki: { ogien: 1, kwas: 1, dym: 1 } }, { odZycia: 0.33, ataki: { ogien: 1, kwas: 1, dym: 1, lot: 2 } }],
    lup: { luska: [5, 5], zloto: [0, 0], exp: 0 }, skala: 1,
  },
};

/** Ataki: telegraf (pozy, ms), część czynna, odnowienie (ms), obszar (w W), obrażenia (ułamek zdrowia). */
/** Najkrótszy odstęp między dwoma atakami specjalnymi (ms), żeby dało się złapać oddech. */
export const PRZERWA_MIEDZY_ATAKAMI = 2500;

export const ATAKI_SMOKA = {
  ugryzienie: { zasieg: 1.2, telegraf: 400, odnowienie: 1500, obrazenia: 0.08 },
  ogien: { telegraf: 600, czas: 1200, dlugosc: 4, szerokosc: 2.5, tik: 300, obrazenia: 0.03, odnowienie: 7000, zasieg: 4.5,
    /** Podpalenie po wyjściu ze stożka: ms i obrażenia na tik. */
    podpalenie: { ms: 2000, tik: 500, obrazenia: 0.01 }, plamaMs: 30000 },
  kwas: { telegraf: 500, kul: 1, predkosc: 60, lot: 6, obrazenia: 0.06, odnowienie: 6000, zasieg: 7,
    oparzenie: { ms: 3000, tik: 500, obrazenia: 0.01 }, kaluza: { promien: 1.2, ms: 6000, tik: 500, obrazenia: 0.02 } },
  dym: { telegraf: 800, promien: 3.5, rosnie: 1000, trwa: 6000, rzednie: 800, tik: 500, obrazenia: 0.02, spowolnienie: 0.8, poWyjsciu: 4000, odnowienie: 12000, zasieg: 3 },
  lot: { start: 600, migniecia: 3, odstep: 700, rozrzut: 2, blokadaOd: 2, upadek: 300, promien: 2.5, obrazenia: 0.25, oszolomienie: 1500, odnowienie: 25000, zasieg: 12,
    trzesienie: { ms: 600, px: 6 }, peknieciaMs: 20000 },
};

/** Trudność (Dziecięcy, Młody, Średni, Wysoki, Hardkor): obrażenia ×, czas telegrafu ×, kule kwasu. */
export const TRUDNOSC_SMOKOW = {
  obrazenia: [0.5, 0.75, 1, 1.2, 1.2],
  telegraf: [1.5, 1.25, 1, 0.85, 1],
  kulKwasu: [1, 1, 2, 2, 2],
  /** Dziecięcy: dłuższe mignięcia cienia przed upadkiem. */
  odstepLotu: [1000, 850, 700, 700, 700],
};

/** Limity efektów (wydajność): kałuże, plamy, pęknięcia, chmury naraz. */
export const LIMIT_EFEKTOW = 24;

/**
 * Rozmieszczenie (właściciel 7.10: „wg środowiska, rzadko”): w kratce 1 km z szansą `szansa` (poza centrum: najwyżej
 * `maksMiejsc` miejsc w kratce), w pierwszym z `prob` losowych punktów kratki, którego teren pasuje do gatunku;
 * nie bliżej niż `odDomuM` od domu i `odMiejscM` od sklepów itp. Pokonany smok wraca przy następnym wejściu do gry.
 * Dopiero od poziomu `odPoziomu` i gdy historia „Cień smoka” je odblokuje (Mag Albrecht wysłał na smoka – etap 'smok' albo dalej).
 */
/**
 * Legowisko dzikiego smoka (zgłoszenie 66, właściciel 13.10.2026: „rewelacyjny pomysł, zrób”): kłęby dymu w kolorze
 * gatunku, widoczne z daleka (`widacM`), promień `promienM`; przy pierwszym wejściu komunikat. Kłęby co `klebyCoPx`,
 * średnica `klebyPx`, krycie `klebyAlfa`, część kłębów okopcona (`sadza`).
 */
export const LEGOWISKO = { promienM: 45, widacM: 1400, klebyCoPx: 9, klebyPx: [22, 46] as [number, number], klebyAlfa: [0.3, 0.6] as [number, number], rozrzut: 14, sadza: 0x4a4550, wnetrzeAlfa: 0.18 };

// Wyłączone (właściciel 28.11.2026: „bijąc bandytów przypadkiem natknąłem się na smoka – nieklimatyczne”): losowe smoki
// w kratkach i smok testowy przy Decathlonie znikają. Docelowo kilkanaście smoków ustawionych ręcznie w trudno
// dostępnych miejscach i w jaskiniach, rysowanych kodem.
// WSZYSTKIE SPOTKANIA ZE SMOKAMI WYŁĄCZONE (właściciel 6.12.2026: „nie chcę żadnych spotkań ze smokami na ten moment,
// przerobimy je kompleksowo w przyszłości”). Ten przełącznik zamyka: smoki w dziczy i legowiska (SmokiNaMapie), smoki
// przy Złożach Pierwotnych, smoka z głównej historii (Story – mag nie wysyła na smoka), smoka ze snu w demie (Demo –
// po przypomnieniu imienia od razu pobudka) i przywołanie „🐉 Smok (test)”. Kod smoków zostaje; true = z powrotem.
export const SMOKI_WLACZONE = false;

export const SMOKI_NA_MAPIE = { wlaczone: false, odPoziomu: 5, szansa: 0.18, maksMiejsc: 4, prob: 14, odDomuM: 600, odMiejscM: 120, odRuchu: 1600 };

/**
 * Rysunki smoków od grafika (zamówienie 15b; robi je scripts/smok-gorski.py ze źródeł w scripts/smoki-zrodla/):
 * arkusz klatek w jednej skali (2 px obrazu na punkt mapy, długość 6 wzrostów bohaterki – zamówienie mówi 8–9, ale na telefonie
 * zasłaniał bohaterkę i pół ekranu), środek masy sylwetki w punkcie `srodek` komórki (tam stoi smok w grze), łapy `doLap` px niżej. Kierunki: przod (do kamery), bok (w lewo, w prawo lustrem), tyl.
 * Gatunek bez rysunków zostaje zaślepką z kodu.
 */
export const RYSUNKI_SMOKOW: Partial<Record<GatunekId, { plik: string; komorka: [number, number]; srodek: [number, number]; doLap: number; klatki: string[]; efekty: boolean;
  /** Pysk w klatce (px komórki) dla pozy bok (patrzy w lewo) / przód / tył: stąd wylatuje ogień i kwas. */
  pysk?: Record<'bok' | 'przod' | 'tyl', [number, number]>;
  /** Wiersz stóp w klatce: głębia rysowania liczona od stóp (drzewo przed łapami zasłania smoka, a nie jego środek). */
  stopy?: number;
  /** Zawsze bok (lustrem w prawo): gatunek z rysunkiem tylko z boku. */
  tylkoBok?: boolean;
  /** Idąc w górę ekranu pokazuj bok (lustrem jak w poziomie): gatunek bez narysowanego tyłu w nowym stylu. */
  tylJakBok?: boolean;
  /** Skala rysunku gatunku względem SKALA_RYSUNKU (arkusz grafika mniejszy niż reszta). */
  skala?: number }>> = {
  // Zamówienie 40, paczka 40-G002 „pełny zestaw v2” (19.10.2026): wszystkie smoki w jednym stylu, pełne komplety ruchów.
  // scripts/smoki-40.py przesuwa każdą klatkę tak, żeby jej zaczep od grafika (stopy) był w [133, 163] wspólnej komórki
  // 266×232 (szersza od 220×200 o ogony i skrzydła), i wyrównuje skalę klatek do skali gatunku (`skala`).
  gorski: {
    plik: 'swiat/smoki/smok_gorski.png', komorka: [266, 232], srodek: [133, 123], doLap: 40, stopy: 163,
    klatki: ["idzie_bok_1", "idzie_bok_2", "idzie_bok_3", "idzie_bok_4", "idzie_przod_1", "idzie_przod_2", "idzie_przod_3", "idzie_przod_4", "idzie_tyl_1", "idzie_tyl_2", "idzie_tyl_3", "idzie_tyl_4", "ladowanie_przod_1", "ladowanie_przod_2", "ladowanie_przod_3", "lot_gora_1", "lot_gora_2", "smierc_bok_1", "smierc_bok_2", "smierc_bok_3", "start_bok_1", "start_bok_2", "start_bok_3", "start_przod_1", "start_przod_2", "start_przod_3", "stoi_bok_1", "stoi_bok_2", "stoi_przod_1", "stoi_przod_2", "stoi_tyl_1", "stoi_tyl_2", "szpony_bok_1", "szpony_bok_2", "szpony_bok_3", "szpony_przod_1", "szpony_przod_2", "szpony_przod_3", "szpony_tyl_1", "szpony_tyl_2", "szpony_tyl_3", "ugryzienie_bok_1", "ugryzienie_bok_2", "ugryzienie_bok_3", "ugryzienie_przod_1", "ugryzienie_przod_2", "ugryzienie_przod_3", "ugryzienie_tyl_1", "ugryzienie_tyl_2", "ugryzienie_tyl_3"],
    efekty: true,
    pysk: { bok: [72, 102], przod: [133, 174], tyl: [133, 62] },
  },
  ognisty: {
    plik: 'swiat/smoki/smok_ognisty.png', komorka: [266, 232], srodek: [133, 123], doLap: 40, stopy: 163,
    klatki: ["idzie_bok_1", "idzie_bok_2", "idzie_bok_3", "idzie_bok_4", "idzie_przod_1", "idzie_przod_2", "idzie_przod_3", "idzie_przod_4", "idzie_tyl_1", "idzie_tyl_2", "idzie_tyl_3", "idzie_tyl_4", "smierc_bok_1", "smierc_bok_2", "smierc_bok_3", "stoi_bok_1", "stoi_bok_2", "stoi_przod_1", "stoi_przod_2", "stoi_tyl_1", "stoi_tyl_2", "ugryzienie_bok_1", "ugryzienie_bok_2", "ugryzienie_bok_3", "ugryzienie_przod_1", "ugryzienie_przod_2", "ugryzienie_przod_3", "ugryzienie_tyl_1", "ugryzienie_tyl_2", "ugryzienie_tyl_3", "ziej_bok_1", "ziej_bok_2", "ziej_bok_3", "ziej_przod_1", "ziej_przod_2", "ziej_przod_3", "ziej_tyl_1", "ziej_tyl_2", "ziej_tyl_3"],
    efekty: false,
    pysk: { bok: [61, 93], przod: [133, 142], tyl: [133, 58] },
  },
  kwasowy: {
    plik: 'swiat/smoki/smok_kwasowy.png', komorka: [266, 232], srodek: [133, 123], doLap: 40, stopy: 163,
    klatki: ["idzie_bok_1", "idzie_bok_2", "idzie_bok_3", "idzie_bok_4", "idzie_przod_1", "idzie_przod_2", "idzie_przod_3", "idzie_przod_4", "idzie_tyl_1", "idzie_tyl_2", "idzie_tyl_3", "idzie_tyl_4", "pluj_bok_1", "pluj_bok_2", "pluj_bok_3", "pluj_przod_1", "pluj_przod_2", "pluj_przod_3", "pluj_tyl_1", "pluj_tyl_2", "pluj_tyl_3", "smierc_bok_1", "smierc_bok_2", "smierc_bok_3", "stoi_bok_1", "stoi_bok_2", "stoi_przod_1", "stoi_przod_2", "stoi_tyl_1", "stoi_tyl_2", "ugryzienie_bok_1", "ugryzienie_bok_2", "ugryzienie_bok_3", "ugryzienie_przod_1", "ugryzienie_przod_2", "ugryzienie_przod_3", "ugryzienie_tyl_1", "ugryzienie_tyl_2", "ugryzienie_tyl_3"],
    efekty: false,
    pysk: { bok: [49, 100], przod: [133, 142], tyl: [133, 43] },
  },
  lesny: {
    plik: 'swiat/smoki/smok_lesny.png', komorka: [266, 232], srodek: [133, 123], doLap: 40, stopy: 163,
    klatki: ["idzie_bok_1", "idzie_bok_2", "idzie_bok_3", "idzie_bok_4", "idzie_przod_1", "idzie_przod_2", "idzie_przod_3", "idzie_przod_4", "idzie_tyl_1", "idzie_tyl_2", "idzie_tyl_3", "idzie_tyl_4", "smierc_bok_1", "smierc_bok_2", "smierc_bok_3", "stoi_bok_1", "stoi_bok_2", "stoi_przod_1", "stoi_przod_2", "stoi_tyl_1", "stoi_tyl_2", "ugryzienie_bok_1", "ugryzienie_bok_2", "ugryzienie_bok_3", "ugryzienie_przod_1", "ugryzienie_przod_2", "ugryzienie_przod_3", "ugryzienie_tyl_1", "ugryzienie_tyl_2", "ugryzienie_tyl_3"],
    efekty: false,
    pysk: { bok: [34, 103], przod: [133, 147], tyl: [133, 60] },
  },
  trujacy: {
    plik: 'swiat/smoki/smok_trujacy.png', komorka: [266, 232], srodek: [133, 123], doLap: 40, stopy: 163,
    klatki: ["dmuch_bok_1", "dmuch_bok_2", "dmuch_bok_3", "dmuch_przod_1", "dmuch_przod_2", "dmuch_przod_3", "dmuch_tyl_1", "dmuch_tyl_2", "dmuch_tyl_3", "idzie_bok_1", "idzie_bok_2", "idzie_bok_3", "idzie_bok_4", "idzie_przod_1", "idzie_przod_2", "idzie_przod_3", "idzie_przod_4", "idzie_tyl_1", "idzie_tyl_2", "idzie_tyl_3", "idzie_tyl_4", "smierc_bok_1", "smierc_bok_2", "smierc_bok_3", "stoi_bok_1", "stoi_bok_2", "stoi_przod_1", "stoi_przod_2", "stoi_tyl_1", "stoi_tyl_2", "ugryzienie_bok_1", "ugryzienie_bok_2", "ugryzienie_bok_3", "ugryzienie_przod_1", "ugryzienie_przod_2", "ugryzienie_przod_3", "ugryzienie_tyl_1", "ugryzienie_tyl_2", "ugryzienie_tyl_3"],
    efekty: false,
    pysk: { bok: [51, 122], przod: [133, 141], tyl: [133, 37] },
  },
  cien: {
    plik: 'swiat/smoki/smok_cien.png', komorka: [266, 232], srodek: [133, 123], doLap: 40, stopy: 163, skala: 1.058,
    klatki: ["dmuch_bok_1", "dmuch_bok_2", "dmuch_bok_3", "dmuch_przod_1", "dmuch_przod_2", "dmuch_przod_3", "dmuch_tyl_1", "dmuch_tyl_2", "dmuch_tyl_3", "idzie_bok_1", "idzie_bok_2", "idzie_bok_3", "idzie_bok_4", "idzie_przod_1", "idzie_przod_2", "idzie_przod_3", "idzie_przod_4", "idzie_tyl_1", "idzie_tyl_2", "idzie_tyl_3", "idzie_tyl_4", "ladowanie_przod_1", "ladowanie_przod_2", "ladowanie_przod_3", "lot_gora_1", "lot_gora_2", "pluj_bok_1", "pluj_bok_2", "pluj_bok_3", "pluj_przod_1", "pluj_przod_2", "pluj_przod_3", "pluj_tyl_1", "pluj_tyl_2", "pluj_tyl_3", "smierc_bok_1", "smierc_bok_2", "smierc_bok_3", "start_bok_1", "start_bok_2", "start_bok_3", "start_przod_1", "start_przod_2", "start_przod_3", "stoi_bok_1", "stoi_bok_2", "stoi_przod_1", "stoi_przod_2", "stoi_tyl_1", "stoi_tyl_2", "ugryzienie_bok_1", "ugryzienie_bok_2", "ugryzienie_bok_3", "ugryzienie_przod_1", "ugryzienie_przod_2", "ugryzienie_przod_3", "ugryzienie_tyl_1", "ugryzienie_tyl_2", "ugryzienie_tyl_3", "ziej_bok_1", "ziej_bok_2", "ziej_bok_3", "ziej_przod_1", "ziej_przod_2", "ziej_przod_3", "ziej_tyl_1", "ziej_tyl_2", "ziej_tyl_3"],
    efekty: false,
    pysk: { bok: [59, 105], przod: [133, 147], tyl: [133, 60] },
  },
};

/**
 * Efekty ognia i kwasu od grafika (public/swiat/smoki/efekt_<nazwa>.png, klatki obok siebie): bok klatki, ile klatek,
 * punkt zaczepienia (wylot ognia przy pysku / środek uderzenia), długość albo szerokość rysunku (do skali w grze).
 * Ogień w 5 kierunkach, lewe lustrem.
 */
export const EFEKTY_ATAKOW = {
  ogien_prawo: { bok: 128, ile: 3, kotwica: [10, 64], dlugosc: 108 },
  ogien_prawo_dol: { bok: 128, ile: 3, kotwica: [10, 10], dlugosc: 108 },
  ogien_dol: { bok: 128, ile: 3, kotwica: [64, 10], dlugosc: 108 },
  ogien_prawo_gora: { bok: 128, ile: 3, kotwica: [10, 118], dlugosc: 108 },
  ogien_gora: { bok: 128, ile: 3, kotwica: [64, 118], dlugosc: 108 },
  przypalona_plama: { bok: 96, ile: 3, kotwica: [48, 48], dlugosc: 65 },
  pocisk_kwasu: { bok: 96, ile: 2, kotwica: [48, 48], dlugosc: 12 },
  rozbryzg_kwasu: { bok: 96, ile: 3, kotwica: [48, 48], dlugosc: 48 },
  kaluza_kwasu: { bok: 96, ile: 3, kotwica: [48, 48], dlugosc: 65 },
} as const;

/** Efekty uderzenia od grafika (public/swiat/smoki/efekt_*.png, klatki obok siebie): szerokość klatki, ile klatek, wysokość. */
export const EFEKTY_SMOKOW = { fala: [137, 4, 106], pyl: [67, 3, 53], pekniecia: [83, 2, 68], odlamek: [11, 6, 13] } as const;

/** Smoki na serwerze testowym, zawsze w tym samym miejscu (bez poziomu i historii): przy miejscu o tym id, `odM` metrów obok. */
export const SMOKI_TESTOWE: { miejsce: string; gatunek: GatunekId; odM: number }[] = [
  // Właściciel 7.10.2026: smok górski do testu przy Decathlonie (Gęsia 1, przy al. Kraśnickiej).
  { miejsce: 'gear:3703:14957', gatunek: 'gorski', odM: 45 },
];
