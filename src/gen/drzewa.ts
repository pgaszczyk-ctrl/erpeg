// Generator drzew i krzaków: korona, pień (też z zaciosem), pieniek, sadzonka, warstwa owoców, klatki wiatru.
// Port `buildCrown` z makiety, przeskalowany do docelowej wielkości (duży dąb ok. 96×112 px).
import { Obraz, nowy, hex, rng, hash, ustaw, wez, OBRYS, obrysuj, mieszaj } from './wspolne';

export type Ksztalt = 'kepy' | 'pietra' | 'zwisajaca' | 'kolumna' | 'plaska' | 'palma';
export type Kora = 'braz' | 'szary' | 'brzoza' | 'rudy' | 'ciemny';

export interface Gatunek {
  plotno: [number, number];
  r: number;          // promień korony (px)
  fy: number;         // spłaszczenie/wydłużenie korony w pionie
  kepy: number;       // ile kęp na obwodzie
  ksztalt: Ksztalt;
  pienH: number;      // ile pnia widać pod koroną
  pienW: number;      // szerokość pnia
  kora: Kora | null;
  paleta: string[];   // 5 odcieni liści od najciemniejszego
  sztywnosc: number;  // mnożnik wychylenia na wietrze
  owoc?: string;      // kolor owoców (drzewa owocowe)
  kwiaty?: string;    // kolor kwiatków (krzak kwitnący)
  sciecie: boolean;   // czy gatunek bywa do ścięcia (dostaje pień z zaciosem)
  lisciaste?: boolean; // gubi liście zimą, kwitnie wiosną, brązowieje jesienią (pory roku)
}

/** Pora roku dla wyglądu korony (content/poryRoku.ts; tu bez zależności, generator działa też w Web Workerze). */
export type PoraDrzewa = 'wiosna' | 'lato' | 'jesien' | 'zima';

const L = {
  dab: ['#1f3826', '#2d4f2f', '#3f6b38', '#5a8a44', '#7da556'],
  buk: ['#213a25', '#30562f', '#44743a', '#61924a', '#86b05c'],
  lipa: ['#28482b', '#3a6634', '#52853f', '#70a24f', '#98c066'],
  brzoza: ['#355c2c', '#4c843a', '#6ca64c', '#94c467', '#bcdc86'],
  olcha: ['#1d3424', '#2b4a2e', '#3c6436', '#567f44', '#739a52'],
  wierzba: ['#3a5a2e', '#557c3c', '#73a04c', '#98bf62', '#bcd884'],
  owocowe: ['#28492b', '#3b6936', '#548a42', '#72a652', '#97c46a'],
  sosna: ['#1a3433', '#264a43', '#376452', '#4f7e62', '#6c9a74'],
  swierk: ['#122826', '#1c3b35', '#294f43', '#3a6753', '#54826a'],
  jodla: ['#16302d', '#22443c', '#305a4b', '#43735d', '#5f8f74'],
  palma: ['#2c4a1e', '#3f6a26', '#5a8f30', '#7cb240', '#a6cf5a'],
  cyprys: ['#142a20', '#1e3b2b', '#2a4f37', '#3a6646', '#4f7e58'],
  krzak: ['#25412a', '#365e34', '#4c7c3e', '#69994d', '#8db766'],
};

