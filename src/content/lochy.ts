// Lochy – proste labirynty pod ziemią (właściciel, 27.10.2026: „w miejscach ruin i na cmentarzach stworzyć
// lochy/piwnice do eksploracji… proste labirynty wypełnione potworkami”; „na żywo, zacznij od cmentarzy na
// teście; dodaj na tyłach co 2. kościoła”). Tylko z „nową walką” (walka/live.ts – serwer testowy).
// Wejście: kamienne zejście na cmentarzu albo za co drugą świątynią; w środku osobna mała mapa (src/loch/),
// ta sama dla każdego (układ z numeru miejsca), grupki potworów po komnatach, strażnik i skrzynia w najdalszej.
// WARTOŚCI DO TESTU – liczby ustawimy przy balansie.
import type { RodzajWroga } from './fabula';
import { tx } from '../i18n';

export type RodzajLochu = 'krypta' | 'podziemia' | 'jaskinia' | 'kopalnia' | 'dom';

/** Jaskinie i kopalnie: nieregularne komnaty, kręte korytarze, żyły rudy, skarb w leżu (content/kopalnie.ts). */
export const jaskiniowy = (r: RodzajLochu) => r === 'jaskinia' || r === 'kopalnia';

export interface OpisLochu {
  nazwa: string;
  /** Tekst przy wejściu (pytanie, czy zejść). */
  wejscie: string;
  /** Siatka węzłów labiryntu [kolumny, wiersze] – zakres losowany z numeru miejsca. */
  wezly: [[number, number], [number, number]];
  /** Zwykli mieszkańcy komnat. */
  potwory: RodzajWroga[];
  /** Strażnik skrzyni w najdalszej komnacie i jego obstawa. */
  straznik: RodzajWroga;
  obstawa: RodzajWroga[];
  /** Kolory rysunku: podłoga (płyty), spoiny, wierzch ściany, lico ściany, akcent (mech / cegła). */
  kolory: { plyta: string[]; spoina: string; wierzch: string; lico: string; licoCien: string; akcent: string };
  /** Nagroda ze skrzyni. */
  nagroda: { monety: [number, number]; exp: number; mikstura: number; diament: number };
}

