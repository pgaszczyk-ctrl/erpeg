// Budynki z obrysu OSM liczone piksel po pikselu (port makiety + `dachy_roofs.py`, uogólnione na dowolny wielokąt).
// Konwencja gry zostaje: dach = obrys, ściany „wiszą” pod obrysem i są przesunięte w prawo (WALL_SKEW 0,35).
// Wszystkie miary w px obrazu (0,5 px mapy): ściany 8 / 12 / 16 px.
import { Obraz, nowy, hex, hash, rng, OBRYS, mieszaj } from './wspolne';
import { osniezDach, oszronDach } from './snieg';
import { type Zaniedbanie, oknoPrzejete, sadza, dziuraWDachu, przyciemnij as przyciemnijZajety } from './przejete';

/**
 * Kolor wyróżnienia miejsca (sklep, policja…) przygaszony do palety świata: połowa nasycenia mniej i odrobina
 * ciepłej szarości. Jaskrawe niebieskie/fioletowe dachy biły po oczach i zlewały się w „mozaikę” (właściciel 2.11.2026).
 */
export function stonuj(c: number): number {
  const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255, l = 0.3 * r + 0.59 * g + 0.11 * b;
  const s = 0.55, m = 0.12, w = [138, 122, 102];
  const f = (v: number, k: number) => Math.round((l + (v - l) * s) * (1 - m) + w[k] * m);
  return mieszaj(c, ((255 << 24) | (f(b, 2) << 16) | (f(g, 1) << 8) | f(r, 0)) >>> 0, 1);
}
/** Pięć tonów materiału z jednego koloru wyróżnienia: ciemniej do cienia, jaśniej ku bieli (odcień zostaje). */
export function tonyZKoloru(kolor: number): { tony: number[]; krawedz: number } {
  const c = stonuj(kolor), bial = 0xffeef4f6, cien = 0xff2a1a1e;
  return { tony: [mieszaj(c, cien, 0.55), mieszaj(c, cien, 0.28), c, mieszaj(c, bial, 0.16), mieszaj(c, bial, 0.3)], krawedz: mieszaj(c, bial, 0.42) };
}
/** Grubość tuszu (połowa szerokości linii, px obrazu): obrys sylwetki i krawędź dach–ściana. */
export const OBWODKA = { zewn: 0.5, wewn: 0.425 };

/** Zob. budynek(): wygładzona obwódka sylwetki i krawędzi dach–ściana z odcinków geometrii (antyaliasing). */
function obwodkaGladka(o: Obraz, kind: Uint8Array, W: number, Hh: number, x0: number, y0: number, pierscienie: number[][], H: number, sk: number, dach = pierscienie) {
  // Odcinki: [ax, ay, bx, by, czyDach] w px obrazu.
  const seg: number[] = [], ox = H * sk, oy = H;
  for (const r of pierscienie) {
    const m = r.length / 2;
    for (let k = 0; k < m; k++) {
      const ax = r[2 * k] - x0, ay = r[2 * k + 1] - y0, bx = r[(2 * k + 2) % r.length] - x0, by = r[(2 * k + 3) % r.length] - y0;
      seg.push(ax + ox, ay + oy, bx + ox, by + oy, 0, ax, ay, ax + ox, ay + oy, 0);
    }
  }
  for (const r of dach) { // krawędź dachu (z okapem: odsunięta)
    const m = r.length / 2;
    for (let k = 0; k < m; k++) seg.push(r[2 * k] - x0, r[2 * k + 1] - y0, r[(2 * k + 2) % r.length] - x0, r[(2 * k + 3) % r.length] - y0, 1);
  }
  const C = 8, GW = Math.ceil(W / C) + 1, GH = Math.ceil(Hh / C) + 1, siatka: number[][] = Array.from({ length: GW * GH }, () => []);
  for (let s = 0; s < seg.length; s += 5) {
    const ax = seg[s], ay = seg[s + 1], bx = seg[s + 2], by = seg[s + 3];
    const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - 3) / C)), c1 = Math.min(GW - 1, Math.floor((Math.max(ax, bx) + 3) / C));
    const r0 = Math.max(0, Math.floor((Math.min(ay, by) - 3) / C)), r1 = Math.min(GH - 1, Math.floor((Math.max(ay, by) + 3) / C));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) siatka[r * GW + c].push(s);
  }
  const odl = (px: number, py: number, tylkoDach: boolean) => {
    let best = 9;
    for (const s of siatka[Math.floor(py / C) * GW + Math.floor(px / C)] ?? []) {
      if (tylkoDach && !seg[s + 4]) continue;
      const ax = seg[s], ay = seg[s + 1], dx = seg[s + 2] - ax, dy = seg[s + 3] - ay, L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
      const d = Math.hypot(ax + dx * t - px, ay + dy * t - py);
      if (d < best) best = d;
    }
    return best;
  };
  const Kd = (i: number, j: number) => (i < 0 || j < 0 || i >= W || j >= Hh ? 0 : kind[j * W + i]);
  const [ir, ig, ib] = [OBRYS & 255, (OBRYS >>> 8) & 255, (OBRYS >>> 16) & 255];
  const wynik = new Uint32Array(o.px);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const k = Kd(i, j);
    let pusto = false, inny = false;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = Kd(i + a, j + b); if (k ? !q : q) pusto = true; else if (k && q && q !== k) inny = true; }
    if (!pusto && !inny) continue;
    const px = i + 0.5, py = j + 0.5;
    let al = 0;
    if (pusto) al = Math.max(al, Math.min(1, OBWODKA.zewn + 0.5 - odl(px, py, false)));
    if (inny) al = Math.max(al, Math.min(1, OBWODKA.wewn + 0.5 - odl(px, py, true)));
    if (al <= 0) continue;
    const c = o.px[j * W + i], ca = (c >>> 24) / 255;
    if (ca <= 0) { wynik[j * W + i] = ((Math.round(al * 255) << 24) | (ib << 16) | (ig << 8) | ir) >>> 0; continue; }
    // Tusz na kolorze (piksel budynku albo już częściowo zakryty brzeg).
    const r = c & 255, g = (c >>> 8) & 255, bb = (c >>> 16) & 255, na = Math.max(ca, al);
    wynik[j * W + i] = ((Math.round(na * 255) << 24) | (Math.round(bb + (ib - bb) * al) << 16) | (Math.round(g + (ig - g) * al) << 8) | Math.round(r + (ir - r) * al)) >>> 0;
  }
  o.px.set(wynik);
}

/** Drewno azjatyckich dachów: belka kalenicy, tarcze, końce krokwi (ciemne → jasne). */
const DREWNO_AZJA = ['#3a2414', '#5a3820', '#7e5430', '#a87a48', '#cfa46c'].map(hex);

/** Pierścień odsunięty na zewnątrz bryły o r px (wierzchołki ze skosem, ostre rogi przycięte). Dla podwórek – w stronę podwórka. */
export function odsun(r: number[], o: number, dziura = false): number[] {
  const n = r.length / 2;
  if (n < 3) return r;
  let a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; }
  // Odsunięcie w lewo od kierunku krawędzi przy a < 0 (y w dół): poprawny znak sprawdzamy polem – obrys ma urosnąć,
  // podwórko zmaleć; obie rzeczy daje „na zewnątrz materiału”, czyli przeciwnie do wnętrza pierścienia.
  const z = (a > 0 ? -1 : 1) * (dziura ? -1 : 1), out: number[] = [];
  const nrm = (i: number) => { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dy = r[2 * j + 1] - r[2 * i + 1], L = Math.hypot(dx, dy) || 1; return [(dy / L) * -z, (-dx / L) * -z]; };
  for (let i = 0; i < n; i++) {
    const [ax, ay] = nrm((i + n - 1) % n), [bx, by] = nrm(i), dot = ax * bx + ay * by;
    const k = Math.min(3, 1 / Math.max(0.33, (1 + dot) / 2) ) * 0.5;
    out.push(r[2 * i] + (ax + bx) * o * k, r[2 * i + 1] + (ay + by) * o * k);
  }
  return out;
}

/** Azja: okrągłe drewniane tarcze na końcach kalenicy (po obwódce, żeby jej nie przykryła). */
function laczenaAzja(o: Obraz, kind: Uint8Array, W: number, Hh: number, sciany: Uint8Array, kalenica: number[]) {
  const put = (i: number, j: number, c: number) => { if (i >= 0 && j >= 0 && i < W && j < Hh) o.px[j * W + i] = c; };
  const tarcza = (cx: number, cy: number, R: number) => {
    for (let j = -R - 1; j <= R + 1; j++) for (let i = -R - 1; i <= R + 1; i++) {
      const d = Math.hypot(i, j);
      if (d > R + 0.6) continue;
      put(cx + i, cy + j, d > R - 0.4 ? OBRYS : d < R * 0.35 ? DREWNO_AZJA[0] : i + j < 0 ? DREWNO_AZJA[4] : DREWNO_AZJA[3]);
    }
  };
  // Końce każdej kalenicy: skrajne piksele wzdłuż jej kierunku (spójne kawałki ≥ 10 px).
  const zb = new Map<number, number>(); for (let k = 0; k < kalenica.length; k += 2) zb.set(kalenica[k + 1] * W + kalenica[k], 1);
  const byl = new Set<number>();
  for (const [start] of zb) {
    if (byl.has(start)) continue;
    const czesc: number[] = [], kol = [start]; byl.add(start);
    while (kol.length) { const p = kol.pop()!; czesc.push(p); const i = p % W, j = (p / W) | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = (j + b) * W + i + a; if (zb.has(q) && !byl.has(q)) { byl.add(q); kol.push(q); } } }
    if (czesc.length < 10) continue;
    let mx = 0, my = 0; for (const p of czesc) { mx += p % W; my += (p / W) | 0; } mx /= czesc.length; my /= czesc.length;
    let xx = 0, xy = 0, yy = 0; for (const p of czesc) { const dx = (p % W) - mx, dy = ((p / W) | 0) - my; xx += dx * dx; xy += dx * dy; yy += dy * dy; }
    const kat = 0.5 * Math.atan2(2 * xy, xx - yy), ux = Math.cos(kat), uy = Math.sin(kat);
    let lo = 1e9, hi = -1e9, pl = start, ph = start;
    for (const p of czesc) { const t = ((p % W) - mx) * ux + (((p / W) | 0) - my) * uy; if (t < lo) { lo = t; pl = p; } if (t > hi) { hi = t; ph = p; } }
    tarcza(pl % W, (pl / W) | 0, 4); if (ph !== pl) tarcza(ph % W, (ph / W) | 0, 4);
  }
}

/** Cień: ten sam kolor ciemniej, bez zmiany odcienia (piksel ABGR). */
const przyciemnij = (c: number, f: number) => ((c & 0xff000000) | (Math.round(((c >> 16) & 255) * f) << 16) | (Math.round(((c >> 8) & 255) * f) << 8) | Math.round((c & 255) * f)) >>> 0;

/** Ozdoba od grafika: obraz i punkt podstawy (środek dolnej krawędzi). Klatki osobno: `lampa_scienna#1`. */
export interface RysunekOzdoby { o: Obraz; bx: number; by: number }
let OZDOBY_RYS: Record<string, RysunekOzdoby> = {};
/** Rysunki ozdób (zamówienie 15, public/swiat/ozdoby/) – gra ustawia je raz, w grze i w każdym Web Workerze. Brakującą ozdobę rysuje kod. */
export function ustawOzdoby(r: Record<string, RysunekOzdoby>) { OZDOBY_RYS = r; }
/** Jeden rysunek ozdoby (np. dekoracja placu `plac_zegar_uliczny`), gdy wczytany. */
export const rysunekOzdoby = (n: string): RysunekOzdoby | undefined => OZDOBY_RYS[n];

