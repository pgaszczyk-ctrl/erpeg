// ============================================================================
//  PRZEDMIOTY MAGICZNE – PROPOZYCJA, JESZCZE NIEPODŁĄCZONA DO GRY (22 XII 2026)
//
//  Gwiazdki = jakość wykonania (obrażenia, pancerz). Kolor = liczba cech magicznych:
//    biały 0 · niebieski 1 · żółty 2 (przedrostek + przyrostek) · fioletowy 3 (dodatkowo Moc) · złoty = imienny.
//  Cechy są zapisane w samym id: `stalowy_jakosc2~mroz2.wampir1`, więc zapis gry dalej trzyma zwykły tekst.
//  Bez Phasera i bez importów wykonywalnych: ten sam plik działa w grze, w panelu i w testach.
//  Opis, plan podłączenia i pytania: docs/przedmioty-magiczne.md. Liczby są startowe, do zbalansowania.
// ============================================================================

import type { Przedmiot } from './przedmioty';
import type { Odpornosci, Zywiol } from './zywioly';

type Jezyk = 'pl' | 'en';
interface Txt { pl: string; en: string }
/** Formy przymiotnika: miecz / szabla / ostrze / buty. */
export type Rodzaj = 'm' | 'f' | 'n' | 'mn';
type Formy = Record<Rodzaj, string>;

export type Kolor = 'bialy' | 'niebieski' | 'zolty' | 'fioletowy' | 'zloty';
export const KOLORY: Record<Kolor, { nazwa: Txt; css: string; cech: number; cena: number }> = {
  bialy: { nazwa: { pl: 'Zwykły', en: 'Common' }, css: '#f2ead8', cech: 0, cena: 1 },
  niebieski: { nazwa: { pl: 'Magiczny', en: 'Magic' }, css: '#72b8ff', cech: 1, cena: 2 },
  zolty: { nazwa: { pl: 'Rzadki', en: 'Rare' }, css: '#ffe36c', cech: 2, cena: 4 },
  fioletowy: { nazwa: { pl: 'Mityczny', en: 'Mythic' }, css: '#c27bff', cech: 3, cena: 8 },
  zloty: { nazwa: { pl: 'Legendarny', en: 'Legendary' }, css: '#ffb347', cech: 0, cena: 1 },
};

/** Stopień cechy → najniższy poziom wroga, z którego może wypaść. */
export const STOPIEN_OD_POZIOMU = [1, 3, 6] as const;

// ---------------------------------------------------------------- przyrostki broni: żywioł

/** Udział obrażeń bazowych: [własne broni, żywioł]. Stopień 1 to zamiana, 2 i 3 dokładają siły. */
export const UDZIALY: readonly (readonly [number, number])[] = [[0.7, 0.3], [0.9, 0.4], [0.9, 0.5]];
/** Siła efektu żywiołu (spowolnienie, porażenie, podpalenie) względem dzisiejszej esencji. */
export const SILA_EFEKTU = [0.5, 0.75, 1] as const;

export type ZywiolMagiczny = Exclude<Zywiol, 'fizyczny'>;
export const PRZYROSTKI_ZYWIOLU: Record<ZywiolMagiczny, readonly [Txt, Txt, Txt]> = {
  mroz: [{ pl: 'chłodu', en: 'of Chill' }, { pl: 'mrozu', en: 'of Frost' }, { pl: 'zamieci', en: 'of the Blizzard' }],
  ogien: [{ pl: 'żaru', en: 'of Embers' }, { pl: 'ognia', en: 'of Fire' }, { pl: 'pożogi', en: 'of the Inferno' }],
  piorun: [{ pl: 'iskier', en: 'of Sparks' }, { pl: 'gromu', en: 'of Thunder' }, { pl: 'burzy', en: 'of the Storm' }],
  swiatlo: [{ pl: 'brzasku', en: 'of Dawn' }, { pl: 'światła', en: 'of Light' }, { pl: 'zenitu', en: 'of the Zenith' }],
  magia: [{ pl: 'szeptów', en: 'of Whispers' }, { pl: 'zaklęć', en: 'of Spells' }, { pl: 'tajemnic', en: 'of Mysteries' }],
};