export const LOCHY: Record<RodzajLochu, OpisLochu> = {
  krypta: {
    get nazwa() { return tx('Krypta pod cmentarzem', 'Crypt under the cemetery'); },
    get wejscie() { return tx('Między nagrobkami kamienne schody schodzą w ciemność. Z dołu ciągnie chłodem i czymś, co chrobocze.\n\nZejść do krypty?', 'Between the gravestones, stone steps lead down into the dark. Cold air rises from below, and something is scratching.\n\nGo down into the crypt?'); },
    wezly: [[4, 3], [5, 4]],
    potwory: ['szkielet', 'szkielet', 'zombie', 'pajak', 'szczur', 'gacek', 'gacek'],
    straznik: 'upior',
    obstawa: ['szkielet', 'szkielet'],
    kolory: {
      plyta: ['#4a4d52', '#45484d', '#504f52', '#43474a'],
      spoina: '#2a2b30',
      wierzch: '#24252b',
      lico: '#5b5e66',
      licoCien: '#3b3d44',
      akcent: '#4f6a3e',
    },
    nagroda: { monety: [80, 160], exp: 150, mikstura: 1, diament: 0.03 },
  },
  podziemia: {
    get nazwa() { return tx('Katakumby pod świątynią', 'Catacombs under the temple'); },
    get wejscie() { return tx('Za świątynią, pod murem, okute drzwiczki prowadzą do starych katakumb. Ktoś je niedawno wyważył…\n\nZejść do katakumb?', 'Behind the temple, by the wall, an iron-bound hatch leads to old catacombs. Someone forced it open not long ago…\n\nGo down into the catacombs?'); },
    wezly: [[3, 3], [4, 4]],
    potwory: ['glut', 'glut', 'szkielet', 'bandyta', 'szczur', 'szczur', 'pajak', 'kominiarz', 'zebatkowy_zuk', 'rdzawiec'],
    straznik: 'wielki_glut',
    obstawa: ['glut', 'glut'],
    kolory: {
      plyta: ['#5a4a3e', '#55473b', '#604e40', '#514338'],
      spoina: '#2e241d',
      wierzch: '#2a201a',
      lico: '#7a4f3a',
      licoCien: '#523426',
      akcent: '#8a5e44',
    },
    nagroda: { monety: [60, 120], exp: 110, mikstura: 1, diament: 0.02 },
  },
  // Jaskinia pod wielkim obozem bandytów (siedliska, właściciel 21.11.2026: „zejście do podziemi generowane jak lochy,
  // tyle że to jaskinia; i trudniejsze potworki”): nieregularne komnaty, kręte korytarze, wargi i Mosiężny Kozioł.
  jaskinia: {
    get nazwa() { return tx('Jaskinia pod obozem', 'Cave under the camp'); },
    get wejscie() { return tx('Za namiotem herszta skały rozstępują się w czarną szczelinę. Z dołu dochodzi warczenie i stukot kopyt o kamień.\n\nZejść do jaskini?', 'Behind the chieftain\'s tent the rocks part into a black crack. Growling and the clatter of hooves on stone rise from below.\n\nGo down into the cave?'); },
    wezly: [[4, 4], [6, 5]],
    potwory: ['warg', 'bandyta', 'warg', 'szkielet', 'zombie', 'bandyta', 'pajak', 'pajak', 'kopacz', 'gacek', 'gacek'],
    straznik: 'koziol',
    obstawa: ['warg', 'warg', 'bandyta'],
    kolory: {
      plyta: ['#4f4438', '#5a4d3f', '#463c32', '#605345'],
      spoina: '#2b241e',
      wierzch: '#1d1915',
      lico: '#6b5b48',
      licoCien: '#43372b',
      akcent: '#6f8a7a',
    },
    nagroda: { monety: [160, 320], exp: 320, mikstura: 2, diament: 0.06 },
  },
  // Opuszczona kopalnia (właściciel, 25.11.2026: „jaskinie/kopalnie… materiały typu żelazo czy miedź”): stemple, wózki,
  // żyły rudy w ścianach, nieregularne chodniki; na dnie leże ze skarbem.
  kopalnia: {
    get nazwa() { return tx('Opuszczona kopalnia', 'Abandoned mine'); },
    get wejscie() { return tx('Spróchniałe stemple podpierają wejście do sztolni. Szyny znikają w ciemności, a z głębi dochodzi stukanie – jakby ktoś wciąż kopał.\n\nZejść do kopalni?', 'Rotten props hold up the mouth of the adit. Rails vanish into the dark, and from deep inside comes a tapping – as if someone were still digging.\n\nGo down into the mine?'); },
    wezly: [[3, 3], [5, 4]],
    potwory: ['szkielet', 'glut', 'warg', 'zombie', 'glut', 'bandyta', 'kopacz', 'kopacz', 'pajak', 'rdzawiec', 'rdzawiec', 'zebatkowy_zuk'],
    straznik: 'koziol',
    obstawa: ['szkielet', 'glut', 'warg'],
    kolory: {
      plyta: ['#4a4038', '#544840', '#41382f', '#5c4f44'],
      spoina: '#2a221c',
      wierzch: '#1b1714',
      lico: '#62574a',
      licoCien: '#3e352c',
      akcent: '#8a6a3a',
    },
    nagroda: { monety: [140, 280], exp: 280, mikstura: 1, diament: 0.05 },
  },
  // Zajęty dom (właściciel, 6.12.2026: przejęte budynki – „zrób wejście do takiej chałupy”): wnętrze z obrysu OSM ×3,
  // piętra z OSM, mieszkańcy według tego, kto zajął budynek (DOM_FRAKCJE). Tu tylko wartości domyślne (chochliki).
  dom: {
    get nazwa() { return tx('Zajęty dom', 'Occupied house'); },
    get wejscie() { return tx('Drzwi wiszą na jednym zawiasie, okna zabite deskami. Ze środka dochodzą szmery i czyjś śmiech.\n\nWejść do środka?', 'The door hangs by one hinge, the windows are boarded up. Rustling and someone\'s laughter come from inside.\n\nGo in?'); },
    wezly: [[1, 1], [1, 1]],
    potwory: ['glut', 'glut', 'glut'],
    straznik: 'wielki_glut',
    obstawa: ['glut', 'glut'],
    kolory: {
      plyta: ['#6b4a32', '#634430', '#71503a', '#5d412d'],
      spoina: '#3a2618',
      wierzch: '#1c1612',
      lico: '#857563',
      licoCien: '#5a4e42',
      akcent: '#4a3a2c',
    },
    nagroda: { monety: [50, 110], exp: 90, mikstura: 1, diament: 0.01 },
  },
};

