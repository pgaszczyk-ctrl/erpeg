// Wejścia do jaskiń, kopalni, krypt i katakumb jako prawdziwe bryły (właściciel, 25.12.2026: „są płaskie, spraw, żeby były
// naturalnym elementem otoczenia… zagnieżdżone na mapie, żeby nie pływały”). Czyste piksele, bez DOM-u i Phasera (Web Worker).
//
// Układ wejścia: początek = próg (tu stoi punkt wejścia na mapie), +y = przód (skąd się podchodzi), x w bok, z w górę.
// Jednostka = piksel świata (½ px mapy). Rzut jak u budynków: punkt na wysokości z widać w (x − 0,35 z, y − z).
// Dwie części: `malujTerenWejscia` maluje ziemię, rumosz i cień prosto w kawałku mapy, a `rysujWejscie` stojącą bryłę.
// Trawa na kopcu i skałach bierze kolory z ziemi pod spodem (`Podloze`), więc zmienia się z porą roku i śniegiem.
import { bayer, ciemniej, hash, hex, mieszaj, OBRYS, rgb, rng, skladowe, szum, type Obraz } from '../gen/wspolne';
import { kolorPodloza } from '../gen/podloze';
import { MODELE, TYPY_NOWE, type Narzedzia, type TypBajkowy, type TypParowy } from '../dekoracje/modele';
import { SPRZETY, ZASIEG_SPRZETU, type TypSprzetu } from '../dekoracje/sprzety';

export type TypWejscia = 'jaskinia' | 'kopalnia' | 'krypta' | 'podziemia';
/** Dekoracje terenu z tego samego silnika (src/dekoracje/plan.ts): bryła, cień i ziemia tak samo osadzone w mapie. */
export type TypDekoracji = 'kloda' | 'pniak' | 'glazy' | 'stog' | 'ule' | 'studnia' | 'strach' | 'lodka' | 'drwa' | 'karmnik'
  // Bajkowe i magiczne (właściciel, 25.12.2026: „dodaj też magical whimsical i steampunk”).
  | 'grzyby' | 'krysztaly' | 'krag' | 'domek' | 'galaz'
  // Steampunkowe.
  | 'kociolek' | 'zebatki' | 'automat' | 'luneta' | 'wiatrak'
  // Kolejne trzydzieści: src/dekoracje/modele.ts.
  | TypBajkowy | TypParowy;
/** Nory stworów, z których wychodzą kolejne fale (src/walka/wychodzenie.ts). */
export type TypNory = 'jama' | 'norka' | 'tunel';
export type TypBryly = TypWejscia | TypDekoracji | TypNory | TypSprzetu;
const NORY = new Set<TypBryly>(['jama', 'norka', 'tunel']);
export const jestNora = (t: string): t is TypNory => NORY.has(t as TypBryly);
/** Te giną w lesie bez szkody; reszta ma być widoczna od frontu. */
export const ZWYKLE_DEKORACJE: ReadonlySet<TypBryly> = new Set<TypBryly>(['kloda', 'pniak', 'glazy', 'stog', 'strach', 'drwa', 'ule', 'studnia', 'lodka', 'karmnik']);
const WEJSCIA = new Set<TypBryly>(['jaskinia', 'kopalnia', 'krypta', 'podziemia']);
export const jestWejsciem = (t: TypBryly): t is TypWejscia => WEJSCIA.has(t);
/** Promień rysunku i cienia dekoracji (px świata). */
export const ZASIEG_DEKORACJI: Record<TypDekoracji | TypNory, number> = { jama: 34, norka: 28, tunel: 24, kloda: 26, pniak: 16, glazy: 24, stog: 26, ule: 30, studnia: 24, strach: 18, lodka: 28, drwa: 26, karmnik: 14, grzyby: 26, krysztaly: 24, krag: 30, domek: 24, galaz: 22, kociolek: 24, zebatki: 26, automat: 22, luneta: 20, wiatrak: 20,
  ...(Object.fromEntries(TYPY_NOWE.map((t) => [t, 28])) as Record<TypBajkowy | TypParowy, number>) };
const zasiegBryly = (t: Exclude<TypBryly, TypWejscia>) => (ZASIEG_DEKORACJI as Record<string, number>)[t] ?? (ZASIEG_SPRZETU as Record<string, number>)[t];

export interface WejscieMapy {
  id: string;
  typ: TypBryly;
  /** Próg w px świata generatora (px mapy × GEN_DOTS), liczby całkowite. */
  x: number; y: number;
  /** Kierunek przodu: 0 = na południe, dodatni skręca ku zachodowi (rad). */
  kat: number;
  skala: number;
  seed: number;
}
/** Kawałek gotowej ziemi pod wejściem (px świata). */
export interface Podloze { x0: number; y0: number; w: number; h: number; px: Uint32Array }

type V = [number, number, number];
type Sdf = (x: number, y: number, z: number) => number;
export type Mat = 'skala' | 'trawa' | 'mur' | 'jasny' | 'drewno' | 'mosiadz' | 'zelazo' | 'ruda' | 'swiatlo' | 'dachowka' | 'stopien' | 'sloma' | 'kora' | 'sloje' | 'plotno' | 'wiosko' | 'ziemia' | 'krysztal' | 'kapelusz' | 'trzon' | 'miedz' | 'runa' | 'lisc' | 'fiolet' | 'dyniowy'
  // Nagrobki i sprzęty uliczne (src/dekoracje/sprzety.ts).
  | 'granit' | 'marmur' | 'piaskowiec' | 'lastryko' | 'napis' | 'plakat' | 'szklo';
interface Czesc { d: Sdf; m: Mat; nr: number; /** Środek i promień do szybkiego pominięcia. */ c: V; r: number; glad?: number }
interface Model {
  czesci: Czesc[];
  /** Wydrążony korytarz (ujemny w środku) i jego głębokość w px. */
  drazenie?: Sdf;
  /** Otwór w ziemi: tylko tu widać to, co poniżej poziomu gruntu. */
  otwor: (x: number, y: number) => boolean;
  wys: number; zasieg: number;
  /** Elipsy podstawy: kolizje, cień (h = wysokość) i ziemia dookoła. */
  podstawa: { x: number; y: number; rx: number; ry: number; h: number; przejscie?: boolean }[];
  /** Światło latarni (układ wejścia). */
  lampa?: V;
  dekor: { typ: 'paproc' | 'bluszcz' | 'korzen'; p: V; n: number }[];
}

const SKOS = 0.35;
const L: V = (() => { const v: V = [-0.62, 0.12, 0.78], d = Math.hypot(...v); return [v[0] / d, v[1] / d, v[2] / d]; })();
const P = (...h: string[]) => h.map(hex);
/** Od najciemniejszego do najjaśniejszego; ciepłe światła, chłodne cienie. */
const RAMPY: Record<Exclude<Mat, 'trawa'>, number[]> = {
  skala: P('#2e2a30', '#4a4446', '#69605c', '#877c6f', '#a59882', '#c2b598'),
  mur: P('#2b2932', '#44424b', '#605e65', '#7d7a7c', '#989490', '#b3aea5'),
  jasny: P('#38333a', '#5b5454', '#7f766d', '#a29786', '#c0b49f', '#d9cfb9'),
  drewno: P('#2b1c1a', '#452d22', '#64422c', '#83593a', '#a2744b', '#bd9163'),
  mosiadz: P('#3a2a1c', '#614624', '#8d6a2f', '#b58c3f', '#d5ae58', '#f0d484'),
  zelazo: P('#1c1d24', '#2f323b', '#474c56', '#626973', '#828a92', '#a5adb2'),
  ruda: P('#2c1f22', '#4d3029', '#774732', '#a5613a', '#c98549', '#e2ab68'),
  swiatlo: P('#c9812e', '#e6a03c', '#f5bd55', '#ffd67a', '#ffe9a8', '#fff6d2'),
  dachowka: P('#3b3334', '#4a4040', '#62534d', '#7d6a5f', '#968172', '#ad9a88'),
  sloma: P('#4a3420', '#74552a', '#a07a37', '#c49d4c', '#dfbe6a', '#f2dc94'),
  kora: P('#231a1b', '#3a2a24', '#544034', '#6f5846', '#8a725a', '#a48d72'),
  sloje: P('#5a3f28', '#7f5c39', '#a67f50', '#c69f69', '#dcbb84', '#edd4a4'),
  plotno: P('#3a1c22', '#5f2a2c', '#8a3b36', '#ac5344', '#c8735a', '#dd9a7c'),
  wiosko: P('#1f2b36', '#2f4452', '#466374', '#648595', '#88a7b2', '#b2c8cd'),
  ziemia: P('#2c1e19', '#483022', '#66472e', '#84603d', '#a17c50', '#bb986a'),
  krysztal: P('#243a6a', '#2f63a0', '#3f97c4', '#6cc8dc', '#a8ecec', '#ecffff'),
  kapelusz: P('#4a1626', '#7a2234', '#ad3340', '#d14f4c', '#e87a62', '#f8ac86'),
  trzon: P('#4a4148', '#74686a', '#a19488', '#c9bda6', '#e4dbc2', '#f7f0dc'),
  miedz: P('#2c2423', '#5a3428', '#8c4e34', '#b8704a', '#d89a6c', '#f0c49a'),
  runa: P('#3f8f9a', '#57b4b4', '#7ed6cc', '#a6f0de', '#ccfff0', '#f0fffa'),
  lisc: P('#26371f', '#3a5628', '#547a33', '#739b41', '#97b958', '#bfd67e'),
  fiolet: P('#2c2148', '#43306a', '#604690', '#8063b0', '#a488cb', '#ccb6e4'),
  dyniowy: P('#5a2a1a', '#8a4420', '#ba6428', '#dc8636', '#f0a950', '#f9cd84'),
  granit: P('#1c1d25', '#2e3039', '#43464f', '#5b5f68', '#777c84', '#989da3'),
  marmur: P('#46434e', '#6b6873', '#918e94', '#b3b0b0', '#d0cdc8', '#eae7de'),
  piaskowiec: P('#3d322f', '#5e4d43', '#826c58', '#a58d70', '#c4ac8a', '#dfcba8'),
  lastryko: P('#2f2c33', '#4c484d', '#6b6667', '#8a8480', '#a8a29a', '#c5bfb4'),
  napis: P('#19171e', '#26232b', '#36323a', '#454048', '#545058', '#66616a'),
  plakat: P('#4a4148', '#74686a', '#a19488', '#c9bda6', '#e4dbc2', '#f7f0dc'),
  szklo: P('#2c4452', '#3f6070', '#557b8a', '#7199a5', '#97bac1', '#c8dfe0'),
  stopien: P('#1a1820', '#36333c', '#5b565a', '#7f7974', '#a0978b', '#bdb4a3'),
};
const MECH = P('#39462c', '#4d5e36', '#647842', '#7f9450');

// ---------------------------------------------------------------- kształty

const pudlo = (cx: number, cy: number, cz: number, a: number, b: number, c: number, r = 0.4): Sdf => (x, y, z) => {
  const X = Math.abs(x - cx) - a + r, Y = Math.abs(y - cy) - b + r, Z = Math.abs(z - cz) - c + r;
  return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r;
};
const kapsula = (a: V, b: V, r: number): Sdf => {
  const B: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = B[0] ** 2 + B[1] ** 2 + B[2] ** 2;
  return (x, y, z) => {
    const X = x - a[0], Y = y - a[1], Z = z - a[2], t = Math.max(0, Math.min(1, (X * B[0] + Y * B[1] + Z * B[2]) / q));
    return Math.hypot(X - B[0] * t, Y - B[1] * t, Z - B[2] * t) - r;
  };
};
/** Głaz ciosany losowymi płaszczyznami: każda ścianka łapie inny ton światła. */
function glaz(r: () => number, cx: number, cy: number, rx: number, ry: number, h: number): Sdf {
  const pl: [number, number, number, number][] = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = ((i + r() * 0.8) / n) * Math.PI * 2, el = [0.12, 0.55, 0.3, 0.8][i % 4] + r() * 0.16;
    pl.push([Math.cos(a) * Math.cos(el), Math.sin(a) * Math.cos(el), Math.sin(el), 0.78 + r() * 0.2]);
  }
  const t = r() * 6;
  pl.push([Math.cos(t) * 0.22, Math.sin(t) * 0.22, 0.95, 0.86 + r() * 0.1]);
  const m = Math.min(rx, ry, h);
  return (x, y, z) => {
    const X = (x - cx) / rx, Y = (y - cy) / ry, Z = z / h;
    let d = -9;
    for (const p of pl) { const v = p[0] * X + p[1] * Y + p[2] * Z - p[3]; if (v > d) d = v; }
    return d * m * 0.85;
  };
}
/** Łukowy przekrój korytarza (x, z) o półszerokości a i wysokości h. */
const luk = (x: number, z: number, a: number, h: number) => {
  const zs = h - a;
  return z > zs ? Math.hypot(x, z - zs) - a : Math.abs(x) - a;
};

