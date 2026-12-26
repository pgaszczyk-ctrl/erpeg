import { tx } from '../i18n';
import { losujCechy, PRZEDROSTKI, zlozPrzedmiot, opisEfektu } from './afiksy';
// ============================================================================
//  PRZEDMIOTY I UMIEJĘTNOŚCI
//  Gracz zaczyna jako wojownik z kijkiem. W bibliotece może nauczyć się
//  magii. Łuk można kupić w sklepie (albo dostać w nagrodę od policji).
//  Ręka główna: miecz, łuk albo różdżka (klik = szybki atak, przytrzymanie
//  = celowanie i mocny atak). Druga ręka: tylko rzeczy do obrony i wsparcia –
//  szklana kula / księga (mocniejsze czary), później tarcza i kołczan.
// ============================================================================

export type Miejsce = 'bron' | 'dystans' | 'zbroja' | 'helm' | 'buty' | 'amulet' | 'talizman' | 'talizman2' | 'talizman3';
/** Trzy miejsca na talizmany (przedmioty z miejsce: 'talizman' idą do pierwszego wolnego). */
export const TALIZMANY: Miejsce[] = ['talizman', 'talizman2', 'talizman3'];
import type { Amunicja } from './zuzycie';
import type { Dodatki, Zywiol } from './zywioly';
import type { IdUmiejetnosci } from './umiejetnosci';

import { WYTWORCY } from './wytworcy';

export type Umiejetnosc = 'miecz' | 'luk' | 'magia';

export interface Przedmiot {
  id: string;
  nazwa: string;
  /** Gdzie się go zakłada. */
  miejsce: Miejsce;
  /** Moc do wyznaczenia zakresu broni bez własnych widełek albo obrona pancerza. */
  moc: number;
  /** Shared artwork / weapon family. Existing IDs remain valid in saves and loot. */
  baza?: string;
  jakosc?: number;
  obrazenia?: [number, number];
  /** Minimum weapon skill (never character level). Quality variants share the family threshold. */
  wymaganySkill?: number;
  /** Armour of metal or bone: this much krzepa to put it on (content/pancerz.ts CIEZAR). */
  wymaganaKrzepa?: number;
  /** A robe or coat with its own trick (content/pancerz.ts STROJE). */
  stroj?: 'iskry' | 'kopula' | 'mgla' | 'lowca' | 'tropiciel';
  /** Bow, quiver, light gear: this many percentage points on a shot's critical chance (content/walka.ts WALKA.luk.krytyk). */
  krytyk?: number;
  /** Cena w sklepie (0 = nie do kupienia). */
  cena: number;
  /** Premium price; charged instead of coins. */
  cenaDiamenty?: number;
  /** Łuk albo magia (różdżka w ręce; kula/księga w drugiej ręce wzmacniają czary). */
  rodzaj?: 'luk' | 'magia';
  oburacz?: 'miecz' | 'topor' | 'mlot' | 'lina';
  /** What a ranged weapon shoots (default arrows). */
  amunicja?: Amunicja;
  /** Źródło przedmiotu. Dla łupu i nagród (nie do kupienia) cena służy wycenie i naprawom. */
  gdzie?: 'sklep' | 'biblioteka' | 'lup' | 'nagroda';
  /**
   * Moc specjalna (przedmioty mityczne, tylko z tajnych haseł):
   * 'swiatlo' = świeci i widać dalej, 'pioruny' = sam razi pioruny wrogów w pobliżu,
   * 'szczescie' = więcej monet za potwory i rozbite bandy (PODKOWA),
   * 'szybkosc' = szybsze chodzenie (SZYBKOSC_TALIZMANU, talizmany „Serca Zębatka”),
   * 'zycie' = więcej życia (ZYCIE_PRZEDMIOTU, Cukierniczy Cylinder),
   * 'celnosc' = łatwiej trafić (CELNOSC_PRZEDMIOTU punktów procentowych, Zegarek czeladnika),
   * 'obrona' = talizman liczony do obrony jak zbroja (jego `moc`, Filtr aetherowy).
   */
  premiaSwiatla?: number;
  efekt?: 'swiatlo' | 'pioruny' | 'szczescie' | 'szybkosc' | 'zycie' | 'celnosc' | 'obrona' | 'lampa';
  /**
   * The item's own power (`efekt`) works only from this level of its weapon skill (owner, 24 Nov 2026: an unskilled
   * hero swings a legendary sword like an ordinary one; from skill N the lightning starts). The item itself can be
   * worn from skill 1.
   */
  mocWymaga?: number;
  /** Minimum character level to wear it at all (owner, 25 Nov 2026: Excalibur from level 10, Gromowładny from 8). */
  wymaganyPoziom?: number;
  /** The weapon's element (content/zywioly.ts) – works only from `mocWymaga`, like its other powers. */
  zywiol?: Zywiol;
  /**
   * Elements ADDED to every hit, each its own range; the weapon's own damage stays physical (owner, 24 Dec 2026:
   * „obrażenia podawaj zawsze fizyczne, a plusy od żywiołów niżej”). One weapon may carry several. The range is what
   * the card prints: level and skill do not raise it. Asleep below `mocWymaga`. The party server keeps the same table
   * (docs/sql/party_zywioly.sql).
   */
  dodatki?: Dodatki;
  /** 0–1: how strongly the added elements slow (1 = like an essence, may also freeze or stun on a strong blow). */
  silaDodatkow?: number;
  /** The weapon's own special attack (instead of the one from the second hand) – also from `mocWymaga`. */
  specjalny?: IdUmiejetnosci;
  pomoc?: { hp: number; mana: number; sekundy: number; obieRece: boolean };
  /** Chain lightning on a landed blow when the hero's magic reaches `magia`: chance, extra jumps, damage share per jump. */
  lancuch?: { magia: number; szansa: number; skoki: number; mnoznik: number; zasiegW: number };
  /** Przedmiot fabularny (np. pączek dla herszta): nic nie daje, służy do misji. */
  fabularny?: boolean;
  /** Not worn: lies in the backpack and has a „Użyj” button there (the testers' teleport stone). */
  uzycie?: 'teleport';
  /** Prepared food: heals this many hearts, after potions and edible harvests. */
  leczenie?: number;
  /** Krótki opis pokazywany w karcie postaci. */
  opis?: string;
  /** Ile ciosów/strzałów wytrzyma, zanim się zepsuje (content/zuzycie.ts); brak = nie zużywa się. */
  wytrzymalosc?: number;
  /** Szkło: zużywa się na każdym poziomie trudności i po ostatnim ciosie pęka (znika). */
  szklany?: boolean;
  /** A tool: works from the backpack too (the axe turns felled trees into wood instead of brushwood). */
  narzedzie?: 'siekiera' | 'kilof';
  /** Legacy save identifiers only. No inventory slot or sale. */
  pojazd?: 'rower' | 'hulajnoga';
  /** Worn (any place): walking faster by this share (Buty biegacza 0.1 = +10%). */
  bieg?: number;
}