/** Mieszkańcy zajętego domu według okupanta (content/przejete.ts FRAKCJE). Nowa frakcja = nowy wpis. */
export const DOM_FRAKCJE: Record<import('./przejete').Frakcja, { potwory: RodzajWroga[]; straznik: RodzajWroga; obstawa: RodzajWroga[]; nazwa: { pl: string; en: string }; wejscie: { pl: string; en: string } }> = {
  chochliki: {
    potwory: ['glut', 'glut', 'glut'], straznik: 'wielki_glut', obstawa: ['glut', 'glut'],
    nazwa: { pl: 'Dom zajęty przez chochliki', en: 'House taken by imps' },
    wejscie: { pl: 'Z wybitych okien bije ciepły blask, a w środku coś chichocze i brzęczy kradzionym metalem. Chochliki urządziły tu sobie gniazdo.\n\nWejść do środka?', en: 'A warm glow spills from the broken windows, and inside something giggles and clinks stolen metal. Imps have made a nest here.\n\nGo in?' },
  },
  // Fort osadniczy (etap 6): dom rady i mur fortu Klanu Żarowych Trybów.
  krasnoludy: {
    potwory: ['krasnolud_wartownik', 'krasnolud_wartownik', 'krasnolud_kusznik'], straznik: 'krasnolud_majster', obstawa: ['krasnolud_wartownik', 'krasnolud_kusznik'],
    nazwa: { pl: 'Dom rady krasnoludów', en: 'The dwarves’ council house' },
    wejscie: { pl: 'Okute drzwi, nad nimi mosiężny tryb. Ze środka dochodzi szum pieca i stukanie młotków – tu Klan Żarowych Trybów trzyma zapasy i swoich najlepszych.\n\nWejść do środka?', en: 'Iron-bound doors under a brass cog. A stove roars inside and hammers tap – the Glowcog Clan keeps its stores and its best here.\n\nGo in?' },
  },
  // Fort Ameryki Pn.: dom rady i mur Parowych Rabusiów z Doliny.
  rabusie: {
    potwory: ['rabus_zabijaka', 'rabus_zabijaka', 'rabus_rewolwerowiec'], straznik: 'rabus_dynamitard', obstawa: ['rabus_zabijaka', 'rabus_rewolwerowiec'],
    nazwa: { pl: 'Dom rady Rabusiów z Doliny', en: 'The Valley Robbers’ council house' },
    wejscie: { pl: 'Nad drzwiami przybita podkowa i mosiężny gwizdek parowy. Ze środka czuć proch i kawę z puszki, ktoś tasuje karty – tu Rabusie z Doliny dzielą łupy.\n\nWejść do środka?', en: 'A horseshoe and a brass steam whistle are nailed over the door. Inside it smells of gunpowder and tin-can coffee, and someone shuffles cards – here the Valley Robbers split their loot.\n\nGo in?' },
  },
  // Fort Brazylii: dom rady i mur Kajmaniego Bractwa.
  kajmany: {
    potwory: ['kajman_straznik', 'kajman_straznik', 'kajman_harpunnik'], straznik: 'kajman_mulowy', obstawa: ['kajman_straznik', 'kajman_harpunnik'],
    nazwa: { pl: 'Dom rady Kajmaniego Bractwa', en: 'The Caiman Brotherhood’s council house' },
    wejscie: { pl: 'Na drzwiach wisi czaszka ryby i sznur muszli. Ze środka czuć muł i dym z wilgotnego drewna, coś ciężkiego przelewa się w balii – tu Kajmanie Bractwo trzyma łupy z rzeki.\n\nWejść do środka?', en: 'A fish skull and a string of shells hang on the door. Inside it smells of river mud and damp woodsmoke, and something heavy shifts in a tub – here the Caiman Brotherhood keeps its river loot.\n\nGo in?' },
  },
  bandyci: {
    potwory: ['bandyta', 'bandyta', 'bandyta'], straznik: 'herszt', obstawa: ['bandyta', 'bandyta'],
    nazwa: { pl: 'Dom zajęty przez bandytów', en: 'House taken by bandits' },
    wejscie: { pl: 'Okna zabite deskami, przed drzwiami skrzynie z łupem. Ze środka dochodzą rubaszne śmiechy i stukot kubków. Bandyci zrobili tu sobie kryjówkę.\n\nWejść do środka?', en: 'Boarded-up windows, crates of loot by the door. Coarse laughter and the clatter of mugs come from inside. Bandits have made a hideout here.\n\nGo in?' },
  },
};

/** Zajęty dom: ile pięter najwyżej (OSM bywa po 10+), jaka trudność. WARTOŚCI DO TESTU. */
export const DOM = {
  /** Wnętrze = obrys z OSM powiększony tyle razy (właściciel: „powiększony 3 razy”; przy 3 pokoje wyszły malutkie – „powiększ je jednak”). */
  powiekszenie: 4.5,
  /** Pięter (z parterem) najwyżej – wyższe budynki mają tyle. */
  maksPieter: 4,
  /** Parterowy dom ma piwnicę z taką szansą. */
  piwnica: 0.5,
  /** Klasa trudności budynku (parter) losowana z [od, do]; piwnica +1, każde piętro +2 (właściciel). */
  klasa: [1, 3] as [number, number],
  piwnicaPlus: 1,
  pietroPlus: 2,
  /** Wnętrze w kratkach: co najmniej / najwyżej (bok). */
  minBok: 8,
  maksBok: 90,
  /** Pokój dzielimy ścianą, gdy jest dłuższy niż tyle kratek. */
  pokojDo: 16,
  /** Ciemność wnętrza (0..1, poza lampą): piętra mają okna – jasno, piwnica ciemna jak loch (właściciel: „jaśniejsze na piętrach niż w piwnicy”). */
  ciemnoscPietra: 0.14,
  ciemnoscPiwnicy: 0.42,
  /** Lokatorów w pokoju [min, max] (dom ma ciaśniej niż loch). */
  wPokoju: [1, 3] as [number, number],
  /** Ściany z desek (udział domów), reszta ceglane. */
  deski: 0.55,
  /** Ile steampunku: [nic, rury, dużo – kotły/zębatki/manometry] (udziały). */
  steampunk: [0.4, 0.35, 0.25] as [number, number, number],
};

