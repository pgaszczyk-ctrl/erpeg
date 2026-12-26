import { BRON_BANDYTOW, KOSCI, SPRZET_SZEFA } from './sprzetZLupu';
// Łup i EXP stworków (właściciel, 26.10.2026: „dodaj stworki do strony admin i pozwól ustalać loot i expa za
// każdego; loot z listy wszystkich przedmiotów z gry, ilość + szansa, plusik dla kolejnego”).
// Ustawiane w panelu admina (zakładka „🐺 Stworki”, tabela `stwory_lup`, docs/sql/stwory-lup.sql), czytane przy
// starcie gry (RPC `game_stwory`). Każdy wiersz łupu losowany OSOBNO – „2 złota 50 %, 1 złoto 30 %” może dać 0, 1, 2
// albo 3 złota. Stosowane w trybie „nowej walki” (walka/live.ts); bez ustawień stworek daje to, co zawsze.
// Bez Phasera – używa tego też panel admina.
import { ZALOGI } from './forty';
import { PRZEDMIOTY, nazwaBezJakosci } from './przedmioty';
import { OWOCE, type Owoc } from './sklepy';
import { AMUNICJA, type Amunicja } from './zuzycie';

/** Quality order: poor, ordinary, solid, excellent, masterwork. */
export const SZANSE_JAKOSCI = [21, 22, 25, 22, 10] as const;
export function losujJakosc(los: () => number) {
  const n = Math.max(0, Math.min(.999999999, los())) * 100;
  let sum = 0;
  for (let q = 0; q < SZANSE_JAKOSCI.length; q++) { sum += SZANSE_JAKOSCI[q]; if (n < sum) return q; }
  return 4;
}

export interface WierszLupu {
  /** Co: 'zloto', 'diament', 'mikstura' (stare 'serce' z panelu = mikstura), id towaru (OWOCE), amunicji (AMUNICJA) albo przedmiotu (PRZEDMIOTY). */
  co: string;
  ile: number;
  /** Szansa w procentach (0,05 = jeden raz na 2000). */
  szansa: number;
}

export interface UstawieniaStworka {
  exp: number | null;
  lup: WierszLupu[];
}

