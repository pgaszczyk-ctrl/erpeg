// ============================================================================
//  FABUŁA GRY: misje i wrogowie w Lublinie.
//  Za pokonanie chochlika gracz dostaje 5 punktów doświadczenia (EXP).
//  Adresy wpisujemy tak jak na tabliczce: "Ulica numer", np. "Zamkowa 9"
//  (może być też "ul. Zamkowa 9" albo "al. Racławickie 1").
//  Można też podać nazwę budynku z mapy, np. "Zamek w Lublinie",
//  albo współrzędne: { lat: 51.25, lon: 22.57 }.
// ============================================================================

export type Miejsce = string | { lat: number; lon: number };

/**
 * glut = chochlik (3 życia), wielki_glut = wielki chochlik (18 życia, mocno bije),
 * bandyta (6 życia, szybki), driada (w lasach), zombie (przy wodzie),
 * szkielet (przy cmentarzach), smok (tylko w historii), wojownik (mieszkaniec w pojedynku).
 * wilk / warg – test pilota „łowiska” (content/lowiska.ts, scenes/Lowiska.ts, tylko gdy lowiska() włączone).
 */
export type RodzajWroga = 'glut' | 'wielki_glut' | 'bandyta' | 'smok' | 'driada' | 'zombie' | 'szkielet' | 'wojownik' | 'herszt' | 'wielki_herszt' | 'blob' | 'wodnik' | 'koziol' | 'wilk' | 'warg' | 'upior' | 'duch' | 'elzet'
  // Atlas bestiariusza, etap 2a (13.12.2026): content/bestiariusz.ts.
  | 'szczur' | 'szczurzy_krol' | 'kopacz' | 'stary_kopacz' | 'pajak' | 'tkaczka'
  | 'kominiarz' | 'rdzawiec' | 'zebatkowy_zuk' | 'nakrecany_taran' | 'gacek' | 'dachowiec' | 'rurowy_golem' | 'skrzyniak'
  | 'starsza_driada' | 'debowiec' | 'stary_debowiec' | 'niedzwiedz' | 'stary_niedzwiedz' | 'bagniak' | 'szeroki_bagniak' | 'dzik' | 'piaskowy_szczypiec' | 'duzy_szczypiec' | 'pniak'
  | 'gekon_cierniowy' | 'jezozwierz' | 'kamiennik' | 'kozica' | 'szpon_stepowy' | 'sep' | 'sniezny_wilk'
  | 'waz_pnaczowy' | 'trzcinowy_lowca' | 'krab_brzegowy' | 'szronowy_upior' | 'goracznik'
  // Forty (etap 6): Klan Żarowych Trybów.
  | 'krasnolud_wartownik' | 'krasnolud_kusznik' | 'krasnolud_majster' | 'krasnolud_wodz'
  // Forty Ameryki Północnej (etap 6, załogi świata): Parowi Rabusie z Doliny.
  | 'rabus_zabijaka' | 'rabus_rewolwerowiec' | 'rabus_dynamitard' | 'rabus_herszt'
  // Forty Brazylii: Kajmanie Bractwo.
  | 'kajman_straznik' | 'kajman_harpunnik' | 'kajman_mulowy' | 'kajman_stary'
  // Dżungla (24.12.2026): obóz małpoludów i gniazdo chupacabr.
  | 'malpolud' | 'malpolud_miotacz' | 'stary_malpolud' | 'chupacabra' | 'stara_chupacabra'
  | 'borowy' | 'baba_wodna' | 'poludnica' | 'licho';

/**
 * Rodzaj zadania (albo etapu misji wieloetapowej):
 * 'idz' – dojdź (opcjonalnie na czas), 'pokonaj' – pokonaj wrogów, 'zbierz' – przynieś towar z plecaka,
 * 'brak' – samo miejsce, 'zagadka' – jedno pytanie, 'zagadki' – kilka pytań po kolei,
 * 'rozmowa' – ktoś coś mówi (po dojściu na miejsce), 'podnies' – podnieś rzeczy leżące na ziemi,
 * 'napraw' – postój przy miejscu, aż pasek się napełni, 'wybor' – przekonaj zagadką albo zapłać,
 * 'paragraf' – strony z wyborem drogi (zły wybór kosztuje serce), 'melodia' – zagraj na fujarce,
 * 'loch' – zejście w miejscu etapu do lochu misji (zawsze ten sam układ); etap kończy otwarcie skrzyni po strażniku.
 */
export type TypEtapu = 'pokonaj' | 'idz' | 'brak' | 'zbierz' | 'zagadka' | 'zagadki' | 'rozmowa' | 'podnies' | 'napraw' | 'wybor' | 'paragraf' | 'melodia' | 'decyzja' | 'badanie' | 'uklad' | 'loch';

