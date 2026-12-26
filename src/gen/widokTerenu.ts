// „Popatrz” na prawdziwą rzeźbę terenu (właściciel, 24.12.2026: „zrób podobne dla pozostałych miejsc”): góry, wulkany, kaniony,
// jeziora, pustynie i wybrzeża z prawdziwych wysokości i prawdziwych barw (public/widoki, scripts/widoki/wypal.py).
// Daleki plan to siatka biegunowa wokół oka rysowana kolumnami od najbliższych do najdalszych; pierwszy plan (ziemia pod nogami,
// trawy, drzewa, bohater tyłem) ma zwykłą perspektywę. Czyste piksele, bez DOM-u i Phasera; podgląd: scripts/podglad-panoramy.ts.
import { unzlibSync } from 'fflate';
import { bayer, hash, hex, mieszaj, nowy, rgb, szum, OBRYS, type Obraz } from './wspolne';
import { drzewo } from './drzewa';
import { kolorPodloza, type OpcjePodloza, type Rodzaj } from './podloze';
import { runo, type Runo } from './runo';
import type { OdmianaTrawy } from './ziemie';

export interface DaneWidoku {
  na: number; nr: number; szer: number; az: number; oko: number; odl: number; r: number[]; krok: number[];
  h: Float32Array; pal: Uint8Array; kol: Uint8Array; pokr: Uint8Array;
}
export function czytajWidok(b: Uint8Array): DaneWidoku {
  const d = unzlibSync(b), n = new DataView(d.buffer, d.byteOffset).getUint32(0, true), g = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n))) as DaneWidoku;
  let p = 4 + n; const N = g.na * g.nr, pal = d.slice(p, p + 192); p += 192;
  const h = new Float32Array(N);
  for (let k = 0; k < g.nr; k++) for (let i = 0, v = 0; i < g.na; i++) { const q = k * g.na + i; v += ((d[p + N + q] << 8 | d[p + q]) << 16) >> 16; h[q] = v * g.krok[k] - g.r[k] ** 2 * 6.83e-8; }
  return { ...g, h, pal, kol: d.slice(p + 2 * N, p + 3 * N), pokr: d.slice(p + 3 * N, p + 4 * N) };
}

/** Jak pokazać miejsce (content/widoki.ts). Pominięte wartości dobierają się same z rzeźby. */
export interface KadrWidoku {
  /** Ziemia pod nogami i to, co na niej rośnie. */
  grunt?: Rodzaj; rosliny?: string[]; gesto?: number;
  /** Poziome warstwy skał co tyle metrów (kaniony). */
  warstwy?: number;
  /** Ile razy mocniejsze barwy; odległość (km), na której dal tonie w mgiełce. */
  barwa?: number; mgla?: number;
  /** Górna i dolna krawędź głównego motywu (tangens kąta nad poziomem oka); obrót w stopniach od celu. */
  gora?: number; dol?: number; obrot?: number; zoom?: number;
  /** Od ilu m n.p.m. leży śnieg (zdjęcie satelitarne bywa letnie). */
  snieg?: number;
  /** Las skalnych iglic wysokich na tyle metrów (Bryce, Zhangjiajie, Tsingy…); `co` = rozstaw w metrach, `od` = najbliżej. */
  iglice?: { m: number; co: number; od?: number; las?: boolean };
  /** Płaska woda aż po horyzont (solnisko po deszczu, morze, którego nie zna mapa pokrycia). */
  zalane?: boolean;
  /** O ile metrów kamera unosi się na końcu ponad oko (jeziora, wydmy). */
  dz?: number;
  /** Barwa wody, gdy ma być inna niż błękit. */
  woda?: string; morze?: boolean;
  dym?: { obrot?: number; e?: number; ile?: number; kolor?: string; lawa?: boolean };
  /** Gotowa panorama zamiast terenu (wnętrze, las) albo na nim (płaskie dziwy: horyzont w `TLO_HORYZONT`): public/widoki/rys. */
  tlo?: string; plaskie?: boolean;
  /** Bryły stojące w widoku: obrót (stopnie), dół w ułamku wysokości kadru pod jego środkiem, odbicie w wodzie. */
  motywy?: { id: string; a?: number; dol?: number; odbicie?: boolean; s?: number; /** Rysunek ciągnie się dalej w bok (odbity): z obu stron albo tylko w lewo. */ dalej?: 'oba' | 'lewo' | 'prawo'; /** Przesunięcie w ułamku wysokości kadru. */ x?: number }[];
  /** Strome skały dostają szczerby, których nie zna siatka. */
  ostre?: boolean;
  /** Barwa ziemi pod nogami, gdy ta z satelity nie pasuje. */
  ziemia?: string;
  gejzery?: { a?: number; dol?: number; h: number; co?: number; faza?: number }[];
  /** Kierunek słońca względem widoku (stopnie; −125 = z tyłu, z lewej). */
  slonce?: number;
}

const LUT = 24;
export interface ScenaTerenu {
  d: DaneWidoku; k: KadrWidoku; swiatlo: Float32Array; stromo: Uint8Array; barwy: Uint32Array; wodne: Uint32Array;
  f: number; cel: number; srodek: number; przed: Przedpole; tlo?: Obraz; bryly: { o: Obraz[]; a: number; e: number; odbicie: boolean; s: number; dalej?: 'oba' | 'lewo' | 'prawo' }[]; chmury: Uint8Array; jasno: number; seed: number;
}
const hashT = (() => { const o = new Float32Array(65536); for (let i = 0; i < 65536; i++) o[i] = hash(i & 255, i >> 8, 12); return o; })();
const losT = (x: number, y: number) => hashT[((y & 255) << 8) | (x & 255)];
/** Szybkie mieszanie barw (bez tablic pośrednich). */
const mx = (a: number, b: number, t: number) => { const u = 1 - t; return (0xff000000 | (((a >>> 16 & 255) * u + (b >>> 16 & 255) * t) << 16) | (((a >>> 8 & 255) * u + (b >>> 8 & 255) * t) << 8) | ((a & 255) * u + (b & 255) * t)) >>> 0; };
const PASY = (() => { const o = new Float32Array(4096); for (let i = 0; i < 4096; i++) o[i] = szum(i / 16 + 700, 5) - 0.5; return o; })();
interface Sprajt { o: Obraz[]; x: number; z: number; s: number }
interface Przedpole { ziemia: Obraz[]; sprajty: Sprajt[]; bohater: Obraz }