// ---------------------------------------------------------------- pozostałe cechy

export type Grupa = 'bron' | 'pancerz';
export type Efekt =
  | 'wysysanie' | 'ogluszenie' | 'krwawienie' | 'tempo' | 'celnosc' | 'mocnyCios' | 'trwalosc' | 'monety' | 'pocalunek'
  | 'pancerz' | 'kolce' | 'zycie' | 'bieg' | 'oslonaMagiczna' | 'swiatlo';

interface Cecha {
  readonly grupa: Grupa;
  readonly efekt: Efekt;
  /** Wartość na stopniach 1–3; jednostka zależy od efektu (patrz opisEfektu). */
  readonly wartosci: readonly [number, number, number];
  /** Tylko razem z przyrostkiem tego żywiołu (Pocałunek mrozu na mroźnej broni). */
  readonly zywiol?: ZywiolMagiczny;
}

export const PRZEDROSTKI: Record<string, Cecha & { formy: Formy; en: string }> = {
  wampir: { grupa: 'bron', efekt: 'wysysanie', wartosci: [3, 2.5, 2], formy: { m: 'Wampirzy', f: 'Wampirza', n: 'Wampirze', mn: 'Wampirze' }, en: 'Vampiric' },
  pocalunek: { grupa: 'bron', efekt: 'pocalunek', wartosci: [8, 11, 14], zywiol: 'mroz', formy: { m: 'Skuwający', f: 'Skuwająca', n: 'Skuwające', mn: 'Skuwające' }, en: 'Icebound' },
  ogluch: { grupa: 'bron', efekt: 'ogluszenie', wartosci: [6, 9, 12], formy: { m: 'Ogłuszający', f: 'Ogłuszająca', n: 'Ogłuszające', mn: 'Ogłuszające' }, en: 'Stunning' },
  krwawy: { grupa: 'bron', efekt: 'krwawienie', wartosci: [15, 20, 25], formy: { m: 'Krwawy', f: 'Krwawa', n: 'Krwawe', mn: 'Krwawe' }, en: 'Bloody' },
  zwinny: { grupa: 'bron', efekt: 'tempo', wartosci: [6, 9, 12], formy: { m: 'Zwinny', f: 'Zwinna', n: 'Zwinne', mn: 'Zwinne' }, en: 'Swift' },
  celny: { grupa: 'bron', efekt: 'celnosc', wartosci: [4, 7, 10], formy: { m: 'Celny', f: 'Celna', n: 'Celne', mn: 'Celne' }, en: 'Precise' },
  okrutny: { grupa: 'bron', efekt: 'mocnyCios', wartosci: [10, 15, 20], formy: { m: 'Okrutny', f: 'Okrutna', n: 'Okrutne', mn: 'Okrutne' }, en: 'Cruel' },
  chciwy: { grupa: 'bron', efekt: 'monety', wartosci: [5, 10, 15], formy: { m: 'Chciwy', f: 'Chciwa', n: 'Chciwe', mn: 'Chciwe' }, en: 'Greedy' },
  niezlomny: { grupa: 'bron', efekt: 'trwalosc', wartosci: [50, 75, 100], formy: { m: 'Niezłomny', f: 'Niezłomna', n: 'Niezłomne', mn: 'Niezłomne' }, en: 'Unyielding' },
  twardy: { grupa: 'pancerz', efekt: 'pancerz', wartosci: [1, 2, 3], formy: { m: 'Twardy', f: 'Twarda', n: 'Twarde', mn: 'Twarde' }, en: 'Sturdy' },
  kolczasty: { grupa: 'pancerz', efekt: 'kolce', wartosci: [10, 15, 20], formy: { m: 'Kolczasty', f: 'Kolczasta', n: 'Kolczaste', mn: 'Kolczaste' }, en: 'Spiked' },
  zaklety: { grupa: 'pancerz', efekt: 'oslonaMagiczna', wartosci: [4, 6, 8], formy: { m: 'Zaklęty', f: 'Zaklęta', n: 'Zaklęte', mn: 'Zaklęte' }, en: 'Warded' },
};