// ---------------------------------------------------------------- modele

/** Trawiasty kopiec: łagodnie wyrasta z ziemi, nierówny jak naturalne zbocze. */
function kopiec(cy: number, rx: number, ry: number, h: number, seed: number): Sdf {
  return (x, y, z) => {
    const f = 1 + (szum(x * 0.05 + seed, y * 0.05) - 0.5) * 0.36, q = Math.hypot(x / (rx * f), (y - cy) / (ry * f));
    const H = q >= 1 ? 0 : h * (1 - q * q) ** 1.5 * (0.92 + 0.3 * (szum(x * 0.09, y * 0.09 + seed) - 0.5));
    return Math.max((z - H) * 0.62, (q - 0.985) * 12, 0.3 - z - 1);
  };
}

/** Małe rzeczy w terenie: środek podstawy w (0, 0), wymiary w px świata (bohater ma 24). */
function dekoracja(typ: TypDekoracji | TypNory | TypSprzetu, s: number, seed: number): Model {
  const r = rng(seed * 6271 + typ.length * 97), cz: Czesc[] = [], podstawa: Model['podstawa'] = [], dekor: Model['dekor'] = [];
  let nr = 0, wys = 20, lampa: V | undefined, drazenie: Sdf | undefined, otwor: Model['otwor'] = () => false;
  const dodaj = (d: Sdf, m: Mat, c: V, pr: number, glad = 0) => { cz.push({ d, m, nr: nr++, c, r: pr, glad }); };
  const pal = (a: V, b: V, g: number, m: Mat) => dodaj(kapsula(a, b, g), m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + g + 1);
  const skrzynka = (x: number, y: number, z: number, a: number, b: number, c: number, m: Mat, zaok = 0.4) => dodaj(pudlo(x, y, z, a, b, c, zaok), m, [x, y, z], Math.hypot(a, b, c) + 1);
  /** Leżący walec wzdłuż x: kora z boku, słoje na czołach. */
  const bal = (x: number, y: number, z: number, dl: number, g: number, kora: Mat = 'kora') => {
    dodaj((X, Y, Z) => Math.max(Math.hypot(Y - y, Z - z) - g - (szum(X * 0.2 + nr, Y * 0.3) - 0.5) * 0.7, Math.abs(X - x) - dl), kora, [x, y, z], dl + g);
    dodaj((X, Y, Z) => Math.max(Math.hypot(Y - y, Z - z) - g * 0.82, Math.abs(X - x) - dl - 0.35), 'sloje', [x, y, z], dl + g);
  };
  const kamien = (x: number, y: number, rx: number, ry: number, h: number) => {
    dodaj(glaz(r, x, y, rx, ry, h), 'skala', [x, y, h * 0.45], Math.max(rx, ry, h) * 1.35);
    if (rx > 3) podstawa.push({ x, y, rx: rx * 0.9, ry: ry * 0.9, h });
  };
  const daszek = (x: number, y: number, z: number, a: number, b: number, h: number, m: Mat) =>
    dodaj((X, Y, Z) => Math.max(Math.abs(X - x) - a, (Math.abs(Y - y) * (h / b) + (Z - z) - h) * 0.7, z - Z), m, [x, y, z + h / 2], Math.hypot(a, b, h));
  if (jestNora(typ)) {
    if (typ === 'tunel') {
      // Świeżo wykopana dziura: wał ziemi dookoła, w środku ciemność.
      otwor = (x, y) => (x / (8.5 * s)) ** 2 + (y / (6.5 * s)) ** 2 < 1;
      dodaj((x, y, z) => { const f = 0.5 + szum(x * 0.2 + seed * 3, y * 0.2) * 1.25; return (Math.hypot(Math.hypot(x, y * 1.28) - 10.6 * s, z * 1.6) - 3.7 * s * f) * 0.6; }, 'ziemia', [0, 0, 1], 18 * s);
      dodaj((x, y, z) => Math.max(1 - Math.hypot(x / (8.5 * s), y / (6.5 * s)), z, -z - 9 * s) * 4, 'ziemia', [0, 0, -4 * s], 14 * s);
      for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = 1.1 + r() * 1.3; dodaj((x, y, z) => Math.hypot(x - Math.cos(a) * 16 * s, y - Math.sin(a) * 12 * s, z - q * 0.4) - q, 'ziemia', [Math.cos(a) * 16 * s, Math.sin(a) * 12 * s, 0], q + 1); }
      podstawa.push({ x: 0, y: 0, rx: 14 * s, ry: 11 * s, h: 4 });
      wys = 9 * s;
    } else {
      const jama = typ === 'jama', a = (jama ? 8.5 : 6.5) * s, h = (jama ? 14 : 12.5) * s;
      dodaj(kopiec(-9 * s, (jama ? 27 : 21) * s, (jama ? 17 : 14) * s, (jama ? 23 : 21) * s, seed), 'trawa', [0, -9 * s, 5 * s], 32 * s, 1);
      drazenie = (x, y, z) => { const t = Math.max(0, -y) / (14 * s); return Math.max(luk(x, z + t * 5 * s, a * (1 - t * 0.2), h * (1 - t * 0.12)) + (szum(x * 0.25 + seed, z * 0.25) - 0.5) * 2 * s, y - 9 * s, -y - 13 * s); };
      const d0 = drazenie;
      otwor = (x, y) => y < 1 && d0(x, y, 0.2) < 0.4;
      dodaj((x, y, z) => Math.max(Math.abs(luk(x, z, a + 1.6 * s, h + 1.6 * s)) - 2 * s, Math.abs(y + 1.5 * s) - 3 * s, -z), jama ? 'skala' : 'ziemia', [0, 0, h * 0.5], 17 * s);
      if (jama) {
        kamien(-13 * s, 1 * s, 6 * s, 5 * s, 10 * s); kamien(13 * s, 0, 5.5 * s, 4.5 * s, 8 * s); kamien(2 * s, -4 * s, 9 * s, 5 * s, 20 * s);
        for (const [x, y, q] of [[-7, 9, 0.4], [9, 8, -0.7], [14, 5, 1.1]]) { const X = Math.cos(q) * 3 * s, Y = Math.sin(q) * 3 * s; pal([x * s - X, y * s - Y, 0.8], [x * s + X, y * s + Y, 0.8], 0.6, 'jasny'); }
        for (let i = 0; i < 3; i++) dekor.push({ typ: 'korzen', p: [(-4 + i * 4) * s, 1, h * 0.96], n: 3 + r() * 4 });
      } else {
        for (const q of [-1, 1]) pal([q * a, 1.5 * s, 0], [q * a * 0.94, 1.5 * s, h * 0.86], 1.2 * s, 'drewno');
        pal([-a - 3 * s, 1.8 * s, h * 0.94], [a + 2.6 * s, 1.8 * s, h * 0.86], 1.3 * s, 'drewno');
        dodaj((x, y, z) => Math.hypot(x - 1 * s, y - 3 * s, (z - h * 0.72) * 0.85) - 1.6 * s, 'mosiadz', [1 * s, 3 * s, h * 0.72], 3 * s);
        for (const [x, y] of [[-10, 5], [11, 6], [8, 8.5]]) dodaj((X, Y, Z) => Math.hypot(X - x * s, Y - y * s, Z - 1.5 * s) - 1.7 * s, 'plotno', [x * s, y * s, 1.5 * s], 3 * s);
      }
      dekor.push({ typ: 'paproc', p: [-15 * s, 4 * s, 0], n: 4 }, { typ: 'paproc', p: [15 * s, 3 * s, 0], n: 5 });
      podstawa.push({ x: 0, y: -8 * s, rx: 18 * s, ry: 10 * s, h: 16 * s });
      wys = 32 * s;
    }
  } else if (typ in MODELE || typ in SPRZETY) {
    if (typ in SPRZETY) wys = 4;
    const do_ = (z: number) => { wys = Math.max(wys, z * s + 3); };
    const k = (v: V): V => [v[0] * s, v[1] * s, v[2] * s];
    const t: Narzedzia = {
      seed, r,
      wlasna: (d, m, c, pr) => { do_(c[2] + pr); dodaj((x, y, z) => d(x / s, y / s, z / s) * s, m, k(c), pr * s + 1); },
      pal: (a, b, g, m) => { do_(Math.max(a[2], b[2]) + g); pal(k(a), k(b), g * s, m); },
      box: (x, y, z, a, b, c, m, zaok = 0.4) => { do_(z + c); skrzynka(x * s, y * s, z * s, a * s, b * s, c * s, m, Math.min(zaok, a, b, c) * s); },
      kula: (x, y, z, a, m, b = a, c = a) => { do_(z + c); const q = Math.min(a, b, c) * s; dodaj((X, Y, Z) => (Math.hypot((X - x * s) / (a * s), (Y - y * s) / (b * s), (Z - z * s) / (c * s)) - 1) * q, m, [x * s, y * s, z * s], Math.max(a, b, c) * s + 1); },
      walec: (x, y, z0, z1, r0, m, r1 = r0) => { do_(z1); dodaj((X, Y, Z) => Math.max((Math.hypot(X - x * s, Y - y * s) - s * (r0 + (r1 - r0) * Math.max(0, Math.min(1, (Z / s - z0) / (z1 - z0))))) * 0.85, Z - z1 * s, z0 * s - Z), m, [x * s, y * s, (z0 + z1) * s / 2], (Math.hypot(Math.max(r0, r1), (z1 - z0) / 2)) * s + 1); },
      tarcza: (x, y, z, q, gr, m) => { do_(z + q); dodaj((X, Y, Z) => Math.max(Math.hypot(X - x * s, Z - z * s) - q * s, Math.abs(Y - y * s) - gr * s), m, [x * s, y * s, z * s], (q + gr) * s + 1); },
      obrecz: (x, y, z, q, g, m, os = 'y') => { do_(z + q + g); dodaj((X, Y, Z) => { const a = X - x * s, b = Y - y * s, c = Z - z * s; return (os === 'y' ? Math.hypot(Math.hypot(a, c) - q * s, b) : os === 'z' ? Math.hypot(Math.hypot(a, b) - q * s, c) : Math.hypot(Math.hypot(b, c) - q * s, a)) - g * s; }, m, [x * s, y * s, z * s], (q + g) * s + 1); },
      kamien: (x, y, rx, ry, h) => dodaj(glaz(r, x * s, y * s, rx * s, ry * s, h * s), 'skala', [x * s, y * s, h * s * 0.45], Math.max(rx, ry, h) * s * 1.35),
      baza: (x, y, rx, ry, h) => { podstawa.push({ x: x * s, y: y * s, rx: rx * s, ry: ry * s, h: h * s }); },
      paproc: (x, y, n) => { dekor.push({ typ: 'paproc', p: [x * s, y * s, 0], n }); },
      bluszcz: (x, y, z, n) => { dekor.push({ typ: 'bluszcz', p: [x * s, y * s, z * s], n }); },
      swieci: (x, y, z) => { lampa = [x * s, y * s, z * s]; },
    };
    (MODELE as Record<string, (t: Narzedzia) => void>)[typ]?.(t) ?? (SPRZETY as Record<string, (t: Narzedzia) => void>)[typ]?.(t);
  } else if (typ === 'kloda') {
    const g = 3.6 * s, dl = 15 * s;
    bal(0, 0, g * 0.86, dl, g);
    pal([-6 * s, 0, g * 1.4], [-10 * s, 1 * s, g * 3.2], 0.9 * s, 'kora');
    pal([5 * s, -1 * s, g], [9 * s, -7 * s, g * 1.6], 0.9 * s, 'kora');
    // Huba na boku i kilka kamieni pod kłodą.
    for (let i = 0; i < 3; i++) { const x = (-3 + i * 4) * s; dodaj((X, Y, Z) => Math.max(Math.hypot(X - x, (Y - g * 0.9) * 0.9) - 2.2 * s, Math.abs(Z - g * (0.8 + i * 0.22)) - 0.55), 'ruda', [x, g, g], 4 * s); }
    kamien(-dl - 1, 3 * s, 2.6 * s, 2.2 * s, 2 * s);
    podstawa.push({ x: 0, y: 0, rx: dl, ry: g, h: g * 2 });
    dekor.push({ typ: 'paproc', p: [dl * 0.7, 4 * s, 0], n: 5 }, { typ: 'paproc', p: [-dl * 0.5, 5 * s, 0], n: 4 });
    wys = 14 * s;
  } else if (typ === 'pniak') {
    const g = 5 * s, h = 6.5 * s;
    dodaj((x, y, z) => { const a = Math.atan2(y, x), kor = Math.max(0, 1 - z / (4 * s)) * (2.4 + 1.8 * Math.sin(a * 5 + seed)) * s; return Math.max((Math.hypot(x, y) - g - kor) * 0.8, z - h); }, 'kora', [0, 0, 3 * s], 11 * s);
    dodaj((x, y, z) => Math.max(Math.hypot(x, y) - g * 0.84, Math.abs(z - h) - 0.5), 'sloje', [0, 0, h], g + 1);
    if (seed % 2) { pal([1 * s, 0, h], [8 * s, 3 * s, h + 7 * s], 0.8 * s, 'drewno'); dodaj((x, y, z) => Math.max(pudlo(0.6 * s, 0, h + 1.2 * s, 2.6 * s, 0.7 * s, 2.4 * s, 0.3)(x, y, z), 0), 'zelazo', [0.6 * s, 0, h + s], 4 * s); }
    podstawa.push({ x: 0, y: 0, rx: g * 1.3, ry: g * 1.1, h });
    dekor.push({ typ: 'paproc', p: [-7 * s, 3 * s, 0], n: 4 });
    wys = 18 * s;
  } else if (typ === 'glazy') {
    kamien(0, 0, 9 * s, 7 * s, 12 * s); kamien(10 * s, 3 * s, 5.5 * s, 4.5 * s, 7 * s); kamien(-9 * s, 4 * s, 4 * s, 3.4 * s, 4 * s);
    for (let i = 0; i < 5; i++) { const q = 1.2 + r() * 1.6; kamien((r() - 0.5) * 34 * s, (4 + r() * 7) * s, q * 1.2, q, q); }
    dekor.push({ typ: 'paproc', p: [-13 * s, 5 * s, 0], n: 5 }, { typ: 'paproc', p: [5 * s, 8 * s, 0], n: 4 });
    wys = 18 * s;
  } else if (typ === 'stog') {
    // Stóg siana na żerdzi: gruszkowaty, nierówny, z czubem na tyczce.
    const R = 10 * s, H = 22 * s;
    dodaj((x, y, z) => { const t = Math.max(0, Math.min(1, z / H)), g = R * (t < 0.32 ? 0.82 + t * 0.62 : 1.02 * Math.cos(((t - 0.32) / 0.68) * 1.5) ** 0.8), a = Math.atan2(y, x); return Math.max((Math.hypot(x, y) - g - (szum(a * 6 + seed, z * 0.5) - 0.5) * 2) * 0.6, z - H); }, 'sloma', [0, 0, H * 0.45], H * 0.75, 1);
    pal([0, 0, H - 3], [1 * s, 0, H + 5 * s], 0.8 * s, 'drewno');
    pal([R * 0.9, 5 * s, 0], [R * 0.35, 2.5 * s, 17 * s], 0.7 * s, 'drewno');
    podstawa.push({ x: 0, y: 0, rx: R, ry: R * 0.85, h: H });
    wys = 31 * s;
  } else if (typ === 'ule') {
    // Rząd malowanych uli z daszkami.
    [[-13, 1, 'wiosko'], [0, -2, 'sloma'], [13, 2, 'plotno']].forEach(([x, y, m]) => {
      const X = (x as number) * s, Y = (y as number) * s;
      for (const [a, b] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) pal([X + a * s, Y + b * s, 0], [X + a * s, Y + b * s, 3 * s], 0.6 * s, 'drewno');
      skrzynka(X, Y, 8.5 * s, 4.6 * s, 3.8 * s, 6 * s, m as Mat);
      skrzynka(X, Y + 3.8 * s, 5 * s, 2 * s, 0.5, 0.7, 'kora', 0.1);
      daszek(X, Y, 14.5 * s, 5.1 * s, 4.2 * s, 2.6 * s, 'drewno');
      podstawa.push({ x: X, y: Y, rx: 5 * s, ry: 4 * s, h: 13 * s });
    });
    wys = 20 * s;
  } else if (typ === 'studnia') {
    const R = 8 * s, H = 8 * s;
    dodaj((x, y, z) => Math.max(Math.abs(Math.hypot(x, y) - R) - 1.6 * s, z - H, -z - 1), 'mur', [0, 0, 4 * s], 12 * s);
    dodaj((x, y, z) => Math.max(Math.hypot(x, y) - R + 1, Math.abs(z - 2 * s) - 0.5), 'wiosko', [0, 0, 2 * s], R);
    for (const q of [-1, 1]) pal([q * (R + 0.6 * s), 0, 0], [q * (R + 0.6 * s), 0, 21 * s], 1.1 * s, 'drewno');
    pal([-R - 1.5 * s, 0, 15 * s], [R + 2.5 * s, 0, 15 * s], 1.3 * s, 'kora');
    pal([R + 2.5 * s, 0, 15 * s], [R + 2.5 * s, 3 * s, 12 * s], 0.6 * s, 'zelazo');
    pal([1 * s, 0, 14 * s], [1 * s, 0, 10.5 * s], 0.35 * s, 'sloma');
    dodaj((x, y, z) => Math.max(Math.hypot(x - 1 * s, y) - 2.1 * s, Math.abs(z - 9 * s) - 1.8 * s), 'drewno', [1 * s, 0, 9 * s], 4 * s);
    daszek(0, 0, 20.5 * s, R + 3.5 * s, 7.5 * s, 7 * s, 'dachowka');
    podstawa.push({ x: 0, y: 0, rx: R + 1.6 * s, ry: R + 0.6 * s, h: 12 * s });
    wys = 31 * s;
  } else if (typ === 'strach') {
    pal([0, 0, 0], [0, 0, 24 * s], 0.9 * s, 'drewno');
    pal([-9 * s, 0, 16.5 * s], [9 * s, 0, 17.5 * s], 0.7 * s, 'drewno');
    dodaj((x, y, z) => { const t = (18 * s - z) / (11 * s), g = (3 + Math.max(0, t) * 2.4) * s; return Math.max((Math.hypot(x, y * 1.4) - g) * 0.7, z - 18.5 * s, 7 * s + (szum(x * 0.5 + seed, 3) - 0.5) * 5 * s - z); }, seed % 2 ? 'plotno' : 'wiosko', [0, 0, 13 * s], 10 * s);
    for (const q of [-1, 1]) { pal([q * 2.5 * s, 0, 17 * s], [q * 7.5 * s, 0, 16.6 * s], 1.7 * s, seed % 2 ? 'plotno' : 'wiosko'); pal([q * 8 * s, 0, 16.6 * s], [q * 10.2 * s, 0.4, 14.8 * s], 0.9 * s, 'sloma'); }
    dodaj((x, y, z) => Math.hypot(x, y, z - 21.6 * s) - 3.1 * s, 'sloma', [0, 0, 21.6 * s], 4 * s);
    dodaj((x, y, z) => Math.min(Math.max(Math.hypot(x, y) - 5.4 * s, Math.abs(z - 23.6 * s) - 0.6), Math.max(Math.hypot(x, y) - (2.9 - (z - 24 * s) * 0.16) * s, Math.abs(z - 26 * s) - 2.4 * s)), 'kora', [0, 0, 25 * s], 8 * s);
    podstawa.push({ x: 0, y: 0, rx: 3 * s, ry: 2.4 * s, h: 20 * s });
    wys = 32 * s;
  } else if (typ === 'lodka') {
    // Łódka wyciągnięta na brzeg, dnem do ziemi, z wiosłami w środku.
    const dl = 16 * s, H = 6.5 * s;
    const kadlub = (x: number, y: number, z: number, odj: number) => { const t = Math.abs(x) / dl, g = 6.4 * s * Math.sqrt(Math.max(0.001, 1 - t ** 2.6)) * (0.55 + 0.45 * Math.min(1, z / H)) - odj; return Math.max((Math.abs(y) - g) * 0.8, Math.abs(x) - dl + odj); };
    dodaj((x, y, z) => { const dz = H + (Math.abs(x) / dl) ** 3 * 3 * s; return Math.max(kadlub(x, y, z, 0), z - dz, -kadlub(x, y, z, 1.1 * s) * (z > 1.4 * s ? 1 : -1) - (z > 1.4 * s ? 0 : 99)); }, 'drewno', [0, 0, 3 * s], dl + 4);
    for (const x of [-5, 5]) skrzynka(x * s, 0, 4.6 * s, 1.6 * s, 5.2 * s, 0.5, 'sloje', 0.2);
    pal([-11 * s, -1 * s, 6 * s], [10 * s, 2 * s, 7.4 * s], 0.6 * s, 'sloje');
    pal([10 * s, 2 * s, 7.4 * s], [14 * s, 2.6 * s, 7.6 * s], 1.2 * s, 'sloje');
    podstawa.push({ x: 0, y: 0, rx: dl * 0.95, ry: 5.6 * s, h: H });
    wys = 14 * s;
  } else if (typ === 'drwa') {
    // Sągi drewna między palikami.
    for (let w = 0; w < 3; w++) for (let i = 0; i < 5 - w; i++) bal(0, (-6.4 + w * 1.6 + i * 3.2) * s, (1.7 + w * 2.9) * s, (12 + r() * 1.6) * s, 1.65 * s);
    for (const x of [-9, 9]) for (const y of [-9, 9]) pal([x * s, y * s, 0], [x * s, y * s, 11 * s], 0.8 * s, 'drewno');
    podstawa.push({ x: 0, y: 0, rx: 13 * s, ry: 9 * s, h: 9 * s });
    wys = 16 * s;
  } else if (typ === 'grzyby') {
    // Czarci krąg: wielkie muchomory różnej wysokości, najwyższy sięga bohaterowi do ramienia.
    const grzyb = (x: number, y: number, h: number, R: number, krzywo: number) => {
      const X = x + krzywo;
      pal([x, y, 0], [X, y, h], R * 0.3, 'trzon');
      dodaj((a, b, c) => { const d = Math.hypot(a - X, b - y), z = (c - h) / 0.5; return Math.max(Math.hypot(d, z) - R, (h - c) * 0.9 - 0.4) * 0.55; }, seed % 4 === 3 ? 'krysztal' : 'kapelusz', [X, y, h + R * 0.3], R * 1.2);
      podstawa.push({ x, y, rx: R * 0.55, ry: R * 0.5, h: h + R });
    };
    grzyb(0, -2 * s, 13 * s, 7.6 * s, 1 * s); grzyb(-11 * s, 2 * s, 7.5 * s, 5.2 * s, -1 * s); grzyb(10 * s, 3 * s, 9.5 * s, 4.8 * s, 1.4 * s); grzyb(-4 * s, 7 * s, 3 * s, 3 * s, 0); grzyb(15 * s, 8 * s, 2.4 * s, 2.4 * s, 0); grzyb(4 * s, 9 * s, 1.8 * s, 2 * s, 0);
    lampa = [0, 0, 7 * s];
    wys = 22 * s;
  } else if (typ === 'krysztaly') {
    const sopel = (x: number, y: number, h: number, g: number, px: number, py: number) => {
      const o = r() * 1.2;
      dodaj((a, b, c) => { const t = c / h, X = a - x - px * c, Y = b - y - py * c; let d = -9; for (let i = 0; i < 6; i++) d = Math.max(d, X * Math.cos(o + i * 1.047) + Y * Math.sin(o + i * 1.047)); return Math.max((d - g * (t > 0.68 ? 1 - (t - 0.68) / 0.34 : 1)) * 0.8, -c - 1); }, 'krysztal', [x + px * h / 2, y + py * h / 2, h / 2], h * 0.62 + g);
    };
    sopel(0, 0, 21 * s, 3.4 * s, 0.05, 0); sopel(-5 * s, 1.5 * s, 13 * s, 2.6 * s, -0.35, 0.05); sopel(5.5 * s, 1 * s, 15 * s, 2.7 * s, 0.32, 0); sopel(1.5 * s, 4.5 * s, 8 * s, 2.1 * s, 0.12, 0.3); sopel(-9 * s, 4 * s, 5 * s, 1.6 * s, -0.3, 0.2);
    for (const [x, y] of [[-6, 4], [7, 4], [0, 6], [-1, -4]]) kamien(x * s, y * s, 4 * s, 3 * s, 3 * s);
    podstawa.push({ x: 0, y: 1 * s, rx: 9 * s, ry: 6 * s, h: 14 * s });
    lampa = [0, 0, 9 * s];
    wys = 23 * s;
  } else if (typ === 'krag') {
    // Mały kamienny krąg: na każdym głazie świeci jeden znak.
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.5, x = Math.cos(a) * 15 * s, y = Math.sin(a) * 11 * s, h = (9 + r() * 5) * s, q = (r() - 0.5) * 0.2;
      dodaj((X, Y, Z) => Math.max(pudlo(x, y, h * 0.5, 3.5 * s, 2 * s, h * 0.5, 1.2)(X - q * Z, Y, Z), (Z - h + Math.abs(X - x) * 0.4) * 0.8), 'skala', [x, y, h / 2], h * 0.62 + 2 * s);
      const zx = x + q * h * 0.6, zy = y + 2 * s;
      dodaj((X, Y, Z) => { const u = X - zx, w = Z - h * 0.58, k = i % 3; const zn = k === 0 ? Math.min(Math.max(Math.abs(u) - 0.5, Math.abs(w) - 2.2 * s), Math.max(Math.abs(w - 0.8) - 0.5, Math.abs(u) - 1.5 * s)) : k === 1 ? Math.abs(Math.hypot(u, w) - 1.5 * s) - 0.5 : Math.max(Math.abs(Math.abs(u) + w * 0.6) - 0.6, Math.abs(w) - 2 * s); return Math.max(zn, Math.abs(Y - zy) - 0.7); }, 'runa', [zx, zy, h * 0.58], 3.5 * s);
      podstawa.push({ x, y, rx: 3 * s, ry: 2.4 * s, h });
    }
    lampa = [0, 0, 3 * s];
    wys = 20 * s;
  } else if (typ === 'domek') {
    // Domek skrzata w pniu: czapa z grzyba, okrągłe drzwi, okienko i krzywy kominek.
    const g = 7 * s, h = 17.5 * s;
    dodaj((x, y, z) => { const a = Math.atan2(y, x), k = Math.max(0, 1 - z / (4 * s)) * (1.6 + 1.6 * Math.sin(a * 5 + 1)) * s; return Math.max((Math.hypot(x, y) - g - k) * 0.8, z - h); }, 'kora', [0, 0, h / 2], 14 * s);
    dodaj((x, y, z) => Math.max(Math.hypot(Math.hypot(x, y), (z - h) / 0.62) - 9.4 * s, (h - z) * 0.9 - 0.6) * 0.62, 'kapelusz', [0, 0, h + 2 * s], 11 * s);
    dodaj((x, y, z) => Math.max(luk(x + 1 * s, z, 3.1 * s, 9.4 * s), Math.abs(y - g) - 1.6 * s), 'sloje', [-1 * s, g, 4 * s], 7 * s);
    dodaj((x, y, z) => Math.max(Math.hypot(x - 4.6 * s, z - 11.5 * s) - 1.7 * s, Math.abs(y - g * 0.78) - 1.6 * s), 'swiatlo', [4.6 * s, g * 0.78, 11.5 * s], 4 * s);
    dodaj((x, y, z) => Math.hypot(x - 1 * s, y - g - 1.4 * s, z - 4 * s) - 0.7, 'mosiadz', [1 * s, g + 1.4 * s, 4 * s], 2);
    pal([4 * s, -3 * s, h + 2 * s], [5 * s, -3 * s, h + 9 * s], 1.3 * s, 'miedz');
    podstawa.push({ x: 0, y: 0, rx: g * 1.2, ry: g, h: 22 * s });
    lampa = [4.6 * s, g, 11.5 * s];
    for (const q of [-1, 1]) dekor.push({ typ: 'paproc', p: [q * 10 * s, 5 * s, 0], n: 4 });
    wys = 28 * s;
  } else if (typ === 'galaz') {
    // Pokręcona gałąź z lampionami, które ktoś zapala, chociaż nikt nie wie kto.
    const p: V[] = [[0, 0, 0], [-2 * s, 0, 8 * s], [1.5 * s, 0, 16 * s], [-2.5 * s, 0, 23 * s], [-9 * s, 1 * s, 26 * s]];
    for (let i = 0; i < 4; i++) pal(p[i], p[i + 1], (2.1 - i * 0.4) * s, 'kora');
    pal(p[2], [8 * s, 1 * s, 20 * s], 0.9 * s, 'kora'); pal([8 * s, 1 * s, 20 * s], [11 * s, 1 * s, 18.5 * s], 0.7 * s, 'kora');
    for (const [x, z, m] of [[-9, 25, 'swiatlo'], [11, 18, 'krysztal'], [-3.4, 21, 'swiatlo']] as const) {
      pal([x * s, 1.4 * s, z * s], [x * s, 1.4 * s, (z - 3) * s], 0.35, 'zelazo');
      dodaj((a, b, c) => Math.hypot(a - x * s, b - 1.4 * s, (c - (z - 5) * s) * 0.8) - 1.9 * s, m, [x * s, 1.4 * s, (z - 5) * s], 3 * s);
    }
    podstawa.push({ x: 0, y: 0, rx: 3 * s, ry: 2.4 * s, h: 18 * s });
    lampa = [-9 * s, 1.4 * s, 20 * s];
    wys = 28 * s;
  } else if (typ === 'kociolek') {
    // Porzucony kocioł: miedziany brzuch, mosiężne obręcze, manometr, komin i rura w ziemię.
    const R = 7.5 * s, zs = 9 * s;
    for (const q of [-4.5, 4.5]) for (const y of [-3, 3]) pal([q * s, y * s, 0], [q * s, y * s, 4 * s], 1 * s, 'zelazo');
    dodaj((x, y, z) => Math.hypot(Math.max(0, Math.abs(x) - 5 * s), y, z - zs) - R * 0.86, 'miedz', [0, 0, zs], 13 * s);
    for (const q of [-4, 4]) dodaj((x, y, z) => Math.max(Math.hypot(y, z - zs) - R * 0.94, Math.abs(x - q * s) - 0.8 * s), 'mosiadz', [q * s, 0, zs], 9 * s);
    dodaj((x, y, z) => Math.max(Math.hypot(x, z - zs + 1 * s) - 2.7 * s, Math.abs(y - R * 0.86) - 0.9 * s), 'zelazo', [0, R * 0.86, zs], 4 * s);
    dodaj((x, y, z) => Math.max(Math.hypot(x, z - zs + 1 * s) - 1.5 * s, Math.abs(y - R * 0.86) - 1.3 * s), 'swiatlo', [0, R * 0.86, zs], 3 * s);
    pal([5 * s, 0, zs + 5 * s], [5 * s, 0, 25 * s], 1.7 * s, 'zelazo'); dodaj((x, y, z) => Math.max(Math.hypot(x - 5 * s, y) - 2.7 * s, Math.abs(z - 25 * s) - 1 * s), 'mosiadz', [5 * s, 0, 25 * s], 4 * s);
    pal([-4 * s, 1 * s, zs + 5 * s], [-4 * s, 1 * s, zs + 9 * s], 0.7 * s, 'mosiadz'); dodaj((x, y, z) => Math.max(Math.hypot(x + 4 * s, z - zs - 10 * s) - 2.4 * s, Math.abs(y - 1 * s) - 0.9 * s), 'trzon', [-4 * s, 1 * s, zs + 10 * s], 4 * s);
    pal([-11 * s, 0, zs], [-14 * s, 0, zs - 2 * s], 1.3 * s, 'mosiadz'); pal([-14 * s, 0, zs - 2 * s], [-14 * s, 0, -1], 1.3 * s, 'mosiadz');
    podstawa.push({ x: -1 * s, y: 0, rx: 13 * s, ry: 6 * s, h: 14 * s });
    lampa = [0, R, zs];
    wys = 28 * s;
  } else if (typ === 'zebatki') {
    // Wielkie zębatki na wpół w ziemi, jakby pod spodem coś jeszcze miało ruszyć.
    const kolo = (x: number, y: number, z: number, R: number, gr: number, m: Mat, przech: number, zb: number) =>
      dodaj((X, Y, Z) => { const dz = Z - z, dx = X - x, dy = Y - y - dz * przech, rr = Math.hypot(dx, dz), a = Math.atan2(dz, dx), ob = R + (Math.cos(a * zb) > 0.1 ? 1.5 * s : 0); return Math.max((rr - ob) * 0.7, Math.abs(dy) - gr, -Z - 1, Math.min(R * 0.68 - rr, Math.max(rr - R * 0.3, 0.9 * s - Math.abs(Math.sin(a * 2 + 0.5)) * rr)) > 0 && rr < R * 0.7 && rr > R * 0.3 && Math.abs(Math.sin(a * 2 + 0.5)) * rr > 1.3 * s ? 1 : -9) * 0.85; }, m, [x, y, z], R + 3 * s);
    kolo(-2 * s, -2 * s, 5 * s, 12 * s, 1.6 * s, 'mosiadz', -0.18, 12); kolo(11 * s, 3 * s, 3.5 * s, 8 * s, 1.6 * s, 'miedz', 0.1, 8);
    dodaj((x, y, z) => Math.max(Math.hypot(x + 2 * s, z - 5 * s) - 1.6 * s, Math.abs(y + 1 * s) - 2.8 * s), 'zelazo', [-2 * s, -1 * s, 5 * s], 5 * s);
    kamien(-13 * s, 3 * s, 3 * s, 2.4 * s, 2.4 * s); kamien(3 * s, 5 * s, 2.4 * s, 2 * s, 1.8 * s);
    podstawa.push({ x: -2 * s, y: -2 * s, rx: 13 * s, ry: 3.6 * s, h: 14 * s }, { x: 10 * s, y: 3 * s, rx: 8 * s, ry: 3 * s, h: 8 * s });
    dekor.push({ typ: 'paproc', p: [-8 * s, 4 * s, 0], n: 5 }, { typ: 'bluszcz', p: [-6 * s, 0, 15 * s], n: 8 }, { typ: 'bluszcz', p: [1 * s, 0, 16 * s], n: 6 });
    wys = 21 * s;
  } else if (typ === 'automat') {
    // Zardzewiały automat usiadł pod niebem i zasnął; jedno oko jeszcze się żarzy.
    skrzynka(0, -2 * s, 8 * s, 4.6 * s, 3.4 * s, 5 * s, 'miedz', 1.2);
    dodaj((x, y, z) => Math.max(Math.hypot(x, z - 8.4 * s) - 2.2 * s, Math.abs(y - 1.4 * s) - 0.7 * s), 'mosiadz', [0, 1.4 * s, 8.4 * s], 3 * s);
    skrzynka(0.8 * s, -1 * s, 17 * s, 3.8 * s, 3.2 * s, 3.3 * s, 'mosiadz', 1.1);
    for (const [q, m] of [[-1.6, 'zelazo'], [1.9, 'swiatlo']] as const) dodaj((x, y, z) => Math.max(Math.hypot(x - 0.8 * s - q * s, z - 17.4 * s) - 1.2 * s, Math.abs(y - 2.2 * s) - 0.7 * s), m, [0.8 * s + q * s, 2.2 * s, 17.4 * s], 3 * s);
    pal([0.8 * s, -1 * s, 20 * s], [2 * s, -1 * s, 24 * s], 0.5 * s, 'zelazo'); dodaj((x, y, z) => Math.hypot(x - 2 * s, y + 1 * s, z - 24.4 * s) - 1 * s, 'kapelusz', [2 * s, -1 * s, 24.4 * s], 2 * s);
    for (const q of [-1, 1]) { pal([q * 2.6 * s, 0, 3.6 * s], [q * 4 * s, 7 * s, 3 * s], 1.7 * s, 'miedz'); pal([q * 4 * s, 7 * s, 3 * s], [q * 4.4 * s, 9.4 * s, 1.8 * s], 2 * s, 'zelazo'); }
    pal([-5 * s, -1 * s, 11 * s], [-8 * s, 2 * s, 5 * s], 1.3 * s, 'zelazo'); pal([-8 * s, 2 * s, 5 * s], [-7 * s, 5 * s, 1.4 * s], 1.3 * s, 'miedz');
    pal([5 * s, -1 * s, 11 * s], [8 * s, 1 * s, 6 * s], 1.3 * s, 'zelazo'); pal([8 * s, 1 * s, 6 * s], [4 * s, 5.6 * s, 5 * s], 1.3 * s, 'miedz');
    podstawa.push({ x: 0, y: 1 * s, rx: 8 * s, ry: 7 * s, h: 16 * s });
    dekor.push({ typ: 'bluszcz', p: [-3 * s, 1.6 * s, 13 * s], n: 7 }, { typ: 'paproc', p: [-10 * s, 3 * s, 0], n: 5 }, { typ: 'paproc', p: [9 * s, 6 * s, 0], n: 4 });
    lampa = [2.7 * s, 2.5 * s, 17.4 * s];
    wys = 27 * s;
  } else if (typ === 'luneta') {
    // Mosiężna luneta na trójnogu, wycelowana w niebo.
    for (const [x, y] of [[-6, 3], [6, 3], [0, -6]]) pal([0, 0, 14 * s], [x * s, y * s, 0], 0.8 * s, 'drewno');
    dodaj((x, y, z) => Math.hypot(x, y, z - 14.5 * s) - 1.8 * s, 'zelazo', [0, 0, 14.5 * s], 3 * s);
    pal([-7 * s, 1 * s, 13 * s], [2 * s, 0, 17.5 * s], 1.6 * s, 'mosiadz'); pal([2 * s, 0, 17.5 * s], [10 * s, -1 * s, 21.5 * s], 2.4 * s, 'miedz');
    pal([10 * s, -1 * s, 21.5 * s], [11.6 * s, -1.2 * s, 22.3 * s], 3 * s, 'mosiadz');
    dodaj((x, y, z) => Math.hypot(x - 13.6 * s, y + 1.4 * s, z - 23.3 * s) - 2 * s, 'krysztal', [13.6 * s, -1.4 * s, 23.3 * s], 3 * s);
    podstawa.push({ x: 0, y: 0, rx: 5 * s, ry: 4 * s, h: 14 * s });
    wys = 28 * s;
  } else if (typ === 'wiatrak') {
    // Parowy wiatromierz: słup z rur, śmigło z miedzi, mosiężna strzałka.
    pal([0, 0, 0], [0, 0, 24 * s], 1.2 * s, 'zelazo');
    for (const z of [1, 9, 17]) dodaj((x, y, Z) => Math.max(Math.hypot(x, y) - 2.1 * s, Math.abs(Z - z * s) - 0.8 * s), 'mosiadz', [0, 0, z * s], 3 * s);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, X = Math.cos(a), Z = Math.sin(a); dodaj((x, y, z) => { const u = x * X + (z - 25 * s) * Z, w = -x * Z + (z - 25 * s) * X; return Math.max(Math.abs(w - 0.6) - (0.5 + Math.max(0, u) * 0.24), Math.abs(y - 3 * s - w * 0.25) - 0.7, u - 9 * s, -u); }, 'miedz', [X * 4.5 * s, 3 * s, 25 * s + Z * 4.5 * s], 7 * s); }
    dodaj((x, y, z) => Math.hypot(x, y - 3.4 * s, z - 25 * s) - 1.7 * s, 'mosiadz', [0, 3.4 * s, 25 * s], 3 * s);
    pal([0, 2 * s, 25 * s], [0, -6 * s, 25 * s], 0.8 * s, 'zelazo'); dodaj((x, y, z) => Math.max(Math.abs(x) - 0.7, Math.abs(z - 25 * s) - (-(y + 4 * s)) * 0.8, y + 4 * s, -y - 9 * s), 'mosiadz', [0, -6 * s, 25 * s], 6 * s);
    podstawa.push({ x: 0, y: 0, rx: 3 * s, ry: 2.6 * s, h: 24 * s });
    wys = 36 * s;
  } else {
    pal([0, 0, 0], [0, 0, 15 * s], 0.9 * s, 'drewno');
    skrzynka(0, 0, 15 * s, 4.6 * s, 3.8 * s, 0.6, 'sloje', 0.2);
    for (const [x, y] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) pal([x * s, y * s, 15 * s], [x * s, y * s, 20 * s], 0.5 * s, 'drewno');
    daszek(0, 0, 19.5 * s, 5.8 * s, 5 * s, 4 * s, 'dachowka');
    podstawa.push({ x: 0, y: 0, rx: 2.4 * s, ry: 2 * s, h: 18 * s });
    wys = 26 * s;
  }
  return { czesci: cz, lampa, drazenie, otwor, wys, zasieg: typ in SPRZETY ? zasiegBryly(typ) * s : zasiegBryly(typ) * s * 0.8, podstawa, dekor };
}