export const NIEBO = ['#3f86c4', '#5a9dd2', '#7db6de', '#a6cfe8', '#cde4ee', '#e9f1ee'].map(hex);
export const CHMURA = ['#b9c9d8', '#dbe6ec', '#f8fbfb'].map(hex);
export const lustro = (v: number, n: number) => { const m = ((v % (2 * n)) + 2 * n) % (2 * n); return m < n ? m : 2 * n - 1 - m; };

export function mipy(o: Obraz, ile = 4): Obraz[] {
  const out = [o];
  for (let k = 1; k < ile; k++) {
    const a = out[k - 1], b = nowy(Math.max(1, a.w >> 1), Math.max(1, a.h >> 1));
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      let n = 0, R = 0, G = 0, B = 0;
      for (let q = 0; q < 4; q++) { const c = a.px[Math.min(a.h - 1, y * 2 + (q >> 1)) * a.w + Math.min(a.w - 1, x * 2 + (q & 1))]; if (c >>> 24) { n++; R += c & 255; G += (c >>> 8) & 255; B += (c >>> 16) & 255; } }
      if (n >= 2) b.px[y * b.w + x] = ((255 << 24) | ((B / n) << 16) | ((G / n) << 8) | (R / n)) >>> 0;
    }
    out.push(b);
  }
  return out;
}
export function przytnij(o: Obraz): Obraz {
  let x0 = o.w, x1 = 0, y0 = o.h, y1 = 0;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.px[y * o.w + x] >>> 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < x0) return nowy(1, 1);
  const pol = Math.max(o.w / 2 - x0, x1 + 1 - o.w / 2), a = Math.max(0, Math.floor(o.w / 2 - pol)), w = Math.min(o.w - a, Math.ceil(pol * 2)), out = nowy(Math.max(1, w), Math.max(1, y1 - y0 + 1));
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.px[y * out.w + x] = o.px[(y + y0) * o.w + x + a];
  return out;
}

// Faktury liczone raz: drobny szum skały i korony drzew widzianych z daleka (jasny bok od lewej, ciemny pod spodem).
const T = 256;
const SKALA_T = (() => { const o = new Float32Array(T * T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) o[y * T + x] = szum(x / 9, y / 9) * 0.5 + szum(x / 3.4 + 50, y / 3.4) * 0.33 + hash(x, y, 5) * 0.17 - 0.5; return o; })();
/** Korony z daleka: rząd za rzędem, wysokość `H` px, jasny bok od lewej. */
function lasT(H: number, odst: number, rz: number) {
  const o = new Float32Array(T * T).fill(-0.6);
  for (let y = 0; y < T + H; y += rz) for (let n = 0; n < T / odst; n++) {
    const x = Math.floor(n * odst + hash(n, y, 6) * odst), yy = y + Math.floor(hash(n, y, 7) * rz * 0.8), w = H * (0.24 + hash(n, y, 8) * 0.12), to = (hash(n, y, 10) - 0.5) * 0.22;
    for (let j = 0; j < H; j++) { const u = (j + 1) / H, p = Math.ceil(w * Math.min(1, u * 1.15) * (H > 14 ? 0.72 + 0.28 * ((u * 4) % 1) : 1)); for (let i = -p; i <= p; i++) { const X = ((x + i) % T + T) % T, Y = ((yy - H + j) % T + T) % T; o[Y * T + X] = to + (i < 0 ? 0.32 : -0.18) * (0.5 + Math.abs(i) / (p + 1) * 0.6) + (hash(X >> 1, Y >> 1, 9) - 0.5) * 0.3 - u * 0.2; } }
  }
  return o;
}
const LAS_T = lasT(9, 5, 4), LAS_B = lasT(26, 13, 10);