export const PRZYROSTKI_PANCERZA: Record<string, Cecha & { nazwa: Txt }> = {
  niedzwiedz: { grupa: 'pancerz', efekt: 'zycie', wartosci: [1, 2, 3], nazwa: { pl: 'niedźwiedzia', en: 'of the Bear' } },
  wiatr: { grupa: 'pancerz', efekt: 'bieg', wartosci: [2, 3, 4], nazwa: { pl: 'wiatru', en: 'of the Wind' } },
  sokol: { grupa: 'pancerz', efekt: 'celnosc', wartosci: [2, 3, 5], nazwa: { pl: 'sokoła', en: 'of the Falcon' } },
  lis: { grupa: 'pancerz', efekt: 'monety', wartosci: [3, 5, 8], nazwa: { pl: 'lisa', en: 'of the Fox' } },
  swietlik: { grupa: 'pancerz', efekt: 'swiatlo', wartosci: [10, 15, 25], nazwa: { pl: 'świetlika', en: 'of the Firefly' } },
};

/** Trzecia cecha (fiolet): zmienia SPOSÓB walki. Daje też drugie słowo własnej nazwy. Na razie tylko broń. */
export const MOCE: Record<string, { rodzaj: Rodzaj; nazwa: Txt; opis: Txt }> = {
  lancuch: { rodzaj: 'f', nazwa: { pl: 'Sieć', en: 'Web' }, opis: { pl: '20% trafień przeskakuje na 2 sąsiednich wrogów z połową siły', en: '20% of hits jump to 2 nearby foes at half strength' } },
  echo: { rodzaj: 'n', nazwa: { pl: 'Echo', en: 'Echo' }, opis: { pl: '15% trafień powtarza się po chwili z połową siły', en: '15% of hits repeat a moment later at half strength' } },
  wybuch: { rodzaj: 'f', nazwa: { pl: 'Zguba', en: 'Doom' }, opis: { pl: 'pokonany wróg wybucha żywiołem broni i rani wrogów obok (40% siły ciosu)', en: 'slain foes burst with the weapon’s element, hurting others nearby (40% of the hit)' } },
  zniwo: { rodzaj: 'n', nazwa: { pl: 'Żniwo', en: 'Harvest' }, opis: { pl: 'każdy pokonany wróg oddaje pół serca, raz na 2 s', en: 'each slain foe returns half a heart, once every 2 s' } },
  taniec: { rodzaj: 'm', nazwa: { pl: 'Taniec', en: 'Dance' }, opis: { pl: 'co piąte trafienie rani wszystkich dookoła', en: 'every fifth hit strikes everyone around you' } },
  kres: { rodzaj: 'm', nazwa: { pl: 'Kres', en: 'End' }, opis: { pl: '+50% obrażeń wrogom poniżej ćwierci życia', en: '+50% damage to foes below a quarter of their life' } },
};
const PRZYDOMKI: Record<ZywiolMagiczny, Formy & { en: string }> = {
  mroz: { m: 'Zimowy', f: 'Zimowa', n: 'Zimowe', mn: 'Zimowe', en: 'Winter’s' },
  ogien: { m: 'Płomienny', f: 'Płomienna', n: 'Płomienne', mn: 'Płomienne', en: 'Flaming' },
  piorun: { m: 'Burzowy', f: 'Burzowa', n: 'Burzowe', mn: 'Burzowe', en: 'Stormy' },
  swiatlo: { m: 'Słoneczny', f: 'Słoneczna', n: 'Słoneczne', mn: 'Słoneczne', en: 'Sunlit' },
  magia: { m: 'Szepczący', f: 'Szepcząca', n: 'Szepczące', mn: 'Szepczące', en: 'Whispering' },
};