function model(typ: TypBryly, s: number, seed: number): Model {
  if (!jestWejsciem(typ)) return dekoracja(typ, s, seed);
  const r = rng(seed * 7919 + 13), cz: Czesc[] = [], podstawa: Model['podstawa'] = [], dekor: Model['dekor'] = [];
  let nr = 0, lampa: V | undefined;
  const dodaj = (d: Sdf, m: Mat, c: V, pr: number, glad = 0) => { cz.push({ d, m, nr: nr++, c, r: pr, glad }); };
  const kamien = (x: number, y: number, rx: number, ry: number, h: number, m: Mat = 'skala') => {
    dodaj(glaz(r, x, y, rx, ry, h), m, [x, y, h * 0.45], Math.max(rx, ry, h) * 1.35);
    if (rx > 5) podstawa.push({ x, y, rx: rx * 0.9, ry: ry * 0.9, h });
  };
  const rumosz = (ile: number, w: number, od: number, doo: number, m: Mat = 'skala') => {
    for (let i = 0; i < ile; i++) {
      const str = i % 2 ? 1 : -1, d = 1.4 + r() * r() * 3.6;
      kamien(str * (w + r() * 15 * s), od + r() * (doo - od), d * 1.2, d, d * (0.8 + r() * 0.5), m);
    }
  };
  const latarnia = (x: number, y: number, z: number, wys: number) => {
    lampa = [x, y, z + wys + 2.6];
    dodaj(kapsula([x, y, z], [x, y, z + wys], 0.8), 'zelazo', [x, y, z + wys / 2], wys);
    dodaj(pudlo(x, y, z + wys + 2.6, 2, 2, 2.6, 0.6), 'swiatlo', [x, y, z + wys + 2.6], 5);
    dodaj(pudlo(x, y, z + wys + 5.8, 2.5, 2.5, 0.9, 0.3), 'zelazo', [x, y, z + wys + 6], 5);
  };

  if (typ === 'jaskinia' || typ === 'kopalnia') {
    const kop = typ === 'kopalnia', a = (kop ? 11 : 12.5) * s, h = (kop ? 25 : 27) * s;
    // Masyw: niski u progu, coraz wyższy ku tyłowi; boki wysunięte do przodu obejmują wejście.
    const g = (x: number, y: number, rx: number, ry: number, hh: number) =>
      kamien((x + (r() - 0.5) * 3) * s, (y + (r() - 0.5) * 2) * s, rx * s * (0.92 + r() * 0.16), ry * s * (0.92 + r() * 0.16), hh * s * (0.9 + r() * 0.2));
    dodaj(kopiec(-22 * s, 50 * s, 30 * s, 31 * s, seed), 'trawa', [0, -22 * s, 8 * s], 56 * s, 1);
    podstawa.push({ x: 0, y: -27 * s, rx: 34 * s, ry: 18 * s, h: 24 * s });
    g(1, -7, 23, 9, 41);
    g(-20, -8, 11, 10, 31); g(21, -9, 12, 10, 27);
    g(-31, -7, 9, 8, 17); g(33, -8, 9, 8, 14);
    g(-9, -19, 14, 9, 40); g(14, -20, 13, 8, 34);
    g(-22, 3, 6.5, 5.5, 12); g(23, 2, 7, 5.5, 10);
    g(-41, -3, 5, 4, 6); g(41, -5, 5, 4, 6);
    g(-27, -27, 8, 6, 19); g(29, -26, 8, 6, 17);
    rumosz(18, a + 3, -1, 11 * s);
    const kr = seed % 5;
    // Krzywy, nieregularny otwór; korytarz opada w głąb i skręca.
    const drazenie: Sdf = (x, y, z) => {
      const t = Math.max(0, -y) / (30 * s), X = x - Math.sin(t * 2.4) * 5 * s * (kr % 2 ? 1 : -1);
      const zz = z + t * 9 * s, wal = kop ? 0 : (szum(x * 0.16 + seed, z * 0.16 + y * 0.1) - 0.5) * 5 * s;
      return Math.max(luk(X, zz, a * (1 - t * 0.2), h * (1 - t * 0.15)) + wal, y - 14 * s, -y - 21 * s);
    };
    if (kop) {
      // Drewniana obudowa sztolni: trzy ramy w głąb, stropnica, zastrzały, tory i wózek z rudą.
      for (let i = 0; i < 3; i++) {
        const y = (3 - i * 9) * s, z0 = -Math.max(0, -y) * 0.3, q = a - 1.5 * s;
        for (const str of [-1, 1]) dodaj(pudlo(str * q, y, z0 + h * 0.43, 2 * s, 2 * s, h * 0.45, 0.5), 'drewno', [str * q, y, h * 0.4], h * 0.6);
        dodaj(pudlo(0, y, z0 + h * 0.9, a + 4 * s, 2.3 * s, 2.3 * s, 0.5), 'drewno', [0, y, h * 0.9], a + 7 * s);
      }
      for (const str of [-1, 1]) dodaj(kapsula([str * (a - 2 * s), 3 * s, h * 0.6], [str * (a - 8 * s), 3 * s, h * 0.86], 1.2 * s), 'drewno', [str * (a - 5 * s), 3 * s, h * 0.7], 9 * s);
      for (let i = 0; i < 9; i++) { const y = (22 - i * 5) * s; dodaj(pudlo(0, y, y < 0 ? y * 0.3 : 0.3, 6.5 * s, 1.1, 0.7, 0.2), 'drewno', [0, y, 0], 8 * s); }
      for (const str of [-1, 1]) dodaj(kapsula([str * 4 * s, 25 * s, 1.5], [str * 4 * s, 0, 1.5], 0.7), 'zelazo', [str * 4 * s, 12 * s, 1], 15 * s);
      const wx = 23 * s, wy = 14 * s;
      dodaj((x, y, z) => { const k = Math.max(0, z - 4) * 0.22; return pudlo(wx, wy, 7.5, 7 + k, 4.6 + k, 4, 0.8)(x, y, z) * 0.9; }, 'zelazo', [wx, wy, 8], 11);
      for (const [ox, oy, q] of [[-3.5, 0, 3], [1, -1, 3.6], [4, 1, 2.8], [-0.5, 2, 2.6]]) dodaj(glaz(r, wx + ox, wy + oy, q, q, q), 'ruda', [wx + ox, wy + oy, 0], 0);
      for (const c of cz.slice(-4)) { const d = c.d; c.d = (x, y, z) => d(x, y, z - 11); c.c = [wx, wy, 13]; c.r = 9; }
      for (const ox of [-4.5, 4.5]) dodaj((x, y, z) => Math.max(Math.hypot(x - wx - ox, z - 2.6) - 2.6, Math.abs(y - wy - 5) - 0.8), 'mosiadz', [wx + ox, wy + 5, 2.6], 4);
      podstawa.push({ x: wx, y: wy, rx: 8, ry: 6, h: 14 });
      latarnia(-(a + 3 * s), 6 * s, 0, 14 * s);
    } else for (let i = 0; i < 4; i++) dekor.push({ typ: 'korzen', p: [(-8 + i * 5 + r() * 3) * s, 1, h * (0.92 - Math.abs(i - 1.5) * 0.04)], n: 4 + r() * 6 });
    for (let i = 0; i < 5; i++) dekor.push({ typ: 'paproc', p: [(i % 2 ? 1 : -1) * (a + 7 * s + r() * 24 * s), (3 + r() * 5) * s, 0], n: 5 + r() * 3 });
    return {
      czesci: cz, drazenie, otwor: (x, y) => y < 1 && drazenie(x, y, 0.2) < 0.4, wys: 52 * s, zasieg: 58 * s, podstawa, dekor, lampa,
    };
  }

  if (typ === 'krypta') {
    // Trawiasty kopiec, w nim kamienny portal; schody zapadają się między murkami oporowymi.
    const a = 11 * s, h = 26 * s, Kx = 40 * s, Ky = 28 * s, Kh = 33 * s, cy = -20 * s;
    dodaj(kopiec(cy, Kx, Ky, Kh, seed), 'trawa', [0, cy, 5 * s], 44 * s, 1);
    podstawa.push({ x: -17 * s, y: -17 * s, rx: 15 * s, ry: 15 * s, h: 14 * s }, { x: 17 * s, y: -17 * s, rx: 15 * s, ry: 15 * s, h: 14 * s }, { x: 0, y: -25 * s, rx: 22 * s, ry: 17 * s, h: 24 * s });
    // Portal: ciosy, łuk z klinów, gzyms.
    const czolo: Sdf = (x, y, z) => Math.max(pudlo(0, -5 * s, 15 * s, a + 5.5 * s, 3.5 * s, 16.5 * s, 0.6)(x, y, z), -luk(x, z, a, h));
    dodaj(czolo, 'mur', [0, -5 * s, 14 * s], 24 * s);
    dodaj((x, y, z) => Math.max(Math.abs(luk(x, z, a + 1.6 * s, h + 1.6 * s)) - 1.7 * s, Math.abs(y + 3.2 * s) - 2.6 * s, 3 - z), 'jasny', [0, -3 * s, 14 * s], 22 * s);
    dodaj(pudlo(0, -3.6 * s, 32.5 * s, a + 7 * s, 2.7 * s, 1.5 * s, 0.4), 'mur', [0, -4 * s, 32.5 * s], a + 11 * s);
    dodaj(pudlo(0, -2 * s, h + 2.4 * s, 2.2 * s, 2.2 * s, 3 * s, 0.4), 'jasny', [0, -2 * s, h + 2 * s], 6 * s);
    for (const str of [-1, 1]) {
      // Murki oporowe schodzą ku przodowi i trzymają ziemię kopca.
      const mx = str * (a + 3.6 * s);
      dodaj((x, y, z) => Math.max(pudlo(mx, 4 * s, 2 * s, 2.4 * s, 9 * s, 12 * s, 0.5)(x, y, z), (z - (11 * s - (y + 5 * s) * 0.55)) * 0.8), 'mur', [mx, 4 * s, 5 * s], 17 * s);
      podstawa.push({ x: mx, y: 3 * s, rx: 2.6 * s, ry: 9 * s, h: 8 * s });
      // Skrzydło kraty odchylone na murek.
      for (let i = 0; i < 4; i++) { const y = (0.5 + i * 2.4) * s, bx = str * (a - 0.4 * s); dodaj(kapsula([bx, y, -2], [bx, y, h * (0.5 - i * 0.03)], 0.5), 'zelazo', [bx, y, h * 0.22], h * 0.34); }
      dodaj(kapsula([str * (a - 0.4 * s), 0.5 * s, h * 0.42], [str * (a - 0.4 * s), 7.7 * s, h * 0.4], 0.6), 'zelazo', [str * a, 4 * s, h * 0.4], 5 * s);
    }
    latarnia(-(a + 3.6 * s), 10.5 * s, 3 * s, 5 * s);
    schody(dodaj, a, 11 * s, 9, 1 * s, 3.7 * s);
    rumosz(8, a + 7 * s, 6 * s, 13 * s, 'mur');
    for (let i = 0; i < 6; i++) dekor.push({ typ: 'bluszcz', p: [(i % 2 ? 1 : -1) * (a - 1 * s + r() * 6 * s), -1 * s, 31 * s], n: 6 + r() * 12 });
    for (const str of [-1, 1]) dekor.push({ typ: 'paproc', p: [str * (a + 9 * s), 9 * s, 0], n: 6 });
    const wGlab: Sdf = (x, y) => Math.max(Math.abs(x) - a, y - 11.5 * s, -y - 22 * s);
    return {
      czesci: cz, drazenie: (x, y, z) => Math.max(luk(x, z + Math.max(0, -y) * 0.5, a, h), y - 12 * s, -y - 17 * s), otwor: (x, y) => wGlab(x, y, 0) < 0,
      wys: 42 * s, zasieg: 50 * s, podstawa, dekor, lampa,
    };
  }

  // Katakumby przy świątyni: jasna „szyja” – kamienny przedsionek z łukiem, dach z łupka opada w ziemię ku tyłowi.
  const a = 10 * s, h = 25 * s, W = a + 5.5 * s, dl = 32 * s;
  const dach = (x: number, y: number) => 37 * s - Math.abs(x) * 0.5 - Math.max(0, -y - 6 * s) * 0.92;
  dodaj((x, y, z) => Math.max(Math.abs(x) - W, y + 1 * s, -y - dl, (z - dach(x, y) + 2.2 * s) * 0.72, -luk(x, z, a, h) * (y > -20 * s ? 1 : -1) - (y > -20 * s ? 0 : 99)), 'jasny', [0, -14 * s, 12 * s], 34 * s);
  dodaj((x, y, z) => Math.max(Math.abs(x) - W - 1.8 * s, y - 0.4 * s, -y - dl - 1 * s, Math.abs(z - dach(x, y)) * 0.72 - 1.5 * s), 'dachowka', [0, -14 * s, 16 * s], 36 * s);
  dodaj((x, y, z) => Math.max(Math.abs(luk(x, z, a + 1.5 * s, h + 1.5 * s)) - 1.6 * s, Math.abs(y + 0.4 * s) - 2 * s, 1 - z), 'mur', [0, 0, 13 * s], 21 * s);
  dodaj(pudlo(0, 1 * s, h + 2 * s, 2 * s, 1.8 * s, 2.8 * s, 0.4), 'mosiadz', [0, 1 * s, h + 2 * s], 6 * s);
  podstawa.push({ x: 0, y: -12 * s, rx: W * 1.05, ry: 11 * s, h: 24 * s }, { x: 0, y: -23 * s, rx: W, ry: 8 * s, h: 12 * s });
  for (const str of [-1, 1]) {
    const mx = str * (a + 2.4 * s);
    dodaj(pudlo(mx, 6 * s, 2.6 * s, 2 * s, 7 * s, 3.8 * s, 0.5), 'jasny', [mx, 6 * s, 2 * s], 10 * s);
    dodaj(pudlo(mx, 6 * s, 6.8 * s, 2.7 * s, 7.6 * s, 0.9 * s, 0.4), 'mur', [mx, 6 * s, 7 * s], 10 * s);
    podstawa.push({ x: mx, y: 6 * s, rx: 2.6 * s, ry: 7.4 * s, h: 7 * s });
  }
  // Mosiężny wywietrznik i kinkiet: katakumby oddychają.
  dodaj(kapsula([W + 3.5 * s, -9 * s, 0], [W + 3.5 * s, -9 * s, 17 * s], 1.7 * s), 'mosiadz', [W + 3.5 * s, -9 * s, 8 * s], 12 * s);
  dodaj(kapsula([W + 3.5 * s, -9 * s, 17 * s], [W + 3.5 * s, -4.5 * s, 17 * s], 2.3 * s), 'mosiadz', [W + 3.5 * s, -7 * s, 17 * s], 6 * s);
  latarnia(-(a + 2.4 * s), 11 * s, 7 * s, 3 * s);
  schody(dodaj, a, 12 * s, 9, 1 * s, 3.7 * s);
  rumosz(6, a + 6 * s, 2 * s, 13 * s, 'jasny');
  for (let i = 0; i < 7; i++) dekor.push({ typ: 'bluszcz', p: [-(a - 1 * s + r() * 6 * s), 0.8 * s, (27 + r() * 3) * s], n: 6 + r() * 12 });
  dekor.push({ typ: 'paproc', p: [-(W + 5 * s), 2 * s, 0], n: 6 }, { typ: 'paproc', p: [W + 4 * s, 7 * s, 0], n: 5 });
  return {
    czesci: cz, drazenie: undefined, otwor: (x, y) => Math.abs(x) < a && y < 12.5 * s && y > -20 * s, wys: 42 * s, zasieg: 42 * s, podstawa, dekor, lampa,
  };
}