/** Stworki do ustawienia w panelu (id jak w grze, ENEMY_KINDS w objects/Slime.ts; exp = domyślne z gry). */
export const STWORY: { id: string; nazwa: string; exp: number; gdzie: string }[] = [
  { id: 'wilk', nazwa: 'Wilk', exp: 12, gdzie: 'łowiska (obrzeże), parki, grupki na zieleni' },
  { id: 'warg', nazwa: 'Warg', exp: 45, gdzie: 'łowiska (głębia, obstawa bossa)' },
  { id: 'glut', nazwa: 'Chochlik (rzuca żołędziami)', exp: 5, gdzie: 'grupki w mieście, towarzysze wargów w głębi łowiska' },
  { id: 'koziol', nazwa: 'Mosiężny Kozioł (boss)', exp: 150, gdzie: 'rdzeń łowiska' },
  { id: 'bandyta', nazwa: 'Bandyta', exp: 15, gdzie: 'misje, noc' },
  { id: 'wielki_glut', nazwa: 'Wielki chochlik', exp: 40, gdzie: 'misje' },
  { id: 'driada', nazwa: 'Driada', exp: 10, gdzie: 'misje w lesie' },
  { id: 'zombie', nazwa: 'Zombie', exp: 10, gdzie: 'misje przy wodzie' },
  { id: 'szkielet', nazwa: 'Szkielet', exp: 10, gdzie: 'misje przy cmentarzu' },
  { id: 'herszt', nazwa: 'Herszt', exp: 60, gdzie: 'misje' },
  { id: 'duch', nazwa: 'Duch cmentarny', exp: 15, gdzie: 'nocą na cmentarzach' },
  { id: 'upior', nazwa: 'Upiór krypty (boss lochu)', exp: 90, gdzie: 'lochy pod cmentarzami' },
  { id: 'szczur', nazwa: 'Szczur kanałowy', exp: 4, gdzie: 'piwnice zajętych domów, kanały, studzienki' },
  { id: 'szczurzy_krol', nazwa: 'Szczurzy Król (elita)', exp: 45, gdzie: 'gniazda szczurów w piwnicach i kanałach' },
  { id: 'kopacz', nazwa: 'Kopacz', exp: 12, gdzie: 'komórki, piwnice, pola, kopalnie' },
  { id: 'stary_kopacz', nazwa: 'Stary kopacz (elita)', exp: 50, gdzie: 'nory kopaczy' },
  { id: 'pajak', nazwa: 'Pająk piwniczny / Przędziuch', exp: 10, gdzie: 'strychy, jaskinie, krypty, gęsty las' },
  { id: 'tkaczka', nazwa: 'Duża tkaczka / Wielki Przędziuch (elita)', exp: 45, gdzie: 'jaskinie, strychy, głębia leśnych łowisk' },
  { id: 'kominiarz', nazwa: 'Kominiarz', exp: 11, gdzie: 'strychy i kotłownie zajętych domów' },
  { id: 'rdzawiec', nazwa: 'Rdzawiec (rój)', exp: 4, gdzie: 'parter zajętych domów, kopalnie, zaplecza' },
  { id: 'zebatkowy_zuk', nazwa: 'Zębatkowy żuk', exp: 22, gdzie: 'domy zajęte przez chochliki, podziemia' },
  { id: 'nakrecany_taran', nazwa: 'Nakręcany Taran (elita)', exp: 70, gdzie: 'piwnice domów chochlików' },
  { id: 'gacek', nazwa: 'Gacek strychowy (rój)', exp: 4, gdzie: 'strychy, krypty, jaskinie' },
  { id: 'dachowiec', nazwa: 'Dachowiec', exp: 8, gdzie: 'parki i podwórka nocą' },
  { id: 'rurowy_golem', nazwa: 'Rurowy golem (rzadka elita)', exp: 90, gdzie: 'piwnice dużych domów, podziemia, kopalnie' },
  { id: 'skrzyniak', nazwa: 'Skrzyniak', exp: 35, gdzie: 'piwnice zajętych domów, głębsze lochy' },
  { id: 'starsza_driada', nazwa: 'Starsza driada (elita)', exp: 45, gdzie: 'matecznik obozu driad' },
  { id: 'debowiec', nazwa: 'Dębowiec', exp: 40, gdzie: 'obóz driad, głąb leśnych łowisk' },
  { id: 'stary_debowiec', nazwa: 'Stary dębowiec (elita)', exp: 95, gdzie: 'drugi krąg obozu driad' },
  { id: 'niedzwiedz', nazwa: 'Niedźwiedź', exp: 60, gdzie: 'gawra w rdzeniu leśnego łowiska' },
  { id: 'stary_niedzwiedz', nazwa: 'Stary niedźwiedź (elita)', exp: 120, gdzie: 'rzadko zamiast niedźwiedzia' },
  { id: 'bagniak', nazwa: 'Bagniak', exp: 12, gdzie: 'bagna, groble, mokre brzegi' },
  { id: 'szeroki_bagniak', nazwa: 'Szeroki bagniak (elita)', exp: 55, gdzie: 'serce bagna' },
  { id: 'pniak', nazwa: 'Pniak', exp: 8, gdzie: 'obozy driad, wyręby i skraje lasu' },
  { id: 'dzik', nazwa: 'Dzik', exp: 18, gdzie: 'miedze i skraje pól' },
  { id: 'piaskowy_szczypiec', nazwa: 'Piaskowy szczypiec', exp: 12, gdzie: 'suche łowiska, piaski' },
  { id: 'duzy_szczypiec', nazwa: 'Duży szczypiec (elita)', exp: 55, gdzie: 'rdzeń suchego łowiska' },
  { id: 'gekon_cierniowy', nazwa: 'Gekon cierniowy', exp: 12, gdzie: 'rumowiska, ciepłe mury, suche skały' },
  { id: 'jezozwierz', nazwa: 'Jeżozwierz kolczasty', exp: 22, gdzie: 'suche skraje lasu (ciepłe regiony)' },
  { id: 'kamiennik', nazwa: 'Kamiennik', exp: 60, gdzie: 'rumowiska i górskie szlaki' },
  { id: 'kozica', nazwa: 'Kozica skalna', exp: 18, gdzie: 'górskie zbocza' },
  { id: 'szpon_stepowy', nazwa: 'Szpon stepowy', exp: 24, gdzie: 'trawy i zarośla w suchych regionach' },
  { id: 'sep', nazwa: 'Sęp szaropióry', exp: 16, gdzie: 'otwarte suche tereny' },
  { id: 'sniezny_wilk', nazwa: 'Śnieżny wilk', exp: 12, gdzie: 'chłodne lasy, gdy leży śnieg' },
  { id: 'waz_pnaczowy', nazwa: 'Wąż pnączowy', exp: 20, gdzie: 'wilgotne ciepłe lasy (Azja, Afryka, Ameryka Łacińska)' },
  { id: 'malpolud', nazwa: 'Małpolud', exp: 24, gdzie: 'dżungla Ameryki, Azji i Oceanii – wioski małpoludów' },
  { id: 'malpolud_miotacz', nazwa: 'Miotacz kokosów', exp: 22, gdzie: 'dżungla – wioski małpoludów' },
  { id: 'stary_malpolud', nazwa: 'Srebrnogrzbiety wódz (elita)', exp: 100, gdzie: 'serce wioski małpoludów' },
  { id: 'chupacabra', nazwa: 'Chupacabra', exp: 24, gdzie: 'dżungla obu Ameryk – gniazda chupacabr' },
  { id: 'stara_chupacabra', nazwa: 'Matka chupacabr (elita)', exp: 75, gdzie: 'środek gniazda chupacabr' },
  { id: 'trzcinowy_lowca', nazwa: 'Trzcinowy łowca', exp: 36, gdzie: 'brzegi rzek w ciepłych regionach' },
  { id: 'krab_brzegowy', nazwa: 'Krab brzegowy', exp: 18, gdzie: 'morskie wybrzeże' },
  { id: 'szronowy_upior', nazwa: 'Szronowy upiór', exp: 48, gdzie: 'krypty i jaskinie na północy albo zimą' },
  { id: 'krasnolud_wartownik', nazwa: 'Krasnoludzki wartownik', exp: 30, gdzie: 'forty Klanu Żarowych Trybów' },
  { id: 'krasnolud_kusznik', nazwa: 'Krasnoludzki kusznik', exp: 30, gdzie: 'forty – przy bramach i maszynach' },
  { id: 'krasnolud_majster', nazwa: 'Majster Trybów', exp: 90, gdzie: 'forty – przy ciepłej maszynie' },
  { id: 'krasnolud_wodz', nazwa: 'Wódz Żarowych Trybów', exp: 280, gdzie: 'forty – przed domem rady' },
  { id: 'rabus_zabijaka', nazwa: 'Zabijaka z Doliny', exp: 28, gdzie: 'forty Parowych Rabusiów (Ameryka Pn.)' },
  { id: 'rabus_rewolwerowiec', nazwa: 'Rewolwerowiec z Doliny', exp: 30, gdzie: 'forty Rabusiów – bramy i drezyna' },
  { id: 'rabus_dynamitard', nazwa: 'Dynamitard', exp: 85, gdzie: 'forty Rabusiów – przy drezynie' },
  { id: 'rabus_herszt', nazwa: 'Herszt w cylindrze', exp: 270, gdzie: 'forty Rabusiów – przed domem rady' },
  { id: 'kajman_straznik', nazwa: 'Kajmani strażnik', exp: 30, gdzie: 'forty Kajmaniego Bractwa (Brazylia)' },
  { id: 'kajman_harpunnik', nazwa: 'Kajmani harpunnik', exp: 32, gdzie: 'forty Kajmanów – bramy i szopa łodzi' },
  { id: 'kajman_mulowy', nazwa: 'Mułowy kajman', exp: 88, gdzie: 'forty Kajmanów – przy szopie łodzi' },
  { id: 'kajman_stary', nazwa: 'Stary Kajman', exp: 290, gdzie: 'forty Kajmanów – przed domem rady' },
  { id: 'goracznik', nazwa: 'Gorącznik', exp: 34, gdzie: 'głębokie poziomy jaskiń i kopalń' },
  { id: 'borowy', nazwa: 'Borowy (legenda)', exp: 320, gdzie: 'matecznik w dużym lesie (Polska)' },
  { id: 'baba_wodna', nazwa: 'Baba Wodna (legenda)', exp: 280, gdzie: 'brzeg rzeki lub jeziora (Polska)' },
  { id: 'poludnica', nazwa: 'Południca (legenda)', exp: 280, gdzie: 'pole w upalne południe (Polska)' },
  { id: 'licho', nazwa: 'Licho (legenda)', exp: 200, gdzie: 'zarośla i stare chaty nocą (Polska)' },
];

