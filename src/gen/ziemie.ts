// Ziemia świata (właściciel, 24.12.2026: „gdzieniegdzie jest na powierzchni mech, musisz go umieć narysować, przyda się też
// w innych lasach; na Islandii jest taki fajny bąbelkowy; są czarne plaże; i na pewno są różne odmiany trawy”).
// Odmiany trawy, mech (dywan leśny i islandzkie poduszki), goła ziemia w prawdziwych kolorach miejsca i plaże.
// Czyste piksele we współrzędnych świata, bez DOM-u. Które miejsce ma co: content/flora.ts, podgląd: scripts/podglad-ziemi.ts.
import { hash, hex, mieszaj, szum, type Obraz } from './wspolne';

export type OdmianaTrawy = 'zwykla' | 'bujna' | 'islandzka' | 'tundra' | 'srodziemna' | 'step' | 'preria' | 'sawanna' | 'spinifex' | 'kepowa' | 'tropikalna' | 'alpejska' | 'polpustynna';
export type StylGolej = 'piasek' | 'zwir' | 'rumosz' | 'lawa' | 'glina' | 'sol' | 'ziemia';
export type StylMchu = 'dywan' | 'babelkowy' | 'porosty';
export type StylPlazy = 'zlota' | 'biala' | 'czarna' | 'czerwona' | 'szara';

const P = (a: string[]) => a.map(hex);
export interface Trawa {
  /** Sześć tonów runi od ciemnego, dwa błyski i cień. */ run: number[]; blysk: number[];
  /** Niska (4) i wysoka (5) kępka: runo.ts. */ niska: number[]; wysoka: number[];
  /** Jaka część ziemi prześwituje między kępami (0..1). */ goly: number;
  kwiaty: number[]; /** Ile razy więcej kwiatów. */ kwitnie: number;
}
const t = (run: string[], blysk: string[], niska: string[], wysoka: string[], goly = 0, kwiaty = ['#e05050', '#e8c84a', '#7a9ae8', '#f0f0f0', '#d97aa0'], kwitnie = 1): Trawa =>
  ({ run: P(run), blysk: P(blysk), niska: P(niska), wysoka: P(wysoka), goly, kwiaty: P(kwiaty), kwitnie });