export const LOCH = {
  /** Kratka labiryntu (px mapy). Bohater ma ~8 px szerokości. */
  kratka: 8,
  /** Odstęp węzłów (kratki). */
  odstep: 14,
  /** Szerokość korytarza (kratki, nieparzysta). */
  korytarz: 3,
  /** Komnata: bok w kratkach [min, max]. */
  komnata: [6, 10] as [number, number],
  /** Szansa, że węzeł jest komnatą (reszta: skrzyżowanie korytarzy); wejście i skarb zawsze. */
  szansaKomnaty: 0.6,
  /** Dodatkowe przejścia (pętle) poza drzewem rozpinającym. */
  petle: 0.22,
  /** Grubość ściany w kratkach (zasłania wzrok). */
  sciana: 2,
  /** Potworów w komnacie [min, max]; im głębiej (dalej od wejścia), tym więcej. */
  wKomnacie: [1, 4] as [number, number],
  /** Szansa, że komnata (nie wejście, nie skarb) ma potwory. */
  szansaGrupy: 0.75,
  /** Pochodnia co tyle kratek ściany w komnatach. */
  pochodniaCo: 7,
  /** Cmentarz musi mieć co najmniej tyle m², żeby mieć kryptę. */
  cmentarzOdM2: 2500,
  /** Katakumby ma każda duża świątynia (właściciel, 27.10.2026: „duży kościół zawsze ma katakumby, inne nie”): budynek od tylu m². */
  kosciolOdM2: 1200,
  /** Kaplice nie mają (często stoją w szpitalu/szkole – liczyłaby się powierzchnia całego budynku). */
  bezKatakumb: /kaplic|chapel|kapell/i,
  /** Jak blisko wejścia trzeba stanąć (m), żeby zejść/wyjść. */
  dotykM: 9,
  /** Jak daleko szukać wejść wokół bohatera (m). */
  szukajM: 900,
  /** Jak daleko widać w lochu (m) – dalej ciemność (ściany i tak zasłaniają). */
  wzrokM: 75,
  /** Ciemność w lochu (0..1) – poza światłem lampy i pochodni. */
  ciemnosc: 0.36,
};

/** Zejście woła bohatera (właściciel, 21 Nov 2026: „upewnić się, że gracz je będzie widział – drgały co kilka sekund
 * lub pukały dźwiękowo”): klapa podskakuje, w szczelinie błyska, unosi się kurz, a z bliska słychać „puk-puk”. */
export const PUKANIE = {
  /** Co ile sekund puka jedno zejście (losowo z przedziału, każde ma swój rytm). */
  coOdS: 5,
  coDoS: 8.5,
  /** Z jakiej odległości słychać pukanie (m); obraz drga, gdy zejście jest na ekranie. */
  slychacM: 35,
  /** Głośność przy samym wejściu (0..1). */
  glosnosc: 0.8,
  /** Klapy otwierają się, gdy bohater stoi bliżej niż tyle metrów (wtedy już nie puka). */
  otwartaM: 6,
};

/**
 * Skrzynia skarbu (właściciel, 22.11.2026: „z niej też musi wyskakiwać coś z animacją, a nie w dialogu”): poza złotem,
 * EXP-em i miksturą czasem przedmiot z jakością lepszą niż z potworów (procenty: kiepski … mistrzowski).
 */
export const SKRZYNIA_LUP = { przedmiot: 0.75, drugi: 0.2, jakosci: [4, 16, 36, 30, 14] as const };

/**
 * Im niżej, tym groźniej i tym bardziej się opłaca (właściciel, 25.12.2026: „żeby był sens wchodzić niżej, a nie expić na
 * powierzchni”). Życie i ciosy dobrane do postaci, która zwykle tam schodzi: −2 ok. 6. poziomu, −4 ok. 10–12., −6 ok. 20.
 * EXP i złoto za minutę rosną z każdym poziomem (scripts/tests/balans-glebokosci.mjs). EXP liczy też serwer: zmiana kolumny
 * `exp` tutaj = zmiana exp1129.baza_walki (docs/sql/glebokosc_157.sql) i nowy numer BALANS_WALKI.
 */
const BALANS_PIETER = [
  { hp: 1, obrazenia: 1, poscig: 1, odpoczynek: 1, exp: 1, zloto: 1 },
  { hp: 1.6, obrazenia: 1.4, poscig: 1.15, odpoczynek: 0.9, exp: 1.75, zloto: 1.4 },
  { hp: 2.4, obrazenia: 1.9, poscig: 1.25, odpoczynek: 0.8, exp: 2.75, zloto: 2 },
  { hp: 3.3, obrazenia: 2.4, poscig: 1.3, odpoczynek: 0.76, exp: 4, zloto: 2.75 },
  { hp: 4.3, obrazenia: 3, poscig: 1.35, odpoczynek: 0.72, exp: 5.25, zloto: 3.5 },
  { hp: 5.5, obrazenia: 3.7, poscig: 1.4, odpoczynek: 0.7, exp: 6.5, zloto: 4.5 },
] as const;
/** Wersja nagród w dzienniku walk (pole `bal`). Serwer liczy starsze wpisy po staremu, więc otwarta starsza gra dalej zapisuje. */
export const BALANS_WALKI = 2;
/** Fale III–V (podziemia pod wejściem): tyle razy więcej EXP i złota za wroga. Serwer: glebokosc_157.sql. */
const NAGRODA_FALI = [0, 1, 1, 2, 3, 5] as const;
export const nagrodaFali = (fala = 1) => NAGRODA_FALI[fala] ?? 1;
/** Jeden cios w podziemiu nie zabiera więcej niż tyle pełnego życia: groźnie, ale zawsze jest czas uskoczyć albo uciec. */
export const MAKS_CIOS_POD_ZIEMIA = 0.4;

