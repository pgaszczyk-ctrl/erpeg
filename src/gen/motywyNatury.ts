// Skały, wyspy, drzewa i lód do widoków cudów świata (gen/rzezbiarz.ts). Jednostka = mniej więcej metr; poziom wody albo ziemi: y = 0.
import { hash, hex, szum } from './wspolne';
import { bez, hypot, elipsa, graniak, klocek, kapsula, kula, obrecz, obroc, okna, dach, pasy, pochyl, przesun, rzad, skalne, suma, szum3, walec, wspolne, zlane, type Czesc, type D, type Mat } from './rzezbiarz';
import { grunt, type Model } from './motywyBudowle';

const { abs, max, min, sin, cos, PI } = Math;
const m = (c: string, w?: Mat['w'], k?: Mat['k']): Mat => ({ c, w, k });
const C = (d: D, mat: Mat, b?: Czesc['b']): Czesc => ({ d, m: mat, b });
const plamy = (c: string, prog = 0.58, s = 6) => { const h = hex(c); return (x: number, y: number, z: number) => (szum3(x / s + 3, y / s, z / s) > prog ? h : 0); };
const zGory = (c: string, prog = 0.6) => { const h = hex(c); return (x: number, y: number, z: number, _a: number, ny: number) => (ny > prog + (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.5 ? h : 0); };
/** Piana u podstawy skały w morzu. */
const piana = (x: number, z: number, rx: number, rz: number): Czesc => ({ d: (a, b, c) => max((hypot((a - x) / rx, (c - z) / rz) - 1 + (szum(a / rx * 7 + 50, c / rz * 7 + 50) - 0.5) * 0.3) * min(rx, rz) * 0.7, b - 0.15, -0.6 - b), m: { c: '#e8f6f7', bezTuszu: true, w: (a, _b, c) => (szum(a / rx * 18 + 20, c / rz * 18 + 60) - 0.6) * 0.7 } });
const korona = (x: number, y: number, z: number, r: number, c = '#4c8a3c', sp = 0.75): Czesc => C(skalne(elipsa(x, y, z, r, r * sp, r), r * 0.28, r * 0.42), m(c, (a, b, q) => (szum3(a / r * 5, b / r * 5, q / r * 5) - 0.5) * 0.6), [x, y, z, r * 1.4]);
const slup = (x: number, z: number, r: number, h: number, g = 0.14, py = 0.7): D => skalne((a, b, c) => { const t = b / h, q = r * (1.16 - 0.34 * t + 0.13 * sin(t * 9 + x)); return max(hypot(a - x, c - z) - q, b - h, -b - 2) * 0.72; }, r * g, r * 0.7, py);

export const NATURA: Record<string, () => Model> = {
  delicatearch: () => {
    const w = m('#d5773f', (x, y, z) => pasy(1.7, 0.24)(x, y, z) + (szum3(x, y, z) - 0.5) * 0.2, plamy('#e6a066', 0.6, 3)), luk: D = (x, y, z) => { const p = (x - 0.4) / 4.7, q = (y - 4.6) / (y > 4.6 ? 7.6 : 14), r = hypot(p, q) - 1, g = 1.15 + (y < 4 ? (4 - y) * 0.22 : 0) + (x < 0 ? 0.35 : 0) + sin(y * 1.7 + x) * 0.16; return (hypot(r * 4.6, z / 1.05) - g) * 0.62; };
    return { cz: [C(skalne(wspolne(luk, klocek(0, 0, 0, 20, 30, 9)), 0.24, 1.6), w), C(skalne((x, y, z) => (y + 0.2 - max(0, 1.6 - hypot(x / 3.4, z / 3)) * 0.7 + max(0, hypot(x / 13, z / 9) - 0.7) * 3) * 0.7, 0.2, 3), { ...m('#cf7a45', pasy(0.9, 0.22)), bezTuszu: true })], k: { x0: -13, x1: 13, y0: -2, y1: 14.6, gora: 0.08, bok: 0.2, zas: 24 } };
  },
  prebischtor: () => {
    const w = m('#b59a72', (x, y, z) => pasy(2, 0.3)(x, y, z), (x, y, z) => (y > 15.4 ? hex('#5e8a3e') : szum3(x / 3, y / 3, z / 3) > 0.62 ? hex('#8a7d64') : 0));
    const d = bez(suma(klocek(0, 12.4, 0, 17, 4, 5, 0.8), klocek(-17, 0, 0, 6, 16, 6, 1), klocek(18, 0, 0, 8, 17, 7, 1)), elipsa(0.5, 3, 0, 12.4, 10.6, 20));
    const cz = [C(skalne(d, 0.8, 3.4, 0.6), w), C(skalne((x, y, z) => (y + max(0, abs(x) - 12) * 0.1 - max(0, -z - 6) * 0.4) * 0.7, 0.6, 3), m('#5d8a42', (x, y, z) => (szum3(x, y, z) - 0.5) * 0.5))];
    for (let i = 0; i < 12; i++) { const x = -30 + i * 5.4, z = -14 - hash(i, 1) * 8, y = i % 3 ? 1 : 2, h = 8 + hash(i, 2) * 7; cz.push(C(walec(x, z, 2.2, y, y + h, 0.1), m('#2f6440', (_a, b) => (b % 1.7 < 0.5 ? -0.25 : 0)))); }
    for (const [x, y] of [[-15, 16.6], [15, 17.4], [21, 17], [-20, 16]]) cz.push(korona(x, y + 1.6, 0, 2.1, '#43773a', 0.9));
    return { cz, k: { x0: -28, x1: 28, y0: -1, y1: 24, gora: 0.06, bok: 0.16, zas: 44 } };
  },
  bastei: () => {
    const w = m('#b7a688', (x, y, z) => pasy(4, 0.24)(x, y, z) + (szum3(x / 2, y / 6, z / 2) - 0.5) * 0.3, zGory('#5f8f44', 0.66)), cz: Czesc[] = [];
    for (const [x, z, r, h] of [[-34, 0, 8, 48], [-22, -3, 5, 40], [-9, 1, 5.4, 43], [4, -2, 5, 41], [17, 1, 5.6, 45], [32, -1, 9, 52], [-44, 6, 7, 38], [44, 8, 7, 40], [24, 14, 4, 30], [-28, 14, 4.4, 28], [-2, 12, 3, 22]] as const) cz.push(C(slup(x, z, r, h, 0.2, 1.6), w, [x, h / 2, z, h / 2 + r * 2]));
    cz.push(C(bez(klocek(0, 33, 0, 34, 14, 2.6), rzad(suma(walec0(0, 40, 4.4), klocek(0, 20, 0, 4.4, 20, 9)), 11, -3, 3)), m('#c9b795', (x, y) => (abs(y % 1.4) < 0.24 || abs((x + 90 + (Math.floor(y / 1.4) & 1)) % 2) < 0.26 ? -0.2 : 0)), [0, 40, 0, 38]), C(suma(klocek(0, 47, 2.2, 34, 1.5, 0.5), klocek(0, 47, -2.2, 34, 1.5, 0.5)), m('#bfae8e')));
    for (let i = 0; i < 40; i++) { const x = -54 + i * 2.8, z = -10 + hash(i, 1) * 34, h = 9 + hash(i, 2) * 9; cz.push(C(walec(x, z, 2.6, -2, h, 0.1), m(i % 2 ? '#33683f' : '#3f7a45', (_a, b) => (b % 2 < 0.6 ? -0.25 : 0)))); }
    return { cz, k: { x0: -54, x1: 54, y0: 0, y1: 56, gora: 0.05, bok: 0.18, zas: 76 } };
  },
  trolltunga: () => {
    const w = m('#8f8e88', (x, y, z) => (szum((y * 1.6 + x * 0.1) + 40, 3) - 0.5) * 0.4 + (szum3(x / 2, y, z / 2) - 0.5) * 0.24, zGory('#8b9263', 0.85));
    const jez: D = (x, y, z) => { const g = 1.1 + max(0, -x - 2) * 0.3; return max(abs(y - 20 - x * 0.03) - g * 0.6, abs(z) - 3 - max(0, -x) * 0.4 + max(0, x - 6) * 0.35, x - 11) * 0.8; };
    return { cz: [C(skalne(jez, 0.2, 1.8), w), C(skalne((x, y, z) => max(x + 4 + max(0, 19 - y) * 0.12, y - 20.6 - max(0, -x - 8) * 0.5, abs(z + 34) - 37) * 0.8, 0.8, 4, 1.8), w), C((x, y, z) => max(y + 30, abs(x) - 1, abs(z) - 1), w), C(suma(kapsula(8.4, 21.2, 0, 8.4, 22.1, 0, 0.17), kula(8.4, 22.45, 0, 0.2)), m('#c8452f'))], k: { x0: -22, x1: 15, y0: 0, y1: 28, gora: 0.1, bok: -0.3, zas: 40 } };
  },
  preikestolen: () => {
    const w = m('#a39b8d', (x, y, z) => (szum3(x / 5, y / 30, z / 5) - 0.5) * 0.7 + (abs(szum(x / 3 + 60, y / 40 + 4) - 0.5) < 0.03 ? -0.3 : 0), zGory('#b3ad9d', 0.8));
    const cz = [C(skalne(suma(klocek(0, -140, 0, 13, 140, 13, 0.6), (x, y, z) => max(x + 13 + szum(y / 14 + 40, z / 14 + 40) * 6, y - 1 - max(0, -x - 16) * 0.55, abs(z + 60) - 64) * 0.8), 0.9, 7, 2.6), w)];
    for (let i = 0; i < 14; i++) { const x = -8 + hash(i, 1) * 17, z = -9 + hash(i, 2) * 19; cz.push(C(suma(kapsula(x, 0.7, z, x, 1.9, z, 0.36), kula(x, 2.5, z, 0.36)), m(['#c8452f', '#3f6fa8', '#e2b33a', '#4c8a3c'][i % 4]), [x, 1.5, z, 2])); }
    return { cz, k: { x0: -46, x1: 24, y0: -62, y1: 14, gora: 0.2, bok: -0.5, zas: 90 } };
  },
  waverock: () => {
    const fala: D = (x, y, z) => { const zz = z - sin(x / 26) * 5 - szum(x / 20 + 50, 4) * 5, q = 13 - y, prof = y > 14.6 ? 99 : -9 + 11 * Math.pow(max(0, y) / 14, 2.6); return max((zz - prof) * 0.55, y - 15 - szum(x / 9 + 60, z / 9 + 60) * 1.4, -y) + 0 * q; };
    return { cz: [C(fala, m('#c98d52', (x, y) => (szum(x / 1.7 + 60, y / 26) - 0.5) * 0.7, (x, y, z) => { const p = szum(x / 2.1 + 90, y / 40); return y < 14.4 && p > 0.62 ? hex('#6d5644') : p < 0.33 ? hex('#e0c08c') : 0 * z; })), grunt(0, 14, 60, 22, '#b0713f'), korona(-24, 18, -12, 4, '#5f7f45'), korona(9, 18.4, -14, 5, '#54763f'), korona(27, 17.6, -10, 3.6, '#66844a')], k: { x0: -34, x1: 34, y0: -3, y1: 23, gora: 0.05, bok: 1.02, zas: 70, kroki: 260 } };
  },
  grobla: () => {
    const cz: Czesc[] = [], d: D = (x, y, z) => { // sześciokątne kolumny różnej wysokości
      const s = 1.3, q = x / (s * 1.5), i0 = Math.round(q); let naj = 1e9; for (let i = i0 - 1; i <= i0 + 1; i++) { const off = (i & 1) * 0.5, j = Math.round(z / (s * 1.732) - off), cx = i * s * 1.5, cz2 = (j + off) * s * 1.732, h = wys(cx, cz2), px = abs(x - cx), pz = abs(z - cz2), hx = max(px * 0.866 + pz * 0.5, pz) - s * 0.82; const v = hypot(max(hx, 0), max(y - h, 0)) + min(max(hx, y - h), 0); if (v < naj) naj = v; } return max(naj * 0.55, z - 40, abs(x) - 90); };
    const wys = (x: number, z: number) => { const g = 9.5 * Math.exp(-(((x + 9) / 12) ** 2 + ((z + 9) / 11) ** 2)) + 6 * Math.exp(-(((x - 14) / 9) ** 2 + ((z + 13) / 9) ** 2)) + max(0, -z - 18) * 0.5; return Math.round((g + hash(Math.round(x * 3), Math.round(z * 3), 5) * 1.5 - max(0, z - 6) * 0.13) / 0.5) * 0.5; };
    cz.push(C(d, m('#6d675f', (x, y, z, _a, ny) => (ny > 0.6 ? 0.1 : (y % 1.4 < 0.2 ? -0.2 : 0)) + (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.2, (x, y, z) => (y < 0.7 ? hex('#3f3c3c') : szum3(x / 4, y / 4, z / 4) > 0.6 ? hex('#9a8a62') : 0))));
    return { cz, k: { x0: -26, x1: 26, y0: -6, y1: 15, gora: 0.26, bok: 0.2, zas: 64 } };
  },
  pamukkale: () => {
    const cz: Czesc[] = [], w = m('#f3f1ea', (x, y) => (szum(x / 1.3 + 40, y / 8) - 0.5) * 0.26), wo = m('#5cc3d6', (x, _y, z) => (szum(x / 2 + 40, z / 1.2 + 9) - 0.5) * 0.3);
    for (let r = 0; r < 7; r++) for (let i = -4; i < 13; i++) { const x = -46 + i * 11.4 + (r & 1) * 5.6 + (hash(i, r, 1) - 0.5) * 5, z = 24 - r * 10 + hash(i, r, 2) * 3, y = r * 4.2 + hash(i, r, 3) * 1.6, q = 6.4 + hash(i, r, 4) * 2.6; cz.push(C(bez(skalne((a, b, c) => max((hypot((a - x) / q, (c - z) / (q * 0.72)) - 1 - (y - b) * -0.0) * q * 0.66, b - y, y - 9 - b), 0.5, 2.6, 2.4), elipsa(x, y + 0.6, z, q * 0.86, 1.6, q * 0.6)), w, [x, y - 4, z, q + 6]), C(elipsa(x, y - 0.5, z, q * 0.88, 0.4, q * 0.62), wo, [x, y, z, q])); }
    return { cz, k: { x0: -50, x1: 50, y0: 2, y1: 44, gora: 0.42, bok: 0.14, zas: 80 } };
  },
  oldmanstorr: () => {
    const w = m('#6f6a62', (x, y, z) => (szum3(x / 3, y / 11, z / 3) - 0.5) * 0.6, zGory('#7a8f4c', 0.62)), cz: Czesc[] = [C(slup(0, 0, 7.6, 49, 0.3, 2.2), w)];
    for (const [x, z, r, h] of [[-21, -8, 6, 27], [17, -9, 5, 31], [-33, 2, 5, 17], [28, 0, 6, 19], [10, 6, 3, 12], [-11, 8, 3.4, 13], [40, -14, 8, 24]] as const) cz.push(C(slup(x, z, r, h, 0.32, 1.7), w, [x, h / 2, z, h / 2 + r * 2]));
    cz.push(C(skalne((x, y, z) => (y - 3 + max(0, hypot(x / 44, z / 26) - 0.55) * 16) * 0.7, 1.4, 6), { ...m('#7d9a4a', (x, y, z) => (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.4), bezTuszu: true }));
    return { cz, k: { x0: -46, x1: 46, y0: -1, y1: 52, gora: 0.07, zas: 64 } };
  },
  apostolowie: () => {
    const w = m('#dba766', (x, y, z) => pasy(5, 0.3)(x, y, z) + (szum3(x / 2, y / 3, z / 2) - 0.5) * 0.2, (x, y, z) => (y < 3 ? hex('#8a6a48') : szum((y + szum3(x / 8, y / 8, z / 8) * 5) / 5 + 40, 8) > 0.62 ? hex('#efd09a') : 0)), cz: Czesc[] = [];
    for (const [x, z, r, h] of [[-44, 20, 9, 44], [-14, -6, 7, 40], [12, -34, 7, 42], [34, -58, 7, 39], [52, -90, 8, 40], [70, -112, 8, 38], [-58, -40, 5, 22]] as const) cz.push(C(slup(x, z, r, h, 0.22, 0.6), w, [x, h / 2, z, h / 2 + r * 2]), piana(x, z, r * 2.2, r * 1.6));
    cz.push(C(skalne((x, y, z) => max(100 - x + max(0, z + 60) * 0.25 - max(0, -z - 40) * 0.24, y - 45, -y) * 0.7, 2.4, 9, 0.7), w));
    return { cz, k: { x0: -66, x1: 112, y0: -8, y1: 54, gora: 0.13, zas: 170 } };
  },
  etretat: () => {
    const w = m('#ece2cb', (x, y, z) => (y % 5 < 0.7 ? -0.2 : 0) + (szum(x / 3 + 60, y / 14) - 0.5) * 0.3 + (szum3(x / 4, y / 4, z / 4) - 0.5) * 0.12, (x, y, z, _a, ny) => (ny > 0.7 && y > 50 ? hex('#6f9a45') : y < 4 ? hex('#8d8f78') : 0 * x * z));
    const kl: D = (x, y, z) => max(-x - 10 + szum(z / 12 + 40, 3) * 8 - z * 0.2, y - 62 - max(0, x - 40) * 0.1, -y, z - 24 - szum(x / 14 + 50, 6) * 8) * 0.8;
    const luk: D = bez(suma((x, y, z) => max(abs(z - 4) - 9 + y * 0.05, x + 4, -x - 40 - y * 0.02 , y - 56 - x * 0.35, -y) * 0.8), (x, y, z) => (hypot((x + 19) / 12.5, max(0, y - 20) / 21) - 1) * 12 + 0 * z);
    return { cz: [C(skalne(suma(kl, luk), 0.7, 4), w), C(skalne((x, y, z) => { const r = 9.5 * (1 - y / 74); return max(hypot((x + 62) / 1.1, z + 10) - r, y - 70, -y) * 0.8; }, 0.9, 4), w), piana(-62, -10, 17, 12), piana(-24, 8, 28, 14)], k: { x0: -84, x1: 66, y0: -4, y1: 74, gora: 0.06, bok: 0.22, zas: 110 } };
  },
  durdledoor: () => {
    const w = m('#cdb58a', (x, y, z) => pochyleWarstwy(x, y, z), (x, y, z, _a, ny) => (ny > 0.62 && y > 16 ? hex('#7d9c4c') : y < 2.4 ? hex('#7f7458') : 0 * x * z));
    const gr = (x: number) => (x < -30 ? 8 + (x + 52) * 0.9 : x < 26 ? 33 - abs(x + 6) * 0.22 : 30 + (x - 26) * 0.34) + szum(x / 7 + 40, 7) * 4;
    const pas: D = (x, y, z) => max((abs(z + sin(x / 18) * 3) - 7.5 - max(0, x - 26) * 0.7 + y * 0.1) * 0.8, (y - gr(x)) * 0.7, -y - 1, -x - 52);
    const brama: D = (x, y) => (hypot((x + 12) / 10, max(0, y - 9) / 13) - 1) * 9;
    return { cz: [C(skalne(bez(pas, brama), 1, 4.4, 0.7), w), piana(-14, 2, 42, 14)], k: { x0: -60, x1: 66, y0: -5, y1: 50, gora: 0.13, bok: 0.2, zas: 100 } };
  },
  reynisfjara: () => {
    const w = m('#3d3b44', (x, y, z) => (szum3(x / 2.4, y / 9, z / 2.4) - 0.5) * 0.6, zGory('#5b6a42', 0.74)), cz: Czesc[] = [];
    for (const [x, z, r, h, k] of [[-8, 0, 6, 60, 0.05], [10, -8, 6, 66, -0.03], [22, -4, 4, 40, 0.06], [-26, 6, 4.4, 26, 0.1], [36, -14, 3, 20, 0]] as const) cz.push(C(pochyl(skalne((a, b, c) => { const t = b / h; return max(hypot(a - x, c - z) - r * (1.5 - 1.42 * t), b - h, -b - 2) * 0.75; }, r * 0.3, r * 0.7, 2.4), k, x, 0), w, [x, h / 2, z, h * 0.65]), piana(x, z, r * 2.6, r * 1.7));
    return { cz, k: { x0: -44, x1: 48, y0: -5, y1: 68, gora: 0.08, zas: 80 } };
  },
  wrak: () => {
    const rdza = m('#8a4a30', (x, y) => (abs((x + 90) % 3) < 0.3 || abs(y % 2.4) < 0.2 ? -0.2 : 0) + (szum(x / 3 + 40, y / 2) - 0.5) * 0.5, plamy('#b5683c', 0.56, 3)), kad: D = (x, y, z) => { const t = (x + 24) / 48, b = 4.6 * Math.pow(max(0.02, sin(PI * min(1, max(0, t * 0.86 + 0.1)))), 0.5) * (0.55 + 0.45 * min(1, y / 6)); return bez((a, q, c) => max(abs(c) - b, q - 7 - (a > 14 ? (a - 14) * 0.3 : a < -16 ? 1.6 : 0), -q, abs(a) - 24) * 0.8, klocek(-2, 4.6, 0, 14, 9, 3.4))(x, y, z); };
    return { cz: [C(pochyl(kad, 0.06), rdza), C(suma(klocek(-17, 7, 0, 4, 6, 3), klocek(-17, 13, 0, 3, 2.4, 2.4), walec(-20, 0, 1.1, 13, 18)), m('#9a5a3c', okna(2.2, 3, 0.4, 0.4, 0.6))), C(suma(kapsula(2, 6, 0, 2, 20, 0, 0.3), kapsula(12, 6, 0, 12, 17, 0, 0.3), kapsula(2, 19, 0, -8, 12, 0, 0.14)), m('#5e3626')), { ...grunt(0, 4, 60, 26, '#f3ead2') }], k: { x0: -32, x1: 32, y0: -6, y1: 22, gora: 0.24, bok: 0.35, zas: 60 } };
  },
  ponta: () => {
    const w = m('#dd9f56', (x, y, z) => pasy(3.4, 0.28)(x, y, z) + (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.24, (x, y, z, _a, ny) => (ny > 0.7 && y > 12 ? hex('#a99a55') : y < 1.6 ? hex('#7d5c36') : szum((y + szum3(x / 6, y / 6, z / 6) * 4) / 3 + 50, 4) > 0.64 ? hex('#f0c987') : 0)), cz: Czesc[] = [];
    for (const [x, z, r, h] of [[-26, 4, 6, 19], [-13, -8, 5, 23], [4, 8, 3.4, 13], [31, 2, 5, 22], [40, -14, 8, 26]] as const) cz.push(C(slup(x, z, r, h, 0.26, 0.6), w, [x, h / 2, z, h / 2 + r * 2]), piana(x, z, r * 1.8, r * 1.4));
    cz.push(C(skalne(bez(klocek(17, -2, -4, 11, 22, 6, 2), elipsa(16, 3, -4, 5.4, 9.6, 20)), 1, 3.4, 0.7), w), piana(17, -4, 15, 9), C(skalne((x, y, z) => max(z + 24 + szum(x / 12 + 60, 3) * 8, y - 27, -y) * 0.7, 1.6, 6), w));
    return { cz, k: { x0: -46, x1: 54, y0: -4, y1: 34, gora: 0.12, zas: 80 } };
  },
  bixby: () => {
    const b = m('#cfc6b2', (x, y) => (abs(y % 6) < 0.4 ? -0.1 : 0) + 0 * x), luk: D = (x, y, z) => { const a = 70 - (x / 50) ** 2 * 62; return max(abs(y - a + 2.4) * 0.72 - 2.2, abs(abs(z) - 4) - 1.3, abs(x) - 52); };
    const cz: Czesc[] = [C(luk, b), C(klocek(0, 76, 0, 112, 4, 6.4), b), C(klocek(0, 80, 6, 112, 1.6, 0.6), b), C((x, y, z) => max(abs(((x + 1000) % 9.6) - 4.8) - 0.8, abs(z) - 5, y - 77, (abs(x) < 50 ? 70 - (x / 50) ** 2 * 62 : 6 + max(0, abs(x) - 50) * 1.3) - y, abs(x) - 98) * 0.9, b), C(suma(klocek(-52, 0, 0, 5, 78, 6.6), klocek(52, 0, 0, 5, 78, 6.6)), b)];
    const st = m('#8a7a58', (x, y, z) => (szum3(x / 6, y / 6, z / 6) - 0.5) * 0.6, (x, y, z, _a, ny) => (ny > 0.42 && szum3(x / 9, y / 9, z / 9) > 0.42 ? hex('#7f9650') : 0));
    for (const s of [-1, 1]) cz.push(C(skalne((x, y, z) => (y - (s * x - 56) * 1.35 + max(0, z - 6) * 0.9) * 0.55 + (s * x < 0 ? 40 : 0), 3, 14), st));
    return { cz, k: { x0: -112, x1: 112, y0: -2, y1: 96, gora: 0.06, bok: 0.3, zas: 150 } };
  },
  zolw: () => {
    const sk = m('#5f5a44', (x, y, z) => { const a = szum3(x * 1.2, y * 1.2, z * 1.2), q = abs((x * 1.6 + 90) % 1 - 0.5) < 0.06 || abs((z * 1.6 + x * 0.4 + 90) % 1 - 0.5) < 0.06; return (q ? -0.3 : 0) + (a - 0.5) * 0.3; }), sr = m('#8a8468', (x, y, z) => (szum3(x * 5, y * 5, z * 5) - 0.5) * 0.4);
    const jeden = (X: number, Z: number, s: number, o: number): Czesc[] => { const T = (d: D): D => { const q = obroc((x, y, z) => d(x / s, y / s, z / s) * s, o); return przesun(q, X, 0, Z); }; return [C(T(wspolne(elipsa(0, 0.85, 0, 1.5, 1.15, 1.15), klocek(0, 0.62, 0, 3, 3, 3))), sk, [X, 1.1 * s, Z, 2 * s]), C(T(suma(zlane(0.2, kapsula(1.2, 0.8, 0, 1.9, 1.45, 0, 0.24), elipsa(2.15, 1.55, 0, 0.4, 0.26, 0.24)), ...[[0.9, 0.8], [-0.9, 0.8], [0.9, -0.8], [-0.9, -0.8]].map(([a, b]) => kapsula(a, 0.7, b, a * 1.12, 0.12, b * 1.1, 0.34, 0.3)), klocek(0, 0.5, 0, 1.35, 0.3, 1, 0.12))), sr, [X, s, Z, 2.8 * s]), C(T(suma(kula(2.32, 1.62, 0.2, 0.06), kula(2.32, 1.62, -0.2, 0.06))), m('#1a1618'))]; };
    const cz = [...jeden(0, 0, 1, -0.5), ...jeden(-4.4, -3, 0.8, 0.4), ...jeden(4.6, -4, 0.66, 3.4), grunt(0, -1, 9, 6, '#8d9a4e')];
    for (const [x, z] of [[-6.6, -5], [6.8, -6], [2.2, -7]] as const) { cz.push(C(suma(kapsula(x, 0, z, x, 4.2, z, 0.34), kapsula(x, 2.6, z, x + 1.1, 4, z, 0.3), kapsula(x, 3, z, x - 1, 4.4, z, 0.3), elipsa(x, 4.8, z, 0.6, 0.8, 0.3), elipsa(x + 1.2, 4.6, z, 0.6, 0.7, 0.3), elipsa(x - 1.1, 5, z, 0.6, 0.7, 0.3)), m('#5f8a48', (a, b, c) => (szum3(a * 6, b * 6, c * 6) > 0.62 ? 0.25 : -0.05)), [x, 2.8, z, 4])); }
    return { cz, k: { x0: -8, x1: 8, y0: -1.2, y1: 7.7, gora: 0.2, zas: 14 } };
  },
  ansesource: () => {
    const w = m('#b89a86', (x, y, z) => (szum(x / 1.4 + 50, y / 9) - 0.5) * 0.5, (x, y, z) => (szum3(x / 4, y / 4, z / 4) > 0.6 ? hex('#8d7a72') : 0)), cz: Czesc[] = [{ ...grunt(0, 6, 40, 22, '#f6ecd4') }];
    for (const [x, z, rx, ry, rz] of [[-18, -4, 8, 10, 6], [-8, -9, 6, 14, 5], [2, -6, 7, 8, 6], [14, -8, 9, 12, 6], [24, -2, 6, 7, 5], [-26, 2, 5, 5, 4], [6, 4, 3.4, 2.6, 2.6], [-12, 6, 2.6, 2, 2], [18, 6, 3, 2.2, 2.2]] as const) cz.push(C(bez(skalne(elipsa(x, ry * 0.45, z, rx, ry, rz), 0.8, 4, 2.6), ...[0, 1].map((i) => pochyl(klocek(x - rx * 0.3 + i * rx * 0.62, ry * 0.4, z + rz, 0.4, ry * 2, 1.2, 0.3), (hash(x, i) - 0.5) * 0.4, x, ry))), w, [x, ry * 0.5, z, max(rx, ry) * 1.3]));
    for (const [x, z, h, k] of [[-22, -10, 26, 0.18], [8, -14, 30, -0.12], [28, -9, 24, -0.24]] as const) palma(cz, x, z, h, k);
    return { cz, k: { x0: -34, x1: 34, y0: -4, y1: 34, gora: 0.12, zas: 52 } };
  },
  railay: () => {
    const w = m('#cdbfa4', (x, y, z) => (szum3(x / 5, y / 26, z / 5) - 0.5) * 0.8, (x, y, z, _a, ny) => (ny > 0.24 && szum3(x / 7, y / 7, z / 7) > 0.4 ? hex('#4f8640') : szum(x / 4 + z / 5 + 70, y / 30) > 0.64 ? hex('#c98a55') : 0)), cz: Czesc[] = [];
    for (const [x, z, r, h] of [[-52, -4, 19, 88], [-26, -24, 13, 62], [44, -10, 20, 96], [22, -34, 12, 54], [70, 4, 14, 60], [2, -96, 13, 58], [-14, -120, 9, 38]] as const) cz.push(C(slup(x, z, r, h, 0.3, 1.5), w, [x, h / 2, z, h / 2 + r * 2]), piana(x, z, r * 1.3, r));
    const cz2: Czesc[] = [{ ...grunt(0, 34, 80, 20, '#f2e3bc') }]; for (const [x, k] of [[-44, 0.14], [-30, 0.2], [38, -0.2], [52, -0.1]] as const) palma(cz2, x, 26, 24, k);
    cz2.push(C(suma((x, y, z) => max(abs(z - 40) - 2.2 * (1 - (x / 11) ** 2), abs(y - 1.6 - (x / 11) ** 4 * 5) - 1.3, abs(x) - 12) * 0.7), m('#8a5a36')), C(rzad(kapsula(0, 2, 40, 0, 6, 40, 0.2), 5, -1, 1), m('#6e472c')), C((x, y, z) => max(abs(y - 6.4 + z * 0) - 0.3, abs(x) - 6.4, abs(z - 40) - 2.2), m('#d95f7a')));
    return { cz: [...cz, ...cz2], k: { x0: -76, x1: 88, y0: -10, y1: 100, gora: 0.13, zas: 150 } };
  },
  fundy: () => {
    const w = m('#9d5a42', (x, y, z) => pasy(1.9, 0.26)(x, y, z) + (szum3(x, y, z) - 0.5) * 0.3, (x, y, z, _a, ny) => (y > 14.5 && ny > -0.2 ? hex('#4d7a3c') : y < 5 ? hex('#5b4a3a') : 0 * x * z)), cz: Czesc[] = [{ ...grunt(0, 6, 44, 22, '#a57a5c') }];
    const kw = (x: number, z: number, r: number, h: number) => { cz.push(C(skalne((a, b, c) => { const t = b / h, q = r * (0.52 + 0.62 * Math.pow(t, 1.5) + 0.25 * max(0, 0.2 - t)); return max(hypot(a - x, c - z) - q, b - h, -b - 1) * 0.62; }, r * 0.16, r * 0.6), w, [x, h / 2, z, h * 0.8])); for (let i = 0; i < 4; i++) { const X = x + (hash(i, x) - 0.5) * r * 1.6, Z = z + (hash(i, z, 2) - 0.5) * r, H = 5 + hash(i, x, 3) * 5; cz.push(C(walec(X, Z, 1.5, h - 0.6, h + H, 0.1), m('#2f6440', (_a, b) => (b % 1.4 < 0.4 ? -0.24 : 0)))); } };
    kw(-18, 0, 6.6, 17); kw(-2, -7, 5.4, 18); kw(13, 0, 7.4, 16); kw(29, -6, 7, 18); kw(-33, -7, 7, 18);
    return { cz, k: { x0: -42, x1: 42, y0: -4, y1: 30, gora: 0.1, zas: 64 } };
  },
  bialapustynia: () => {
    const w = m('#f1ece0', (x, y, z) => pasy(1.4, 0.16)(x, y, z) + (szum3(x, y, z) - 0.5) * 0.16, (x, y, z) => (y < 1.2 ? hex('#d8c49a') : 0 * x * z)), cz: Czesc[] = [];
    const g = (x: number, z: number, s: number) => cz.push(C(skalne(zlane(0.8 * s, walec(x, z, 1.5 * s, -0.4, 3.4 * s, 0.9 * s), elipsa(x + 0.4 * s, 4.6 * s, z, 3.4 * s, 1.7 * s, 2.6 * s)), 0.24 * s, 1.2 * s), w, [x, 3 * s, z, 4.6 * s]));
    g(-5, 0, 1.5); g(9, -7, 1.1); g(-17, -9, 1.2); g(20, -16, 1.4); g(1, -24, 1.3); g(-28, -26, 1.6); g(-38, -4, 1.2); g(37, -4, 1.5); g(48, -18, 1.3); g(-50, -14, 1.5);
    const kur: D = zlane(0.7, elipsa(16, 2, 3, 2.6, 1.6, 1.4), kapsula(17.8, 2.4, 3, 18.6, 4.4, 3, 0.7, 0.5), elipsa(19.2, 4.8, 3, 1, 0.6, 0.6), walec(15.6, 3, 0.7, -0.4, 1.4)); cz.push(C(skalne(kur, 0.14, 1), w));
    for (let i = 0; i < 30; i++) { const x = (hash(i, 1) - 0.5) * 124, z = -34 - hash(i, 2) * 40, r = 2 + hash(i, 3) * 4; cz.push(C(skalne((a, b, c) => max(hypot(a - x, c - z) - r * (1.1 - b / (r * 2.6)), b - r * 1.7, -b) * 0.6, r * 0.2, r * 0.6), w, [x, r, z, r * 2])); }
    cz.push({ ...grunt(0, -26, 60, 48, '#e6d2a6') });
    return { cz, k: { x0: -31, x1: 31, y0: -3, y1: 21, gora: 0.13, zas: 100 } };
  },
  rekaPustyni: () => {
    const w = m('#d8b48c', (x, y, z) => (szum3(x / 1.5, y / 1.5, z / 1.5) - 0.5) * 0.26, plamy('#c39a72', 0.6, 3)), p = (x: number, y: number, x2: number, y2: number, x3: number, y3: number, r: number): D => zlane(0.7, kapsula(x, y, 0, x2, y2, 0.5, r, r * 0.92), kapsula(x2, y2, 0.5, x3, y3, 0.1, r * 0.92, r * 0.66));
    return { cz: [C(skalne(zlane(1.1, klocek(0, -1, 0, 2.7, 5.6, 1.1, 1), p(-2.2, 4, -2.9, 6.8, -3.2, 9, 0.62), p(-0.8, 4.2, -1, 7.6, -1, 10.4, 0.68), p(0.7, 4.2, 0.9, 7.8, 1.1, 10.9, 0.68), p(2.1, 4, 2.6, 7, 3.1, 9.6, 0.64), p(2.4, 0.8, 4.6, 2.4, 5.4, 5, 0.7)), 0.1, 1), w), { ...grunt(0, 0, 13, 7, '#c8a57c') }], k: { x0: -9, x1: 9, y0: -1.4, y1: 12.4, gora: 0.1, bok: 0.16, zas: 16 } };
  },
  goraLodowa: () => {
    const w = m('#dff0f6', (x, y, z) => (szum3(x / 5, y / 3, z / 5) - 0.5) * 0.3, (x, y, z, _a, ny) => (y < 2.4 ? hex('#5fc4dc') : ny < 0.1 && szum(x / 6 + y / 3 + 50, z / 6 + 40) > 0.55 ? hex('#9fd6ea') : 0)), cz: Czesc[] = [];
    const g = (x: number, z: number, s: number, i: number) => { const d: D[] = []; for (let q = 0; q < 4; q++) { const X = x + (hash(i, q, 1) - 0.5) * 26 * s, h = (12 + hash(i, q, 2) * 20) * s, r = (9 + hash(i, q, 3) * 8) * s; d.push(pochyl(graniak(X, z + (hash(i, q, 4) - 0.5) * 10 * s, r, -2, h, 5, hash(i, q, 5) * 3, r * 0.34), (hash(i, q, 6) - 0.5) * 0.5, X, 0)); } cz.push(C(skalne(suma(...d), 0.7 * s, 5 * s), w, [x, 12 * s, z, 34 * s]), { ...piana(x, z, 30 * s, 16 * s), m: { c: '#7fd0e0', bezTuszu: true } }); };
    g(-34, 0, 1, 1); g(28, -16, 1.3, 2); g(-2, -44, 1.1, 3); g(70, 10, 0.7, 4); g(-78, -24, 0.9, 5); g(10, 22, 0.4, 6);
    return { cz, k: { x0: -104, x1: 104, y0: -14, y1: 44, gora: 0.18, zas: 150 } };
  },
  szamanka: () => {
    const w = m('#a5907a', (x, y, z) => (szum3(x / 4, y / 7, z / 4) - 0.5) * 0.6, (x, y, z, _a, ny) => (ny > 0.66 && szum3(x / 5, y / 5, z / 5) > 0.5 ? hex('#8f9a55') : szum3(x / 5 + 9, y / 5, z / 5) > 0.63 ? hex('#c0a07c') : 0)), d = (x: number, z: number, r: number, h: number): D => skalne((a, b, c) => max(hypot((a - x) / 1.15, c - z) - r * (1.25 - b / h * 0.95), b - h, -b - 2) * 0.7, r * 0.34, r * 0.6, 1.3);
    return { cz: [C(suma(d(-15, 0, 15, 40), d(-4, 4, 9, 24)), w), C(suma(d(21, -2, 14, 34), d(10, 3, 9, 18)), w), C(skalne((x, y, z) => max(abs(z) - 9, y - 7, abs(x) - 40) * 0.6, 1, 4), w), piana(2, 2, 48, 18)], k: { x0: -50, x1: 50, y0: -5, y1: 44, gora: 0.1, zas: 70 } };
  },
  uros: () => {
    const tr = m('#d9b65c', (x, y, z) => (szum(x * 1.4 + 40, y * 0.6 + z * 1.4 + 40) - 0.5) * 0.5), sl = m('#c79f4a', (x, y, z) => (abs((x + z + 90) % 0.5) < 0.18 ? -0.16 : 0.04) + (y % 1 < 0.2 ? -0.1 : 0)), cz: Czesc[] = [C(skalne((x, y, z) => max((hypot(x / 24, z / 11) - 1) * 9, y - 1, -y - 1) * 0.8, 0.2, 1.4), tr)];
    const ch = (x: number, z: number) => cz.push(C(klocek(x, 1, z, 2.5, 2.6, 2), sl), C(dach(x, 3.4, z, 3.3, 2.6, 2.6, 'z'), tr), C(klocek(x + 0.3, 1, z + 2, 0.6, 1.9, 0.3), m('#4a3420'))); ch(-13, -3); ch(-4, -5); ch(6, -4);
    // Łódź z trzciny z głową pumy.
    const l: D = (x, y, z) => { const t = (x - 26) / 11, yy = 0.9 + t * t * t * t * 6; return (hypot(y - yy, (abs(z - 9) - 1.3) * 0.9) - 1.15 * (1.1 - abs(t) * 0.35)) * 0.6 + max(0, abs(t) - 1) * 8; }; cz.push(C(l, m('#cfa850', (x) => (abs((x + 90) % 1.6) < 0.3 ? -0.3 : 0))), C(zlane(0.3, elipsa(37.2, 7.4, 9, 1.4, 1.1, 1.1), elipsa(14.8, 7.4, 9, 1.4, 1.1, 1.1)), m('#e0bd66')), C(klocek(26, 1.6, 9, 3, 2.6, 1.6), sl), C(dach(26, 4.2, 9, 3.4, 1.4, 1.9, 'x'), tr));
    for (let i = 0; i < 4; i++) { const x = -9 + i * 5, z = 2 + (i % 2) * 2; cz.push(C(suma(walec(x, z, 0.75, 1, 2.2, 0.4), kapsula(x, 2.2, z, x, 2.9, z, 0.4)), m(['#d8456a', '#e8a02e', '#4c7fc0', '#7a4aa0'][i])), C(suma(kula(x, 3.5, z, 0.34), walec(x, z, 0.62, 3.7, 3.84), walec(x, z, 0.3, 3.8, 4.2)), m('#5a3626'))); }
    for (let i = 0; i < 26; i++) { const x = -26 + hash(i, 1) * 54, z = -13 - hash(i, 2) * 5; cz.push(C(kapsula(x, -1, z, x + hash(i, 3) - 0.5, 4 + hash(i, 4) * 3, z, 0.14), m('#8aa04c'))); }
    return { cz, k: { x0: -27, x1: 41, y0: -4, y1: 13, gora: 0.2, bok: 0.05, zas: 52 } };
  },
  pnie: () => { // zatopione świerki jeziora Kaindy
    const cz: Czesc[] = [];
    for (let i = 0; i < 46; i++) { const x = (hash(i, 1) - 0.5) * 100, z = 18 - hash(i, 2) * 90, h = 9 + hash(i, 3) * 15; cz.push(C(suma(walec(x, z, 0.62, -1, h, 0.16), ...[0.45, 0.62, 0.78].map((q, j) => kapsula(x, h * q, z, x + (hash(i, j, 5) - 0.5) * 3, h * q + 0.5, z, 0.13))), m('#b9ac98', (_a, y) => (szum(y / 2 + 40, i) - 0.5) * 0.5 - (y < 1 ? 0.3 : 0)), [x, h / 2, z, h / 2 + 2]), C(elipsa(x, 0, z, 1.6, 0.12, 0.8), { c: '#9fe0dc', bezTuszu: true })); }
    return { cz, k: { x0: -50, x1: 50, y0: -4, y1: 34, gora: 0.2, zas: 100 } };
  },
  baobaby: () => {
    const cz: Czesc[] = [{ ...grunt(0, -20, 70, 60, '#c2834f') }], pn = m('#a9826a', (x, y, z) => (szum3(x, y / 5, z) - 0.5) * 0.44, plamy('#8f6d5a', 0.6, 3));
    const b = (x: number, z: number, s: number, i: number) => { const h = 21 * s; cz.push(C(skalne((a, y, c) => { const t = y / h, r = 2.5 * s * (1.12 - 0.12 * t + 0.1 * sin(t * 5) - max(0, t - 0.86) * 3); return max(hypot(a - x, c - z) - r, y - h, -y) * 0.8; }, 0.16 * s, 1.2), pn, [x, h / 2, z, h * 0.62])); for (let q = 0; q < 7; q++) { const a = q / 7 * 2 * PI + i, L = (4 + hash(i, q) * 2.4) * s, X = x + cos(a) * L, Z = z + sin(a) * L * 0.8, Y = h + (1.6 + hash(i, q, 2) * 2) * s; cz.push(C(kapsula(x + cos(a) * s, h - 1.2 * s, z + sin(a) * s, X, Y, Z, 0.55 * s, 0.2 * s), pn, [x, h, z, 8 * s]), korona(X, Y + 0.5 * s, Z, 2 * s, '#5d8a3e', 0.5)); } };
    b(-13, 4, 1.1, 1); b(14, 2, 1.05, 2); b(-17, -22, 1, 3); b(17, -24, 1.02, 4); b(-14, -50, 1, 5); b(20, -54, 1, 6); b(-30, -36, 0.9, 7); b(36, -30, 0.95, 8);
    cz.push(C((x, y, z) => max(abs(x) - 3.6 - szum(z / 9 + 50, 2), abs(y - 0.12) - 0.1, abs(z + 24) - 60), { c: '#dba066', bezTuszu: true, w: (x) => (abs(abs(x) - 1.7) < 0.5 ? -0.16 : 0) }));
    return { cz, k: { x0: -40, x1: 42, y0: -5, y1: 32, gora: 0.13, zas: 110 } };
  },
  mittens: () => {
    const w = m('#b8553a', (x, y, z) => pasy(16, 0.2)(x, y, z) + (szum3(x / 14, y / 90, z / 14) - 0.5) * 0.7, (x, y, z) => (y < 105 && szum3(x / 40, y / 40, z / 40) > 0.6 ? hex('#cc7a52') : 0)), cz: Czesc[] = [];
    const g = (x: number, z: number, rx: number, h: number, kciuk = 0) => { cz.push(C(skalne((a, b, c) => max(hypot((a - x) / rx, (c - z) / (rx * 0.8)) * rx - rx * 1.02, b - h, 100 - b) * 0.8, rx * 0.1, 26, 5), w), C(skalne((a, b, c) => max(hypot((a - x) / 1.2, c - z) - rx * 1.05 - (108 - b) * 1.7, b - 108, -b) * 0.45, 5, 40), w)); if (kciuk) cz.push(C(skalne((a, b, c) => max(hypot((a - x - kciuk) / 1, c - z) - 15, b - h + 30, 90 - b) * 0.8, 2, 20, 5), w)); };
    g(-300, 0, 78, 300, 118); g(230, -160, 82, 310, -124); g(20, -700, 120, 280);
    return { cz, k: { x0: -620, x1: 560, y0: -10, y1: 330, gora: 0.03, zas: 1000 } };
  },
  trecimeW: () => {
    const w = m('#d6c1a2', (x, y, z) => (szum3(x / 16, y / 70, z / 16) - 0.5) * 0.8 + pasy(30, 0.12)(x, y, z), (x, y, z) => (szum(x / 26 + 40, y / 90) > 0.62 ? hex('#b5876a') : 0 * z)), cz: Czesc[] = [], g = (x: number, z: number, r: number, h: number, k: number) => cz.push(C(skalne((a, b, c) => { const t = b / h; return max(hypot((a - x - t * k) / 1.08, c - z) - r * (1.06 - 0.5 * t * t), b - h + abs(a - x - k) * 0.55, -b) * 0.62; }, r * 0.24, r * 0.6, 3), w, [x, h / 2, z, h * 0.8]));
    g(0, 0, 120, 560, 8); g(-190, -20, 112, 480, 14); g(205, 10, 92, 430, -20); g(300, 30, 40, 250, 0); g(-300, 10, 60, 280, 0); g(112, 40, 26, 300, 0);
    cz.push(C(skalne((x, y, z) => (y - 90 + max(0, abs(x) - 230) * 0.5 + max(0, z) * 0.7) * 0.6, 12, 60), m('#b9b1a0', (x, y, z) => (szum3(x / 14, y / 14, z / 14) - 0.5) * 0.4)));
    return { cz, k: { x0: -470, x1: 470, y0: -10, y1: 580, gora: 0.04, zas: 700 } };
  },
  tortole: () => {
    const w = m('#b98a5e', (x, y, z) => pasy(9, 0.26)(x, y, z) + (szum3(x / 6, y / 6, z / 6) - 0.5) * 0.2, zGory('#7f9a4a', 0.5)), cz: Czesc[] = [];
    for (const [x, z] of [[-130, 10], [0, -30], [125, -10]] as const) cz.push(C(skalne((a, b, c) => { const r = hypot(a - x, c - z), wall = r - 44, st = b > 118 ? r - 47 + (b - 118) * 1.15 : wall; return max(st, b - 160, 40 - b) * 0.66; }, 3, 14, 0.8), w, [x, 100, z, 90]), C(skalne((a, b, c) => max(hypot(a - x, c - z) - 44 - (60 - b) * 1.1, b - 60, -b) * 0.6, 4, 20), m('#6f8f45', (a, b, c) => (szum3(a / 6, b / 6, c / 6) - 0.5) * 0.6), [x, 30, z, 130]));
    return { cz, k: { x0: -230, x1: 225, y0: 0, y1: 170, gora: 0.08, zas: 300 } };
  },
};
function walec0(x: number, y: number, r: number): D { return (a, b, c) => max(hypot(a - x, b - y) - r, abs(c) - 9); }
const pochyleWarstwy = (x: number, y: number, z: number) => (szum((y * 0.8 + x * 0.5) / 3.4 + 60, 4) - 0.5) * 0.6 + (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.2;
function palma(cz: Czesc[], x: number, z: number, h: number, k: number) {
  const X = x + k * h, g: D[] = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; g.push(kapsula(X, h, z, X + cos(a) * h * 0.2, h + h * 0.05, z + sin(a) * h * 0.2, h * 0.02, h * 0.024), kapsula(X + cos(a) * h * 0.2, h + h * 0.05, z + sin(a) * h * 0.2, X + cos(a) * h * 0.34, h - h * 0.1, z + sin(a) * h * 0.34, h * 0.024, h * 0.004)); }
  cz.push(C(zlane(1, kapsula(x, 0, z, x + k * h * 0.4, h * 0.55, z, h * 0.028, h * 0.02), kapsula(x + k * h * 0.4, h * 0.55, z, X, h, z, h * 0.02, h * 0.016)), m('#9a7a58', (_a, y) => (y % 1.4 < 0.4 ? -0.24 : 0)), [x + k * h / 2, h / 2, z, h * 0.65]), C(suma(...g), m('#4f9a42', (a, b, c) => (szum3(a * 2, b * 2, c * 2) - 0.5) * 0.4), [X, h, z, h * 0.42]));
}
void obrecz;