/** `zwykla` to dotychczasowa trawa gry: te same liczby co w podloze.ts i runo.ts. */
export const TRAWY: Record<OdmianaTrawy, Trawa> = {
  zwykla: t(['#3f6a2e', '#4a7433', '#558039', '#628d40', '#70994a', '#80a552'], ['#93b75a', '#a4c264', '#2f5426'], ['#3f6a2e', '#558039', '#70994a', '#8fb35c'], ['#5c8a3c', '#6a9643', '#80a952', '#a4c264', '#c4bb6c']),
  // Wyspy atlantyckie i Nowa Zelandia: mokra, szmaragdowa.
  bujna: t(['#2f5f2b', '#396d31', '#457d38', '#538e41', '#64a04b', '#79b157'], ['#8fc366', '#a6d178', '#244a24'], ['#2f5f2b', '#457d38', '#64a04b', '#8fc366'], ['#417c38', '#529043', '#69a64e', '#8ec463', '#b8d683'], 0, ['#f4f4ee', '#e8c84a', '#d97aa0', '#f0f0f0', '#8a6ad0'], 1.6),
  islandzka: t(['#56632d', '#647135', '#727f3d', '#828e48', '#939d54', '#a5ab62'], ['#bcbf78', '#cfcb8a', '#454f28'], ['#56632d', '#727f3d', '#939d54', '#b9bc74'], ['#77793a', '#8a8a45', '#a39f57', '#bfb66f', '#d6c98a'], 0.1, ['#f2f2ec', '#8a62b8', '#d6c98a', '#f2f2ec', '#d989b0'], 1.4),
  tundra: t(['#4b4a2c', '#5a5633', '#69613a', '#776f42', '#837f4c', '#938f5a'], ['#a8a873', '#8a4a32', '#393a25'], ['#4b4a2c', '#69613a', '#8a7c46', '#a99a5e'], ['#6f6a3c', '#857a46', '#9c8d53', '#b7a56a', '#8f4d33'], 0.16, ['#f2f2ea', '#f2f2ea', '#d87a9a', '#e8d06a', '#f2f2ea'], 1.8),
  srodziemna: t(['#6a6a34', '#7a773b', '#8a8444', '#9a914e', '#ab9f5b', '#bcad6a'], ['#cfc07f', '#7d8f45', '#54572d'], ['#6a6a34', '#8a8444', '#ab9f5b', '#cdbd7c'], ['#8a8444', '#a0944f', '#b8a75f', '#d0bd77', '#e2d192'], 0.2, ['#d8402e', '#e8c84a', '#9a6ac0', '#f0f0f0', '#d8402e'], 1.7),
  step: t(['#77743f', '#878149', '#978f54', '#a79d60', '#b7ab6e', '#c6b97d'], ['#d9cd98', '#8d9350', '#5f6036'], ['#77743f', '#978f54', '#b7ab6e', '#d6ca94'], ['#97904f', '#ab9f5c', '#c2b36e', '#d9cb8c', '#eee6bc'], 0.18, ['#7a6ac8', '#e8c84a', '#d8483a', '#f0f0f0', '#b07ac0'], 1),
  preria: t(['#5a6b2f', '#6b7936', '#7d883f', '#90964a', '#a4a457', '#b7b066'], ['#cfc27c', '#a8683c', '#465627'], ['#5a6b2f', '#7d883f', '#a4a457', '#c8bb72'], ['#7b8a3e', '#969a49', '#b5a656', '#cf9f5a', '#b56a3e'], 0.04, ['#e8c02e', '#e87a2e', '#b06ac8', '#f0f0f0', '#e8c02e'], 1.8),
  sawanna: t(['#7f6a33', '#90783a', '#a18643', '#b2954d', '#c3a45a', '#d2b46a'], ['#e4c983', '#83853f', '#66572c'], ['#7f6a33', '#a18643', '#c3a45a', '#e0c57e'], ['#9a8040', '#b1934a', '#c9a957', '#e0c26f', '#efdc99'], 0.14, ['#e8c84a', '#f0f0f0', '#e08a3a', '#f0f0f0', '#d8483a'], 0.4),
  spinifex: t(['#8a8048', '#968b50', '#a39759', '#b0a464', '#bdb070', '#c9bd7e'], ['#dbd095', '#7f8a50', '#6d6238'], ['#6e7a44', '#8a9152', '#aaa862', '#d0c682'], ['#7c874a', '#959a56', '#b3ae68', '#d2c784', '#e4dba0'], 0.62, ['#e8c84a', '#d8602e', '#b07ac0', '#f0f0f0', '#e8c84a'], 0.6),
  kepowa: t(['#6b6433', '#7b713a', '#8c7f43', '#9d8d4e', '#ae9c5b', '#bfac6b'], ['#d5c284', '#7c8646', '#55512b'], ['#6b6433', '#8c7f43', '#b19c58', '#d2bc78'], ['#8d7a3c', '#a78f49', '#c3a75b', '#dabf74', '#ecd798'], 0.22, ['#f0f0f0', '#e8c84a', '#f0f0f0', '#d8c04a', '#b07ac0'], 0.7),
  tropikalna: t(['#2d5a26', '#38692b', '#447a31', '#528b39', '#639c43', '#77ad50'], ['#93c463', '#abd674', '#21461f'], ['#2d5a26', '#447a31', '#639c43', '#93c463'], ['#3f7a2e', '#529036', '#6ba742', '#8fc258', '#b4d676'], 0.02, ['#e05050', '#f0c84a', '#e88ac0', '#f0f0f0', '#e8623a'], 1.2),
  alpejska: t(['#47692f', '#527636', '#5f833e', '#6e9148', '#7f9f54', '#92ae62'], ['#a9c174', '#bccf86', '#365427'], ['#47692f', '#5f833e', '#7f9f54', '#a9c174'], ['#618441', '#74954b', '#8ba85a', '#a9c174', '#c9cd86'], 0.06, ['#f0f0f0', '#e8c84a', '#5a6ad8', '#d97aa0', '#e8c84a'], 4),
  polpustynna: t(['#8b7f4e', '#978a56', '#a4965f', '#b1a269', '#bdae75', '#c9bb83'], ['#dccf9b', '#83875a', '#6f653e'], ['#77794a', '#91905a', '#afa76c', '#cfc489'], ['#8c8a52', '#a39d60', '#bdb173', '#d5c98d', '#e6dcab'], 0.55, ['#e8c84a', '#f0f0f0', '#d97aa0', '#f0f0f0', '#e8c84a'], 0.5),
};

const pick = (a: number[], v: number) => a[Math.max(0, Math.min(a.length - 1, Math.floor(v * a.length)))];