/** Ziemia pod nogami i rośliny z tego, co satelita widzi tuż obok (gdy kadr nie mówi inaczej). */
export function gruntMiejsca(d: DaneWidoku, las: string[] = [], krzaki: string[] = []): { grunt: Rodzaj; rosliny: string[]; gesto: number } {
  const n = new Array(11).fill(0); let ile = 0, dalej = 0, lasD = 0;
  for (let q = 0; q < d.nr; q++) for (let i = 0; i < d.na; i += 6) { const p = d.pokr[q * d.na + i]; if (d.r[q] < 160) { if (p !== 8) { n[p]++; ile++; } } else if (d.r[q] < 900) { dalej++; if (p === 1) lasD++; } }
  const m = n.indexOf(Math.max(...n)), L = dalej ? lasD / dalej : 0;
  const grunt: Rodzaj = !ile ? 'gola' : m === 1 ? 'laka' : m === 7 ? 'lod' : m === 6 || m === 10 || m === 0 ? 'gola' : 'trawa';
  return { grunt, rosliny: grunt === 'lod' ? [] : L > 0.12 || m === 1 ? las : m === 2 || L > 0.02 ? krzaki : [], gesto: L > 0.5 ? 10 : L > 0.12 ? 7 : 4 };
}
function przygotujPrzedpole(k: KadrWidoku & { grunt: Rodzaj }, op: OpcjePodloza | undefined, runi: OdmianaTrawy, bohater: Obraz, seed: number): Przedpole {
  const N = 384, z = nowy(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) z.px[y * N + x] = kolorPodloza(k.grunt, x + seed % 911, y + seed % 677, op) | 0xff000000;
  if (k.ziemia) { const h = hex(k.ziemia), S = [0, 0, 0]; for (let i = 0; i < z.px.length; i += 7) for (let q = 0; q < 3; q++) S[q] += z.px[i] >>> q * 8 & 255; const n = Math.ceil(z.px.length / 7), m = S.map((v, q) => (h >>> q * 8 & 255) / Math.max(1, v / n)); for (let i = 0; i < z.px.length; i++) { const c = z.px[i]; z.px[i] = (0xff000000 | Math.min(255, (c >>> 16 & 255) * m[2]) << 16 | Math.min(255, (c >>> 8 & 255) * m[1]) << 8 | Math.min(255, (c & 255) * m[0])) >>> 0; } }
  const sprajty: Sprajt[] = [], rys = new Map<string, Obraz[]>(), gat = k.rosliny ?? [];
  for (let i = 0; i < (k.gesto ?? 7) && gat.length; i++) {
    const g = gat[Math.floor(hash(i, 1, seed) * gat.length)], v = Math.floor(hash(i, 2, seed) * 2), kl = `${g}:${v}`;
    let o = rys.get(kl);
    if (!o) { const t = drzewo(g, seed + v * 77, undefined, 'lato', 2 + v * 3), q = nowy(t.korona.w, t.korona.h); for (const L of [t.pien, t.korona]) for (let j = 0; j < q.px.length; j++) if (L.px[j] >>> 24) q.px[j] = L.px[j]; rys.set(kl, (o = mipy(przytnij(q)))); }
    sprajty.push({ o, x: (i & 1 ? 1 : -1) * (112 + hash(i, 3, seed) ** 1.4 * 190), z: -100 + hash(i, 4, seed) * 108, s: 1 });
  }
  const TR: [Runo, number][] = k.grunt === 'trawa' || k.grunt === 'laka' ? [['trawa_niska', 0.62], ['trawa_wysoka', 0.24], ['kwiaty', 0.14]] : k.grunt === 'gola' ? [['kamyk', 0.6], ['chrust', 0.4]] : k.grunt === 'las_lisciasty' || k.grunt === 'las_iglasty' ? [['paproc', 0.6], ['trawa_niska', 0.4]] : [];
  if (TR.length) for (let i = 0; i < (k.grunt === 'gola' ? 16 : 95); i++) {
    let u = hash(i, 11, seed), r = TR[0][0]; for (const [n, w] of TR) { r = n; if ((u -= w) < 0) break; }
    const kl = `${r}:${i % 9}`; let o = rys.get(kl);
    if (!o) { const q = nowy(32, 32); runo(q, 16, 28, r, seed + i * 31, 0, runi); rys.set(kl, (o = mipy(przytnij(q), 2))); }
    const x = (hash(i, 12, seed) - 0.5) * 560, zz = -120 + hash(i, 13, seed) * 158;
    if (Math.abs(x) < 26 && zz > -34 && zz < 12) continue;
    if (zz > krawedz(x) - 4) continue;
    sprajty.push({ o, x, z: zz, s: 1 });
  }
  sprajty.sort((a, b) => b.z - a.z);
  return { ziemia: mipy(z, 5), sprajty, bohater: przytnij(bohater) };
}
const KRAW = (() => { const o = new Float32Array(4096); for (let i = 0; i < 4096; i++) { const x = i - 2048; o[i] = 34 + (szum(x / 60 + 50, 7) - 0.5) * 30 + (szum(x / 9 + 50, 3) - 0.5) * 6; } return o; })();
const krawedz = (x: number) => KRAW[Math.max(0, Math.min(4095, Math.round(x) + 2048))];