// ---------------------------------------------------------------- zapis w id

export interface Cechy {
  /** Klucz PRZYROSTKI_ZYWIOLU (broń) albo PRZYROSTKI_PANCERZA. */
  przyrostek?: { id: string; stopien: 1 | 2 | 3 };
  przedrostek?: { id: string; stopien: 1 | 2 | 3 };
  moc?: string;
}
const ma = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const grupaPrzyrostka = (id: string): Grupa | null =>
  ma(PRZYROSTKI_ZYWIOLU, id) ? 'bron' : ma(PRZYROSTKI_PANCERZA, id) ? 'pancerz' : null;

/** Jedna kolejność zapisu, żeby te same cechy zawsze dawały to samo id. */
export function kodujId(baza: string, c: Cechy) {
  const kody = [c.przyrostek && c.przyrostek.id + c.przyrostek.stopien, c.przedrostek && c.przedrostek.id + c.przedrostek.stopien, c.moc];
  const tekst = kody.filter(Boolean).join('.');
  return tekst ? `${baza}~${tekst}` : baza;
}
export const bazaId = (id: string) => id.split('~')[0];

/** null = id uszkodzone albo z nowszej wersji. Taki przedmiot trzeba w zapisie ZOSTAWIĆ, nigdy nie usuwać. */
export function odczytajId(id: string): { baza: string; cechy: Cechy } | null {
  const [baza, tekst, reszta] = id.split('~');
  if (!baza || reszta !== undefined) return null;
  const cechy: Cechy = {};
  if (tekst === undefined) return { baza, cechy };
  for (const kod of tekst.split('.')) {
    if (ma(MOCE, kod)) { if (cechy.moc) return null; cechy.moc = kod; continue; }
    const m = /^([a-z]+)([123])$/.exec(kod);
    if (!m) return null;
    const wpis = { id: m[1], stopien: Number(m[2]) as 1 | 2 | 3 };
    if (grupaPrzyrostka(wpis.id) && !cechy.przyrostek) cechy.przyrostek = wpis;
    else if (ma(PRZEDROSTKI, wpis.id) && !cechy.przedrostek) cechy.przedrostek = wpis;
    else return null;
  }
  return cechyPoprawne(cechy) && kodujId(baza, cechy) === id ? { baza, cechy } : null;
}

function cechyPoprawne({ przyrostek, przedrostek, moc }: Cechy) {
  const p = przedrostek && PRZEDROSTKI[przedrostek.id];
  const g = przyrostek && grupaPrzyrostka(przyrostek.id);
  if (p && g && p.grupa !== g) return false;
  if (p?.zywiol && p.zywiol !== przyrostek?.id) return false;
  return !moc || (!!p && g === 'bron');
}

export function kolorCech(c: Cechy): Kolor {
  const n = [c.przyrostek, c.przedrostek, c.moc].filter(Boolean).length;
  return (['bialy', 'niebieski', 'zolty', 'fioletowy'] as const)[n];
}

// ---------------------------------------------------------------- co może być magiczne

export function grupaPrzedmiotu(p: Przedmiot): Grupa | null {
  // Nagrody (cena 0), narzędzia, szkło i rzeczy z własną mocą zostają, jakie są.
  if (p.cena <= 0 || p.cenaDiamenty || p.fabularny || p.pojazd || p.leczenie || p.narzedzie || p.szklany || p.efekt || p.zywiol) return null;
  if (p.miejsce === 'bron') return 'bron';
  if (p.miejsce === 'zbroja' || p.miejsce === 'helm' || p.miejsce === 'buty') return 'pancerz';
  return p.miejsce === 'dystans' && !p.rodzaj ? 'pancerz' : null; // tarcze
}

// ---------------------------------------------------------------- nazwy