/** Wszystko, co może wypaść (lista do wyboru w panelu). */
export function lupOpcje(): { id: string; nazwa: string; grupa: string }[] {
  return [
    { id: 'zloto', nazwa: 'Złoto (monety)', grupa: 'Pieniądze' },
    { id: 'diament', nazwa: 'Diament', grupa: 'Pieniądze' },
    { id: 'mikstura', nazwa: 'Mikstura leczenia', grupa: 'Leczenie' },
    ...(Object.keys(OWOCE) as Owoc[]).filter((k) => k !== 'mikstura').map((k) => ({ id: k, nazwa: OWOCE[k].nazwa, grupa: 'Towary' })),
    ...(Object.keys(AMUNICJA) as Amunicja[]).map((k) => ({ id: k, nazwa: AMUNICJA[k].nazwa, grupa: 'Amunicja' })),
    ...PRZEDMIOTY.filter(p => p.baza === p.id).map(p => ({ id: `los_${p.id}`, nazwa: `${nazwaBezJakosci(p.nazwa)} — losowa jakość (21/22/25/22/10%)`, grupa: p.miejsce === 'bron' ? 'Broń — losowa jakość' : 'Pancerze — losowa jakość' })),
    ...PRZEDMIOTY.map((p) => ({ id: p.id, nazwa: `${p.nazwa}${p.obrazenia ? ` (${p.obrazenia.join('–')})` : ''}`, grupa: p.miejsce === 'bron' ? 'Broń — rodzaj i jakość' : ['zbroja', 'helm', 'buty'].includes(p.miejsce) ? 'Pancerze — rodzaj i jakość' : 'Przedmioty' })),
  ];
}