/** Kamienne schody w dół ku tyłowi, od y = `od`; `n` stopni po `gl` w głąb i `wys` w dół. */
function schody(dodaj: (d: Sdf, m: Mat, c: V, pr: number, glad?: number) => void, a: number, od: number, n: number, wys: number, gl: number) {
  for (let i = 0; i < n; i++) {
    const y = od - gl * (i + 0.5), z = -wys * (i + 0.6);
    dodaj(pudlo(0, y - gl, z - 6, a, gl * 1.5, 6, 0.2), 'stopien', [0, y - gl, z - 6], a + 10);
  }
}

// ---------------------------------------------------------------- rysowanie

const modele = new Map<string, Model>();
function modelDla(w: Pick<WejscieMapy, 'typ' | 'skala' | 'seed'>) {
  const k = `${w.typ}|${w.skala}|${w.seed % 12}`;
  let m = modele.get(k);
  if (!m) { m = model(w.typ, w.skala, w.seed % 12 + 1); modele.set(k, m); if (modele.size > 160) modele.delete(modele.keys().next().value!); }
  return m;
}

/** Podstawy bryły w jej własnym układzie (cień i kontakt z ziemią). */
export const podstawyBryly = (w: Pick<WejscieMapy, 'typ' | 'skala' | 'seed'>) => modelDla(w).podstawa;