export function balansPietra(poziom: number) {
  return BALANS_PIETER[Math.min(BALANS_PIETER.length - 1, Math.max(0, poziom - 1))];
}

export function expZaWrogaWLochu(exp: number, poziom: number) {
  if (poziom <= 1 || exp <= 0) return exp;
  return Math.max(5, Math.round(exp * balansPietra(poziom).exp / 5) * 5);
}

/**
 * Poziomy lochu (właściciel, 24.11.2026: „losowo 1–6 poziomów; ostatni ukryty, tylko w 25% lochów – zejście w losowym
 * miejscu, zasypane za luźną ścianą, 3 ciosy i pojawia się zejście”). 75 % lochów ma 1–5 poziomów (losowo),
 * 25 % ma 5 zwykłych + ukryty szósty. Skrzynia ze strażnikiem stoi na ostatnim zwykłym poziomie (i na ukrytym).
 * Lochy misji i prologu mają jeden poziom. WARTOŚCI DO TESTU.
 */
export const POZIOMY_LOCHU = {
  /** Szansa, że loch ma ukryty poziom za luźną ścianą (wtedy zwykłych jest `maks`). */
  szansaUkrytego: 0.25,
  /** Najwięcej zwykłych poziomów. */
  maks: 5,
  mocUkrytego: 1.4,
  /** Skrzynia: złoto i EXP × (1 + nagrodaNaPoziom × (poziom − 1)). */
  nagrodaNaPoziom: 0.25,
  /** Ile ciosów trzeba zadać luźnej ścianie. */
  ciosowSciany: 3,
  /** Przycisk ucieczki pokazuje się po tylu sekundach od wejścia na poziom. */
  przyciskPoS: 10,
  /** Ucieczka (animacja biegnącego ludzika) trwa co najmniej tyle ms – w tym czasie wczytuje się powierzchnia. */
  ucieczkaMs: 5000,
};

/**
 * Wygląd lochów (właściciel, 24.11.2026: „dodaj dekorację lochów, trochę zmurszałe mury, ściekającą wodę; poziom za
 * ukrytą ścianą bardziej elegancki, marmury; trudniejsi przeciwnicy”). Wszystko rysowane kodem.
 */
export const DEKOR_LOCHU = {
  /** Szansa na ubytek w kamieniu/cegle lica (zmurszały mur). */
  ubytek: 0.16,
  /** Szansa na rysę na licu i na pękniętą płytę podłogi. */
  rysa: 0.14,
  /** Zacieki mchu spływające z góry lica. */
  mech: 0.12,
  /** Gruz u stóp ściany (kratka podłogi pod licem). */
  gruz: 0.12,
  /** Szansa, że kratka lica ma kapiącą wodę (zaciek + kałuża + spadające krople). */
  kapanie: 0.07,
  /** Co ile sekund spada kropla (losowo z przedziału, każde miejsce ma swój rytm). */
  kroplaCoS: [1.4, 3.8] as [number, number],
  /** Z jakiej odległości słychać kapanie (m). */
  kapanieSlychacM: 22,
  kapanieGlosnosc: 0.5,
};

/** Poziom za ukrytą ścianą: marmurowa sala i trudniejsi przeciwnicy. WARTOŚCI DO TESTU. */
export const UKRYTY_POZIOM = {
  /** Każda komnata ma grupę, a grupy są tyle razy liczniejsze. */
  liczniej: 1.3,
  /** Szansa, że potwór w komnacie jest z elity (silniejsze rodzaje danego lochu). */
  szansaElity: 0.25,
  elita: { krypta: ['zombie', 'zombie', 'upior'], podziemia: ['wielki_glut', 'herszt'], jaskinia: ['koziol', 'warg'], kopalnia: ['koziol', 'warg'], dom: ['wielki_glut', 'herszt'] } as Record<RodzajLochu, RodzajWroga[]>,
  /** Szansa, że zwykły potwór wpada w szał (berserker: szybszy, częstsze ciosy, czerwona poświata). */
  berserk: 0.18,
  /** Dodatkowa obstawa strażnika skrzyni. */
  obstawa: { krypta: ['zombie', 'szkielet'], podziemia: ['herszt', 'bandyta'], jaskinia: ['warg', 'koziol'], kopalnia: ['warg', 'koziol'], dom: ['bandyta', 'glut'] } as Record<RodzajLochu, RodzajWroga[]>,
  /** Kolory marmurowej sali. */
  kolory: {
    jasny: ['#ece6da', '#e3dccd', '#efe9de'], ciemny: ['#3b3542', '#332e3a', '#403946'],
    zylka: 'rgba(120,108,96,0.55)', zylkaCiemna: 'rgba(200,190,210,0.25)',
    zloto: '#d4af37', zlotoCien: '#8a6a1e', lico: '#e6dfd0', licoCien: '#aaa08d', wierzch: '#221e29', dywan: '#7a1c24', dywanCien: '#5a1219',
  },
};

