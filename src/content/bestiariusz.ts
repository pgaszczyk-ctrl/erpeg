// ============================================================================
//  BESTIARIUSZ — atlas łowisk i bestiariusza, etap 2a (właściciel 13.12.2026; docs/atlas/ETAP0_opinia_i_plan.md).
//
//  1. Profile walki nowych stworów (role SZ/WY/ZA/RO + sztuczki), czytane przez content/lowiska.ts profilStwora
//     i objects/StworAI.ts. Jednostki: m, m/s, ms; obrażenia w połówkach serca. WARTOŚCI DO TESTU.
//  2. Księga stworów (Kufer): karta każdej rodziny – przed spotkaniem tylko cień i „Spotykany: …”, po spotkaniu
//     rysunek, rola, sztuczka, trop, łup, licznik pokonanych i odznaka za elitę.
//
//  Przydział z zadania właściciela: Pająk/tkaczka/Przędziuch ZA+Sieć · Kopacz WY+Kałuża(ziemia) · Szczur SZ+Kradzież ·
//  Szczurzy Król SZ+Podział. Szczur w gromadzie gra jako rój (RO, atlas s. 5: „szczur kanałowy SZ/RO”), a szarżuje
//  największy – Król. Mimikrę (kopiec ziemi) dostał stary kopacz, Szał – duża tkaczka (elita: sztuczka więcej).
//  Bez Phasera.
// ============================================================================

import type { ProfilStwora } from './lowiska';
import { tx } from '../i18n';
import { bezPajakow } from '../ustawieniaGracza';

const SIEC = { odM: 5, zasiegM: 14, zapowiedzMs: 1000, predkosc: 20, promienM: 6, trzymaMs: 1500, trzymaLagodnieMs: 800, ciosow: 3, trwaMs: 5000, spowolnienie: 0.5, coMs: 7000 };

export const PROFILE_BESTII: Record<string, ProfilStwora> = {
  // RO – rój: słaby, szybki, krąży nerwowo; Kradzież łupu z ziemi.
  szczur: {
    rodzaj: 'doskok', roj: true, wzrokM: 40, gubiM: 70, predkosc: 12, odpoczynekMs: 900,
    doskok: { zasiegM: 4, trafienieM: 0.8, predkosc: 30, zapowiedzMs: 550, ms: 220, obrazenie: 1 },
    sztuczki: { kradziez: { zasiegM: 18, predkosc: 15, noraM: [25, 40], premiaZlota: 3 } },
  },
  // SZ – szarża liniowa; Podział: przy 66 % i 33 % życia odrywa się szczur.
  szczurzy_krol: {
    rodzaj: 'szarza', wzrokM: 50, gubiM: 90, predkosc: 8, odpoczynekMs: 1200,
    szarza: { odM: 5, zasiegM: 18, dlugoscM: 20, szerM: 1.6, predkosc: 32, zapowiedzMs: 1100, obrazenie: 4, coMs: 4500 },
    ugryz: { zasiegM: 3.5, polKata: 0.6, zapowiedzMs: 800, obrazenie: 3 },
    odslonietyMs: 1600,
    sztuczki: { podzial: { progi: [0.66, 0.33], rodzaj: 'szczur' } },
  },
  // WY – wynurzenie; Kałuża błota w miejscu wyjścia.
  kopacz: {
    rodzaj: 'wynurzenie', wzrokM: 45, gubiM: 80, predkosc: 7, odpoczynekMs: 1200,
    kopanie: { odM: 5, predkoscPod: 11, maksPodMs: 2600, zakopMs: 450, grudkiMs: 950, promienM: 2.4, obrazenie: 3, coMs: 4000 },
    klin: { zasiegM: 3.5, polKata: 0.7, zapowiedzMs: 750, obrazenie: 2 },
    sztuczki: { kaluza: { promienM: 6, trwaMs: 7000, spowolnienie: 0.6 } },
  },
  stary_kopacz: {
    rodzaj: 'wynurzenie', wzrokM: 50, gubiM: 90, predkosc: 6.5, odpoczynekMs: 1300,
    kopanie: { odM: 5, predkoscPod: 10, maksPodMs: 2800, zakopMs: 500, grudkiMs: 1050, promienM: 3.2, obrazenie: 5, coMs: 4200 },
    klin: { zasiegM: 4.2, polKata: 0.75, zapowiedzMs: 800, obrazenie: 4 },
    sztuczki: { kaluza: { promienM: 7.5, trwaMs: 8000, spowolnienie: 0.55 }, mimikra: { budziM: 3, zapowiedzMs: 400, obrazenie: 6 } },
  },
  // ZA – zasadzka z flanki; Sieć.
  pajak: {
    rodzaj: 'zasadzka', wzrokM: 40, gubiM: 75, predkosc: 11, odpoczynekMs: 1100, flankaM: 7, ukrycieAlfa: 0.45,
    doskok: { zasiegM: 8, trafienieM: 0.9, predkosc: 34, zapowiedzMs: 700, ms: 300, obrazenie: 2 },
    sztuczki: { siec: SIEC },
  },
  tkaczka: {
    rodzaj: 'zasadzka', wzrokM: 50, gubiM: 90, predkosc: 10, odpoczynekMs: 1200, flankaM: 8, ukrycieAlfa: 0.5,
    doskok: { zasiegM: 9, trafienieM: 1.1, predkosc: 32, zapowiedzMs: 800, ms: 340, obrazenie: 4 },
    sztuczki: { siec: { ...SIEC, promienM: 8, zasiegM: 16, coMs: 5500 }, szal: { progHp: 0.3, predkosc: 1.3, odpoczynek: 0.7 } },
  },
};