/** Pytanie z trzema (lub więcej) odpowiedziami; `dobra` = numer dobrej (0 = pierwsza). */
export interface Pytanie {
  pytanie: string;
  odpowiedzi: string[];
  dobra: number;
}

/** Strona paragrafu: tekst i wybory; zły wybór kosztuje serce i wraca do tej strony. Bez wyborów = „Dalej”. */
export interface Strona {
  tekst: string;
  wybory?: { tekst: string; dobry?: boolean }[];
}

export interface Zadanie {
  /** Source-language and humour tag edited with a dialogue; older missions may omit it. */
  dialogueMeta?: { language: 'pl' | 'en'; localHumor: boolean };
  /**
   * 'pokonaj' = pokonaj wrogów w danym miejscu, 'idz' = dojdź do miejsca,
   * 'brak' = samo miejsce bez zadania (np. partner z tajnym hasłem na ulotce),
   * 'zbierz' = przynieś rzeczy (np. grzyby, drewno); miejsce = gdzie ich szukać.
   */
  typ: TypEtapu;
  /** Tylko dla 'zbierz': co przynieść (id z sklepy.ts, np. 'grzyb', 'drewno') i ile. */
  towar?: import('./sklepy').Owoc;
  miejsce: Miejsce;
  /** Tylko dla 'pokonaj': ilu wrogów i jakich. */
  ile?: number;
  wrog?: RodzajWroga;
  /** Krótki opis celu pokazywany na ekranie, np. "Pokonaj chochliki pod Bramą". */
  cel: string;
  /** Cel trzeba odszukać: strzałka pokazuje tylko okolicę (list gończy). */
  szukaj?: boolean;
  /** Tylko dla 'idz': okienko po dotarciu na miejsce (zamiast krótkiego napisu). */
  komunikat?: string;
  /** Tylko dla 'zagadka': pytanie zadawane po dojściu na miejsce zadania. */
  pytanie?: string;
  /** Tylko dla 'zagadka': odpowiedzi do wyboru (zwykle 3). */
  odpowiedzi?: string[];
  /** Tylko dla 'zagadka': która odpowiedź jest dobra (0 = pierwsza). */
  dobra?: number;
  /** Tylko dla 'zagadka': podpowiedź po złej odpowiedzi. */
  podpowiedz?: string;
  /** Postać stojąca na miejscu zadania, póki trwa (zjawa = półprzezroczysta, niebieska); to ona mówi po dotarciu. */
  postac?: Postac;
}

/** Ktoś stojący w świecie przy misji (zleceniodawca przy drzwiach albo osoba na miejscu etapu). */
export interface Postac {
  imie: string;
  zjawa?: boolean;
  kobieta?: boolean;
}

/**
 * Etap misji wieloetapowej (Misja.etapy). `miejsce` puste = drzwi zleceniodawcy. Pola rodzaju jak w Zadanie,
 * plus: tekst na początku etapu, przedmioty fabularne dane/zabrane po etapie, postać stojąca na miejscu.
 */
export interface Etap extends Zadanie {
  /** Okienko, gdy etap się zaczyna (dla 'rozmowa': to, co mówi postać). */
  tekst?: string;
  /** A choice without a penalty; its stable ID is saved with the city scenario. */
  wyborKlucz?: string;
  opcje?: { id: string; tekst: string; wynik: string }[];
  /** Visit any `ile` different clues, in any order; coordinates belong to the accepted city. */
  tropy?: { id: string; miejsce: Miejsce; tytul: string; tekst: string; /** Button label instead of „Zapisz trop” (e.g. delivering a paper). */ przycisk?: string }[];
  /** Arrange cards using stable IDs. Wrong arrangements have no health penalty. */
  karty?: { id: string; tekst: string }[];
  kolejnosc?: string[];
  /** A saved decision can change the next activity without changing its stage index. */
  warianty?: { klucz: string; wartosc: string; etap: Partial<Etap> }[];
  /** Przedmioty fabularne (nazwy) dane po wykonaniu etapu. */
  daje?: string[];
  /** Przedmioty fabularne zabrane po wykonaniu etapu. */
  zabiera?: string[];
  /** 'podnies' / 'napraw': w promieniu ilu metrów od miejsca leżą rzeczy / punkty (domyślnie 40). */
  promien?: number;
  /** 'napraw': ile sekund stania przy punkcie. */
  sekund?: number;
  /** 'zagadki': pytania po kolei; zła odpowiedź = to samo pytanie jeszcze raz. */
  pytania?: Pytanie[];
  /** 'melodia': nuty 0–4 (Do Re Mi Fa Sol); puste = losowa melodia według trudności. */
  nuty?: number[];
  /** 'wybor': ile monet zamiast przekonywania zagadką. */
  zaplac?: number;
  /** 'paragraf': strony. */
  strony?: Strona[];
  /** 'idz': trzeba zdążyć (czas jak w wyzwaniach sportowych); po czasie etap cofa się o jeden. */
  naCzas?: boolean;
  /**
   * 'loch': jaki loch czeka pod wejściem (rysunek i potwory jak krypta albo katakumby), jego nazwa i strażnik
   * skrzyni (domyślnie strażnik danego rodzaju). Układ zależy od misji i numeru etapu – zawsze ten sam.
   */
  loch?: { rodzaj: import('./lochy').RodzajLochu; nazwa?: string; straznik?: RodzajWroga };
}