export function przygotujTeren(d: DaneWidoku, k: KadrWidoku, bohater: Obraz, jasno: number, op?: OpcjePodloza, runi: OdmianaTrawy = 'zwykla', seed = 1, las?: string[], krzaki?: string[], rys: Record<string, Obraz> = {}): ScenaTerenu {
  const N = d.na * d.nr, kol = d.kol.slice(), pokr = d.pokr.slice(), hz = k.zalane ? d.h.slice() : d.h;
  // Zalana równina jest płaska: poziom wody, która już tu jest, a bez niej tuż pod nogami.
  const lustra: number[] = []; if (k.zalane) for (let i = 0; i < N; i += 7) if (pokr[i] === 8 && d.r[Math.floor(i / d.na)] < 6000) lustra.push(d.h[i]);
  lustra.sort((a, b) => a - b); const lustro = Math.min(-2, lustra.length > 20 ? lustra[lustra.length >> 1] : -4);
  // Śnieg wg wysokości, zalane równiny i kałuże mokradeł: dopisane do danych, reszta rysuje się zwyczajnie.
  for (let i = 0; i < N; i++) {
    const q = Math.floor(i / d.na), R = d.r[q], x = i % d.na;
    if (k.snieg && d.h[i] + d.oko + R * R * 6.83e-8 > k.snieg + (szum(x / 7, q / 5) - 0.5) * 420) { kol[i] = 64; pokr[i] = 7; }
    if (k.zalane && d.h[i] / R < 0.004 && R > 26) { pokr[i] = 8; hz[i] = lustro; }
    if (pokr[i] === 9 && R > 60 && szum(((x / d.na - 0.5) * R) / 60 + 400, R / 60) > 0.54) pokr[i] = 8;
  }
  d = { ...d, kol, pokr, h: hz };
  const { na, nr, r, h, pal } = d, da = d.szer / 180 * Math.PI / (na - 1), swiatlo = new Float32Array(na * nr), stromo = new Uint8Array(na * nr);
  // Słońce zza lewego ramienia modeluje grzbiety tak jak cienie w całej grze.
  const sa = (k.slonce ?? -118) / 180 * Math.PI, sx = Math.sin(sa) * 0.72, sz = Math.cos(sa) * 0.72, sy = 0.69;
  for (let q = 0; q < nr; q++) for (let i = 0; i < na; i++) {
    const a = Math.max(0, q - 1), b = Math.min(nr - 1, q + 1), l = Math.max(0, i - 1), p = Math.min(na - 1, i + 1);
    const gr = (h[b * na + i] - h[a * na + i]) / (r[b] - r[a]), gx = (h[q * na + p] - h[q * na + l]) / ((p - l) * da * r[q]);
    const kat = (i - (na - 1) / 2) * da, gX = gr * Math.sin(kat) + gx * Math.cos(kat), gZ = gr * Math.cos(kat) - gx * Math.sin(kat), n = Math.sqrt(1 + gX * gX + gZ * gZ);
    swiatlo[q * na + i] = Math.max(0, (sy - gX * sx - gZ * sz) / n);
    stromo[q * na + i] = Math.min(255, Math.hypot(gX, gZ) * 110);
  }
  // Barwy z satelity: jasność zdjęcia tylko w części (cienie liczymy sami), a nasycenie podniesione do palety gry.
  const barwy = new Uint32Array(68 * 6 * LUT), wodne = new Uint32Array(6 * LUT), sat = 1.16 * (k.barwa ?? 1), MG = hex('#c3d8e6'), CI = [0.36, 0.52, 0.7, 0.88, 1.06, 1.24];
  const P2 = new Uint8Array(204); P2.set(pal); P2.set([236, 240, 246, 206, 198, 184, 158, 112, 92, 140, 136, 136], 192);
  let sr = 0, ile = 0; for (let i = 0; i < na * nr; i += 7) if (d.pokr[i] !== 8 && d.pokr[i] !== 6) { const c = d.kol[i] * 3; sr += P2[c] * 0.3 + P2[c + 1] * 0.59 + P2[c + 2] * 0.11; ile++; }
  sr = ile ? sr / ile : 110;
  // 64 = śnieg, 65–67 = tynki i dachy miast.
  for (let c = 0; c < 68; c++) {
    const pal = P2, L = pal[c * 3] * 0.3 + pal[c * 3 + 1] * 0.59 + pal[c * 3 + 2] * 0.11, snieg = c === 64 || c < 64 && L > 168 && Math.max(pal[c * 3], pal[c * 3 + 1], pal[c * 3 + 2]) - Math.min(pal[c * 3], pal[c * 3 + 1], pal[c * 3 + 2]) < 24, cel = snieg ? 236 : Math.max(74, Math.min(196, 118 + (L - sr) * 0.62)), m = cel / Math.max(18, L);
    const [R, G, B] = [0, 1, 2].map((j) => cel + (pal[c * 3 + j] - L) * m * (snieg ? 0.7 : c > 64 ? 1 : sat));
    for (let t = 0; t < 6; t++) {
      const s = snieg ? [0.56, 0.68, 0.8, 0.92, 1.02, 1.08][t] : CI[t], zi = Math.max(0, 0.86 - s) * (snieg ? 0.5 : 0.34), cw = Math.max(0, s - 1);
      const K = rgb(R * s * (1 - zi * 0.55) + cw * 40, G * s * (1 - zi * 0.3) + cw * 26, B * s + zi * 58);
      for (let q = 0; q < LUT; q++) barwy[(c * 6 + t) * LUT + q] = mieszaj(K, MG, (q / (LUT - 1)) * 0.86);
    }
  }
  const WO = hex(k.woda ?? (k.morze ? '#23688f' : '#2b7f93'));
  for (let t = 0; t < 6; t++) for (let q = 0; q < LUT; q++) wodne[t * LUT + q] = mieszaj(t < 3 ? mieszaj(WO, hex('#0f3046'), (3 - t) * 0.2) : mieszaj(WO, hex('#e6fbff'), (t - 2) * 0.14), MG, (q / (LUT - 1)) * 0.7);
  // Kadr: grań motywu wysoko, jego podstawa nad ziemią pierwszego planu.
  const sr0 = (na - 1) / 2 + (k.obrot ?? 0) / 180 * Math.PI / da, pol = Math.round(14 / 180 * Math.PI / da);
  let gora = -9, dol = 0;
  for (let i = Math.max(0, Math.round(sr0 - pol)); i <= Math.min(na - 1, sr0 + pol); i++) { let m = -9; for (let q = 0; q < nr; q++) { if (r[q] < 160) continue; const e = h[q * na + i] / r[q]; if (e > m) { m = e; if (e < dol) dol = e; } } if (m > gora) gora = m; }
  const dzK = k.dz ?? 0; if (dzK) { gora -= dzK / 2500; dol -= dzK / 900; }
  gora = k.gora ?? gora; dol = k.dol ?? Math.max(dol, gora - 0.62, gora > 0.07 ? -0.1 - gora * 0.3 : -0.42);
  if (k.tlo) { gora = k.gora ?? (k.plaskie ? 0.13 : 0.29); dol = gora - 0.56; }
  const f = k.tlo ? 1 : Math.max(0.9, Math.min(4.4, 0.56 / Math.max(0.04, gora - dol))) * (k.zoom ?? 1);
  // Goła ziemia pod nogami w barwie tego, co leży dokoła.
  if (op?.flora) {
    let R = 0, G = 0, B = 0, n = 0;
    for (let q = 0; q < nr && r[q] < 260; q++) for (let i = 0; i < na; i += 3) { const x = q * na + i, c = kol[x] * 3; if (pokr[x] === 6 || pokr[x] === 2 || pokr[x] === 10) { R += P2[c]; G += P2[c + 1]; B += P2[c + 2]; n++; } }
    if (n > 60) { const L = (R * 0.3 + G * 0.59 + B * 0.11) / n, m = Math.max(92, Math.min(176, L)) / Math.max(20, L) / n; op = { ...op, flora: { ...op.flora, barwy: { c: rgb(R * m * 0.6, G * m * 0.6, B * m * 0.63), j: rgb(R * m * 1.16, G * m * 1.14, B * m * 1.08) } } }; }
  }
  const kk = { ...gruntMiejsca(d, las, krzaki), ...k };
  const chmury = new Uint8Array(512 * 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) chmury[y * 512 + x] = 255 * Math.min(1, Math.max(0, szum(x / 74 + seed % 50, y / 42 + 5) * 0.62 + szum(x / 27, y / 17 + 9) * 0.28 + szum(x / 9, y / 7) * 0.12));
  return { d, k: kk, swiatlo, stromo, barwy, wodne, f, cel: gora - 0.29 / f, srodek: sr0, przed: przygotujPrzedpole(kk, op, runi, bohater, seed), tlo: k.tlo ? rys[k.tlo] : undefined, bryly: (k.motywy ?? []).filter((q) => rys[q.id]).map((q) => ({ o: mipy(rys[q.id], 3), a: (sr0 - (na - 1) / 2) * da + (q.a ?? 0) / 180 * Math.PI + (q.x ?? 0) / f, e: gora - 0.29 / f - (q.dol ?? 0.2) / f, odbicie: !!q.odbicie, s: q.s ?? 1, dalej: q.dalej })), chmury, jasno, seed };
}

