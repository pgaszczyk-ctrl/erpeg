// Widok spod wodospadu (właściciel, 24.12.2026: „animacja, jak ludzik patrzy na ten wodospad, perspektywa z góry, jak patrzy
// do góry” + zdjęcie z Islandii: mała postać na krawędzi, przed nią turkusowa woda i urwiska). Prawdziwa perspektywa bez
// grafiki 3D: kamera ma tylko pochylenie, więc każdy wiersz ekranu trafia w stałą głębokość ściany albo ziemi i rysuje się
// jednym przebiegiem. Czyste piksele, bez DOM-u i Phasera; podgląd: scripts/podglad-widoku.ts. Jednostka = px generatora.
import { bayer, hash, hex, mieszaj, nowy, szum, OBRYS, type Obraz } from './wspolne';
import { drzewo } from './drzewa';
import { kolorPodloza, type Rodzaj } from './podloze';
import { bokWodospadu, KLATEK_WODY, type OpisWodospadu, type RysunekWodospadu, type ZielenWodospadu } from './wodospad';

export interface KameraWidoku { y: number; z: number; /** Pochylenie (rad): ujemne = w dół. */ pochyl: number }
interface Plansza { mip: Obraz[]; x: number; y: number; z: number; /** Px obrazu na jednostkę. */ skala: number; kx: number; ky: number }
interface Drzewko { o: Obraz[]; x: number; y: number; z: number }

export interface ScenaWodospadu {
  d: OpisWodospadu; D: number; dno: number; polBasenu: number;
  tlo: Plansza[]; sciana: Plansza; woda: Obraz[][]; wx: number; wy: number;
  polka: Obraz[]; dol: Obraz[]; chmury: Uint8Array; drzewa: Drzewko[]; bohater: Obraz; jasno: number;
}

const GRUNT: Record<ZielenWodospadu, [Rodzaj, Rodzaj]> = { dzungla: ['laka', 'las_lisciasty'], las: ['laka', 'trawa'], trawa: ['trawa', 'laka'], brak: ['skala', 'skala'] };
const DRZEWA: Record<ZielenWodospadu, string[]> = {
  dzungla: ['kapok', 'tropikalne', 'palma', 'cekropia', 'paprotnik', 'lapacho_rozowe', 'krzak_banan', 'krzak_bambus'],
  las: ['swierk', 'swierk', 'sosna', 'brzoza'], trawa: ['krzak'], brak: [],
};
const TURKUS = ['#17616e', '#1f7f88', '#2f9fa3', '#52bfba', '#8fe0d6', '#e2fbf6'].map(hex);
const NIEBO = ['#3f86c4', '#5a9dd2', '#7db6de', '#a6cfe8', '#cde4ee', '#e9f1ee'].map(hex);
const CHMURA = ['#b9c9d8', '#dbe6ec', '#f8fbfb'].map(hex);