export const GATUNKI: Record<string, Gatunek> = {
  dab:     { plotno: [96, 112], r: 38, fy: 0.82, kepy: 12, ksztalt: 'kepy', pienH: 24, pienW: 9, kora: 'braz', paleta: L.dab, sztywnosc: 1.3, sciecie: true, lisciaste: true },
  buk:     { plotno: [96, 112], r: 36, fy: 0.95, kepy: 13, ksztalt: 'kepy', pienH: 22, pienW: 8, kora: 'szary', paleta: L.buk, sztywnosc: 1.2, sciecie: true, lisciaste: true },
  lipa:    { plotno: [88, 112], r: 33, fy: 1.15, kepy: 12, ksztalt: 'kepy', pienH: 20, pienW: 8, kora: 'braz', paleta: L.lipa, sztywnosc: 1.3, sciecie: false, lisciaste: true },
  topola:  { plotno: [52, 150], r: 17, fy: 3.2, kepy: 12, ksztalt: 'kolumna', pienH: 32, pienW: 7, kora: 'szary', paleta: L.lipa, sztywnosc: 1.5, sciecie: false, lisciaste: true },
  brzoza:  { plotno: [64, 104], r: 23, fy: 1.35, kepy: 10, ksztalt: 'kepy', pienH: 30, pienW: 6, kora: 'brzoza', paleta: L.brzoza, sztywnosc: 2.1, sciecie: true, lisciaste: true },
  olcha:   { plotno: [72, 96],  r: 25, fy: 1.25, kepy: 10, ksztalt: 'kepy', pienH: 20, pienW: 6, kora: 'ciemny', paleta: L.olcha, sztywnosc: 1.4, sciecie: true, lisciaste: true },
  wierzba: { plotno: [96, 104], r: 34, fy: 0.75, kepy: 11, ksztalt: 'zwisajaca', pienH: 20, pienW: 9, kora: 'szary', paleta: L.wierzba, sztywnosc: 2.3, sciecie: false, lisciaste: true },
  jablon:  { plotno: [64, 72],  r: 25, fy: 0.8,  kepy: 10, ksztalt: 'kepy', pienH: 14, pienW: 6, kora: 'braz', paleta: L.owocowe, sztywnosc: 1.4, owoc: '#c8463a', sciecie: false, lisciaste: true },
  grusza:  { plotno: [64, 88],  r: 23, fy: 1.2,  kepy: 10, ksztalt: 'kepy', pienH: 16, pienW: 6, kora: 'ciemny', paleta: L.owocowe, sztywnosc: 1.4, owoc: '#c9b240', sciecie: false, lisciaste: true },
  sliwa:   { plotno: [56, 68],  r: 22, fy: 0.85, kepy: 9,  ksztalt: 'kepy', pienH: 13, pienW: 5, kora: 'ciemny', paleta: L.owocowe, sztywnosc: 1.5, owoc: '#5b3a7a', sciecie: false, lisciaste: true },
  sosna:   { plotno: [72, 120], r: 30, fy: 0.55, kepy: 10, ksztalt: 'plaska', pienH: 50, pienW: 6, kora: 'rudy', paleta: L.sosna, sztywnosc: 1.0, sciecie: true },
  swierk:  { plotno: [56, 112], r: 26, fy: 1, kepy: 7, ksztalt: 'pietra', pienH: 8, pienW: 4, kora: 'ciemny', paleta: L.swierk, sztywnosc: 0.8, sciecie: true },
  jodla:   { plotno: [60, 116], r: 28, fy: 1, kepy: 8, ksztalt: 'pietra', pienH: 9, pienW: 5, kora: 'szary', paleta: L.jodla, sztywnosc: 0.8, sciecie: true },
  kosodrzewina: { plotno: [64, 40], r: 28, fy: 0.42, kepy: 9, ksztalt: 'plaska', pienH: 0, pienW: 0, kora: null, paleta: L.swierk, sztywnosc: 0.9, sciecie: false },
  jalowiec:{ plotno: [28, 48],  r: 11, fy: 2.0, kepy: 0,  ksztalt: 'kolumna', pienH: 0, pienW: 0, kora: null, paleta: L.sosna, sztywnosc: 0.7, sciecie: false },
  // Klimat ciepły (raport 19.11.2026): palma = wysoki pień ze zwisającymi liśćmi, cyprys = wąska ciemna kolumna.
  palma:   { plotno: [80, 124], r: 30, fy: 0.5, kepy: 8, ksztalt: 'palma', pienH: 54, pienW: 5, kora: 'rudy', paleta: L.palma, sztywnosc: 1.8, sciecie: false },
  cyprys:  { plotno: [36, 126], r: 11, fy: 4.7, kepy: 0, ksztalt: 'kolumna', pienH: 9, pienW: 4, kora: 'braz', paleta: L.cyprys, sztywnosc: 0.6, sciecie: false },
  krzak:   { plotno: [40, 32],  r: 16, fy: 0.75, kepy: 7, ksztalt: 'kepy', pienH: 0, pienW: 0, kora: null, paleta: L.krzak, sztywnosc: 1.7, sciecie: false, lisciaste: true },
  krzak_kwitnacy: { plotno: [40, 32], r: 15, fy: 0.75, kepy: 7, ksztalt: 'kepy', pienH: 0, pienW: 0, kora: null, paleta: L.krzak, sztywnosc: 1.7, kwiaty: '#e8a0c0', sciecie: false, lisciaste: true },
};

