// Mur fortu jako osobny poziom (atlas, etap 6; decyzja właściciela 13.12.2026: „chodzenie po murze tak, jako osobny
// poziom narysowany jak piwnica, ale tłem jest obraz fortu z góry”). Bohater wchodzi po schodach od placu, idzie
// chodnikiem obronnym nad ulicami osady i schodzi przy wieży drugiej bramy. Poziom to mała mapa lochu (src/loch/mapa.ts,
// rodzaj 'dom' z flagą `mur`): podłoga = pas kratek wzdłuż muru, reszta = „woda” (zatrzymuje, ale nie zasłania widoku),
// tło = zdjęcie fortu zrobione kamerą gry tuż przed wejściem (bez mgły). Dane muru żyją tylko na tej stronie gry –
// niczego o pozycji na murze nie zapisujemy (jak pod ziemią).
import type { Frakcja } from '../content/przejete';
import { FORT, type StylMuru } from '../content/forty';
import type { Komnata, PlanLochu } from '../loch/plan';

export interface DaneMuru {
  /** Chodnik obronny: łamana w px mapy powierzchni (od schodów do zejścia). */
  chodnik: number[];
  /** Gdzie bohater stoi na powierzchni przy schodach i przy zejściu (powrót na mapę). */
  wejscie: { x: number; y: number };
  wyjscie: { x: number; y: number };
  /** Zdjęcie okolicy (canvas), jego lewy-górny róg w px mapy powierzchni i ile px zdjęcia na px mapy. */
  tlo: HTMLCanvasElement | null;
  tloX: number;
  tloY: number;
  tloSkala: number;
  nazwa: string;
  /** Mur kamienny (krasnoludy) albo palisada z bali (chorągwie) – wygląd balustrady. */
  kamien: boolean;
  /** Styl muru (mury obszarów świata) – kolory balustrady; brak = wg `kamien`. */
  styl?: StylMuru;
}

const MURY = new Map<number, DaneMuru>();
export const zapamietajMur = (seed: number, d: DaneMuru) => { MURY.set(seed, d); };
export const murFortu = (seed: number) => MURY.get(seed) ?? null;

/** Bok kratki muru (px mapy): 2 m – chodnik ma 2–3 kratki szerokości. */
export const T_MURU = 4;
const ZAPAS = 10;

/** Początek mapy muru w px powierzchni (lewy-górny róg kratki 0,0). */
export function poczatekMuru(d: DaneMuru) {
  let x0 = Infinity, y0 = Infinity;
  for (let i = 0; i < d.chodnik.length; i += 2) { x0 = Math.min(x0, d.chodnik[i]); y0 = Math.min(y0, d.chodnik[i + 1]); }
  return { x: Math.floor(x0 / T_MURU - ZAPAS) * T_MURU, y: Math.floor(y0 / T_MURU - ZAPAS) * T_MURU };
}

/**
 * Pomost wzdłuż chodnika (px lokalne mapy muru = px powierzchni − poczatekMuru): łamana, długości narastająco i połowa
 * szerokości zależna od miejsca na chodniku (lekko faluje). Ten sam kształt rysuje LochWnetrze i ten sam zatrzymuje kroki
 * (mapaLochu → city.przeszkoda), więc brzeg jest gładkim skosem zamiast schodków z kratek.
 */
export interface Pomost {
  c: number[];
  /** Długość chodnika od początku do każdego wierzchołka. */
  s: number[];
  /** Połowa szerokości pomostu w punkcie `s` chodnika. */
  pol: (s: number) => number;
  /** Największa możliwa połowa szerokości. */
  maks: number;
  /** Odległość punktu od osi chodnika i miejsce na chodniku najbliższego punktu osi. */
  odl: (x: number, y: number) => { d: number; s: number };
  /** Czy punkt leży na pomoście (z zapasem od balustrady). */
  na: (x: number, y: number, zapas?: number) => boolean;
}

const POMOSTY = new Map<number, Pomost>();

export function pomostMuru(seed: number, d: DaneMuru): Pomost {
  const byl = POMOSTY.get(seed);
  if (byl && byl.c.length === d.chodnik.length) return byl;
  const O = poczatekMuru(d);
  const c = d.chodnik.map((v, i) => v - (i % 2 ? O.y : O.x));
  const s = [0];
  for (let k = 0; k + 3 < c.length; k += 2) s.push(s[s.length - 1] + Math.hypot(c[k + 2] - c[k], c[k + 3] - c[k + 1]));
  const P = FORT.pomost, T = T_MURU;
  const fa = (seed % 997) * 0.37, fb = (seed % 613) * 0.91;
  const pol = (q: number) => T * (P.pol + P.fala[0] * Math.sin(q * 0.11 + fa) + P.fala[1] * Math.sin(q * 0.29 + fb));
  const maks = T * (P.pol + P.fala[0] + P.fala[1]);
  const odl = (x: number, y: number) => {
    let bd = Infinity, bs = 0;
    for (let k = 0, i = 0; k + 3 < c.length; k += 2, i++) {
      const ax = c[k], ay = c[k + 1], dx = c[k + 2] - ax, dy = c[k + 3] - ay, L = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
      const dd = Math.hypot(x - (ax + dx * u), y - (ay + dy * u));
      if (dd < bd) { bd = dd; bs = s[i] + u * (s[i + 1] - s[i]); }
    }
    return { d: bd, s: bs };
  };
  const na = (x: number, y: number, zapas = 0) => { const q = odl(x, y); return q.d <= pol(q.s) - zapas; };
  const p: Pomost = { c, s, pol, maks, odl, na };
  POMOSTY.set(seed, p);
  return p;
}

