// ============================================================================
//  PRZEDMIOTY MAGICZNE (22 XII 2026). Lokalnie działają gwiazdki i wysysanie życia.
//  Pozostałe cechy, losowanie i nowe liczby gwiazdek czekają na decyzję właściciela.
//
//  Gwiazdki = jakość wykonania (obrażenia, pancerz). Kolor = liczba cech magicznych:
//    biały 0 · niebieski 1 · żółty 2 (przedrostek + przyrostek) · fioletowy 3 (dodatkowo Moc) · złoty = imienny.
//  Cechy są zapisane w samym id: `stalowy_jakosc2~mroz2.wampir1#k7f3a2` (po # numer sztuki), więc zapis gry dalej trzyma zwykły tekst.
//  Bez Phasera i bez importów wykonywalnych: ten sam plik działa w grze, w panelu i w testach.
//  Opis, plan podłączenia i pytania: docs/przedmioty-magiczne.md. Liczby są startowe, do zbalansowania.
// ============================================================================

import type { Przedmiot } from './przedmioty';
import type { Dodatki, Odpornosci, Zywiol, ZywiolMagiczny } from './zywioly';

export type { ZywiolMagiczny };

type Jezyk = 'pl' | 'en';
interface Txt { pl: string; en: string }
/** Formy przymiotnika: miecz / szabla / ostrze / buty. */
export type Rodzaj = 'm' | 'f' | 'n' | 'mn';
type Formy = Record<Rodzaj, string>;
/** Żwawy → Żwawa / Żwawe; Szorstki → Szorstka / Szorstkie. */
export function odmien(m: string, r: Rodzaj) {
  if (r === 'm') return m;
  const rdzen = m.slice(0, -1);
  return rdzen + (r === 'f' ? 'a' : m.endsWith('i') ? 'ie' : 'e');
}

export type Kolor = 'bialy' | 'niebieski' | 'zolty' | 'fioletowy' | 'zloty';
export const KOLORY: Record<Kolor, { nazwa: Txt; css: string; cech: number; cena: number }> = {
  bialy: { nazwa: { pl: 'Zwykły', en: 'Common' }, css: '#f2ead8', cech: 0, cena: 1 },
  niebieski: { nazwa: { pl: 'Magiczny', en: 'Magic' }, css: '#72b8ff', cech: 1, cena: 1.5 },
  zolty: { nazwa: { pl: 'Rzadki', en: 'Rare' }, css: '#ffe36c', cech: 2, cena: 2.5 },
  fioletowy: { nazwa: { pl: 'Mityczny', en: 'Mythic' }, css: '#c27bff', cech: 3, cena: 5 },
  zloty: { nazwa: { pl: 'Legendarny', en: 'Legendary' }, css: '#ffb347', cech: 0, cena: 1 },
};

/** Stopień cechy → od którego poziomu wroga (gwiazdki terenu 1–3, w lochu piętro) może wypaść. */
export const STOPIEN_OD_POZIOMU = [1, 3, 5] as const;
/** Wyższe stopnie są rzadkie nawet wtedy, gdy są dostępne (wagi). */
export const WAGI_STOPNI = [75, 20, 5] as const;

// ---------------------------------------------------------------- przyrostki broni: żywioł

/**
 * Obrażenia DODANE do ciosu na stopniach 1–3, zawsze zakresem (właściciel, 24.12.2026): cios broni zostaje fizyczny,
 * pod nim „Mróz +1–2”. Piorun ma większy rozrzut. Poziom i krzepa ich nie podnoszą.
 */
const ZAKRESY = [[1, 2], [2, 4], [3, 6]] as const, ZAKRESY_PIORUNA = [[1, 3], [1, 6], [1, 9]] as const;
export const zakresDodatku = (z: ZywiolMagiczny, stopien: 1 | 2 | 3) => (z === 'piorun' ? ZAKRESY_PIORUNA : ZAKRESY)[stopien - 1];
/** Od jakiego średniego ciosu broni (bez premii postaci) może wypaść stopień 1–3: na słabym mieczu +3–6 to byłoby ponad 50%. */
export const STOPIEN_OD_CIOSU = [0, 12, 20] as const;
const sredniCios = (p: Przedmiot) => (p.obrazenia ? (p.obrazenia[0] + p.obrazenia[1]) / 2 : 1 + 1.5 * p.moc);
/** Siła efektu żywiołu (spowolnienie, porażenie, podpalenie) względem dzisiejszej esencji. */
export const SILA_EFEKTU = [0.25, 0.4, 0.55] as const;

export const PRZYROSTKI_ZYWIOLU: Record<ZywiolMagiczny, readonly [Txt, Txt, Txt]> = {
  mroz: [{ pl: 'chłodu', en: 'of Chill' }, { pl: 'mrozu', en: 'of Frost' }, { pl: 'zamieci', en: 'of the Blizzard' }],
  ogien: [{ pl: 'żaru', en: 'of Embers' }, { pl: 'ognia', en: 'of Fire' }, { pl: 'pożogi', en: 'of the Inferno' }],
  piorun: [{ pl: 'iskier', en: 'of Sparks' }, { pl: 'gromu', en: 'of Thunder' }, { pl: 'burzy', en: 'of the Storm' }],
  swiatlo: [{ pl: 'brzasku', en: 'of Dawn' }, { pl: 'światła', en: 'of Light' }, { pl: 'zenitu', en: 'of the Zenith' }],
  magia: [{ pl: 'szeptów', en: 'of Whispers' }, { pl: 'zaklęć', en: 'of Spells' }, { pl: 'tajemnic', en: 'of Mysteries' }],
};

