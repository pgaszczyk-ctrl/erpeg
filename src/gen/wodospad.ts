// Wielki wodospad rysowany kodem (właściciel, 24.12.2026: „pokaż, jak wygląda wodospad, ma być wielki”).
// Ściana skalna stoi na ziemi jak budynek: kotwica = środek podstawy, wysokość liczona w postaciach bohatera, nie w metrach.
// Dwa obrazy: nieruchoma ściana (skała, półki z zielenią, krzewy na krawędzi) i KLATEK klatek wody.
// Bez Phasera i DOM-u, px generatora. Podgląd: scripts/podglad-wodospadow.ts.
import { nowy, hex, hash, szum, ustaw, mieszaj, bayer, OBRYS, type Obraz } from './wspolne';

export type SkalaWodospadu = 'tepui' | 'granit' | 'bazalt' | 'wapien' | 'czerwona';
export type ZielenWodospadu = 'dzungla' | 'las' | 'trawa' | 'brak';
export interface OpisWodospadu {
  /** Wysokość i szerokość wody u góry (px generatora). */
  h: number; w: number;
  skala: SkalaWodospadu; zielen: ZielenWodospadu;
  /** Progi: na jakiej części wysokości (od góry) woda uderza w półkę. */
  progi?: number[];
  /** Kilka strug zamiast jednej kurtyny. */
  strugi?: number;
  seed: number;
  /** Sama skała bez wody i rzeki (boczne urwiska w widoku spod wodospadu). */
  sucha?: boolean;
}
export const KLATEK_WODY = 6;
const OKRES = 48;

const SKALY: Record<SkalaWodospadu, string[]> = {
  tepui: ['#3a2a30', '#5c4242', '#7f5d50', '#a27c62', '#c49c78', '#dfc09a'],
  granit: ['#2c2f3a', '#454a56', '#626873', '#828891', '#a4a9ae', '#c6c9c8'],
  bazalt: ['#1f2028', '#30333b', '#454a50', '#5d6465', '#7a8179', '#989c8c'],
  wapien: ['#4a443c', '#6e6656', '#928871', '#b3a88c', '#d0c6a8', '#e8e0c6'],
  czerwona: ['#3e2020', '#643028', '#8a4632', '#ae6242', '#cc865c', '#e4ae80'],
};
const LISCIE: Record<ZielenWodospadu, string[]> = {
  dzungla: ['#11301f', '#1b4a2a', '#2f7038', '#4f9a48', '#7dc25f'],
  las: ['#16302a', '#25483a', '#3a6746', '#578a55', '#7cab66'],
  trawa: ['#3a4a24', '#526a30', '#6f8a3e', '#8fa850', '#b0c26a'],
  brak: ['#4a4438', '#5e5848', '#767058', '#8e886c', '#a6a082'],
};
const WODA = ['#3f86a8', '#62aec6', '#93d2de', '#c4ecf0', '#ecfbfb', '#ffffff'].map(hex);

/** Szum pionowych smug okresowy co OKRES px (pętla klatek bez szwu). */
function smuga(x: number, y: number, kr: number, s: number) {
  const n = OKRES / kr, yi = Math.floor(y / kr), f = y / kr - yi, a = ((yi % n) + n) % n, b = (a + 1) % n;
  return hash(x, a, s) * (1 - f) + hash(x, b, s) * f;
}

function kepa(o: Obraz, x: number, y: number, r: number, P: number[], seed: number) {
  for (let j = -Math.ceil(r); j <= Math.ceil(r); j++) for (let i = -Math.ceil(r); i <= Math.ceil(r); i++) {
    const px = Math.round(x) + i, py = Math.round(y) + j, d = Math.hypot(i, j * 1.25) + (hash(px >> 1, py >> 1, seed) - 0.5) * 2.4;
    if (d > r) continue;
    const v = -(i * 0.6 + j * 0.8) / r + (hash(px >> 1, py >> 1, seed + 1) - 0.5) * 0.7;
    ustaw(o, px, py, d > r - 1 && j + i > -r * 0.4 ? P[0] : P[v > 0.6 ? 4 : v > 0.2 ? 3 : v > -0.25 ? 2 : 1]);
  }
}