/** Coraz mniejsze kopie (średnia pól 2×2), żeby daleka skała nie migotała. */
function mipy(o: Obraz, ile = 4): Obraz[] {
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

/** Kafel ziemi 512×512 do powtarzania (odbijany lustrzanie, więc bez szwu). */
function kafel(r: Rodzaj, dzungla: boolean) {
  const o = nowy(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) o.px[y * 512 + x] = kolorPodloza(r, x, y, { dzungla }) | 0xff000000;
  return mipy(o, 5);
}

function wzgorza(kolor: number, seed: number, wys: number): Obraz {
  const o = nowy(1100, 130);
  for (let x = 0; x < o.w; x++) {
    const h = wys * (0.35 + szum(x / 150, seed) * 0.8 + szum(x / 31, seed + 3) * 0.22);
    for (let y = Math.max(0, Math.round(o.h - h)); y < o.h; y++) o.px[y * o.w + x] = (y - (o.h - h) < 3 + szum(x / 6, y / 3 + seed) * 14 ? mieszaj(kolor, hex('#ffffff'), 0.13) : szum(x / 8, y / 5 + seed) > 0.62 ? mieszaj(kolor, hex('#0a1a24'), 0.12) : kolor) >>> 0;
  }
  return o;
}

/** Urwiska potrzebne scenie obok głównej ściany (rysuje je ten sam generator – w grze w tle). */
export function bocznieUrwiska(d: OpisWodospadu): OpisWodospadu[] {
  const n = d.h > 420 ? 0.55 : 0.93;
  return [1, 2].map((k) => ({ ...d, sucha: true, strugi: undefined, progi: undefined, w: Math.round((d.h > 420 ? 230 : 620) + d.h * 0.12), h: Math.round(d.h * n * (k === 1 ? 1 : 0.88)), seed: d.seed + k * 977 }));
}

export function przygotujScene(d: OpisWodospadu, sciana: RysunekWodospadu, boki: RysunekWodospadu[], bohater: Obraz, jasno = 1): ScenaWodospadu {
  const D = Math.round(110 + d.h * 0.52 + Math.min(120, d.w * 0.16)), dno = 58, polBasenu = d.w * 0.62 + 46;
  const pl = (r: RysunekWodospadu, x: number, z: number): Plansza => ({ mip: mipy(r.sciana), x, y: -dno, z, skala: 1, kx: r.kx, ky: r.ky });
  const pol = sciana.sciana.w / 2, chlodny = d.zielen === 'dzungla' ? '#5f8f86' : d.zielen === 'brak' ? '#8a98a4' : '#6e8f8a';
  const daleko = (kolor: string, seed: number, wys: number, z: number): Plansza => ({ mip: mipy(wzgorza(hex(kolor), seed, wys)), x: 0, y: -dno - 30, z, skala: 0.32, kx: 550, ky: 129 });
  const tlo = [daleko('#9fbccb', d.seed % 97, 92, D + 1500), daleko(chlodny, d.seed % 89, 74, D + 900)];
  boki.forEach((b, i) => {
    const s = i ? 1 : -1;
    // Niższe wodospady spadają z jednego długiego progu: boczne urwiska wyrastają wprost z ramion głównej ściany.
    if (d.h <= 420) { tlo.push(pl(b, s * (d.w / 2 + bokWodospadu(d) * 0.4 + bocznieUrwiska(d)[i].w / 2 + bokWodospadu(bocznieUrwiska(d)[i]) * (d.skala === 'tepui' ? 0.6 : 0.26)), D + 12)); return; }
    tlo.push(pl(b, s * (pol * 0.62 + b.sciana.w * 0.5), D + 70), pl(boki[1 - i] ?? b, s * (pol * 0.62 + b.sciana.w * 1.3), D + 150));
  });
  tlo.sort((a, b) => b.z - a.z);
  // Drzewa na brzegach w dole, a po bokach półki – ramka dla widoku.
  const drzewa: Drzewko[] = [], gat = DRZEWA[d.zielen], rys = new Map<string, Obraz[]>();
  const daj = (n: number) => {
    const g = gat[Math.floor(hash(n, 1, d.seed) * gat.length)], v = Math.floor(hash(n, 2, d.seed) * 3), k = `${g}:${v}`;
    let o = rys.get(k);
    if (!o) {
      const t = drzewo(g, d.seed + v * 77, undefined, 'lato', 2 + v * 3), z = nowy(t.korona.w, t.korona.h);
      for (const L of [t.pien, t.korona]) for (let i = 0; i < z.px.length; i++) if (L.px[i] >>> 24) z.px[i] = L.px[i];
      rys.set(k, (o = mipy(przytnij(z))));
    }
    return o;
  };
  if (gat.length) {
    const ile = d.zielen === 'trawa' ? 26 : 130;
    for (let i = 0; i < ile; i++) {
      const z = 60 + hash(i, 5, d.seed) ** 0.8 * (D - 78), brzeg = polBasenu + 14 + szum(z / 60, 3) * 26, s = i & 1 ? 1 : -1;
      drzewa.push({ o: daj(i), x: s * (brzeg + hash(i, 6, d.seed) ** 1.6 * (260 + z * 0.9)), y: -dno, z });
    }
    for (let i = 0; i < (d.zielen === 'trawa' ? 3 : 9); i++) drzewa.push({ o: daj(i + 500), x: (i & 1 ? 1 : -1) * (128 + hash(i, 8, d.seed) * 150), y: 0, z: -90 + hash(i, 9, d.seed) * 100 });
    drzewa.sort((a, b) => b.z - a.z);
  }
  const chmury = new Uint8Array(512 * 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) chmury[y * 512 + x] = 255 * Math.min(1, Math.max(0, szum(x / 74, y / 42 + 5) * 0.62 + szum(x / 27, y / 17 + 9) * 0.28 + szum(x / 9, y / 7) * 0.12));
  const [p, q] = GRUNT[d.zielen], dz = d.zielen === 'dzungla';
  return { d, D, dno, polBasenu, tlo, sciana: pl(sciana, 0, D), woda: sciana.woda.map((o) => mipy(o)), wx: sciana.wx, wy: sciana.wy,
    polka: kafel(p, dz), dol: kafel(q, dz), chmury, drzewa, bohater: przytnij(bohater), jasno };
}

/** Obraz bez pustych brzegów; dół = podstawa drzewa. */
function przytnij(o: Obraz): Obraz {
  let x0 = o.w, x1 = 0, y0 = o.h, y1 = 0;
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.px[y * o.w + x] >>> 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const pol = Math.max(o.w / 2 - x0, x1 + 1 - o.w / 2), a = Math.max(0, Math.floor(o.w / 2 - pol)), w = Math.min(o.w - a, Math.ceil(pol * 2)), out = nowy(Math.max(1, w), Math.max(1, y1 - y0 + 1));
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.px[y * out.w + x] = o.px[(y + y0) * o.w + x + a];
  return out;
}

const lustro = (v: number, n: number) => { const m = ((v % (2 * n)) + 2 * n) % (2 * n); return m < n ? m : 2 * n - 1 - m; };
/** Krawędź półki i drobna fala: policzone raz, bo pyta o nie każdy piksel. */
const KRAWEDZ = (() => { const o = new Float32Array(4096); for (let i = 0; i < 4096; i++) o[i] = krawedzW(i - 2048); return o; })();
const krawedz = (x: number) => KRAWEDZ[Math.max(0, Math.min(4095, Math.round(x) + 2048))];
const FALA = (() => { const o = new Float32Array(256 * 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) o[y * 256 + x] = szum(x / 13, y / 4.5) * 0.7 + szum(x / 5 + 60, y / 3) * 0.3; return o; })();
function krawedzW(x: number) { return  30 + (szum(x / 38 + 50, 7) - 0.5) * 26 + (szum(x / 7 + 50, 3) - 0.5) * 6; }

/** Jedna klatka widoku; t = czas (ms). */
export function rysujWidok(o: Obraz, s: ScenaWodospadu, k: KameraWidoku, t: number) {
  const { w: W, h: H, px } = o, cx = W / 2, cy = H / 2, f = H * 0.86, sin = Math.sin(k.pochyl), cos = Math.cos(k.pochyl);
  const { d, D, dno } = s, klatka = Math.floor(t / 105) % KLATEK_WODY;
  const plansza = (p: Plansza, mip: Obraz[], ox: number, oy: number, j: number, dy: number, dz: number) => {
    if (dz <= 0.02) return;
    const g = (p.z - k.z) / dz, Y = k.y + dy * g;                       // wysokość trafienia w płaszczyznę
    const krok = (g / f) * p.skala, m = Math.min(mip.length - 1, Math.max(0, Math.round(Math.log2(krok)))), M = mip[m], q = 1 / (1 << m);
    const v = Math.floor((p.ky - oy - (Y - p.y) * p.skala) * q);
    if (v < 0 || v >= M.h) return;
    const u0 = ((0 - cx) * krok - p.x * p.skala + p.kx - ox) * q, du = krok * q;
    const a = Math.max(0, Math.ceil(-u0 / du)), b = Math.min(W - 1, Math.floor((M.w - 1 - u0) / du));
    for (let i = a, u = u0 + a * du, r = v * M.w, w = j * W; i <= b; i++, u += du) { const c = M.px[r + (u | 0)]; if (c >>> 24) px[w + i] = c; }
  };
  for (let j = 0; j < H; j++) {
    const v = (cy - j) / f, dy = sin + v * cos, dz = cos - v * sin, w = j * W;
    // Niebo i chmury (płaszczyzna wysoko nad głową).
    if (dy > -0.08) {
      const e = Math.atan2(dy, Math.max(0.001, dz)), n = Math.max(0, Math.min(4.99, 5 - Math.max(0, e) * 6.4)), g = dy > 0.03 ? 560 / dy : 0, zc = k.z + dz * g + t * 0.012, r = lustro(Math.floor(zc * 0.5), 512) * 512;
      const gest = 0.6 + (1 - Math.min(1, Math.max(0, dy) * 5)) * 0.3;
      for (let i = 0; i < W; i++) {
        let c = NIEBO[Math.min(5, Math.floor(n + bayer(i, j) * 0.99))];
        if (g) { const a = s.chmury[r + lustro(Math.floor((((i - cx) / f) * g + t * 0.02) * 0.5) + 740, 512)] / 255 + (bayer(i, j) - 0.5) * 0.05; if (a > gest) c = CHMURA[a > gest + 0.13 ? 2 : a > gest + 0.05 ? 1 : 0]; }
        px[w + i] = c;
      }
    } else px.fill(TURKUS[0], w, w + W);
    for (const p of s.tlo) if (p.z > D + 700) plansza(p, p.mip, 0, 0, j, dy, dz);
    // Dno doliny i jezioro – przed ścianą albo pod nią.
    if (dy < -0.004) {
      const g = (-dno - k.y) / dy, z = k.z + dz * g;
      if (g > 0 && z > -400) {
        const krok = g / f, m = Math.min(4, Math.max(0, Math.round(Math.log2(krok)))), M = s.dol[m], zg = lustro(Math.floor(z) >> m, M.h) * M.w;
        const zw = s.polBasenu * (z > D ? 0 : 1 - Math.max(0, (z - D * 0.72) / (D * 0.28)) ** 2 * 0.22), brP = zw + (szum(z / 34, 3) - 0.5) * 44, brL = zw + (szum(z / 34 + 70, 3) - 0.5) * 44;
        const wf = lustro(Math.floor(z + t * 0.02), 256) * 256, wp = lustro(Math.floor(z * 0.9 + t * 0.05), 256) * 256;
        if (z < D + 700) for (let i = 0; i < W; i++) {
          const x = (i - cx) * krok, A = Math.abs(x);
          const brzeg = x > 0 ? brP : brL;
          let c: number;
          if (A < brzeg) {
            // Turkus: jaśniejszy przy brzegach i tam, gdzie spada woda; drobna fala płynie ku patrzącemu.
            const od = (D - z) / 90, fala = FALA[wf + lustro(x | 0, 256)], piana = Math.max(0, 1.15 - Math.hypot(Math.max(0, A - d.w * 0.5) / 46, od * 0.75));
            const n = 1.1 + (fala - 0.5) * 2 + Math.max(0, 1 - (brzeg - A) / 26) * 1.5 + piana * (2.6 + (FALA[wp + lustro((x * 1.7) | 0, 256)] - 0.5) * 3.4) + (bayer(i, j) - 0.5) * 0.7;
            c = TURKUS[Math.max(0, Math.min(5, Math.floor(n)))];
          } else if (A < brzeg + 7) c = mieszaj(M.px[zg + lustro((Math.floor(x) >> m), M.w)], hex('#8a7a5c'), 0.55);
          else c = M.px[zg + lustro(Math.floor(x) >> m, M.w)];
          px[w + i] = c;
        }
      }
    }
    for (const p of s.tlo) if (p.z <= D + 700) plansza(p, p.mip, 0, 0, j, dy, dz);
    // Usypisko i boki ściany schodzą w obrazie niżej niż jej podstawa, więc ściana rysuje się po ziemi.
    plansza(s.sciana, s.sciana.mip, 0, 0, j, dy, dz);
    plansza(s.sciana, s.woda[klatka], s.wx, s.wy, j, dy, dz);
  }
  // Obiekty zwrócone do kamery: drzewa w dole, mgła, półka z krawędzią, drzewa przy niej, bohater.
  const postac = (mip: Obraz[], x: number, y: number, z: number, skala = 1, geste = 1) => {
    const ax = x, ay = y - k.y, az = z - k.z, g = az * cos + ay * sin;
    if (g < 14) return;
    const sk = (f / g) * skala, m = Math.min(mip.length - 1, Math.max(0, Math.round(Math.log2(1 / sk)))), M = mip[m], q = sk * (1 << m);
    const sx = cx + (f * ax) / g, sy = cy - (f * (ay * cos - az * sin)) / g, bw = M.w * q, bh = M.h * q;
    if (sx + bw / 2 < 0 || sx - bw / 2 > W || sy < 0 || sy - bh > H) return;
    const x0 = Math.max(0, Math.round(sx - bw / 2)), x1 = Math.min(W, Math.round(sx + bw / 2)), y0 = Math.max(0, Math.round(sy - bh)), y1 = Math.min(H, Math.round(sy));
    for (let j = y0; j < y1; j++) { const r = Math.min(M.h - 1, Math.floor((j + 0.5 - (sy - bh)) / q)) * M.w; for (let i = x0; i < x1; i++) { const c = M.px[r + Math.max(0, Math.min(M.w - 1, Math.floor((i + 0.5 - (sx - bw / 2)) / q)))]; if (c >>> 24 && (geste >= 1 || geste > bayer(i, j))) px[j * W + i] = c; } }
  };
  for (const q of s.drzewa) if (q.y < 0) postac(q.o, q.x, q.y, q.z);
  for (let i = 0; i < 18; i++) {
    const u = (t / (3800 + (i % 5) * 420) + i * 0.618) % 1;
    postac(MGLA, ((i * 0.618) % 1 - 0.5) * (d.w * 1.1 + 40) * (1 + u * 0.5), -dno - 6 + u * Math.min(130, 26 + d.h * 0.16), D - 16 - (i % 4) * 9, 0.7 + u * (0.9 + Math.min(2.4, d.h / 260)), 0.62 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)));
  }
  // Ptaki krążące przed ścianą dają skalę.
  for (let i = 0; i < 6; i++) {
    const a = t / (2600 + i * 310) + i * 2.1, x = Math.cos(a) * (70 + i * 26), y = d.h * (0.34 + i * 0.09) - dno + Math.sin(a * 1.7) * 14, z = D * 0.72 + Math.sin(a) * 70, ay = y - k.y, az = z - k.z, g = az * cos + ay * sin;
    if (g < 30) continue;
    const X = Math.round(cx + (f * x) / g), Y = Math.round(cy - (f * (ay * cos - az * sin)) / g), m = Math.sin(t / 130 + i) > 0 ? 1 : 0;
    for (const [e, q] of [[-2, m], [-1, 0], [0, 1 - m], [1, 0], [2, m]]) { const A = X + e, B = Y - q; if (A >= 0 && A < W && B >= 0 && B < H) px[B * W + A] = OBRYS; }
  }
  // Półka, na której stoi bohater: trawa do poszarpanej krawędzi, za krawędzią przepaść.
  for (let j = 0; j < H; j++) {
    const v = (cy - j) / f, dy = sin + v * cos, dz = cos - v * sin, g = -k.y / dy;
    if (dy > -0.004 || g <= 0) continue;
    const z = k.z + dz * g; if (z > 60) continue;
    const krok = g / f, m = Math.min(4, Math.max(0, Math.round(Math.log2(krok)))), M = s.polka[m], r = lustro(Math.floor(z) >> m, M.h) * M.w;
    for (let i = 0; i < W; i++) {
      const x = (i - cx) * krok, kr = krawedz(x) - z;
      if (kr < 0) continue;
      let c = M.px[r + lustro(Math.floor(x) >> m, M.w)];
      if (kr < 1.6) c = OBRYS; else if (kr < 5) c = mieszaj(c, hex('#f4e6b0'), 0.32); else if (kr < 13 && szum(x / 5, z / 3) > 0.55) c = mieszaj(c, hex('#6a5a44'), 0.55);
      if (Math.hypot((x - 3) / 9, (z + 1) / 3.6) < 1) c = mieszaj(c, OBRYS, 0.45);
      px[j * W + i] = c;
    }
  }
  for (const q of s.drzewa) if (q.y >= 0 && q.z > 0) postac(q.o, q.x, q.y, q.z);
  postac([s.bohater], 0, 0, 0);
  for (const q of s.drzewa) if (q.y >= 0 && q.z <= 0) postac(q.o, q.x, q.y, q.z);
  if (s.jasno < 1) { const n = (1 - s.jasno) * 0.58; for (let i = 0; i < px.length; i++) px[i] = mieszaj(px[i], hex('#101a38'), n); }
}