// Ceny są wysokie celowo: tanie rzeczy ok. 20× więcej niż na początku, najlepsze
// ok. 50×, żeby na dobry sprzęt trzeba było popracować (owoce, zlecenia).
export const PRZEDMIOTY: Przedmiot[] = [
  { id: 'rower', nazwa: 'Welocyped parowy', miejsce: 'talizman', moc: 0, cena: 0, pojazd: 'rower', opis: 'Dawny wpis. Pojazdy można wynająć przy stojaku.' },
  { id: 'hulajnoga_parowa', nazwa: 'Hulajnoga parowa', miejsce: 'talizman', moc: 0, cena: 0, pojazd: 'hulajnoga', opis: 'Dawny wpis. Pojazdy można wynająć przy stojaku.' },
  // Broń do ręki (klik)
  // Quest equipment has no resale value; one global reward per character.
  { id: 'miecz_rekruta', nazwa: 'Miecz ćwiczebny straży', miejsce: 'bron', moc: 2, cena: 0 },
  { id: 'luk_rekruta', nazwa: 'Stary łuk ćwiczebny', miejsce: 'bron', rodzaj: 'luk', moc: 2, cena: 0 },
  // „Nabór do straży” branch C (design 585580a): the base bow's numbers, a name and its own special – Salwa of five.
  { id: 'luk_marcina', get nazwa() { return tx('Łuk Strażnika Marcina', "Guard Marcin's Bow"); }, miejsce: 'bron', rodzaj: 'luk', moc: 4, cena: 0, wytrzymalosc: 800,
    get opis() { return tx('Zwykły łuk straży z podpisem na grzbiecie: „Marcin”. Specjalny atak Salwa wypuszcza pięć strzał naraz.', 'An ordinary guard bow, signed on its back: "Marcin". Its special attack, Volley, looses five arrows at once.'); } },
  { id: 'rozdzka_szkolna', nazwa: 'Różdżka szkoleniowa', miejsce: 'bron', rodzaj: 'magia', moc: 2, cena: 0 },
  { id: 'kapelusz_szkolny', nazwa: 'Kapelusz szkoleniowy', miejsce: 'helm', moc: 1, cena: 0 },
  { id: 'kijek', nazwa: 'Kijek', miejsce: 'bron', moc: 1, cena: 0 },
  // Owner, 5 Oct 2026 (docs/ekonomia.md: „Bez narzędzia: chrust. Siekiera → drewno”): sold in DIY shops and in
  // every 3rd ordinary shop (SIEKIERA). Wears one point per felled tree; a blunt one gives brushwood again.
  { id: 'kilof', nazwa: 'Kilof', miejsce: 'bron', moc: 3, cena: 1500, wytrzymalosc: 200, narzedzie: 'kilof',
    opis: 'Do wydobywania rudy. Działa także z plecaka.' },
  { id: 'siekiera', nazwa: 'Siekiera', miejsce: 'bron', moc: 3, cena: 1500, wytrzymalosc: 200, narzedzie: 'siekiera',
    opis: 'Ścięte drzewo daje drewno zamiast chrustu – wystarczy mieć ją w plecaku. Można też nią walczyć.' },
  { id: 'zelazny', nazwa: 'Miecz treningowy', miejsce: 'bron', moc: 4, cena: 1500, wytrzymalosc: 600 },
  // Drabinka z docs/ekonomia.md (kij → żelazo → mosiądz → stal → stal hartowana → damasceńska); ikony z paczki ikony12 B1.
  // Liczby tymczasowe, wpasowane między stare szczeble – do przeliczenia z nową gospodarką.
  { id: 'miecz_mosiezny', nazwa: 'Mosiężny miecz', miejsce: 'bron', moc: 5, cena: 3000, wytrzymalosc: 750, opis: 'Złocisty, z nitami i trybikiem przy jelcu.' },
  // Rzadkie znaleziska bez żywiołu. Stała jakość, bez rodziny losowanej w skrzyniach.
  { id: 'prosty_miecz_2h', miejsce: 'bron', oburacz: 'miecz', moc: 7, cena: 3200, wytrzymalosc: 650, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Prosty miecz dwuręczny', 'Plain greatsword'); },
    get opis() { return tx('Szerokie cięcie na zmianę ze skosem w górę. Atak specjalny to Wir.', 'Alternates a sweep and a rising cut. Special attack: Whirlwind.'); } },
  { id: 'topor_drwalski', miejsce: 'bron', oburacz: 'topor', moc: 8, cena: 3500, wytrzymalosc: 550, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Topór drwalski', 'Woodcutter’s greataxe'); },
    get opis() { return tx('Dwuręczny. Na zmianę wymach i uderzenie z góry. Atak specjalny to Wir.', 'Two-handed. Alternates a sweep and a slam. Special attack: Whirlwind.'); } },
  { id: 'mlot_kowalski', miejsce: 'bron', oburacz: 'mlot', moc: 9, cena: 3900, wytrzymalosc: 500, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Młot kowalski', 'Smith’s sledgehammer'); },
    get opis() { return tx('Dwuręczny. Powolny, mocny cios obuchowy. Atak specjalny to Wir.', 'Two-handed. Slow, powerful blunt blows. Special attack: Whirlwind.'); } },
  { id: 'buzdygan', miejsce: 'bron', oburacz: 'mlot', moc: 8, cena: 3600, wytrzymalosc: 800, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Buzdygan dwuręczny', 'Two-handed mace'); },
    get opis() { return tx('Wytrzymały żelazny obuch. Atak specjalny to Wir.', 'A durable iron mace. Special attack: Whirlwind.'); } },
  { id: 'kamien_na_sznurku', miejsce: 'bron', oburacz: 'lina', moc: 5, cena: 1800, wytrzymalosc: 400, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Kamień na sznurku', 'Stone on a string'); },
    get opis() { return tx('Ogładzony otoczak wraca do dłoni. Zajmuje obie ręce. Seria trafia do trzech wrogów.', 'A smooth stone that returns to your hand. Uses both hands. Strikes up to three foes in a chain.'); } },
  { id: 'miecz_dwureczny', obrazenia: [17, 20], miejsce: 'bron', oburacz: 'miecz', moc: 10, cena: 12000, wytrzymalosc: 1000,
    get nazwa() { return tx('Miecz dwuręczny', 'Greatsword'); },
    get opis() { return tx('Szeroki wymach i cięcie po skosie w górę na zmianę. Wir trafia wszystkich dookoła.', 'Alternates a broad sweep and a rising diagonal cut. Whirlwind hits everyone around you.'); } },
  { id: 'topor_dwureczny', obrazenia: [18, 22], miejsce: 'bron', oburacz: 'topor', moc: 11, cena: 14500, wytrzymalosc: 950,
    get nazwa() { return tx('Topór dwuręczny', 'Greataxe'); },
    get opis() { return tx('Naprzemienne cięcia i uderzenia w ziemię. Wir trafia wszystkich dookoła.', 'Alternating sweeps and ground slams. Whirlwind hits everyone around you.'); } },
  { id: 'mlot_dwureczny', obrazenia: [21, 25], miejsce: 'bron', oburacz: 'mlot', moc: 12, cena: 17000, wytrzymalosc: 1100,
    get nazwa() { return tx('Młot dwuręczny', 'Warhammer'); },
    get opis() { return tx('Zaczyna od uderzenia w ziemię. Wir trafia wszystkich dookoła.', 'Opens with a ground slam. Whirlwind hits everyone around you.'); } },
  { id: 'mlot_burzowy', obrazenia: [21, 25], miejsce: 'bron', oburacz: 'mlot', moc: 12, cena: 19000, wytrzymalosc: 1100, dodatki: { piorun: [1, 12] }, gdzie: 'nagroda',
    get nazwa() { return tx('Młot burzowy', 'Storm hammer'); },
    get opis() { return tx('Błękitny kryształ jarzy się w ciemnej stali. Ciosy i Wir niosą obrażenia od pioruna.', 'A blue crystal glows in dark steel. Strikes and Whirlwind deal lightning damage.'); } },
  { id: 'rope_dart', miejsce: 'bron', oburacz: 'lina', moc: 7, cena: 6000, wytrzymalosc: 900,
    get nazwa() { return tx('Grot na linie', 'Rope Dart'); }, get opis() { return tx('Ostrze na linie. Trafia najbliższego wroga i wraca. Potrójny błysk sięga do trzech różnych celów. Zajmuje obie ręce.', 'A dart on a cord. Hits the nearest foe and returns. Triple Flash hits up to three distinct targets. Uses both hands.'); } },
  { id: 'stalowy', nazwa: 'Stalowy miecz', miejsce: 'bron', moc: 7, cena: 6000, wytrzymalosc: 900 },
  { id: 'szabla_hartowana', obrazenia: [11, 13], nazwa: 'Szabla hartowana', miejsce: 'bron', moc: 10, cena: 12000, wytrzymalosc: 1050, opis: 'Polska szabla; ostrze z tęczowym nalotem po hartowaniu.' },
  { id: 'rycerski', nazwa: 'Rycerski miecz', miejsce: 'bron', moc: 12, cena: 22500, wytrzymalosc: 1200 },
  { id: 'karabela_damascenska', nazwa: 'Karabela damasceńska', miejsce: 'bron', moc: 15, cena: 50000, wytrzymalosc: 1500, opis: 'Szlachecka karabela ze stali damasceńskiej, jej rękojeść jest zawsze lekko ciepła.' },
  { id: 'szklany_miecz', nazwa: 'Szklany miecz', miejsce: 'bron', moc: 16, cena: 4000, wytrzymalosc: 15, szklany: true, opis: 'Bardzo mocny, ale kruchy: pęka po 15 trafionych ciosach – na każdym poziomie trudności.' },
  // Broń dystansowa (przytrzymaj i celuj)
  { id: 'luk', nazwa: 'Łuk', miejsce: 'bron', rodzaj: 'luk', moc: 4, cena: 3000, wytrzymalosc: 800 },
  { id: 'luk_refleksyjny', nazwa: 'Łuk refleksyjny', miejsce: 'bron', rodzaj: 'luk', moc: 5, cena: 6000, wytrzymalosc: 900 },
  { id: 'dlugi_luk', nazwa: 'Długi łuk', miejsce: 'bron', rodzaj: 'luk', moc: 7, cena: 12000, wytrzymalosc: 1000 },
  // ikony12 C1: temporary numbers. Crossbow shoots bolts, the steam pistol bullets (AMUNICJA in zuzycie.ts).
  { id: 'kusza', nazwa: 'Kusza', miejsce: 'bron', rodzaj: 'luk', amunicja: 'belty', moc: 10, cena: 25000, wytrzymalosc: 1200 },
  { id: 'pistolet_parowy', nazwa: 'Pistolet parowy', miejsce: 'bron', rodzaj: 'luk', amunicja: 'naboje', moc: 14, cena: 60000, wytrzymalosc: 1400 },
  { id: 'rozdzka_rosy', get nazwa() { return tx('Różdżka rosy', 'Dew wand'); }, miejsce: 'bron', rodzaj: 'magia', gdzie: 'biblioteka',
    moc: 3, obrazenia: [4, 6], cena: 2400, specjalny: 'uzdrowienie', pomoc: { hp: 2, mana: 12, sekundy: 3, obieRece: false },
    get opis() { return tx('Leczy każdego innego rannego gracza w promieniu 50 m o 2 HP. Koszt 12 many, odnowienie 3 s.', 'Heals each other wounded player within 50 m for 2 HP. Costs 12 mana, 3 s cooldown.'); } },
  { id: 'rozdzka_serca', get nazwa() { return tx('Różdżka serca', 'Heart wand'); }, miejsce: 'bron', rodzaj: 'magia', gdzie: 'biblioteka',
    moc: 4, obrazenia: [6, 8], cena: 6800, specjalny: 'uzdrowienie', pomoc: { hp: 3, mana: 16, sekundy: 3, obieRece: false },
    get opis() { return tx('Leczy każdego innego rannego gracza w promieniu 50 m o 3 HP. Koszt 16 many, odnowienie 3 s.', 'Heals each other wounded player within 50 m for 3 HP. Costs 16 mana, 3 s cooldown.'); } },
  { id: 'kostur_opiekuna', get nazwa() { return tx('Kostur opiekuna', 'Guardian staff'); }, miejsce: 'bron', rodzaj: 'magia', gdzie: 'biblioteka',
    moc: 6, obrazenia: [9, 11], cena: 11500, specjalny: 'uzdrowienie', pomoc: { hp: 4, mana: 20, sekundy: 4, obieRece: true },
    get opis() { return tx('Dwuręczny. Leczy każdego innego rannego gracza w promieniu 50 m o 4 HP. Koszt 20 many, odnowienie 4 s.', 'Two-handed. Heals each other wounded player within 50 m for 4 HP. Costs 20 mana, 4 s cooldown.'); } },
  { id: 'kostur_jutrzenki', get nazwa() { return tx('Kostur Jutrzenki', 'Dawn staff'); }, miejsce: 'bron', rodzaj: 'magia', gdzie: 'biblioteka',
    moc: 8, obrazenia: [12, 15], cena: 27000, specjalny: 'uzdrowienie', pomoc: { hp: 6, mana: 26, sekundy: 4, obieRece: true },
    get opis() { return tx('Dwuręczny. Leczy każdego innego rannego gracza w promieniu 50 m o 6 HP. Koszt 26 many, odnowienie 4 s.', 'Two-handed. Heals each other wounded player within 50 m for 6 HP. Costs 26 mana, 4 s cooldown.'); } },
  { id: 'rozdzka', nazwa: 'Różdżka', miejsce: 'bron', rodzaj: 'magia', moc: 4, cena: 2000, gdzie: 'biblioteka' },
  // Owner's new items (25 Nov 2026, artist pictures with the request for on-hero miniatures). Numbers temporary.
  { id: 'kostur_krysztalowy', nazwa: 'Kryształowy kostur', miejsce: 'bron', rodzaj: 'magia', moc: 6, cena: 9000, gdzie: 'biblioteka', opis: 'Kostur z fioletowym kryształem w drewnianych szponach.' },
  { id: 'kula', nazwa: 'Szklana kula', miejsce: 'dystans', rodzaj: 'magia', moc: 3, cena: 9000, gdzie: 'biblioteka', opis: 'W drugiej ręce: czary z różdżki są mocniejsze.' },
  { id: 'ksiega', nazwa: 'Księga zaklęć', miejsce: 'dystans', rodzaj: 'magia', moc: 6, cena: 26000, gdzie: 'biblioteka', opis: 'W drugiej ręce: czary z różdżki są dużo mocniejsze.' },
  { id: 'ksiega_grimuar', nazwa: 'Fioletowy grimuar', miejsce: 'dystans', rodzaj: 'magia', moc: 8, cena: 40000, gdzie: 'biblioteka', opis: 'Okuty mosiądzem, z ametystem w gwieździe. W drugiej ręce: czary z różdżki są bardzo mocne.' },
  // Quivers (owner, 25 Nov 2026): in the second hand, worn on the back; their `moc` adds to bow shots (like a magic
  // item adds to spells). rodzaj 'luk' keeps them out of the shield's defence. Numbers temporary.
  { id: 'kolczan_lowcy', nazwa: 'Kołczan łowcy', miejsce: 'dystans', rodzaj: 'luk', moc: 1, cena: 1200, opis: 'Zielone płótno z łatą i skórzane okucia. W drugiej ręce: strzały z łuku są mocniejsze.' },
  { id: 'kolczan_zloty', nazwa: 'Złoty kołczan', miejsce: 'dystans', rodzaj: 'luk', moc: 3, cena: 8000, opis: 'Mosiężna tuba ze zdobionymi okuciami. W drugiej ręce: strzały z łuku są dużo mocniejsze.' },
  // Pancerz sumuje się i zmniejsza obrażenia fizyczne (content/pancerz.ts).
  // Tarcze (paczka ikony12 B2): w drugiej ręce, dodają obronę jak zbroja. Liczby tymczasowe.
  { id: 'tarcza_drewniana', nazwa: 'Tarcza drewniana', miejsce: 'dystans', moc: 1, cena: 700, opis: 'Okrągła, z desek. W drugiej ręce: +1 do obrony.' },
  { id: 'tarcza_okuta', nazwa: 'Tarcza okuta', miejsce: 'dystans', moc: 3, cena: 4500, opis: 'Z żelaznym obrzeżem i mosiężnym umbem. W drugiej ręce: +3 do obrony.' },
  { id: 'kosciany_helm', miejsce: 'helm', moc: 4, cena: 2300, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Kościany hełm', 'Bone helm'); },
    get opis() { return tx('Czaszka z policzkami spiętymi rzemieniem.', 'A skull with cheek guards tied with leather.'); } },
  { id: 'kosciana_zbroja', miejsce: 'zbroja', moc: 8, cena: 4200, gdzie: 'lup', jakosc: 3,
    get nazwa() { return tx('Kościana zbroja', 'Bone armour'); },
    get opis() { return tx('Rzędy żeber na skórzanym kaftanie i kościane naramienniki.', 'Ribs over a leather jerkin with bone shoulder plates.'); } },
  { id: 'skorzana_zbroja', nazwa: 'Skórzana zbroja', miejsce: 'zbroja', moc: 2, cena: 1600 },
  { id: 'kolczuga', nazwa: 'Kolczuga', miejsce: 'zbroja', moc: 4, cena: 9600 },
  // Stroje z charakterem (właściciel, 22.12.2026): prawie bez obrony, za to z własną sztuczką (content/pancerz.ts STROJE).
  { id: 'plaszcz_iskier', miejsce: 'zbroja', moc: 3, cena: 7000, gdzie: 'biblioteka', stroj: 'iskry',
    get nazwa() { return tx('Płaszcz Iskier', 'Cloak of Sparks'); },
    get opis() { return tx('Czary są o 20% mocniejsze.', 'Spells are 20% stronger.'); } },
  { id: 'plaszcz_kopuly', miejsce: 'zbroja', moc: 3, cena: 7000, gdzie: 'biblioteka', stroj: 'kopula',
    get nazwa() { return tx('Płaszcz Kopuły', 'Cloak of the Dome'); },
    get opis() { return tx('Po uniku przez sekundę otacza cię pole, które zatrzyma jeden cios. Odnawia się co 8 sekund.', 'After a dodge a field surrounds you for a second and stops one blow. Recharges in 8 seconds.'); } },
  { id: 'plaszcz_mgly', miejsce: 'zbroja', moc: 3, cena: 7000, gdzie: 'biblioteka', stroj: 'mgla',
    get nazwa() { return tx('Płaszcz Mgły', 'Cloak of Mist'); },
    get opis() { return tx('Unik niesie dalej i przez cały skok nic cię nie trafi.', 'Your dodge carries you farther and nothing can hit you on the way.'); } },
  { id: 'kaftan_lowcy', miejsce: 'zbroja', moc: 2, cena: 6000, stroj: 'lowca',
    get nazwa() { return tx('Kaftan łowcy', 'Hunter’s jerkin'); },
    get opis() { return tx('Lekki i cichy. Twoje strzały częściej trafiają krytycznie.', 'Light and quiet. Your shots land critical hits more often.'); } },
  // Peleryny (właściciel, 25.12.2026: „pelerynę trzeba dodać jako zbroję, z falowaniem… mistrzowską zbroję rycerza”). Liczby tymczasowe.
  { id: 'peleryna_tropiciela', miejsce: 'zbroja', moc: 4, cena: 5500, stroj: 'tropiciel', bieg: 0.05,
    get nazwa() { return tx('Peleryna tropiciela', 'Tracker’s cape'); },
    get opis() { return tx('Lekki kaftan i peleryna, która łopocze w biegu. Chodzisz trochę szybciej.', 'A light jerkin and a cape that streams behind you. You walk a little faster.'); } },
  { id: 'zbroja_mistrza', miejsce: 'zbroja', moc: 16, cena: 48000,
    get nazwa() { return tx('Mistrzowska zbroja rycerza', 'Master knight’s armour'); },
    get opis() { return tx('Polerowana stal ze złotą lamówką i szkarłatna peleryna na ramionach.', 'Polished steel with gold trim and a scarlet cape on the shoulders.'); } },
  { id: 'skorzany_helm', nazwa: 'Skórzany hełm', miejsce: 'helm', moc: 1, cena: 800 },
  { id: 'zelazny_helm', nazwa: 'Żelazny hełm', miejsce: 'helm', moc: 2, cena: 5200 },
  { id: 'helm_rogaty', nazwa: 'Złoty rogaty hełm', miejsce: 'helm', moc: 6, cena: 15000, opis: 'Złocisty, z nosalem i dwoma białymi rogami.' },
  // Nakrycia głowy widać na ludziku (rysunki w look.ts).
  { id: 'kapelusz', nazwa: 'Kapelusz Robin Hooda', miejsce: 'helm', moc: 1, cena: 900 },
  { id: 'czapka_maga', nazwa: 'Magiczna czapka', miejsce: 'helm', moc: 1, cena: 2500, gdzie: 'biblioteka' },
  { id: 'korona', nazwa: 'Korona', miejsce: 'helm', moc: 3, cena: 0, opis: 'Królewska! Tylko za tajne hasło albo w nagrodę.' },
  { id: 'skorzane_buty', nazwa: 'Skórzane buty', miejsce: 'buty', moc: 1, cena: 600 },
  { id: 'zelazne_buty', nazwa: 'Żelazne buty', miejsce: 'buty', moc: 2, cena: 4400 },
  // Mityczne: nie ma ich w sklepach, dostaje się je za tajne hasło (np. z ulotki
  // w prawdziwym miejscu). Hasła i nagrody ustawia się w panelu admina.
  { id: 'swietlisty', nazwa: 'Świetlisty miecz', miejsce: 'bron', moc: 9, cena: 0, efekt: 'swiatlo', dodatki: { swiatlo: [4, 6] }, mocWymaga: 5, opis: 'Świeci – widzisz o połowę dalej, a jego ciosy palą nieumarłych światłem.' },
  // Unique weapons are to be per country (owner: Excalibur only in England) – how it is found comes later.
  { id: 'excalibur', nazwa: 'Excaliboo', miejsce: 'bron', moc: 17, cena: 0, wymaganyPoziom: 10, efekt: 'swiatlo', dodatki: { swiatlo: [6, 10] }, specjalny: 'blask', mocWymaga: 7,
    get opis() { return tx('Miecz legendarnego ducha. Udźwigniesz go od 10. poziomu i krzepy 5; od krzepy 7 budzi się jego światło i Blask Excaliboo.', 'The sword of a legendary ghost. Requires level 10 and Strength 5. Its light and Excaliboo’s Radiance awaken at Strength 7.'); } },
  // Talizmany (miejsce na szyi): tylko w nagrodę za misje.
  { id: 'podkowa_szczescia', nazwa: 'Podkowa Szczęścia', miejsce: 'talizman', moc: 0, cena: 0, efekt: 'szczescie', opis: 'Dopóki ją nosisz, każdy potwór i każda rozbita banda dają 10% więcej monet.' },
  { id: 'gromowladny', nazwa: 'Gromowładny miecz', miejsce: 'bron', moc: 10, cena: 0, wymaganyPoziom: 8, efekt: 'pioruny', dodatki: { piorun: [1, 9] },
    lancuch: { magia: 3, szansa: 0.25, skoki: 3, mnoznik: 0.6, zasiegW: 3 },
    opis: 'Od 8. poziomu i krzepy 6: sam razi piorunami wrogów w pobliżu, a jego ciosy niosą piorun. Kto zna magię (3), ten puszcza łańcuch po kilku wrogach.' },
  // „Serce Zębatka” (owner's quest chain, 6 Oct 2026): rewards of its missions, made in the admin panel.
  { id: 'gwizdek_maszynisty', nazwa: 'Gwizdek Maszynisty', miejsce: 'talizman', moc: 0, cena: 0, efekt: 'szybkosc', opis: 'Mosiężny gwizdek z parowozu. Noszony jako talizman: chodzisz o 4% szybciej.' },
  { id: 'kluczyk_nakrecacz', nazwa: 'Kluczyk Nakręcacz', miejsce: 'talizman', moc: 0, cena: 0, efekt: 'szybkosc', opis: 'Kluczyk do nakręcania mechanizmów. Noszony jako talizman: chodzisz o 4% szybciej.' },
  { id: 'kieszonkowy_chronometr', nazwa: 'Kieszonkowy Chronometr', miejsce: 'talizman', moc: 0, cena: 0, efekt: 'szybkosc', opis: 'Tyka równo jak serce Zębatka. Noszony jako talizman: chodzisz o 4% szybciej.' },
  { id: 'cukierniczy_cylinder', nazwa: 'Cukierniczy Cylinder', miejsce: 'helm', moc: 1, cena: 0, efekt: 'zycie', opis: 'Pachnie lukrem. Daje jedno serce życia więcej.' },
  // „Przebudzenie Starego Grodu” (owner's spec, 6 Oct 2026): rewards of its chain; numbers as in the spec.
  // „Czarci Wyrok” (owner, 1 Nov 2026): the name and description in both languages (getters: read in the player's language).
  { id: 'pioro_trybunalu', get nazwa() { return tx('Pióro Trybunału', 'Tribunal Quill'); }, miejsce: 'talizman', moc: 0, cena: 0, efekt: 'celnosc', get opis() { return tx('Pióro, którym zapisano sprawiedliwy wyrok. Z nim trafiasz, w co celujesz (+10% trafień).', 'The quill that wrote a just verdict. With it you hit what you aim at (+10% hits).'); } },
  { id: 'zegarek_czeladnika', nazwa: 'Zegarek czeladnika', miejsce: 'talizman', moc: 0, cena: 0, efekt: 'celnosc', opis: 'Tyka równo jak serce. Z nim trafiasz, w co celujesz (+10% trafień).' },
  { id: 'filtr_aetherowy', nazwa: 'Filtr aetherowy', miejsce: 'talizman', moc: 1, cena: 0, efekt: 'obrona', opis: 'Od Pustelnika ze Starego Gaju. Dziki aether omija cię bokiem (obrona +1).' },
  { id: 'klasztorny_pochlaniacz', nazwa: 'Klasztorny pochłaniacz', miejsce: 'zbroja', moc: 5, cena: 0, opis: 'Nosili go dominikanie w czasach Wielkiej Wojny o Tryby.' },
  { id: 'plaszcz_cechmistrza', nazwa: 'Płaszcz Cechmistrza', miejsce: 'zbroja', moc: 6, cena: 0, opis: 'Dla Strażnika Serca Miasta.' },
  { id: 'karabin_trybunal', nazwa: 'Karabin „Trybunał”', miejsce: 'bron', rodzaj: 'luk', amunicja: 'naboje', moc: 16, cena: 0, wytrzymalosc: 1600, opis: 'Parowy karabin wyborowy. Wyrok zapada z daleka.' },
  // Elzet 10 (owner's quest, 30 Oct 2026; content/elzet.ts): the robot's gifts. Numbers temporary.
  // Talizmany z trofeów (atlas, etap 2b; przepisy: content/talizmany.ts, warsztat mechanika → „Wytwórz”).
  { id: 'latarenka_blon', get nazwa() { return tx('Latarenka z błon', 'Membrane lantern'); }, miejsce: 'talizman', moc: 0, cena: 0, efekt: 'lampa', get opis() { return tx('Błony gacka napięte na drucie, w środku tli się sadza. Nocą widzisz o 25% dalej.', 'Bat membranes on a wire frame with soot glowing inside. You see 25% farther at night.'); } },
  { id: 'naszyjnik_swietlikow', get nazwa() { return tx('Naszyjnik świetlików', 'Firefly necklace'); }, miejsce: 'talizman', moc: 0, cena: 0, efekt: 'lampa', premiaSwiatla: 0.5,
    get opis() { return tx('W kroplach żywicy migoczą świetliki. Nocą widzisz o 50% dalej.', 'Fireflies flicker in drops of resin. You see 50% farther at night.'); } },
  { id: 'serce_arkionu', get nazwa() { return tx('Serce Arkionu', 'Heart of Arkion'); }, miejsce: 'talizman', moc: 0, cena: 0, jakosc: 3, efekt: 'lampa', premiaSwiatla: 1,
    get opis() { return tx('Kryształ pulsuje w rytmie twojego serca. Podwaja promień światła w nocy.', 'The crystal pulses with your heartbeat. Doubles your light radius at night.'); } },
  { id: 'szczurzy_naszyjnik', get nazwa() { return tx('Szczurzy naszyjnik', 'Rat-tooth necklace'); }, miejsce: 'talizman', moc: 0, cena: 0, efekt: 'szczescie', get opis() { return tx('Sznurek szczurzych zębów. Potwory i bandy dają 10% więcej monet.', 'A string of rat teeth. Monsters and gangs give 10% more coins.'); } },
  { id: 'kocie_oko', get nazwa() { return tx('Kocie oko', 'Cat’s eye'); }, miejsce: 'talizman', moc: 0, cena: 0, efekt: 'celnosc', get opis() { return tx('Kocie wąsy splecione wokół szkiełka. Trafiasz pewniej (+10% trafień).', 'Cat whiskers woven round a glass bead. You hit more surely (+10% hits).'); } },
  { id: 'zebaty_bieg', get nazwa() { return tx('Zębaty bieg', 'Cog gear'); }, miejsce: 'talizman', moc: 0, cena: 0, efekt: 'szybkosc', get opis() { return tx('Pięć zębatek żuka w małym mechanizmie. Chodzisz o 4% szybciej.', 'Five beetle cogs in a little mechanism. You walk 4% faster.'); } },
  { id: 'rdzawy_napiersnik', get nazwa() { return tx('Rdzawy napierśnik', 'Rusty breastplate'); }, miejsce: 'talizman', moc: 1, cena: 0, efekt: 'obrona', get opis() { return tx('Pancerzyki rdzawców nanizane na zębatkę. Obrona +1.', 'Rustbeetle shells threaded on a cog. Defence +1.'); } },
  { id: 'zawor_golema', get nazwa() { return tx('Zawór golema', 'Golem valve'); }, miejsce: 'talizman', moc: 2, cena: 0, efekt: 'obrona', get opis() { return tx('Mosiężny zawór z serca rurowego golema, wciąż ciepły. Obrona +2.', 'A brass valve from a pipe golem’s heart, still warm. Defence +2.'); } },
  { id: 'zlota_pilka', nazwa: 'Złota piłka na łańcuszku', miejsce: 'talizman', moc: 0, cena: 0, efekt: 'celnosc', opis: 'Została po Elzecie 10. Noszona jako talizman: trafiasz pewniej (+10% trafień).' },
  { id: 'buty_biegacza', nazwa: 'Buty biegacza', miejsce: 'buty', moc: 2, cena: 0, bieg: 0.1, opis: 'Magiczne buty od Elzeta 10 („Prosto z butiku”). Chodzisz o 10% szybciej.' },
  // TESTOWY, do usunięcia po testach (content/kamienTeleportacji.ts). „nagroda” = poza zwykłą ofertą; w sklepie widzą go tylko
  // testerzy wskazani przez serwer (GameScene.shopStock).
  { id: 'kamien_teleportacji', get nazwa() { return tx('Kamień teleportacji', 'Teleport stone'); }, miejsce: 'talizman', moc: 0, cena: 1, gdzie: 'nagroda', fabularny: true, uzycie: 'teleport',
    get opis() { return tx('Kamień dla testerów. Podaj mu współrzędne, a przeniesie cię w najbliższe miejsce, gdzie da się stanąć. Nie zużywa się.', 'A stone for testers. Give it coordinates and it takes you to the nearest place where you can stand. It never runs out.'); } },
  { id: 'paczek', nazwa: 'Pączek', miejsce: 'talizman', moc: 0, cena: 0, fabularny: true,
    leczenie: WYTWORCY.paczkarnia.hearts,
    opis: 'Pączek z Dobrej Cukierni. Ktoś łasy na słodycze na pewno go zechce.' },
  {
    id: 'hamburger', nazwa: 'Burger warzywny', miejsce: 'talizman', moc: 0, cena: 0,
    leczenie: WYTWORCY.mcdonalds.hearts,
    opis: 'Przygotowany wyłącznie z warzyw. Leczenie zużywa go po miksturach i jadalnych zbiorach.',
  },
];