export interface Material { tony: number[]; krawedz: number; wzor: 'dachowka' | 'lupek' | 'gont' | 'blacha' | 'gladki' | 'cegla' | 'deski' | 'kamien' }
const M = (t: string[], k: string, wzor: Material['wzor']): Material => ({ tony: t.map(hex), krawedz: hex(k), wzor });
export const MATERIALY: Record<string, Material> = {
  dachowka_czerwona: M(['#4e1f1c', '#6e2c24', '#8f3a2c', '#ad5036', '#c86a44'], '#d98a58', 'dachowka'),
  dachowka_brazowa: M(['#3e2519', '#563724', '#704a30', '#8a613f', '#a57a52'], '#bf9466', 'dachowka'),
  lupek: M(['#1f2130', '#2c2f42', '#3c4256', '#525a70', '#6c7790'], '#c8963e', 'lupek'),
  gont: M(['#3a2a1e', '#523c2a', '#6c5038', '#866648', '#a08058'], '#b89468', 'gont'),
  blacha_zielona: M(['#1f3a30', '#2c4f40', '#3c6652', '#538068', '#6e9a80'], '#8ab09a', 'blacha'),
  miedz_patyna: M(['#24463e', '#356256', '#4a8070', '#66a08c', '#8cc0aa'], '#c8963e', 'blacha'),
  papa: M(['#2a2a2e', '#38383e', '#46464c', '#56565c', '#68686e'], '#7a7a80', 'gladki'),
  tynk_kremowy: M(['#6e5c4c', '#93806a', '#b5a286', '#cdbd9c', '#e0d4b6'], '#5a4a3c', 'gladki'),
  tynk_zolty: M(['#7a6236', '#a08448', '#c2a45c', '#d8bc72', '#e8d08c'], '#5e4a2a', 'gladki'),
  tynk_szary: M(['#58565a', '#77747a', '#949098', '#aeaab0', '#c6c2c6'], '#46444a', 'gladki'),
  cegla: M(['#4e2723', '#6e362c', '#8a4836', '#a5644a', '#bc7c5c'], '#3a1e1a', 'cegla'),
  drewno: M(['#3e2a1c', '#5a3e28', '#765436', '#926c46', '#ae8858'], '#2e2016', 'deski'),
  kamien: M(['#4c4848', '#666060', '#807a78', '#9a9490', '#b4aea8'], '#3a3636', 'kamien'),
  // ——— style regionalne (src/content/styleRegionow.ts) ———
  dachowka_terakota: M(['#6e341c', '#944626', '#b65c34', '#cc7648', '#de9462'], '#eab07c', 'dachowka'),
  dachowka_glazura: M(['#1c2430', '#283444', '#36465a', '#4a5e74', '#64788e'], '#a8b8c8', 'dachowka'),
  dachowka_glazura_zielona: M(['#1e3a2c', '#2a5038', '#3a6a48', '#4e865c', '#6aa274'], '#c8a040', 'dachowka'),
  strzecha: M(['#5a4220', '#7a5a2c', '#9a7638', '#b89448', '#d0ae60'], '#e0c478', 'gont'),
  blacha_falista: M(['#4a4c50', '#62656a', '#7c8086', '#989ca2', '#b4b8bc'], '#d0d4d8', 'blacha'),
  blacha_rdzawa: M(['#4e2a1a', '#6e3c22', '#8c5030', '#a86840', '#c08458'], '#d49a70', 'blacha'),
  tynk_bialy: M(['#8a8680', '#b4b0a8', '#d4d0c6', '#e6e2d8', '#f4f0e6'], '#6a665e', 'gladki'),
  tynk_ochra: M(['#7a4e24', '#a0682e', '#c4843c', '#d89c52', '#e8b46c'], '#5a3818', 'gladki'),
  tynk_piaskowy: M(['#7a6040', '#a08058', '#c0a070', '#d4b886', '#e4cc9c'], '#5a4630', 'gladki'),
  tynk_terakota: M(['#6a3020', '#8c4028', '#ac5436', '#c46c48', '#d6865e'], '#4a2016', 'gladki'),
  tynk_blekitny: M(['#3a5068', '#4e6a88', '#6888a6', '#86a4c0', '#a6c0d6'], '#2a3a4c', 'gladki'),
  tynk_rozowy: M(['#7a4a50', '#a0626a', '#c07e84', '#d49a9e', '#e4b6b8'], '#5a3438', 'gladki'),
  drewno_czerwone: M(['#4a1814', '#6a221a', '#8a2e22', '#a43c2c', '#bc5038'], '#e8e0d0', 'deski'),
  drewno_zolte: M(['#6e5420', '#94722c', '#b8903a', '#ccaa52', '#dcc06c'], '#e8e0d0', 'deski'),
};
const MOSIADZ = ['#6b4a22', '#9a6420', '#c8963e', '#e9c56a'].map(hex);
const BLUSZCZ = ['#1c3a1e', '#2a5228', '#3a6c32', '#548a40'].map(hex);
const SZYBA = ['#2a3450', '#56709a'].map(hex), SWIATLO = ['#d9a84a', '#f2d888'].map(hex);

/** Współrzędne w pikselach generatora. Zapisujemy tylko szyby, nigdy ramy czy drzwi. */
export interface Okno { x: number; y: number; szklo: number[]; parter: boolean }
export interface OpcjeBudynku {
  wysokosc: number;            // wysokość ścian w px (8 / 12 / 16)
  dach: string; sciana: string; // klucze MATERIALY
  seed: number;
  wysokoscBazowa?: number;     // model height before vertical projection
  skos?: number;               // WALL_SKEW, domyślnie 0,35
  noc?: boolean;               // część okien świeci
  snieg?: number;              // pokrycie dachu śniegiem 0..1 (src/gen/snieg.ts)
  szron?: number;              // szron na dachu 0..1 (noc i mróz, src/gen/snieg.ts)
  rura?: boolean;              // mosiężna rura na ścianie
  komin?: boolean;
  drzwi?: [number, number];    // punkt drzwi (we współrzędnych pierścienia) – drzwi na najbliższej ścianie
  dziury?: number[][];         // podwórka (pierścienie wewnątrz obrysu): dach spada też w ich stronę, od podwórka widać ściany
  /** Poziom steampunku 0–3 (patrz `poziomSteampunku`): 1 rura + komin z parą, 2 + kocioł na dachu, więcej rur, manometr, okno-bulaj, 3 + rurociąg po dachu, wentylator, dodatkowe kominy, duża para. */
  steampunk?: 0 | 1 | 2 | 3;
  /** Wymuszony zestaw ozdób (nazwy z `OZDOBY_STEAMPUNK`) zamiast losowania – do podglądu i miejsc specjalnych. */
  ozdoby?: string[];
  /** Dach płaski z attyką (domyślnie tylko przy 3 poziomach gry). */
  plaski?: boolean;
  /** Materiał (klucz MATERIALY) płaskiego dachu zamiast palety DACHY_PLASKIE – np. glina w krajach suchych. */
  dachPlaski?: string;
  /** Okap: dach wystaje poza obrys ścian o tyle px obrazu (Azja). */
  okap?: number;
  /** Azja: kalenica i naroża jako okrągła drewniana belka, okrągłe tarcze na końcach kalenicy. */
  azja?: boolean;
  /** Bluszcz na ścianach: udział ściany (0–1) porośniętej od ziemi w górę (właściciel 20.11.2026: „może bluszcz”). */
  bluszcz?: number;
  /** Wysokość jednego poziomu gry w px (z `ksztaltBudynku`); ściana = poziomy × poziom. Bez niej stary układ małych okienek. */
  poziom?: number;
  /** Budynek zajęty przez chochliki/bandytów (content/przejete.ts): wybite okna, sadza, dziury w dachu, ciemniej, dym. */
  przejety?: Zaniedbanie;
}

/** Dachy płaskie: żwir jasny, papa, zielony dach, blacha (wybór z ziarna budynku). */
const DACHY_PLASKIE = [['#5c5a5e', '#77747a', '#8f8c90', '#a6a3a6', '#c0bdbd'], ['#2a2a2e', '#38383e', '#46464c', '#5a5a62', '#74747c'], ['#2f4a2c', '#3d5c34', '#4c6e3c', '#5e8248', '#8aa868'], ['#4a5058', '#5e6670', '#727c88', '#8a96a2', '#a8b2bc']].map((t) => t.map(hex));

/**
 * Poziomy gry zamiast pięter (decyzja właściciela 6.10: dużo pięter i okienek gryzie się z dużym ludzikiem; blok z wielkiej płyty
 * ma być dwupoziomową karczmą, nie pomniejszonym molochem): 1–3 piętra OSM = 1 poziom, 4–14 = 2, 15+ = 3.
 * Wysokość poziomu rośnie z wielkością budynku, ale łagodnie: 100 m² → 16 px, 400 → 20, 1600+ → 24 (przy bohaterce 48 px).
 */
export function ksztaltBudynku(pietraOSM: number, powierzchniaM2: number): { poziomy: number; poziom: number; wysokosc: number } {
  const poziomy = pietraOSM <= 3 ? 1 : pietraOSM <= 14 ? 2 : 3;
  const poziom = Math.round(Math.min(24, Math.max(16, 16 + 2 * Math.log2(Math.max(1, powierzchniaM2 / 100)))));
  return { poziomy, poziom, wysokosc: poziomy * poziom };
}


/** Katalog ozdób steampunku (nazwy do `OpcjeBudynku.ozdoby`). */
export const OZDOBY_STEAMPUNK = ['manometr', 'zawor', 'lampa', 'rurki_poziome', 'rura_spod_ziemi', 'kratka_z_para', 'zebatka', 'zegar', 'zbiornik_przy_scianie', 'poczta_pneumatyczna', 'kociol', 'wentylator', 'swietlik_zebaty', 'luneta', 'kopula_obserwatorium', 'zbiornik_wody', 'antena_tesli', 'komin_zelazny', 'anemometr'];

export type WielkoscMiasta = 'duze' | 'srednie' | 'wies';
/** Wielkość miejscowości z OSM: place=city albo population > 100 tys. → duże; town / 10–100 tys. → średnie; reszta → wieś. Mapa Lublina = duże. */
export const wielkoscMiasta = (place?: string, ludnosc?: number): WielkoscMiasta =>
  (ludnosc ?? 0) > 100000 || place === 'city' ? 'duze' : (ludnosc ?? 0) > 10000 || place === 'town' ? 'srednie' : 'wies';
/**
 * Ile steampunku na budynku (decyzja właściciela 5.10): w dużych miastach 3/4 dużych budynków (≥ 600 m²) mocno, 1/3 średnich (150–600 m²),
 * 1/5 małych; w średnich miastach połowa dużych, 1/4 średnich, 15 % małych; na wsi 1/5 wszystkich, lekko. Deterministycznie z ziarna budynku.
 */
export function poziomSteampunku(miasto: WielkoscMiasta, powierzchniaM2: number, seed: number): 0 | 1 | 2 | 3 {
  const duzy = powierzchniaM2 >= 600, sredni = powierzchniaM2 >= 150, r = hash(seed, 17, 401);
  if (miasto === 'duze') return duzy ? (r < 0.75 ? 3 : 0) : sredni ? (r < 0.33 ? 2 : 0) : (r < 0.2 ? 1 : 0);
  if (miasto === 'srednie') return duzy ? (r < 0.5 ? (r < 0.25 ? 3 : 2) : 0) : sredni ? (r < 0.25 ? 2 : 0) : (r < 0.15 ? 1 : 0);
  return r < 0.2 ? (duzy || sredni ? 2 : 1) : 0;
}
/** Pole obrysu w m² (px obrazu: 3,84 px = 1 m). */
export const poleM2 = (pierscien: number[]) => { let a = 0; const n = pierscien.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += pierscien[2 * i] * pierscien[2 * j + 1] - pierscien[2 * j] * pierscien[2 * i + 1]; } return Math.abs(a) / 2 / (3.84 * 3.84); };

/** Źródło pary: miejsce w świecie, wielkość obłoczka (16/24/32) i rytm krótkich wyrzutów (okres 0 = nieczynne). */
export interface ZrodloPary { x: number; y: number; rozmiar: number; okres: number; faza: number; czas: number; /** Ciemny dym (zajęty budynek), nie para. */ dym?: boolean }
/**
 * Para „pryska” krótko i rzadko (decyzja właściciela 5.10: było jej za dużo): tylko ok. 40 % wylotów działa (na poziomie 3 ok. 55 %),
 * każdy co 5–14 s wyrzuca jeden obłoczek na 0,8–1,6 s. Zwraca klatkę animacji `para()` (0–5) albo −1, gdy w tej chwili nic nie leci.
 */