/** Przedziały wody [lewa, prawa] na wysokości t (0 góra … 1 dół) względem środka. */
function pasy(d: OpisWodospadu, t: number): [number, number][] {
  const n = d.strugi ?? 1, out: [number, number][] = [];
  const wasko = d.w < d.h * 0.35 ? 0.55 : 0.05;
  let rozszerz = 1 + wasko * t;
  for (const p of d.progi ?? []) if (t > p) rozszerz += 0.18;
  for (let i = 0; i < n; i++) {
    const udzial = d.w / n, szer = n === 1 ? d.w : udzial * (0.42 + hash(i, 3, d.seed) * 0.4);
    const sr = n === 1 ? 0 : (i + 0.5) * udzial - d.w / 2 + (hash(i, 4, d.seed) - 0.5) * udzial * 0.25;
    out.push([sr - szer / 2 * rozszerz, sr + szer / 2 * rozszerz]);
  }
  return out;
}

export interface RysunekWodospadu { sciana: Obraz; kx: number; ky: number; woda: Obraz[]; wx: number; wy: number }

/** Szerokość skały po każdej stronie wody. */
export const bokWodospadu = (d: Pick<OpisWodospadu, 'h'>) => Math.round(Math.max(34, Math.min(230, d.h * 0.52)));

/**
 * O ile px (generatora) krawędź skały wychodzi ku patrzącemu w odległości `od` px od środka wody: woda spada w zatoce, a boki
 * wysuwają się do przodu jak ściany kanionu (właściciel, 24.12.2026: „łączenie pionowej ściany z podłożem – może jakiś kąt?”).
 */
export function wysuniecie(d: Pick<OpisWodospadu, 'h' | 'w'>, od: number) {
  const bok = bokWodospadu(d), s = Math.max(0, Math.min(1, (od - d.w / 2 - 8) / (bok * 0.66)));
  // Za najdalej wysuniętym miejscem skała zawija się z powrotem w tył, więc róg jest obły.
  const za = Math.max(0, od - d.w / 2 - 8 - bok * 0.62) / (bok * 0.4);
  return s * s * (3 - 2 * s) * Math.min(76, 16 + bok * 0.3) * (1 - Math.min(1, za) ** 2 * 0.42);
}