/**
 * Gdzie nowe stwory dołączają do obecnych walk (właściciel 13.12.2026: „głównie o łowiska/domy z walką w środku”).
 * Łowiska: wg terenu wokół grupy (miejsca/profil.ts). Zajęte domy: piwnica – szczury i kopacze z elitą, najwyższe
 * piętro – pająki na strychu. Lochy: listy w content/lochy.ts. WARTOŚCI DO TESTU.
 */
export const OBSADA = {
  lowiska: {
    /** Obrzeże przy polach: taka część grup to kopacze (zamiast wilków), czasem ze starym kopaczem. */
    kopaczeNaPolu: 0.35, staryKopacz: 0.25, kopaczy: [3, 5] as [number, number],
    /** Głębia w lesie: pająki zamiast chochlików z żołędziami; czasem tkaczka zamiast jednego warga. */
    pajakiWLesie: 0.5, tkaczka: 0.2,
    /** Małe łowisko w parku: czasem szczury (z Królem) zamiast wilków/chochlików. */
    szczuryWParku: 0.25, krolWParku: 0.3,
  },
  dom: {
    /** Piwnica zajętego domu: szczury i kopacze; pierwsza grupa z elitą (Król albo stary kopacz). */
    piwnica: ['szczur', 'szczur', 'szczur', 'kopacz'] as import('./fabula').RodzajWroga[],
    elitaPiwnicy: 0.6, krolCzyKopacz: 0.6,
    /** Najwyższe piętro (strych) domu z ≥ 2 piętrami: udział pająków i szansa na tkaczkę w pierwszej grupie. */
    pajakiNaStrychu: 0.35, tkaczkaNaStrychu: 0.3,
  },
};

/** Napisy sztuczek (komunikaty w grze). */
export const SZTUCZKI_TEKSTY = {
  get wSieci() { return bezPajakow() ? tx('🧶 Zaplątany we włóczkę! Tnij, żeby się wyrwać', '🧶 Tangled in yarn! Strike to break free') : tx('🕸 W sieci! Tnij, żeby się wyrwać', '🕸 Caught in a web! Strike to break free'); },
  get wolny() { return bezPajakow() ? tx('Włóczka przecięta!', 'Yarn cut!') : tx('Sieć przecięta!', 'Web cut!'); },
  get splonela() { return bezPajakow() ? tx('🔥 Włóczka spłonęła od twojej broni', '🔥 Your weapon burnt the yarn') : tx('🔥 Sieć spłonęła od twojej broni', '🔥 Your weapon burnt the web'); },
  get ukradl() { return tx('🐀 Szczur porwał łup! Trafiaj, zanim ucieknie do nory', '🐀 A rat grabbed the loot! Hit it before it reaches its hole'); },
  get wNorze() { return tx('Szczur zniknął w norze – łup leży przy wejściu', 'The rat vanished into its hole – the loot lies at the entrance'); },
  get oddal() { return tx('Odzyskany łup – i coś ekstra!', 'Loot recovered – with a bonus!'); },
  get oderwal() { return tx('Od Króla odrywa się szczur!', 'A rat breaks off the King!'); },
  get kopiec() { return tx('Kopiec… oddycha?!', 'The mound… breathes?!'); },
  get wykryty() { return tx('Wykryty! Cios krytyczny', 'Spotted! Critical hit'); },
  get osuszone() { return tx('Błoto zastygło pod twoją bronią', 'The mud hardened under your weapon'); },
  get szal() { return tx('wpada w szał!', 'goes berserk!'); },
};