export function klatkaPary(z: ZrodloPary, tSek: number): number {
  if (!z.okres) return -1;
  const tt = (((tSek + z.faza) % z.okres) + z.okres) % z.okres;
  return tt < z.czas ? Math.min(5, Math.floor((tt / z.czas) * 6)) : -1;
}
/** `pierscien` = [x0, y0, x1, y1, …] w px obrazu (świat). Zwraca obraz budynku i jego lewy-górny róg w świecie. */
/** Zwraca też `para`: źródła pary (patrz `ZrodloPary`, `klatkaPary`) – gra stawia tam animowane obłoczki `para()` tylko w chwili wyrzutu. */
export function budynek(pierscien: number[], op: OpcjeBudynku): { obraz: Obraz; x0: number; y0: number; para: ZrodloPary[]; okna: Okno[] } {
  const H = op.wysokosc, sk = op.skos ?? 0.35;
  // Keep the roof type, floors, doors and windows in model coordinates.
  const modelH = op.wysokoscBazowa ?? H;
  const PLASKI = op.plaski ?? Math.round(modelH / Math.max(10, op.poziom ?? modelH)) >= 3; // dach płaski tylko na najwyższych (3 poziomy gry)
  // Obrys z podwórkami (dziury): maska ścian i dachu bierze wszystkie pierścienie (parzysto-nieparzyście).
  // Drobne „zęby” z zaokrąglonych narożników (pogrubianie i łączenie budynków w build-map) wygładzone,
  // żeby krawędzie szły równymi schodkami pikseli (właściciel 5.10.2026: domy wyglądały na poszarpane).
  const pierscienie = [pierscien, ...(op.dziury ?? [])].map((r) => (r.length > 8 ? uprosc(r, 1.6) : r));
  const P: [number, number][] = []; for (let i = 0; i < pierscien.length / 2; i++) P.push([pierscien[2 * i], pierscien[2 * i + 1]]);
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const [x, y] of P) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const OK = Math.max(0, op.okap ?? 0); // okap: dach wystaje poza obrys o tyle px (Azja)
  const ST = (op.steampunk ?? 0) > 0 || !!op.ozdoby, zO = OK ? OK + 1 : 0, mL = (ST ? 10 : 2) + zO, mT = (ST ? 20 : 2) + zO, mB = (ST ? 12 : 3) + zO; // zapas na ozdoby i okap
  const x0 = Math.floor(minX) - mL, y0 = Math.floor(minY) - mT, W = Math.ceil(maxX + H * sk) - x0 + mB, Hh = Math.ceil(maxY + H) - y0 + mB;
  // maska obrysu (scanline)
  const mask = new Uint8Array(W * Hh);
  for (let j = 0; j < Hh; j++) {
    const py = y0 + j + 0.5, xs: number[] = [];
    for (const r of pierscienie) { const m = r.length / 2; for (let i = 0; i < m; i++) { const ax = r[2 * i], ay = r[2 * i + 1], bx = r[(2 * i + 2) % r.length], by = r[(2 * i + 3) % r.length]; if ((ay > py) !== (by > py)) xs.push(ax + ((py - ay) * (bx - ax)) / (by - ay)); } }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) { const i = x - x0; if (i >= 0 && i < W) mask[j * W + i] = 1; }
  }
  // Dach z okapem: obrys odsunięty na zewnątrz o OK px (ściany zostają na obrysie, dach nad nimi wystaje).
  const dachPierscienie = OK ? pierscienie.map((r, k) => odsun(r, OK, k > 0)) : pierscienie;
  let dachMaska = mask;
  if (OK) {
    dachMaska = new Uint8Array(W * Hh);
    for (let j = 0; j < Hh; j++) {
      const py = y0 + j + 0.5, xs: number[] = [];
      for (const r of dachPierscienie) { const m = r.length / 2; for (let i = 0; i < m; i++) { const ax = r[2 * i], ay = r[2 * i + 1], bx = r[(2 * i + 2) % r.length], by = r[(2 * i + 3) % r.length]; if ((ay > py) !== (by > py)) xs.push(ax + ((py - ay) * (bx - ax)) / (by - ay)); } }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) { const i = x - x0; if (i >= 0 && i < W) dachMaska[j * W + i] = 1; }
    }
  }
  const inFP = (x: number, y: number) => { const i = x - x0, j = y - y0; return i >= 0 && j >= 0 && i < W && j < Hh && mask[j * W + i] === 1; };
  // Krawędzie z normalnymi na zewnątrz bryły (przy podwórku: w stronę podwórka). Dach liczy się z bryły
  // uproszczonej, gdy obrys jest „dziwny” (bryla()), ściany i maska zostają na prawdziwym obrysie.
  const geo = bryla(pierscienie);
  // Budynek prawie okrągły (rotunda, wieża): dach stożkowy z wierzchołkiem w środku, cieniowany dookoła,
  // zamiast płatów z uproszczonego wielokąta (właściciel 5.10.2026: „okrągły budynek mógłby być piękny”).
  const stozek = okragly(pierscienie[0], pierscienie.length);
  type Kraw = { ax: number; ay: number; ux: number; uy: number; L: number; nx: number; ny: number; p: number; n: number };
  function krawedzie(geo:number[][]) {
    const E: Kraw[] = [];
    geo.forEach((r, ri) => {
      const m = r.length / 2, baza = E.length;
      let area = 0; for (let i = 0; i < m; i++) { const ax = r[2 * i], ay = r[2 * i + 1], bx = r[(2 * i + 2) % r.length], by = r[(2 * i + 3) % r.length]; area += ax * by - bx * ay; }
      const s = (area > 0 ? 1 : -1) * (ri === 0 ? 1 : -1);
      for (let i = 0; i < m; i++) {
        const ax = r[2 * i], ay = r[2 * i + 1], bx = r[(2 * i + 2) % r.length], by = r[(2 * i + 3) % r.length];
        const L = Math.hypot(bx - ax, by - ay) || 1; const ux = (bx - ax) / L, uy = (by - ay) / L;
        E.push({ ax, ay, ux, uy, L, nx: uy * s, ny: -ux * s, p: baza + ((i + m - 1) % m), n: baza + ((i + 1) % m) });
      }
    });
    return E;
  }
  const E=krawedzie(geo);
  // Łuki (rotundy, zaokrąglone narożniki): ściany pod łagodnym kątem do sąsiadek cieniujemy płynnie,
  // normalna przechodzi wzdłuż ściany od średniej z poprzednią do średniej z następną (bez widocznych płatów).
  const LAGODNIE = 0.8;
  const gladkaNormalna = (e: Kraw, x: number, y: number): [number, number] => {
    const a = E[e.p], b = E[e.n];
    const da = a.nx * e.nx + a.ny * e.ny, db = b.nx * e.nx + b.ny * e.ny;
    if (da < LAGODNIE && db < LAGODNIE) return [e.nx, e.ny];
    const t = Math.max(0, Math.min(1, ((x - e.ax) * e.ux + (y - e.ay) * e.uy) / e.L));
    const n0x = da >= LAGODNIE ? (a.nx + e.nx) / 2 : e.nx, n0y = da >= LAGODNIE ? (a.ny + e.ny) / 2 : e.ny;
    const n1x = db >= LAGODNIE ? (b.nx + e.nx) / 2 : e.nx, n1y = db >= LAGODNIE ? (b.ny + e.ny) / 2 : e.ny;
    let nx = n0x + (n1x - n0x) * t, ny = n0y + (n1y - n0y) * t;
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    return [nx, ny];
  };
  // Dwie najbliższe krawędzie punktu. Krawędzie są w siatce kratek, więc przeszukujemy tylko okolicę
  // (kratki pierścieniami, aż reszta musi być dalej). Wynik taki sam jak przy sprawdzaniu wszystkich po kolei:
  // przy równej odległości wygrywa krawędź o niższym numerze.
  const KR = 8, gx0 = Math.floor(minX / KR) - 1, gy0 = Math.floor(minY / KR) - 1;
  const GW = Math.floor(maxX / KR) + 2 - gx0, GH = Math.floor(maxY / KR) + 2 - gy0;
  const kratki: number[][] = Array.from({ length: GW * GH }, () => []);
  E.forEach((e, i) => {
    const bx = e.ax + e.ux * e.L, by = e.ay + e.uy * e.L;
    const cx0 = Math.max(0, Math.floor((Math.min(e.ax, bx) - 1) / KR) - gx0), cx1 = Math.min(GW - 1, Math.floor((Math.max(e.ax, bx) + 1) / KR) - gx0);
    const cy0 = Math.max(0, Math.floor((Math.min(e.ay, by) - 1) / KR) - gy0), cy1 = Math.min(GH - 1, Math.floor((Math.max(e.ay, by) + 1) / KR) - gy0);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) kratki[cy * GW + cx].push(i);
  });
  const znak = new Int32Array(E.length);
  let stempel = 0;
  // Wynik ostatniego wyszukiwania (bez tworzenia obiektów na każdy piksel).
  let d1 = 1e9, i1 = 0, d2 = 1e9, i2 = 0, qx = 0, qy = 0;
  const wez = (i: number) => {
    if (znak[i] === stempel) return;
    znak[i] = stempel;
    const e = E[i];
    const t = Math.max(0, Math.min(e.L, (qx - e.ax) * e.ux + (qy - e.ay) * e.uy));
    const dx = e.ax + e.ux * t - qx, dy = e.ay + e.uy * t - qy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < d1 || (d === d1 && i < i1)) { d2 = d1; i2 = i1; d1 = d; i1 = i; }
    else if (d < d2 || (d === d2 && i < i2)) { d2 = d; i2 = i; }
  };
  const najblizsze = (px: number, py: number) => {
    d1 = 1e9; i1 = 0; d2 = 1e9; i2 = 0; qx = px; qy = py;
    stempel++;
    const cx = Math.floor(px / KR) - gx0, cy = Math.floor(py / KR) - gy0;
    for (let R = 0; ; R++) {
      // Gdy kratek do przejrzenia robi się więcej niż krawędzi: po prostu wszystkie krawędzie.
      if ((2 * R + 1) * (2 * R + 1) > 2 * E.length) { for (let i = 0; i < E.length; i++) wez(i); break; }
      for (let y = cy - R; y <= cy + R; y++) {
        if (y < 0 || y >= GH) continue;
        const brzeg = y === cy - R || y === cy + R;
        for (let x = cx - R; x <= cx + R; x += brzeg ? 1 : 2 * R || 1) {
          if (x < 0 || x >= GW) continue;
          const k = kratki[y * GW + x];
          for (let m = 0; m < k.length; m++) wez(k[m]);
        }
      }
      // Krawędzie spoza przeszukanego kwadratu są dalej niż jego brzeg.
      const granica = Math.min(px - (gx0 + cx - R) * KR, (gx0 + cx + R + 1) * KR - px, py - (gy0 + cy - R) * KR, (gy0 + cy + R + 1) * KR - py);
      if (d2 < granica) break;
      if (cx - R <= 0 && cy - R <= 0 && cx + R >= GW - 1 && cy + R >= GH - 1) break;
    }
  };
  const D = MATERIALY[op.dach], S = MATERIALY[op.sciana];
  const SP = op.steampunk ?? 0;
  // Plan przęseł wzdłuż rzeczywistych ścian, także od strony dziedzińca.
  // Wygładzona bryła służy wyłącznie do cieniowania połaci.
  const sciany = geo === pierscienie ? E : krawedzie(pierscienie);
  const L = Math.max(10, op.poziom ?? modelH), NP = Math.max(1, Math.round(modelH / L));
  const lokal = op.sciana.startsWith('hl_');
  const drewno = S.wzor === 'deski';
  const szach = !lokal && !PLASKI && S.wzor === 'gladki' && hash(op.seed, 3, 11) < 0.38;
  const okiennice = !lokal && !PLASKI && !szach && hash(op.seed, 5, 13) < 0.38;
  const luk = !szach && !drewno && (lokal || hash(op.seed, 7, 37) < .35);
  const rytm = L * (lokal ? 1.24 : szach ? 1.36 : 1 + .35 * hash(op.seed, 6, 25));
  const dw = Math.max(7, Math.round(L * .53)) | 1, dh = Math.round(L * .8);
  const drew = ['#30202a','#573125','#87482c','#b47542'].map(hex);
  const kam = ['#423741','#726561','#ad9880','#e3cda4'].map(hex);
  const listwa = szach || drewno ? drew : kam;
  const zaluzja = (op.seed & 1 ? ['#27413c','#53745c'] : ['#692f28','#a85737']).map(hex);
  const biel = hex('#e2eef5'), cien = hex('#272130');
  let drzwiI1 = -1, drzwiU = 0, minD = Infinity;
  // Punkt gry leży przed murem. Rzutujemy go na jedną krawędź, nigdy na szyld.
  if (op.drzwi) {
    const [x,y] = op.drzwi;
    sciany.forEach((e,i) => {
      const dx=x-e.ax, dy=y-e.ay, u=Math.max(0, Math.min(e.L,dx*e.ux+dy*e.uy));
      const d=(dx-u*e.ux)**2+(dy-u*e.uy)**2;
      if (d < minD) { minD=d; drzwiI1=i; drzwiU=u; }
    });
  }
  // Punkt na tej samej pionowej osi ma stałe x − sk*y. Koszyki ograniczają
  // wyszukiwanie do ścian, które przecinają dany pas obrazu.
  const pasy: number[][] = Array.from({length:Math.ceil((W+Hh*Math.abs(sk))/8)+2},()=>[]);
  const pas = (x:number,y:number) => Math.floor(((x-x0)+sk*(y0+Hh-y))/8);
  const plany = sciany.map((e,i) => {
    const wid = e.ny + sk*e.nx;
    if (wid > .01) {
      const a=pas(e.ax,e.ay), b=pas(e.ax+e.ux*e.L,e.ay+e.uy*e.L);
      for (let j=Math.min(a,b);j<=Math.max(a,b);j++) pasy[j]?.push(i);
    }
    const ramka = Math.max(5,Math.round(L*(lokal ? .65 : szach ? .45 : .5))) | 1;
    const margines = e.L >= 23 ? 3 : 2;
    const szer = e.L-2*margines;
    const liczba = szer < ramka+3 ? 0 : Math.max(1, Math.min(Math.floor(szer/(ramka+5)),Math.round(szer/rytm)));
    const krok = szer/(liczba || 1);
    const t = e.nx < -.35 ? 3 : e.nx > .35 ? 1 : 2;
    const baza=S.tony[t], fuga=mieszaj(baza,S.tony[t-1],.46);
    return {wid,ramka,margines,liczba,krok,baza,fuga,odw:1/(e.ux-sk*e.uy),
      cien:mieszaj(baza,cien,.45), blask:mieszaj(baza,kam[3],.54)};
  });
  const przeswit = (i:number,u:number) => {
    const p=plany[i];
    return (i!==drzwiI1 || Math.abs(u-drzwiU)>dw/2+5) &&
      (!p.liczba || Math.abs((u-p.margines)%p.krok-p.krok/2)>p.ramka/2+2);
  };
  // Rury są przy słupkach, losowane raz z pełnej listy ścian, przed testem widoczności.
  const rury: [number, number, boolean][] = [];
  if (SP || op.rura) {
    const R=rng(op.seed*7+3), miejsca:[number,number][]=[];
    plany.forEach((p,i)=>{
      if(sciany[i].L<18)return;
      for(let j=0;j<=p.liczba;j++){
        const u=p.margines+j*p.krok;
        if(przeswit(i,u))miejsca.push([i,u]);
      }
    });
    const ile=SP>=3?4:SP===2?2:1;
    for(let k=0;k<ile && miejsca.length;k++){
      const [i,u]=miejsca.splice(Math.floor(R()*miejsca.length),1)[0], zawor=SP>=2&&R()<.6;
      if(plany[i].wid>.25)rury.push([i,u-1.5,zawor]);
    }
  }
  const o = nowy(W, Hh);
  const kind = new Uint8Array(W * Hh); // 1 dach, 2 ściana
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i, y = y0 + j;
    if (dachMaska[j * W + i]) { kind[j * W + i] = 1; continue; }
    for (let s = 1; s <= H; s++) if (inFP(Math.round(x - s * sk), y - s)) { kind[j * W + i] = 2; break; }
  }
  const K = (i: number, j: number) => (i < 0 || j < 0 || i >= W || j >= Hh ? 0 : kind[j * W + i]);
  const kalenica: number[] = [];
  const szyby = new Map<string, number[]>();
  // Stały wybór ~30% okien, niezależny od pory generowania i granic kawałków.
  const zanotuj = (sc: number, nr: number, f: number, i: number) => {
    if (op.przejety || hash(nr, sc * 101 + f, op.seed + 157) >= 0.30) return;
    const id = f + ':' + sc + ':' + nr;
    const lista = szyby.get(id);
    if (lista) lista.push(i); else szyby.set(id, [i]);
  };
  let maxD = 0; const dd = new Float32Array(W * Hh);
  const os=E.reduce((a,b)=>a.L>=b.L?a:b);
  const spoiny=D.tony.map((c,i)=>mieszaj(c,D.tony[Math.max(i-1,0)],.52));
  const refleks=D.tony.map((c,i)=>mieszaj(c,D.tony[Math.min(i+1,4)],.47));
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const k = kind[j * W + i]; if (!k) continue;
    const x = x0 + i, y = y0 + j; let c: number;
    if(k===1){
      najblizsze(x+.5,y+.5);
      dd[j*W+i]=d1;
      maxD=Math.max(maxD,d1);
    }
    if (k === 1 && stozek) {
      const dx = x + 0.5 - stozek.cx, dy = y + 0.5 - stozek.cy, r = Math.hypot(dx, dy) || 0.01;
      const nx = dx / r, ny = dy / r, d = Math.max(0, stozek.r - r);
      const lum = -(nx * 0.6 + ny * 0.8);
      let t = lum > 0.45 ? 4 : lum > 0.05 ? 3 : lum > -0.45 ? 2 : 1;
      // Rzędy dachówek w kręgach, spoiny wzdłuż obwodu co ~4 px (gęściej przy okapie, rzadziej przy szczycie).
      const kat = Math.atan2(dy, dx), along = kat * stozek.r;
      if (D.wzor === 'dachowka' || D.wzor === 'gont') { if (Math.floor(d) % 4 === 3 || (Math.floor(along + Math.floor(d / 4) * 3) % 6 === 0 && Math.floor(d) % 4 === 1 && d > 1)) t = Math.max(0, t - 1); }
      else if (D.wzor === 'lupek') { if (Math.floor(d) % 2 === 1) t = Math.max(0, t - 1); }
      else if (D.wzor === 'blacha') { if (Math.floor(along) % 4 === 0) t = Math.min(4, t + 1); }
      c = D.tony[t];
      if (r < 1.2) c = D.krawedz; // szpic
    } else if (k === 1) {
      // Przy wklęsłym rogu obie odległości do wspólnego końca są
      // identyczne na całym wycinku. Kosz wyznacza przecięcie połaci.
      let e=E[i1], eb=E[i2], d=d1, druga=d2;
      if(d2-d1<1e-6 && (e.p===i2 || e.n===i2)){
        const a=(e.ax-x-.5)*e.nx+(e.ay-y-.5)*e.ny;
        const b=(eb.ax-x-.5)*eb.nx+(eb.ay-y-.5)*eb.ny;
        if(a>0 && b>0){
          if(a<b){e=E[i2];eb=E[i1];}
          d=Math.max(a,b);
          druga=d+Math.abs(a-b);
        }
      }
      const [gnx, gny] = gladkaNormalna(e, x + 0.5, y + 0.5);
      const lum = -(gnx * 0.6 + gny * 0.8);
      let t = lum > 0.45 ? 4 : lum > 0.05 ? 3 : lum > -0.45 ? 2 : 1;
      const along = (x + 0.5 - e.ax) * e.ux + (y + 0.5 - e.ay) * e.uy;
      // Łączenia w płaszczyźnie połaci. Rzędy ton w ton, tylko wybrane
      // dachówki łapią światło. Żadnej regularnej siatki punktów.
      const polac=D.tony[t], rzad=D.wzor==='gont'?4:D.wzor==='lupek'?5:6;
      const r=Math.floor(d/rzad), pasmo=Math.floor(d)%rzad;
      if (PLASKI) {
        const P = op.dachPlaski && MATERIALY[op.dachPlaski] ? MATERIALY[op.dachPlaski].tony : DACHY_PLASKIE[op.seed & 3];
        c=d<1.6 ? P[4] : d<2.8 ? (lum>0 ? P[2] : P[0]) : d<5 && lum>0 ? P[1] : P[2];
        // Jedno pasmo świetlików w osi najdłuższej ściany.
        if(!op.dachPlaski && d>7){
          const a=x+.5-os.ax, b=y+.5-os.ay;
          const u=Math.floor(a*os.ux+b*os.uy), v=Math.floor(-a*os.nx-b*os.ny);
          if(v>=10 && v<=16 && u>=20 && u<os.L-9 && u%31<15 && u-u%31+15<os.L-9){
            const l=u%31;
            c=v===10 || !l ? P[4] : v===16 || l===14 ? P[0] : l%5===0 ? P[1] : v===11 ? SZYBA[1] : SZYBA[0];
          }
        }
      } else {
        c=polac;
        if(D.wzor==='blacha'){
          const szew=Math.floor(along+1024)%9;
          if(szew===0)c=spoiny[t];
          else if(szew===1)c=refleks[t];
        } else if(D.wzor!=='gladki'){
          if(pasmo===rzad-1)c=spoiny[t];
          else if(pasmo===0 && hash(Math.floor((along+3*(r%2))/8),r,op.seed)<.25)c=refleks[t];
        }
        const ea = e, dot = ea.nx * eb.nx + ea.ny * eb.ny;
        const roz=druga-d;
        if(d<1.6)c=lum>0?D.tony[4]:D.tony[2];
        else if(dot<LAGODNIE && roz<(dot<-.5?3:1.75)){
          const jasna=lum>-(eb.nx*.6+eb.ny*.8);
          c=roz<.85 ? D.tony[4] : jasna ? D.tony[3] : D.tony[0];
        }
      // Azja: kalenica i naroża jako gruba, okrągła drewniana belka łącząca połacie (cieniowana jak walec, jasna strona od światła).
      const wklesly = (ea.nx * (eb.ax - ea.ax) + ea.ny * (eb.ay - ea.ay)) > 0; // kosz (wklęsły narożnik) – bez belki
      const wSrodku = (e: Kraw) => { const t = (x + 0.5 - e.ax) * e.ux + (y + 0.5 - e.ay) * e.uy; return t > 0.5 && t < e.L - 0.5; };
      if (op.azja && d > 2.5 && dot < LAGODNIE && !wklesly && (wSrodku(ea) || wSrodku(eb))) {
        const roz = (druga-d), pol = dot < -0.5 ? 3.2 : 2.4;
        if (roz < pol) {
          const tt = roz / pol, jasna = -(ea.nx * 0.6 + ea.ny * 0.8) > -(eb.nx * 0.6 + eb.ny * 0.8);
          c = tt > 0.78 ? DREWNO_AZJA[0] : tt < 0.22 ? DREWNO_AZJA[3] : jasna ? DREWNO_AZJA[2] : DREWNO_AZJA[1];
          if (dot < -0.5) kalenica.push(i, j);
        }
      }
      if (dot > -0.5 && dot < 0.5 && (druga-d) < 0.75 && ((ea.nx * (eb.ax - ea.ax) + ea.ny * (eb.ay - ea.ay)) > 0)) c = D.tony[0]; // kosz (wklęsły narożnik L/U)
      }
      // Obrys domknięty także po skosie (na ukośnych krawędziach nie wychodzi przerywany).
    } else {
      // Rozwiązujemy rzut ściany w środku piksela. Przy nakładających się
      // skrzydłach wygrywa pierwsza powierzchnia za krawędzią widocznego dachu.
      const X=x+.5, Y=y+.5;
      let s=H+1, along=0, sc=-1;
      const kandydaci=pasy[pas(X,Y)];
      for(let n=0;n<kandydaci.length;n++){
        const a=kandydaci[n], e=sciany[a];
        const u=(X-e.ax-sk*(Y-e.ay))*plany[a].odw;
        if(u<0 || u>=e.L)continue;
        const z=Y-e.ay-e.uy*u;
        if(z>=0 && z<s){s=z; along=u; sc=a;}
      }
      // Schodkowy obrys maski może wystawać o piksel poza ścianę.
      if(sc<0 || s>H){o.px[j*W+i]=S.tony[0];continue;}
      const hh=Math.min(modelH-1,Math.floor((H-s)*modelH/H)), q={i1:sc}, e=sciany[sc], plan=plany[sc];
      const al=Math.floor(along);
      c=plan.baza;
      if(S.wzor==='cegla' || S.wzor==='kamien'){
        const h=S.wzor==='cegla'?4:5, r=Math.floor(hh/h);
        if(hh%h===0 || (al+4*(r%2))%(2*h+1)===0)c=plan.fuga;
      } else if(drewno && al%5===0)c=plan.fuga;
      let okno = false;
      if (op.poziom === undefined) { // stary układ: rzędy małych okien co 7 px wysokości, co 7 px wzdłuż ściany, z dala od narożników
        const pietra = H >= 14 ? 2 : 1;
        for (let f = 0; f < pietra; f++) {
          const lo = 3 + f * 7, m = Math.floor(along + (op.seed % 5)) % 7;
          if (hh >= lo && hh <= lo + 3 && m >= 2 && m <= 4 && along > 3 && along < e.L - 3) {
            const id = Math.floor((along + (op.seed % 5)) / 7) * 3 + f, swieci = !!op.noc && hash(id, q.i1 * 101 + f, op.seed + 157) < 0.30;
            zanotuj(q.i1, id, f, j * W + i);
            c = op.przejety ? oknoPrzejete(m - 2, lo + 3 - hh, 3, 4, id, f, op.seed, op.przejety, !!op.noc) : swieci ? (hh === lo + 3 || m === 2 ? SWIATLO[1] : SWIATLO[0]) : (hh === lo + 3 && m === 2 ? SZYBA[1] : SZYBA[0]);
            okno = true;
          }
          if (hh === lo - 1 && m >= 2 && m <= 4 && along > 3 && along < e.L - 3) c = S.tony[4];
        }
        if (op.drzwi) { const [dx, dy] = op.drzwi; if (drzwiI1 === q.i1) { const da = (dx - e.ax) * e.ux + (dy - e.ay) * e.uy; if (Math.abs(along - da) <= 2 && hh <= 6) { c = hh === 6 || Math.abs(along - da) > 1.5 ? hex('#3a2416') : hex('#6a4426'); okno = true; } } }
      } else {
        const p=plan, f=Math.min(NP-1,Math.floor(hh/L)), hl=hh-f*L;
        const ww=p.ramka, wb=Math.max(3,Math.round(.22*L));
        const wh=L-wb-3, v=hl-wb;
        const nr=Math.floor((along-p.margines)/p.krok);
        const mid=p.margines+(nr+.5)*p.krok;
        const u=Math.floor(along-mid+ww/2);
        const wejscie=sc===drzwiI1 && f===0;
        const naroze=Math.min(along,e.L-along);
        const snieg=op.snieg && (op.snieg>.65 || hash(nr,sc,op.seed)<op.snieg);
        const belka=Math.abs(along-mid)>p.krok/2-1;
        if(naroze<2.6 && e.L>=10) {
          c=szach ? drew[1] : naroze<1 ? p.cien : hh%4===0 ? p.fuga : p.blask;
        } else if(szach && p.liczba && belka)c=drew[1];
        else if(szach && p.liczba && hl>1 && hl<L-2){
          const a=Math.abs(along-mid);
          if(a>ww/2+1 && Math.abs(a-(p.krok/2-1-(p.krok-ww-4)*hl/(2*L)))<.75)c=drew[1];
        } else if(!szach && p.liczba>=4 && belka && naroze>4){
          const sekcja=Math.round((along-p.margines)/p.krok);
          if(sekcja%3===0)c=along>mid?p.blask:p.cien;
        }

        // Cokół, gzyms z podcięciem, krawędź pokrycia i cień okapu.
        if(hh<3)c=hh===0?kam[0]:hh===1?kam[1]:kam[2];
        else if(hl===0)c=snieg?biel:listwa[2];
        else if(hl===L-1)c=f===NP-1?D.tony[0]:listwa[3];
        else if(hl===L-2)c=f===NP-1?cien:p.cien;
        else if(hl===L-3)c=p.cien;
        if(s<1+OK)c=D.tony[0];
        else if(s<2+OK)c=cien;

        // Wąskie widoczne boki tracą szprosy przed utratą całego okna.
        const otwor=p.wid*ww>=3.3 && nr>=0 && nr<p.liczba &&
          (!wejscie || Math.abs(mid-drzwiU)>(ww+dw)/2+2);
        if(otwor && u>=-3 && u<ww+3 && v>=-2 && v<=wh){
          const kra = Math.min(u,ww-1-u);
          const bul = !lokal && !op.przejety && SP>=2 && f>0 && hash(nr,sc+f,op.seed+5)<.2;
          const skos = luk && v>=wh-2 ? v-wh+2 : 0;
          if(bul){
            const r=Math.min(ww,wh)/2, d=(u-(ww-1)/2)**2+(v-(wh-1)/2)**2;
            if(d<=(r+1)**2){
              okno=true;
              if(d>r*r)c=cien;
              else if(d>(r-1.3)**2)c=u<v?MOSIADZ[3]:MOSIADZ[1];
              else {
                zanotuj(sc,nr,f,j*W+i);
                c=op.noc && hash(nr,sc*101+f,op.seed+157)<.3 ? SWIATLO[0] : SZYBA[u<ww/2 && v>=wh/2?1:0];
              }
            }
          } else if(kra>=-1 && v===-1)c=snieg?biel:listwa[3];
          else if(kra>=0 && v===-2)c=p.cien;
          else if(kra>=0 && v===wh)c=luk && kra===ww>>1 ? kam[3] : listwa[2];
          else if(v>=0 && v<wh){
            if(kra< -1 && okiennice && p.krok>=ww+7)c=zaluzja[v===1 || v===wh-2 ? 0 : 1];
            else if(kra===-1)c=u<0?p.cien:p.blask;
            else if(kra>=skos){
              okno=true;
              const podzial = p.wid*ww>=5.2 && u===(ww>>1) && (!lokal || f>0 || v<wh-3);
              if(kra===skos || v===0 || v===wh-1)c=kra===skos && u>0 && v<wh-1 ? listwa[1] : cien;
              else if(op.przejety)c=oknoPrzejete(u,wh-1-v,ww,wh,nr,f,op.seed,op.przejety,!!op.noc);
              else if(podzial || (wh>=8 && v===wh-4 && p.wid>.64))c=lokal?kam[2]:listwa[1];
              else {
                zanotuj(sc,nr,f,j*W+i);
                const odbicie=v<wh-2 && (v-u>=wh-6 || (lokal && u+v===ww-1));
                const swieci=op.noc && hash(nr,sc*101+f,op.seed+157)<.30;
                c=(swieci?SWIATLO:SZYBA)[odbicie?1:0];
              }
            }
          }
        }
        if(wejscie){
          const a=along-drzwiU, r=dw/2, z=hh+.5-(dh-r);
          const d=z<=0 ? Math.abs(a) : Math.sqrt(a*a+z*z);
          if(d<r+2){
            okno=true;
            const kol=Math.floor(a+r);
            if(hh<=1)c=hh===0?kam[1]:kam[3];
            else if(d>=r+1)c=a<0 || z>1 ? kam[3] : kam[1];
            else if(d>=r-1)c=cien;
            else if(kol===dw-3 && hh===Math.round(dh*.43))c=MOSIADZ[3];
            else if(kol===dw-3 && hh===Math.round(dh*.43)-1)c=drew[0];
            else if(hh===3 || hh===dh-4)c=drew[1];
            else c=drew[kol%3===0?1:a<0?3:2];
          }
        }
      }
      // rura
      for (const [ei, ra, zawor] of rury) if (ei === q.i1 && along >= ra && along < ra + 3) { c = MOSIADZ[along < ra + 1 ? 3 : along < ra + 2 ? 2 : 0]; if (hh % 5 === 2) c = MOSIADZ[0]; if (zawor && hh === Math.floor(H / 2)) c = hex('#b2453a'); if (zawor && hh === Math.floor(H / 2) + 1 && along < ra + 1) c = hex('#ece6d6'); okno = true; }
      // okno-bulaj (okrągłe, mosiężne) na budynkach steampunkowych
      if (op.poziom === undefined && okno && SP >= 2 && c !== MOSIADZ[0] && c !== MOSIADZ[1] && c !== MOSIADZ[3]) { const m = Math.floor(along + (op.seed % 5)) % 7, f = H >= 14 && hh > 9 ? 1 : 0, lo = 3 + f * 7;
        if (hh >= lo && hh <= lo + 3 && m >= 2 && m <= 4 && hash(Math.floor((along + (op.seed % 5)) / 7), f, op.seed + 5) < 0.3) { const cx = 3, cy = lo + 1.5, d = Math.hypot(m - cx, hh - cy); c = d > 1.2 ? MOSIADZ[2] : (op.noc ? SWIATLO[0] : SZYBA[1]); } }
      if (!okno && K(i, j - 1) === 1) c = S.tony[0];
      if (hh === 0 && !okno) c = S.tony[0];
      if (op.przejety && !okno) c = sadza(c, along, hh, modelH, q.i1, op.seed);
      // Ivy climbing from the ground in patches along the wall (in the wall's own coordinates, so it leans with it).
      if (op.bluszcz && hh > 0 && !okno) {
        const pas = Math.floor((along + q.i1 * 31) / 6), plama = hash(pas, q.i1, op.seed + 41);
        if (plama < op.bluszcz) {
          const gora = modelH * (0.3 + 0.7 * hash(pas, 2, op.seed + 43)) + (hash(Math.floor(along), 3, op.seed) - 0.5) * 4;
          const lisc = hash(Math.floor(along), hh, op.seed + 47);
          if (hh < gora && lisc > 0.22 + (hh / gora) * 0.25) c = BLUSZCZ[Math.floor(hash(Math.floor(along / 2), Math.floor(hh / 2), op.seed + 53) * 4) % 4];
        }
      }
    }
    if (k === 1 && op.przejety) c = dziuraWDachu(x, y, dd[j * W + i], op.seed, c);
    o.px[j * W + i] = c;
  }
  if (op.przejety) przyciemnijZajety(o, op.przejety);
  // Obwódka jako ciągła linia (właściciel 2.11.2026: „jedna ciągła wektorowa linia, a nie schodki”): tusz liczony
  // z prawdziwych odcinków obrysu (dach), podstawy ścian (obrys przesunięty o wysokość) i pionów w narożnikach.
  // Każdy piksel przy krawędzi dostaje tyle tuszu, ile wynika z jego odległości od linii – brzeg jest gładki,
  // kształt budynku bez zmian. Krawędź dach–ściana tak samo, cieńsza.
  if (op.snieg) osniezDach(o, kind, x0, y0, op.snieg);
  if (op.szron) oszronDach(o, kind, x0, y0, op.szron);
  obwodkaGladka(o, kind, W, Hh, x0, y0, pierscienie, H, sk, dachPierscienie);
  if (op.azja) laczenaAzja(o, kind, W, Hh, mask, kalenica);
  const para: [number, number, number][] = [];
  const put = (i: number, j: number, c: number) => { if (i >= 0 && j >= 0 && i < W && j < Hh) o.px[j * W + i] = c; };
  // Kotwy w osiach budynku, niezależne od kolejności pikseli po obrocie.
  const kotwa = (id:number, zapas:number, wolne?:(x:number,y:number,r:number)=>boolean) => {
    for(let n=0;n<24;n++){
      const u=hash(id,n,op.seed+87)*os.L;
      const v=4+hash(id,n,op.seed+88)*maxD*1.6;
      const x=Math.floor(os.ax+u*os.ux-v*os.nx)-x0;
      const y=Math.floor(os.ay+u*os.uy-v*os.ny)-y0;
      if(K(x,y)===1 && dd[y*W+x]>=zapas && (!wolne || wolne(x,y,zapas*1.6)))return [x,y] as [number,number];
    }
    return null;
  };
  const komin=op.komin && maxD>6 ? kotwa(0,4) : null;
  if(komin){
    const [x,y]=komin, C=MATERIALY.cegla.tony;
    for(let a=-2;a<=2;a++){
      put(x+a,y,OBRYS);
      for(let b=1;b<=4;b++)put(x+a,y-b,a===-2 || a===2?OBRYS:a===1?C[1]:C[3]);
      put(x+a,y-5,C[1]);
      put(x+a,y-6,Math.abs(a)<2?OBRYS:C[3]);
      put(x+a,y-7,(op.snieg??0)>.4?biel:C[4]);
    }
  }
  /** Pionowa rura wystająca ponad dach (3 px), z kołnierzem i kolanem; opcjonalnie para z wylotu. */
  const rurka = (i: number, j: number, wys: number, wPrawo: boolean, zPara: number) => {
    for (let k = 0; k < wys; k++) { put(i - 1, j - k, OBRYS); put(i, j - k, MOSIADZ[3]); put(i + 1, j - k, MOSIADZ[2]); put(i + 2, j - k, MOSIADZ[0]); put(i + 3, j - k, OBRYS); if (k % 5 === 3) { put(i, j - k, MOSIADZ[1]); put(i + 1, j - k, MOSIADZ[1]); put(i + 2, j - k, MOSIADZ[0]); } }
    const t = j - wys, d = wPrawo ? 1 : -1;
    for (let k = 0; k < 5; k++) { const ii = i + 1 + d * k; put(ii, t - 1, OBRYS); put(ii, t, MOSIADZ[3]); put(ii, t + 1, MOSIADZ[1]); put(ii, t + 2, OBRYS); }
    const ko = i + 1 + d * 5; for (let k = -1; k <= 2; k++) put(ko, t + k, MOSIADZ[k === -1 || k === 2 ? 0 : 2]);
    if (zPara) para.push([x0 + ko, y0 + t - 1, zPara]);
  };
  // rury ze ścian wystają ponad krawędź dachu
  if (SP >= 1) rury.forEach(([ei, ra], k) => { const e = sciany[ei]; const px = e.ax + e.ux * (ra + 1), py = e.ay + e.uy * (ra + 1);
    rurka(Math.round(px - x0) - 1, Math.round(py - y0), SP >= 3 ? 12 : 8, k % 2 === 0, SP >= 2 && k % 2 === 0 ? (SP >= 3 ? 32 : 24) : 0); });
  if(komin && SP>=1)para.push([x0+komin[0],y0+komin[1]-7,SP>=3?32:SP===2?24:16]);
  if (SP >= 1 || op.ozdoby) ozdoby();
  const RP = rng(op.seed * 61 + 5), czynne = (op.steampunk ?? 0) >= 3 ? 0.55 : 0.4;
  const zrodla: ZrodloPary[] = para.map(([x, y, r]) => { const dziala = RP() < czynne; return { x, y, rozmiar: r, okres: dziala ? 5 + RP() * 9 : 0, faza: RP() * 14, czas: 0.8 + RP() * 0.8 }; });
  if (op.przejety) { // dym z najgłębszego miejsca dachu (ze środka dziury, jeśli jest), prawie bez przerwy
    let bi = -1, bj = 0, bd = -1;
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (kind[j * W + i] === 1 && dd[j * W + i] > bd + hash(i, j, op.seed + 120) * 2) { bd = dd[j * W + i]; bi = i; bj = j; }
    if (bi >= 0) for (let n = 0; n < 2; n++) zrodla.push({ x: x0 + bi + n * 3, y: y0 + bj - 2 - n * 2, rozmiar: n ? 24 : 32, okres: 2.6 + n * 0.7, faza: n * 1.3 + hash(op.seed, n, 121) * 2, czas: 2.3 + n * 0.5, dym: true });
  }
  const okna: Okno[] = [];
  for (const [id, lista] of szyby) {
    const szklo: number[] = [];
    let sx = 0, sy = 0;
    for (const i of lista) {
      // Po bluszczu, rurach i ozdobach część okna może już być zasłonięta.
      if (!SZYBA.includes(o.px[i])) continue;
      const x = x0 + i % W, y = y0 + Math.floor(i / W);
      szklo.push(x, y); sx += x; sy += y;
    }
    const n = szklo.length / 2;
    if (n >= 3) okna.push({ x: sx / n, y: sy / n, szklo, parter: id.startsWith('0:') });
  }
  return { obraz: o, x0, y0, para: zrodla, okna };

  /**
   * Katalog ozdób steampunku (decyzja właściciela 5.10: „nie ograniczaj się do rur”). Losowany zestaw wg poziomu:
   * 1 → 1–2 drobne, 2 → 3–5, 3 → 6–9 (w tym duże na dachu). Każda ozdoba w rzucie gry, z obrysem, światło z lewej-góry.
   */
  function ozdoby() {
    const wybor = rng(op.seed * 131 + 7);
    let R=wybor, nrOzdoby=0;
    const I = hex('#2a2630'), I2 = hex('#3a3440'), I3 = hex('#55505c'), I4 = hex('#6e6878'), CZ = hex('#b2453a'), CZ2 = hex('#7a2a24'), BIEL = hex('#ece6d6'),
      MIEDZ = [hex('#5a2e18'), hex('#8a4a26'), hex('#b8683a'), hex('#d89058')], SZKLO = hex('#8ab8c8'), SZKLO2 = hex('#4a7088');
    const miejsca=sciany.map((e,i)=>({e,i})).filter(({e})=>e.L>=16);
    const zajete: [number, number][] = komin ? [komin] : [];
    let nrDachu=0;
    const wolne = (i: number, j: number, r: number) => !zajete.some(([a, b]) => Math.abs(a - i) < r && Math.abs(b - j) < r);
    /** punkt na ścianie (krawędź, położenie wzdłuż, wysokość nad ziemią) → piksel obrazu */
    const wpt = (e: typeof E[number], along: number, hh: number): [number, number] => [Math.round(e.ax + e.ux * along + (H - hh) * sk - x0), Math.round(e.ay + e.uy * along + (H - hh) - y0)];
    const naScianie = (): [Kraw, number] | null => {
      if(!miejsca.length)return null;
      const {e,i}=miejsca[Math.floor(R()*miejsca.length)], p=plany[i];
      const al=p.margines+Math.floor(R()*(p.liczba+1))*p.krok;
      if(p.wid<.6 || al<5 || al>e.L-5 || !przeswit(i,al))return null;
      if(i===drzwiI1 && Math.abs(al-drzwiU)<dw/2+9)return null;
      if(rury.some(([j,u])=>j===i && Math.abs(u+1.5-al)<5))return null;
      const [x,y]=wpt(e,al,H/2);
      if(K(x,y)!==2 || !wolne(x,y,7))return null;
      zajete.push([x,y]);
      return [e,al];
    };
    const naDachu = (r:number) => {
      const punkt=kotwa(++nrDachu,Math.max(4,r*.75),wolne);
      if(punkt)zajete.push(punkt);
      return punkt;
    };
    /** Rysunek grafika: podstawa (środek dolnej krawędzi) w (ci, cj), pod nim cień w prawo-dół (na ścianie 1 px, na dachu 3 px i ciemniej). */
    const stempel = (nazwa: string, ci: number, cj: number, naDach: boolean, sciana?: typeof E[number]): boolean => {
      const r = OZDOBY_RYS[nazwa];
      if (!r) return false;
      // On a wall the picture lies in the wall's plane (owner, 20 Nov 2026: „dekoracje muszą się zgrywać z kątem
      // ściany”): its across axis runs along the wall's edge, its up axis follows the walls' lean (−skos, −1).
      let ux = 1, uy = 0;
      if (sciana && !naDach) { ux = sciana.ux; uy = sciana.uy; if (ux < 0 || (Math.abs(ux) < 1e-6 && uy < 0)) { ux = -ux; uy = -uy; } }
      if (sciana && !naDach && ux >= 0.5) {
        // Pixel-art shear (like the windows): each column steps down along the wall, each row steps sideways with
        // the walls' lean; whole picture pixels move, none is resampled, so a 12 px clock stays a clock.
        const nachyl = uy / ux, wynik: [number, number, number][] = [], zajety = new Set<number>();
        for (let b = 0; b < r.o.h; b++) for (let a = 0; a < r.o.w; a++) {
          const c = r.o.px[b * r.o.w + a];
          if (!(c >>> 24)) continue;
          const al = a - r.bx, up = r.by - b;
          const i = ci + al - Math.round(up * sk), j = cj + Math.round(al * nachyl) - up;
          wynik.push([i, j, c]); zajety.add(j * W + i);
        }
        for (const [i, j] of wynik) {
          const k = (j + 1) * W + i + 1;
          if (zajety.has(k) || i + 1 >= W || j + 1 >= Hh) continue;
          const c = o.px[k];
          if (c >>> 24) o.px[k] = przyciemnij(c, 0.75);
        }
        for (const [i, j, c] of wynik) put(i, j, c);
        return true;
      }
      const ox = ci - r.bx, oy = cj - r.by, d = naDach ? 3 : 1, pel = (a: number, b: number) => a >= 0 && b >= 0 && a < r.o.w && b < r.o.h && (r.o.px[b * r.o.w + a] >>> 24) > 0;
      for (let b = 0; b < r.o.h + d; b++) for (let a = 0; a < r.o.w + d; a++) {
        if (pel(a, b) || !pel(a - d, b - d)) continue;
        const i = ox + a, j = oy + b;
        if (i < 0 || j < 0 || i >= W || j >= Hh) continue;
        const c = o.px[j * W + i];
        if (c >>> 24) o.px[j * W + i] = przyciemnij(c, naDach ? 0.6 : 0.75);
      }
      for (let b = 0; b < r.o.h; b++) for (let a = 0; a < r.o.w; a++) { const c = r.o.px[b * r.o.w + a]; if (c >>> 24) put(ox + a, oy + b, c); }
      return true;
    };
    /** Ozdoba ścienna z rysunku: podstawa na wysokości `hh` (obniżona, gdy rysunek nie mieści się pod okapem). Nie mieści się wcale → kod. */
    const naSciane = (nazwa: string, w: [typeof E[number], number], hh: number): boolean => {
      const r = OZDOBY_RYS[nazwa];
      if (!r || H < r.o.h + 3) return false;
      const [i, j] = wpt(w[0], w[1], Math.max(1, Math.min(hh, H - r.o.h - 1)));
      return stempel(nazwa, i, j, false, w[0]);
    };
    const kolo = (ci: number, cj: number, r: number, f: (d: number, i: number, j: number) => number | 0) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j); if (d > r + 0.3) continue; const c = f(d, i, j); if (c) put(ci + i, cj + j, c); } };

    // ——— na ścianie ———
    const manometr = () => { const w = naScianie(); if (!w) return; if (naSciane('manometr', w, H - 10)) return; const [i, j] = wpt(w[0], w[1], Math.max(5, H - 5));
      for (let k = 1; k <= 3; k++) put(i, j + k, MOSIADZ[1]);
      kolo(i, j, 3.6, (d, a, b) => d > 3.1 ? OBRYS : d > 2.2 ? (a + b < 0 ? MOSIADZ[3] : MOSIADZ[1]) : (a === 1 && b === -1) || (a === 0 && b === 0) || (a === 2 && b === -2) ? CZ2 : BIEL); };
    const zawor = () => { const w = naScianie(); if (!w) return; const hz = 3 + Math.floor(R() * 4); if (naSciane('zawor', w, hz - 3)) return; const [i, j] = wpt(w[0], w[1], hz);
      for (let k = 0; k < 4; k++) { put(i + k - 4, j + 2, MOSIADZ[2]); put(i + k - 4, j + 3, MOSIADZ[0]); } kolo(i, j - 1, 3.6, (d, a, b) => d > 3.1 ? OBRYS : d > 2.1 ? (a + b < 0 ? hex('#d86a52') : CZ) : (a === 0 || b === 0 || a === b) ? CZ2 : 0); put(i, j - 1, MOSIADZ[3]); };
    const zegar = () => { const w = naScianie(); if (!w || H < 10) return;
      const rz = OZDOBY_RYS.zegar;
      if (rz && H >= rz.o.h + 3) { // tarcza od grafika, wskazówki dorysowane (po zmniejszeniu znikały)
        const hb = Math.max(1, H - rz.o.h - 1), [i, j] = wpt(w[0], w[1], hb);
        stempel('zegar', i, j, false, w[0]);
        let t = rz.o.h, l = rz.o.w, rr = 0, bb = 0; // środek tarczy z nieprzezroczystych pikseli rysunku
        for (let y = 0; y < rz.o.h; y++) for (let x = 0; x < rz.o.w; x++) if (rz.o.px[y * rz.o.w + x] >>> 24) { t = Math.min(t, y); bb = Math.max(bb, y); l = Math.min(l, x); rr = Math.max(rr, x); }
        // Hands in the wall's plane too (the face is sheared along the wall by `stempel`).
        const e = w[0], skos = e.ux >= 0.5 || e.ux <= -0.5, n = skos ? (e.ux < 0 ? -e.uy / -e.ux : e.uy / e.ux) : 0, s2 = skos ? sk : 0;
        const pt = (al: number, up: number): [number, number] => [i + al - Math.round(up * s2), j + Math.round(al * n) - up];
        const [ci, cj] = pt(Math.round((l + rr) / 2) - rz.bx, rz.by - Math.round((t + bb) / 2));
        for (let k = 0; k <= 2; k++) put(ci - Math.round(k * s2), cj - k, OBRYS);
        put(ci + 1, cj + Math.round(n), OBRYS);
        return;
      } const [i, j] = wpt(w[0], w[1], H - 5);
      kolo(i, j, 4.4, (d, a, b) => d > 4 ? OBRYS : d > 3 ? (a + b < 0 ? MOSIADZ[3] : MOSIADZ[1]) : (a === 0 && b <= 0 && b >= -3) || (b === 0 && a >= 0 && a <= 2) ? OBRYS : hex('#f2ead2')); };
      const zebatka = () => { const w = naScianie(); if (!w) return; if (naSciane('zebatka', w, Math.round(H / 2 - 6))) return; const [i, j] = wpt(w[0], w[1], H / 2);
      kolo(i, j, 4.8, (d, a, b) => { const ang = Math.atan2(b, a), zab = Math.cos(ang * 8) > 0.3; if (d > (zab ? 4.6 : 3.6)) return 0; if (d < 1.4) return OBRYS; return d > 3.2 ? MOSIADZ[a + b < 0 ? 2 : 0] : MOSIADZ[a + b < 0 ? 3 : 1]; }); };
    const lampa = () => { const w = naScianie(); if (!w) return; if (naSciane(`lampa_scienna#${op.noc ? 1 : 0}`, w, H)) return; const [i, j] = wpt(w[0], w[1], Math.max(5, H - 3));
      for (let a = 0; a < 4; a++) put(i + a, j, I); put(i + 3, j - 1, I); for (let b = 1; b <= 6; b++) for (let a = 1; a <= 5; a++) put(i + a, j + b, a === 1 || a === 5 || b === 1 || b === 6 ? OBRYS : b === 2 ? MOSIADZ[2] : op.noc ? SWIATLO[1] : (a === 2 ? hex('#fff0b0') : hex('#e8d090'))); put(i + 3, j + 7, MOSIADZ[0]); };
    const rurkiPoziome = () => { const w = naScianie(); if (!w) return; const [e, al] = w, hh = 2 + Math.floor(R() * 3), dl = Math.min(e.L - al - 2, 10 + R() * 14);
      for (let t = 0; t < dl; t++) { const [i, j] = wpt(e, al + t, hh); put(i, j - 1, OBRYS); put(i, j, MOSIADZ[3]); put(i, j + 1, MOSIADZ[1]); put(i, j + 2, OBRYS); if (Math.floor(t) % 6 === 0) { put(i, j, MOSIADZ[0]); put(i, j + 1, MOSIADZ[0]); } } };
    const spodZiemi = () => { const w = naScianie(); if (!w) return; const [e, al] = w; const [gi, gj] = wpt(e, al, 0); const bi = gi + Math.round(e.nx * 4), bj = gj + Math.round(Math.max(e.ny, 0.3) * 4);
      kolo(bi, bj + 1, 2.6, (d) => (d > 2 ? OBRYS : d > 1.2 ? I3 : hex('#14121a')));
      for (let k = 0; k <= 4; k++) { put(bi - 1, bj - k, OBRYS); put(bi, bj - k, MOSIADZ[3]); put(bi + 1, bj - k, MOSIADZ[1]); put(bi + 2, bj - k, OBRYS); }
      for (let t = 0; t <= 4; t++) { const ii = bi + Math.round((gi - bi) * t / 4), jj = bj - 4 + Math.round((gj - 4 - (bj - 4)) * t / 4); put(ii, jj - 1, OBRYS); put(ii, jj, MOSIADZ[2]); put(ii, jj + 1, MOSIADZ[0]); }
      put(bi, bj - 2, MOSIADZ[0]); put(bi + 1, bj - 2, MOSIADZ[0]); if (R() < 0.5) para.push([x0 + bi, y0 + bj - 2, 16]); };
    const zbiornik = () => { const w = naScianie(); if (!w) return; const [e, al] = w; const [gi, gj] = wpt(e, al, 0); const bi = gi + Math.round(e.nx * 4) - 3, bj = gj + 3;
      for (let b = -12; b <= 0; b++) for (let a = 0; a < 7; a++) { const kraw = a === 0 || a === 6 || b === -12 || b === 0; const t = a < 2 ? 3 : a < 4 ? 2 : a < 6 ? 1 : 0; put(bi + a, bj + b, kraw ? OBRYS : (b === -9 || b === -3) ? MOSIADZ[0] : (b === -10 && a % 2) ? MOSIADZ[3] : MOSIADZ[t]); }
      for (let a = 1; a < 6; a++) put(bi + a, bj - 13, MOSIADZ[a < 3 ? 3 : 1]); put(bi + 3, bj - 14, OBRYS);
      kolo(bi + 3, bj - 6, 1.6, (d) => (d > 1.2 ? OBRYS : BIEL)); };
    const kratka = () => { const w = naScianie(); if (!w) return; const [e, al] = w; const [gi, gj] = wpt(e, al, 0); const bi = gi + Math.round(e.nx * 5), bj = gj + 4;
      for (let b = 0; b < 5; b++) for (let a = 0; a < 9; a++) put(bi + a, bj + b, a === 0 || b === 0 || a === 8 || b === 4 ? OBRYS : a % 2 ? I : I3); para.push([x0 + bi + 3, y0 + bj, 16]); };
    const poczta = () => { const w = naScianie(); if (!w) return; const [e, al] = w;
      for (let hh = 0; hh <= H; hh++) { const [i, j] = wpt(e, al, hh); put(i - 1, j, OBRYS); put(i, j, hh % 4 === 0 ? MOSIADZ[2] : SZKLO); put(i + 1, j, hh % 4 === 0 ? MOSIADZ[0] : SZKLO2); put(i + 2, j, OBRYS); }
      const [i, j] = wpt(e, al, 3); for (let b = -1; b <= 2; b++) for (let a = -1; a <= 3; a++) put(i + a, j + b, a === -1 || a === 3 || b === -1 || b === 2 ? OBRYS : MOSIADZ[b < 1 ? 3 : 1]); };
    // ——— na dachu ———
    const kociol = () => { const m = naDachu(10); if (!m) return; const [ki, kj] = m, kw = SP >= 3 ? 16 : 12, kh = SP >= 3 ? 9 : 7;
      for (let j = 0; j < kh; j++) for (let i = 0; i < kw; i++) { const brzeg = j === 0 || j === kh - 1 || i === 0 || i === kw - 1; const t = j < kh * 0.3 ? 3 : j < kh * 0.55 ? 2 : j < kh * 0.8 ? 1 : 0;
        put(ki - 6 + i, kj - 7 + j, brzeg ? OBRYS : (i === 3 || i === kw - 4) ? MOSIADZ[0] : (j === 2 && i % 3 === 1) ? MOSIADZ[3] : MOSIADZ[t]); }
      put(ki - 4, kj, OBRYS); put(ki + 3, kj, OBRYS); kolo(ki - 2, kj - 4, 1.6, (d) => (d > 1.2 ? OBRYS : BIEL));
      rurka(ki + kw - 8, kj - kh, 7, true, SP >= 3 ? 32 : 24); };
    const kominZel = () => { const m = naDachu(6); if (!m) return; const [ri, rj] = m;
      for (let jj = -14; jj <= 0; jj++) for (let ii = -1; ii < 4; ii++) put(ri + ii - 1, rj + jj, ii === -1 || ii === 3 ? OBRYS : jj <= -13 ? MOSIADZ[3] : jj === -6 ? MOSIADZ[1] : ii === 0 ? I4 : ii === 2 ? I : I2);
      para.push([x0 + ri, y0 + rj - 15, 32]); };
    const wentylator = () => { const m = naDachu(OZDOBY_RYS['wentylator#0'] ? 8 : 6); if (!m) return; const [wi, wj] = m;
      if (stempel(`wentylator#${op.seed % 3}`, wi, wj + 6, true)) return;
      kolo(wi, wj, 5, (d, ii, jj) => (d > 4.5 ? OBRYS : d > 3.6 ? MOSIADZ[ii + jj < 0 ? 3 : 1] : d < 1 ? MOSIADZ[2] : (Math.abs(ii - jj) <= 0.5 || Math.abs(ii + jj) <= 0.5 || ii === 0 || jj === 0) ? I4 : I)); };
    const luneta = () => { const m = naDachu(8); if (!m) return; const [i, j] = m;
      for (const [a, b] of [[-3, 0], [3, 0], [0, 2]]) for (let k = 0; k <= 4; k++) put(i + Math.round(a * k / 4), j - 4 + Math.round((b + 4) * k / 4), I); // trójnóg
      for (let k = 0; k < 16; k++) { const ii = i - 5 + k, jj = j - 4 - Math.round(k * 0.55); const g = k > 10 ? 1 : 0; put(ii, jj - 1 - g, OBRYS); put(ii, jj - g, MOSIADZ[3]); put(ii, jj, k < 4 ? MOSIADZ[1] : MOSIADZ[2]); put(ii, jj + 1, MOSIADZ[0]); put(ii, jj + 2, OBRYS); if (k % 5 === 4) { put(ii, jj, MOSIADZ[0]); put(ii, jj + 1, OBRYS); } }
      put(i + 11, j - 13, SZKLO); put(i + 11, j - 12, SZKLO2); put(i + 11, j - 11, SZKLO2); put(i - 6, j - 3, OBRYS); put(i - 6, j - 4, MOSIADZ[0]); };
    const kopula = () => { const m = naDachu(11); if (!m) return; const [i, j] = m;
      for (let b = -2; b <= 0; b++) for (let a = -7; a <= 7; a++) put(i + a, j + b, a === -7 || a === 7 || b === 0 ? OBRYS : I3);
      kolo(i, j - 3, 6.4, (d, a, b) => (b > 0 ? 0 : d > 5.9 ? OBRYS : (a === 1 || a === 2) && b < -1 ? hex('#14121a') : MIEDZ[Math.max(0, Math.min(3, Math.round(1.6 - (a + b) / 4)))])); };
    const zbiornikWody = () => { const m = naDachu(8); if (!m) return; const [i, j] = m;
      for (const a of [-3, 3]) for (let k = 0; k < 6; k++) put(i + a, j - k, I);
      for (let b = -14; b <= -6; b++) for (let a = -4; a <= 4; a++) put(i + a, j + b, a === -4 || a === 4 || b === -14 || b === -6 ? OBRYS : (b === -12 || b === -8) ? I2 : hex(['#765436', '#926c46', '#ae8858', '#5a3e28'][a < -1 ? 2 : a < 2 ? 1 : 0])); };
    const antena = () => { const m = naDachu(6); if (!m) return; const [i, j] = m;
      for (let k = 0; k < 14; k++) { put(i - 2, j - k, OBRYS); put(i - 1, j - k, k % 2 ? MIEDZ[3] : MIEDZ[1]); put(i, j - k, k % 2 ? MIEDZ[3] : MIEDZ[1]); put(i + 1, j - k, k % 2 ? MIEDZ[2] : MIEDZ[0]); put(i + 2, j - k, OBRYS); }
      kolo(i, j - 17, 3.2, (d, a, b) => (d > 2.7 ? OBRYS : a + b < -1 ? hex('#f0f4ff') : SZKLO)); for (const [a, b] of [[4, -20], [5, -21], [-4, -18], [-5, -19], [3, -14]]) put(i + a, j + b, hex('#d8e8ff')); };
    const swietlik = () => { const m = naDachu(7); if (!m) return; const [i, j] = m;
      kolo(i, j, 5.6, (d, a, b) => { const zab = Math.cos(Math.atan2(b, a) * 10) > 0.2; if (d > (zab ? 5.6 : 4.6)) return 0; return d > 3.8 ? MOSIADZ[a + b < 0 ? 3 : 1] : d > 3.2 ? OBRYS : (a + b < -1 ? SZKLO : SZKLO2); }); };
    const anemometr = () => { const m = naDachu(6); if (!m) return; const [i, j] = m;
      for (let k = 0; k < 13; k++) { put(i, j - k, I3); put(i + 1, j - k, I); }
      for (let a = -5; a <= 6; a++) put(i + a, j - 13, I3);
      for (const [a, b] of [[-6, -14], [6, -14], [0, -17]]) kolo(i + a, j + b, 1.8, (d, x) => (d > 1.4 ? OBRYS : x < 0 ? MOSIADZ[3] : MOSIADZ[1])); };

    const bulaj = () => { const w = naScianie(); if (w) naSciane('bulaj', w, H - 12); };
    const drobne = [manometr, zawor, lampa, rurkiPoziome, spodZiemi, kratka, zebatka];
    if (OZDOBY_RYS.bulaj && H >= 22) drobne.push(bulaj);
    const srednie = [zegar, zbiornik, poczta, kociol, wentylator, swietlik, spodZiemi, manometr];
    const duze = [luneta, kopula, zbiornikWody, antena, kominZel, anemometr, kociol];
    const losuj = (lista: (() => void)[], n: number) => {
      const l=lista.slice();
      for(let k=0;k<n && l.length;k++){
        // Pominięcie zasłoniętego zaworu nie zmienia kolejnych losowań.
        R=rng(op.seed*131+21+nrOzdoby++);
        l.splice(Math.floor(wybor()*l.length),1)[0]();
      }
    };
    if (op.ozdoby) { const mapa: Record<string, () => void> = { manometr, zawor, lampa, rurki_poziome: rurkiPoziome, rura_spod_ziemi: spodZiemi, kratka_z_para: kratka, zebatka, zegar, zbiornik_przy_scianie: zbiornik, poczta_pneumatyczna: poczta, kociol, wentylator, swietlik_zebaty: swietlik, luneta, kopula_obserwatorium: kopula, zbiornik_wody: zbiornikWody, antena_tesli: antena, komin_zelazny: kominZel, anemometr }; op.ozdoby.forEach((n) => mapa[n]?.()); return; }
    if (SP === 1) losuj(drobne, 1 + (wybor() < 0.5 ? 1 : 0));
    if (SP === 2) { losuj(srednie, 2 + Math.floor(wybor() * 2)); losuj(drobne, 1 + Math.floor(wybor() * 2)); }
    if (SP === 3) { losuj(duze, 2 + Math.floor(wybor() * 2)); losuj(srednie, 2 + Math.floor(wybor() * 2)); losuj(drobne, 2 + Math.floor(wybor() * 2)); }
  }
}