/**
 * Przyrostek z DWOMA żywiołami (właściciel, 24.12.2026: wulkaniczny, sztormu, islandzki; połączenia z magią są propozycją Claude'a).
 * Też przyrostek, też jedna cecha: stoi po nazwie, więc przedrostek może być obok („Wampirzy krótki miecz islandzki”).
 * Każdy z żywiołów daje tyle co na 1. stopniu, razem mniej więcej tyle co 2. stopień jednego żywiołu, i wypada na tych samych
 * broniach co 2. stopień. W id zawsze ze stopniem 1: `stalowy~islandzki1`. `przymiotnik` = odmienia się z bronią.
 */
export const PARY_ZYWIOLOW: Record<string, { zywioly: readonly [ZywiolMagiczny, ZywiolMagiczny]; nazwa: Txt; przymiotnik?: true; przydomek: Txt }> = {
  wulkaniczny: { zywioly: ['ogien', 'piorun'], nazwa: { pl: 'wulkaniczny', en: 'of the Volcano' }, przymiotnik: true, przydomek: { pl: 'Wulkaniczny', en: 'Volcanic' } },
  sztorm: { zywioly: ['mroz', 'piorun'], nazwa: { pl: 'sztormu', en: 'of the Tempest' }, przydomek: { pl: 'Sztormowy', en: 'Tempestuous' } },
  islandzki: { zywioly: ['mroz', 'ogien'], nazwa: { pl: 'islandzki', en: 'of Iceland' }, przymiotnik: true, przydomek: { pl: 'Islandzki', en: 'Icelandic' } },
  zorza: { zywioly: ['mroz', 'magia'], nazwa: { pl: 'zorzy', en: 'of the Aurora' }, przydomek: { pl: 'Polarny', en: 'Polar' } },
  feniks: { zywioly: ['ogien', 'magia'], nazwa: { pl: 'feniksa', en: 'of the Phoenix' }, przydomek: { pl: 'Odrodzony', en: 'Reborn' } },
  eter: { zywioly: ['piorun', 'magia'], nazwa: { pl: 'eteru', en: 'of the Aether' }, przydomek: { pl: 'Eteryczny', en: 'Aetheric' } },
};
/** Jaka część przyrostków 2. stopnia wypada jako para żywiołów. */
export const SZANSA_PARY = 0.35;
/** Żywioły, które niesie przyrostek broni: jeden albo dwa; pusta lista = przyrostek pancerza. */
export function zywiolyPrzyrostka(id?: string): readonly ZywiolMagiczny[] {
  if (id === undefined) return [];
  return ma(PRZYROSTKI_ZYWIOLU, id) ? [id as ZywiolMagiczny] : ma(PARY_ZYWIOLOW, id) ? PARY_ZYWIOLOW[id].zywioly : [];
}
/** Od jakiego średniego ciosu broni może wypaść ten przyrostek. */
export const przyrostekOdCiosu = (s: { id: string; stopien: 1 | 2 | 3 }) => STOPIEN_OD_CIOSU[ma(PARY_ZYWIOLOW, s.id) ? 1 : s.stopien - 1];

// ---------------------------------------------------------------- pozostałe cechy

export type Grupa = 'bron' | 'pancerz';
export type Efekt =
  | 'wysysanie' | 'ogluszenie' | 'zadrapanie' | 'tempo' | 'celnosc' | 'mocnyCios' | 'trwalosc' | 'monety' | 'pocalunek'
  | 'pancerz' | 'kolce' | 'zycie' | 'bieg' | 'oslonaMagiczna' | 'swiatlo';

interface Cecha {
  readonly grupa: Grupa;
  readonly efekt: Efekt;
  /** Wartość na stopniach 1–3; jednostka zależy od efektu (patrz opisEfektu). */
  readonly wartosci: readonly [number, number, number];
  /** Tylko z przyrostkiem, który niesie ten żywioł, także w parze (Pocałunek mrozu na mroźnej broni). */
  readonly zywiol?: ZywiolMagiczny;
}

