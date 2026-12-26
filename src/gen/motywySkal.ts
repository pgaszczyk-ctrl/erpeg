// Słynne lasy skalne, iglice i pasiaste wzgórza do widoków cudów świata (gen/rzezbiarz.ts). Jednostka = mniej więcej metr, ziemia: y = 0.
import { hash, hex, szum } from './wspolne';
import { bez, hypot, elipsa, klocek, kapsula, kula, dach, pasy, skalne, suma, szum3, walec, zlane, type Czesc, type D, type Mat } from './rzezbiarz';
import { grunt, type Model } from './motywyBudowle';

const { abs, max, min, sin, cos, PI } = Math;
const m = (c: string, w?: Mat['w'], k?: Mat['k']): Mat => ({ c, w, k });
const C = (d: D, mat: Mat, b?: Czesc['b']): Czesc => ({ d, m: mat, b });
const zGory = (c: string, prog = 0.6) => { const h = hex(c); return (x: number, y: number, z: number, _a: number, ny: number) => (ny > prog + (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.5 ? h : 0); };
const korona = (x: number, y: number, z: number, r: number, c = '#4c8a3c', sp = 0.75): Czesc => C(skalne(elipsa(x, y, z, r, r * sp, r), r * 0.28, r * 0.42), m(c, (a, b, q) => (szum3(a / r * 5, b / r * 5, q / r * 5) - 0.5) * 0.6), [x, y, z, r * 1.4]);
/** Słup skalny o nieregularnym przekroju; `ksz` = promień przy wysokości t (0…1). */
const slup = (x: number, z: number, r: number, h: number, ksz: (t: number) => number, g: number, s: number, py = 1, y0 = 0): D => { const f = hash(Math.round(x * 7), Math.round(z * 7), 5) * 9; return skalne((a, b, c) => { const t = max(0, min(1, (b - y0) / h)), k = Math.atan2(c - z, a - x), q = r * ksz(t) * (1 + 0.13 * sin(k * 3 + f) + 0.07 * sin(k * 5 + f * 2)); return max(hypot(a - x, c - z) - q, b - y0 - h, y0 - 3 - b) * 0.68; }, g, s, py); };
/** Sosna górska: pień i spłaszczone piętra korony. */
const sosna = (cz: Czesc[], x: number, y: number, z: number, h: number, c = '#33663f') => { cz.push(C(kapsula(x, y - 0.5, z, x + h * 0.1, y + h * 0.8, z, h * 0.05), m('#6a5040'), [x, y + h * 0.4, z, h * 0.6])); for (let i = 0; i < 3; i++) cz.push(korona(x + h * (i & 1 ? 0.16 : -0.12) + h * 0.06, y + h * (0.55 + i * 0.2), z, h * (0.36 - i * 0.07), c, 0.42)); };
const balon = (cz: Czesc[], x: number, y: number, z: number, r: number, c: string, c2: string) => { const h2 = hex(c2); cz.push(C(zlane(r * 0.5, kula(x, y, z, r), walec(x, z, r * 0.24, y - r * 1.5, y - r * 0.4, r * 0.8)), m(c, undefined, (a, _b, q) => (Math.floor((Math.atan2(q - z, a - x) / PI + 1) * 5) & 1 ? h2 : 0)), [x, y - r * 0.2, z, r * 1.6]), C(klocek(x, y - r * 2.05, z, r * 0.17, r * 0.26, r * 0.17), m('#7a5434'), [x, y - r * 1.9, z, r * 0.4]), C(suma(kapsula(x - r * 0.15, y - r * 1.8, z, x - r * 0.2, y - r * 1.4, z, r * 0.02), kapsula(x + r * 0.15, y - r * 1.8, z, x + r * 0.2, y - r * 1.4, z, r * 0.02)), m('#4a3a30'), [x, y - r * 1.6, z, r * 0.4])); };

/** Las iglic: rzędy od tyłu do przodu z losowym przesunięciem. */
const las = (cz: Czesc[], n: [rzedy: number, wRzedzie: number], sz: number, gl: number, f: (x: number, z: number, i: number, r: number) => void) => { for (let r = 0; r < n[0]; r++) { const L = Math.ceil(n[1] * 0.45); for (let i = -L; i < n[1] + L; i++) { const x = (i + 0.5 - n[1] / 2 + (hash(i, r, 21) - 0.5) * 0.8) * sz / n[1] * (1 + r * 0.24), z = -r * gl / n[0] - hash(i, r, 22) * gl / n[0] * 0.8; f(x, z, i + 40 + r * 97, r); } } };

/** Pasiaste wzgórza (Tęczowa Góra, Danxia): barwy warstw idą skosem przez grzbiety. */
const pasiaste = (barwy: string[], grzbiet: (x: number, z: number) => number, skos: [number, number, number], gr: number, k: Model['k']): Model => {
  const P = barwy.map(hex), mat: Mat = { ...m('#ffffff', (x, y, z) => (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.26, (x, y, z) => { const v = (x * skos[0] + y * skos[1] + z * skos[2]) / gr + (szum(x / 34 + 60, z / 34 + 40) - 0.5) * 2.4 + (szum3(x / 5, y / 5, z / 5) - 0.5) * 0.36 + 900; return P[Math.floor(v) % P.length]; }) };
  return { cz: [C((x, y, z) => (y - grzbiet(x, z)) * 0.5, mat)], k };
};

export const SKALY: Record<string, () => Model> = {
  kapadocja: () => {
    const cz: Czesc[] = [grunt(0, -30, 120, 90, '#d9b98c')], w = m('#e0c39a', (x, y, z) => pasy(3, 0.14)(x, y, z) + (szum3(x / 2, y / 6, z / 2) - 0.5) * 0.24, (x, y, z) => (y < 5 && szum3(x / 6, y / 6, z / 6) > 0.62 ? hex('#cfa57c') : 0)), cz1 = m('#6a5248', (x, y, z) => (szum3(x, y, z) - 0.5) * 0.4);
    las(cz, [4, 8], 104, 84, (x, z, i, r) => {
      const h = 15 + hash(i, 3) * 13 + r * 3, q = 4 + hash(i, 4) * 1.8, oknaD: D[] = [];
      for (let j = 0; j < 3; j++) { const y = h * (0.12 + j * 0.2), k = PI * 0.5 + (hash(i, j, 6) - 0.5) * 1.3, R = q * (1.05 - y / h * 0.7); oknaD.push(elipsa(x + cos(k) * R, y, z + sin(k) * R, 0.8, j ? 1 : 1.5, 1.5)); }
      cz.push(C(bez(slup(x, z, q, h, (t) => 1.16 - 0.86 * t ** 0.86, q * 0.1, q * 0.5), ...oknaD), w, [x, h / 2, z, h * 0.62 + q]));
      if (hash(i, 5) < 0.72) cz.push(C(skalne(zlane(0.8, walec(x, z, q * 0.36, h - 1.6, h + 1.2, q * 0.62), elipsa(x, h + 1.4, z, q * 0.7, q * 0.36, q * 0.66)), 0.24, 1.2), cz1, [x, h + 0.6, z, q * 1.2]));
    });
    balon(cz, -31, 42, -30, 5.4, '#d8453c', '#f0c24a'); balon(cz, 24, 47, -46, 6.4, '#3f79b8', '#f3f0e4'); balon(cz, 47, 37, -10, 3.6, '#e08a34', '#f6e6b4'); balon(cz, -6, 50, -80, 4.4, '#5b9a4c', '#f2de6a'); balon(cz, -52, 33, -60, 3.4, '#8a5fb0', '#f3f0e4');
    return { cz, k: { x0: -58, x1: 58, y0: -2, y1: 56, gora: 0.05, bok: 0.1, zas: 110, dal: 120 } };
  },
  meteory: () => {
    const cz: Czesc[] = [], w = m('#8d877c', (x, y, z) => (szum3(x / 6, y / 60, z / 6) - 0.5) * 0.8 + (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.16, (x, y, z, _a, ny) => (ny > 0.62 || (y < 60 && szum3(x / 9, y / 9, z / 9) > 0.6) ? hex('#587f3f') : szum(x / 9 + 60, y / 80 + z / 9) > 0.66 ? hex('#6d6862') : 0));
    const sk = (x: number, z: number, r: number, h: number) => cz.push(C(slup(x, z, r, h, (t) => 1.12 - 0.1 * sin(t * 3) - 0.26 * max(0, t - 0.86) / 0.14, r * 0.12, r * 0.5, 3), w, [x, h / 2, z, h * 0.6 + r]));
    const kl = (x: number, y: number, z: number, s: number) => { const mur = m('#e6d8b8', (a, b) => (abs((a / s) % 3 - (a < 0 ? -1.5 : 1.5)) < 0.42 && abs((b - y) / s % 3.4 - 2) < 0.6 ? -0.62 : 0)), d = m('#c2533a', (a, b) => (abs((b * 2 + a) % 2) < 0.6 ? -0.14 : 0.04)); for (const [a, h, b, c] of [[-7, 7, 5, 4], [2, 9, 5, 4], [9, 6, 4, 4]] as const) cz.push(C(klocek(x + a * s, y - 4, z + c * 0.4 * s, b * s, h * s + 4, 4 * s), mur, [x + a * s, y + 3 * s, z, 9 * s]), C(dach(x + a * s, y + h * s, z + c * 0.4 * s, (b + 0.8) * s, 2.6 * s, 4.7 * s, 'x'), d, [x + a * s, y + (h + 1) * s, z, 8 * s])); cz.push(C(walec(x + 3 * s, z - 2 * s, 2.1 * s, y, y + 13 * s), mur, [x + 3 * s, y + 7 * s, z, 9 * s]), C(elipsa(x + 3 * s, y + 13 * s, z - 2 * s, 2.7 * s, 2.4 * s, 2.7 * s), d, [x + 3 * s, y + 13 * s, z, 3 * s])); for (let i = 0; i < 4; i++) cz.push(korona(x + (i - 1.5) * 7 * s, y + 1.6 * s, z + 6 * s, 2.2 * s, '#4a7a3a')); };
    sk(-62, 0, 30, 118); kl(-62, 118, 6, 1.5); sk(54, -50, 34, 150); kl(54, 150, -44, 1.6); sk(-2, -130, 26, 160); kl(-2, 160, -126, 1.3); sk(124, -10, 22, 92); sk(-138, -60, 26, 134); sk(-104, 34, 13, 62); sk(16, 20, 11, 48); sk(96, 26, 10, 40);
    cz.push(C(skalne((x, y, z) => (y - 12 - szum(x / 40 + 60, z / 40 + 60) * 20 + max(0, z - 10) * 0.6) * 0.6, 3, 8), { ...m('#4f7f3a', (x, y, z) => (szum3(x / 4, y / 4, z / 4) - 0.5) * 0.8), bezTuszu: true }));
    return { cz, k: { x0: -170, x1: 162, y0: 0, y1: 192, gora: 0.05, bok: 0.12, zas: 260, dal: 260, mgla: { c: '#c3d6dc', od: 30, do: 260, ile: 0.5 } } };
  },
  zhangjiajie: () => {
    const cz: Czesc[] = [], w = m('#a98a72', (x, y, z) => pasy(9, 0.3)(x, y, z) + (szum3(x / 5, y / 26, z / 5) - 0.5) * 0.5, (x, y, z, _a, ny) => (ny > 0.42 || szum3(x / 8, y / 6, z / 8) > 0.6 ? hex('#4f7f42') : 0));
    las(cz, [4, 7], 230, 280, (x, z, i, r) => { const h = 105 + hash(i, 3) * 80 + r * 12, q = 9 + hash(i, 4) * 6; cz.push(C(slup(x, z, q, h, (t) => 1.1 - 0.16 * sin(t * 7 + i) - 0.1 * t, q * 0.2, q * 0.55, 1.6), w, [x, h / 2, z, h * 0.56 + q])); for (let j = 0; j < 4; j++) sosna(cz, x + (hash(i, j, 7) - 0.5) * q * 1.4, h - 1, z + (hash(i, j, 8) - 0.3) * q, 9 + hash(i, j, 9) * 7, j & 1 ? '#2f6140' : '#3d7245'); });
    return { cz, k: { x0: -132, x1: 132, y0: 18, y1: 214, gora: 0.02, zas: 330, dal: 330, mgla: { c: '#d3e2e2', od: -10, do: 290, ile: 0.8 } } };
  },
  shilin: () => {
    const cz: Czesc[] = [grunt(0, -40, 90, 70, '#8f9a5a')], w = m('#8e9191', (x, y, z) => (szum(x / 1.3 + 60, z / 1.3 + y / 20) - 0.5) * 0.8 + (y % 4.4 < 0.4 ? -0.2 : 0), (x, y, z) => (szum3(x / 4, y / 9, z / 4) > 0.62 ? hex('#6b6f70') : 0));
    las(cz, [5, 12], 92, 66, (x, z, i, r) => { const h = 12 + hash(i, 3) * 15 + r * 2.4, q = 2.2 + hash(i, 4) * 1.7; cz.push(C(slup(x, z, q, h, (t) => 1.24 - 0.5 * t - 0.44 * max(0, t - 0.7) / 0.3 + 0.08 * sin(t * 13 + i), q * 0.14, q * 0.4, 1.8), w, [x, h / 2, z, h * 0.56 + q * 1.4])); if (hash(i, 6) < 0.16) cz.push(korona(x + 2, 1.6, z + 2, 2.2, '#4f8a3f')); });
    return { cz, k: { x0: -46, x1: 46, y0: -2, y1: 40, gora: 0.05, zas: 80, dal: 90, mgla: { c: '#c5d4d8', od: 14, do: 80, ile: 0.4 } } };
  },
  tsingy: () => {
    const cz: Czesc[] = [], w = m('#868c94', (x, y, z) => (szum(x * 1.4 + 60, z * 1.4 + 40) - 0.5) * 0.9 + (szum(y / 3 + 40, 6) - 0.5) * 0.3);
    las(cz, [7, 17], 88, 66, (x, z, i, r) => { const h = 18 + hash(i, 3) * 13 + r * 2.6, q = 2.4 + hash(i, 4) * 1.4; cz.push(C(slup(x, z, q, h, (t) => 1.2 * (1 - t) ** 0.8 + 0.03, q * 0.1, q * 0.3, 3), w, [x, h / 2, z, h * 0.56 + q])); });
    const y0 = (x: number) => 27 + (x / 22) ** 2 * 2.6; // wiszący mostek z drabinką
    cz.push(C((x, y, z) => max(abs(y - y0(x)) - 0.22, abs(z - 7) - 0.8, abs(x) - 23) * 0.8, m('#a8743f', (x) => (abs((x + 90) % 1.2) < 0.3 ? -0.5 : 0.05))), C((x, y, z) => max(min(hypot(y - y0(x) - 1.9, abs(z - 7) - 0.8) - 0.12, max(abs(((x + 92) % 4) - 2) - 0.1, abs(y - y0(x) - 1) - 1, abs(abs(z - 7) - 0.8) - 0.1)), abs(x) - 23) * 0.8, m('#d9d2c0')));
    return { cz, k: { x0: -44, x1: 44, y0: 2, y1: 47, gora: 0.07, zas: 80, dal: 80, mgla: { c: '#b9cdd6', od: 8, do: 70, ile: 0.5 } } };
  },
  szczeliniec: () => {
    const cz: Czesc[] = [grunt(0, -10, 60, 40, '#6f8f45')], w = m('#a79c86', (x, y, z) => pasy(1.6, 0.34)(x, y, z) + (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.2, (x, y, z, _a, ny) => (ny > 0.7 ? hex('#6d8a45') : szum3(x / 4, y / 6, z / 4) > 0.63 ? hex('#7a7364') : 0));
    // Bloki piaskowca ze szczelinami, kulami i grzybami.
    for (const [x, z, a, h, b] of [[-26, -10, 7, 15, 7], [-13, -13, 5, 18, 6], [-3.4, -15, 3.6, 13, 6], [6, -13, 4.6, 20, 6], [17, -12, 5.6, 16, 7], [29, -8, 6, 12, 7], [-20, 3, 3, 7, 3], [23, 4, 3.4, 6, 3]] as const) cz.push(C(skalne(klocek(x, -1, z, a, h + 1, b, 1.7), 0.5, 2.6, 0.6), w, [x, h / 2, z, h * 0.7 + a]));
    cz.push(C(skalne(zlane(1, walec(-8, 3, 1.5, 0, 5, 1), elipsa(-7.6, 6.4, 3, 3.4, 1.8, 2.8)), 0.3, 1.6), w, [-8, 4, 3, 6]), C(skalne(zlane(1.2, elipsa(11, 2.6, 5, 3.6, 2.8, 2.6), elipsa(14, 5.8, 5, 1.9, 1.7, 1.6), kapsula(8.6, 3, 5, 7, 5.4, 5, 0.9, 0.5)), 0.24, 1.4), w, [11.4, 3.6, 5, 6]));
    for (const [x, y, z, h] of [[-27, 14.8, -9, 8], [-14, 17.8, -12, 7], [8, 19.8, -13, 7], [19, 15.8, -11, 9], [30, 11.8, -7, 7], [-2, 0, -3, 6]] as const) sosna(cz, x, y, z, h);
    cz.push(C((x, y, z) => max(abs(x - 0.6) - 1.4, abs(z + 6) - 12, abs(y - 0.5 - max(0, -z) * 0.34) - 0.3) * 0.7, m('#9a6d42', (_x, _y, z) => (abs((z + 90) % 1) < 0.2 ? -0.5 : 0))));
    return { cz, k: { x0: -35, x1: 36, y0: -2, y1: 28, gora: 0.08, zas: 60 } };
  },
  sigiriya: () => {
    const w = m('#b98a5c', (x, y, z) => (szum3(x / 9, y / 90, z / 9) - 0.5) * 0.9 + (szum3(x / 4, y / 4, z / 4) - 0.5) * 0.16, (x, y, z, _a, ny) => (ny > 0.66 ? hex('#6d9a42') : szum(x / 8 + 60, y / 120 + z / 9) > 0.62 ? hex('#5e4a40') : 0)), cz: Czesc[] = [];
    cz.push(C(skalne((x, y, z) => { const t = max(0, min(1, y / 150)), q = 1.02 - 0.12 * sin(t * PI) + 0.06 * t; return max((hypot(x / 96, z / 60) - q) * 56, y - 150 - max(0, x) * 0.05, -y - 5) * 0.66; }, 5, 30, 2.4), w));
    // Ruiny pałacu na szczycie, lwie łapy i schody u stóp.
    for (let i = 0; i < 6; i++) cz.push(C(klocek(-50 + i * 19, 148, (i & 1) * 12 - 6, 8, 5 + (i % 3) * 3, 8), m('#b06a48')));
    for (const s of [-1, 1]) cz.push(C(zlane(3, elipsa(-46 + s * 15, 6, 62, 7, 7, 13), kula(-50 + s * 15, 4, 74, 4), kula(-45 + s * 15, 4, 75, 4), kula(-40.6 + s * 15, 4, 74, 4)), m('#c99a68'), [-46 + s * 15, 6, 66, 18]));
    cz.push(C((x, y, z) => max(abs(x + 46) - 6, y - 74 + (z - 42) * 1.8, 40 - z, z - 84, -y) * 0.5, m('#d6b48a', (_x, y) => (abs(y % 3) < 1.2 ? -0.24 : 0.05))));
    for (let i = 0; i < 46; i++) { const x = -150 + i * 6.6, z = 44 + hash(i, 1) * 34 - abs(x) * 0.2; if (abs(x + 46) > 22) cz.push(korona(x, 5 + hash(i, 2) * 6, z, 8 + hash(i, 3) * 6, i % 3 ? '#3f7a38' : '#5a9142')); }
    return { cz, k: { x0: -160, x1: 160, y0: 0, y1: 172, gora: 0.05, bok: 0.12, zas: 200 } };
  },
  pinnacles: () => {
    const cz: Czesc[] = [grunt(0, -40, 90, 70, '#e3b552')], w = m('#d9ab56', (x, y, z) => (szum3(x * 1.6, y, z * 1.6) - 0.5) * 0.7 + pasy(0.8, 0.14)(x, y, z), (x, y, z) => (szum3(x, y, z) > 0.62 ? hex('#a87f45') : 0));
    las(cz, [7, 9], 46, 78, (x, z, i) => { const h = 1.6 + hash(i, 3) ** 1.4 * 4, q = 0.55 + hash(i, 4) * 0.6; if (hash(i, 7) < 0.86) cz.push(C(slup(x, z + 6, q, h, (t) => 1.25 - 0.95 * t ** 1.3, q * 0.2, q * 0.5, 1.5), w, [x, h / 2, z + 6, h * 0.6 + q * 1.4])); });
    return { cz, k: { x0: -15, x1: 15, y0: -1.4, y1: 9, gora: 0.15, zas: 90, dal: 90, persp: 0.5 } };
  },
  vinicunca: () => pasiaste(['#96564c', '#bb9552', '#ab8270', '#7f9686', '#cfc3a6', '#8f4d4e', '#bfa262', '#85707f', '#a8674e'],
    (x, z) => 78 - abs(x + 6 + z * 0.12) * 0.62 + (szum(x / 26 + 60, z / 26 + 40) - 0.5) * 10 - max(0, z - 20) * 0.42 + (abs(sin((x + z * 0.4) / 11)) - 0.5) * 3, [0.94, 0.34, 0.2], 7.4, { x0: -124, x1: 118, y0: 2, y1: 88, gora: 0.1, bok: 0.1, zas: 160 }),
  danxia: () => pasiaste(['#a95c44', '#c9a468', '#9c5040', '#d6c79e', '#bb7a50', '#94564c', '#ccb07a', '#86797e'],
    (x, z) => { const p = (x + z * 0.5) / 34, g = abs(((p % 1) + 1) % 1 - 0.5) * 2, n = Math.floor(p); return 16 + (1 - g) ** 0.9 * (34 + hash(n + 40, 3) * 26) * (0.66 + szum(z / 40 + 60, n + 50) * 0.5) - max(0, z) * 0.7 + (szum(x / 9 + 60, z / 9 + 40) - 0.5) * 5; }, [0.12, 1, 0.1], 5, { x0: -118, x1: 118, y0: 6, y1: 100, gora: 0.12, zas: 150, dal: 150 }),
  huangshan: () => {
    const cz: Czesc[] = [], w = m('#a39c92', (x, y, z) => (szum3(x / 7, y / 60, z / 7) - 0.5) * 0.9 + (abs(szum(x / 6 + 60, y / 70 + z / 6) - 0.5) < 0.03 ? -0.4 : 0), zGory('#5f8248', 0.6));
    las(cz, [4, 5], 240, 260, (x, z, i, r) => { const h = 70 + hash(i, 3) * 84 + r * 16, q = 20 + hash(i, 4) * 13; cz.push(C(slup(x, z, q, h, (t) => 1.3 * (1 - t) ** 0.62 + 0.1, q * 0.24, q * 0.5, 2.6), w, [x, h / 2, z, h * 0.6 + q * 1.2])); for (let j = 0; j < 3; j++) { const y = h * (0.5 + j * 0.23), R = q * (1.3 * (1 - y / h) ** 0.62 + 0.04); sosna(cz, x + (j & 1 ? R : -R) * 0.9, y, z + q * 0.24, 13 + hash(i, j, 9) * 6, j & 1 ? '#2f6140' : '#3a6d42'); } });
    // Morze mgieł u stóp.
    cz.push(C((x, y, z) => (y - 30 - (szum(x / 30 + 60, z / 24 + 40) - 0.5) * 22 - (szum(x / 11 + 60, z / 11 + 40) - 0.5) * 7) * 0.5, { ...m('#f2f6f6', (x, y) => (szum(x / 12 + 40, y / 5 + 40) - 0.5) * 0.24), bezTuszu: true }));
    return { cz, k: { x0: -132, x1: 132, y0: 12, y1: 196, gora: 0.07, zas: 300, dal: 300, mgla: { c: '#dbe7ea', od: 10, do: 270, ile: 0.7 } } };
  },

  // ---------- wydmy ----------
  sossusvlei: () => wydmy({ c: '#cf6f38', dno: '#e9dfc8', h: 74, dod: (cz, y) => { // martwe akacje na białym dnie
    for (const [x, z, h, k] of [[-52, 34, 17, 1], [-26, 26, 12, -1], [12, 38, 19, -1], [40, 28, 13, 1], [66, 36, 16, -1], [-78, 26, 12, 1]] as const) { const y0 = max(0, y(x, z)), g: D[] = [kapsula(x, y0 - 1, z, x + k * h * 0.12, y0 + h * 0.5, z, h * 0.055, h * 0.04)]; for (let i = 0; i < 6; i++) { const a = hash(i, Math.round(x), 3) * 2 - 1, y1 = y0 + h * (0.4 + i * 0.06), b = a + (a > 0 ? 0.5 : -0.5); g.push(kapsula(x + k * h * 0.12, y1, z, x + k * h * 0.12 + b * h * 0.34, y1 + h * 0.24, z + a * 3, h * 0.03, h * 0.02), kapsula(x + k * h * 0.12 + b * h * 0.34, y1 + h * 0.24, z + a * 3, x + k * h * 0.12 + b * h * 0.46, y1 + h * 0.46, z + a * 2, h * 0.02, h * 0.008)); } cz.push(C(suma(...g), m('#3a2a26', (a, b) => (szum(a * 2 + 40, b / 2 + 9) - 0.5) * 0.4), [x, y0 + h / 2, z, h * 0.8])); } } }),
  ergchebbi: () => wydmy({ c: '#dc8a44', dno: '#d9a164', h: 60, dod: (cz) => { for (let i = 0; i < 5; i++) wielblad(cz, -44 + i * 21, 0.2, 38 + (i & 1) * 2, 1.25, i); } }),
  huacachina: () => wydmy({ c: '#dcb27a', dno: '#d8b483', h: 66, dod: (cz) => { cz.push(C((x, y, z) => max((hypot(x / 46, (z - 34) / 15) - 1 + (szum(x / 12 + 40, z / 9 + 40) - 0.5) * 0.3) * 12, abs(y - 0.6) - 0.3) * 0.8, m('#2f8f82', (x, _y, z) => (szum(x / 5 + 60, z / 1.2 + 60) - 0.5) * 0.4))); for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI, x = cos(a) * 56, z = 33 + sin(a) * 19; palma(cz, x, z, 12 + hash(i, 3) * 7, (hash(i, 4) - 0.5) * 0.3); if (i % 2) cz.push(korona(x + 4, 2, z + 1, 3.6, '#4f8a3f')); } for (const [x, c] of [[-70, '#e8d9b8'], [70, '#d98f6a']] as const) cz.push(C(klocek(x, 0, 18, 9, 8, 6), m(c, (a, b) => (abs((a + 90) % 4 - 2) < 0.7 && b % 4 > 1.6 && b % 4 < 3 ? -0.6 : 0)))); } }),
  bialewydmy: () => wydmy({ c: '#f0ece4', dno: '#ece7dc', h: 34, dod: (cz) => { for (let i = 0; i < 9; i++) cz.push(korona(-90 + i * 23 + hash(i, 5) * 9, 1.4, 30 + hash(i, 6) * 14, 2.6, '#8f9a62', 0.8)); } }),
  lencois: () => wydmy({ c: '#f3eee0', dno: '#2f9fb4', woda: true, h: 30 }),
  gobi: () => wydmy({ c: '#d9ab6c', dno: '#bfa06a', h: 56, dod: (cz) => { for (let i = 0; i < 4; i++) wielblad(cz, -30 + i * 23, 0.2, 38, 1.3, i, true); const jx = 74, w = m('#efe9dc', (_x, y) => (abs(y - 5.4) < 0.4 || abs(y - 1) < 0.3 ? -0.4 : 0)); for (const x of [jx, jx - 30 * 5]) cz.push(C(suma(walec(x, 26, 8, 0, 5.4), walec(x, 26, 8.4, 5.4, 9, 1.4)), w, [x, 5, 26, 11]), C(klocek(x, 0, 34, 1.6, 4, 0.6), m('#b5482f'))); } }),
  pilat: () => wydmy({ c: '#e6cf9c', dno: '#e2cda0', h: 62, wal: true, dod: (cz) => { for (let i = 0; i < 26; i++) { const x = 40 + hash(i, 5) * 86, z = 18 + hash(i, 6) * 26; sosna(cz, x, 0, z, 17 + hash(i, 7) * 9, i % 2 ? '#3b6f45' : '#2f5f3c'); } } }),
  leba: () => wydmy({ c: '#ecdcb0', dno: '#dccb98', h: 40, dod: (cz, y) => { for (let i = 0; i < 26; i++) { const x = -110 + hash(i, 5) * 220, z = 12 + hash(i, 6) * 40, y0 = max(0, y(x, z)), g: D[] = []; for (let j = 0; j < 7; j++) g.push(kapsula(x, y0 - 0.5, z, x + (j - 3) * 0.9, y0 + 4.4 - abs(j - 3) * 0.5, z, 0.22, 0.06)); cz.push(C(suma(...g), m(i % 3 ? '#8fa05a' : '#b3a862'), [x, y0 + 2, z, 5])); } } }),
  // ---------- lód ----------
  lodowiec: () => {
    const l = m('#dfeef6', (x, y, z) => (szum3(x / 4, y / 16, z / 4) - 0.5) * 0.7, (x, y, z, _a, ny) => { const v = szum3(x / 7, y / 26, z / 7); return ny > 0.5 ? 0 : v > 0.6 ? hex('#4f9fd0') : v > 0.52 ? hex('#8cc4e4') : 0; });
    const cz: Czesc[] = [C(skalne((x, y, z) => { const sz = abs(szum(x / 5 + 60, z / 26 + 40) - 0.5) * 3, front = szum(x / 24 + 40, 9) * 26 - 13 + szum(x / 7 + 40, 3) * 9; return max(z - front - max(0, 8 - y) * 0.3, y - 52 - szum(x / 18 + 40, z / 18 + 40) * 14 + max(0, 0.6 - sz) * 26 + abs(szum(z / 5 + 60, x / 22 + 40) - 0.5) * 20, -y - 6) * 0.5; }, 2.2, 6, 2.4), l)];
    for (let i = 0; i < 32; i++) { const x = -190 + hash(i, 3) * 380, z = 26 + hash(i, 4) * 40, r = 2 + hash(i, 5) * 5; cz.push(C(skalne(klocek(x, -2, z, r, r * 1.1 + 2, r * 0.8, 0.6), 0.6, 2.4), l, [x, 0, z, r * 2.4])); }
    return { cz, k: { x0: -118, x1: 118, y0: -4, y1: 78, gora: 0.13, zas: 140, dal: 150 } };
  },
  // ---------- klify ----------
  klifMoher: () => klify({ c: '#6d675c', trawa: '#5f9a3f', h: 92, pas: 0.34, wieza: 'okragla' }),
  klifDover: () => klify({ c: '#f1efe6', trawa: '#74a848', h: 70, pas: 0.07, wieza: 'latarnia' }),
  przyladek: () => klify({ c: '#9a8a72', trawa: '#7f9a4f', h: 84, pas: 0.2, wieza: 'latarnia', ostry: true }),
  // ---------- morze i rzeka ----------
  halong: () => {
    const cz: Czesc[] = [], w = m('#a49c8c', (x, y, z) => (szum3(x / 4, y / 22, z / 4) - 0.5) * 0.8, (x, y, z, _a, ny) => (y < 3 ? hex('#5d564c') : ny > 0.2 || szum3(x / 9, y / 9, z / 9) > 0.54 ? hex('#4a8340') : 0));
    for (const [x, z, r, h] of [[-92, -30, 26, 72], [-52, -90, 24, 88], [-6, -150, 30, 80], [44, -100, 22, 96], [88, -20, 24, 66], [118, -110, 34, 84], [-128, -120, 34, 92], [66, 8, 9, 26], [-64, 14, 8, 22], [-150, 0, 25, 78], [-196, -60, 28, 92], [160, 10, 24, 70], [196, -70, 30, 96], [-176, -160, 30, 104], [170, -170, 30, 108]] as const) cz.push(C(slup(x, z, r, h, (t) => (t < 0.06 ? 0.86 : 1.05 - 0.5 * t ** 2.4 - 0.3 * max(0, t - 0.8) / 0.2), r * 0.16, r * 0.4, 1.4), w, [x, h / 2, z, h * 0.6 + r * 1.3]));
    // Dżonka z czerwonymi żaglami.
    cz.push(C(bez(skalne((x, y, z) => max(hypot((x - 4) / 17, z / 4.6, (y - 5) / 6) * 5 - 5, y - 4.6 - ((x - 4) / 12) ** 2 * 1.4) * 0.8, 0, 1), klocek(4, 2.6, 34, 11, 6, 2.6)), m('#7a4a2e', (_x, y) => (y % 1.4 < 0.3 ? -0.3 : 0))));
    for (const [x, h, b] of [[-5, 19, 6], [6, 24, 7.4], [15, 15, 4.6]] as const) cz.push(C((a, y, z) => { const t = (y - 5) / h; return max(abs(z - sin((a - x) / b) * 0.8) - 0.2, 5 - y, y - 5 - h, a - x - b * (0.5 + 0.1 * t), x - a - b * (0.9 - t * 0.55)) * 0.7; }, m('#c4512f', (_a, y) => (abs(y % 3) < 0.4 ? -0.4 : 0)), [x, 5 + h / 2, 0, h * 0.7]));
    return { cz, k: { x0: -122, x1: 122, y0: -3, y1: 100, gora: 0.07, zas: 210, dal: 220, mgla: { c: '#cfe0e0', od: 20, do: 210, ile: 0.6 } } };
  },
  zatoka: () => { // Navágio: białe klify wokół plaży z wrakiem, przed nią turkusowa woda
    const w = m('#f4eee0', (x, y, z) => pasy(7, 0.16)(x, y, z) + (szum3(x / 7, y / 26, z / 7) - 0.5) * 0.4, (x, y, z, _a, ny) => (ny > 0.72 && y > 52 ? hex('#6d9a4a') : szum3(x / 12, y / 24, z / 12) > 0.68 ? hex('#e0cba4') : 0));
    const cz: Czesc[] = [C(skalne((x, y, z) => max(-(hypot(x / 70, (z - 40) / 66) - 1) * 56 + (y - 30) * -0.1, y - 74 - szum(x / 20 + 60, z / 20 + 60) * 13 + max(0, z) * 0.5, -y - 4, z - 34 - szum(y / 9 + 40, x / 30 + 40) * 12) * 0.6, 3, 13, 1.4), w), grunt(0, 0, 70, 34, '#fbf3dc', 0.8)];
    cz.push(C((_x, y, z) => max(y + 0.6, 24 - z, -y - 3), m('#2fb8d2', (x, _y, z) => (szum(x / 9 + 50, z / 2.2 + 50) - 0.5) * 0.3, (x, _y, z) => (z < 34 + szum(x / 8 + 59, 3) * 5 ? hex('#8fe0dc') : 0))));
    // Wrak: większy niż w naturze względem klifów, żeby było go widać zza bohatera.
    const S = 1.5, X0 = -26, Z0 = 8, r = (f: D): D => (x, y, z) => f((x - X0) / S, y / S, (z - Z0) / S) * S;
    const rdza = m('#96502f', (x, y) => (szum(x / 3 + 60, y / 2) - 0.5) * 0.55);
    cz.push(C(r(bez((x, y, z) => { const t = (x + 24) / 48, b = 4.6 * max(0.02, sin(PI * min(1, max(0, t * 0.86 + 0.1)))) ** 0.5 * (0.55 + 0.45 * min(1, y / 6)); return max(abs(z) - b, y - 7 - (x > 14 ? (x - 14) * 0.3 : 0), -y, abs(x) - 24) * 0.8; }, klocek(-2, 4.6, 0, 14, 9, 3.4))), rdza), C(r(suma(klocek(-17, 7, 0, 4, 6, 3), klocek(-17, 13, 0, 3, 2.4, 2.4), kapsula(2, 6, 0, 2, 20, 0, 0.5), kapsula(12, 6, 0, 12, 17, 0, 0.5))), m('#a8643f')));
    return { cz, k: { x0: -92, x1: 92, y0: -14, y1: 88, gora: 0.2, zas: 170 } };
  },
};

interface Wydmy { c: string; dno: string; h: number; woda?: boolean; wal?: boolean; dod?: (cz: Czesc[], y: (x: number, z: number) => number) => void }
/** Wydmy o ostrych grzbietach: łagodny stok nawietrzny, stromy zawietrzny, zmarszczki. */
function wydmy(w: Wydmy): Model {
  const y = (x: number, z: number) => {
    let o = -4; const gl = max(0, 14 - z);
    for (let i = 0; i < 3; i++) { const L = 92 - i * 22, faza = (x * (0.5 + i * 0.16) + (z + sin(x / (38 - i * 7) + i * 2) * 17) * (1 - i * 0.2)) / L + i * 0.37 + 90, p = faza % 1, A = w.h * (1 - i * 0.24) * (0.5 + szum(x / 70 + i * 9 + 40, z / 80 + 40) * 0.8), t = p < 0.7 ? (p / 0.7) ** 1.25 : 1 - (p - 0.7) / 0.3; o = max(o, A * t * min(1, gl / 40) - 5 + i * 0.4); }
    if (w.wal) o = max(o, (w.h * (1.06 - (x + 20) ** 2 / 60000) + (szum(x / 50 + 60, z / 30 + 40) - 0.5) * 14 - max(0, z + 26) * 1.1) - 2);
    return o;
  };
  const P = hex(w.c), cz: Czesc[] = [C((a, b, c) => (b - y(a, c)) * 0.3, m(w.c, (a, b, c) => (sin((c * 1.5 + a * 0.45 + szum(a / 6 + 60, c / 6 + 60) * 7)) * 0.05) + (szum(a / 1.3 + 60, c / 1.3 + 60) - 0.5) * 0.1 + b * 0 + (P & 0)))];
  cz.push(C((_a, b) => b * 0.8, w.woda ? m(w.dno, (a, _b, c) => (szum(a / 9 + 60, c / 1.4 + 60) - 0.5) * 0.36) : m(w.dno, (a, _b, c) => (szum(a / 5 + 60, c / 4 + 60) - 0.5) * 0.18)));
  w.dod?.(cz, y);
  return { cz, k: { x0: -108, x1: 108, y0: -2, y1: w.h * 1.14 + 20, gora: 0.13, zas: 170, dal: 190, kroki: 260 } };
}
function wielblad(cz: Czesc[], x: number, y: number, z: number, s: number, n: number, dwa = false) {
  const g: D[] = [elipsa(x, y + 7 * s, z, 4.4 * s, 2 * s, 1.8 * s), ...(dwa ? [elipsa(x - 1.7 * s, y + 9 * s, z, 1.2 * s, 1.7 * s, 1.1 * s), elipsa(x + 1.7 * s, y + 9 * s, z, 1.2 * s, 1.7 * s, 1.1 * s)] : [elipsa(x, y + 8.8 * s, z, 2 * s, 1.9 * s, 1.2 * s)]), kapsula(x + 3.8 * s, y + 7 * s, z, x + 5.8 * s, y + 7.4 * s, z, 0.9 * s, 0.7 * s), kapsula(x + 5.8 * s, y + 7.4 * s, z, x + 6.6 * s, y + 11 * s, z, 0.7 * s, 0.55 * s), elipsa(x + 7.5 * s, y + 11.3 * s, z, 1.3 * s, 0.7 * s, 0.6 * s)];
  for (const [a, b, q] of [[-3, 1, 0.5], [-2.4, -1, -0.5], [2.6, 1, -0.4], [3.2, -1, 0.6]] as const) g.push(kapsula(x + a * s, y + 6 * s, z + b * s, x + (a + q) * s, y, z + b * s, 0.55 * s, 0.34 * s));
  cz.push(C(zlane(0.6 * s, ...g), m(n & 1 ? '#a8763f' : '#8f6238', (a, b, c) => (szum3(a, b, c) - 0.5) * 0.3), [x + s, y + 6 * s, z, 9 * s]));
  if (!dwa) cz.push(C(klocek(x, y + 8.4 * s, z, 1.7 * s, 1.5 * s, 2 * s, 0.4), m(['#b5392f', '#3a5f9a', '#d9a33a'][n % 3])), C(suma(kapsula(x, y + 10 * s, z, x, y + 13 * s, z, 1 * s, 0.7 * s), kula(x, y + 14.2 * s, z, 0.9 * s)), m(['#e8e2d2', '#2f3f6a', '#e8e2d2'][n % 3]), [x, y + 12 * s, z, 3.4 * s]));
}
function palma(cz: Czesc[], x: number, z: number, h: number, k: number) {
  const X = x + k * h, g: D[] = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + x; g.push(kapsula(X, h, z, X + cos(a) * h * 0.2, h + h * 0.05, z + sin(a) * h * 0.2, h * 0.024, h * 0.03), kapsula(X + cos(a) * h * 0.2, h + h * 0.05, z + sin(a) * h * 0.2, X + cos(a) * h * 0.34, h - h * 0.12, z + sin(a) * h * 0.34, h * 0.03, h * 0.006)); }
  cz.push(C(kapsula(x, 0, z, X, h, z, h * 0.034, h * 0.022), m('#9a7a58'), [x + k * h / 2, h / 2, z, h * 0.6]), C(suma(...g), m('#4f9a42', (a, b, c) => (szum3(a * 2, b * 2, c * 2) - 0.5) * 0.4), [X, h, z, h * 0.42]));
}
interface Klify { c: string; trawa: string; h: number; pas: number; wieza: 'okragla' | 'latarnia'; ostry?: boolean }
/** Ściana klifów odchodząca zatokami w dal, morze i wieża na krawędzi. */
function klify(k: Klify): Model {
  const g = (x: number, z: number) => (k.ostry ? k.h * (0.5 + 0.55 * Math.exp(-(((z + 60) / 46) ** 2))) : k.h) * (0.94 + szum(x / 50 + 40, z / 50 + 40) * 0.2), brzeg = (z: number, y: number) => -20 - z * 0.24 + abs(sin(z / 41 + 0.7)) * 34 + szum(z / 13 + 90, 4) * 14 - y * 0.1 - (k.ostry ? max(0, z + 40) * 0.2 : 0);
  const cz: Czesc[] = [C(skalne((x, y, z) => max((x - brzeg(z, y)) * 0.8, y - g(x, z), -y - 6, z - 60) * 0.55, 1.7, 7, 0.5), m(k.c, (x, y, z) => (szum((y + szum3(x / 16, y / 16, z / 16) * 7) / 4.6 + 40, 4) - 0.5) * 2 * k.pas + (szum3(x / 5, y / 16, z / 5) - 0.5) * 0.34, (x, y, z, _a, ny) => (y > g(x, z) - 4 - szum(x / 3 + 60, z / 3 + 60) * 5 || (ny > 0.6 && y > g(x, z) * 0.72 && szum3(x / 5, y / 3, z / 5) > 0.5) ? hex(k.trawa) : y < 4 ? hex('#4f4a44') : 0)))];
  cz.push(C((x, y, z) => max(x - brzeg(z, 0) - 5 - szum(z / 5 + 60, 4) * 7, abs(y - 0.4) - 0.3) * 0.6, { ...m('#eef6f6'), bezTuszu: true }));
  const wz = -58, wx = brzeg(wz, k.h) - 24, y0 = g(wx, wz) - 1;
  if (k.wieza === 'okragla') cz.push(C(bez(suma(walec(wx, wz, 5.6, y0, y0 + 15), walec(wx + 5, wz + 3, 2.6, y0, y0 + 19)), walec(wx, wz, 4.4, y0 + 13.6, y0 + 30)), m('#8f887a', (x, y, z) => (szum3(x, y * 2, z) - 0.5) * 0.4), [wx, y0 + 9, wz, 14]));
  else cz.push(C(walec(wx, wz, 3.4, y0, y0 + 20, 2.4), m('#f4f1ea', undefined, (_x, y) => (Math.floor((y - y0) / 5) & 1 ? hex('#c43f33') : 0)), [wx, y0 + 10, wz, 12]), C(suma(walec(wx, wz, 3.2, y0 + 20, y0 + 21), walec(wx, wz, 2.6, y0 + 24, y0 + 27, 0.3)), m('#33303a'), [wx, y0 + 23, wz, 6]), C(walec(wx, wz, 1.8, y0 + 21, y0 + 24), { ...m('#ffe08a'), swieci: true } as Mat, [wx, y0 + 22.5, wz, 3]));
  return { cz, k: { x0: -118, x1: 100, y0: -3, y1: k.h * 1.62, gora: 0.12, bok: 0.1, zas: 260, dal: 270, kroki: 300, mgla: { c: '#c9dde6', od: 60, do: 280, ile: 0.55 } } };
}