/** Najbliższa komórka (kamień, płyta, poduszka mchu): przesunięcie od środka i los komórki. */
let KX = 0, KY = 0, KH = 0, KD = 0, KI = 0, KJ = 0;
function komorka(x: number, y: number, k: number, s: number, druga = false) {
  const ci = Math.floor(x / k), cj = Math.floor(y / k);
  let a = Infinity, b = Infinity;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const u = ci + i, v = cj + j, dx = x - (u + 0.15 + hash(u, v, s) * 0.7) * k, dy = (y - (v + 0.15 + hash(u, v, s + 1) * 0.7) * k) * 1.25, d = dx * dx + dy * dy;
    if (d < a) { b = a; a = d; KX = dx; KY = dy; KI = u; KJ = v; } else if (d < b) b = d;
  }
  KH = hash(KI, KJ, s + 2);
  if (druga) KD = Math.sqrt(b) - Math.sqrt(a);
  return Math.sqrt(a);
}

const BABEL = P(['#2f3524', '#454f2c', '#5f6b37', '#7b8747', '#97a35a', '#b4bd74', '#ced49a']);
const DYWAN = P(['#23381d', '#2f4a24', '#3c5d2b', '#4c7233', '#61893d', '#7da24c', '#9dbb63']);
const POROST = P(['#5a5f4e', '#7d8470', '#a3aa94', '#c4c9b2', '#dfe2cd', '#c98a3a', '#8a4632']);
/**
 * Szary, wełnisty mech Islandii: poduszki różnej wielkości, ciasno jedna przy drugiej, z ciemnymi szczelinami. `ile` < 1:
 * o tym, czy poduszka rośnie, decyduje jej środek, więc na brzegu płata leżą całe, okrągłe poduszki. 0 = brak mchu.
 */
function babel(x: number, y: number, ile: number) {
  // Z dala od płata nie ma czego liczyć (poduszka sięga najwyżej kilkunastu pikseli od swojego środka).
  if (ile < 1 && zapasMchu(x, y, ile) < -0.17) return 0;
  let naj = 0, c = 0;
  for (const [k, s, rr] of [[17, 611, 0.62], [9, 621, 0.6]] as const) {
    const d = komorka(x, y, k, s), r = k * (rr + KH * 0.24);
    if (KH < 0.12 || !jestMech(KI * k + k / 2, KJ * k + k / 2, ile)) continue;
    if (d >= r) { if (!c && d < r + 1.6) c = KX + KY > 0 ? BABEL[0] : BABEL[1]; continue; }
    const z = Math.sqrt(1 - (d / r) ** 2), wys = z * r;
    if (wys <= naj) continue;
    naj = wys;
    // Światło z lewej-góry po kopule, drobne włoski, zielone i srebrne odcienie całych poduszek.
    const sw = -KX / r * 0.42 - KY / r * 0.52 + z * 0.62 + (hash(x, y, 63) - 0.5) * 0.2 + (KH - 0.5) * 0.16;
    c = z < 0.3 ? BABEL[KY > 0 ? 0 : 1] : BABEL[Math.max(1, Math.min(6, 1 + Math.floor(sw * 5.6)))];
  }
  return c || (ile >= 1 ? BABEL[0] : 0);
}
/** Leśny mech: miękki, nierówny dywan; tylko gdzieniegdzie widać osobne poduszeczki. */
function dywan(x: number, y: number, ile: number) {
  const d = komorka(x, y, 11, 641), r = 5 + KH * 4.5;
  if (!jestMech(x, y, ile, 0.7) && !(d < r * 0.8 && jestMech(KI * 11 + 5, KJ * 11 + 5, ile, 0.7))) return 0;
  const wyb = d < r ? Math.sqrt(1 - (d / r) ** 2) : 0, n = szum(x / 23 + 9, y / 19 + 4), m = szum(x / 4.1 + 2, y / 3.4 + 8);
  const sw = 0.16 + n * 0.36 + m * 0.3 + (wyb ? (-KX * 0.35 - KY * 0.5) / r * 0.42 * (0.4 + KH) + wyb * 0.1 : -0.05) + (hash(x, y, 65) - 0.5) * 0.2;
  // Brzeg płata: ciemniejszy, rzadszy.
  return DYWAN[Math.max(0, Math.min(6, Math.floor(sw * 6.6)))];
}
function porosty(x: number, y: number) {
  const h = hash(x >> 1, y >> 1, 66);
  return h > 0.985 ? POROST[5] : h < 0.02 ? POROST[6] : pick(POROST.slice(0, 5), szum(x / 5 + 3, y / 5) * 0.75 + hash(x, y, 67) * 0.3);
}
/** Mech w punkcie albo 0; `ile` = jaka część powierzchni jest nim porośnięta. */
export const kolorMchu = (s: StylMchu, x: number, y: number, ile = 1) => (ile <= 0 ? 0 : s === 'babelkowy' ? babel(x, y, ile) : s === 'dywan' ? dywan(x, y, ile) : jestMech(x, y, ile, 0.6) ? porosty(x, y) : 0);
/** Czy tu rośnie mech: płaty z poszarpanym brzegiem zajmujące ok. `ile` powierzchni. */
export function jestMech(x: number, y: number, ile: number, drobne = 1) {
  return ile > 0 && (ile >= 1 || zapasMchu(x, y, ile, drobne) > 0);
}
/** Jak głęboko w płacie mchu leży punkt (dodatnie = rośnie). */
function zapasMchu(x: number, y: number, ile: number, drobne = 1) {
  const n = szum(x / (46 * drobne) + 71, y / (38 * drobne) + 13) * 0.62 + szum(x / (13 * drobne) + 7, y / (13 * drobne) + 31) * 0.28 + szum(x / 4 + 2, y / 4 + 9) * 0.1;
  // Rozkład szumu jest skupiony wokół 0,5: próg z przybliżonej dystrybuanty, żeby `ile` naprawdę było udziałem.
  return n - 0.5 + Math.log(ile / (1 - ile)) * 0.082;
}