/** Skrzynia na ukrytym poziomie: szansa na coś lepszego (przedmioty jeszcze dopracujemy). */
export const SKRZYNIA_UKRYTA = { monety: 2, exp: 2, diament: 3, przedmiot: 1, drugi: 0.6, jakosci: [0, 6, 24, 40, 30] as const };

/** Jaskinie i kopalnie nie mają schodów: wychodzi się po linie z kopca pod dziurą w stropie, w głąb prowadzi dziura. */
export const OTWORY_TEKSTY = {
  zszedl: (n: string) => tx(`🕯 ${n}. Ciemno, wilgotno… Nad kopcem za tobą wisi lina – tędy wrócisz na górę.`, `🕯 ${n}. Dark and damp… A rope hangs over the mound behind you – that is your way back up.`),
  get wyjsc() { return tx('⬆ Dziura w stropie', '⬆ Hole in the roof'); },
  get wyjscie() { return tx('Lina w górę', 'Rope up'); },
  get wDol() { return tx('Dziura w głąb', 'Hole down'); },
  zejdzPytanie: (n: number) => tx(`Dziura prowadzi głębiej, na poziom -${n}. Im niżej, tym groźniej – i tym bogatsza skrzynia na dnie.\n\nZejść?`, `The hole leads deeper, to level -${n}. The lower you go, the more dangerous it gets – and the richer the chest at the bottom.\n\nGo down?`),
  get mocniejszePietro() { return tx('\n\nNiżej przeciwnicy szybciej podchodzą i mocniej biją. Po linie możesz wrócić.', '\n\nEnemies below close in faster and hit harder. You can climb back up the rope.'); },
};