const RODZAJE: [RegExp, Rodzaj][] = [
  [/\bbuty\b/i, 'mn'],
  [/(szabla|karabela|kusza|różdżka|zbroja|kolczuga|tarcza|czapka)/i, 'f'],
  [/(miecz|kijek|łuk|topór|młot|buzdygan|kamień|pistolet|kostur|hełm|kapelusz|dart)/i, 'm'],
];
export function rodzajNazwy(nazwa: string): Rodzaj | null {
  return RODZAJE.find(([wzor]) => wzor.test(nazwa))?.[1] ?? null;
}
/** „Stalowy miecz — solidny” → „Stalowy miecz”: jakość pokazują gwiazdki. */
export const nazwaBezJakosci = (nazwa: string) => nazwa.split(' — ')[0];
const zMalej = (s: string) => (s === 'Rope Dart' ? s : s[0].toLowerCase() + s.slice(1));

/** Pełna nazwa; przy fiolecie najpierw nazwa własna. `bazowa` musi być w tym samym języku co `jezyk` (odmiana tylko po polsku). */
export function nazwaMagiczna(bazowa: string, c: Cechy, jezyk: Jezyk = 'pl'): { nazwa: string; podpis?: string } {
  const baza = nazwaBezJakosci(bazowa);
  const rodzaj = rodzajNazwy(baza) ?? 'm';
  const p = c.przedrostek && PRZEDROSTKI[c.przedrostek.id];
  const s = c.przyrostek && (PRZYROSTKI_ZYWIOLU[c.przyrostek.id as ZywiolMagiczny]?.[c.przyrostek.stopien - 1] ?? PRZYROSTKI_PANCERZA[c.przyrostek.id]?.nazwa);
  const opisowa = [
    p ? `${jezyk === 'pl' ? p.formy[rodzaj] : p.en} ${zMalej(baza)}` : baza,
    s?.[jezyk],
  ].filter(Boolean).join(' ');
  if (!c.moc) return { nazwa: opisowa };
  const m = MOCE[c.moc], z = PRZYDOMKI[c.przyrostek!.id as ZywiolMagiczny];
  return { nazwa: `${jezyk === 'pl' ? z[m.rodzaj] : z.en} ${m.nazwa[jezyk]}`, podpis: opisowa };
}

// ---------------------------------------------------------------- działanie

/** Wkłady jednego trafienia jako ułamki rzutu. Bez przyrostka całość należy do żywiołu własnego broni. */
export function wklady(c: Cechy, wlasny: Zywiol = 'fizyczny'): { zywiol: Zywiol; czesc: number }[] {
  const s = c.przyrostek;
  if (!s || !ma(PRZYROSTKI_ZYWIOLU, s.id)) return [{ zywiol: wlasny, czesc: 1 }];
  const [baza, dodatek] = UDZIALY[s.stopien - 1];
  if (s.id === wlasny) return [{ zywiol: wlasny, czesc: baza + dodatek }];
  return [{ zywiol: wlasny, czesc: baza }, { zywiol: s.id as Zywiol, czesc: dodatek }];
}

/** Obrażenia po oporach celu. Każdy wkład mnoży się przez opór na swój własny żywioł. */
export function poOporach(rzut: number, c: Cechy, opor?: Odpornosci, wlasny: Zywiol = 'fizyczny') {
  return wklady(c, wlasny).reduce((suma, w) => suma + rzut * w.czesc * (opor?.[w.zywiol] ?? 1), 0);
}

/** Wampirze: pół serca (1 punkt życia) za trafienie, ale nie częściej niż co N s. Zwraca czas następnego leczenia albo null. */
export function wysysanie(c: Cechy, teraz: number, dostepneOd: number, zadane: number): number | null {
  if (c.przedrostek?.id !== 'wampir' || zadane <= 0 || teraz < dostepneOd) return null;
  return teraz + PRZEDROSTKI.wampir.wartosci[c.przedrostek.stopien - 1] * 1000;
}