/**
 * Kiedy misja się pokazuje (złote drzwi, strzałka). Wszystkie warunki naraz;
 * misja już przyjęta zostaje widoczna, nawet gdy warunek przestał być spełniony.
 */
export interface Wymagania {
  /** Od którego poziomu postaci. */
  poziom?: number;
  /** Id misji, które trzeba wcześniej ukończyć. */
  misje?: string[];
  /** Przedmiot (id z przedmioty.ts), który trzeba mieć. */
  przedmiot?: string;
  /** Zabrać ten przedmiot po przyjęciu misji (np. pączek oddany hersztowi). */
  zabierz?: boolean;
}

export interface Misja {
  id: string;
  /** Once per character, independent of city. Coordinates stay bound to the accepted map. */
  scenariusz?: import('./questy/scenarios').CityBinding;
  /** Geographic fallback for an accepted job whose old map origin/place id changed. */
  dawca?: { lat: number; lon: number; mapId: string };
  /** Zleceniodawca stojący przy drzwiach misji (właściciel 7.10.2026: „w queście musi być ktoś”). */
  postac?: Postac;
  /** Budynek, w którym misję się dostaje (jego wejście świeci na złoto). */
  adres: string;
  tytul: string;
  /** Co mówi zleceniodawca po wejściu do budynku. */
  opis: string;
  zadanie: Zadanie;
  /** Co mówi po powrocie, gdy zadanie jest wykonane. */
  zakonczenie: string;
  /** Nagroda w monetach. */
  nagroda: number;
  /** Punkty doświadczenia za misję (jeśli nie podane: tyle co monet). */
  doswiadczenie?: number;
  /** Odległość stanowiąca podstawę stawki zlecenia. Starsze zapisy jej nie zawierają. */
  odlegloscM?: number;
  /** Zbiórka z kartki po deszczu, podczas mrozu lub w sezonie owoców. */
  stawkaPogodowa?: boolean;
  /** Przedmiot w nagrodę (id z przedmioty.ts), np. 'luk'. */
  przedmiot?: string;
  /**
   * Trwała nagroda: 'znizka_woznica' = u woźniców na zawsze taniej (WOZNICA.znizka)
   * i jeden darmowy przejazd u woźnicy na dworcu WOZNICA.gratisNaStacji;
   * 'schemat_pistoletu' = pistolet parowy w sklepach za pół ceny; 'receptura_alchemika' = mikstura z 30 owoców.
   */
  flaga?: 'znizka_woznica' | 'schemat_pistoletu' | 'receptura_alchemika';
  /** Tylko zlecenia losowe: miejsce (kościół, urząd, komenda), które je dało. */
  placeId?: string;
  /** Wykonane zadanie można oddać w dowolnej bibliotece (zlecenia towarzystw naukowych). */
  dowolnaBiblioteka?: boolean;
  /** Stały cel prowadzenia po wykonaniu szkicu. Brak oznacza bibliotekę zleceniodawcy. */
  wskazanaBiblioteka?: { lat: number; lon: number; nazwa: string };
  /** Odpowiedź przyjęcia tego zadania zamiast ogólnego „Przyjmuję”. */
  przyjmij?: string;
  /** Główna nazwa questa (seria), np. „Serce Zębatka”; misje serii łączą się wymaganiami. */
  seria?: string;
  /** Kiedy misja jest widoczna (poziom, poprzednie misje, przedmiot). */
  wymaga?: Wymagania;
  /** Zakończ na miejscu: nagroda i „Co mówi po wykonaniu” od razu po osiągnięciu celu, bez powrotu. */
  naMiejscu?: boolean;
  /** Diamenty w nagrodę. */
  diamenty?: number;
  /** Etapy po kolei (misja wieloetapowa); wtedy `zadanie` opisuje tylko pierwszy etap dla starej gry. */
  etapy?: Etap[];
  /** Więcej przedmiotów w nagrodę (oprócz `przedmiot`). */
  przedmioty?: string[];
  /** Tytuł bohatera w nagrodę (jak „Pogromca smoka”). */
  tytul_bohatera?: string;
  /** Tylko serwer testowy (panel admina): stara gra na produkcji jej nie dostaje. */
  tylkoTest?: boolean;
}