/** Rola walki – krótki opis do Księgi. */
export const ROLE = {
  SZ: { pl: 'Szarża', en: 'Charge', jak: { pl: 'Przykuca, potem biegnie prosto. Uskocz w bok – po chybieniu odsłania bok.', en: 'Crouches, then runs straight. Sidestep – after a miss it is exposed.' } },
  WY: { pl: 'Wynurzenie', en: 'Burrower', jak: { pl: 'Zakopuje się. Grudki ziemi pokazują, gdzie wyjdzie – odsuń się.', en: 'Digs in. Clumps of soil show where it comes up – step away.' } },
  ZA: { pl: 'Zasadzka', en: 'Ambush', jak: { pl: 'Czai się w cieniu i zachodzi z boku. Obracaj się do niego.', en: 'Lurks in the shade and comes from the side. Keep facing it.' } },
  RO: { pl: 'Rój', en: 'Swarm', jak: { pl: 'Wiele słabych naraz, ale gryzą najwyżej dwa. Walcz plecami do ściany.', en: 'Many weak ones, but at most two bite at once. Fight with your back to a wall.' } },
  DY: { pl: 'Dystans', en: 'Ranged', jak: { pl: 'Rzuca z daleka i ucieka, gdy podejdziesz.', en: 'Throws from afar and flees when you close in.' } },
  DO: { pl: 'Doskok', en: 'Lunge', jak: { pl: 'Podchodzi i doskakuje. Odsuń się, gdy przysiądzie.', en: 'Closes in and lunges. Step away when it crouches.' } },
  BO: { pl: 'Kolos', en: 'Colossus', jak: { pl: 'Wolny, ale bije szeroko. Okno na cios jest po jego ataku.', en: 'Slow but hits wide. Strike after its attack.' } },
} as const;
export type Rola = keyof typeof ROLE;

const SZTUCZKA = {
  siec: { pl: 'Sieć – unosi się, a po chwili rzuca kłąb nici w twoje miejsce. Wyjdź z niego albo tnij. Ogień przepala.', en: 'Web – rears up, then throws a ball of silk where you stand. Move out or cut it. Fire burns it.' },
  siecB: { pl: 'Włóczka – unosi się, a po chwili rzuca splątaną włóczkę w twoje miejsce. Wyjdź albo tnij. Ogień przepala.', en: 'Yarn – rears up, then throws tangled yarn where you stand. Move out or cut it. Fire burns it.' },
  kradziez: { pl: 'Kradzież – porywa łup leżący na ziemi i ucieka do nory. Traf go, zanim zniknie – odda z premią.', en: 'Theft – grabs loot lying on the ground and runs to its hole. Hit it in time – it gives it back with a bonus.' },
  podzial: { pl: 'Podział – przy ciosach odrywają się od niego szczury. Dobij mocnym ciosem; lód wstrzymuje podział.', en: 'Split – rats break off it as you hit. Finish it with a strong blow; frost stops the split.' },
  kaluza: { pl: 'Kałuża – wychodzi z ziemi w błocie, które spowalnia. Broń ognia albo lodu je utwardza.', en: 'Puddle – comes up in mud that slows you. A fire or frost weapon hardens it.' },
  mimikra: { pl: 'Mimikra – udaje kopiec ziemi. Kopiec oddycha i ma pazury – uderz pierwszy, a trafisz krytycznie.', en: 'Mimicry – poses as a mound of soil. The mound breathes and has claws – strike first for a critical hit.' },
  szal: { pl: 'Szał – ranna przyspiesza; poznasz po czerwonych oczach.', en: 'Frenzy – speeds up when wounded; you will know it by the red eyes.' },
};

export interface KartaKsiegi {
  /** Rodzaje wroga liczone do tej karty (pierwszy = główny wygląd). */
  rodzaje: string[];
  /** Elity rodziny (odznaka za pokonanie). */
  elity: string[];
  nazwa: () => string;
  rola: Rola;
  sztuczka?: () => string;
  region: { pl: string; en: string };
  trop: { pl: string; en: string };
  lup: () => string;
  /** Nowość etapu 2a (podkreślona w Księdze). */
  nowy?: boolean;
}

const t = (o: { pl: string; en: string }) => tx(o.pl, o.en);