/** Cień rzucany w prawo-w dół: wpisuje 1 do `maska` (w×h, lewy-górny róg w świecie = (mx, my)) tam, gdzie pada cień budynku.
 *  Liczone przez rasteryzację obrysu i przesuwanie maski – szybkie (tylko obszar budynku). */
export function cienBudynku(pierscien: number[], wysokosc: number, maska: Uint8Array, mw: number, mh: number, mx: number, my: number) {
  const n = pierscien.length / 2;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (let i = 0; i < n; i++) { minX = Math.min(minX, pierscien[2 * i]); maxX = Math.max(maxX, pierscien[2 * i]); minY = Math.min(minY, pierscien[2 * i + 1]); maxY = Math.max(maxY, pierscien[2 * i + 1]); }
  const x0 = Math.floor(minX), y0 = Math.floor(minY), W = Math.ceil(maxX) - x0 + 1, H = Math.ceil(maxY) - y0 + 1;
  const fp = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const py = y0 + j + 0.5, xs: number[] = [];
    for (let i = 0; i < n; i++) { const ax = pierscien[2 * i], ay = pierscien[2 * i + 1], bx = pierscien[(2 * i + 2) % (2 * n)], by = pierscien[(2 * i + 3) % (2 * n)]; if ((ay > py) !== (by > py)) xs.push(ax + ((py - ay) * (bx - ax)) / (by - ay)); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) { const i = x - x0; if (i >= 0 && i < W) fp[j * W + i] = 1; }
  }
  const Hs = Math.round(wysokosc * 0.9);
  for (let k = 1; k <= Hs; k++) {
    const dx = k, dy = Math.round(k * 0.5);
    for (let j = 0; j < H; j++) { const yy = y0 + j + dy - my; if (yy < 0 || yy >= mh) continue;
      for (let i = 0; i < W; i++) { if (!fp[j * W + i]) continue; const xx = x0 + i + dx - mx; if (xx >= 0 && xx < mw) maska[yy * mw + xx] = 1; } }
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (fp[j * W + i]) { const yy = y0 + j - my, xx = x0 + i - mx; if (xx >= 0 && yy >= 0 && xx < mw && yy < mh) maska[yy * mw + xx] = 0; }
}