/** Ile px świata dookoła progu może zająć wejście (ziemia z zapasem na cień). */
export const zasiegWejscia = (w: Pick<WejscieMapy, 'typ' | 'skala'>) => Math.ceil((jestWejsciem(w.typ) ? { jaskinia: 78, kopalnia: 78, krypta: 66, podziemia: 58 }[w.typ] : zasiegBryly(w.typ)) * w.skala);

export interface RysunekWejscia { px: Uint32Array; w: number; h: number; /** Próg w obrazku. */ ox: number; oy: number; /** O ile px świata podstawa sięga na ekranie poniżej progu (kolejność rysowania). */ dol: number; /** Latarnia względem progu (px świata na ekranie). */ lampa?: [number, number] }

/**
 * Stojąca bryła wejścia. `cwierc` = obrót kamery (ćwiartki): model obraca się razem z mapą, światło zostaje na ekranie.
 * `ziemia` = gotowa ziemia pod wejściem w układzie mapy, `snieg` 0..1.
 */
export function rysujWejscie(w: WejscieMapy, ziemia: Podloze | null, cwierc = 0, snieg = 0): RysunekWejscia {
  const m = modelDla(w), kat = w.kat + (cwierc * Math.PI) / 2, c = Math.cos(kat), s = Math.sin(kat), c0 = Math.cos(w.kat), s0 = Math.sin(w.kat);
  const R = Math.ceil(m.zasieg), wys = Math.ceil(m.wys);
  const W = 2 * R + Math.ceil(wys * SKOS) + 4, H = Math.ceil(R * 1.95) + wys + 4, ox = R + Math.ceil(wys * SKOS) + 2, oy = H - Math.ceil(R * (cwierc & 3 ? 1.05 : 0.7)) - 2;
  // Ekran (X, Y na ziemi) → układ wejścia.
  const lx = (X: number, Y: number) => X * c + Y * s, ly = (X: number, Y: number) => -X * s + Y * c;
  let ost = -1;
  const pole = (x: number, y: number, z: number) => {
    let d = 1e9;
    for (let i = 0; i < m.czesci.length; i++) {
      const q = m.czesci[i];
      const od = Math.hypot(x - q.c[0], y - q.c[1], z - q.c[2]) - q.r;
      if (od > d || (od > 6 && od > 0 && od < d && (d = Math.min(d, od + 1.5), true))) continue;
      let v = q.d(x, y, z);
      if (v >= d) continue;
      if (m.drazenie && (q.m === 'skala' || q.m === 'trawa')) v = Math.max(v, -m.drazenie(x, y, z) * 0.8);
      if (v < d) { d = v; ost = i; }
    }
    return d;
  };
  const px = new Uint32Array(W * H), kto = new Int16Array(W * H).fill(-1), gl = new Float32Array(W * H).fill(-1e9), wz = new Float32Array(W * H);
  const trawaW = (x: number, y: number) => {
    // Układ wejścia → mapa (bez obrotu kamery): ten sam piksel ziemi, na którym stoi kopiec.
    const X = Math.round(w.x + x * c0 - y * s0), Y = Math.round(w.y + x * s0 + y * c0);
    if (ziemia) {
      const i = X - ziemia.x0, j = Y - ziemia.y0;
      if (i >= 0 && j >= 0 && i < ziemia.w && j < ziemia.h) return ziemia.px[j * ziemia.w + i];
    }
    return kolorPodloza('trawa', X, Y);
  };
  const DN = Math.hypot(SKOS, 1, 1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const sx = i - ox + 0.5, sy = j - oy + 0.5;
    // Promień od góry w dół: z maleje, punkt ziemi wędruje na północny zachód.
    let z = wys, traf = false, x = 0, y = 0;
    const zmin = jestWejsciem(w.typ) ? -26 * w.skala : jestNora(w.typ) ? -12 : -0.5;
    for (let k = 0; k < 90; k++) {
      const X = sx + SKOS * z, Y = sy + z;
      x = lx(X, Y); y = ly(X, Y);
      if (z < 0 && !m.otwor(x, y)) {
        // Pod ziemią widać tylko to, co w otworze: linia wzroku musiała przejść przez niego na poziomie gruntu.
        const X0 = sx, Y0 = sy;
        if (!m.otwor(lx(X0, Y0), ly(X0, Y0))) break;
      }
      const d = pole(x, y, z);
      if (d < 0.12) { traf = true; break; }
      z -= Math.max(0.25, d / DN);
      if (z < zmin) break;
    }
    if (z < 0 && !m.otwor(lx(sx, sy), ly(sx, sy))) traf = false;
    const n = j * W + i;
    if (!traf) {
      if (z < 0 && m.otwor(lx(sx, sy), ly(sx, sy))) { px[n] = hex('#0a090e'); kto[n] = 999; gl[n] = zmin; wz[n] = zmin; }
      continue;
    }
    const cc = m.czesci[ost], q = ost;
    const e = cc.glad ? 1.4 : 0.35;
    let nx = pole(x + e, y, z) - pole(x - e, y, z), ny = pole(x, y + e, z) - pole(x, y - e, z), nz = pole(x, y, z + e) - pole(x, y, z - e);
    const dl = Math.hypot(nx, ny, nz) || 1; nx /= dl; ny /= dl; nz /= dl;
    // Normalna na ekran (światło stoi względem patrzącego).
    const ex = nx * c - ny * s, ey = nx * s + ny * c;
    const wsp = ex * L[0] + ey * L[1] + nz * L[2];
    // Zagłębienia: im bliżej inne powierzchnie nad tą, tym ciemniej.
    let ao = 0;
    for (const t of [2, 5, 9]) ao += Math.max(0, t - Math.max(0, pole(x + nx * t, y + ny * t, z + nz * t + 0.3)) / (cc.glad ? 0.6 : 1)) / t;
    ao /= 3;
    // Cień rzucany przez resztę bryły.
    let cien = 0;
    const Lx = L[0] * c + L[1] * s, Ly = -L[0] * s + L[1] * c;
    for (let t = 2.5, k = 0; k < 9 && t < 34; k++) { const d = pole(x + Lx * t + nx * 0.8, y + Ly * t + ny * 0.8, z + L[2] * t + nz * 0.8); if (d < 0.25) { cien = 1; break; } t += Math.max(1.2, d); }
    let v = 0.34 + 0.62 * Math.max(-0.35, wsp) - ao * 0.42 - cien * 0.17;
    // W głąb korytarza ciemność gęstnieje.
    const wGlab = m.drazenie || w.typ === 'podziemia' ? Math.max(0, -y - (w.typ === 'krypta' ? 3 : w.typ === 'podziemia' ? 1 : 2) * w.skala) : 0;
    const wSrodku = wGlab > 0 && (w.typ === 'podziemia' ? cc.m !== 'dachowka' && Math.abs(x) < 10.2 * w.skala && z < 24.5 * w.skala : m.drazenie!(x, y, z) < (cc.m === 'stopien' ? 14 : 1.6));
    if (wSrodku) v = v * Math.max(0, 1 - wGlab / ((w.typ === 'jaskinia' ? 12 : jestNora(w.typ) ? 7 : 17) * w.skala)) - wGlab * 0.008;
    if (z < 0) v += z * 0.018;
    const wx = Math.round(w.x + x), wy = Math.round(w.y + y), zz = Math.round(z);
    px[n] = kolor(cc.m, v, nz, x, y, z, wx, wy, zz, q, wSrodku, cien, () => trawaW(x, y), snieg);
    if (wSrodku) px[n] = mieszaj(px[n], hex('#08070c'), Math.min(0.96, wGlab / ((w.typ === 'jaskinia' ? 13 : jestNora(w.typ) ? 8 : 19) * w.skala)));
    kto[n] = cc.m === 'trawa' ? 500 : q; gl[n] = y * c + x * s + z; wz[n] = z;
  }
  // Tusz: sylwetka tylko tam, gdzie bryła odstaje od ziemi (przy podstawie wtapia się w teren), i krawędzie zasłaniania.
  const wynik = px.slice();
  const sas = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = j * W + i;
    if (!px[n]) continue;
    for (const [a, b] of sas) {
      const x = i + a, y = j + b, k = y * W + x;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (!px[k]) {
        if (wz[n] > (kto[n] === 500 ? 9 : 3.2)) wynik[n] = mieszaj(px[n], OBRYS, kto[n] === 500 ? 0.24 : 0.72);
      } else if (kto[k] !== kto[n] && gl[k] > gl[n] + 3 && wz[n] > -3) wynik[n] = mieszaj(wynik[n], OBRYS, 0.42);
    }
  }
  const obraz: Obraz = { w: W, h: H, px: wynik };
  dekoruj(obraz, m, c, s, ox, oy, gl, w.seed, trawaW, snieg);
  // Przycięcie do rysunku, próg zostaje na pełnym pikselu.
  let ax = W, ay = H, bx = 0, by = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (wynik[j * W + i]) { ax = Math.min(ax, i); ay = Math.min(ay, j); bx = Math.max(bx, i); by = Math.max(by, j); }
  ax = Math.min(ax, ox); ay = Math.min(ay, oy); bx = Math.max(bx, ox); by = Math.max(by, oy);
  const w2 = bx - ax + 1, h2 = by - ay + 1, out = new Uint32Array(w2 * h2);
  for (let j = 0; j < h2; j++) out.set(wynik.subarray((ay + j) * W + ax, (ay + j) * W + ax + w2), j * w2);
  let dol = -99;
  for (const p of m.podstawa) if (p.h > 6) dol = Math.max(dol, p.x * s + p.y * c + Math.hypot(p.rx * s, p.ry * c) * 0.6);
  const lm = m.lampa && [m.lampa[0] * c - m.lampa[1] * s - SKOS * m.lampa[2], m.lampa[0] * s + m.lampa[1] * c - m.lampa[2]] as [number, number];
  return { px: out, w: w2, h: h2, ox: ox - ax, oy: oy - ay, lampa: lm, dol: jestWejsciem(w.typ) ? Math.max(-2, cwierc ? dol : Math.min(dol, -2)) : jestNora(w.typ) ? -2 : Math.max(0, dol) };
}