/** Karty Księgi stworów (Kufer). Kolejność = kolejność w Księdze. */
export const KSIEGA: KartaKsiegi[] = [
  { rodzaje: ['szczur'], elity: ['szczurzy_krol'], nazwa: () => tx('Szczur kanałowy', 'Sewer rat'), rola: 'RO', sztuczka: () => t(SZTUCZKA.kradziez), nowy: true,
    region: { pl: 'piwnice, kanały i zapasy w miastach Europy', en: 'cellars, sewers and stores in European towns' },
    trop: { pl: 'nadgryzione worki, drobne odchody, szelest za kratą', en: 'gnawed sacks, droppings, rustling behind a grate' },
    lup: () => tx('szczurzy ząb · Król: splątane ogony', 'rat tooth · King: tangled tails') },
  { rodzaje: ['szczurzy_krol'], elity: [], nazwa: () => tx('Szczurzy Król', 'Rat King'), rola: 'SZ', sztuczka: () => t(SZTUCZKA.podzial), nowy: true,
    region: { pl: 'gniazda w głębokich piwnicach i kanałach', en: 'nests in deep cellars and sewers' },
    trop: { pl: 'kłąb ogonów w kącie, piski z kilku gardeł naraz', en: 'a knot of tails in a corner, squeaks from several throats at once' },
    lup: () => tx('splątane ogony Króla, szczurze zęby', 'tangled tails of the King, rat teeth') },
  { rodzaje: ['kopacz'], elity: ['stary_kopacz'], nazwa: () => tx('Kopacz', 'Digger'), rola: 'WY', sztuczka: () => t(SZTUCZKA.kaluza), nowy: true,
    region: { pl: 'komórki, piwnice, pola i stare kopalnie', en: 'sheds, cellars, fields and old mines' },
    trop: { pl: 'świeże kopce i linia grudek ziemi', en: 'fresh mounds and a line of soil clumps' },
    lup: () => tx('twardy pazur, czasem ruda albo węgiel · stary: złoty pazur', 'hard claw, sometimes ore or coal · old one: golden claw') },
  { rodzaje: ['stary_kopacz'], elity: [], nazwa: () => tx('Stary kopacz', 'Old digger'), rola: 'WY', sztuczka: () => t(SZTUCZKA.mimikra), nowy: true,
    region: { pl: 'nory kopaczy, głębokie piwnice i kopalnie', en: 'digger burrows, deep cellars and mines' },
    trop: { pl: 'kopiec, który stoi tam, gdzie wczoraj go nie było', en: 'a mound that was not there yesterday' },
    lup: () => tx('złoty pazur kopacza, ruda żelaza', 'golden digger claw, iron ore') },
  { rodzaje: ['pajak'], elity: ['tkaczka'], nazwa: () => bezPajakow() ? tx('Przędziuch', 'Yarnling') : tx('Pająk piwniczny', 'Cellar spider'), rola: 'ZA',
    sztuczka: () => t(bezPajakow() ? SZTUCZKA.siecB : SZTUCZKA.siec), nowy: true,
    region: { pl: 'strychy, krypty, jaskinie i gęsty las', en: 'attics, crypts, caves and thick forest' },
    trop: { get pl() { return bezPajakow() ? 'nitki włóczki na klamkach i w kątach' : 'pajęczyny w przejściach, oplecione muchy'; }, get en() { return bezPajakow() ? 'strands of yarn on handles and in corners' : 'webs across passages, wrapped flies'; } },
    lup: () => bezPajakow() ? tx('włóczka · wielki: złoty motek', 'yarn · great one: golden skein') : tx('nić pajęcza · tkaczka: jedwab', 'spider silk · weaver: silk cloth') },
  { rodzaje: ['tkaczka'], elity: [], nazwa: () => bezPajakow() ? tx('Wielki Przędziuch', 'Great Yarnling') : tx('Duża tkaczka', 'Great weaver'), rola: 'ZA', sztuczka: () => t(SZTUCZKA.szal), nowy: true,
    region: { pl: 'jaskinie, ciemne strychy, głąb leśnych łowisk', en: 'caves, dark attics, deep forest hunting grounds' },
    trop: { get pl() { return bezPajakow() ? 'całe przejście zasnute kolorową włóczką' : 'całe przejście zasnute grubą siecią'; }, get en() { return bezPajakow() ? 'a whole passage wrapped in coloured yarn' : 'a whole passage wrapped in a thick web'; } },
    lup: () => bezPajakow() ? tx('złoty motek, włóczka', 'golden skein, yarn') : tx('jedwab tkaczki, nić pajęcza', 'weaver silk, spider silk') },
  { rodzaje: ['glut'], elity: ['wielki_glut'], nazwa: () => tx('Chochlik', 'Imp'), rola: 'DY',
    region: { pl: 'miasta, parki i zajęte domy', en: 'towns, parks and taken houses' },
    trop: { pl: 'chichot i brzęk kradzionego metalu', en: 'giggling and the clink of stolen metal' },
    lup: () => tx('złoto, czasem drobny sprzęt', 'gold, sometimes small gear') },
  { rodzaje: ['bandyta'], elity: ['herszt', 'wielki_herszt'], nazwa: () => tx('Bandyta', 'Bandit'), rola: 'DO',
    region: { pl: 'zaplecza, kryjówki i obozy na całym świecie', en: 'backyards, hideouts and camps all over the world' },
    trop: { pl: 'odciski butów i skrzynie z łupem', en: 'boot prints and crates of loot' },
    lup: () => tx('złoto, strzały, sprzęt', 'gold, arrows, gear') },
  { rodzaje: ['wilk'], elity: [], nazwa: () => tx('Wilk', 'Wolf'), rola: 'DO',
    region: { pl: 'lasy, pola i łąki Europy', en: 'forests, fields and meadows of Europe' },
    trop: { pl: 'łapy w błocie, wycie o zmierzchu', en: 'paw prints in mud, howling at dusk' },
    lup: () => tx('kły', 'fangs') },
  { rodzaje: ['warg'], elity: [], nazwa: () => tx('Warg', 'Warg'), rola: 'DO',
    region: { pl: 'głąb łowisk, z dala od zabudowy', en: 'deep in hunting grounds, far from houses' },
    trop: { pl: 'głębokie ślady i połamane krzaki', en: 'deep tracks and broken shrubs' },
    lup: () => tx('kły, czasem mikstura', 'fangs, sometimes a potion') },
  { rodzaje: ['driada'], elity: [], nazwa: () => tx('Driada', 'Dryad'), rola: 'DY',
    region: { pl: 'stare lasy', en: 'old forests' }, trop: { pl: 'kwiaty w zimie, ruszające się korzenie', en: 'flowers in winter, roots that move' },
    lup: () => tx('owoce, drewno', 'fruit, wood') },
  { rodzaje: ['szkielet'], elity: ['upior'], nazwa: () => tx('Szkielet', 'Skeleton'), rola: 'DO',
    region: { pl: 'krypty i stare cmentarze', en: 'crypts and old graveyards' }, trop: { pl: 'stukot kości w ciemności', en: 'bones clattering in the dark' },
    lup: () => tx('złoto, strzały', 'gold, arrows') },
  { rodzaje: ['zombie'], elity: [], nazwa: () => tx('Zombiak', 'Zombie'), rola: 'DO',
    region: { pl: 'brzegi wód i krypty', en: 'riverbanks and crypts' }, trop: { pl: 'mokre ślady stóp', en: 'wet footprints' },
    lup: () => tx('złoto', 'gold') },
  { rodzaje: ['duch'], elity: [], nazwa: () => tx('Duch cmentarny', 'Graveyard ghost'), rola: 'DO',
    region: { pl: 'cmentarze nocą', en: 'graveyards at night' }, trop: { pl: 'chłód i szept między nagrobkami', en: 'a chill and whispers between graves' },
    lup: () => tx('złoto, mikstura', 'gold, a potion') },
  { rodzaje: ['blob'], elity: ['wodnik'], nazwa: () => tx('Wodny blob', 'Water blob'), rola: 'RO',
    region: { pl: 'ulice w deszczu', en: 'streets in the rain' }, trop: { pl: 'kałuże, które pełzną', en: 'puddles that crawl' },
    lup: () => tx('nic – rozpływa się', 'nothing – it melts') },
  { rodzaje: ['koziol'], elity: [], nazwa: () => tx('Mosiężny Kozioł', 'Brass Goat'), rola: 'BO',
    region: { pl: 'rdzenie łowisk i jaskinie', en: 'hunting ground cores and caves' }, trop: { pl: 'stukot kopyt o kamień i para', en: 'hooves on stone and steam' },
    lup: () => tx('kły, mikstury, rzadko diament', 'fangs, potions, rarely a diamond') },
];

/** Karta, do której liczy się ten rodzaj wroga. */
export function kartaRodzaju(rodzaj: string): KartaKsiegi | undefined {
  return KSIEGA.find((k) => k.rodzaje.includes(rodzaj));
}