/** Dwa prawdziwe kolory gołej ziemi miejsca (ciemny i jasny ze zdjęcia satelitarnego) → pięć tonów. */
export interface BarwyZiemi { c: number; j: number }
export function kolorGolej(styl: StylGolej, x: number, y: number, b: BarwyZiemi): number {
  // Pasma i plamy barw w skali dziesiątek metrów: kolorowe góry Islandii to właśnie sąsiadujące żyły złota, szarości i czerni.
  const pas = szum(x / 150 + y / 420 + 3, y / 110 - x / 500 + 8) * 0.75 + szum(x / 37 + 1, y / 31 + 5) * 0.35 - 0.05;
  const h = hash(x, y, 1), n2 = szum(x / 3.3 + 20, y / 3.3 + 7);
  const ton = (v: number) => mieszaj(b.c, b.j, Math.max(0, Math.min(1, Math.round(v * 7) / 7)));
  const ciemny = mieszaj(b.c, 0xff241a1e, 0.45), jasny = mieszaj(b.j, 0xffffffff, 0.22);
  switch (styl) {
    case 'piasek': { // zmarszczki wiatru, prawie bez kamieni
      const fala = Math.sin((x * 0.32 + y * 0.95) * 0.62 + szum(x / 19, y / 19) * 9);
      if (h > 0.9985) return ciemny;
      return ton(0.42 + pas * 0.42 + fala * 0.09 + n2 * 0.1);
    }
    case 'lawa': { // zastygłe jęzory: nieregularne bryły, ciemne szczeliny różnej szerokości, pęcherze i ostre krawędzie
      const wx = x + (szum(x / 13 + 4, y / 13) - 0.5) * 16, wy = y + (szum(x / 11, y / 11 + 9) - 0.5) * 15;
      komorka(wx, wy, 27, 671, true); const los = KH, brzeg = KD, lx = KX, ly = KY, sz = szum(x / 17 + 2, y / 17 + 6);
      if (brzeg < sz * 5.2 - 0.9) return brzeg < sz * 5.2 - 2.2 ? hex('#17131a') : hex('#221d24');
      const kraw = brzeg < sz * 5.2 + 0.9 && lx + ly < 0, d = komorka(x, y, 7, 681);
      if (d < 1.5 && KH > 0.7) return ciemny;
      return mieszaj(ton(pas * 0.32 + los * 0.2 + n2 * 0.3 - 0.06), hex('#2a2428'), kraw ? 0 : 0.26);
    }
    case 'zwir': case 'rumosz': { // kamienie: jasna góra, ciemny spód
      const k = styl === 'zwir' ? 6 : 13, d = komorka(x, y, k, styl === 'zwir' ? 691 : 701), los = KH, dx = KX, dy = KY, r = k * (0.2 + los * 0.32);
      const baza = pas * 0.72 + 0.14;
      const prog = (styl === 'zwir' ? 0.62 : 0.4) - (szum(x / 41 + 6, y / 41) - 0.5) * 0.5;
      if (los > prog && d < r) {
        const s = -(dx * 0.5 + dy * 0.8) / r;
        return s > 0.42 ? mieszaj(ton(baza + 0.3), jasny, 0.35) : s < -0.5 ? ciemny : ton(baza + s * 0.22 + los * 0.16);
      }
      if (los > prog && d < r + 1.5 && dx + dy > 0) return mieszaj(ciemny, ton(baza), 0.4);
      return ton(baza * 0.85 + n2 * 0.22 + (h - 0.5) * 0.12);
    }
    case 'glina': { // wyschnięta, popękana
      komorka(x + (szum(x / 9, y / 9) - 0.5) * 9, y + (szum(x / 9 + 5, y / 9 + 5) - 0.5) * 9, 17, 711, true);
      if (szum(x / 60 + 1, y / 60 + 4) < 0.42) return ton(0.3 + pas * 0.45 + n2 * 0.2);
      if (KD < 1.1) return ciemny;
      return ton(0.35 + pas * 0.4 + KH * 0.14 + (KD < 2.6 && KX + KY < 0 ? 0.2 : 0) + (h - 0.5) * 0.08);
    }
    case 'sol': { // solnisko: białe wielokąty z grzbietami
      komorka(x, y, 34, 721, true);
      if (KD < 1.7) return 0xffffffff;
      if (KD < 3) return hex('#c9ced0');
      return mieszaj(hex('#e6e8e6'), hex('#d3d6d4'), n2 * 0.8 + h * 0.2);
    }
    default: // zwykła ziemia
      if (h > 0.994) return jasny;
      return ton(0.16 + pas * 0.5 + n2 * 0.24 + (h - 0.5) * 0.12);
  }
}