function kolor(m: Mat, v: number, nz: number, x: number, y: number, z: number, wx: number, wy: number, zz: number, nr: number, wSrodku: boolean, cien: number, trawa: () => number, snieg: number): number {
  const zSniegiem = (c: number) => {
    if (!snieg || wSrodku || z < 0.5 || nz < 0.45) return c;
    const p = snieg * 1.25 + (nz - 0.8) * 0.8 - 0.1;
    return szum(wx * 0.21, wy * 0.21) * 0.7 + hash(wx, wy, 88) * 0.2 < p ? mieszaj(hex('#8fa2c0'), hex('#f3f6fb'), Math.max(0, Math.min(1, v * 1.35 - 0.12))) : c;
  };
  if (m === 'trawa') {
    if (wSrodku) return mieszaj(hex('#0c0a0d'), hex('#4a3626'), Math.max(0, v));
    // Płaska ziemia ma współczynnik 1, więc brzeg kopca przechodzi w trawnik bez szwu; stok ku światłu jaśniejszy.
    const k = 0.34 + 0.62 * L[2], q = v / k, t = trawa();
    if (nz < 0.42 && z > 3) return mieszaj(hex('#4d3826'), hex('#7a5a3a'), Math.max(0, Math.min(1, v * 1.5 - 0.1 + (hash(wx, zz, 5) - 0.5) * 0.4)));
    const [r, g, b] = skladowe(t);
    const st = Math.round(Math.max(-3, Math.min(3, (q - 1) * 8 + (bayer(wx, wy) - 0.5) * 0.5))) / 8;
    const c = st >= 0 ? rgb(r + (232 - r) * st * 0.7, g + (232 - g) * st * 0.6, b + (150 - b) * st * 0.45) : rgb(r * (1 + st * 1.05), g * (1 + st * 0.95), b * (1 + st * 0.6) + 8 * -st);
    return c;
  }
  if (m === 'swiatlo') return RAMPY.swiatlo[Math.max(2, Math.min(5, Math.round(2.6 + v * 3)))];
  if (m === 'krysztal' || m === 'runa') v = 0.36 + v * 0.52; // świecą własnym światłem
  const R = RAMPY[m];
  let t = v * 5.9 - 0.1;
  if (m === 'skala') {
    // Warstwy skalne, spękania i pojedyncze ziarna.
    const w = z * 0.42 + szum(x * 0.09 + nr * 3, y * 0.09) * 3.2;
    if (nz < 0.7 && w - Math.floor(w) < 0.2) t -= 0.75;
    const p = Math.abs(szum(x * 0.13 + nr * 5, (y + z) * 0.13) - 0.5);
    if (p < 0.022) t -= 1.1;
    t += (hash(Math.round(x), Math.round(y) * 7 + zz, nr) - 0.5) * 0.45;
    if (!wSrodku && z > 2 && nz > 0.55 && szum(x * 0.11 + 9, y * 0.11 + nr) > 0.47 + (0.95 - nz) * 0.5) {
      // Na półkach darń w kolorze okolicy, na stokach mech.
      if (nz > 0.72) { const [r, g, b] = skladowe(trawa()), k = Math.max(0.55, Math.min(0.97, 0.38 + v * 0.68)); return zSniegiem(mieszaj(rgb(r * k, g * k, b * k), MECH[2], 0.22)); }
      return zSniegiem(MECH[Math.max(0, Math.min(3, Math.round(t - 1.2)))]);
    }
  } else if (m === 'mur' || m === 'jasny') {
    const rz = Math.floor((z + 60) / 4), wzd = (Math.abs(nz) > 0.7 ? x + y : x * 1.0 + y) + (rz % 2) * 3.5 + 200;
    if (nz < 0.7 && ((z + 60) % 4 < 0.9 || wzd % 7 < 0.9)) t -= 1.05;
    t += (hash(Math.floor(wzd / 7), rz, nr) - 0.5) * 0.75;
    if (!wSrodku && z < 6 && szum(x * 0.2, z * 0.3 + y * 0.2) > 0.6) return zSniegiem(MECH[Math.max(0, Math.min(3, Math.round(t - 1)))]);
    if (nz > 0.7 && szum(x * 0.18 + 4, y * 0.18) > 0.6) return zSniegiem(MECH[Math.max(1, Math.min(3, Math.round(t - 1.4)))]);
  } else if (m === 'dachowka') {
    const rz = Math.floor((-y + 100) / 3.4);
    if ((-y + 100) % 3.4 < 0.8) t -= 1.1;
    else if ((x + (rz % 2) * 2.5 + 100) % 5 < 0.8) t -= 0.7;
    t += (hash(rz, Math.floor((x + (rz % 2) * 2.5 + 100) / 5), 3) - 0.5) * 0.9;
    if (szum(x * 0.14 + 2, y * 0.14) > 0.56) return zSniegiem(MECH[Math.max(0, Math.min(3, Math.round(t - 0.9)))]);
  } else if (m === 'kapelusz') {
    // Białe kropki muchomora, od spodu blaszki.
    if (nz < -0.1) return RAMPY.trzon[Math.max(1, Math.min(4, Math.round(t)))];
    if (nz > 0.1) { const w = (y - z) * 0.21 + 40.3, rz = Math.round(w), u = (x - z * SKOS) * 0.21 + nr * 0.37 + (rz % 2) * 0.5; if (Math.hypot(u - Math.round(u), w - rz) < 0.3) return zSniegiem(RAMPY.trzon[Math.max(2, Math.min(5, Math.round(t + 1.4)))]); }
  } else if (m === 'miedz') {
    // Rdza i zielona śniedź.
    if (szum(x * 0.22 + nr, (y + z) * 0.22) > 0.63) return zSniegiem(mieszaj(R[Math.max(0, Math.min(5, Math.round(t)))], hex('#5f9a86'), 0.62));
    t += (hash(Math.round(x), zz, nr) - 0.5) * 0.7;
  } else if (m === 'krysztal') {
    t += (hash(Math.round(x * 0.5), Math.round(z * 0.3), nr) - 0.5) * 0.5;
  } else if (m === 'ziemia') {
    if (z < 0) t = 1.4 + z * 0.22;
    t += (hash(Math.round(x), Math.round(y) * 5 + zz, nr) - 0.5) * 1.1;
  } else if (m === 'sloma') {
    t += (hash(Math.round(x * 1.3), Math.floor(z / 3), nr) - 0.5) * 1.5 + 0.2;
  } else if (m === 'kora') {
    if (hash(Math.round((x + y) * 0.9), Math.floor(z / 4), nr) < 0.3) t -= 0.9;
    if (nz > 0.45 && szum(x * 0.16 + 5, y * 0.16 + nr) > 0.5) return zSniegiem(MECH[Math.max(0, Math.min(3, Math.round(t - 0.8)))]);
  } else if (m === 'sloje') {
    if (nz > 0.7 || Math.abs(nz) < 0.3) { const kr = Math.hypot(x, y) * 1.2 + z * 0.4; if (kr - Math.floor(kr / 2) * 2 < 0.7) t -= 0.7; }
  } else if (m === 'plotno' || m === 'wiosko') {
    if (szum(x * 0.3 + nr, z * 0.3) > 0.62) t -= 0.7;
  } else if (m === 'drewno') {
    if (hash(Math.round(x * 1.0) + nr * 9, Math.floor((z + y) / 5), 6) < 0.3) t -= 0.6;
  } else if (m === 'stopien') {
    // Jasny nosek na krawędzi każdego stopnia, ciemna szpara pod następnym.
    t += (hash(Math.round(x / 3), nr, 4) - 0.5) * 0.5 + (nz > 0.7 ? 0.35 : 1.1);
  } else if (m === 'granit' || m === 'marmur' || m === 'piaskowiec' || m === 'lastryko') {
    // Ziarno, żyłki, pęknięcie co któryś kamień i zielony nalot od ziemi oraz na wierzchu.
    t += (hash(Math.round(x), Math.round(y) * 5 + zz, nr) - 0.5) * (m === 'lastryko' ? 1.3 : m === 'marmur' ? 0.35 : 0.8) + (nz < 0.5 ? 0.95 : -0.35);
    if (m === 'marmur' && Math.abs(szum(x * 0.12 + 3, (y + z) * 0.17) - 0.5) < 0.03) t -= 0.8;
    if (z > 1 && Math.abs(szum(x * 0.1 + 7, (y + z) * 0.08 + nr) - 0.47) < 0.012) t -= 1.7;
    const nalot = szum(x * 0.2 + 4, (y + z) * 0.16 + nr);
    if ((z < 3.5 && nz < 0.7 && nalot > 0.53) || (nz > 0.6 && nalot > 0.64)) return zSniegiem(mieszaj(MECH[Math.max(0, Math.min(3, Math.round(t - 1)))], R[Math.max(0, Math.min(5, Math.round(t)))], 0.3));
  } else if (m === 'plakat') {
    // Plakaty oklejone dookoła: prostokąty w kilku barwach, na nich ciemne wiersze.
    const kol = Math.floor(((Math.atan2(y, x) + 9.6) / 6.283) * 7), rz = Math.floor((z - 3) / 8), u = (((Math.atan2(y, x) + 9.6) / 6.283) * 7) % 1, w = ((z - 3) / 8) % 1;
    const h = hash(kol, rz, 71);
    if (u > 0.08 && w > 0.1 && h < 0.8) {
      const B = h < 0.2 ? RAMPY.dyniowy : h < 0.38 ? RAMPY.wiosko : h < 0.54 ? RAMPY.lisc : h < 0.66 ? RAMPY.plotno : R;
      const pismo = w > 0.55 ? hash(kol * 7, Math.floor(z), 5) < 0.4 : Math.floor(z) % 2 === 0 && u > 0.2 && u < 0.85;
      return zSniegiem(B[Math.max(0, Math.min(5, Math.round(t - (pismo ? 1.5 : 0))))]);
    }
    t -= 0.6;
  } else if (m === 'szklo') {
    // Odbicie nieba: jasne ukośne pasy.
    if (nz > 0.4) { const b = (((x + y * 1.6) % 11) + 11) % 11; t += b < 1.6 ? 0.9 : b < 4 ? -0.4 : -1.5; }
  }
  void cien;
  return zSniegiem(R[Math.max(0, Math.min(5, Math.round(t)))]);
}

