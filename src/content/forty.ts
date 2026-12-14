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
export const FORT_PILOTAZ: { id: string; mapa: string; lat: number; lon: number; zaloga: 'tryby' | 'choragwie' }[] = [
  // Atlas: miejsce 1 = Klan Żarowych Trybów, miejsce 2 = Bractwo Czarnej Chorągwi.
  { id: 'milocin-1', mapa: 'lublin', lat: 51.272, lon: 22.31, zaloga: 'tryby' },
  { id: 'milocin-2', mapa: 'lublin', lat: 51.288, lon: 22.312, zaloga: 'choragwie' },
];

export type Zaloga = 'tryby' | 'choragwie';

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
}

export const ZALOGI: Record<Zaloga, OpisZalogi> = {
  tryby: {
    waga: 0.62, nazwa: { pl: 'Klan Żarowych Trybów', en: 'the Glowcog Clan' },
    warta: ['krasnolud_wartownik'], strzelec: 'krasnolud_kusznik', majster: 'krasnolud_majster', szef: 'krasnolud_wodz', obstawa: 'krasnolud_wartownik',
    mur: 'kamien', proporzec: '#c06a2a',
  },
  choragwie: {
    waga: 0.38, nazwa: { pl: 'Wolne Chorągwie', en: 'the Free Banners' },
    warta: ['bandyta'], strzelec: 'bandyta', majster: 'herszt', szef: 'wielki_herszt', obstawa: 'bandyta',
    mur: 'bale', proporzec: '#8a2a24',
  },
};

/** Teksty fortu (PL/EN). */
export const FORT_TEKSTY = {
  znak: (z: string) => ({ pl: `⚑ Fort: ${z}. Brama przed tobą – warta czuwa.`, en: `⚑ A fort of ${z}. The gate is ahead – the guards are watching.` }),
  wejscie: (z: string) => ({ pl: `Wszedłeś za mur. To osada ${z} – dalej od bramy patrole są liczniejsze.`, en: `You are inside the wall. This settlement belongs to ${z} – further from the gate the patrols grow stronger.` }),
  sklad: { pl: 'Skład części', en: 'Parts store' },
  skladPusty: { pl: 'Wóz pilnują jeszcze strażnicy.', en: 'The cart is still guarded.' },
  skladOk: { pl: 'Uwalniasz zatrzymany wóz – w skrzyni zostało coś dla ciebie.', en: 'You free the held cart – something in the crate is yours.' },
  maszyna: { pl: 'Ciepła maszyna', en: 'Warm machine' },
  wozownia: { pl: 'Wozownia z ładunkiem', en: 'Coach house with the cargo' },
  maszynaStraz: { pl: 'Majster i kusznik nie dadzą ci podejść.', en: 'The foreman and the crossbowman won’t let you near.' },
  maszynaOk: { pl: 'Zakręcasz zawór i wyciągasz rozgrzany rdzeń – maszyna stygnie z sykiem.', en: 'You close the valve and pull out the glowing core – the machine cools with a hiss.' },
  wozowniaOk: { pl: 'Odzyskujesz ładunek z wozowni.', en: 'You recover the cargo from the coach house.' },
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
  // Warta pokojowa (właściciel 14.12.2026): nie atakuje, dopóki nikt jej nie zaatakuje; mówi, że to ich ziemia.
  wartaTytul: (tryby: boolean) => (tryby ? { pl: 'Wartownik klanu', en: 'Clan sentry' } : { pl: 'Wartownik Chorągwi', en: 'Banner sentry' }),
  wartaZakaz: (z: string, tryby: boolean) => (tryby
    ? { pl: `Stój, wędrowcze! To ziemia – ${z}. Obcym wstęp wzbroniony, brama zostaje zamknięta. Idź swoją drogą, a nikt cię nie tknie.`, en: `Halt, traveller! This is the land of ${z}. No outsiders – the gate stays shut. Go your way and no one will touch you.` }
    : { pl: `Hola! Teren – ${z}. Obcych nie wpuszczamy. Zawracaj, póki proszę grzecznie.`, en: `Oi! This is ${z} ground. No strangers allowed. Turn back while I'm still asking nicely.` }),
  wartaWpuszcza: (tryby: boolean) => (tryby
    ? { pl: 'Starszyzna wie o tobie. Przechodź – brama otworzy się, gdy jej dotkniesz.', en: 'The elders know of you. Pass – the gate will open at your hand.' }
    : { pl: 'Herszt mówił, że przyjdziesz. Właź, tylko bez sztuczek.', en: 'The chief said you’d come. Get in – and no tricks.' }),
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