export interface Wrogowie {
  miejsce: Miejsce;
  wrog: RodzajWroga;
  ile: number;
}

// ----------------------------------------------------------------------------
//  MISJE (przykładowe, do podmiany)
// ----------------------------------------------------------------------------
/**
 * Ile zadań naraz: główne (historia) + poboczne (misje, zlecenia, wyścigi,
 * trening). Bez limitu (właściciel, 13.10.2026: „jeśli user chce mieć 10, to
 * niech ma; jeśli 100, to 100”) – wpisz liczbę, by go przywrócić. Każde ma swój
 * kolor strzałki: główne złote, poboczne z listy KOLORY_ZADAN (po kolei, potem od nowa).
 */
export const ZADAN_NARAZ = Infinity;
export const KOLOR_GLOWNEGO = '#f7c531';
export const KOLORY_ZADAN = ['#4fc3f7', '#ff6fb5', '#7be07b', '#ff9f43', '#c792ea', '#5ee6d0', '#ff6b6b', '#d4e157', '#f8a5c2', '#90caf9'];

/** Jak daleko jest cel zadania – słownie (karta postaci → Zadania). Progi w kilometrach. */
export const ODLEGLOSCI: [number, string][] = [
  [1, 'blisko'],
  [2, 'nie tak blisko'],
  [7, 'dość daleko'],
  [20, 'daleko'],
  [100, 'bardzo daleko'],
  [Infinity, 'hen za morzem'],
];

export function jakDaleko(metry: number) {
  return ODLEGLOSCI.find(([km]) => metry <= km * 1000)![1];
}

export const MISJE: Misja[] = [
  {
    id: 'zamek',
    adres: 'Zamkowa 9',
    tytul: 'Kłopoty na Starym Mieście',
    opis: 'Witaj, wędrowcze! Pod Bramą Krakowską zalęgły się psotne chochliki i straszą turystów. Przegoń je, a zamek sowicie cię wynagrodzi.',
    zadanie: { typ: 'pokonaj', miejsce: 'Bramowa 1', ile: 4, wrog: 'glut', cel: 'Pokonaj chochliki przy Bramie Krakowskiej' },
    zakonczenie: 'Brawo! Turyści znów mogą spokojnie robić zdjęcia. Oto twoja nagroda.',
    nagroda: 20,
  },
  {
    id: 'rury_na_ratuszu',
    adres: 'Plac Władysława Łokietka 1',
    tytul: 'Rury na ratuszu',
    opis: 'Słuchaj no, wędrowcze! Chochliki dorwały się do naszych nowych, mosiężnych rur na tyłach ratusza i spuszczają całą parę! Zegary na mieście zaraz staną. Przegoń je, tylko szybko!',
    zadanie: { typ: 'pokonaj', miejsce: 'Plac Władysława Łokietka 1', ile: 4, wrog: 'glut', cel: 'Przegoń chochliki od rur za ratuszem' },
    zakonczenie: 'Uff, zawory dokręcone. Masz tu parę monet, tylko nie mów nikomu, że to z miejskiego skarbca!',
    nagroda: 30,
    doswiadczenie: 20,
  },
  {
    id: 'tajemnica_stacji',
    adres: 'Plac Dworcowy 1',
    tytul: 'Tajemnica stacji',
    opis: 'Słyszysz? To mój koń. Od pół godziny rży za dworcem. Próbowałem tam zajrzeć, ale ten wielki chochlik o mało mi łba nie urwał. Pomożesz?',
    przyjmij: 'Przegonię go',
    zadanie: { typ: 'pokonaj', miejsce: 'Plac Dworcowy 1', ile: 1, wrog: 'wielki_glut', cel: 'Przegoń wielkiego chochlika za dworcem' },
    zakonczenie: 'Woźnica klepie konia po szyi. „No, jesteś, łobuzie. Już myślałem, że będę cię szukał po całym Lublinie”.\nOdwraca się do ciebie. „Jak będziesz jechać z Głównego, przypomnij mi się. Pierwszy kurs masz za darmo”.',
    nagroda: 50,
    doswiadczenie: 40,
    przedmiot: 'podkowa_szczescia',
    flaga: 'znizka_woznica',
  },
];

// ----------------------------------------------------------------------------
//  STALI WROGOWIE (pojawiają się w tych miejscach zawsze, odradzają się)
// ----------------------------------------------------------------------------
export const WROGOWIE: Wrogowie[] = [
  { miejsce: 'Krakowskie Przedmieście 36', wrog: 'glut', ile: 3 },
];