/** Ustawienia z serwera (rodzaj → exp/łup); puste, gdy panel nic nie zmienił. */
export const stwory: Record<string, UstawieniaStworka> = {};

export function ustawStwory(v: Record<string, { exp?: number | null; lup?: WierszLupu[] }> | null | undefined) {
  for (const k of Object.keys(stwory)) delete stwory[k];
  for (const [k, s] of Object.entries(v ?? {})) {
    const lup = Array.isArray(s?.lup) ? s.lup.filter((w) => w && typeof w.co === 'string' && w.ile > 0 && w.szansa >= 0) : [];
    stwory[k] = { exp: typeof s?.exp === 'number' ? s.exp : null, lup };
  }
}

/**
 * Łup domyślny (raport 19.11.2026: tabela na produkcji była pusta – za walkę nie było nic). Wzór Tibii/Diablo:
 * złoto prawie zawsze, surowiec do sprzedania często, mikstura rzadko, przedmiot z losową jakością bardzo rzadko,
 * więcej i lepiej im głębiej (warg, boss). Rachunek: ok. 13 monet na wilka (złoto + kieł 15) – pierwszy zakup
 * za 600 po ok. 20 minutach polowania albo od razu z nagrody za prolog (700). Wiersz w panelu admina wygrywa.
 */