/** Paprocie u podnóża, bluszcz na portalu i korzenie nad otworem: pojedyncze piksele w kolorach okolicy. */
function dekoruj(o: Obraz, m: Model, c: number, s: number, ox: number, oy: number, gl: Float32Array, seed: number, trawa: (x: number, y: number) => number, snieg: number) {
  const r = rng(seed + 77);
  const pkt = (X: number, Y: number, k: number, g: number) => {
    const i = Math.round(X), j = Math.round(Y);
    if (i < 0 || j < 0 || i >= o.w || j >= o.h) return;
    const n = j * o.w + i;
    if (gl[n] > g + 4) return; // coś stoi bliżej
    o.px[n] = k;
  };
  for (const d of m.dekor) {
    const X = d.p[0] * c - d.p[1] * s, Y = d.p[0] * s + d.p[1] * c, sx = ox + X - SKOS * d.p[2], sy = oy + Y - d.p[2], g = Y + d.p[2];
    if (d.typ === 'paproc') {
      const baza = trawa(d.p[0], d.p[1]), zimno = snieg > 0.5;
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI * (0.2 + 0.6 * (k / 8)), dl = d.n * (0.8 + r() * 0.5);
        for (let t = 0; t <= dl; t += 0.6) {
          const u = t / dl, x = sx + Math.cos(a) * t, y = sy + Math.sin(a) * t + u * u * dl * 0.3;
          const kol = zimno ? mieszaj(baza, hex('#7a6a4a'), 0.6) : mieszaj(baza, k % 3 ? MECH[u > 0.5 ? 3 : 1] : MECH[2], 0.6);
          pkt(x, y, k % 4 === 0 ? mieszaj(kol, OBRYS, 0.25) : kol, g + 6);
        }
      }
    } else {
      // Bluszcz i korzenie zwisają w dół ściany.
      let x = sx, bl = d.typ === 'bluszcz';
      for (let t = 0; t < d.n; t++) {
        x += (r() - 0.5) * 1.3;
        const y = sy + t;
        if (bl) {
          pkt(x, y, MECH[r() < 0.5 ? 1 : 2], g); if (r() < 0.65) pkt(x + (r() < 0.5 ? 1 : -1), y, MECH[r() < 0.4 ? 3 : 0], g); if (r() < 0.25) pkt(x + 1, y + 1, MECH[3], g);
        } else pkt(x, y, t > d.n * 0.6 ? hex('#5a4030') : hex('#7a5a3e'), g + 8);
      }
    }
  }
}