export interface KameraTerenu { /** Pierwszy plan. */ y: number; z: number; pochyl: number; /** Dal: przybliżenie (× wysokość kadru), środek kadru (tangens), obrót (rad), wysokość ponad oko (m). */ f: number; p: number; a: number; dz: number }
export const PANORAMA_MS = 12600;
const gladko = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * v * (v * (v * 6 - 15) + 10); };
/** Z góry jak w grze → za plecy bohatera → spojrzenie wędruje po widoku i zbliża się do motywu → ostatni kadr. */
export function kameraTerenu(s: ScenaTerenu, t: number): KameraTerenu {
  const lewo = Math.min(0.5, 0.62 / s.f), F0 = 0.86;
  const A: KameraTerenu = { y: 330, z: -150, pochyl: -1.08, f: F0, p: -1.87, a: -lewo * 0.5, dz: 0 };
  const C: KameraTerenu = { y: 46, z: -120, pochyl: -0.06, f: Math.min(1.15, s.f), p: Math.min(0.12, s.cel * 0.5), a: -lewo, dz: 0 };
  const G: KameraTerenu = { y: 54, z: -140, pochyl: -0.02, f: s.f * 1.22, p: s.cel + 0.04 / s.f, a: lewo * 0.35, dz: 2 + (s.k.dz ?? 0) };
  const K: KameraTerenu = { y: 62, z: -178, pochyl: -0.035, f: s.f, p: s.cel, a: 0, dz: 3 + (s.k.dz ?? 0) };
  const mix = (a: KameraTerenu, b: KameraTerenu, u: number) => Object.fromEntries((Object.keys(a) as (keyof KameraTerenu)[]).map((q) => [q, a[q] + (b[q] - a[q]) * u])) as unknown as KameraTerenu;
  if (t < 2700) return mix(A, C, gladko(t / 2700));
  if (t < 3000) return C;
  if (t < 7600) return mix(C, G, gladko((t - 3000) / 4600));
  if (t < 7900) return G;
  return mix(G, K, gladko((t - 7900) / 2500));
}