// Training/prologue equipment remains usable at skill 1. Thresholds follow weapon families.
const WYMAGANIA_BRONI: Record<string, number> = {
  kijek: 1, miecz_rekruta: 1, luk_rekruta: 1, luk_marcina: 1, rozdzka_szkolna: 1,
  prosty_miecz_2h: 4, topor_drwalski: 5, buzdygan: 5, mlot_kowalski: 6,
  miecz_dwureczny: 8, topor_dwureczny: 9, mlot_dwureczny: 10, mlot_burzowy: 12,
  zelazny: 3, miecz_mosiezny: 4, stalowy: 5, szabla_hartowana: 8, rycerski: 10,
  karabela_damascenska: 12, szklany_miecz: 10, siekiera: 1,
  luk: 1, luk_refleksyjny: 5, dlugi_luk: 7, kusza: 10, pistolet_parowy: 12,
  rozdzka_rosy: 1, rozdzka_serca: 3, kostur_opiekuna: 4, kostur_jutrzenki: 7,
  rozdzka: 1, kostur_krysztalowy: 4, swietlisty: 1, gromowladny: 6, excalibur: 5, karabin_trybunal: 12,
};
for (const p of PRZEDMIOTY) if (p.miejsce === 'bron') p.wymaganySkill = WYMAGANIA_BRONI[p.id] ?? 1;