/** Kąty „pikselowe” (stopnie): krawędzie pod tymi kątami wychodzą w pixel arcie jako równe schodki. */
export const KATY_PIKSELOWE = [0, 26.565, 45, 63.435, 90, 116.565, 135, 153.435];

/**
 * Przyciąga budynek z OSM do najbliższego dozwolonego kąta (obrót wokół środka) i opcjonalnie
 * zamienia obrys na prostokąt o wymiarach zaokrąglonych do siatki (`siatka` px) – budynki stają się
 * powtarzalnymi „klockami”. Zwraca nowy pierścień. Najlepiej liczyć raz w build-map, nie w telefonie.
 */
export function przyciagnij(pierscien: number[], opcje: { katy?: number[]; prostokat?: boolean; siatka?: number } = {}) {
  const katy = opcje.katy ?? KATY_PIKSELOWE, siatka = opcje.siatka ?? 4, n = pierscien.length / 2;
  let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += pierscien[2 * i]; cy += pierscien[2 * i + 1]; } cx /= n; cy /= n;
  // kierunek budynku = kierunek najdłuższej ściany
  let best = -1, ang = 0;
  for (let i = 0; i < n; i++) { const dx = pierscien[(2 * i + 2) % (2 * n)] - pierscien[2 * i], dy = pierscien[(2 * i + 3) % (2 * n)] - pierscien[2 * i + 1]; const L = dx * dx + dy * dy; if (L > best) { best = L; ang = Math.atan2(dy, dx); } }
  let deg = ((ang * 180) / Math.PI % 180 + 180) % 180, cel = katy[0], bd = 999;
  for (const k of katy.concat([180])) { const d = Math.abs(deg - k); if (d < bd) { bd = d; cel = k % 180; } }
  const delta = ((cel - deg) * Math.PI) / 180, co = Math.cos(delta), si = Math.sin(delta);
  const out: number[] = [];
  for (let i = 0; i < n; i++) { const x = pierscien[2 * i] - cx, y = pierscien[2 * i + 1] - cy; out.push(cx + x * co - y * si, cy + x * si + y * co); }
  if (!opcje.prostokat) return out;
  // prostokąt w obróconym układzie: wymiary z rzutów, zaokrąglone do siatki, ta sama powierzchnia ±
  const a = (cel * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < n; i++) { const x = out[2 * i] - cx, y = out[2 * i + 1] - cy, u = x * ux + y * uy, v = x * vx + y * vy; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const W = Math.max(siatka * 2, Math.round((u1 - u0) / siatka) * siatka), H = Math.max(siatka * 2, Math.round((v1 - v0) / siatka) * siatka);
  const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  const P = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
  return P.flatMap(([u, v]) => [cx + (mu + u) * ux + (mv + v) * vx, cy + (mu + u) * uy + (mv + v) * vy]);
}