export const LOCH_TEKSTY = {
  get schodze() { return tx('🕯 Schodzę', '🕯 Go down'); },
  get nieTeraz() { return tx('Nie teraz', 'Not now'); },
  get wWalce() { return tx('Najpierw skończ walkę.', 'Finish the fight first.'); },
  zszedl: (n: string) => tx(`🕯 ${n}. Ciemno, wilgotno… Schody za tobą prowadzą z powrotem na górę.`, `🕯 ${n}. Dark and damp… The stairs behind you lead back up.`),
  get wyjsc() { return tx('⬆ Schody na powierzchnię', '⬆ Stairs to the surface'); },
  wyjscPytanie: (zostalo: number) => zostalo > 0
    ? tx(`W lochu wciąż czai się ${zostalo === 1 ? 'jeden potwór' : `${zostalo} potworów`}. Wyjść na powierzchnię?`, `${zostalo === 1 ? 'One monster still lurks' : `${zostalo} monsters still lurk`} in the dungeon. Go up to the surface?`)
    : tx('Wyjść na powierzchnię?', 'Go up to the surface?'),
  get wychodze() { return tx('⬆ Wychodzę', '⬆ Go up'); },
  get zostaje() { return tx('Zostaję', 'Stay'); },
  get wyszedl() { return tx('☀ Znów na powierzchni.', '☀ Back on the surface.'); },
  get skrzynia() { return tx('🧰 Skrzynia', '🧰 Chest'); },
  get skrzyniaZamknieta() { return tx('Skrzynię pilnują – najpierw pokonaj strażnika i jego obstawę.', 'The chest is guarded – beat its guardian and the escort first.'); },
  get skrzyniaPusta() { return tx('Skrzynia jest pusta. Skarb wraca po 24 godzinach.', 'The chest is empty. Treasure returns after 24 hours.'); },
  skrzyniaOtwarta: (co: string) => tx(`Wieko skrzypi… W środku:\n\n${co}`, `The lid creaks… Inside:\n\n${co}`),
  get zabrane() { return tx('Zabieram', 'Take it'); },
  get komnataCzysta() { return tx('🕯 W tej części lochu cicho.', '🕯 This part of the dungeon is quiet.'); },
  get wszystko() { return tx('🏆 Loch oczyszczony! Skrzynia czeka w najdalszej komnacie.', '🏆 Dungeon cleared! The chest waits in the farthest chamber.'); },
  get straznik() { return tx('☠ Coś wielkiego pilnuje tu skrzyni…', '☠ Something big guards the chest here…'); },
  get straznikPokonany() { return tx('🧰 Strażnik pokonany – skrzynia stoi otworem!', '🧰 Guardian beaten – the chest is open!'); },
  get oczyszczony() { return tx('🏆 Loch oczyszczony!', '🏆 Dungeon cleared!'); },
  get zloto() { return tx('złota', 'gold'); },
  get mikstura() { return tx('mikstura leczenia', 'healing potion'); },
  get diament() { return tx('💎 diament!', '💎 a diamond!'); },
  poziom: (n: number) => tx(`poziom -${n}`, `level -${n}`),
  get zejdzNizej() { return tx('⬇ Zejście w głąb', '⬇ Way down'); },
  zejdzPytanie: (n: number, ukryty: boolean) => ukryty
    ? tx(`Za gruzem ciemne schody prowadzą jeszcze niżej – na poziom -${n}. Tu chyba nikt nie schodził od wieków…\n\nZejść?`, `Behind the rubble, dark stairs lead even deeper – to level -${n}. Nobody seems to have gone down here for ages…\n\nGo down?`)
    : tx(`Schody prowadzą głębiej, na poziom -${n}. Im niżej, tym groźniej – i tym bogatsza skrzynia na dnie.\n\nZejść?`, `The stairs lead deeper, to level -${n}. The lower you go, the more dangerous it gets – and the richer the chest at the bottom.\n\nGo down?`),
  get mocniejszePietro() { return tx('\n\nNiżej przeciwnicy szybciej podchodzą i mocniej biją. Tymi schodami możesz wrócić.', '\n\nEnemies below close in faster and hit harder. You can return by these stairs.'); },
  get ryzykoZejscia() { return tx('\n\nPotwory mogą Cię zaatakować od razu po zejściu.', '\n\nMonsters can attack as soon as you go down.'); },
  get schodzeNizej() { return tx('⬇ Schodzę', '⬇ Go down'); },
  get wyzej() { return tx('⬆ Schody w górę', '⬆ Stairs up'); },
  wyzejPytanie: (n: number) => n > 0 ? tx(`Wrócić na poziom -${n}?`, `Go back up to level -${n}?`) : tx('Wyjść na powierzchnię?', 'Go up to the surface?'),
  get scianaPeka() { return tx('Ściana się kruszy…', 'The wall crumbles…'); },
  get scianaOdkryta() { return tx('🕳 Luźna ściana runęła – za nią schody w głąb!', '🕳 The loose wall caved in – stairs lead deeper behind it!'); },
  get zejscieNizej() { return tx('Zejście', 'Way down'); },
  pietroDomu: (n: number) => n === 0 ? tx('piwnica', 'cellar') : n === 1 ? tx('parter', 'ground floor') : tx(`${n - 1}. piętro`, `floor ${n - 1}`),
  get schodyWGore() { return tx('⬆ Schody na górę', '⬆ Stairs up'); },
  get schodyWDol() { return tx('⬇ Schody w dół', '⬇ Stairs down'); },
  get doPiwnicy() { return tx('⬇ Zejście do piwnicy', '⬇ Down to the cellar'); },
  get drzwiNaUlice() { return tx('🚪 Drzwi na ulicę', '🚪 Door to the street'); },
  domPrzejdz: (n: number) => n === 0
    ? tx('Strome schody prowadzą do piwnicy. Pachnie stęchlizną, a na dole ktoś szura.\n\nZejść?', 'Steep steps lead down to the cellar. It smells musty, and something shuffles below.\n\nGo down?')
    : n === 1 ? tx('Wrócić na parter?', 'Go back to the ground floor?')
      : tx(`Schody na ${n - 1}. piętro. Im wyżej, tym groźniej – a skrzynia z łupem czeka gdzieś na górze.\n\nIść?`, `Stairs to floor ${n - 1}. The higher you go, the more dangerous – and the chest of loot waits somewhere at the top.\n\nGo?`),
  get wyjscDom() { return tx('Wyjść z domu na ulicę?', 'Leave the house for the street?'); },
  get idzDom() { return tx('Idę', 'Go'); },
  domWejscie: (klasa: number) => tx(['\n\nZ wyglądu – nic groźnego.', '\n\nWygląda na niełatwą przeprawę.', '\n\nLepiej się przygotuj – to wygląda groźnie.'][Math.max(0, Math.min(2, klasa - 1))], ['\n\nIt doesn\'t look too dangerous.', '\n\nIt looks like a tough fight.', '\n\nBetter be ready – this looks dangerous.'][Math.max(0, Math.min(2, klasa - 1))]),
  get uciekajTytul() { return tx('🏃 Ucieczka z lochu', '🏃 Escape the dungeon'); },
  get uciekajPytanie() { return tx('Na pewno chcesz uciec na powierzchnię? Wrócisz przy wejściu do lochu.', 'Do you really want to run back to the surface? You will come out by the dungeon\'s entrance.'); },
  get uciekam() { return tx('🏃 Uciekam', '🏃 Run'); },
  get marmur() { return tx('✨ Marmurowa sala… Ktoś tu kiedyś mieszkał w przepychu. I wciąż czegoś pilnuje.', '✨ A marble hall… Someone once lived here in splendour. And something still keeps watch.'); },
  get uciekaszNapis() { return tx('Uciekasz na powierzchnię…', 'Running back to the surface…'); },
  get misyjna() { return tx('Na dnie skrzyni, pod złotem, leży to, po co tu przyszedłeś:', 'At the bottom of the chest, under the gold, lies what you came for:'); },
};

/**
 * Wielopoziomowe podziemia (atlas bestiariusza, etap 5): w piwnicy części zajętych domów jest wyrwa w podłodze –
 * zejście do naturalnej jaskini pod domem (−2 … −5; piwnica to −1). Jaskinia jest liczona z numeru domu
 * (ten sam dom tego dnia = ta sama jaskinia). Na poziomie `skrotNa` stoi stary szyb z drabiną: użyty od środka
 * odblokowuje skrót na ten dzień – od domu można zejść szybem od razu na ten poziom (bez zapisu pozycji pod ziemią).
 * WARTOŚCI DO TESTU.
 */