/** Jesień: liście w brązach, rdzy i żółci (gatunek → 5 odcieni od najciemniejszego). */
const JESIEN: Record<string, string[]> = {
  dab: ['#3a2414', '#5e3a1c', '#7f5226', '#a06c34', '#c08c48'],
  buk: ['#43200f', '#6e3318', '#984a20', '#bf6a2c', '#dc8f42'],
  lipa: ['#4a3410', '#7a5718', '#a67c22', '#cfa232', '#ecc858'],
  topola: ['#543515', '#885118', '#b88023', '#dca730', '#f4d762'],
  brzoza: ['#4c3a10', '#7d6418', '#ad8e20', '#d6b832', '#f0dc66'],
  olcha: ['#2e2614', '#4b3e1e', '#685628', '#866f34', '#a38a44'],
  wierzba: ['#4a4214', '#71661e', '#978a2a', '#bcae3c', '#d8cc5c'],
  owocowe: ['#4a1e14', '#73301c', '#9c4a24', '#c06a30', '#d98e48'],
  krzak: ['#3e1a16', '#64281e', '#8a3c26', '#ad5630', '#c87842'],
};
/** Wiosna: świeże, jaśniejsze liście i kwiaty (drzewa owocowe gęsto białe/różowe, reszta drobne bazie). */
const KWIATY_WIOSNY = { owocowe: ['#f6f0f2', '#f2bcd0'], inne: ['#e8eec0', '#f4f0d8'] };

const KORA: Record<Kora, string[]> = {
  braz: ['#2e211b', '#46321f', '#5e4430', '#7a5a3e', '#97754f'],
  szary: ['#34302e', '#4c4744', '#67615b', '#847d74', '#a39b90'],
  brzoza: ['#3a3631', '#9a9488', '#c9c3b5', '#e2dccf', '#f3efe5'],
  rudy: ['#3d231b', '#5e3424', '#844a2f', '#a6633d', '#c4824f'],
  ciemny: ['#241a16', '#382a21', '#4c392c', '#634b39', '#7c614b'],
};
const DREWNO = ['#8f6638', '#c79a5c', '#e2c08a', '#f1dcae'];

export interface Drzewo {
  korona: Obraz; pien: Obraz; pienZacios: Obraz | null; pieniek: Obraz; sadzonka: Obraz; owoce: Obraz | null;
  /** punkt stania (środek podstawy pnia) w płótnie */ kotwica: [number, number];
  /** wiersz górny i dolny korony (do klatek wiatru) */ koronaGora: number; koronaDol: number;
}

interface Ksztaltka { x: number; y: number; rx: number; ry: number; tier?: number }