/** Five qualities for the three families whose ranges the owner approved (29 Oct 2026).
 * Existing IDs are the ordinary quality; never rename save/quest identifiers. */
/** Jakość w nazwie jako gwiazdki: „Stalowy miecz ★★★”. */
const zGwiazdkami = (nazwa: string, q: number) => `${nazwa} ${'★'.repeat(q + 1)}`;
export const nazwaBezJakosci = (nazwa: string) => nazwa.replace(/\s*(★+| — .*)$/, '');
export const JAKOSCI_BRONI = ['Kiepski', 'Zwykły', 'Solidny', 'Doskonały', 'Mistrzowski'];
const RODZINY_BRONI: [string, number, number][] = [['kijek', 3, 5], ['zelazny', 5, 7], ['stalowy', 7, 10]];
for (const [id, min, max] of RODZINY_BRONI) {
  const p = PRZEDMIOTY.find(p => p.id === id)!;
  const nazwa = p.nazwa;
  p.baza = id; p.jakosc = 1; p.obrazenia = [min + 1, max + 1];
  p.nazwa = zGwiazdkami(nazwa, 1);
  for (const q of [0, 2, 3, 4]) PRZEDMIOTY.push({ ...p, id: `${id}_jakosc${q}`, jakosc: q,
    nazwa: zGwiazdkami(nazwa, q), obrazenia: [min + q, max + q] });
}