export const DOMYSLNY_LUP: Record<string, WierszLupu[]> = {
  // Animals (owner, 22 Nov 2026: „chochliki mogą mieć złoto, ale wilki nie; miecze tylko humanoidy”): no gold and no
  // gear – fangs instead (kieł sells for 15), so a hunt still pays about as much as before.
  wilk: [{ co: 'kiel', ile: 1, szansa: 80 }, { co: 'kiel', ile: 1, szansa: 30 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  warg: [{ co: 'kiel', ile: 2, szansa: 90 }, { co: 'kiel', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 6 }, { co: 'diament', ile: 1, szansa: 0.1 }],
  // Imps are thieves: gold and whatever they stole (some of the gear wolves used to carry went to them).
  glut: [{ co: 'zloto', ile: 3, szansa: 70 }, { co: 'zloto', ile: 3, szansa: 30 }, { co: 'mikstura', ile: 1, szansa: 3 }, { co: 'jablko', ile: 1, szansa: 20 }, { co: 'strzaly', ile: 5, szansa: 10 }, { co: 'los_kijek', ile: 1, szansa: 2 }, { co: 'los_skorzane_buty', ile: 1, szansa: 1.5 }, { co: 'los_skorzany_helm', ile: 1, szansa: 1.5 }, { co: 'los_zelazny', ile: 1, szansa: 1 }],
  koziol: [{ co: 'kiel', ile: 6, szansa: 100 }, { co: 'kiel', ile: 4, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 100 }, { co: 'mikstura', ile: 1, szansa: 60 }, { co: 'diament', ile: 1, szansa: 5 }],
  bandyta: [{ co: 'zloto', ile: 10, szansa: 90 }, { co: 'zloto', ile: 8, szansa: 40 }, { co: 'strzaly', ile: 10, szansa: 25 }, { co: 'mikstura', ile: 1, szansa: 4 }, { co: 'los_zelazny', ile: 1, szansa: 3 }, { co: 'los_skorzany_helm', ile: 1, szansa: 3 }],
  wielki_glut: [{ co: 'zloto', ile: 25, szansa: 100 }, { co: 'zloto', ile: 20, szansa: 50 }, { co: 'mikstura', ile: 1, szansa: 15 }, { co: 'los_zelazny', ile: 1, szansa: 6 }, { co: 'los_skorzana_zbroja', ile: 1, szansa: 6 }, { co: 'los_kolczuga', ile: 1, szansa: 2 }, { co: 'los_stalowy', ile: 1, szansa: 2 }],
  driada: [{ co: 'zywica', ile: 1, szansa: 35 }, { co: 'jablko', ile: 3, szansa: 60 }, { co: 'sliwka', ile: 2, szansa: 40 }, { co: 'mikstura', ile: 1, szansa: 8 }, { co: 'drewno', ile: 1, szansa: 30 }, { co: 'zloto', ile: 3, szansa: 40 }],
  zombie: [{ co: 'zloto', ile: 5, szansa: 80 }, { co: 'mikstura', ile: 1, szansa: 3 }, { co: 'los_skorzane_buty', ile: 1, szansa: 2 }],
  szkielet: [{ co: 'zloto', ile: 6, szansa: 85 }, { co: 'zloto', ile: 4, szansa: 40 }, { co: 'strzaly', ile: 6, szansa: 20 }, { co: 'los_zelazny_helm', ile: 1, szansa: 1.5 }, { co: 'los_kijek', ile: 1, szansa: 3 }],
  herszt: [{ co: 'zloto', ile: 40, szansa: 100 }, { co: 'zloto', ile: 30, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'los_zelazny', ile: 1, szansa: 10 }, { co: 'los_kolczuga', ile: 1, szansa: 5 }, { co: 'diament', ile: 1, szansa: 1 }],
  duch: [{ co: 'zloto', ile: 5, szansa: 80 }, { co: 'mikstura', ile: 1, szansa: 8 }],
  // Atlas bestiariusza, etap 2a: trofea (towary 'surowce', na złoto w sklepie), bez złota i sprzętu – to zwierzęta.
  szczur: [{ co: 'szczurzy_zab', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 1.5 }],
  szczurzy_krol: [{ co: 'szczurzy_zab', ile: 4, szansa: 100 }, { co: 'ogon_krola', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'diament', ile: 1, szansa: 0.5 }],
  kopacz: [{ co: 'pazur_kopacza', ile: 1, szansa: 60 }, { co: 'ruda_zelaza', ile: 1, szansa: 8 }, { co: 'wegiel', ile: 1, szansa: 12 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  stary_kopacz: [{ co: 'pazur_kopacza', ile: 3, szansa: 100 }, { co: 'zloty_pazur', ile: 1, szansa: 60 }, { co: 'ruda_zelaza', ile: 2, szansa: 40 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'diament', ile: 1, szansa: 0.5 }],
  pajak: [{ co: 'nic_pajecza', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  tkaczka: [{ co: 'nic_pajecza', ile: 3, szansa: 100 }, { co: 'jedwab_tkaczki', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'diament', ile: 1, szansa: 0.5 }],
  // Fala A (etap 2b).
  kominiarz: [{ co: 'sadza', ile: 1, szansa: 60 }, { co: 'wegiel', ile: 1, szansa: 10 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  rdzawiec: [{ co: 'rdzawy_pancerzyk', ile: 1, szansa: 45 }, { co: 'ruda_zelaza', ile: 1, szansa: 6 }],
  zebatkowy_zuk: [{ co: 'zebatki', ile: 1, szansa: 70 }, { co: 'ruda_zelaza', ile: 1, szansa: 15 }, { co: 'mikstura', ile: 1, szansa: 4 }],
  nakrecany_taran: [{ co: 'zebatki', ile: 3, szansa: 100 }, { co: 'sprezyna', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'diament', ile: 1, szansa: 0.5 }],
  gacek: [{ co: 'blona_skrzydla', ile: 1, szansa: 45 }, { co: 'mikstura', ile: 1, szansa: 1.5 }],
  dachowiec: [{ co: 'koci_was', ile: 1, szansa: 50 }],
  rurowy_golem: [{ co: 'mosiezny_zawor', ile: 1, szansa: 100 }, { co: 'zebatki', ile: 2, szansa: 70 }, { co: 'miedz', ile: 2, szansa: 50 }, { co: 'mikstura', ile: 1, szansa: 40 }, { co: 'diament', ile: 1, szansa: 1 }],
  starsza_driada: [{ co: 'zywica', ile: 3, szansa: 100 }, { co: 'drewno', ile: 2, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'zloto', ile: 15, szansa: 60 }],
  debowiec: [{ co: 'twarda_kora', ile: 1, szansa: 80 }, { co: 'drewno', ile: 2, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 6 }],
  stary_debowiec: [{ co: 'twarda_kora', ile: 3, szansa: 100 }, { co: 'serce_debu', ile: 1, szansa: 60 }, { co: 'drewno', ile: 4, szansa: 80 }, { co: 'mikstura', ile: 1, szansa: 35 }, { co: 'diament', ile: 1, szansa: 0.5 }],
  niedzwiedz: [{ co: 'skora_niedzwiedzia', ile: 1, szansa: 70 }, { co: 'pazur_niedzwiedzia', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 15 }],
  stary_niedzwiedz: [{ co: 'skora_niedzwiedzia', ile: 1, szansa: 100 }, { co: 'pazur_niedzwiedzia', ile: 2, szansa: 100 }, { co: 'kiel_niedzwiedzia', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 40 }, { co: 'diament', ile: 1, szansa: 1 }],
  bagniak: [{ co: 'skora_bagniaka', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  szeroki_bagniak: [{ co: 'skora_bagniaka', ile: 2, szansa: 100 }, { co: 'perla_bagna', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }],
  pniak: [{ co: 'drewno', ile: 1, szansa: 60 }, { co: 'twarda_kora', ile: 1, szansa: 15 }, { co: 'zywica', ile: 1, szansa: 15 }],
  dzik: [{ co: 'kiel_dzika', ile: 1, szansa: 65 }, { co: 'mikstura', ile: 1, szansa: 4 }],
  piaskowy_szczypiec: [{ co: 'karapaks', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  duzy_szczypiec: [{ co: 'karapaks', ile: 2, szansa: 100 }, { co: 'szczypce', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 30 }],
  gekon_cierniowy: [{ co: 'kolec', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  jezozwierz: [{ co: 'kolec', ile: 3, szansa: 80 }, { co: 'mikstura', ile: 1, szansa: 5 }],
  kamiennik: [{ co: 'rdzen_kamiennika', ile: 1, szansa: 60 }, { co: 'ruda_zelaza', ile: 1, szansa: 40 }, { co: 'mikstura', ile: 1, szansa: 20 }],
  kozica: [{ co: 'rog_kozicy', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 4 }],
  szpon_stepowy: [{ co: 'pazur_szpona', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 5 }],
  sep: [{ co: 'pioro_sepa', ile: 2, szansa: 70 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  sniezny_wilk: [{ co: 'futro_sniezne', ile: 1, szansa: 55 }, { co: 'kiel', ile: 1, szansa: 30 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  waz_pnaczowy: [{ co: 'skora_weza', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  malpolud: [{ co: 'zloto', ile: 9, szansa: 70 }, { co: 'drewno', ile: 1, szansa: 35 }, { co: 'mikstura', ile: 1, szansa: 4 }],
  malpolud_miotacz: [{ co: 'zloto', ile: 8, szansa: 70 }, { co: 'sliwka', ile: 2, szansa: 40 }, { co: 'mikstura', ile: 1, szansa: 4 }],
  stary_malpolud: [{ co: 'zloto', ile: 45, szansa: 100 }, { co: 'kiel', ile: 2, szansa: 70 }, { co: 'mikstura', ile: 1, szansa: 40 }, { co: 'los_skorzana_zbroja', ile: 1, szansa: 6 }],
  chupacabra: [{ co: 'kiel', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 4 }],
  stara_chupacabra: [{ co: 'kiel', ile: 3, szansa: 100 }, { co: 'pazur_szpona', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 35 }],
  trzcinowy_lowca: [{ co: 'luska_trzcinowa', ile: 1, szansa: 65 }, { co: 'mikstura', ile: 1, szansa: 6 }],
  krab_brzegowy: [{ co: 'skorupa_kraba', ile: 1, szansa: 60 }, { co: 'mikstura', ile: 1, szansa: 3 }],
  szronowy_upior: [{ co: 'szronowy_krysztal', ile: 1, szansa: 55 }, { co: 'mikstura', ile: 1, szansa: 10 }],
  krasnolud_wartownik: [{ co: 'zloto', ile: 12, szansa: 90 }, { co: 'zebatki', ile: 1, szansa: 30 }, { co: 'mikstura', ile: 1, szansa: 5 }, { co: 'los_zelazny_helm', ile: 1, szansa: 4 }],
  krasnolud_kusznik: [{ co: 'zloto', ile: 10, szansa: 90 }, { co: 'belty', ile: 8, szansa: 45 }, { co: 'mikstura', ile: 1, szansa: 5 }],
  krasnolud_majster: [{ co: 'zloto', ile: 40, szansa: 100 }, { co: 'zebatki', ile: 2, szansa: 70 }, { co: 'sprezyna', ile: 1, szansa: 25 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'los_kolczuga', ile: 1, szansa: 6 }],
  rabus_zabijaka: [{ co: 'zloto', ile: 12, szansa: 90 }, { co: 'lont', ile: 1, szansa: 20 }, { co: 'mikstura', ile: 1, szansa: 5 }, { co: 'los_skorzany_helm', ile: 1, szansa: 4 }],
  rabus_rewolwerowiec: [{ co: 'zloto', ile: 10, szansa: 90 }, { co: 'naboje', ile: 6, szansa: 45 }, { co: 'luska_naboju', ile: 2, szansa: 50 }, { co: 'mikstura', ile: 1, szansa: 5 }],
  rabus_dynamitard: [{ co: 'zloto', ile: 40, szansa: 100 }, { co: 'lont', ile: 2, szansa: 70 }, { co: 'sprezyna', ile: 1, szansa: 20 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'los_skorzana_zbroja', ile: 1, szansa: 6 }],
  rabus_herszt: [{ co: 'zloto', ile: 120, szansa: 100 }, { co: 'parowa_ostroga', ile: 1, szansa: 100 }, { co: 'mikstura', ile: 2, szansa: 100 }, { co: 'diament', ile: 1, szansa: 5 }],
  kajman_straznik: [{ co: 'zloto', ile: 12, szansa: 90 }, { co: 'luska_kajmana', ile: 1, szansa: 45 }, { co: 'mikstura', ile: 1, szansa: 5 }, { co: 'los_skorzana_zbroja', ile: 1, szansa: 3 }],
  kajman_harpunnik: [{ co: 'zloto', ile: 10, szansa: 90 }, { co: 'zab_kajmana', ile: 1, szansa: 50 }, { co: 'strzaly', ile: 8, szansa: 30 }, { co: 'mikstura', ile: 1, szansa: 5 }],
  kajman_mulowy: [{ co: 'zloto', ile: 40, szansa: 100 }, { co: 'luska_kajmana', ile: 2, szansa: 70 }, { co: 'zab_kajmana', ile: 2, szansa: 50 }, { co: 'mikstura', ile: 1, szansa: 30 }, { co: 'los_kolczuga', ile: 1, szansa: 5 }],
  kajman_stary: [{ co: 'zloto', ile: 125, szansa: 100 }, { co: 'zloty_kiel_kajmana', ile: 1, szansa: 100 }, { co: 'mikstura', ile: 2, szansa: 100 }, { co: 'diament', ile: 1, szansa: 5 }],
  krasnolud_wodz: [{ co: 'zloto', ile: 120, szansa: 100 }, { co: 'zarowy_tryb', ile: 1, szansa: 100 }, { co: 'mikstura', ile: 2, szansa: 100 }, { co: 'diament', ile: 1, szansa: 5 }],
  goracznik: [{ co: 'zarzacy_wegielek', ile: 1, szansa: 60 }, { co: 'wegiel', ile: 1, szansa: 40 }, { co: 'mikstura', ile: 1, szansa: 6 }],
  borowy: [{ co: 'galazka_borowego', ile: 1, szansa: 100 }, { co: 'zywica', ile: 3, szansa: 100 }, { co: 'mikstura', ile: 1, szansa: 100 }],
  baba_wodna: [{ co: 'plotno_baby_wodnej', ile: 1, szansa: 100 }, { co: 'perla_bagna', ile: 1, szansa: 50 }, { co: 'mikstura', ile: 1, szansa: 100 }],
  poludnica: [{ co: 'sierp_poludnicy', ile: 1, szansa: 100 }, { co: 'mikstura', ile: 1, szansa: 100 }],
  licho: [{ co: 'oko_licha', ile: 1, szansa: 100 }, { co: 'mikstura', ile: 1, szansa: 100 }],
  skrzyniak: [{ co: 'zab_skrzyniaka', ile: 1, szansa: 100 }, { co: 'zloto', ile: 30, szansa: 100 }, { co: 'zloto', ile: 25, szansa: 70 }, { co: 'mikstura', ile: 1, szansa: 40 }, { co: 'los_zelazny_helm', ile: 1, szansa: 8 }, { co: 'los_kolczuga', ile: 1, szansa: 5 }, { co: 'diament', ile: 1, szansa: 2 }],
  upior: [{ co: 'zloto', ile: 60, szansa: 100 }, { co: 'zloto', ile: 40, szansa: 70 }, { co: 'mikstura', ile: 1, szansa: 50 }, { co: 'los_stalowy', ile: 1, szansa: 10 }, { co: 'los_zelazny_helm', ile: 1, szansa: 10 }, { co: 'los_kolczuga', ile: 1, szansa: 8 }, { co: 'diament', ile: 1, szansa: 2 }],
};

/** Co wypadło z jednego stworka (każdy wiersz losowany osobno); null = ani panelu, ani łupu domyślnego. */
/** Zwierzęta: bez złota i bez ekwipunku (miecze, łuki, pancerze nosi tylko ktoś, kto ma ręce). */
export const ZWIERZETA = new Set(['wilk', 'warg', 'koziol', 'szczur', 'szczurzy_krol', 'kopacz', 'stary_kopacz', 'pajak', 'tkaczka', 'rdzawiec', 'gacek', 'dachowiec', 'niedzwiedz', 'stary_niedzwiedz', 'bagniak', 'szeroki_bagniak', 'dzik', 'piaskowy_szczypiec', 'duzy_szczypiec', 'pniak', 'gekon_cierniowy', 'jezozwierz', 'kamiennik', 'kozica', 'szpon_stepowy', 'sep', 'sniezny_wilk', 'waz_pnaczowy', 'trzcinowy_lowca', 'krab_brzegowy', 'chupacabra', 'stara_chupacabra']);

/** Głębiej więcej złota, a ze zwierząt trofeów: dodatek do zwykłego łupu, poza dziennikiem (sam łup liczy też serwer). */
export function dodatekZaGlebokosc(lup: readonly { co: string; ile: number }[], mnoznik: number, los: () => number = Math.random) {
  if (mnoznik <= 1) return [];
  return lup.filter((w) => w.co === 'zloto' || (w.co in OWOCE && OWOCE[w.co as Owoc].grupa === 'surowce'))
    .map((w) => ({ co: w.co, ile: Math.floor(w.ile * (mnoznik - 1) + los()) })).filter((w) => w.ile > 0);
}

/** Czy to może wypaść z tego stworka (reguła zwierząt obowiązuje też wiersze z panelu admina). */
export function wolnoUpuscic(rodzaj: string, co: string) {
  if (!ZWIERZETA.has(rodzaj)) return true;
  if (co === 'zloto') return false;
  return !co.startsWith('los_') && !PRZEDMIOTY.some((p) => p.id === co);
}

// Jeden rzut na pokonanego przeciwnika, niezależny od monet i trofeów z panelu.
// Nie wywołujemy go przy powtórnych losowaniach trofeów okazu.
const BANDYCI = new Set(['bandyta', 'rabus_zabijaka', 'rabus_rewolwerowiec', 'rabus_dynamitard']);
const SZEFOWIE = new Set(['herszt', 'wielki_herszt', 'upior', ...Object.values(ZALOGI).map(z => z.szef)]);
const RODZINY_SZEFA = ['zelazny', 'skorzana_zbroja', 'skorzany_helm', 'skorzane_buty', 'kaftan_lowcy'];
const CIEZKI_SPRZET = ['stalowy', 'kolczuga', 'zelazny_helm', 'zelazne_buty'];

export function losujSprzet(rodzaj: string, straznikSkarbu = false, los: () => number = Math.random): string | null {
  if (ZWIERZETA.has(rodzaj)) return null;
  const wybierz = (pula: string[]) => pula[Math.floor(los() * pula.length)];
  if (!straznikSkarbu && !SZEFOWIE.has(rodzaj)) {
    if (BANDYCI.has(rodzaj)) return los() < .03 ? wybierz(BRON_BANDYTOW) : null;
    if (rodzaj === 'szkielet') return los() < .02 ? wybierz(KOSCI) : null;
    return null;
  }

  // 20% nowe Rare, 30% zwykły, 35% niepospolity, 12% rzadki, 3% mityczny.
  const r = los();
  if (r < .20) return wybierz(SPRZET_SZEFA);
  const baza = wybierz(r >= .85 ? CIEZKI_SPRZET : RODZINY_SZEFA);
  const q = r < .50 ? 1 : r < .85 ? 2 : r < .97 ? 3 : 4;
  return PRZEDMIOTY.find(p => p.baza === baza && p.jakosc === q)?.id ?? baza;
}

export function losujLup(rodzaj: string, los: () => number = Math.random): { co: string; ile: number }[] | null {
  const s = stwory[rodzaj];
  const lista = (s && s.lup.length ? s.lup : DOMYSLNY_LUP[rodzaj])?.filter((w) => wolnoUpuscic(rodzaj, w.co));
  if (!lista?.length) return null;
  const out: { co: string; ile: number }[] = [];
  for (const w of lista) if (los() * 100 < w.szansa) {
    const rodzina = w.co.startsWith('los_') ? PRZEDMIOTY.filter(p => p.baza === w.co.slice(4)) : [];
    if (!rodzina.length) { out.push({ co: w.co, ile: Math.round(w.ile) }); continue; }
    // Roll each copy independently, then group identical variants for the existing pickup path.
    const counts = new Map<string, number>();
    for (let i = 0; i < Math.round(w.ile); i++) {
      const q = losujJakosc(los);
      const id = rodzina.find(p => p.jakosc === q)!.id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    for (const [co, ile] of counts) out.push({ co, ile });
  }
  return out;
}