const proc = (n: number, jezyk: Jezyk) => (jezyk === 'pl' ? String(n).replace('.', ',') : String(n));
export function opisEfektu(efekt: Efekt, n: number, jezyk: Jezyk = 'pl'): string {
  const v = proc(n, jezyk);
  const t: Record<Efekt, Txt> = {
    wysysanie: { pl: `trafienie leczy pół serca, najwyżej raz na ${v} s`, en: `hits heal half a heart, at most once every ${v} s` },
    pocalunek: { pl: `Pocałunek mrozu: ${v}% trafień skuwa wroga lodem na 1 s`, en: `Kiss of Frost: ${v}% of hits lock the foe in ice for 1 s` },
    ogluszenie: { pl: `${v}% trafień ogłusza na 0,75 s`, en: `${v}% of hits stun for 0.75 s` },
    krwawienie: { pl: `${v}% trafień wywołuje krwawienie`, en: `${v}% of hits cause bleeding` },
    tempo: { pl: `ataki o ${v}% szybsze`, en: `attacks ${v}% faster` },
    celnosc: { pl: `+${v} p.p. szansy trafienia`, en: `+${v} pp hit chance` },
    mocnyCios: { pl: `mocny atak +${v}% obrażeń`, en: `strong attack +${v}% damage` },
    trwalosc: { pl: `+${v}% wytrzymałości`, en: `+${v}% durability` },
    monety: { pl: `+${v}% monet z potworów`, en: `+${v}% coins from monsters` },
    pancerz: { pl: `+${v} pkt pancerza`, en: `+${v} armour` },
    kolce: { pl: `oddaje ${v}% obrażeń napastnikowi wręcz`, en: `returns ${v}% of melee damage` },
    oslonaMagiczna: { pl: `−${v}% obrażeń od magii, kwasu i trucizny`, en: `−${v}% magic, acid and poison damage` },
    zycie: { pl: `+${v} pkt życia (2 = serce)`, en: `+${v} life (2 = one heart)` },
    bieg: { pl: `+${v}% szybkości chodzenia`, en: `+${v}% walking speed` },
    swiatlo: { pl: `lampa sięga o ${v}% dalej`, en: `lamp reaches ${v}% farther` },
  };
  return t[efekt][jezyk];
}

/** Wiersze na kartę przedmiotu. */
export function opisCech(c: Cechy, zywioly: Record<Zywiol, { nazwa: string }>, jezyk: Jezyk = 'pl', wlasny: Zywiol = 'fizyczny'): string[] {
  const out: string[] = [];
  const s = c.przyrostek, p = c.przedrostek;
  if (s && ma(PRZYROSTKI_ZYWIOLU, s.id))
    out.push(wklady(c, wlasny).map((w) => `${zywioly[w.zywiol].nazwa} ${Math.round(w.czesc * 100)}%`).join(' + '));
  else if (s) out.push(opisEfektu(PRZYROSTKI_PANCERZA[s.id].efekt, PRZYROSTKI_PANCERZA[s.id].wartosci[s.stopien - 1], jezyk));
  if (p) out.push(opisEfektu(PRZEDROSTKI[p.id].efekt, PRZEDROSTKI[p.id].wartosci[p.stopien - 1], jezyk));
  if (c.moc) out.push(MOCE[c.moc].opis[jezyk]);
  return out;
}