const cien = hex('#1b2238'), SREBRO = hex('#f2fdff');
export function rysujTeren(o: Obraz, s: ScenaTerenu, c: KameraTerenu, t: number) {
  const { w: W, h: H, px } = o, { d, k } = s, { na, nr, r, h } = d, cx = W / 2, cy = H / 2, da = d.szer / 180 * Math.PI / (na - 1);
  // Szeroki ekran nie może wyjść poza zapisany wycinek.
  const F = Math.max(c.f * H, (W + 8) / ((na - 3) * da)), maxA = ((na - 2) * da - W / F) / 2, a0 = Math.max(-maxA, Math.min(maxA, c.a + (s.srodek - (na - 1) / 2) * da)), p = c.p, KF = s.f * H;
  rysujNiebo(o, s, F, p, a0, t);
  const mgla = (k.mgla ?? 42) * 1000, ods = new Float32Array(nr), mg = new Uint8Array(nr);
  for (let q = 0; q < nr; q++) { ods[q] = 1 / r[q]; mg[q] = Math.min(LUT - 1, Math.round((1 - Math.exp(-r[q] / mgla)) * (LUT - 1))); }
  const igl = k.iglice, maska = new Uint8Array(H), od = new Int32Array(H);
  for (let i = 0; i < W; i++) {
    const kat = a0 + (i + 0.5 - cx) / F, A = kat / da + (na - 1) / 2, ia = Math.max(0, Math.min(na - 2, Math.floor(A))), u = Math.max(0, Math.min(1, A - ia));
    let ym = H, em = -1e9, ukryty = 0, eP = -1e9, nisko = 0, wody = 0;
    const kolT = Math.floor((kat + 9) * KF);
    for (let q = 0; q < nr; q++) {
      const n = q * na + ia; let hh = h[n] * (1 - u) + h[n + 1] * u - c.dz; const cls = d.pokr[u < 0.5 ? n : n + 1], R = r[q];
      // Poszarpana korona lasu na graniach.
      if (cls === 1 && 20 * ods[q] * KF < 26) { const c0 = kolT * R / (KF * 11), ci = Math.floor(c0), fr = Math.abs((c0 - ci) * 2 - 1); hh += (6 + 15 * losT(ci, q)) * (1 - fr * 0.85); }
      // Strome skały: żebra i szczerby, których nie zna siatka co kilkadziesiąt metrów.
      const sm = s.stromo[n]; if (k.ostre && sm > 96 && (cls === 6 || cls === 7 || cls === 10) && R > 420) hh += Math.min(90, sm - 96) * 1.1 * SKALA_T[(Math.floor(R / 21) & 255) * T + (Math.floor((kat + 9) * R / 13) & 255)];
      if (igl && R > (igl.od ?? 90) && cls !== 8) {
        const gx = kat * R / igl.co, gz = R / igl.co, ix = Math.floor(gx), iz = Math.floor(gz), los = losT(ix, iz), rx = gx - ix - 0.5, rz = gz - iz - 0.5;
        if (los > 0.28) hh += igl.m * los * Math.min(1, Math.max(0, 1.5 - (rx * rx + rz * rz) * (7 + 6 * losT(iz, ix))));
      }
      const e = hh * ods[q];
      if (e <= em) { if (!ukryty) { ukryty = q; nisko = e; } else if (e < nisko) nisko = e; eP = e; continue; }
      const y = Math.max(0, Math.ceil(cy - F * (e - p)));
      if (y < ym) {
        // Krawędź bliższego grzbietu na tle dalszego: ciemna kreska jak w całej grze.
        if (ukryty && ym < H && R > r[ukryty] * 1.12 && (em - nisko) * F > 2.2) { const w = ym * W + i; px[w] = mx(px[w], cien, 0.62 * (1 - mg[Math.max(0, ukryty - 1)] / LUT)); }
        const w0 = Math.max(0, q - 1) * na + ia, L0 = s.swiatlo[w0] * (1 - u) + s.swiatlo[w0 + 1] * u, L1 = s.swiatlo[n] * (1 - u) + s.swiatlo[n + 1] * u, st = s.stromo[n], hP = q ? h[w0] * (1 - u) + h[w0 + 1] * u : hh;
        const zas = Math.max(1e-6, e - eP), las = cls === 1, wielk = 20 * ods[q] * KF, mip = Math.max(0, Math.min(3, Math.round(Math.log2(7 / Math.max(1, wielk))))), ml = Math.max(0, mip), duze = wielk > 15, md = Math.max(0, Math.round(Math.log2(24 / wielk)));
        for (let j = y; j < ym; j++) {
          const ee = p + (cy - j - 0.5) / F, v = Math.max(0, Math.min(1, (ee - eP) / zas));
          const tv = Math.floor((9 - ee) * KF);
          if (cls === 8) { maska[j] = 1; od[j] = mg[q]; wody++; px[j * W + i] = 0; continue; }
          let sz: number;
          if (las && R > 220) sz = (duze ? LAS_B[((tv << md) & 255) * T + ((kolT << md) & 255)] : LAS_T[((tv << ml) & 255) * T + ((kolT << ml) & 255)]) * (wielk > 2.4 ? 0.5 : 0.28);
          else sz = SKALA_T[((st > 80 ? tv >> 1 : tv * 2) & 255) * T + ((st > 80 ? kolT : kolT >> 1) & 255)] * (cls === 7 ? 0.12 : st > 70 ? 0.52 : 0.3);
          let L = (L0 + (L1 - L0) * v) * 1.06 + sz;
          if (k.warstwy && st > 34) { const mt = hP + (hh - hP) * v + PASY[Math.floor(kat * 500 + 2000) & 4095] * k.warstwy * 0.6 + 9000, mw = mt / k.warstwy; L += (PASY[Math.floor(mw * 16) & 4095] * 0.62 + PASY[Math.floor(mw * 50) & 4095] * 0.34) * Math.min(1, st / 110); }
          const to = Math.max(0, Math.min(5, Math.floor(L * 5.1 + (bayer(i, j) - 0.5) * 0.9)));
          // Komórki siatki są większe niż piksel: kolor pobieramy z lekkim rozrzutem, żeby nie było kratki.
          const jj = losT(kolT, tv); let kc = d.kol[(jj < 1 - v && q ? w0 : n) + (losT(tv + 31, kolT) < u ? 1 : 0)];
          if (cls === 5 && R > 90) {
            // Domy: im bliżej, tym większe; dach, ściana, okna.
            const bw = KF * 11 / R; if (bw < 7) { const b = losT(kolT >> 2, tv >> 1); if (b > 0.42) kc = b > 0.8 ? 66 : b > 0.7 ? 67 : 65; }
            else if (bw < 60) { const bh = bw * 0.72, rz = Math.floor(tv / bh), kx = kolT / bw + (rz & 1) * 0.5, kk = Math.floor(kx), fx = kx - kk, fy = tv / bh - rz, b = losT(kk, rz); if (b > 0.5 && fx > 0.08 && fx < 0.92) { if (fy < 0.4) { if (Math.abs(fx - 0.5) < 0.24 + fy) kc = b > 0.75 ? 66 : 67; } else { const okno = fy > 0.56 && fy < 0.8 && Math.abs((fx * 3.4) % 1 - 0.5) < 0.22; if (!okno) kc = 65; } } }
          }
          px[j * W + i] = s.barwy[(kc * 6 + to) * LUT + mg[q]];
        }
        ym = y;
      }
      em = e; eP = e; ukryty = 0;
      if (y <= 0) break;
    }
    // Grań na tle nieba.
    if (ym > 0 && ym < H && px[ym * W + i]) px[ym * W + i] = mx(px[ym * W + i], cien, 0.34);
    if (wody) {
      const hor = cy + F * p;
      for (let j = 0; j < H; j++) if (maska[j]) {
        maska[j] = 0;
        const g = Math.max(0.0015, (j + 0.5 - hor) / F), fal = SKALA_T[((Math.floor(Math.log(g + 0.004) * 130 + t * 0.004) & 255)) * T + (Math.floor(kolT / (3 + g * 40) + t * 0.006) & 255)];
        const jl = Math.round(2 * hor - j + fal * (3 + g * 34)), odb = jl >= 0 && jl < j ? px[jl * W + i] : 0, to = Math.max(0, Math.min(5, Math.floor(2.4 + fal * 3.4 + bayer(i, j) * 0.8)));
        let q = s.wodne[to * LUT + od[j]];
        if (odb) q = mx(q, odb, Math.max(0.12, 0.62 - g * 1.6) * (k.morze ? 0.5 : 1));
        if (fal > 0.36 && bayer(i, j) > 0.55) q = mx(q, SREBRO, 0.6);
        px[j * W + i] = q;
      }
    }
  }
  if (s.tlo) rysujTlo(o, s, F, p, a0);
  for (const q of s.bryly) rysujBryle(o, s, q, F, p, a0, t);
  for (const q of k.gejzery ?? []) rysujGejzer(o, s, q, F, p, a0, t);
  if (k.dym) rysujDym(o, s, F, p, a0, t);
  rysujPrzedpole(o, s.przed, c, s.k.grunt === 'trawa' || s.k.grunt === 'laka');
  if (s.jasno < 1) { const n = (1 - s.jasno) * 0.58, NOC = hex('#101a38'); for (let i = 0; i < px.length; i++) px[i] = mx(px[i], NOC, n); }
}

function rysujNiebo(o: Obraz, s: ScenaTerenu, F: number, p: number, a0: number, t: number) {
  const { w: W, h: H, px } = o;
  for (let j = 0; j < H; j++) {
    const e = p + (H / 2 - j - 0.5) / F, w = j * W, n = Math.max(0, Math.min(4.99, 5 - Math.max(0, e) * 7.4)), g = e > 0.012 ? 300 / (e + 0.05) : 0;
    const zr = lustro(Math.floor(g * 0.5 + t * 0.006), 512) * 512, gest = 0.61 + (1 - Math.min(1, e * 5)) * 0.24;
    for (let i = 0; i < W; i++) {
      let c = NIEBO[Math.min(5, Math.floor(n + bayer(i, j) * 0.99))];
      if (g) { const a = s.chmury[zr + lustro(Math.floor(((a0 + (i - W / 2) / F) * g + t * 0.014) * 0.5) + 740, 512)] / 255 + (bayer(i, j) - 0.5) * 0.05; if (a > gest) c = CHMURA[a > gest + 0.13 ? 2 : a > gest + 0.05 ? 1 : 0]; }
      px[w + i] = c;
    }
  }
}

/** Wiersz panoramy, w którym leży horyzont płaskich dziwów (gen/tla.ts `rownina`). */
export const TLO_HORYZONT = 0.42;
/** Dane widoku bez terenu (jaskinie, lasy). */
export const PUSTY_TEREN: DaneWidoku = { na: 384, nr: 0, szer: 190, az: 0, oko: 0, odl: 0, r: [], krok: [], h: new Float32Array(0), pal: new Uint8Array(192), kol: new Uint8Array(0), pokr: new Uint8Array(0) };