/** Korona: kępy (koła) albo piętra (świerk), cieniowane z lewej-góry, z ciemną linią pod kępami i obrysem. */
function korona(g: Gatunek, w: number, h: number, cx: number, cy: number, r: number, seed: number, pora: PoraDrzewa = 'lato', nazwa = '', skos = 0, suchy = false) {
  const R = rng(seed);
  const o = nowy(w, h);
  const own = new Int16Array(w * h).fill(-1);
  const val = new Float32Array(w * h);
  const owocowe = !!g.owoc;
  const jesienna = g.lisciaste && pora === 'jesien' ? JESIEN[owocowe ? 'owocowe' : nazwa.startsWith('krzak') ? 'krzak' : nazwa] : undefined;
  let P = (jesienna ?? g.paleta).map(hex);
  if (g.lisciaste && pora === 'wiosna') P = P.map((c, i) => mieszaj(c, hex('#b8e070'), 0.12 + i * 0.03));
  const ton = hash(seed, 0, 330);
  P = P.map(c => mieszaj(c, ton < 0.5 ? hex('#092d35') : hex('#efcd64'), Math.abs(ton - 0.5) * 0.23));
  const ks: Ksztaltka[] = [];
  if (g.ksztalt === 'pietra') {
    const n = g.kepy, ry = Math.max(4, r * 0.32), krok = (r * 2.6) / n;
    for (let i = n - 1; i >= 0; i--) ks.push({ x: cx, y: cy + r * 0.9 - i * krok, rx: Math.max(3, r * (1 - i / (n + 0.4))), ry, tier: i });
  } else if (g.ksztalt === 'palma') {
    // Liście palmy: łuki od czubka pnia na boki, opadające końcami, każdy z drobnych elips.
    const n = g.kepy;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R() * 0.4, dlug = r * (0.85 + R() * 0.3);
      for (let t = 0.12; t <= 1; t += 0.09) {
        const rr = Math.max(2, r * 0.25 * (1 - t * 0.6));
        ks.push({ x: cx + Math.cos(a) * dlug * t, y: cy + Math.sin(a) * dlug * t * 0.45 + t * t * r * 0.55 - r * 0.15, rx: rr, ry: rr * 0.7 });
      }
    }
    ks.push({ x: cx, y: cy - r * 0.12, rx: r * 0.22, ry: r * 0.18 });
    ks.sort((a, b) => a.y - b.y);
  } else if (g.ksztalt === 'kolumna' && g.kora) {
    // Ostry czubek cyprysu, szersze barki i boczne kępy topoli.
    const topola = !!g.lisciaste;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, ry = r * g.fy * (0.13 + t * 0.09);
      const rx = r * (topola ? 0.32 + 0.61 * Math.sin(t * 2.85) : 0.14 + 0.77 * Math.sin(t * 2.3));
      const y = cy + (t * 1.65 - 0.85) * r * g.fy;
      ks.push({ x: cx, y, rx, ry });
      if (topola && i > 0) ks.push({ x: cx + (i % 2 ? 1 : -1) * rx * 0.62, y: y - ry * R(), rx: rx * 0.53, ry });
    }
  } else if (g.ksztalt === 'kolumna') {
    for (let i = 0; i < 5; i++) ks.push({ x: cx + (R() - 0.5) * 2, y: cy - r * 1.4 + i * r * 0.7, rx: r * (0.75 + 0.15 * Math.sin(i)), ry: r * 0.75 });
  } else {
    const fy = g.fy;
    ks.push({ x: cx, y: cy, rx: r * 0.62, ry: r * 0.62 * fy });
    for (let i = 0; i < g.kepy; i++) {
      const a = (i / g.kepy) * Math.PI * 2 + R() * 0.5, rr = r * (0.24 + R() * 0.24), d = (r - rr) * (0.72 + R() * 0.43);
      ks.push({ x: cx + Math.cos(a) * d * 0.96, y: cy + Math.sin(a) * d * fy, rx: rr, ry: rr * Math.max(0.75, Math.min(1.15, fy)) });
    }
    for (let i = 0; i < Math.round(g.kepy / 2); i++) {
      const a = R() * Math.PI * 2, rr = r * (0.26 + R() * 0.12), d = r * 0.4 * R();
      ks.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * fy - r * 0.15, rx: rr, ry: rr * Math.min(1.1, fy) });
    }
    ks.sort((a, b) => a.y - b.y);
  }
  // Maluj tylko prostokąt każdej kępy, w tej samej kolejności nakładania.
  for (let s = 0; s < ks.length; s++) {
    const c = ks[s];
    c.x += skos * (cy - c.y) / Math.max(1, r * g.fy);
    if (suchy && c.x > cx + r * 0.25) continue;
    if (suchy) c.rx *= 0.8;
    const dx = c.rx * 1.12, dy = c.ry * 1.12;
    const x1 = Math.min(w, Math.ceil(c.x + dx)), y1 = Math.min(h, Math.ceil(c.y + dy));
    const x0 = Math.max(0, Math.floor(c.x - dx)), y0 = Math.max(0, Math.floor(c.y - dy));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const px = x + 0.5, py = y + 0.5, k = y * w + x;
      const nx = (px - c.x) / c.rx, ny = (py - c.y) / c.ry;
      let inside = nx * nx + ny * ny < 1;
      if (c.tier !== undefined) inside = nx * nx + ny * ny < 1 + (hash(x >> 1, c.tier, seed) - 0.5) * 0.35 && ny > -1.5 && !(ny > 0.3 && (x + c.tier) % 4 === 0 && hash(x, c.tier, seed + 9) < 0.5);
      if (!inside) continue;
      own[k] = s;
      let v = -(nx * 0.6 + ny * 0.8) + (hash(x, y, seed) - 0.5) * 0.3;
      if (c.tier === undefined) v -= ((py - cy) / (r * Math.max(1, g.fy))) * 0.32 + 0.12;
      val[k] = v;
    }
  }
  // wierzba: zwisające pędy
  if (g.ksztalt === 'zwisajaca') {
    for (let x = Math.floor(cx - r * 0.95); x < cx + r * 0.95; x += 2) {
      let ystart = -1;
      for (let y = h - 1; y >= 0; y--) if (own[y * w + x] >= 0) { ystart = y; break; }
      if (ystart < 0) continue;
      const len = Math.min(h - ystart - 3, 3 + Math.floor(hash(x, 3, seed) * g.pienH));
      for (let j = 1; j <= len; j++) {
        const yy = ystart + j, xx = x + Math.round(Math.sin(j * 0.35 + x) * 0.6);
        if (yy >= h || xx < 0 || xx >= w) break;
        own[yy * w + xx] = ks.length; val[yy * w + xx] = (j % 3 === 0 ? 0.35 : 0.05) - (j / len) * 0.4 - (xx > cx ? 0.25 : 0);
      }
    }
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : own[y * w + x]);
  let gora = h, dol = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, s = own[k]; if (s < 0) continue;
    gora = Math.min(gora, y); dol = Math.max(dol, y);
    const v = val[k];
    let t = v > 0.62 ? 4 : v > 0.28 ? 3 : v > -0.08 ? 2 : v > -0.48 ? 1 : 0;
    // faktura liści: skupiska 2×2 jaśniejsze/ciemniejsze
    const lh = hash(x >> 1, y >> 1, seed + 3);
    if (t < 4 && v > -0.3 && lh < 0.16) t++;
    else if (t > 0 && lh > 0.9) t--;
    const below = at(x, y + 1);
    if (below > s && below < ks.length && v < 0.25 && hash(x >> 2, y, seed + 4) < 0.7) t = Math.max(0, t - 2); // cień nad kępą z przodu (przerywany, nie ciągła kreska)
    o.px[k] = P[t];
  }
  if (g.kwiaty && !(g.lisciaste && pora === 'jesien')) {
    const K = hex(g.kwiaty);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (own[y * w + x] >= 0 && hash(x, y, seed + 21) < 0.05 && val[y * w + x] > -0.3) o.px[y * w + x] = K;
  }
  // Wiosna: kwiaty na drzewach owocowych (gęste kępki 2×2, biel i róż), na reszcie drobne jasne bazie.
  if (g.lisciaste && pora === 'wiosna' && !g.kwiaty) {
    const [k1, k2] = (owocowe ? KWIATY_WIOSNY.owocowe : KWIATY_WIOSNY.inne).map(hex);
    const gest = owocowe ? 0.16 : 0.035;
    for (let y = 0; y < h - 1; y += 2) for (let x = 0; x < w - 1; x += 2) {
      if (own[y * w + x] < 0 || val[y * w + x] < -0.4 || hash(x >> 1, y >> 1, seed + 23) >= gest) continue;
      const c = hash(x, y, seed + 24) < 0.5 ? k1 : k2;
      o.px[y * w + x] = c;
      if (owocowe && own[y * w + x + 1] >= 0) o.px[y * w + x + 1] = c;
      if (owocowe && own[(y + 1) * w + x] >= 0) o.px[(y + 1) * w + x] = mieszaj(c, P[2], 0.35);
    }
  }
  obrysuj(o, OBRYS, () => P[0]);
  return { o, gora, dol };
}