/** Każdy stopień ma własną nazwę (rodzaj męski, resztę odmienia `odmien`). Słownictwo bez krwi i okrucieństwa: grają też dzieci. */
export const PRZEDROSTKI: Record<string, Cecha & { nazwy: readonly [Txt, Txt, Txt] }> = {
  wampir: { grupa: 'bron', efekt: 'wysysanie', wartosci: [10, 15, 20], nazwy: [{ pl: 'Spragniony', en: 'Thirsty' }, { pl: 'Żarłoczny', en: 'Voracious' }, { pl: 'Wampirzy', en: 'Vampiric' }] },
  pocalunek: { grupa: 'bron', efekt: 'pocalunek', wartosci: [4, 6, 8], zywiol: 'mroz', nazwy: [{ pl: 'Oszroniony', en: 'Rimed' }, { pl: 'Skuwający', en: 'Icebound' }, { pl: 'Lodowcowy', en: 'Glacial' }] },
  ogluch: { grupa: 'bron', efekt: 'ogluszenie', wartosci: [3, 5, 7], nazwy: [{ pl: 'Dudniący', en: 'Rumbling' }, { pl: 'Ogłuszający', en: 'Stunning' }, { pl: 'Druzgocący', en: 'Shattering' }] },
  kasliwy: { grupa: 'bron', efekt: 'zadrapanie', wartosci: [8, 12, 16], nazwy: [{ pl: 'Drapiący', en: 'Scratchy' }, { pl: 'Szczypiący', en: 'Pinching' }, { pl: 'Kąśliwy', en: 'Snappish' }] },
  zwinny: { grupa: 'bron', efekt: 'tempo', wartosci: [3, 5, 7], nazwy: [{ pl: 'Żwawy', en: 'Brisk' }, { pl: 'Zwinny', en: 'Swift' }, { pl: 'Niedościgły', en: 'Uncatchable' }] },
  celny: { grupa: 'bron', efekt: 'celnosc', wartosci: [3, 5, 7], nazwy: [{ pl: 'Celny', en: 'Precise' }, { pl: 'Bystry', en: 'Keen' }, { pl: 'Nieomylny', en: 'Unerring' }] },
  potezny: { grupa: 'bron', efekt: 'mocnyCios', wartosci: [6, 9, 12], nazwy: [{ pl: 'Silny', en: 'Strong' }, { pl: 'Potężny', en: 'Mighty' }, { pl: 'Tytaniczny', en: 'Titanic' }] },
  bogaty: { grupa: 'bron', efekt: 'monety', wartosci: [3, 5, 8], nazwy: [{ pl: 'Zaradny', en: 'Thrifty' }, { pl: 'Bogaty', en: 'Wealthy' }, { pl: 'Królewski', en: 'Royal' }] },
  niezlomny: { grupa: 'bron', efekt: 'trwalosc', wartosci: [25, 50, 75], nazwy: [{ pl: 'Trwały', en: 'Durable' }, { pl: 'Niezłomny', en: 'Unyielding' }, { pl: 'Wieczny', en: 'Eternal' }] },
  twardy: { grupa: 'pancerz', efekt: 'pancerz', wartosci: [1, 2, 3], nazwy: [{ pl: 'Twardy', en: 'Sturdy' }, { pl: 'Pancerny', en: 'Armoured' }, { pl: 'Niezdobyty', en: 'Impregnable' }] },
  kolczasty: { grupa: 'pancerz', efekt: 'kolce', wartosci: [10, 15, 20], nazwy: [{ pl: 'Szorstki', en: 'Rough' }, { pl: 'Najeżony', en: 'Bristling' }, { pl: 'Kolczasty', en: 'Spiked' }] },
  zaklety: { grupa: 'pancerz', efekt: 'oslonaMagiczna', wartosci: [4, 6, 8], nazwy: [{ pl: 'Ochronny', en: 'Protective' }, { pl: 'Zaklęty', en: 'Warded' }, { pl: 'Runiczny', en: 'Runic' }] },
};

export const PRZYROSTKI_PANCERZA: Record<string, Cecha & { nazwy: readonly [Txt, Txt, Txt] }> = {
  zycie: { grupa: 'pancerz', efekt: 'zycie', wartosci: [1, 2, 3], nazwy: [{ pl: 'bobra', en: 'of the Beaver' }, { pl: 'niedźwiedzia', en: 'of the Bear' }, { pl: 'żubra', en: 'of the Bison' }] },
  wiatr: { grupa: 'pancerz', efekt: 'bieg', wartosci: [2, 3, 4], nazwy: [{ pl: 'powiewu', en: 'of the Breeze' }, { pl: 'wiatru', en: 'of the Wind' }, { pl: 'wichru', en: 'of the Gale' }] },
  ptak: { grupa: 'pancerz', efekt: 'celnosc', wartosci: [2, 3, 5], nazwy: [{ pl: 'sowy', en: 'of the Owl' }, { pl: 'sokoła', en: 'of the Falcon' }, { pl: 'orła', en: 'of the Eagle' }] },
  skarb: { grupa: 'pancerz', efekt: 'monety', wartosci: [3, 5, 8], nazwy: [{ pl: 'sroki', en: 'of the Magpie' }, { pl: 'lisa', en: 'of the Fox' }, { pl: 'smoka', en: 'of the Dragon' }] },
  swiatelko: { grupa: 'pancerz', efekt: 'swiatlo', wartosci: [10, 15, 25], nazwy: [{ pl: 'świetlika', en: 'of the Firefly' }, { pl: 'lampionu', en: 'of the Lantern' }, { pl: 'księżyca', en: 'of the Moon' }] },
};