/** Upraszcza zamknięty pierścień (Douglas–Peucker): punkty bliżej niż `tol` od prostej znikają. */
export function uprosc(r: number[], tol: number): number[] {
  const n = r.length / 2;
  if (n <= 4) return r;
  // Dzielimy w najdalszym od pierwszego punkcie, każdą połowę upraszczamy osobno.
  let far = 0, fd = -1;
  for (let i = 1; i < n; i++) { const d = (r[2 * i] - r[0]) ** 2 + (r[2 * i + 1] - r[1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const keep = new Uint8Array(n); keep[0] = keep[far] = 1;
  const dp = (a: number, b: number) => {
    const ax = r[2 * a], ay = r[2 * a + 1], bx = r[2 * (b % n)], by = r[2 * (b % n) + 1];
    const L = Math.hypot(bx - ax, by - ay) || 1;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - r[2 * i + 1]) - (ax - r[2 * i]) * (by - ay)) / L; if (d > best) { best = d; bi = i; } }
    if (best > tol) { keep[bi] = 1; dp(a, bi); dp(bi, b); }
  };
  dp(0, far); dp(far, n);
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(r[2 * i], r[2 * i + 1]);
  return out.length >= 6 ? out : r;
}

/**
 * Ile wyraźnych załamań ma obrys po zgubieniu drobnych schodków (3 px): liczą się tylko ostre (skręt > 25°),
 * więc łuk rotundy z wieloma łagodnymi kątami nie jest „dziwny” (jej dach cieniuje się płynnie, `gladkaNormalna`).
 */