function barwyKory(kora: Kora, seed: number) {
  const ton = hash(seed, 0, 331);
  return KORA[kora].map(hex).map(c => mieszaj(c, ton < 0.5 ? hex('#242033') : hex('#d39e65'),
    kora === 'brzoza' ? 0.025 : Math.abs(ton - 0.5) * 0.38));
}

function pien(g: Gatunek, w: number, h: number, cx: number, gora: number, seed: number, zacios: boolean, odchylenie = 0) {
  const o = nowy(w, h);
  if (!g.kora) return o;
  const K = barwyKory(g.kora, seed), tw = g.pienW, x0 = Math.round(cx - tw / 2), dol = h - 1;
  const os = (y: number) => x0 + Math.round(odchylenie * (dol - y) / Math.max(1, dol - gora));
  for (let y = gora; y <= dol; y++) {
    const korzen = y > dol - 3 ? (y - (dol - 3)) : 0; // rozszerzenie u podstawy
    for (let i = -korzen; i < tw + korzen; i++) {
      const x = os(y) + i, f = (i + korzen) / Math.max(1, tw + 2 * korzen - 1);
      let t = f < 0.25 ? 3 : f < 0.6 ? 2 : f < 0.85 ? 1 : 0;
      if (g.kora === 'brzoza') {
        t = f < 0.3 ? 4 : f < 0.8 ? 3 : 2;
        const plama = hash(seed, y >> 2, 332);
        if ((y & 3) === 1 && (plama < 0.5 ? f : 1 - f) < 0.25 + plama * 0.4) t = 0;
      }
      else if (hash(x, y >> 2, seed) < 0.22) t = Math.max(0, t - 1);
      if (g.kora === 'rudy' && y < gora + (dol - gora) * 0.7 && t > 1) t = Math.min(4, t + 1);
      ustaw(o, x, y, K[t]);
    }
  }
  if (g.kora === 'rudy') { // kilka sęków/gałązek sosny
    for (let b = 0; b < 3; b++) {
      const y = gora + 6 + Math.floor(hash(b, 1, seed) * (dol - gora) * 0.5), dir = b % 2 ? 1 : -1;
      for (let j = 1; j <= 3; j++) ustaw(o, os(y) + (dir > 0 ? tw - 1 + j : -j), y - j, K[1]);
    }
  }
  if (zacios) {
    const W = DREWNO.map(hex), y0 = Math.max(gora, dol - 11);
    for (let j = 0; j < 6; j++) {
      const szer = Math.max(1, Math.round(Math.min(j + 1, 6 - j) * 0.8 * Math.min(1, tw / 6)) + 1);
      for (let i = 0; i < szer; i++) ustaw(o, os(y0 + j) + i, y0 + j, j === 0 ? W[3] : j === 5 ? W[0] : i === szer - 1 ? W[1] : W[2]);
    }
  }
  obrysuj(o, OBRYS, (c) => c);
  return o;
}