export const GLEBIA = {
  /** Szansa, że piwnica zajętego domu ma wyrwę. */
  szansa: 0.6,
  /** Poziomów jaskini pod piwnicą [od, do] (losowo z numeru domu). */
  poziomy: [2, 4] as [number, number],
  /** Klasa trudności: piwnica + tyle na każdy poziom jaskini (BALANS_PIETER kończy się na 6). */
  naPoziom: 1,
  /** Na którym poziomie jaskini stoi szyb ze skrótem (jeśli jaskinia jest płytsza – na ostatnim). */
  skrotNa: 2,
  /** Pierwsza grupa każdego poziomu ma elitę z tej listy. */
  elity: ['tkaczka', 'stary_kopacz', 'szczurzy_krol'] as RodzajWroga[],
  /** Udział pająków („świeże sieci”) i kopaczy w zwykłych grupach jaskini pod domem. */
  pajaki: 0.3,
  kopacze: 0.2,
};

/** Klasa trudności poziomu jaskini pod domem (g = 1 … poziomy). */
export function klasaGlebi(klasaDomu: number, g: number) {
  return klasaDomu + DOM.piwnicaPlus + GLEBIA.naPoziom * g;
}

export const GLEBIA_TEKSTY = {
  get wyrwa() { return tx('🕳 Wyrwa w podłodze', '🕳 A breach in the floor'); },
  get wyrwaPytanie() { return tx('Podłoga się tu zapadła. W dole ciemno, ciągnie chłodem i wilgocią, coś szeleści w pajęczynach. To już nie piwnica – to jaskinia.\n\nTam będzie trudniej.', 'The floor has caved in here. Below it is dark, cold and damp, something rustles in the webs. This is no cellar any more – it is a cave.\n\nIt will be harder down there.'); },
  get schodzeWyrwa() { return tx('🕳 Schodzę w wyrwę', '🕳 Climb down'); },
  get wyrwaWidac() { return tx('W kącie piwnicy podłoga się osuwa… Spod spodu ciągnie chłodem.', 'In a corner of the cellar the floor is crumbling… Cold air rises from below.'); },
  get domZWyrwa() { return tx('\n\nZ piwnicy czuć wilgoć i chłód, jakby coś się tam osuwało.', '\n\nThe cellar smells damp and cold, as if something down there were caving in.'); },
  get jaskiniaPodDomem() { return tx('Jaskinia pod domem', 'Cave under the house'); },
  glebokosc: (g: number) => `−${g + 1}`,
  get doPiwnicy() { return tx('⬆ Do piwnicy', '⬆ Up to the cellar'); },
  get doPiwnicyPytanie() { return tx('Wspinasz się po osypisku z powrotem do piwnicy domu.', 'You climb the rubble back up into the house\'s cellar.'); },
  get wspinamSie() { return tx('⬆ Wspinam się', '⬆ Climb up'); },
  zejdzGlebiej: (g: number) => tx(`Korytarz opada dalej w dół, na ${GLEBIA_TEKSTY.glebokosc(g)}. Głębiej jest groźniej.`, `The passage slopes further down, to ${GLEBIA_TEKSTY.glebokosc(g)}. Deeper is more dangerous.`),
  wyzejJaskini: (g: number) => tx(`Wracasz wyżej, na ${GLEBIA_TEKSTY.glebokosc(g)}.`, `You go back up to ${GLEBIA_TEKSTY.glebokosc(g)}.`),
  get szyb() { return tx('🪜 Stary szyb', '🪜 Old shaft'); },
  get szybOdkryty() { return tx('Stara drabina w szybie prowadzi prosto na powierzchnię, pod sam dom. Ktoś ją kiedyś tu postawił i zapomniał.\n\nSkrót jest odblokowany: dziś możesz zejść tym szybem od razu na ten poziom.', 'An old ladder in the shaft goes straight up to the surface, right by the house. Someone left it here long ago.\n\nShortcut unlocked: today you can climb down this shaft straight to this level.'); },
  get szybZnany() { return tx('Drabina w szybie prowadzi prosto na powierzchnię, pod dom.', 'The ladder in the shaft goes straight up to the surface, by the house.'); },
  get wychodzeSzybem() { return tx('🪜 Wychodzę szybem', '🪜 Climb out'); },
  get skrotOdblokowany() { return tx('🪜 Skrót odblokowany – dziś zejdziesz tu prosto z domu.', '🪜 Shortcut unlocked – today you can come straight here from the house.'); },
  szybemNa: (g: number) => tx(`🪜 Szybem na ${GLEBIA_TEKSTY.glebokosc(g)}`, `🪜 Shaft to ${GLEBIA_TEKSTY.glebokosc(g)}`),
  get domZeSkrotem() { return tx('\n\nZa domem widać wylot starego szybu, który sam odkopałeś.', '\n\nBehind the house you can see the mouth of the old shaft you uncovered.'); },
};