export const zalaman = (r: number[]) => {
  const u = uprosc(r, 3), n = u.length / 2;
  let ile = 0;
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n;
    const x1 = u[2 * i] - u[2 * a], y1 = u[2 * i + 1] - u[2 * a + 1], x2 = u[2 * b] - u[2 * i], y2 = u[2 * b + 1] - u[2 * i + 1];
    const c = (x1 * x2 + y1 * y2) / ((Math.hypot(x1, y1) * Math.hypot(x2, y2)) || 1);
    if (c < Math.cos((25 * Math.PI) / 180)) ile++;
  }
  return ile;
};
/** Granica „dziwności”: obrys z większą liczbą załamań dostaje dach z bryły uproszczonej (prosta kamienica ma 4–12). */
export const MAKS_ZALAMAN = 14;

/**
 * Bryła, z której liczy się dach: zwykły budynek – jego obrys; „dziwny” (poszarpany, zrośnięty z wielu części) –
 * obrys wygładzony (wygladz): łuki płynne, schodki i wypustki znikają, małe podwórka też.
 */
export function bryla(pierscienie: number[][]): number[][] {
  if (zalaman(pierscienie[0]) <= MAKS_ZALAMAN) return pierscienie;
  // „Dziwny” obrys (poszarpany, łuki, zrośnięte części): wygładzony jak ręką – łuki płynne (cieniują się
  // gładko, `gladkaNormalna`), długie ściany zostają proste, schodki i wypustki znikają; małe podwórka też.
  const z = wygladz(pierscienie[0]);
  const dz = pierscienie.slice(1).map(wygladz).filter((d) => d.length >= 6 && Math.abs(pole(d)) > 400);
  return [z, ...dz];
}

