// Forty osadnicze (atlas, etap 6): skupisko domów na odludziu otoczone murem przez klan. Liczby i teksty tutaj,
// planer w src/forty/plan.ts (czysta funkcja mapy i ziarna – ten sam fort u wszystkich i po każdym wczytaniu),
// gra w src/scenes/Forty.ts. Decyzje właściciela (13.12.2026): brak fortu w promieniu 3 km od domu gracza, cykl
// wyzwolenia do następnego logowania, krasnoludy z ich „ciepłymi maszynami” (bez słowa „arkion” przed wiedzą),
// mur do chodzenia jako osobny poziom narysowany jak piwnica na tle zdjęcia fortu z góry.
import type { RodzajWroga } from './fabula';

export const FORT = {
  /** Zmiana tej liczby przesuwa wszystkie forty (ziarno). */
  wersja: 2,
  /** Kratka losowania: w każdej najwyżej jeden fort. */
  kratkaM: 3000,
  /** Fort stoi środkiem co najmniej tyle od brzegu kratki (forty sąsiednich kratek się nie stykają). */
  odBrzeguM: 300,
  /** Szansa kratki, w której jest pasujące skupisko. */
  szansa: 0.55,
  /** Domy skupiska: obrys od…do m² (bez szop i bez ogromnych hal). */
  minM2: 50,
  maksM2: 1500,
  /** Dwa domy należą do skupiska, gdy ich ramki dzieli najwyżej tyle. */
  grupujM: 26,
  /** Ile domów bierze fort (preferencja: kilkanaście), najmniej ile musi stać w środku. */
  domow: [12, 24] as [number, number],
  minDomow: 9,
  /**
   * Odludzie: najwyżej tyle budynków w promieniu 1 km i 2 km od środka skupiska (zmierzone na mapie Lublina: Miłocin
   * 309 / 996, Jastków 565 / 1409, przedmieścia Lublina 500–1000 / 3000+). Zwarte miasto i jego skraj odpadają.
   */
  odludzie: [[1000, 700], [2000, 1500]] as [number, number][],
  /**
   * Odludzie także jako udział (%) powierzchni budynków w 1 i 2 km (tylko drugie podejście, gdy zwykłe nie dało fortu):
   * forty Lublina mają w 2 km 0,4–2,3 %, gęsta wieś Rwandy czy Kilimandżaro 1,2–2,3 %, przedmieścia 4–12 %.
   */
  odludzieUdzial: [[1000, 3], [2000, 2.5]] as [number, number][],
  /** Drugie podejście: ziarna 7…ziaren, potem skupisko luźniejsze (grupujM), najwyżej drogich prób z rastrem. */
  drugie: { ziaren: 30, grupujM: 45, drogich: 6 },
  /** Mur tyle od ścian domów (obwiednia całego skupiska – jeden zwarty obwód jak w obozach). */
  marginesM: 9,
  /** Mur: tyle kierunków od środka (wierzchołków obrysu), fala na zewnątrz (udział promienia), najdalej od środka. */
  boki: 72,
  fala: 0.1,
  maksPromienM: 240,
  /** Zapas rastra planera wokół skupiska (mur może wciągnąć sąsiednie budynki). */
  zapasRastraM: 130,
  /** Linie tranzytowe zostają poza murem z tym zapasem od krawędzi (neutralny przejazd). */
  tranzyt: ['major', 'medium', 'rail', 'river'] as string[],
  odTraktuM: 16,
  /** Linie, które przechodzą przez mur bramą. */
  bramne: ['minor', 'service', 'track', 'pedestrian'] as string[],
  /** Bramy bliżej siebie niż tyle łączą się w jedną. */
  laczBramyM: 22,
  /** Najwięcej bram (reszta dróg przez mur zostaje zamknięta). */
  maksBram: 6,
  /** Szerokość bramy (co najmniej). */
  bramaM: 5,
  /** Pal palisady co tyle metrów (jak w obozach). */
  palCoM: 1.05,
  /** Brak fortu w promieniu od domu gracza (właściciel). */
  odDomuKm: 3,
  /** Kratka rastra planera (m). */
  kratkaRastraM: 2,
  /** Ile wież najwyżej (przy bramach i w narożnikach). */
  wiez: 4,
  /** Na jedną grupę patrolu tyle domów. */
  domowNaPatrol: 7,
  /** Tyle ciosów rozbija zamknięte wrota (właściciel 14.12.2026). */
  ciosowBramy: 3,
  /** Wartownicy na murze (dekoracja): ilu chodzi, z jaką prędkością (px mapy na s) i po jakim odcinku muru (m). */
  naMurze: { ile: 3, predkosc: 9, odcinekM: 45 },
  /**
   * Pomost na poziomie muru (src/forty/mur.ts): połowa szerokości w kratkach muru (T_MURU = 4 px mapy) i lekkie falowanie
   * brzegu (kratki; dwie wolne fale wzdłuż chodnika) – brzeg ma iść gładko po skosie, nie schodkami (właściciel, 15.12.2026).
   */
  pomost: { pol: 1.7, fala: [0.12, 0.07] as [number, number], zapas: 0.9 },
  /** Siła obsady: mnożnik życia/ciosu stworów (głębiej mocniej). */
  moc: { brama: 1, patrol: 1.15, sklad: 1.1, maszyna: 1.25, rada: 1.4, mur: 1.2 },
  /** Nagroda za wyzwolenie (złoto i EXP), za skład i za zatrzymanie maszyny. */
  nagroda: { wyzwolenie: { zloto: 260, exp: 420 }, sklad: { zloto: 60, exp: 90 }, maszyna: { zloto: 90, exp: 140 } },
  /** Bohater w forcie: komunikat raz na wejście, warta reaguje dopiero w tym promieniu od swojego miejsca. */
  zasiegWartyM: 26,
  /** Dalej niż tyle od fortu – stwory sprzątane (chyba że walczą). */
  sprzatajM: 420,
};