/** Trzecia cecha (fiolet): zmienia SPOSÓB walki. Daje też drugie słowo własnej nazwy. Na razie tylko broń. */
export const MOCE: Record<string, { rodzaj: Rodzaj; nazwa: Txt; opis: Txt }> = {
  lancuch: { rodzaj: 'f', nazwa: { pl: 'Sieć', en: 'Web' }, opis: { pl: '10% trafień przeskakuje na 2 sąsiednich wrogów z 40% siły', en: '10% of hits jump to 2 nearby foes at 40% strength' } },
  echo: { rodzaj: 'n', nazwa: { pl: 'Echo', en: 'Echo' }, opis: { pl: '10% trafień powtarza się po chwili z połową siły', en: '10% of hits repeat a moment later at half strength' } },
  fala: { rodzaj: 'f', nazwa: { pl: 'Fala', en: 'Wave' }, opis: { pl: 'po pokonaniu wroga żywioł broni rozlewa się na wrogów obok (25% siły ciosu)', en: 'when a foe is beaten, the weapon’s element washes over others nearby (25% of the hit)' } },
  tchnienie: { rodzaj: 'n', nazwa: { pl: 'Tchnienie', en: 'Breath' }, opis: { pl: 'każdy pokonany wróg oddaje pół serca, raz na 10 s', en: 'each beaten foe returns half a heart, once every 10 s' } },
  taniec: { rodzaj: 'm', nazwa: { pl: 'Taniec', en: 'Dance' }, opis: { pl: 'co ósme trafienie rani wszystkich dookoła połową siły', en: 'every eighth hit strikes everyone around you at half strength' } },
  final: { rodzaj: 'm', nazwa: { pl: 'Finał', en: 'Finale' }, opis: { pl: '+20% obrażeń wrogom poniżej ćwierci życia', en: '+20% damage to foes below a quarter of their life' } },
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
  /** Klucz PRZYROSTKI_ZYWIOLU albo PARY_ZYWIOLOW (broń), albo PRZYROSTKI_PANCERZA. */
  przyrostek?: { id: string; stopien: 1 | 2 | 3 };
  przedrostek?: { id: string; stopien: 1 | 2 | 3 };
  moc?: string;
}
const ma = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const grupaPrzyrostka = (id: string): Grupa | null =>
  zywiolyPrzyrostka(id).length ? 'bron' : ma(PRZYROSTKI_PANCERZA, id) ? 'pancerz' : null;

/** Jedna kolejność zapisu, żeby te same cechy zawsze dawały to samo id. */
export function kodujId(baza: string, c: Cechy, nr = '') {
  const kody = [c.przyrostek && c.przyrostek.id + c.przyrostek.stopien, c.przedrostek && c.przedrostek.id + c.przedrostek.stopien, c.moc];
  const tekst = kody.filter(Boolean).join('.');
  return (tekst ? `${baza}~${tekst}` : baza) + (nr && `#${nr}`);
}
/** Samo id z katalogu (obrazek, wygląd, tabela broni na serwerze). */
export const bazaId = (id: string) => id.split(/[~#]/)[0];
/** Numer sztuki: bez niego zaklęcie i zużycie dwóch takich samych mieczy byłyby wspólne. `zajete` = numery u tej postaci. */
export function nowyNumer(zajete: ReadonlySet<string>, los: () => number = Math.random) {
  for (;;) {
    const nr = Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(los() * 32) % 32]).join('');
    if (!zajete.has(nr)) return nr;
  }
}

/** null = id uszkodzone albo z nowszej wersji. Taki przedmiot trzeba w zapisie ZOSTAWIĆ, nigdy nie usuwać. */
export function odczytajId(id: string): { baza: string; cechy: Cechy; nr?: string } | null {
  const [przed, nr, zaDuzo] = id.split('#');
  if (zaDuzo !== undefined || (nr !== undefined && !/^[a-z0-9]{6}$/.test(nr))) return null;
  const [baza, tekst, reszta] = przed.split('~');
  if (!baza || reszta !== undefined) return null;
  const cechy: Cechy = {};
  if (tekst === undefined) return { baza, cechy, ...(nr && { nr }) };
  for (const kod of tekst.split('.')) {
    if (ma(MOCE, kod)) { if (cechy.moc) return null; cechy.moc = kod; continue; }
    const m = /^([a-z]+)([123])$/.exec(kod);
    if (!m) return null;
    const wpis = { id: m[1], stopien: Number(m[2]) as 1 | 2 | 3 };
    if (grupaPrzyrostka(wpis.id) && !cechy.przyrostek) cechy.przyrostek = wpis;
    else if (ma(PRZEDROSTKI, wpis.id) && !cechy.przedrostek) cechy.przedrostek = wpis;
    else return null;
  }
  return cechyPoprawne(cechy) && kodujId(baza, cechy, nr) === id ? { baza, cechy, ...(nr && { nr }) } : null;
}

function cechyPoprawne({ przyrostek, przedrostek, moc }: Cechy) {
  const p = przedrostek && PRZEDROSTKI[przedrostek.id];
  const g = przyrostek && grupaPrzyrostka(przyrostek.id);
  if (p && g && p.grupa !== g) return false;
  if (p?.zywiol && !zywiolyPrzyrostka(przyrostek?.id).includes(p.zywiol)) return false;
  if (przyrostek && ma(PARY_ZYWIOLOW, przyrostek.id) && przyrostek.stopien !== 1) return false;
  return !moc || (!!p && g === 'bron');
}