function pieniek(g: Gatunek, w: number, h: number, cx: number, seed: number) {
  const o = nowy(w, h);
  if (!g.kora) return o;
  const K = barwyKory(g.kora, seed), W = DREWNO.map(hex), tw = g.pienW + 2, x0 = Math.round(cx - tw / 2), dol = h - 1;
  for (let y = dol - 4; y <= dol; y++) for (let i = 0; i < tw; i++) ustaw(o, x0 + i, y, K[i === 0 ? 3 : i === tw - 1 ? 0 : 2]);
  for (let i = 0; i < tw; i++) for (let j = 0; j < 3; j++) {
    const dx = (i - (tw - 1) / 2) / (tw / 2), dy = (j - 1) / 1.6, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= 1.05) ustaw(o, x0 + i, dol - 7 + j, d < 0.35 ? W[0] : d < 0.7 ? W[2] : W[1]);
  }
  obrysuj(o, OBRYS, (c) => c);
  return o;
}

/** Decyzja właściciela 4.10: drzewa 0,6 rozmiarów bazowych z GATUNKI (proporcje względem budynków) i gęściej. */
export const SKALA_DRZEW = 0.6;

// Szerokość, wysokość, grubość, odsłonięty pień, przechył, asymetria korony.
// 0 i 5 młode, 8 stary rozłożysty, 9 sporadyczny z posuszem.
const POKROJE = [
  [0.61, 0.72, 0.62, 0.78, -0.07, 0.12],
  [0.94, 1.04, 1.00, 1.14,  0.10, 0.16],
  [1.01, 0.88, 1.10, 0.76, -0.12, 0.21],
  [0.78, 1.10, 0.86, 1.20, -0.04,-0.13],
  [0.96, 0.96, 1.00, 1.00,  0.00,-0.04],
  [0.74, 0.64, 0.72, 0.69,  0.13,-0.18],
  [1.02, 1.02, 1.15, 0.90, -0.08,-0.15],
  [0.84, 0.91, 0.90, 1.05,  0.08,-0.22],
  [1.17, 0.93, 1.52, 0.85,  0.06, 0.12],
  [1.02, 0.90, 1.30, 1.05, -0.13,-0.19],
];

export const LICZBA_POKROJOW = POKROJE.length;

/** Cień liczymy w workerze bez generowania bitmapy stojącego drzewa. */
export function promienCienia(nazwa: string, wariant: number) {
  return GATUNKI[nazwa].r * SKALA_DRZEW * POKROJE[wariant][0] * 0.9;
}