/**
 * Pilotaż (atlas, etap 6): dwa fragmenty Miłocina (gm. Jastków) na mapie Lublina – fort zawsze, skupisko od domu
 * najbliższego punktu. Kratka z pilotem nie dostaje zwykłego fortu. 1: zwarta zabudowa przy bocznej ulicy na południe
 * od Nałęczowskiej; 2: domy przy rowach melioracyjnych w dolinie Ciemięgi (północny skraj).
 */
export const FORT_PILOTAZ: { id: string; mapa: string; lat: number; lon: number; zaloga: Zaloga }[] = [
  // Atlas: miejsce 1 = Klan Żarowych Trybów, miejsce 2 = Bractwo Czarnej Chorągwi.
  { id: 'milocin-1', mapa: 'lublin', lat: 51.272, lon: 22.31, zaloga: 'tryby' },
  { id: 'milocin-2', mapa: 'lublin', lat: 51.288, lon: 22.312, zaloga: 'choragwie' },
];

export type Zaloga = 'tryby' | 'choragwie' | 'rabusie' | 'kajmany';

type T = { pl: string; en: string };

export interface OpisZalogi {
  waga: number;
  nazwa: { pl: string; en: string };
  /** Kto stoi przy bramie, na patrolu, przy maszynie/wozowni, przy radzie (szef + obstawa). */
  warta: RodzajWroga[];
  strzelec: RodzajWroga;
  majster: RodzajWroga;
  szef: RodzajWroga;
  obstawa: RodzajWroga;
  /** Wygląd muru: kamienny cokół z mosiężnymi okuciami (krasnoludy) albo palisada z bali. */
  mur: 'kamien' | 'bale';
  /** Kolor proporców (tryby: miedź, chorągwie: wyblakła czerwień). */
  proporzec: string;
  /** Gdzie na świecie ta załoga obsadza forty (brak = wszędzie). Właściciel, 14.12.2026: krasnoludy tylko w Europie. */
  obszar?: (lat: number, lon: number) => boolean;
  /** Obszar świata, który ta załoga ma na wyłączność (Wolne Chorągwie stoją tylko tam, gdzie nikt go nie ma). */
  region?: ObszarSwiata;
  /** Mieszkańcy domu rady i muru (content/lochy.ts DOM_FRAKCJE). */
  frakcja: import('./przejete').Frakcja;
  /** Co stoi przed największym domem: ciepła maszyna, wozownia z ładunkiem, drezyna parowa (src/forty/rysunki.ts). */
  skarb: 'maszyna' | 'wozownia' | 'drezyna' | 'szopa';
  /** Rekwizyt przy skarbie (siedliska/rysunki.ts). */
  rekwizyt: 'zwoje' | 'lup';
  teksty: {
    wartaTytul: T; wartaZakaz: (z: string) => T; wartaWpuszcza: T;
    skarb: T; skarbKrotko: T; skarbOk: T; skarbStraz: T;
  };
}