export function rysujWodospad(d: OpisWodospadu): RysunekWodospadu {
  const { h, seed } = d, bok = bokWodospadu(d), KRAW = Math.ceil(Math.min(76, 16 + bok * 0.3)), PLASK = Math.round(Math.min(64, 18 + h * 0.07));
  const Z = 30 + PLASK, DOLNY = KRAW + 58;
  const W = Math.ceil(d.w * 1.5 + bok * 2 + 40), H = h + Z + DOLNY, cx = W >> 1, dol = H - DOLNY;
  const S = SKALY[d.skala].map(hex), L = LISCIE[d.zielen].map(hex);
  const sciana = nowy(W, H);
  // Zarys: słupy skalne o ostrych krawędziach, najwyższe przy wodzie, na boki opadają tarasami.
  const gora = new Int32Array(W).fill(dol + 1), slup = new Int32Array(W), lx = new Float32Array(W), b = new Int32Array(W), kat = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    b[x] = Math.round(wysuniecie(d, Math.abs(x - cx)) + (Math.abs(x - cx) > d.w / 2 + 12 ? (szum(x / 13, seed % 71) - 0.5) * 9 : 0));
    // Kąt ściany: lewy bok patrzy w prawo (cień, bo światło z lewej), prawy w lewo (jasny).
    kat[x] = Math.sign(x - cx) * Math.min(1, (wysuniecie(d, Math.abs(x - cx) + 4) - wysuniecie(d, Math.abs(x - cx) - 4)) / 5);
  }
  const ust = (x: number, y: number, c: number) => { if (x >= 0 && x < W) ustaw(sciana, x, y + b[x], c); };
  const krzak = (x: number, y: number, r: number, P: number[], n: number) => kepa(sciana, x, y + b[Math.max(0, Math.min(W - 1, Math.round(x)))], r, P, n);
  for (let x = 0, k = 0; x < W; k++) {
    const sz = 7 + Math.floor(hash(k, 1, seed) * (d.skala === 'bazalt' ? 7 : 19));
    const sr = x + sz / 2 - cx, odW = Math.max(0, Math.abs(sr) - d.w / 2) / bok;
    // Góra stołowa: płaski szczyt i nagłe urwisko; inne skały opadają łagodniej.
    const plasko = d.skala === 'tepui' ? 0.6 : 0.26;
    let f = odW < plasko ? 1 : 1 - ((odW - plasko) / (1 - plasko)) ** (d.skala === 'tepui' ? 2.1 : 1.5) * (d.skala === 'tepui' ? 0.8 : 0.95);
    if (odW > 1) f = 0;
    f *= 1 + (hash(k, 2, seed) - 0.6) * (odW < 0.12 ? 0.02 : odW < plasko ? 0.045 : 0.12);
    for (let i = 0; i < sz && x < W; i++, x++) {
      gora[x] = f <= 0.02 ? dol + 1 : Math.round(dol - f * h + (szum(x / 5, seed % 97) - 0.5) * 5 + (szum(x / 37, seed % 89) - 0.5) * 9);
      slup[x] = k; lx[x] = i / sz;
    }
  }
  const gWody = dol - h + 3;
  for (let x = Math.ceil(cx - d.w / 2) - 1; x <= cx + d.w / 2 + 1; x++) if (x >= 0 && x < W) gora[x] = gWody + (Math.abs(x - cx) > d.w / 2 - 2 ? -2 : 0);
  const mokro = (x: number, t: number) => { if (d.sucha) return 99; let m = 99; for (const [p, q] of pasy(d, t)) m = Math.min(m, Math.max(p - (x - cx), x - cx - q)); return m; };
  // Płaskowyż nad krawędzią: widok z góry – trawa, skały, zarośla i rzeka, która dopływa do progu.
  const GRUNT = d.zielen === 'brak' ? [S[2], S[3], S[4], S[4]] : [L[1], L[2], L[3], L[3]];
  for (let x = 0; x < W; x++) {
    if (gora[x] > dol - 6) continue;
    const f = (dol - gora[x]) / h, gl = Math.round(PLASK * (0.35 + 0.65 * f) * (0.75 + szum(x / 19, seed % 61) * 0.5));
    for (let j = 1; j <= gl; j++) {
      const u = j / gl;
      if (u > 0.72 && (u - 0.72) / 0.28 > bayer(x, gora[x] - j) * 0.6 + 0.4) continue;
      let c = GRUNT[Math.max(0, Math.min(3, Math.floor(szum(x / 7, j / 4 + 9) * 3.4 + bayer(x, j) * 0.8)))];
      if (d.zielen !== 'brak' && szum(x / 9 + 40, j / 5) > 0.72) c = S[4];
      const rz = d.w * 0.5 * (1 - u * 0.45), kol = (szum(j / 9, seed % 53) - 0.5) * 16 * u;
      const odRz = Math.abs(x - cx - kol) - rz;
      if (d.sucha) { /* sam płaskowyż */ } else if (odRz < 0) c = WODA[j < 4 ? 4 : hash(x >> 2, (gora[x] - j) >> 1, seed + 50) < 0.16 ? 3 : odRz > -3 ? 0 : 1];
      else if (odRz < 2) c = S[1];
      ust(x, gora[x] - j, c);
    }
  }
  if (d.zielen !== 'brak') for (let i = 0; i < W / 5; i++) {
    const x = Math.round((i + hash(i, 51, seed)) * 5);
    if (x >= W || gora[x] > dol - 14 || Math.abs(x - cx) < d.w / 2 + 7) continue;
    const gl = PLASK * (0.35 + 0.65 * (dol - gora[x]) / h);
    krzak(x, gora[x] - gl * (0.45 + hash(i, 52, seed) * 0.5), (d.zielen === 'dzungla' ? 5 : 3) + hash(i, 53, seed) * (d.zielen === 'trawa' ? 2 : 6), L, seed + i * 11);
  }
  // Półki skalne: poziome pęknięcia wspólne dla sąsiednich słupów, na nich zieleń.
  const polki: number[] = [];
  for (let y = dol - h, k = 0; y < dol; k++) { y += 16 + hash(k, 5, seed) * 34; polki.push(Math.round(y)); }
  const kepki: [number, number, number][] = [];
  for (let x = 0; x < W; x++) {
    const k = slup[x], strona = hash(k, 6, seed);
    for (let y = gora[x]; y <= dol; y++) {
      const t = (y - (dol - h)) / h;
      let v = 0.52 + (strona - 0.5) * 0.34 - (lx[x] - 0.4) * 0.3 + (kat[x] > 0 ? 0.13 : 0.22) * kat[x];
      v += (szum(x / 26 + 5, y / 60) - 0.5) * 0.5 + (szum((x + y * 0.35) / 15, (y - x * 0.4) / 19) - 0.5) * 0.34;
      v += (szum(x / 5 + k * 7, y / 44 + 3) - 0.5) * 0.42 + (szum(x / 33 + 9, y / 5) - 0.5) * 0.3;
      v += (0.35 - t) * 0.22;
      const m = mokro(x, t);
      if (m < 14) v -= 0.3 * (1 - Math.max(0, m) / 14);
      // Cień w zatoce za wysuniętym lewym bokiem i ciemniej tuż nad usypiskiem.
      if (dol - y < 26) v -= 0.14 * (1 - (dol - y) / 26);
      let pek = false;
      for (const p of polki) {
        const py = p + Math.round((szum(x / 21, p) - 0.5) * 12) + (k % 3) * 3;
        if (y === py) pek = true; else if (y === py + 1 || y === py + 2) v += 0.24; else if (y < py && y > py - 4) v -= 0.16;
        if (y === py + 1 && m > 3 && hash(x, p, seed + 7) < (d.zielen === 'brak' ? 0.015 : d.zielen === 'dzungla' ? 0.085 : 0.045)) kepki.push([x, y, 1.6 + hash(x, p, seed + 8) * (d.zielen === 'dzungla' ? 4 : 2.4)]);
      }
      const rysa = lx[x] < 0.02 + 1 / 30 && hash(k, y >> 4, seed + 9) < 0.45;
      const n = Math.max(0, Math.min(5, Math.floor(v * 6 + (bayer(x, y) - 0.5) * 0.9)));
      let c = pek || rysa ? S[0] : S[n];
      // Krawędź urwiska: jasna listwa darni albo skały, pod nią cień.
      if (y === gora[x]) c = d.zielen === 'brak' ? S[5] : L[4]; else if (y === gora[x] + 1) c = d.zielen === 'brak' ? S[4] : L[2]; else if (y === gora[x] + 2) c = S[0];
      ust(x, y, c);
    }
  }
  // Obrys boków, gdzie taras wystaje nad niższego sąsiada.
  for (let x = 1; x < W - 1; x++) for (const n of [x - 1, x + 1]) for (let y = gora[x]; y < gora[n] - 2 && y <= dol; y++) ust(x, y, OBRYS);
  for (const [x, y, r] of kepki) krzak(x, y, r, L, seed + x);
  // Krzewy na krawędzi, część zwisa ze skały (nie w wodzie).
  if (d.zielen !== 'brak') for (let x = 6; x < W - 6; x += 6) {
    if (gora[x] <= dol - 6 && mokro(x, 0) > 4 && hash(x, 11, seed) < (d.zielen === 'dzungla' ? 0.5 : d.zielen === 'las' ? 0.4 : 0.14)) krzak(x, gora[x] + 1, 2.5 + hash(x, 12, seed) * (d.zielen === 'dzungla' ? 6 : 3.5), L, seed + x);
  }
  // Usypisko: stok z kamieni i ziemi pod kątem – u góry wchodzi na skałę językami, u dołu rozsypuje się w podłoże.
  const ZIEMIA = [mieszaj(S[1], hex('#3a2c20'), 0.45), mieszaj(S[2], hex('#4a3a28'), 0.4), mieszaj(S[3], hex('#6a5638'), 0.35), S[4]];
  const maksUp = Math.min(44, 10 + h * 0.09);
  for (let x = 0; x < W; x++) {
    if (gora[x] > dol - 3) continue;
    const m = mokro(x, 1); if (m < 1) continue;
    const przyW = Math.min(1, m / 26), wys = Math.min(1, (dol - gora[x]) / 60);
    const up = Math.round(maksUp * przyW * wys * (0.25 + szum(x / 23, seed % 67) * 0.95 + (szum(x / 5, seed % 59) - 0.5) * 0.25));
    const dn = Math.round((12 + szum(x / 17, seed % 57) * 30) * (0.35 + 0.65 * przyW) * wys);
    for (let y = dol - up; y <= dol + dn; y++) {
      const u = (y - dol + up) / (up + dn);
      if (y > dol && (y - dol) / dn > 0.45 && ((y - dol) / dn - 0.45) / 0.55 > bayer(x, y) * 0.75 + szum(x / 6, y / 4) * 0.45) continue;
      const v = 0.75 - u * 0.25 + (szum((x + y * 0.8) / 6, (y - x * 0.3) / 3.4) - 0.5) * 1.1 + kat[x] * 0.2;
      let c = ZIEMIA[Math.max(0, Math.min(3, Math.floor(v * 3.6 + (bayer(x, y) - 0.5) * 0.8)))];
      if (d.zielen !== 'brak' && szum(x / 9 + 13, y / 6) > 0.62 - u * 0.3) c = L[1 + Math.min(2, Math.floor(szum(x / 3, y / 3) * 3))];
      if (y === dol - up) c = S[0];
      ust(x, y, c);
    }
  }
  for (let i = 0; i < W / 7; i++) {
    const x = Math.round((i + hash(i, 40, seed)) * 7), r = 1.8 + hash(i, 41, seed) ** 3 * 9;
    if (x < 8 || x > W - 8 || gora[x] > dol - 12 || mokro(x, 1) < r + 1) continue;
    krzak(x, dol - 6 + hash(i, 42, seed) * 34, r, [OBRYS, S[1], S[2], S[3], S[4]], seed + i * 5);
  }
  if (d.zielen !== 'brak') for (let x = 5; x < W - 5; x += d.zielen === 'dzungla' ? 6 : 13) {
    if (gora[x] > dol - 8 || mokro(x, 1) < 9 || hash(x, 43, seed) > 0.66) continue;
    krzak(x, dol - 10 + hash(x, 44, seed) * 34, 3.5 + hash(x, 45, seed) * (d.zielen === 'dzungla' ? 7.5 : 3.5), L, seed + x * 7);
  }
  // Głazy u stóp, mokre od wody.
  if (!d.sucha) for (let i = 0; i < 9 + d.w / 14; i++) {
    const x = cx + (hash(i, 16, seed) - 0.5) * (d.w * 1.35 + 34), r = 2.5 + hash(i, 17, seed) * 4.5, y = dol + 2 - hash(i, 18, seed) * 4;
    krzak(x, y, r, [OBRYS, S[1], S[2], S[3], S[4]], seed + i);
  }

  // Woda.
  const ww = Math.min(W, Math.ceil(d.w * 1.75 + 14)), wx = cx - (ww >> 1), wy = gWody - 2, wh = dol + 4 - wy;
  const woda: Obraz[] = [];
  if (!d.sucha) for (let f = 0; f < KLATEK_WODY; f++) {
    const o = nowy(ww, wh), dy = (f * OKRES) / KLATEK_WODY;
    for (let j = 0; j < wh; j++) {
      const t = Math.min(1, j / (wh - 4)), wasko = d.w < d.h * 0.35;
      const odProgu = (d.progi ?? []).reduce((a, p) => { const q = j - p * wh; return q >= -2 && q < a ? q : a; }, 99);
      for (const [a, b] of pasy(d, t)) {
        const fal = 2.4 + t * (wasko ? 5 : 2);
        const la = a + (szum(3.1 + a, j / 13) - 0.5) * fal, lb = b + (szum(9.7 + b, j / 13) - 0.5) * fal, sr = (la + lb) / 2, pol = (lb - la) / 2;
        for (let x = Math.floor(la); x <= lb; x++) {
          const gx = x + cx - wx; if (gx < 0 || gx >= ww) continue;
          const u = Math.abs(x - sr) / pol, y = j - dy;
          const n = smuga(x, y + 29 * hash(x, 1, seed), 12, seed) * 0.55 + smuga(x >> 2, y + 17 * hash(x >> 2, 2, seed), 24, seed + 1) * 0.45;
          // Woda rzednie w locie: strzępy z prześwitem skały na brzegach i niżej.
          const gestosc = 1.25 - u * u * (0.55 + t * 0.4) - (wasko ? t * 0.42 : t * 0.12) + (n - 0.5) * 0.9;
          if (gestosc < 0.32 + bayer(gx, j + (f % 2)) * 0.42) continue;
          let v = 0.12 + n * 0.78 + (1 - u) * 0.12 + t * 0.1;
          if (odProgu < 9) v += 0.5 - odProgu * 0.05;
          if (j > wh - 16) v += (j - wh + 16) * 0.035;
          if (j < 4) v -= 0.25;
          o.px[j * ww + gx] = WODA[Math.max(0, Math.min(5, Math.floor(v * 5.6 + (bayer(gx, j) - 0.5) * 0.6)))];
        }
      }
    }
    // Piana: na progach i u stóp, co klatkę inaczej.
    for (const [a, b] of pasy(d, 1)) for (let i = 0; i < (b - a) * 0.8 + 8; i++) {
      const u = hash(i, f, seed + 20), x = Math.round(a - 4 + u * (b - a + 8) + cx - wx), y = wh - 1 - Math.floor(hash(i, f, seed + 21) ** 2 * Math.min(26, h * 0.12));
      for (const [ox, oy] of [[0, 0], [1, 0], [0, -1]]) if (hash(i, ox + 2 * f, seed + 22) < 0.8) ustaw(o, x + ox, y + oy, mieszaj(WODA[5], WODA[3], hash(i, f, seed + 23) * 0.8));
    }
    woda.push(o);
  }
  return { sciana, kx: cx, ky: dol, woda, wx, wy };
}