const MGLA = (() => {
  const o = nowy(40, 34);
  for (let y = 0; y < 34; y++) for (let x = 0; x < 40; x++) { const v = 1 - Math.hypot((x - 19.5) / 19.5, (y - 16.5) / 16.5); if (v * 1.7 > bayer(x, y)) o.px[y * 40 + x] = v > 0.5 ? hex('#f4ffff') : hex('#d3eff2'); }
  return [o];
})();

const gladko = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * v * (v * (v * 6 - 15) + 10); };
/** Długość całego ujęcia (ms). */
export const WIDOK_MS = 12600;

/** Ruch kamery: z góry jak w grze → za plecy → w górę wzdłuż wody aż po niebo → powrót do obrazu z całym wodospadem. */
export function kameraWidoku(s: ScenaWodospadu, t: number): KameraWidoku {
  const szczyt = s.d.h - s.dno, A: KameraWidoku = { y: 330, z: -150, pochyl: -1.08 }, C: KameraWidoku = { y: 34, z: -96, pochyl: 0.06 };
  // Wyżej niż próg: na końcu nad wodą widać kawałek nieba.
  const G: KameraWidoku = { y: 30, z: -84, pochyl: Math.atan2(szczyt - 30, s.D + 84) * 0.98 };
  // Ostatni kadr (jak na zdjęciu): bohater u dołu, wodospad w całości.
  const odl = Math.max(190, Math.min(420, 150 + s.d.h * 0.28)), yK = 74 + s.d.h * 0.05, gora = Math.atan2(szczyt + 40 - yK, s.D + odl), dol = Math.atan2(-yK - 14, odl - 8);
  const K: KameraWidoku = { y: yK, z: -odl, pochyl: Math.max((gora + dol) / 2, dol + 0.46) };
  const mix = (a: KameraWidoku, b: KameraWidoku, u: number): KameraWidoku => ({ y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, pochyl: a.pochyl + (b.pochyl - a.pochyl) * u });
  if (t < 2700) return mix(A, C, gladko(t / 2700));
  if (t < 3300) return C;
  if (t < 7000) return mix(C, G, gladko((t - 3300) / 3700));
  if (t < 7900) return G;
  return mix(G, K, gladko((t - 7900) / 2300));
}