function rysujTlo(o: Obraz, s: ScenaTerenu, F: number, p: number, a0: number) {
  const { w: W, h: H, px } = o, T0 = s.tlo!, q = 290 * s.f / F, x0 = T0.w / 2 + (a0 - (s.srodek - (s.d.na - 1) / 2) * s.d.szer / 180 * Math.PI / (s.d.na - 1)) * 290 * s.f, hor = s.k.plaskie ? H / 2 + F * p : H / 2 + F * (p - s.cel), y0 = s.k.plaskie ? T0.h * TLO_HORYZONT : T0.h / 2;
  for (let j = 0; j < H; j++) {
    const y = Math.floor(y0 + (j + 0.5 - hor) * q); if (y < 0) continue;
    const r = Math.min(T0.h - 1, y) * T0.w;
    for (let i = 0; i < W; i++) { const c = T0.px[r + Math.max(0, Math.min(T0.w - 1, Math.floor(x0 + (i + 0.5 - W / 2) * q)))]; if (c >>> 24) px[j * W + i] = c; }
  }
}
function rysujBryle(o: Obraz, s: ScenaTerenu, b: ScenaTerenu['bryly'][number], F: number, p: number, a0: number, t: number) {
  const { w: W, h: H, px } = o, sk = F / (290 * s.f) * b.s, m = Math.min(b.o.length - 1, Math.max(0, Math.round(Math.log2(1 / sk)))), M = b.o[m], q = sk * (1 << m), sx = W / 2 + (b.a - a0) * F, sy = H / 2 - F * (b.e - p), bw = M.w * q, bh = M.h * q, x0 = b.dalej && b.dalej !== 'prawo' ? 0 : Math.max(0, Math.round(sx - bw / 2)), x1 = b.dalej && b.dalej !== 'lewo' ? W : Math.min(W, Math.round(sx + bw / 2)), y0 = Math.max(0, Math.round(sy - bh)), y1 = Math.min(H, Math.round(sy)), kol = new Int32Array(W);
  // Poza rysunkiem odbicie lustrzane, tam i z powrotem.
  for (let i = x0; i < x1; i++) { let c = Math.floor((i + 0.5 - (sx - bw / 2)) / q); if (b.dalej) { const br = 4, w = M.w - br * 2, o2 = w * 2; c = (((c - br) % o2) + o2) % o2; if (c >= w) c = o2 - 1 - c; c += br; } kol[i] = Math.max(0, Math.min(M.w - 1, c)); }
  if (b.odbicie) for (let j = Math.max(0, y1); j < Math.min(H, y1 + bh * 0.6); j++) {
    const d = j - sy, f = SKALA_T[((Math.floor(d * 1.7 + t * 0.004)) & 255) * T + (Math.floor(t * 0.005) & 255)] * (3 + d * 0.12), r = Math.floor((bh - d * 1.05 - f) / q); if (r < 0 || r >= M.h) continue;
    for (let i = x0; i < x1; i++) { const c = M.px[r * M.w + Math.max(0, Math.min(M.w - 1, Math.floor((i + 0.5 + f - (sx - bw / 2)) / q)))]; if (c >>> 24) px[j * W + i] = mieszaj(px[j * W + i], c, 0.42); }
  }
  for (let j = y0; j < y1; j++) { const r = Math.min(M.h - 1, Math.floor((j + 0.5 - (sy - bh)) / q)) * M.w; for (let i = x0; i < x1; i++) { const c = M.px[r + kol[i]]; if (c >>> 24) px[j * W + i] = c; } }
}

/** Słup wody i pary: przygotowanie (bulgocze), wybuch, opadanie; pod koniec ujęcia zawsze w pełni wysokości. */
function rysujGejzer(o: Obraz, s: ScenaTerenu, g: NonNullable<KadrWidoku['gejzery']>[number], F: number, p: number, a0: number, t: number) {
  const { w: W, h: H, px } = o, sk = F / (290 * s.f), okres = g.co ?? 6400, u = ((t - PANORAMA_MS + okres * 0.42 + okres * 20 + (g.faza ?? 0) * okres) % okres) / okres, moc = u < 0.12 ? 0.08 + szum(t / 90, 3) * 0.06 : u < 0.24 ? 0.1 + (u - 0.12) / 0.12 * 0.9 : u < 0.62 ? 1 - szum(t / 160, 5) * 0.12 : Math.max(0.05, 1 - (u - 0.62) / 0.26);
  const X = W / 2 + ((s.srodek - (s.d.na - 1) / 2) * s.d.szer / 180 * Math.PI / (s.d.na - 1) + (g.a ?? 0) / 180 * Math.PI - a0) * F, Y = H / 2 - F * (s.cel - (g.dol ?? 0.2) / s.f - p), HH = g.h * 290 * sk * moc, W1 = hex('#f7fdff'), W2 = hex('#bfe0ee'), W3 = hex('#8fbdd4');
  for (let j = Math.max(0, Math.floor(Y - HH * 1.12)); j < Math.min(H, Y); j++) {
    const v = (Y - j) / Math.max(1, HH), sz = (3 + v ** 1.4 * 13 + v * 3) * sk * (0.6 + moc * 0.5) * (g.h * 1.6);
    for (let i = Math.max(0, Math.floor(X - sz * 1.8)); i < Math.min(W, X + sz * 1.8); i++) {
      const d = Math.abs(i - X - v * v * 8 * sk) / sz, n = szum((i - X) / (3 * sk) + 60, (j + t * 0.16) / (9 * sk) + 40), w = 1.25 - d * 1.05 - Math.max(0, v - 0.82) * 3.4 + (n - 0.5) * 1.5;
      if (w <= bayer(i, j) * 0.8) continue;
      px[j * W + i] = mieszaj(px[j * W + i], n + (i < X ? 0.12 : -0.1) > 0.56 ? W1 : n > 0.36 ? W2 : W3, 0.9);
    }
  }
  // Para, która zostaje i odpływa.
  const n = Math.round(16 * Math.min(1.4, g.h * 2)), K = hex('#f4f8fa'), K2 = hex('#c3d3dc');
  for (let q = 0; q < n; q++) { const w = (t / 7000 + q / n) % 1, R = (5 + w * 26 * Math.min(1.3, g.h * 1.8)) * sk, x = X + (w * 62 * g.h * 1.6 + Math.sin(q * 2.7 + w * 4) * 6) * sk, y = Y - HH * (0.55 + hash(q, 3) * 0.4) * Math.min(1, w * 3 + 0.4) - w * 26 * sk, a = Math.min(1, (1 - w) * 1.5) * 0.62; for (let j = Math.max(0, Math.floor(y - R)); j < Math.min(H, Math.min(Y, y + R)); j++) for (let i = Math.max(0, Math.floor(x - R)); i < Math.min(W, x + R); i++) { const dx = (i - x) / R, dy = (j - y) / R, z = 1 - dx * dx - dy * dy - (szum(i / 5 + q * 7, j / 5) - 0.5) * 0.7; if (z * 1.4 * a > bayer(i, j)) px[j * W + i] = mieszaj(px[j * W + i], dx + dy < 0.1 ? K : K2, 0.7); } }
}