// Preserve each steel sword's quality, appearance, requirements and base damage.
for (const base of PRZEDMIOTY.filter(p=>p.baza==='stalowy')) for (const stopien of [1,2,3] as const) {
  const weapon = zlozPrzedmiot(base,{przedrostek:{id:'wampir',stopien}},'pl');
  const percent=PRZEDROSTKI.wampir.wartosci[stopien-1];
  PRZEDMIOTY.push({...weapon, gdzie:'lup',
    get nazwa(){return tx(weapon.nazwa, PRZEDROSTKI.wampir.nazwy[stopien-1].en+' steel sword')},
    get opis(){
    return tx(opisEfektu('wysysanie',percent,'pl'),opisEfektu('wysysanie',percent,'en'));
  }});
}

// Only leech is playable locally. Other unimplemented effects never appear on loot.
export function mieczZeSkrzyni(id:string, ukryta:boolean, klasa:number, poziom:number, los:()=>number) {
  const base=PRZEDMIOTY.find(p=>p.id===id);
  if(base?.baza!=='stalowy'||id.includes('~')) return id;
  const prefix=losujCechy(base,ukryta?'ukryta':'skrzynia',klasa,poziom,los)?.przedrostek;
  return prefix?.id==='wampir' ? id+'~wampir'+prefix.stopien : id;
}