/** Pierścień próbkowany co 3 px, uśredniony dwa razy oknem ±4 próbek, potem bez zbędnych punktów (1 px). */
export function wygladz(r: number[]): number[] {
  const n = r.length / 2, pr: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = r[2 * i], ay = r[2 * i + 1], bx = r[2 * j], by = r[2 * j + 1];
    const k = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 3));
    for (let q = 0; q < k; q++) pr.push(ax + ((bx - ax) * q) / k, ay + ((by - ay) * q) / k);
  }
  let p = pr;
  const m = p.length / 2;
  if (m < 8) return r;
  for (let pass = 0; pass < 2; pass++) {
    const o: number[] = new Array(p.length);
    for (let i = 0; i < m; i++) {
      let sx = 0, sy = 0;
      for (let w = -4; w <= 4; w++) { const j = (i + w + m) % m; sx += p[2 * j]; sy += p[2 * j + 1]; }
      o[2 * i] = sx / 9; o[2 * i + 1] = sy / 9;
    }
    p = o;
  }
  return uprosc(p, 1);
}

function pole(r: number[]) { let a = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; }

/** Czy obrys jest prawie kołem (dużo wierzchołków, promień prawie stały, bez podwórek): środek i średni promień. */
export function okragly(r: number[], pierscieni: number): { cx: number; cy: number; r: number } | null {
  const n = r.length / 2;
  if (pierscieni > 1 || n < 10) return null;
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { cx += r[2 * i]; cy += r[2 * i + 1]; }
  cx /= n; cy /= n;
  let s = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const d = Math.hypot(r[2 * i] - cx, r[2 * i + 1] - cy); s += d; s2 += d * d; }
  const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m));
  return sd / m < 0.09 && m > 6 ? { cx, cy, r: m } : null;
}