export function kolorCech(c: Cechy): Kolor {
  const n = [c.przyrostek, c.przedrostek, c.moc].filter(Boolean).length;
  return (['bialy', 'niebieski', 'zolty', 'fioletowy'] as const)[n];
}

// ---------------------------------------------------------------- co może być magiczne

export function grupaPrzedmiotu(p: Przedmiot): Grupa | null {
  // Nagrody (cena 0), narzędzia, szkło i rzeczy z własną mocą zostają, jakie są.
  if (p.cena <= 0 || p.cenaDiamenty || p.fabularny || p.pojazd || p.pomoc || p.leczenie || p.narzedzie || p.szklany || p.efekt || p.zywiol || p.dodatki) return null;
  if (p.miejsce === 'bron') return 'bron';
  if (p.miejsce === 'zbroja' || p.miejsce === 'helm' || p.miejsce === 'buty') return 'pancerz';
  return p.miejsce === 'dystans' && !p.rodzaj ? 'pancerz' : null; // tarcze
}

// ---------------------------------------------------------------- gwiazdki na całym sprzęcie

/**
 * Pięć wersji jakości z jednego zakresu. Gwiazdka to ok. +6% średnich obrażeń (najpierw rośnie maksimum, potem minimum),
 * więc 5★ jest o ok. 15–20% lepsze od 2★. Dziś przy mieczu treningowym to +43%. Sztuka `obecna` zachowuje swoje liczby.
 */
export function wersjeJakosci(p: Przedmiot, zakres?: readonly [number, number]): { gwiazdki: number; obrazenia?: [number, number]; moc: number }[] {
  const obecna = p.jakosc ?? 1;
  const krok = zakres ? Math.max(1, Math.round((zakres[0] + zakres[1]) / 2 * 0.11)) : 1;
  return [0, 1, 2, 3, 4].map((q) => {
    const d = (q - obecna) * krok;
    if (!zakres) return { gwiazdki: q + 1, moc: Math.max(1, p.moc + d) };
    const gora = d > 0 ? Math.ceil(d / 2) : Math.floor(d / 2);
    const max = Math.max(2, zakres[1] + gora);
    return { gwiazdki: q + 1, moc: p.moc, obrazenia: [Math.max(1, Math.min(max - 1, zakres[0] + d - gora)), max] };
  });
}

// ---------------------------------------------------------------- przedmioty imienne

/** Excaliboo ZASTĘPUJE Excalibura (właściciel, 22 XII 2026): to samo id, więc posiadacze go zachowują, a serwer drużynowy zna broń. */
export const IMIENNE: Record<string, { nazwa: Txt; opis: Txt }> = {
  excalibur: {
    nazwa: { pl: 'Excaliboo', en: 'Excaliboo' },
    opis: {
      pl: 'Miecz legendarnego ducha. Świeci, przenika tarcze i pancerze, a po wygranej woła „Buu!” i płoszy sąsiadów pokonanego.',
      en: 'The sword of a legendary ghost. It glows, passes through shields and armour, and after a win shouts "Boo!", scaring off nearby foes.',
    },
  },
};

// ---------------------------------------------------------------- nazwy

const RODZAJE: [RegExp, Rodzaj][] = [
  [/\bbuty\b/i, 'mn'],
  [/(peleryna|szabla|karabela|kusza|różdżka|zbroja|kolczuga|tarcza|czapka)/i, 'f'],
  [/(miecz|kijek|łuk|topór|młot|buzdygan|kamień|pistolet|kostur|hełm|kapelusz|dart|grot|płaszcz|kaftan|cloak|jerkin)/i, 'm'],
];
export function rodzajNazwy(nazwa: string): Rodzaj | null {
  return RODZAJE.find(([wzor]) => wzor.test(nazwa))?.[1] ?? null;
}
/** „Stalowy miecz ★★★” → „Stalowy miecz”: jakość pokazują gwiazdki. */
export const nazwaBezJakosci = (nazwa: string) => nazwa.replace(/\s*(★+| — .*)$/, '');
const zMalej = (s: string) => (s === 'Rope Dart' ? s : s[0].toLowerCase() + s.slice(1));