export function drzewo(nazwa: string, seed: number, skala = SKALA_DRZEW, pora: PoraDrzewa = 'lato', wariant = 4): Drzewo {
  const g0 = GATUNKI[nazwa];
  const [sx, sy, grubosc, podstawa, pochylenie, skos] = POKROJE[wariant] ?? POKROJE[4];
  const pietra = g0.ksztalt === 'pietra', kolumna = g0.ksztalt === 'kolumna';
  const r = g0.r * skala * sx;
  const pienH = Math.round(g0.pienH * skala * podstawa);
  const odchylenie = Math.round(pochylenie * (pienH + r * 0.4) * (kolumna ? 0.45 : 1));
  const asymetria = skos * r * (kolumna ? 0.5 : 1);
  const ry = g0.r * skala * g0.fy * sy;
  const wysokosc = pietra ? r * 3.2 : kolumna && !g0.kora ? r * 4.6 : ry * 2.05;
  const w = 2 * Math.ceil(r * 1.13 + Math.abs(odchylenie) + Math.abs(asymetria) * 0.65 + 2);
  const h = Math.ceil(pienH + wysokosc + 3);
  const g: Gatunek = { ...g0, plotno: [w, h], r, fy: ry / r, pienH,
    pienW: g0.kora ? Math.max(g0.kora === 'brzoza' ? 3 : 2, Math.round(g0.pienW * skala * grubosc)) : 0,
    kepy: Math.max(pietra ? 4 : 6, Math.round(g0.kepy * (0.5 + skala / 2) * (0.7 + sx * 0.3))) };
  const cx = w / 2, x = cx + odchylenie;
  const cy = pietra ? h - pienH - r * 1.25 : kolumna && !g.kora ? h - r * 2.3 : h - pienH - ry * (kolumna ? 1 : 0.85);
  const gornyPnia = Math.round(!g.lisciaste ? (pietra ? h - pienH - 6 : cy) : h - pienH - ry * 0.24);
  const gole = !!g.lisciaste && pora === 'zima';
  const suchy = !!g.lisciaste && !!g.kora && wariant === 9;
  const k = gole ? galezie(g, w, h, x, gornyPnia, r, seed, asymetria, suchy)
    : korona(g, w, h, x, cy, r, seed, pora, nazwa, asymetria, suchy);
  const owoce = g.owoc && !gole ? warstwaOwocow(g, k.o, w, h, seed) : null;
  if (suchy && !gole) {
    const konary = galezie(g, w, h, x, gornyPnia, r, seed, asymetria, true);
    for (let i = 0; i < k.o.px.length; i++) k.o.px[i] ||= konary.o.px[i];
    k.gora = Math.min(k.gora, konary.gora);
    k.dol = Math.max(k.dol, konary.dol);
  }
  // Te trzy warstwy są używane tylko przez część drzew. Nie rezerwuj ich dla
  // każdej pory roku w każdym workerze, dopóki rzeczywiście nie są potrzebne.
  let sadzonka: Obraz | undefined, zacios: Obraz | undefined, sciety: Obraz | undefined;
  function zrobSadzonke() {
    const sg: Gatunek = { ...g, r: g.r * 0.32, pienH: 6, pienW: Math.max(2, Math.round(g.pienW / 3)) };
    const sad = nowy(w, h);
    if (g.kora) {
      const ss = korona(sg, w, h, cx, h - 6 - sg.r * Math.max(0.8, g.fy) * 0.85, sg.r, seed + 5);
      const sp = pien(sg, w, h, cx, Math.round(h - 6 - sg.r * 0.4), seed, false);
      for (let i = 0; i < sad.px.length; i++) sad.px[i] = ss.o.px[i] || sp.px[i];
    }
    return sad;
  }
  return {
    korona: k.o,
    pien: pien(g, w, h, cx, gornyPnia, seed, false, odchylenie),
    get pienZacios() { return g.sciecie ? (zacios ??= pien(g, w, h, cx, gornyPnia, seed, true, odchylenie)) : null; },
    get pieniek() { return sciety ??= pieniek(g, w, h, cx, seed); },
    get sadzonka() { return sadzonka ??= zrobSadzonke(); },
    owoce,
    kotwica: [Math.floor(cx), h - 1],
    koronaGora: k.gora, koronaDol: k.dol,
  };
}

/**
 * Gołe drzewo (zima): rozgałęzienia od szczytu pnia w obrysie, jaki miałaby korona – grubsze przy pniu,
 * na końcach pojedyncze piksele; jasny bok od lewej-góry. Krzak: pęk gałązek od ziemi.
 */