/** Składa gotowy wpis z przedmiotu bazowego i cech (dla item(id) po podłączeniu). */
export function zlozPrzedmiot(bazowy: Przedmiot, c: Cechy, jezyk: Jezyk = 'pl', nazwa = bazowy.nazwa): Przedmiot {
  const kolor = kolorCech(c);
  if (kolor === 'bialy') return bazowy;
  const wartosc = (e: Efekt) => {
    const p = c.przedrostek, s = c.przyrostek;
    return (p && PRZEDROSTKI[p.id].efekt === e ? PRZEDROSTKI[p.id].wartosci[p.stopien - 1] : 0)
      + (s && PRZYROSTKI_PANCERZA[s.id]?.efekt === e ? PRZYROSTKI_PANCERZA[s.id].wartosci[s.stopien - 1] : 0);
  };
  return {
    ...bazowy,
    id: kodujId(bazowy.id, c),
    baza: bazowy.baza ?? bazowy.id, // obrazek i wygląd na postaci
    nazwa: nazwaMagiczna(nazwa, c, jezyk).nazwa,
    cena: bazowy.cena * KOLORY[kolor].cena,
    moc: bazowy.moc + wartosc('pancerz'),
    ...(bazowy.wytrzymalosc ? { wytrzymalosc: Math.round(bazowy.wytrzymalosc * (1 + wartosc('trwalosc') / 100)) } : {}),
    ...(wartosc('bieg') ? { bieg: (bazowy.bieg ?? 0) + wartosc('bieg') / 100 } : {}),
  };
}

// ---------------------------------------------------------------- losowanie

export type ZrodloLupu = 'zwykly' | 'szef' | 'skrzynia' | 'ukryta';
/** Gdy przedmiot już wypadł: szansa koloru w % [biały, niebieski, żółty, fioletowy]. Częstość samych przedmiotów bez zmian. */
export const SZANSE_KOLORU: Record<ZrodloLupu, readonly [number, number, number, number]> = {
  zwykly: [80, 18, 2, 0],
  szef: [45, 40, 13, 2],
  skrzynia: [55, 33, 10.5, 1.5],
  ukryta: [30, 43, 21, 6],
};

export function losujCechy(p: Przedmiot, zrodlo: ZrodloLupu, poziom: number, los: () => number = Math.random): Cechy {
  const grupa = grupaPrzedmiotu(p);
  if (!grupa) return {};
  let r = los() * 100, ile = 0;
  for (const szansa of SZANSE_KOLORU[zrodlo]) { if (r < szansa) break; r -= szansa; ile++; }
  return cechyO(grupa, Math.min(ile, grupa === 'bron' ? 3 : 2), poziom, los); // fiolet na razie tylko na broni
}

/** Dokładnie `ile` cech. Osobno od szans koloru, żeby panel i misje mogły zamówić konkretny kolor. */
export function cechyO(grupa: Grupa, ile: number, poziom: number, los: () => number = Math.random): Cechy {
  const wybierz = <T>(t: readonly T[]) => t[Math.min(t.length - 1, Math.floor(los() * t.length))];
  const maks = STOPIEN_OD_POZIOMU.filter((od) => poziom >= od).length;
  // Najwyższy dostępny stopień jest rzadszy od niższych (przy trzech: 50/33/17%).
  const stopien = () => {
    let r = los() * (maks * (maks + 1)) / 2;
    for (let s = 1; s < maks; s++) { const waga = maks - s + 1; if (r < waga) return s as 1 | 2 | 3; r -= waga; }
    return Math.max(1, maks) as 1 | 2 | 3;
  };
  const c: Cechy = {};
  if (ile <= 0) return c;
  const samPrzedrostek = ile === 1 && los() < 0.5;
  if (!samPrzedrostek) c.przyrostek = { id: wybierz(Object.keys(grupa === 'bron' ? PRZYROSTKI_ZYWIOLU : PRZYROSTKI_PANCERZA)), stopien: stopien() };
  if (samPrzedrostek || ile >= 2) {
    const pula = Object.keys(PRZEDROSTKI).filter((k) => PRZEDROSTKI[k].grupa === grupa && (!PRZEDROSTKI[k].zywiol || PRZEDROSTKI[k].zywiol === c.przyrostek?.id));
    c.przedrostek = { id: wybierz(pula), stopien: stopien() };
  }
  if (ile >= 3 && grupa === 'bron') c.moc = wybierz(Object.keys(MOCE));
  return c;
}