/** Pełna nazwa; przy fiolecie najpierw nazwa własna. `bazowa` musi być w tym samym języku co `jezyk` (odmiana tylko po polsku). */
export function nazwaMagiczna(bazowa: string, c: Cechy, jezyk: Jezyk = 'pl'): { nazwa: string; podpis?: string } {
  const nazwa = nazwaBezJakosci(bazowa);
  const baza = nazwa;
  const rodzaj = rodzajNazwy(baza) ?? 'm';
  const p = c.przedrostek && PRZEDROSTKI[c.przedrostek.id].nazwy[c.przedrostek.stopien - 1];
  const para = c.przyrostek && ma(PARY_ZYWIOLOW, c.przyrostek.id) ? PARY_ZYWIOLOW[c.przyrostek.id] : undefined;
  const s = para ? { ...para.nazwa, pl: para.przymiotnik ? odmien(para.nazwa.pl, rodzaj) : para.nazwa.pl }
    : c.przyrostek && (PRZYROSTKI_ZYWIOLU[c.przyrostek.id as ZywiolMagiczny]?? PRZYROSTKI_PANCERZA[c.przyrostek.id].nazwy)[c.przyrostek.stopien - 1];
  const opisowa = [
    p ? `${jezyk === 'pl' ? odmien(p.pl, rodzaj) : p.en} ${zMalej(baza)}` : baza,
    s?.[jezyk],
  ].filter(Boolean).join(' ');
  if (!c.moc) return { nazwa: opisowa };
  const m = MOCE[c.moc];
  const przydomek = para ? (jezyk === 'pl' ? odmien(para.przydomek.pl, m.rodzaj) : para.przydomek.en)
    : PRZYDOMKI[c.przyrostek!.id as ZywiolMagiczny][jezyk === 'pl' ? m.rodzaj : 'en'];
  return { nazwa: `${przydomek} ${m.nazwa[jezyk]}`, podpis: opisowa };
}

// ---------------------------------------------------------------- działanie

/** Żywioł albo dwa żywioły z przyrostka jako dodatek do ciosu (Przedmiot.dodatki). */
export function dodatkiCech(c: Cechy): Dodatki | undefined {
  const s = c.przyrostek, zywioly = zywiolyPrzyrostka(s?.id);
  return zywioly.length ? Object.fromEntries(zywioly.map((z) => [z, zakresDodatku(z, s!.stopien)])) : undefined;
}
const sredniDodatek = (z: readonly [number, number]) => (z[0] + z[1]) / 2;

/** Przybliżona siła przeciw jednemu zwykłemu wrogowi (1 = ten sam przedmiot bez cech); `cios` = średni cios broni. Do balansu, nie do gry. */
export function szacunekSily(c: Cechy, cios: number) {
  const p = c.przedrostek, v = p ? PRZEDROSTKI[p.id].wartosci[p.stopien - 1] / 100 : 0;
  const e = p && PRZEDROSTKI[p.id].efekt;
  const zPrzedrostka = e === 'tempo' ? v : e === 'mocnyCios' ? v * 0.35 : e === 'zadrapanie' ? v * 0.18 : e === 'celnosc' ? v * 0.5 : 0;
  const zMocy = { lancuch: 0.08, echo: 0.05, fala: 0.05, tchnienie: 0, taniec: 0.06, final: 0.05 }[c.moc ?? ''] ?? 0;
  return poOporach(cios, c) / cios * (1 + zPrzedrostka) * (1 + zMocy);
}

/** Średnie obrażenia po oporach celu. Każdy dodatek mnoży się przez opór na swój własny żywioł. */
export function poOporach(rzut: number, c: Cechy, opor?: Odpornosci, wlasny: Zywiol = 'fizyczny') {
  return Object.entries(dodatkiCech(c) ?? {}).reduce((suma, [z, zakres]) => suma + sredniDodatek(zakres) * (opor?.[z as Zywiol] ?? 1), rzut * (opor?.[wlasny] ?? 1));
}

export const ODSTEP_WYSYSANIA_MS = 2000;
export type Zamach = { weapon:string; used?:boolean };
/** A single object follows the swing through all targets, including delayed party callbacks. */
export function wysysanieGracza() {
  let ready = 0;
  return (swing: Zamach, damage: number, now: number, missing: number, random = Math.random) => {
    if (swing.used || !(damage > 0)) return 0;
    swing.used = true;
    if (now < ready || !(missing > 0)) return 0;
    const c = odczytajId(swing.weapon)?.cechy;
    if (!c || !wysysanie(c, damage, random)) return 0;
    ready = now + ODSTEP_WYSYSANIA_MS;
    return Math.min(1, missing);
  };
}

export function wysysanie(c: Cechy, zadane: number, los = Math.random): number {
  const cecha = c.przedrostek;
  if (cecha?.id !== 'wampir' || !(zadane > 0)) return 0;
  return los() * 100 < PRZEDROSTKI.wampir.wartosci[cecha.stopien - 1] ? 1 : 0;
}