export function planMuru(seed: number, d: DaneMuru, frakcja: Frakcja, klasa: number): PlanLochu {
  const T = T_MURU;
  const O = poczatekMuru(d);
  let x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < d.chodnik.length; i += 2) { x1 = Math.max(x1, d.chodnik[i]); y1 = Math.max(y1, d.chodnik[i + 1]); }
  const w = Math.ceil((x1 - O.x) / T) + ZAPAS, h = Math.ceil((y1 - O.y) / T) + ZAPAS;
  const siatka = new Uint8Array(w * h);
  const c = d.chodnik.map((v, i) => v - (i % 2 ? O.y : O.x));
  // Kratki podłogi (miejsca stworów, schody, start): środek na pomoście z zapasem od balustrady.
  const pm = pomostMuru(seed, d);
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) if (pm.na((tx + 0.5) * T, (ty + 0.5) * T, FORT.pomost.zapas)) siatka[ty * w + tx] = 1;
  const kratka = (x: number, y: number) => {
    // Najbliższa kratka podłogi do punktu (px lokalne).
    let best = { x: 0, y: 0 }, bd = Infinity;
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) if (siatka[ty * w + tx]) {
      const dd = Math.hypot((tx + 0.5) * T - x, (ty + 0.5) * T - y);
      if (dd < bd) { bd = dd; best = { x: tx, y: ty }; }
    }
    return best;
  };
  const schody = kratka(c[0], c[1]);
  const zejscie = kratka(c[c.length - 2], c[c.length - 1]);
  // Start: dwie kratki w głąb chodnika od schodów (nie stoi się na nich – od razu wracałby dialog).
  const dx = c[2] - c[0], dy = c[3] - c[1], L = Math.hypot(dx, dy) || 1;
  const start = kratka(c[0] + (dx / L) * T * 3, c[1] + (dy / L) * T * 3);
  // Odcinki chodnika = „komnaty” (grupy warty): co ~14 kratek długości.
  const komnaty: Komnata[] = [];
  let dlugosc = 0;
  const odcinki: { x: number; y: number }[] = [];
  for (let k = 0; k + 3 < c.length; k += 2) {
    const sl = Math.hypot(c[k + 2] - c[k], c[k + 3] - c[k + 1]), n = Math.max(1, Math.ceil(sl / T));
    for (let u = 0; u < n; u++) { odcinki.push({ x: c[k] + ((c[k + 2] - c[k]) * u) / n, y: c[k + 1] + ((c[k + 3] - c[k + 1]) * u) / n }); }
    dlugosc += sl;
  }
  const CO = 14;
  const ile = Math.max(1, Math.floor(odcinki.length / CO));
  for (let i = 0; i < ile; i++) {
    const kawal = odcinki.slice(i * CO, (i + 1) * CO);
    let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
    for (const q of kawal) { ax = Math.min(ax, q.x); ay = Math.min(ay, q.y); bx = Math.max(bx, q.x); by = Math.max(by, q.y); }
    const sr = kawal[kawal.length >> 1];
    const kk = kratka(sr.x, sr.y);
    komnaty.push({ x0: Math.max(0, Math.floor(ax / T) - 2), y0: Math.max(0, Math.floor(ay / T) - 2), x1: Math.min(w, Math.ceil(bx / T) + 2), y1: Math.min(h, Math.ceil(by / T) + 2), cx: kk.x, cy: kk.y, glebokosc: ile > 1 ? i / (ile - 1) : 1, wejscie: i === 0, skarb: false, duza: true });
  }
  // Ściany (tu: „woda” poza chodnikiem) jako prostokąty: biegi kratek w wierszach.
  const sciany: [number, number, number, number][] = [];
  for (let ty = 0; ty < h; ty++) {
    let a = -1;
    for (let tx = 0; tx <= w; tx++) {
      const sk = tx < w && !siatka[ty * w + tx];
      if (sk && a < 0) a = tx;
      if (!sk && a >= 0) { sciany.push([a, ty, tx, ty + 1]); a = -1; }
    }
  }
  void dlugosc;
  return {
    rodzaj: 'dom', seed, w, h, T, siatka, komnaty, schody, start, skrzynia: start,
    poziom: 1, normalne: 1, ukryty: false, ukrytyPoziom: false, maSkrzynie: false,
    zejscie, ukryte: null, sciany, pochodnie: [], ozdoby: [], skala: 'zwykly', zyly: [],
    piwnica: null, klasa,
    dom: { frakcja, pieter: 1, maPiwnice: false, sciany: 'deski', steampunk: 0 },
    mur: { ox: O.x, oy: O.y },
  };
}