/** Armour qualities share save IDs and artwork with their ordinary variant. */
export const JAKOSCI_PANCERZA = ['Kiepska', 'Zwykła', 'Dobra', 'Świetna', 'Doskonała'];
const RODZINY_PANCERZA: [string, number[]][] = [
  ['skorzana_zbroja', [5, 6, 7, 8, 10]], ['kolczuga', [9, 10, 11, 12, 14]],
  ['skorzany_helm', [2, 3, 4, 5, 6]], ['zelazny_helm', [4, 5, 6, 7, 8]],
  ['skorzane_buty', [1, 2, 3, 4, 5]], ['zelazne_buty', [3, 4, 5, 6, 7]],
];
for (const [id, wartosci] of RODZINY_PANCERZA) {
  const p = PRZEDMIOTY.find(p => p.id === id)!;
  const nazwa = p.nazwa;
  p.baza = id; p.jakosc = 1; p.moc = wartosci[1];
  p.nazwa = zGwiazdkami(nazwa, 1);
  for (const q of [0, 2, 3, 4]) PRZEDMIOTY.push({ ...p, id: `${id}_jakosc${q}`, jakosc: q,
    nazwa: zGwiazdkami(nazwa, q), moc: wartosci[q] });
}

/** Kaftan łowcy: pancerz prawie bez zmian, z gwiazdkami rośnie krytyk (KRYTYK_JAKOSCI). */
{
  const p = PRZEDMIOTY.find(p => p.id === 'kaftan_lowcy')!;
  // Taken before the getters below replace it on `p` itself – reading p.opis there would call itself forever.
  const opis = Object.getOwnPropertyDescriptor(p, 'opis')!.get!;
  const kaftan = (q: number) => ({ baza: p.id, jakosc: q, moc: [1, 2, 2, 3, 4][q],
    get nazwa() { return zGwiazdkami(tx('Kaftan łowcy', 'Hunter’s jerkin'), q); }, get opis() { return opis.call(p); } });
  for (const q of [0, 2, 3, 4]) PRZEDMIOTY.push({ id: `${p.id}_jakosc${q}`, miejsce: p.miejsce, cena: p.cena, stroj: p.stroj, ...kaftan(q) } as Przedmiot);
  Object.defineProperties(p, Object.getOwnPropertyDescriptors(kaftan(1)));
}