// ---------------------------------------------------------------- ziemia w kawałku mapy

/** Na bruku i płytach nie ma wydeptanej ziemi: wejście stoi wprost w posadzce. */
const TWARDE = new Set(['bruk', 'chodnik', 'plac', 'droga', 'parking', 'peron', 'targ', 'tory', 'trakt', 'woda']);
const GLEBA = P('#5b4430', '#6d533a', '#806548', '#94785a');

/**
 * Teren wokół wejścia prosto w kawałku mapy: cień bryły w tę samą stronę co cienie domów, przydeptana ziemia i ścieżka
 * przed progiem, rumosz u podnóża. Współrzędne świata, więc sąsiednie kawałki łączą się bez szwu.
 */
export function malujTerenWejscia(o: Obraz, X0: number, Y0: number, w: WejscieMapy, slonce: { dl: number; sila: number } = { dl: 1, sila: 1 }, rodzajW?: (x: number, y: number) => string | null) {
  const R = zasiegWejscia(w), m = modelDla(w), sk = w.skala, c = Math.cos(w.kat), s = Math.sin(w.kat);
  const dalej = Math.ceil(60 * slonce.dl);
  if (w.x + R + dalej < X0 || w.x - R > X0 + o.w || w.y + R + dalej < Y0 || w.y - R > Y0 + o.h) return;
  const wejscie = jestWejsciem(w.typ), kamienne = w.typ === 'krypta' || w.typ === 'podziemia', szer = (w.typ === 'jaskinia' ? 15 : 12) * sk;
  const cegla = RAMPY[w.typ === 'podziemia' ? 'jasny' : w.typ === 'krypta' ? 'mur' : w.typ === 'stog' || w.typ === 'strach' || w.typ === 'karmnik' ? 'sloma' : w.typ === 'drwa' || w.typ === 'pniak' ? 'sloje' : 'skala'];
  // Odległość od najbliższej podstawy (0 = pod bryłą), w px.
  const odBryly = (x: number, y: number) => {
    let d = 1e9;
    for (const p of m.podstawa) { const q = Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry); d = Math.min(d, (q - 1) * Math.min(p.rx, p.ry)); }
    return d;
  };
  const wCieniu = (x: number, y: number) => {
    // Punkt mapy względem progu; elipsy podstawy przesunięte na południowy wschód proporcjonalnie do wysokości.
    for (const p of m.podstawa) {
      const px = p.x * c - p.y * s, py = p.x * s + p.y * c, dl = p.h * 0.95 * slonce.dl;
      for (let k = 0; k <= dl; k += 2) {
        const dx = x - px - k, dy = y - py - k * 0.5, u = dx * c + dy * s, v = -dx * s + dy * c, zw = 1 - 0.45 * (k / dl);
        if ((u / (p.rx * zw)) ** 2 + (v / (p.ry * zw)) ** 2 < 1) return true;
      }
    }
    return false;
  };
  for (let j = Math.max(0, w.y - R - Y0); j < Math.min(o.h, w.y + R + dalej - Y0); j++) for (let i = Math.max(0, w.x - R - X0); i < Math.min(o.w, w.x + R + dalej - X0); i++) {
    const X = X0 + i, Y = Y0 + j, gx = X - w.x, gy = Y - w.y, x = gx * c + gy * s, y = -gx * s + gy * c, n = j * o.w + i;
    if (!o.px[n]) continue;
    const twarde = !!rodzajW && TWARDE.has(rodzajW(X, Y) ?? '');
    const szu = szum(X * 0.09, Y * 0.09), ziarno = hash(X, Y, 611);
    // Ścieżka: wydeptana przed progiem, zwęża się i ginie w trawie.
    const t = (y + 4) / (46 * sk), pol = szer * (1.15 - 0.55 * t) * (0.75 + szu * 0.6);
    let moc = wejscie && y > -8 && t < 1 ? (1 - Math.abs(x + Math.sin(y * 0.06 + w.seed) * 5 * t) / pol) * 1.7 * (1 - t * t) : 0;
    const d = odBryly(x, y);
    // Goła ziemia i mrok tuż przy skale, żeby bryła siedziała w gruncie.
    moc = Math.max(moc, (1 - d / ((wejscie ? w.typ === 'krypta' ? 3 : 7 : 4) * sk * (0.5 + szu))) * (w.typ === 'krypta' ? 0.55 : 0.9));
    if (!twarde && moc > 0.12 && moc + (bayer(X, Y) - 0.5) * 0.55 > 0.42) {
      const k = kamienne && y > 0 && Math.abs(x) < szer * 0.8 && y < 24 * sk && hash(Math.floor((x + 99) / 6), Math.floor((y + 99) / 5), w.seed) < 0.72;
      if (k) {
        const fx = (x + 99) % 6, fy = (y + 99) % 5;
        o.px[n] = fx < 0.9 || fy < 0.9 ? mieszaj(o.px[n], GLEBA[0], 0.7) : cegla[Math.max(2, Math.min(4, Math.round(3.1 + (hash(Math.floor((x + 99) / 6), Math.floor((y + 99) / 5), 9) - 0.5) * 1.8 - (fy > 4 ? 0.8 : 0))))];
      } else o.px[n] = mieszaj(o.px[n], GLEBA[Math.max(0, Math.min(3, Math.round(szu * 3.4 + (ziarno - 0.5) * 1.2 - 0.2)))], Math.min(0.92, 0.5 + moc * 0.6));
    }
    // Rumosz: kamyki z cieniem, gęstsze przy skale.
    const gest = w.typ === 'krypta' ? 0.012 : w.typ === 'podziemia' ? 0.015 : !wejscie && w.typ !== 'glazy' ? 0.018 : 0.045;
    if (d > -1 && d < 16 * sk && hash(X >> 1, Y >> 1, 733) < gest * (1.3 - d / (16 * sk))) o.px[n] = cegla[(X & 1) + (Y & 1) === 0 ? 4 : (Y & 1) ? 1 : 3];
    if (d < 2.6) o.px[n] = mieszaj(o.px[n], hex('#1d1a22'), d < 0 ? 0.5 : 0.36 - d * 0.1);
    if (slonce.sila > 0 && wCieniu(gx, gy)) o.px[n] = slonce.sila >= 1 ? ciemniej(o.px[n]) : mieszaj(o.px[n], ciemniej(o.px[n]), slonce.sila);
  }
}

/** Pas bez drzew i grobów (px świata): pod bryłą i przed progiem, żeby korony nie zasłaniały wejścia. */
export function przyWejsciu(w: WejscieMapy, x: number, y: number, zapas = 0) {
  if (!jestWejsciem(w.typ)) {
    const dx = x - w.x, dy = y - w.y, R = zasiegBryly(w.typ) * w.skala + zapas;
    // Korona sięga wysoko nad pień, więc przed niezwykłą rzeczą zostaje polanka: inaczej drzewo od frontu by ją zasłoniło.
    return Math.hypot(dx, dy * 0.9) < R || (!ZWYKLE_DEKORACJE.has(w.typ) && dy > 0 && dy < 58 && Math.abs(dx) < R + 6 - dy * 0.12);
  }
  const skalne = w.typ === 'jaskinia' || w.typ === 'kopalnia', k = Math.max(0.95, w.skala), rx = (skalne ? 54 : 42) * k + zapas, ry = (skalne ? 56 : 50) * k + zapas; // przed mniejszym wejściem też ma być widno
  return ((x - w.x) / rx) ** 2 + ((y - w.y - 4) / ry) ** 2 < 1;
}

/** Kolizje w px mapy (D = px świata na px mapy): bryła blokuje, próg i przejście przed nim są wolne. */
export function kolizjaWejscia(w: WejscieMapy, D: number): (x: number, y: number) => boolean {
  const m = modelDla(w), c = Math.cos(w.kat), s = Math.sin(w.kat), R = m.zasieg, wejscie = jestWejsciem(w.typ), wolne = Math.max(8, (w.typ === 'jaskinia' || w.typ === 'kopalnia' ? 10 : 8) * w.skala);
  return (mx, my) => {
    const gx = mx * D - w.x, gy = my * D - w.y;
    if (Math.abs(gx) > R || Math.abs(gy) > R) return false;
    const x = gx * c + gy * s, y = -gx * s + gy * c;
    if (wejscie && y > -5 * w.skala && Math.abs(x) < wolne) return false;
    return m.podstawa.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 0.86);
  };
}