const proc = (n: number, jezyk: Jezyk) => (jezyk === 'pl' ? String(n).replace('.', ',') : String(n));
export function opisEfektu(efekt: Efekt, n: number, jezyk: Jezyk = 'pl'): string {
  const v = proc(n, jezyk);
  const t: Record<Efekt, Txt> = {
    wysysanie: { pl: `${v}% szansy na 1 HP za celny zamach, maks. raz na 2 s`, en: `${v}% chance to heal 1 HP per landed swing, at most once every 2 s` },
    pocalunek: { pl: `Pocałunek mrozu: ${v}% trafień skuwa wroga lodem na 1 s`, en: `Kiss of Frost: ${v}% of hits lock the foe in ice for 1 s` },
    ogluszenie: { pl: `${v}% trafień ogłusza na 0,75 s`, en: `${v}% of hits stun for 0.75 s` },
    zadrapanie: { pl: `${v}% trafień zostawia piekące zadrapanie (dodatkowe obrażenia przez chwilę)`, en: `${v}% of hits leave a stinging scratch (extra damage for a moment)` },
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

/** Część trafienia, którą zadaje sama moc (reszta mocy nie rani). */
const OBRAZENIA_MOCY: Record<string, number> = { lancuch: 0.4, echo: 0.5, fala: 0.25, taniec: 0.5 };

/**
 * Wiersze na kartę przedmiotu. `cios` = zakres jednego trafienia tej postaci: wtedy zamiast samych procentów widać
 * obrażenia (właściciel, 24.12.2026: sama nazwa mocy ani procent nie daje poczucia skali).
 */
export function opisCech(c: Cechy, zywioly: Record<Zywiol, { nazwa: string }>, jezyk: Jezyk = 'pl', cios?: readonly [number, number]): string[] {
  const out: string[] = [];
  const ile = (czesc: number) => {
    const [a, b] = cios!.map((v) => Math.round(v * czesc));
    return a === b ? String(Math.max(1, a)) : `${a}–${b}`;
  };
  const s = c.przyrostek, p = c.przedrostek;
  const plus = dodatkiCech(c);
  if (plus) out.push(...Object.entries(plus).map(([z, [min, max]]) => `${zywioly[z as Zywiol].nazwa} +${min}–${max}`));
  else if (s) out.push(opisEfektu(PRZYROSTKI_PANCERZA[s.id].efekt, PRZYROSTKI_PANCERZA[s.id].wartosci[s.stopien - 1], jezyk));
  if (p) out.push(opisEfektu(PRZEDROSTKI[p.id].efekt, PRZEDROSTKI[p.id].wartosci[p.stopien - 1], jezyk));
  if (c.moc) out.push(MOCE[c.moc].opis[jezyk] + (cios && OBRAZENIA_MOCY[c.moc] ? ` (${ile(OBRAZENIA_MOCY[c.moc])})` : ''));
  return out;
}

/** Składa gotowy wpis z przedmiotu bazowego i cech (dla item(id) po podłączeniu). */
export function zlozPrzedmiot(bazowy: Przedmiot, c: Cechy, jezyk: Jezyk = 'pl', nazwa = bazowy.nazwa): Przedmiot {
  const kolor = kolorCech(c);
  if (kolor === 'bialy') return bazowy;
  const label = nazwaMagiczna(nazwa,c,jezyk);
  const wartosc = (e: Efekt) => {
    const p = c.przedrostek, s = c.przyrostek;
    return (p && PRZEDROSTKI[p.id].efekt === e ? PRZEDROSTKI[p.id].wartosci[p.stopien - 1] : 0)
      + (s && PRZYROSTKI_PANCERZA[s.id]?.efekt === e ? PRZYROSTKI_PANCERZA[s.id].wartosci[s.stopien - 1] : 0);
  };
  const dodatki = dodatkiCech(c);
  return {
    ...bazowy,
    ...(dodatki ? { dodatki, silaDodatkow: SILA_EFEKTU[c.przyrostek!.stopien - 1] } : {}),
    id: kodujId(bazowy.id, c),
    baza: bazowy.baza ?? bazowy.id, // obrazek i wygląd na postaci
    nazwa: label.nazwa,
    ...(label.podpis ? { opis: [label.podpis, bazowy.opis].filter(Boolean).join(' · ') } : {}),
    cena: Math.round(bazowy.cena * KOLORY[kolor].cena),
    moc: bazowy.moc + wartosc('pancerz'),
    ...(bazowy.wytrzymalosc ? { wytrzymalosc: Math.round(bazowy.wytrzymalosc * (1 + wartosc('trwalosc') / 100)) } : {}),
    ...(wartosc('bieg') ? { bieg: (bazowy.bieg ?? 0) + wartosc('bieg') / 100 } : {}),
  };
}

// ---------------------------------------------------------------- losowanie

export type ZrodloLupu = 'zwykly' | 'szef' | 'skrzynia' | 'ukryta';
/** Poziom wroga do łupu: teren daje 1–3 gwiazdki, piętra lochu dalej do 5. */
export const poziomLupu = (wrog: number) => Math.max(1, Math.min(5, Math.floor(wrog) || 1));
type PiecPoziomow = readonly [number, number, number, number, number];

/** Czy wróg z rękami w ogóle upuści sprzęt (% na pokonanego). Szefowie i skrzynie jak dziś; zwierzęta dają trofea. */
export const SZANSA_SPRZETU: PiecPoziomow = [2, 3, 4, 5, 6];

/** Szansa koloru w % dla sprzętu, który wypadł, PRZED premią za poziom gracza; kolumny = poziom wroga 1–5. */
export const SZANSE_KOLORU: Record<Exclude<Kolor, 'bialy'>, PiecPoziomow> = {
  niebieski: [1, 2, 4, 6, 8],
  zolty: [0.04, 0.15, 0.5, 0.8, 1.2], // właściciel: 0,5% od stworów z 3 gwiazdkami
  fioletowy: [0, 0, 0.04, 0.08, 0.15], // tylko hersztowie
  zloty: [0, 0, 0, 0.02, 0.05], // tylko hersztowie
};
/** Herszt i skrzynia lepiej płacą za niebieskie i żółte. */
export const PREMIA_ZRODLA: Record<ZrodloLupu, number> = { zwykly: 1, szef: 1.5, skrzynia: 1.5, ukryta: 2 };
/** Szczęście w łupie: +10% szans na poziom gracza (20. poziom: 0,5% → 1,5%), do 30. poziomu. */
export const szczescieLupu = (postac: number) => 1 + 0.1 * Math.max(1, Math.min(30, postac));

export function szansaKoloru(kolor: Exclude<Kolor, 'bialy'>, zrodlo: ZrodloLupu, wrog: number, postac: number) {
  const tylkoSzef = kolor === 'fioletowy' || kolor === 'zloty';
  if (tylkoSzef && zrodlo !== 'szef') return 0;
  return SZANSE_KOLORU[kolor][poziomLupu(wrog) - 1] * szczescieLupu(postac) * (tylkoSzef ? 1 : PREMIA_ZRODLA[zrodlo]);
}

/** Szansa 1–5 gwiazdek w % według poziomu wroga; ukryta skrzynia liczy się o poziom wyżej. */
export const SZANSE_GWIAZDEK: readonly PiecPoziomow[] = [
  [45, 45, 9, 0.95, 0.05], [30, 50, 17, 2.8, 0.2], [20, 48, 26, 5.5, 0.5], [12, 43, 35, 9, 1], [6, 38, 40, 14, 2],
];

export function losujKolor(zrodlo: ZrodloLupu, wrog: number, postac: number, los: () => number = Math.random): Kolor {
  let r = los() * 100;
  for (const k of ['zloty', 'fioletowy', 'zolty', 'niebieski'] as const) if ((r -= szansaKoloru(k, zrodlo, wrog, postac)) < 0) return k;
  return 'bialy';
}
export function losujGwiazdki(zrodlo: ZrodloLupu, wrog: number, los: () => number = Math.random) {
  let r = los() * 100;
  const q = SZANSE_GWIAZDEK[poziomLupu(wrog + (zrodlo === 'ukryta' ? 1 : 0)) - 1].findIndex((x) => (r -= x) < 0);
  return q < 0 ? 5 : q + 1;
}

/** null = rzut na przedmiot imienny (złoty): wybiera go osobna lista, nie cechy. Rzecz, która nie może być magiczna, zostaje biała. */
export function losujCechy(p: Przedmiot, zrodlo: ZrodloLupu, wrog: number, postac: number, los: () => number = Math.random): Cechy | null {
  const grupa = grupaPrzedmiotu(p);
  if (!grupa) return {};
  const kolor = losujKolor(zrodlo, wrog, postac, los);
  if (kolor === 'zloty') return null;
  return cechyO(grupa, Math.min(KOLORY[kolor].cech, grupa === 'bron' ? 3 : 2), wrog, los, sredniCios(p)); // fiolet na razie tylko na broni
}

/** Dokładnie `ile` cech. Osobno od szans koloru, żeby panel i misje mogły zamówić konkretny kolor. `cios` = średni cios broni (STOPIEN_OD_CIOSU). */
export function cechyO(grupa: Grupa, ile: number, wrog: number, los: () => number = Math.random, cios = Infinity): Cechy {
  const wybierz = <T>(t: readonly T[]) => t[Math.min(t.length - 1, Math.floor(los() * t.length))];
  const maks = Math.max(1, STOPIEN_OD_POZIOMU.filter((od) => poziomLupu(wrog) >= od).length);
  const stopien = () => {
    const wagi = WAGI_STOPNI.slice(0, maks);
    let r = los() * wagi.reduce((a, b) => a + b, 0);
    const i = wagi.findIndex((w) => (r -= w) < 0);
    return (i < 0 ? maks : i + 1) as 1 | 2 | 3;
  };
  const c: Cechy = {};
  if (ile <= 0) return c;
  const samPrzedrostek = ile === 1 && los() < 0.5;
  if (!samPrzedrostek) c.przyrostek = { id: wybierz(Object.keys(grupa === 'bron' ? PRZYROSTKI_ZYWIOLU : PRZYROSTKI_PANCERZA)), stopien: stopien() };
  if (c.przyrostek && grupa === 'bron') c.przyrostek.stopien = Math.min(c.przyrostek.stopien, STOPIEN_OD_CIOSU.filter((od) => cios >= od).length) as 1 | 2 | 3;
  if (c.przyrostek?.stopien === 2 && grupa === 'bron' && los() < SZANSA_PARY) c.przyrostek = { id: wybierz(Object.keys(PARY_ZYWIOLOW)), stopien: 1 };
  if (samPrzedrostek || ile >= 2) {
    const pula = Object.keys(PRZEDROSTKI).filter((k) => PRZEDROSTKI[k].grupa === grupa && (!PRZEDROSTKI[k].zywiol || zywiolyPrzyrostka(c.przyrostek?.id).includes(PRZEDROSTKI[k].zywiol!)));
    c.przedrostek = { id: wybierz(pula), stopien: stopien() };
  }
  if (ile >= 3 && grupa === 'bron') c.moc = wybierz(Object.keys(MOCE));
  return c;
}