/**
 * Krytyk strzału, w punktach procentowych (właściciel, 22.12.2026: każdy łuk ma 5%, lepszy sprzęt dodaje od 2 do 10,
 * wprawa do 15; najlepszy zestaw 67%, około 10. poziomu ok. 40%). Talizmany dają trafienie, nie krytyk.
 * Sprzęt z gwiazdkami: 1–5★ po kolei.
 */
const KRYTYK: Record<string, number> = {
  luk_marcina: 2, luk_refleksyjny: 3, dlugi_luk: 5, kusza: 7, pistolet_parowy: 8, karabin_trybunal: 10,
  kolczan_lowcy: 3, kolczan_zloty: 7, kapelusz: 4,
};
const KRYTYK_JAKOSCI: Record<string, number[]> = {
  kaftan_lowcy: [2, 4, 6, 8, 10], skorzany_helm: [2, 3, 5, 7, 10], skorzane_buty: [2, 3, 5, 7, 10],
};
for (const p of PRZEDMIOTY) {
  const n = KRYTYK_JAKOSCI[p.baza ?? '']?.[p.jakosc ?? 1] ?? KRYTYK[p.id];
  if (n) p.krytyk = n;
}

/** Krzepa do metalowych i kościanych części (właściciel, 22.12.2026: „od 5, a mocniejsze nawet wyżej”): rodzina,
 *  a świetna i doskonała jakość o 1 i 2 więcej. */