function galezie(g: Gatunek, w: number, h: number, cx: number, start: number, r: number, seed: number, skos: number, suchy: boolean) {
  const o = nowy(w, h);
  const R = rng(seed + 31), K = barwyKory(g.kora ?? 'ciemny', seed);
  const pion = g.ksztalt === 'kolumna', zwis = g.ksztalt === 'zwisajaca';
  const wysokosc = Math.min(start - 2, r * g.fy * (g.kora ? 1.48 : 1.1));
  const ciemna = K[g.kora === 'brzoza' ? 0 : 1];
  let gora = h, dol = 0;
  function punkt(x: number, y: number, c: number) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    o.px[y * w + x] = c;
    gora = Math.min(gora, y);
    dol = Math.max(dol, y);
  }
  // Rozwidlenie wyrasta z faktycznego załamania konaru. Próbkuj po dłuższej osi,
  // żeby nawet pionowe pędy topoli nie rozpadały się na pojedyncze kropki.
  function galaz(x: number, y: number, dx: number, dy: number, gr: number, poziom: number) {
    // Skracaj boczny pęd przed krawędzią tekstury, zamiast odcinać końcówkę.
    dx = Math.max(2 - x, Math.min(w - 3 - x, dx));
    const n = Math.ceil(Math.max(Math.abs(dx) + 3, Math.abs(dy)) * 1.7);
    const luk = (R() - 0.5) * Math.min(4, n * 0.19, x - 1, w - 2 - x);
    const fork = Math.floor(n * (0.36 + R() * 0.35));
    let fx = x, fy = y, ex = x, ey = y;
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      ex = Math.round(x + dx * t + luk * Math.sin(Math.PI * t));
      ey = Math.round(y + dy * t);
      if (j === fork) { fx = ex; fy = ey; }
      const szer = gr * (1 - 0.55 * t);
      if (szer > 1.6) punkt(ex - 1, ey, K[3]);
      if (szer > 1.1) punkt(ex + 1, ey, ciemna);
      punkt(ex, ey, szer > 1 ? K[2] : ciemna);
    }
    if (!poziom) {
      if (zwis && R() < 0.55) for (let j = 1, l = R() * 9; j < l; j++) punkt(ex, ey + j, K[2]);
      return;
    }
    const bok = (dx < 0 ? -1 : 1) * (R() < 0.5 ? -1 : 1);
    const rozstaw = r * (pion ? 0.17 : 0.26) * (0.65 + R() * 0.5);
    galaz(fx, fy, dx * 0.39 + bok * rozstaw, dy * (0.35 + R() * 0.38), gr * 0.55, poziom - 1);
    galaz(ex, ey, dx * 0.34 - bok * rozstaw * 0.55, dy * (0.16 + R() * 0.29), gr * 0.64, poziom - 1);
  }
  const n = pion ? 11 : 4 + Math.floor(R() * 4);
  const grubosc = Math.max(1, g.pienW * 0.59);
  const y = g.kora ? start + 1 : h - 2;
  const os = (t: number) => cx + skos * t;
  // Przewodnik biegnie przez wszystkie nasady pędów, również w wysokiej topoli.
  if (g.kora) {
    for (let j = 0; j <= Math.ceil(wysokosc * 0.7); j++) {
      const px = Math.round(os(j / wysokosc));
      punkt(px, y - j, K[2]);
      if (j < wysokosc * 0.43) punkt(px - 1, y - j, K[3]);
    }
    galaz(cx, y, skos, -wysokosc * 0.65, grubosc, 2);
  }
  for (let i = 0; i < n; i++) {
    const strona = i % 2 ? 1 : -1;
    const t = (i / n) * (pion ? 0.69 : g.kora ? 0.39 : 0);
    const zasieg = (1 - t) * (0.46 + R() * 0.31) * (pion ? 0.78 : 1);
    const dy = wysokosc * (pion ? 0.32 : 0.20 + 0.41 * t + R() * 0.22);
    const zlamana = suchy && strona > 0;
    galaz(os(t), y - wysokosc * t, strona * r * zasieg, -dy * (zlamana ? 0.63 : 1),
      grubosc * (1 - t), zlamana ? 1 : 2);
  }
  return { o, gora, dol };
}

function warstwaOwocow(g: Gatunek, kor: Obraz, w: number, h: number, seed: number) {
  const o = nowy(w, h), F = hex(g.owoc!), Fj = mieszaj(F, hex('#ffffff'), 0.45), Fc = mieszaj(F, hex('#1e1a24'), 0.45);
  let n = 0;
  for (let y = 2; y < h - 2 && n < 40; y++) for (let x = 2; x < w - 2; x++) {
    if (!(wez(kor, x, y) >>> 24) || !(wez(kor, x + 1, y + 1) >>> 24) || hash(x, y, seed + 11) > 0.018) continue;
    ustaw(o, x, y, Fj); ustaw(o, x + 1, y, F); ustaw(o, x, y + 1, F); ustaw(o, x + 1, y + 1, Fc); n++;
  }
  return o;
}

/** 5 klatek wiatru (−2…+2): wiersze korony przesunięte o całe piksele, góra najbardziej. Płótno szersze o 2×margines. */
export function klatkiWiatru(kor: Obraz, gora: number, dol: number, sztywnosc: number, margines = 6): Obraz[] {
  const out: Obraz[] = [];
  for (const k of [-2, -1, 0, 1, 2]) {
    const o = nowy(kor.w + 2 * margines, kor.h);
    for (let y = 0; y < kor.h; y++) {
      const rf = Math.max(0, Math.min(1, (dol - y) / Math.max(1, dol - gora)));
      const dx = Math.round(k * sztywnosc * (0.3 + 0.95 * rf));
      for (let x = 0; x < kor.w; x++) { const c = kor.px[y * kor.w + x]; if (c >>> 24) o.px[y * o.w + x + margines + dx] = c; }
    }
    out.push(o);
  }
  return out;
}