/** Dym z krateru: kłęby rosną i odpływają z wiatrem; przy lawie od spodu świeci żar. */
function rysujDym(o: Obraz, s: ScenaTerenu, F: number, p: number, a0: number, t: number) {
  const D = s.k.dym!, { w: W, h: H, px } = o, a = ((D.obrot ?? 0) + (s.k.obrot ?? 0)) / 180 * Math.PI - a0, e = D.e ?? s.cel + 0.29 / s.f, x0 = W / 2 + a * F, y0 = H / 2 - F * (e - p), sk = F / (s.f * H), K = D.kolor ? hex(D.kolor) : hex('#e9eaee'), n = Math.round(26 * (D.ile ?? 1));
  for (let q = 0; q < n; q++) {
    const u = (t / 9000 + q / n) % 1, R = (4 + u * 30 * (D.ile ?? 1)) * sk, X = x0 + (u * u * 74 + Math.sin(q * 2.4 + u * 5) * 7 * u) * sk, Y = y0 - (u ** 0.8 * 84 - 2) * sk * (D.ile ?? 1), g = Math.min(1, (1 - u) * 1.7) * 0.9;
    for (let j = Math.max(0, Math.floor(Y - R)); j < Math.min(H, Y + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i < Math.min(W, X + R); i++) {
      const dx = (i - X) / R, dy = (j - Y) / R, v = 1 - dx * dx - dy * dy - (szum(i / 4 + q * 9, j / 4 - t / 300) - 0.5) * 0.7;
      if (v * 1.5 * g <= bayer(i, j)) continue;
      const c = mieszaj(K, dx + dy < -0.35 ? hex('#ffffff') : hex('#7d7f92'), dx + dy < -0.35 ? 0.5 : 0.2 + Math.max(0, dx + dy) * 0.28);
      px[j * W + i] = D.lawa && u < 0.3 ? mieszaj(c, hex('#ff7a2a'), (0.3 - u) * 2.2) : mieszaj(px[j * W + i], c, 0.88);
    }
  }
}

/** Ziemia pod nogami, rośliny i bohater tyłem (perspektywa z pochyleniem, jak pod wodospadem). */
export function rysujPrzedpole(o: Obraz, s: Przedpole, k: { y: number; z: number; pochyl: number }, trawa = false) {
  const { w: W, h: H, px } = o, cx = W / 2, cy = H / 2, f = H * 0.86, sin = Math.sin(k.pochyl), cos = Math.cos(k.pochyl);
  for (let j = 0; j < H; j++) {
    const v = (cy - j) / f, dy = sin + v * cos, dz = cos - v * sin, g = -k.y / dy;
    if (dy > -0.004 || g <= 0) continue;
    const z = k.z + dz * g; if (z > 70) continue;
    const krok = g / f, m = Math.min(4, Math.max(0, Math.round(Math.log2(krok)))), M = s.ziemia[m], r = lustro(Math.floor(z) >> m, M.h) * M.w;
    for (let i = 0; i < W; i++) {
      const x = (i - cx) * krok, kr = krawedz(x) - z + (trawa ? hash(Math.floor(x), 1, 21) * 4 : 0);
      if (kr < 0) continue;
      let c = M.px[r + lustro((Math.floor(x) + 1337) >> m, M.w)];
      if (kr < 1.6) c = mieszaj(c, OBRYS, 0.8); else if (kr < 5) c = mieszaj(c, hex('#f4e6b0'), 0.26);
      if (Math.hypot((x - 3) / 9, (z + 1) / 3.6) < 1) c = mieszaj(c, OBRYS, 0.45);
      px[j * W + i] = c;
    }
  }
  const postac = (mip: Obraz[], x: number, z: number, skala: number) => {
    const ay = -k.y, az = z - k.z, g = az * cos + ay * sin;
    if (g < 14) return;
    const sk = (f / g) * skala, m = Math.min(mip.length - 1, Math.max(0, Math.round(Math.log2(1 / sk)))), M = mip[m], q = sk * (1 << m), sx = cx + (f * x) / g, sy = cy - (f * (ay * cos - az * sin)) / g, bw = M.w * q, bh = M.h * q;
    if (sx + bw / 2 < 0 || sx - bw / 2 > W || sy < 0 || sy - bh > H) return;
    const x0 = Math.max(0, Math.round(sx - bw / 2)), x1 = Math.min(W, Math.round(sx + bw / 2)), y0 = Math.max(0, Math.round(sy - bh)), y1 = Math.min(H, Math.round(sy));
    for (let j = y0; j < y1; j++) { const r = Math.min(M.h - 1, Math.floor((j + 0.5 - (sy - bh)) / q)) * M.w; for (let i = x0; i < x1; i++) { const c = M.px[r + Math.max(0, Math.min(M.w - 1, Math.floor((i + 0.5 - (sx - bw / 2)) / q)))]; if (c >>> 24) px[j * W + i] = c; } }
  };
  for (const q of s.sprajty) if (q.z > 0) postac(q.o, q.x, q.z, q.s);
  postac([s.bohater], 0, 0, 1);
  for (const q of s.sprajty) if (q.z <= 0) postac(q.o, q.x, q.z, q.s);
}