const KRZEPA_PANCERZA: Record<string, number> = {
  kolczuga: 5, zelazny_helm: 5, zelazne_buty: 5, kosciany_helm: 5, kosciana_zbroja: 6, helm_rogaty: 8, zbroja_mistrza: 8,
};
for (const p of PRZEDMIOTY) {
  const k = KRZEPA_PANCERZA[p.baza ?? p.id];
  if (k) p.wymaganaKrzepa = k + (p.baza ? Math.max(0, (p.jakosc ?? 1) - 2) : 0);
}

/** Talizman szybkości (efekt 'szybkosc'): o tyle szybciej chodzisz za każdy noszony. */
export const SZYBKOSC_TALIZMANU = 0.04;
/** Przedmiot z efektem 'zycie': tyle połówek serca więcej (2 = jedno serce). */
export const ZYCIE_PRZEDMIOTU = 2;
/** Przedmiot z efektem 'celnosc': tyle punktów procentowych łatwiej trafić. */
export const CELNOSC_PRZEDMIOTU = 10;

/** Świetlisty miecz: o ile razy dalej widać. */
export const SWIATLO = 1.5;
/** Gromowładny miecz: co ile ms piorun, jak daleko (w metrach) i ile zabiera życia. */
export const PIORUNY = { co: 2200, zasiegM: 60, obrazenia: 8 };
/** Podkowa Szczęścia: mnożnik monet za potwory i bandy. */
export const PODKOWA = 1.1;

export const MIEJSCA: Record<Miejsce, string> = {
  bron: 'Broń',
  dystans: 'Druga ręka',
  zbroja: 'Zbroja',
  helm: 'Hełm',
  buty: 'Buty',
  amulet: 'Amulet',
  talizman: 'Talizman',
  talizman2: 'Talizman',
  talizman3: 'Talizman',
};


/** Plecak: ile miejsc i ile owoców mieści się w jednym miejscu. */
/** Plecak: tyle miejsc; jedna grupa (owoce, warzywa…) mieści tyle sztuk na miejsce. */
export const PLECAK = { miejsc: 20 };

// ----------------------------------------------------------------------------
//  UMIEJĘTNOŚCI rosną od używania: każde trafienie (wroga, drzewa, lalki,
//  tarczy, kryształu) to 1 punkt. Poziom 2 wymaga 100 punktów, każdy kolejny
//  do 10. 1,5 raza więcej, a od 11. każdy kolejny MNOZNIK_PO_10 (1,25) raza więcej niż
//  poprzedni (poziom 10 ≈ 7 500 trafień, poziom 20 ≈ 114 000).
//  Najwyżej poziom 20. Przerwy, celność i obrażenia: content/walka.ts
//  (magia na razie po staremu: `przerwa` − poziom × `szybciejNaPoziom`).
// ----------------------------------------------------------------------------
export const UMIEJETNOSCI: Record<Umiejetnosc, { nazwa: string; dopelniacz: string; przerwa: number; szybciejNaPoziom: number }> = {
  miecz: { nazwa: 'Krzepa', dopelniacz: 'krzepy', przerwa: 320, szybciejNaPoziom: 18 },
  luk: { nazwa: 'Celność', dopelniacz: 'celności', przerwa: 650, szybciejNaPoziom: 35 },
  magia: { nazwa: 'Skupienie', dopelniacz: 'skupienia', przerwa: 750, szybciejNaPoziom: 40 },
};
export const PIERWSZY_POZIOM = 100;
export const MNOZNIK_POZIOMU = 1.5;
export const MNOZNIK_PO_10 = 1.25;
export const MAKS_POZIOM = 20;
/** Points needed to go from level `level - 1` to `level` (level ≥ 2). */
export function kosztPoziomu(level: number) {
  const early = Math.min(level, 10) - 2;
  return Math.round(PIERWSZY_POZIOM * MNOZNIK_POZIOMU ** early * MNOZNIK_PO_10 ** Math.max(0, level - 10));
}

/** Nauka magii w bibliotece. */
export const NAUKA_MAGII = 150;
/** Lekcja w szkole: za tyle monet tyle punktów praktyki. */
export const LEKCJA = { cena: 50, punkty: 40 };