const PLAZE: Record<StylPlazy, [number[], number]> = {
  zlota: [P(['#b39b69', '#c7ae7b', '#d6bf8d']), hex('#a28a5c')],
  biala: [P(['#dccfb0', '#ebe0c6', '#f6efdc']), hex('#c9b994')],
  czarna: [P(['#26252b', '#323139', '#403f48']), hex('#62616b')],
  czerwona: [P(['#9a5638', '#b06a45', '#c48258']), hex('#7f452e')],
  szara: [P(['#7d7a74', '#918e87', '#a5a29a']), hex('#6a6762')],
};
/** Piasek plaży. `zlota` = dotychczasowy piasek gry. Czarna ma jaśniejsze, mokre łuki po falach i pojedyncze otoczaki. */
export function kolorPlazy(s: StylPlazy, x: number, y: number): number {
  const [T, akc] = PLAZE[s], n1 = szum(x / 9, y / 9);
  if (s === 'czarna') {
    const d = komorka(x, y, 9, 731);
    if (KH > 0.9 && d < 1.5 + KH) return KX + KY < 0 ? hex('#8a8992') : hex('#1a191e');
    // Drobne, jaśniejsze ziarna zbite w smugi przez wodę.
    if (szum(x / 31 + 3, y / 9 + 6) > 0.72 && hash(x, y, 72) < 0.3) return akc;
  }
  if (s === 'biala' && hash(x, y, 73) > 0.997) return hash(x, y, 74) < 0.5 ? hex('#e8a0a0') : hex('#ffffff');
  return pick(T, n1 * 0.5 + 0.25 + Math.sin((x + y * 0.3) * 0.5 + n1 * 6) * 0.12);
}

/** Ruń trawy danej odmiany z prześwitami ziemi (step, spinifex, tundra). */
export function kolorTrawy(o: OdmianaTrawy, x: number, y: number, b: BarwyZiemi | null, park = false): number {
  const T = TRAWY[o], n1 = szum(x / 9, y / 9), n2 = szum(x / 3.3 + 20, y / 3.3 + 7), h = hash(x, y, 1);
  const mix = n1 * 0.55 + n2 * 0.35 + h * 0.25 - 0.08, duze = szum(x / 46 + 5, y / 46 + 9) - 0.5;
  if (T.goly && !park && b && jestMech(x + 977, y - 1213, T.goly, 0.55)) return kolorGolej('ziemia', x, y, b);
  if (h < 0.012) return T.blysk[hash(x, y, 6) < 0.5 ? 0 : 1];
  if (h > 0.992) return T.blysk[2];
  // Tundra: rude i kremowe plamy krzewinek i porostów.
  if (o === 'tundra') { const p = szum(x / 15 + 40, y / 12 + 3); if (p > 0.7 && h < 0.6) return pick(P(['#6e3a28', '#8a4a32', '#a25f3c']), n2); if (p < 0.24 && h < 0.35) return POROST[2 + Math.floor(n2 * 2.9)]; }
  return pick(T.run, mix * 0.85 + 0.12 + duze * 0.55);
}

/** Mech na głazach i korzeniach nakładany na gotowy obraz: tylko od strony cienia (dół-prawo zostaje kamieniem). */
export function omszony(o: Obraz, x: number, y: number, c: number, ile: number) { return hash(x, y, 75) < ile && o.w ? mieszaj(c, dywan(x, y, 1), 0.75) : c; }