/** Europa geograficzna, z grubsza (lon, lat): od Azorów i Islandii po Ural, bez Afryki Północnej, Anatolii,
 *  Kaukazu i Cypru; greckie wyspy przy Turcji i Tracja (Stambuł po europejskiej stronie Bosforu) w środku. */
const EUROPA: [number, number][] = [
  [-31, 40], [-25, 72], [60, 72], [60, 51], [51.5, 47], [47, 44], [41.5, 43], [35, 42.6], [29.15, 41.25], [29.0, 40.95],
  [26.4, 40.2], [26.6, 39.5], [26.25, 38.6], [27.1, 37.75], [27.4, 36.9], [28.3, 36.1], [28.5, 35.5], [26.5, 34.7],
  [23, 34.7], [14.5, 35.7], [11.7, 37.0], [8.0, 38.7], [-1.5, 37.2], [-5.6, 35.95], [-9.8, 36.1], [-31, 36.5],
];
export function wEuropie(lat: number, lon: number) {
  let c = false;
  for (let i = 0, j = EUROPA.length - 1; i < EUROPA.length; j = i++) {
    const [xi, yi] = EUROPA[i], [xj, yj] = EUROPA[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Wygląd muru fortu (siedliska/rysunki.ts rysujMur: kamien, bale; siedliska/muryRegionow.ts: reszta). */
export type StylMuru = 'kamien' | 'bale' | 'bambus' | 'glina' | 'adobe' | 'laterit' | 'japonski' | 'palmy';

/** Obszary świata dla fortów (właściciel 15.12.2026 przyjął propozycję docs/atlas/ETAP6_zalogi_swiata.md): każdy ma
 *  swój mur, później swoją załogę. Granice z grubsza (prostokąty lon/lat), sprawdzane po kolei. */
export type ObszarSwiata = 'europa' | 'chiny' | 'japonia' | 'azja_pd_wsch' | 'indie' | 'bliski_wschod' | 'afryka' | 'meksyk_andy' | 'brazylia' | 'ameryka_pn' | 'inne';

const miedzy = (v: number, a: number, b: number) => v >= a && v <= b;
export function obszarSwiata(lat: number, lon: number): ObszarSwiata {
  if (wEuropie(lat, lon)) return 'europa';
  // Korea; Japonia z Riukiu (bez Kraju Nadmorskiego Rosji i północy Korei nad Hokkaido).
  if (miedzy(lon, 124.5, 131) && miedzy(lat, 33, 43)) return 'japonia';
  if (miedzy(lon, 126, 146) && miedzy(lat, 30, 46) && !(lon < 139.5 && lat > 41.5)) return 'japonia';
  if (miedzy(lon, 122.9, 131.5) && miedzy(lat, 24, 30.5)) return 'japonia';
  // Indie, Pakistan na wschód od Indusu, Nepal, Bangladesz, Sri Lanka (Tybet zostaje w Chinach).
  if (miedzy(lon, 68, 92.3) && miedzy(lat, 5, 36) && (lat <= 28 || (lon <= 80 && lat <= 36) || (lat <= 30.4 && lon < 88.2))) return 'indie';
  // Azja Płd.-Wsch.: Półwysep Indochiński oraz wyspy (Indonezja, Malezja, Filipiny).
  if (miedzy(lon, 92.3, 110) && miedzy(lat, -11, 23.5)) return 'azja_pd_wsch';
  if (miedzy(lon, 95, 141) && miedzy(lat, -11, 21)) return 'azja_pd_wsch';
  // Bliski Wschód, Kaukaz, Azja Środkowa, Afryka Północna (z Sahelem do 15°).
  if (miedzy(lon, 25, 63) && miedzy(lat, 12, 44)) return 'bliski_wschod';
  if (miedzy(lon, 46, 80) && miedzy(lat, 29, 55) && !(lon >= 74.5 && lat < 40.5)) return 'bliski_wschod'; // bez Kaszgaru
  if (miedzy(lon, -18, 35) && miedzy(lat, 15, 38)) return 'bliski_wschod';
  if (miedzy(lon, -18, 52) && miedzy(lat, -35, 15)) return 'afryka';
  // Meksyk, Ameryka Środkowa i Karaiby, Andy (na zachód od 66°W); na wschód od nich Brazylia i Amazonia.
  if (miedzy(lon, -118, -86.5) && miedzy(lat, 14, 32.7)) return 'meksyk_andy';
  if (miedzy(lon, -93, -59) && miedzy(lat, 7, 23.6)) return 'meksyk_andy';
  if (miedzy(lon, -82, -66) && miedzy(lat, -56, 12.5)) return 'meksyk_andy';
  if (miedzy(lon, -66, -34) && miedzy(lat, -34, 6) && (lat > -24 || lon > -56)) return 'brazylia';
  if (miedzy(lon, -170, -50) && miedzy(lat, 24, 84)) return 'ameryka_pn';
  // Chiny, Mongolia, Tajwan (bez Syberii i Kraju Nadmorskiego).
  if (miedzy(lon, 73, 135) && miedzy(lat, 18, 50) && !(lon > 131 && lat > 42)) return 'chiny';
  return 'inne';
}

/** Mur obszaru (dla załóg innych niż krasnoludy, które zawsze mają kamień). */
export const MUR_OBSZARU: Record<ObszarSwiata, StylMuru> = {
  europa: 'bale', chiny: 'bambus', japonia: 'japonski', azja_pd_wsch: 'bambus', indie: 'laterit', bliski_wschod: 'adobe',
  afryka: 'glina', meksyk_andy: 'adobe', brazylia: 'palmy', ameryka_pn: 'bale', inne: 'bale',
};

/** Mur fortu tej załogi w tym miejscu świata (brak położenia = mur załogi). */
export function stylMuru(zaloga: Zaloga, ll: { lat: number; lon: number } | null): StylMuru {
  const z = ZALOGI[zaloga].mur;
  if (z === 'kamien' || !ll) return z;
  return MUR_OBSZARU[obszarSwiata(ll.lat, ll.lon)];
}

export const ZALOGI: Record<Zaloga, OpisZalogi> = {
  tryby: {
    waga: 0.62, nazwa: { pl: 'Klan Żarowych Trybów', en: 'the Glowcog Clan' },
    warta: ['krasnolud_wartownik'], strzelec: 'krasnolud_kusznik', majster: 'krasnolud_majster', szef: 'krasnolud_wodz', obstawa: 'krasnolud_wartownik',
    mur: 'kamien', proporzec: '#c06a2a', obszar: wEuropie, frakcja: 'krasnoludy', skarb: 'maszyna', rekwizyt: 'zwoje',
    teksty: {
      wartaTytul: { pl: 'Wartownik klanu', en: 'Clan sentry' },
      wartaZakaz: (z) => ({ pl: `Stój, wędrowcze! To ziemia – ${z}. Obcym wstęp wzbroniony, brama zostaje zamknięta. Idź swoją drogą, a nikt cię nie tknie.`, en: `Halt, traveller! This is the land of ${z}. No outsiders – the gate stays shut. Go your way and no one will touch you.` }),
      wartaWpuszcza: { pl: 'Starszyzna wie o tobie. Przechodź – brama otworzy się, gdy jej dotkniesz.', en: 'The elders know of you. Pass – the gate will open at your hand.' },
      skarb: { pl: 'Ciepła maszyna', en: 'Warm machine' }, skarbKrotko: { pl: 'Zatrzymaj', en: 'Stop it' },
      skarbOk: { pl: 'Zakręcasz zawór i wyciągasz rozgrzany rdzeń – maszyna stygnie z sykiem.', en: 'You close the valve and pull out the glowing core – the machine cools with a hiss.' },
      skarbStraz: { pl: 'Majster i kusznik nie dadzą ci podejść.', en: 'The foreman and the crossbowman won’t let you near.' },
    },
  },
  choragwie: {
    waga: 0.38, nazwa: { pl: 'Wolne Chorągwie', en: 'the Free Banners' },
    warta: ['bandyta'], strzelec: 'bandyta', majster: 'herszt', szef: 'wielki_herszt', obstawa: 'bandyta',
    mur: 'bale', proporzec: '#8a2a24', frakcja: 'bandyci', skarb: 'wozownia', rekwizyt: 'lup',
    // Wszędzie tam, gdzie obszar świata nie ma jeszcze własnej załogi.
    obszar: (lat, lon) => !REGIONY_ZALOG.has(obszarSwiata(lat, lon)),
    teksty: {
      wartaTytul: { pl: 'Wartownik Chorągwi', en: 'Banner sentry' },
      wartaZakaz: (z) => ({ pl: `Hola! Teren – ${z}. Obcych nie wpuszczamy. Zawracaj, póki proszę grzecznie.`, en: `Oi! This is ${z} ground. No strangers allowed. Turn back while I'm still asking nicely.` }),
      wartaWpuszcza: { pl: 'Herszt mówił, że przyjdziesz. Właź, tylko bez sztuczek.', en: 'The chief said you’d come. Get in – and no tricks.' },
      skarb: { pl: 'Wozownia z ładunkiem', en: 'Coach house with the cargo' }, skarbKrotko: { pl: 'Odzyskaj', en: 'Recover' },
      skarbOk: { pl: 'Odzyskujesz ładunek z wozowni.', en: 'You recover the cargo from the coach house.' },
      skarbStraz: { pl: 'Herszt i jego ludzie nie dadzą ci podejść.', en: 'The chief and his men won’t let you near.' },
    },
  },
  // Ameryka Północna (właściciel 15.12.2026 przyjął propozycję docs/atlas/ETAP6_zalogi_swiata.md): banda z Doliny –
  // parowe pistolety, dynamit, herszt w cylindrze; skarbem jest drezyna parowa z łupem.
  rabusie: {
    waga: 1, nazwa: { pl: 'Parowi Rabusie z Doliny', en: 'the Steam Robbers of the Valley' },
    warta: ['rabus_zabijaka'], strzelec: 'rabus_rewolwerowiec', majster: 'rabus_dynamitard', szef: 'rabus_herszt', obstawa: 'rabus_zabijaka',
    mur: 'bale', proporzec: '#b08a2a', region: 'ameryka_pn', obszar: (lat, lon) => obszarSwiata(lat, lon) === 'ameryka_pn',
    frakcja: 'rabusie', skarb: 'drezyna', rekwizyt: 'lup',
    teksty: {
      wartaTytul: { pl: 'Wartownik z Doliny', en: 'Valley lookout' },
      wartaZakaz: (z) => ({ pl: `Stój, przybyszu. To ziemia – ${z}. Brama zamknięta, a moi chłopcy mają parę w lufach. Zawracaj, póki dzień ładny.`, en: `Hold it, stranger. This here’s ${z} land. The gate’s shut and my boys have steam in their barrels. Turn back while the day’s still nice.` }),
      wartaWpuszcza: { pl: 'Szef mówił, że będziesz. Wchodź – i trzymaj ręce tam, gdzie je widzę.', en: 'The boss said you’d come. Come in – and keep your hands where I can see them.' },
      skarb: { pl: 'Drezyna parowa z łupem', en: 'Steam handcar with the loot' }, skarbKrotko: { pl: 'Zabierz łup', en: 'Take the loot' },
      skarbOk: { pl: 'Zakręcasz zawór drezyny i zdejmujesz plandekę – łup jest twój.', en: 'You shut the handcar’s valve and pull off the tarp – the loot is yours.' },
      skarbStraz: { pl: 'Dynamitard i rewolwerowiec nie dadzą ci podejść.', en: 'The dynamiter and the gunslinger won’t let you near.' },
    },
  },
  // Brazylia i Amazonia: kajmanoludzie z rzek – łuski jak pancerz, harpuny, mułowy kajman wynurza się spod ziemi;
  // skarbem są łodzie z łupem w szopie pod liśćmi palm.
  kajmany: {
    waga: 1, nazwa: { pl: 'Kajmanie Bractwo', en: 'the Caiman Brotherhood' },
    warta: ['kajman_straznik'], strzelec: 'kajman_harpunnik', majster: 'kajman_mulowy', szef: 'kajman_stary', obstawa: 'kajman_straznik',
    mur: 'bale', proporzec: '#3a8a5a', region: 'brazylia', obszar: (lat, lon) => obszarSwiata(lat, lon) === 'brazylia',
    frakcja: 'kajmany', skarb: 'szopa', rekwizyt: 'lup',
    teksty: {
      wartaTytul: { pl: 'Kajmani strażnik', en: 'Caiman guard' },
      wartaZakaz: (z) => ({ pl: `Sss… Stój, ciepłokrwisty. Ta rzeka i ta ziemia należą do – ${z}. Brama zostaje zamknięta. Odejdź, zanim zgłodniejemy.`, en: `Sss… Stop, warm-blood. This river and this land belong to ${z}. The gate stays shut. Leave before we get hungry.` }),
      wartaWpuszcza: { pl: 'Sss… Stary Kajman mówił o tobie. Wejdź – woda cię dziś nie zje.', en: 'Sss… The Old Caiman spoke of you. Come in – the water won’t eat you today.' },
      skarb: { pl: 'Szopa łodzi z łupem', en: 'Boat shed with the loot' }, skarbKrotko: { pl: 'Zabierz łup', en: 'Take the loot' },
      skarbOk: { pl: 'Odciągasz łodzie spod liści i otwierasz skrzynkę – łup jest twój.', en: 'You pull the boats from under the leaves and open the crate – the loot is yours.' },
      skarbStraz: { pl: 'Mułowy kajman i harpunnik nie dadzą ci podejść.', en: 'The mud caiman and the harpooner won’t let you near.' },
    },
  },
};

/** Obszary świata, które mają już własną załogę (reszta – Wolne Chorągwie). */
const REGIONY_ZALOG = new Set<ObszarSwiata>(Object.values(ZALOGI).flatMap((z) => (z.region ? [z.region] : [])));

/** Teksty fortu (PL/EN). */
export const FORT_TEKSTY = {
  znak: (z: string) => ({ pl: `⚑ Fort: ${z}. Brama przed tobą – warta czuwa.`, en: `⚑ A fort of ${z}. The gate is ahead – the guards are watching.` }),
  wejscie: (z: string) => ({ pl: `Wszedłeś za mur. To osada ${z} – dalej od bramy patrole są liczniejsze.`, en: `You are inside the wall. This settlement belongs to ${z} – further from the gate the patrols grow stronger.` }),
  sklad: { pl: 'Skład części', en: 'Parts store' },
  skladPusty: { pl: 'Wóz pilnują jeszcze strażnicy.', en: 'The cart is still guarded.' },
  skladOk: { pl: 'Uwalniasz zatrzymany wóz – w skrzyni zostało coś dla ciebie.', en: 'You free the held cart – something in the crate is yours.' },
  rada: { pl: 'Dom rady', en: 'Council house' },
  radaWejdz: { pl: 'Wejdź do domu rady', en: 'Enter the council house' },
  radaOpis: (z: string) => ({ pl: `Dom rady – tu ${z} trzyma zapasy i swoich najlepszych. Wejdziesz?`, en: `The council house – ${z} keep their stores and their best here. Go in?` }),
  schody: { pl: 'Schody na mur', en: 'Stairs to the wall walk' },
  schodyOpis: { pl: 'Drewniane schody na chodnik obronny. Na murze warta ma własny posterunek. Wchodzisz?', en: 'Wooden stairs to the wall walk. The wall has its own watch. Go up?' },
  zejscie: { pl: 'Zejdź z muru', en: 'Climb down from the wall' },
  wyzwolony: (z: string) => ({ pl: `🏳 Fort wyzwolony! ${z} odchodzi – do następnego razu.`, en: `🏳 The fort is free! ${z} withdraw – until next time.` }),
  wyzwolonyZnak: { pl: 'Fort jest wolny – do twojego następnego wejścia do gry.', en: 'The fort is free – until you next enter the game.' },
  nazwaRady: (z: string) => ({ pl: `Dom rady (${z})`, en: `Council house (${z})` }),
  mur: (z: string) => ({ pl: `Mur fortu (${z})`, en: `Fort wall (${z})` }),
  // Warta pokojowa (właściciel 14.12.2026): nie atakuje, dopóki nikt jej nie zaatakuje; mówi, że to ich ziemia –
  // słowa warty i skarbu są w ZALOGI[…].teksty.
  wartaOdchodze: { pl: 'Odchodzę', en: 'I’ll go' },
  wartaAtak: { pl: '⚔ Atakuj', en: '⚔ Attack' },
  wartaDzieki: { pl: 'Dziękuję', en: 'Thank you' },
  alarm: (z: string) => ({ pl: `⚔ Alarm! ${z} chwyta za broń – brama się otwiera, cały fort rusza na ciebie.`, en: `⚔ Alarm! ${z} take up arms – the gate opens and the whole fort comes for you.` }),
  brama: { pl: 'Brama fortu', en: 'Fort gate' },
  bramaOtworz: { pl: 'Otwórz', en: 'Open' },
  bramaZamknij: { pl: 'Zamknij', en: 'Close' },
  bramaZapukaj: { pl: 'Zapukaj', en: 'Knock' },
  bramaTrzeszczy: (n: number, z: number) => ({ pl: `Wrota trzeszczą… (${n}/${z})`, en: `The gate creaks… (${n}/${z})` }),
  bramaRozbita: { pl: 'Wrota pękają w drzazgi!', en: 'The gate splinters apart!' },
};
