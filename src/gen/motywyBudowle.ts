// Dzieła ludzi do widoków cudów świata (gen/rzezbiarz.ts). Uproszczone sylwetki rozpoznawalne w małych pikselach.
// Miejsca święte: tylko widok z zewnątrz. Jednostka = metr (mniej więcej); ziemia na y = 0.
import { hash, hex, szum } from './wspolne';
import { bez, hypot, dach, elipsa, graniak, klocek, kapsula, kula, obrecz, obroc, okna, ostroslup, pasy, pochyl, przesun, rzad, rzadZ, skalne, spoiny, suma, szum3, walec, wkolo, wspolne, zlane, type Czesc, type D, type KadrBryly, type Mat } from './rzezbiarz';

export interface Model { cz: Czesc[]; k: KadrBryly }
const { abs, max, min, sin, cos, PI } = Math;
const m = (c: string, w?: Mat['w'], k?: Mat['k']): Mat => ({ c, w, k });
const C = (d: D, mat: Mat, b?: Czesc['b']): Czesc => ({ d, m: mat, b });
/** Piramida schodkowa: n stopni od r0 do r1. */
const schodki = (x: number, z: number, r0: number, r1: number, h: number, n: number): D => { const g = Array.from({ length: n }, (_, i) => klocek(x, h * i / n, z, r0 + (r1 - r0) * i / (n - 1), h / n + 0.02, r0 + (r1 - r0) * i / (n - 1))); return suma(...g); };
/** Grunt pod budowlą: płat ziemi bez tuszu na brzegu. */
export const grunt = (x: number, z: number, rx: number, rz: number, c: string, y0 = 0): Czesc => ({ d: (a, b, q) => { const p = hypot((a - x) / rx, (q - z) / rz) + (szum(a / rx * 9 + 40, q / rz * 9 + 40) - 0.5) * 0.12; return max((p - 1) * min(rx, rz) * 0.7, b - y0, y0 - 1 - b); }, m: { c, bezTuszu: true, w: (a, _b, q) => (szum(a / rx * 26 + 90, q / rz * 26 + 90) - 0.5) * 0.4 } });
const drzewka = (x: number, z: number, r: number): D => skalne(elipsa(x, r * 0.8, z, r, r * 0.9, r), r * 0.3, r * 0.5);

export const BUDOWLE: Record<string, () => Model> = {
  piramidy: () => {
    const kam = m('#d9b878', (x, y, z, nx, ny, nz) => spoiny(9, 4.6, 0.1, 0.16)(x, y, z, nx, ny * 0.2, nz) + (szum(x / 14 + 50, y / 9) - 0.5) * 0.2), wap = m('#efe2c0');
    const p = (x: number, z: number, b: number, h: number) => ostroslup(x, 0, z, b, h);
    const sf = zlane(7, klocek(-150, 0, 150, 34, 15, 11, 4), klocek(-184, 0, 141, 20, 7, 4, 2), klocek(-184, 0, 159, 20, 7, 4, 2), elipsa(-178, 24, 150, 9, 11, 9), kapsula(-172, 10, 150, -176, 22, 150, 9));
    const nemes = zlane(3, klocek(-173, 13, 150, 4, 21, 13, 3));
    return { cz: [grunt(80, 0, 420, 300, '#d9b574'), C(p(-40, -140, 115, 146), kam, [-40, 50, -140, 230]), C(bez(p(150, -40, 108, 143), klocek(150, 112, -40, 200, 60, 200)), kam, [150, 50, -40, 220]), C(wspolne(p(150, -40, 109, 144), klocek(150, 110, -40, 200, 60, 200)), wap, [150, 125, -40, 50]), C(p(285, 50, 54, 66), kam, [285, 25, 50, 90]), C(p(345, 90, 17, 20), kam), C(p(392, 80, 15, 18), kam), C(skalne(sf, 1.4, 9), m('#cfa964', pasy(4, 0.16)), [-165, 14, 150, 60]), C(nemes, m('#c89f5a', (x, y) => (Math.floor(y / 2) & 1 ? -0.12 : 0.05)), [-173, 24, 150, 22])], k: { x0: -235, x1: 420, y0: -30, y1: 175, gora: 0.2, bok: 0, zas: 420 } };
  },
  tajmahal: () => {
    const b = m('#f3eee6', (x, y, z, nx, ny, nz) => (ny < 0.4 && abs(((abs(nz) > abs(nx) ? x : z) + 100) % 12 - 6) < 0.35 ? -0.1 : 0)), c = m('#b9b2b4');
    const kop = (x: number, y: number, z: number, r: number): D => suma(walec(x, z, r * 0.92, y, y + r * 0.7), zlane(r * 0.4, elipsa(x, y + r * 1.15, z, r, r * 1.02, r), walec(x, z, r * 0.42, y + r * 1.6, y + r * 2.25, 0.2)));
    const luk = (x: number, z: number, w: number, h: number, g = 5): D => suma(klocek(x, 0, z, w, h * 0.68, g), wspolne(klocek(x, h * 0.6, z, w, h * 0.42, g), suma(elipsa(x - w * 0.35, h * 0.62, z, w * 1.38, h * 0.42, 99), elipsa(x + w * 0.35, h * 0.62, z, w * 1.38, h * 0.42, 99))));
    const kor = bez(wspolne(klocek(0, 6, 0, 28, 24, 28), obroc(klocek(0, 6, 0, 33, 24, 33), PI / 4)), luk(0, 28, 7.5, 27, 6), luk(-19, 28, 3.6, 16, 4), luk(19, 28, 3.6, 16, 4), przesun(luk(-19, 28, 3.6, 12, 4), 0, 0, 0));
    const pis = bez(klocek(0, 6, 1, 11, 29, 28), luk(0, 29, 7.5, 27, 6));
    const min_: Czesc[] = [-46, 46].flatMap((x) => [-34, 40].map((z) => C(suma(walec(x, z, 2.7, 6, 46, 1.9), walec(x, z, 3.4, 17, 18.2), walec(x, z, 3.2, 31, 32.2), walec(x, z, 3, 44, 45.2), kula(x, 48.5, z, 2.4), walec(x, z, 0.3, 50, 53.5)), b, [x, 28, z, 29])));
    return { cz: [C(klocek(0, 0, 0, 52, 6, 46), m('#e6dfd6', spoiny(8, 3, 0.08, 0.1))), C(kor, b, [0, 18, 0, 42]), C(pis, b, [0, 20, 1, 40]), C(kop(0, 30, 0, 14.5), b, [0, 48, 0, 30]), C(walec(0, 0, 0.35, 62, 71, 0.1), m('#d6a93c')), ...[-17, 17].flatMap((x) => [-14, 16].map((z) => C(kop(x, 30, z, 5.2), b, [x, 37, z, 11]))), ...min_, C(suma(luk(0, 27, 6, 25, 0.8), luk(-19, 27, 3, 14, 0.6), luk(19, 27, 3, 14, 0.6)), c)], k: { x0: -62, x1: 62, y0: -3, y1: 73, gora: 0.07, zas: 90 } };
  },
  eiffel: () => {
    const R = (y: number) => 2.2 + 60 * Math.exp(-y / 62) * (1 - y / 420);
    const noga: D = (x, y, z) => { if (y < -1 || y > 300) return max(abs(y - 150) - 150, 3); const r = R(y), w = max(1.7, 12.5 * (1 - y / 135)), q = y > 116 ? max(abs(x), abs(z)) - r * 0.62 - 1.2 : max(abs(abs(x) - r + w * 0.4) - w * 0.62, abs(abs(z) - r + w * 0.4) - w * 0.62); return q * 0.62; };
    const krata = (x: number, y: number, z: number, nx: number, _y: number, nz: number) => { const u = (abs(nz) > abs(nx) ? x : z), s = y < 60 ? 7 : y < 116 ? 5.2 : 4, a = ((u + y) / s % 1 + 2) % 1, b = ((u - y) / s % 1 + 2) % 1; return a < 0.24 || b < 0.24 ? 0.16 : -0.3; };
    const z = m('#8a6440', krata);
    const luk = wspolne(suma(...[0, PI / 2].map((k) => obroc(suma(obrecz(0, 6, 47, 37, 2.6, 2.4), obrecz(0, 6, -47, 37, 2.6, 2.4)), k))), klocek(0, 4, 0, 90, 60, 90));
    return { cz: [C(noga, z), C(luk, m('#9a7048')), C(suma(klocek(0, 55, 0, 37, 5, 37), klocek(0, 113, 0, 21, 4.5, 21), klocek(0, 273, 0, 7.5, 4, 7.5)), m('#a87c50', (x, y, zz) => (abs((x + zz) % 4) < 1 ? -0.16 : 0))), C(suma(walec(0, 0, 4, 277, 288, 2.5), walec(0, 0, 0.9, 288, 322, 0.4)), m('#8a6440')), C(suma(klocek(48, 0, 48, 13, 4, 13), klocek(-48, 0, 48, 13, 4, 13), klocek(48, 0, -48, 13, 4, 13), klocek(-48, 0, -48, 13, 4, 13)), m('#c9b896'))], k: { x0: -75, x1: 75, y0: -4, y1: 326, gora: -0.03, bok: 0.28, zas: 200 } };
  },
  goldengate: () => {
    const cz: Czesc[] = [], c = m('#c4452c', (_x, y) => (abs(y % 26) < 2 ? 0.12 : 0)), l: D = (x, y, z) => { const u = x / 640, a = abs(u) <= 1 ? 227 - (227 - 78) * (1 - u * u) : 227 - (abs(x) - 640) * 0.42; return hypot((y - max(70, a)) * 0.8, abs(z) - 13) - 2.6; };
    for (const s of [-1, 1]) for (const z of [-13, 13]) cz.push(C(suma(klocek(s * 640, 0, z, 8, 227, 6), klocek(s * 640, 0, z, 11, 70, 8)), c, [s * 640, 113, z, 118]));
    for (const s of [-1, 1]) for (const y of [96, 134, 172, 212]) cz.push(C(klocek(s * 640, y, 0, 7, 10, 13), c));
    cz.push(C(klocek(0, 66, 0, 1500, 8, 14), m('#a83a26', (x, y) => (abs(((x + 3000) % 16) - 8) < 1.4 || y < 68 ? -0.3 : 0))), C(l, m('#d0553a')));
    cz.push(C((x, y, z) => { const u = x / 640, a = abs(u) <= 1 ? 227 - 149 * (1 - u * u) : 227 - (abs(x) - 640) * 0.42, q = abs(((x + 3200) % 32) - 16) - 0.9; return max(q, abs(abs(z) - 13) - 0.9, y - max(70, a), 70 - y) * 0.9; }, m('#b8452f')));
    cz.push(C(suma(klocek(-640, -10, 0, 24, 22, 30, 6), klocek(640, -10, 0, 24, 22, 30, 6)), m('#b9ad98')));
    return { cz, k: { x0: -900, x1: 900, y0: -10, y1: 245, gora: 0.05, bok: -0.5, zas: 1100 } };
  },
  wolnosci: () => {
    const zi = m('#6fae98', (x, y, z) => (szum(x * 1.1 + 30, y / 9) - 0.5) * 0.34 + (szum3(x, y, z) - 0.5) * 0.1), ka = m('#c9b48f', spoiny(5, 2.6));
    const suk = (x: number, y: number, z: number) => { const r = 5.6 - (y - 47) * 0.075, f = sin(Math.atan2(z, x) * 11 + y * 0.12) * 0.45; return max((hypot(x, z * 1.15) - r - f) * 0.7, 47 - y, y - 78); };
    const cz = [C(zlane(1.5, suk, elipsa(0, 78, 0, 4.6, 5, 3.6)), zi, [0, 63, 0, 20]), C(zlane(1, elipsa(0, 87, 0.4, 2.2, 3, 2.3), kapsula(0, 81, 0, 0, 85, 0.2, 1.5)), zi), C(suma(...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.42; return kapsula(sin(a) * 2.2, 89.4 + cos(a), 0, sin(a) * 5.6, 90 + cos(a) * 4.6, 0.5, 0.42, 0.1); })), zi), C(walec(0, 0, 2.5, 88.6, 90), zi),
      C(kapsula(-4, 81, 0, -7.2, 92, 0.5, 1.7, 1.25), zi), C(kapsula(-7.2, 92, 0.5, -7.6, 98, 0.8, 1.2, 0.9), zi), C(suma(walec(-7.7, 0.8, 0.7, 97, 101, 1.5), walec(-7.7, 0.8, 2, 101, 101.8)), zi), C(zlane(0.8, kula(-7.7, 103.2, 0.8, 1.4), walec(-7.7, 0.8, 1, 103.5, 106.4, 0.1)), { c: '#f0b93a', swieci: true }),
      C(zlane(1, kapsula(4, 80, 0, 5.6, 72, 2.4, 1.6), kapsula(5.6, 72, 2.4, 3.6, 70, 4, 1.3)), zi), C(pochyl(klocek(4.6, 68, 4.4, 2.3, 8.4, 0.7), -0.16, 4.6, 70), zi),
      C(suma(klocek(0, 20, 0, 7.4, 24, 7.4), klocek(0, 42, 0, 8.6, 2.5, 8.6), klocek(0, 44, 0, 7, 3, 7), klocek(0, 20, 0, 9.5, 4, 9.5)), ka), C(klocek(0, 22, 7.6, 3.4, 16, 0.6), m('#8f7f66', (x) => (abs((x + 9) % 2) < 0.7 ? 0.3 : -0.1))), C(suma(graniak(0, 0, 27, 0, 12, 11, 0.2), graniak(0, 0, 19, 12, 20, 11, 0.2, 14)), m('#b7a283', spoiny(6, 3)))];
    return { cz, k: { x0: -34, x1: 34, y0: -3, y1: 109, gora: -0.04, bok: 0.25, zas: 60 } };
  },
  chrystusrio: () => {
    const k = m('#cfcabd', (x, y, z) => (szum(x * 1.6 + 30, y / 6) - 0.5) * 0.26 + (szum3(x * 2, y * 2, z * 2) - 0.5) * 0.08);
    const szata = (x: number, y: number, z: number) => { const r = 2.5 + (30 - y) * 0.055, f = sin(x * 3.1 + y * 0.1) * 0.13; return max((hypot(x, z * 1.35) - r - f) * 0.75, 8 - y, y - 31); };
    return { cz: [C(zlane(1.2, szata, elipsa(0, 31, 0, 3.1, 3, 2), kapsula(-12, 31.6, 0, 12, 31.6, 0, 1.15)), k, [0, 22, 0, 19]), C(suma(klocek(-7.5, 28.4, 0, 5.2, 3.4, 0.9, 0.6), klocek(7.5, 28.4, 0, 5.2, 3.4, 0.9, 0.6)), k), C(suma(kapsula(-12, 31.6, 0, -14.2, 31.4, 0.2, 0.7, 0.45), kapsula(12, 31.6, 0, 14.2, 31.4, 0.2, 0.7, 0.45)), k), C(zlane(0.6, elipsa(0, 36, 0.4, 1.5, 2, 1.6), kapsula(0, 32.5, 0, 0, 35, 0.2, 1), klocek(0, 32.6, -0.4, 1.9, 3.2, 1.1, 0.8)), k), C(suma(klocek(0, 0, 0, 3.6, 8, 3.6), klocek(0, 7, 0, 4.2, 1.2, 4.2), klocek(0, 0, 0, 5.4, 1.8, 5.4)), m('#5d5a5c', spoiny(3, 2)))], k: { x0: -18, x1: 18, y0: -1, y1: 40, gora: -0.08, bok: 0.1, zas: 26 } };
  },
  opera: () => {
    const cz: Czesc[] = [], b = m('#f5f1e6', (x, y, z) => (abs((hypot(x % 40, y, z % 40) % 2.6)) < 0.34 ? -0.1 : 0));
    // Żagiel = klin wycięty z kuli, otwarty ku wodzie.
    // Żagiel: ostrołukowa skorupa z dwóch kul, ścięta skośnie od strony wody; w głębi szkło.
    const zag = (x: number, z: number, h: number, _s: number, kier = 1) => {
      const R = h * 1.34, bryla = (q: number): D => wspolne(kula(x, -h * 0.25, z + h * 0.5, R - q), kula(x, -h * 0.25, z - h * 0.5, R - q)), przod = (o: number): D => (a, y) => ((a - x) * kier - y * 0.5 - h * o) * 0.89, dolny: D = (_a, y) => -y;
      cz.push(C(bez(wspolne(bryla(0), przod(0.12), dolny), wspolne(bryla(1.1), przod(9), (_a, y) => -y - 9)), b, [x, h * 0.4, z, h * 1.5]), C(wspolne(bryla(1.2), przod(-0.06), dolny), m('#8a5f4c', (a, y, c) => (abs((c + 90) % 3) < 0.6 || abs((y + a * 0 + 90) % 5) < 0.5 ? 0.2 : -0.16)), [x, h * 0.4, z, h * 1.5]));
    };
    cz.push(C(suma(klocek(6, -7, 0, 74, 7, 32), klocek(6, -12, 0, 78, 6, 36)), m('#b98d78', (x, y) => (abs((x + 200) % 5) < 0.6 ? -0.14 : 0) + (y > -1 ? 0.1 : 0))));
    for (const [z, s] of [[-13, 1], [14, 0.86]] as const) for (const [x, h, q] of [[-44, 30, -1], [-20, 44, -1], [6, 56, -1], [34, 26, 1]] as const) zag(x * s + 4, z, h * s, 12, q);
    zag(60, 23, 12, 6, 1); zag(48, 23, 15, 6, -1);
    return { cz, k: { x0: -84, x1: 92, y0: -12, y1: 60, gora: 0.13, bok: -0.42, zas: 110 } };
  },
  stonehenge: () => {
    const cz: Czesc[] = [], k = m('#9a958a', (x, y, z) => (szum3(x * 1.4, y * 0.7, z * 1.4) - 0.5) * 0.5, (x, y, z) => (szum3(x * 2 + 9, y * 2, z * 2) > 0.62 ? hex('#a3a071') : 0));
    const glaz = (a: number, r: number, h: number, w: number, g: number, s: number) => { const x = cos(a) * r, z = sin(a) * r; cz.push(C(skalne(pochyl(obroc(klocek(x, -0.3, z, g, h, w, 0.25), -a, x, z), (hash(s, 1) - 0.5) * 0.06, x, 0), 0.13, 1), k, [x, h / 2, z, h * 0.62 + 0.6])); };
    const nad = (a: number, r: number, y: number, w: number, g: number) => { const x = cos(a) * r, z = sin(a) * r; cz.push(C(skalne(obroc(klocek(x, y, z, g, 1, w, 0.2), -a, x, z), 0.1, 0.9), k, [x, y + 0.5, z, w + 0.7])); };
    const brak = [3, 4, 8, 11, 12, 16, 18];
    for (let i = 0; i < 30; i++) { const a = i / 30 * 2 * PI + 0.05; if (brak.includes(i)) continue; glaz(a, 15, 4.1, 1, 0.5, i); if (!brak.includes((i + 1) % 30) && i % 7 !== 5) nad(a + PI / 30, 15, 4.05, 1.62, 0.5); }
    for (const [i, h] of [[0.2, 5.1], [1.1, 5.6], [2.1, 6.4], [3.15, 5.6], [4.05, 5.1]] as const) { const a = PI + i * 0.72 - 0.2; glaz(a - 0.17, 6.6, h, 1.05, 0.55, i * 9 + 50); glaz(a + 0.17, 6.6, h, 1.05, 0.55, i * 9 + 60); nad(a, 6.6, h - 0.05, 2.1, 0.62); }
    for (let i = 0; i < 9; i++) glaz(i * 0.7 + 0.3, 11, 1.6 + hash(i, 5) * 0.6, 0.45, 0.35, i + 90);
    cz.push(grunt(0, 0, 20, 19.5, '#6a8a42'));
    cz.push(C(skalne(klocek(5, -0.2, 12, 1.6, 0.9, 0.8, 0.3), 0.2, 1), k), C(skalne(klocek(-9, -0.2, 14, 1.9, 0.8, 0.7, 0.3), 0.2, 1), k));
    return { cz, k: { x0: -23, x1: 23, y0: -8.4, y1: 11.4, gora: 0.36, bok: 0.5, zas: 34 } };
  },
  moai: () => {
    const cz: Czesc[] = [], k = m('#8b7d68', (x, y, z) => (szum3(x, y * 0.8, z) - 0.5) * 0.44, (x, y, z) => (szum3(x * 1.3 + 5, y * 1.3, z * 1.3) > 0.64 ? hex('#a39a86') : 0));
    const H = [5.4, 5.9, 4.8, 6.2, 7.6, 6, 6.6, 5.6, 5.8, 6.4, 5.2, 6.8, 5.6, 5, 5.8];
    for (let i = 0; i < 15; i++) { const h = H[i], x = (i - 7) * 4.2, s = h / 6.4; const c = (d: D) => przesun(skalaD(d, s), x, 1.8, 0);
      const cialo = zlane(0.7, klocek(0, 0, 0, 1.45, 3.4, 0.95, 0.5), klocek(0, 2.7, 0, 1.2, 0.8, 0.85, 0.4)), glowa = zlane(0.35, klocek(0, 3.3, 0.15, 0.92, 3, 0.85, 0.3), klocek(0, 5.3, 0.55, 0.98, 0.42, 0.62, 0.15), kapsula(0, 5.2, 1, 0, 4.35, 1.3, 0.24, 0.36), klocek(0, 3.35, 0.85, 0.62, 0.4, 0.5, 0.15), klocek(-1, 3.9, 0, 0.13, 1.9, 0.35, 0.1), klocek(1, 3.9, 0, 0.13, 1.9, 0.35, 0.1));
      cz.push(C(c(skalne(cialo, 0.1, 0.9)), k, [x, 1.8 + 1.6 * s, 0, 2.7 * s]), C(c(bez(glowa, elipsa(-0.42, 5.05, 1.05, 0.3, 0.26, 0.3), elipsa(0.42, 5.05, 1.05, 0.3, 0.26, 0.3), klocek(0, 3.92, 1.3, 0.45, 0.1, 0.4))), k, [x, 1.8 + 4.8 * s, 0.2, 2.5 * s]));
      if (i === 1) cz.push(C(c(walec(0, 0.1, 1.05, 6.3, 7.4, 0.95)), m('#a5523a'), [x, 1.8 + 6.9 * s, 0, 1.6])); }
    cz.push(C(skalne(klocek(0, -0.4, 0, 33, 2.2, 2.6, 0.2), 0.16, 1.2), m('#77705f', spoiny(1.6, 0.8, 0.16, 0.3))), C(skalne((x, y, z) => max((y + 0.1) - max(0, 1.5 - (z - 2.5) * 0.34), 2 - z, z - 8, abs(x) - 32) * 0.8, 0.12, 0.7), m('#8c8474', (x, y, z) => (hash(Math.floor(x * 1.6), Math.floor(z * 1.6), 4) - 0.5) * 0.5)));
    return { cz, k: { x0: -34, x1: 34, y0: -0.8, y1: 12.4, gora: 0.12, bok: -0.3, zas: 42, persp: 0.1 } };
  },
  petra: () => {
    const r = '#cf7f5c', w = (x: number, y: number, z: number) => pasy(3.4, 0.2)(x, y, z), kr = (x: number, y: number, z: number) => (szum((y + szum3(x / 8, y / 8, z / 8) * 6) / 2.6 + 70, 2) > 0.6 ? hex('#b9604a') : szum((y + szum3(x / 9, y / 9, z / 9) * 6) / 3.4 + 90, 5) > 0.63 ? hex('#e2a57c') : 0), M = m(r, w, kr);
    const kol = (x: number, y: number, z: number, h: number, q = 0.85): D => suma(walec(x, z, q, y, y + h - 1.3, q * 0.9), klocek(x, y + h - 1.4, z, q * 1.35, 1.4, q * 1.35), klocek(x, y, z, q * 1.3, 0.6, q * 1.3));
    const sciana = (x: number, y: number, z: number) => max(z + szum3(x / 9, y / 13, 3) * 5 - 1 - max(0, abs(x) - 15) * 0.65, -y) * 0.7;
    const cz: Czesc[] = [C(bez(sciana, klocek(0, 0, 0, 14.6, 41, 7)), M),
      C(suma(klocek(0, 0, -5, 13.4, 1.3, 5.5), klocek(0, 17.2, -5.6, 13.2, 2.4, 4.6), klocek(0, 19.6, -5.8, 13.8, 0.9, 5), dach(0, 20.4, -3, 7.4, 3.6, 3, 'z')), M), C(suma(...[-11.6, -6.9, -3.1, 3.1, 6.9, 11.6].map((x) => kol(x, 1.3, -2.4, 16))), M),
      C(bez(klocek(0, 1.3, -10, 13, 16.5, 3.4), klocek(0, 1.3, -7, 2.3, 10.5, 6), klocek(-9.4, 1.3, -7, 1.5, 7, 2), klocek(9.4, 1.3, -7, 1.5, 7, 2)), M), C(klocek(0, 0, -13.4, 14, 20, 0.6), m('#3a2422')),
      C(suma(...[-11.6, -7.6, 7.6, 11.6].map((x) => kol(x, 24, -4, 10, 0.75)), kol(-3, 24, -2.6, 9.6, 0.66), kol(3, 24, -2.6, 9.6, 0.66)), M), C(suma(walec(0, -5, 3.1, 24, 33.6), walec(0, -5, 4, 33.6, 34.8), walec(0, -5, 4, 34.8, 38.6, 0.7), kula(0, 39.4, -5, 1), klocek(-9.6, 24, -7.6, 3.4, 10, 2), klocek(9.6, 24, -7.6, 3.4, 10, 2), klocek(-9.6, 33.8, -5.4, 3.8, 1.4, 3), klocek(9.6, 33.8, -5.4, 3.8, 1.4, 3)), M),
      C(wspolne(dach(0, 35.2, -5, 14, 5.2, 3, 'z'), suma(klocek(-10, 34, -5, 4, 9, 4), klocek(10, 34, -5, 4, 9, 4))), M), C(suma(elipsa(0, 28, -1.8, 0.7, 2.4, 0.6), elipsa(-9.6, 28, -5.4, 0.8, 2.6, 0.6), elipsa(9.6, 28, -5.4, 0.8, 2.6, 0.6)), m('#b86a4e'))];
    return { cz, k: { x0: -40, x1: 40, y0: -0.6, y1: 48, gora: -0.02, bok: 0.05, zas: 40 } };
  },
  machupicchu: () => {
    const cz: Czesc[] = [], s = m('#a39c8d', spoiny(1.4, 0.8, 0.14, 0.24)), t = m('#6f9a45', (x, y, z) => (szum3(x, y, z) - 0.5) * 0.2);
    for (let i = 0; i < 9; i++) { const y = i * 2.6, z = 26 - i * 5.4, w = 44 - i * 1.6 + hash(i, 3) * 5; cz.push(C(klocek(-4 + hash(i, 4) * 6, y - 3, z - 16, w, 5.4, 16), s, undefined), C(klocek(-4 + hash(i, 4) * 6, y + 2.3, z - 16.3, w - 0.4, 0.5, 15.9), t)); }
    const dom = (x: number, y: number, z: number, w: number, d: number) => { cz.push(C(bez(suma(klocek(x, y, z, w, 3, d), wspolne(dach(x, y + 3, z, w, 3, d, 'x'), suma(klocek(x - w, y, z, 0.6, 9, d), klocek(x + w, y, z, 0.6, 9, d)))), klocek(x, y + 0.6, z, w - 0.6, 9, d - 0.6), klocek(x - w * 0.4, y, z + d, 0.55, 2.1, 1), klocek(x + w * 0.4, y, z + d, 0.55, 2.1, 1), klocek(x, y + 3.2, z, 0.4, 1, 99)), s, [x, y + 3, z, w + d + 2])); };
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) if (hash(i, r, 8) > 0.18) dom(-34 + i * 13.5 + hash(i, r, 9) * 4, 2.6 * (r * 2 + 1) + 2.4, 26 - (r * 2 + 1) * 5.4 - 3, 4.2 + hash(i, r, 10) * 1.6, 2);
    cz.push(C(skalne(klocek(20, 23, -24, 9, 4, 6, 1), 0.4, 3), s), C(skalne(klocek(22, 26, -25, 2, 4, 2, 0.4), 0.2, 1.4), s));
    // Huayna Picchu za miastem i zalesione zbocza po bokach.
    const las = m('#4f8238', (x, y, z) => (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.7, (x, y, z) => (szum3(x / 9, y / 14, z / 9) > 0.6 ? hex('#8d8878') : 0));
    cz.push(C(skalne((x, y, z) => max((hypot((x - 16) / (46 - y * 0.42), (z + 96) / 34) - 1) * 14, y - 96 - szum(x / 9 + 50, 4) * 6) * 0.55, 3.4, 13, 1.8), las), C(skalne((x, y, z) => max((hypot((x + 34) / (32 - y * 0.5), (z + 90) / 26) - 1) * 12, y - 56) * 0.55, 3, 11, 1.6), las), C(skalne((x, y, z) => (y - 6 + max(0, 40 - abs(x)) * 0.9 - min(26, max(0, abs(x) - 44) * 0.7)) * 0.5, 2, 8), las));
    return { cz, k: { x0: -60, x1: 60, y0: 2, y1: 74, gora: 0.26, bok: 0.24, zas: 130, dal: 140, mgla: { c: '#c9dbe0', od: 60, do: 170, ile: 0.45 } } };
  },
  koloseum: () => {
    const e = (x: number, z: number, k: number) => (hypot(x / (94 * k), z / (78 * k)) - 1) * 78 * k, tr = '#d3b78d';
    const luki = (x: number, y: number, z: number) => { const a = Math.atan2(z / 78, x / 94) / (2 * PI) * 80, u = abs(a - Math.floor(a) - 0.5), p = y < 12 ? y : y < 24 ? y - 12 : y < 36 ? y - 24 : -1; return p >= 0 ? (hypot(u * 7.2, max(0, p - 5.6)) < 2.1 && p > 1 ? -0.62 : u > 0.44 ? 0.14 : 0) + (p > 10.6 ? 0.14 : 0) : u < 0.1 && (y - 36) % 12 > 5 && (y - 36) % 12 < 8 ? -0.5 : 0; };
    const mur: D = (x, y, z) => { const a = Math.atan2(z, x), h = a > 1.5 || a < -2.7 ? 48 : a > 1.26 ? 48 - (1.5 - a) * 100 : 24 + szum(a * 9 + 40, 3) * 5; return max(abs(e(x, z, 0.97)) - (y > 24 ? 2.4 : 4.6), y - h, -y) * 0.72; };
    const wew: D = (x, y, z) => max(abs(e(x, z, 0.82)) - 3, y - 34 - szum(Math.atan2(z, x) * 8 + 90, 2) * 7, -y) * 0.72, wid: D = (x, y, z) => { const q = e(x, z, 0.82) + 78 * 0.0; return max(q, y - 24 - q * 0.55, -y, -(e(x, z, 0.44))) * 0.6; };
    return { cz: [grunt(0, 0, 118, 100, '#b9b08f'), C(mur, m(tr, (x, y, z) => luki(x, y, z) + (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.2)), C(wew, m('#bd9f78', (x, y, z) => luki(x * 1.02, y, z) * 0.8 + (szum3(x / 3, y / 3, z / 3) - 0.5) * 0.3)), C(wid, m('#c5ab86', (x, y, z) => (abs(e(x, z, 1) % 3) < 1 ? -0.16 : 0)))], k: { x0: -102, x1: 102, y0: -3, y1: 62, gora: 0.24, bok: 0.35, zas: 130 } };
  },
  akropol: () => {
    const cz: Czesc[] = [], b = m('#eadcc0', (x, y, z) => (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.16), b2 = m('#d9c6a2', spoiny(3, 1.4, 0.1, 0.14));
    const kol = walec(0, 0, 0.95, 0, 9.4, 0.76), gl = klocek(0, 9.4, 0, 1.15, 1, 1.15);
    const kan: Mat = m('#eadcc0', (x, _y, z) => (sin(Math.atan2(z, x) * 1) * 0 + (abs((x * 3.3 + z * 3.3) % 1) < 0.4 ? -0.1 : 0.03)));
    cz.push(C(suma(klocek(0, -1.8, 0, 36, 0.6, 16.6), klocek(0, -1.2, 0, 35.4, 0.6, 16), klocek(0, -0.6, 0, 34.8, 0.6, 15.4)), b2));
    for (const z of [14.6, -14.6]) cz.push(C(przesun(rzad(suma(kol, gl), 4.28, -8, 8), 0, 0, z), kan, [0, 5, z, 36]));
    for (const x of [34, -34]) cz.push(C(przesun(rzadZ(suma(kol, gl), 4.17, -3, 3), x, 0, 0), kan, [x, 5, 0, 17]));
    cz.push(C(bez(suma(klocek(0, 10.4, 14.6, 35, 3.2, 1.2), klocek(0, 10.4, -14.6, 35, 3.2, 1.2), klocek(34, 10.4, 0, 1.2, 3.2, 15.6), klocek(-34, 10.4, 0, 1.2, 3.2, 15.6)), klocek(4, 12, 14.6, 9, 3, 3)), m('#e3d3b2', (x, y, z) => (y > 11.6 && y < 13 && abs(((abs(z) > 14 ? x : z) + 100) % 2.14) < 0.8 ? -0.18 : 0))));
    cz.push(C(bez(suma(wspolne(dach(0, 13.6, 0, 99, 4, 15.4, 'x'), suma(klocek(34, 12, 0, 1.2, 9, 16), klocek(-34, 12, 0, 1.2, 9, 16)))), klocek(34, 15.8, 4, 3, 4, 3)), b), C(bez(klocek(0, 0, 0, 24, 9.6, 9.8), klocek(0, -1, 0, 22.6, 12, 8.6), klocek(3, 4, 9, 9, 9, 3)), b2));
    cz.push(C(skalne((x, y, z) => max(y + 1.6, hypot(max(0, abs(x) - 52), max(0, abs(z) - 20)) - 16 + (y + 1.6) * -0.3, -16 - y), 1.4, 7, 1.6), m('#b39c78', pasy(4, 0.18))));
    return { cz, k: { x0: -80, x1: 80, y0: -13, y1: 21, gora: 0.06, bok: 0.5, zas: 100 } };
  },
  angkor: () => {
    const cz: Czesc[] = [], k = m('#9c8a72', (x, y, z) => (abs(y % 2.2) < 0.5 ? -0.16 : 0) + (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.34);
    const pr = (x: number, z: number, r: number, y0: number, h: number): D => (a, b, c) => { const t = (b - y0) / h; if (t < 0) return max(hypot(a - x, c - z) - r, y0 - b); const q = r * Math.pow(max(0, 1 - t), 0.62) * (1 + 0.1 * (1 - ((t * 9) % 1))), kt = max(abs(a - x), abs(c - z)) * 0.35 + hypot(a - x, c - z) * 0.72; return max(kt - q, b - y0 - h) * 0.6; };
    cz.push(C(suma(klocek(0, 0, 0, 92, 4, 40), klocek(0, 4, -6, 60, 8, 32), klocek(0, 12, -10, 34, 9, 24)), k), C(suma(klocek(0, 4, 40, 90, 4.6, 3), dach(0, 8.6, 40, 90, 2.4, 3.6, 'x')), k), C(wspolne(klocek(0, 4.8, 43, 88, 3, 1), rzad(klocek(0, 4, 43, 1, 4, 1.4), 3.6, -24, 24)), m('#3e352f')));
    for (const [x, z, r, y, h] of [[0, -10, 9.5, 21, 40], [-25, 8, 7.2, 15, 27], [25, 8, 7.2, 15, 27], [-25, -28, 7.2, 15, 27], [25, -28, 7.2, 15, 27], [0, 41, 6, 8, 14], [-26, 41, 5, 8, 10], [26, 41, 5, 8, 10], [-88, 38, 5, 5, 11], [88, 38, 5, 5, 11]] as const) cz.push(C(pr(x, z, r, y, h), k, [x, y + h / 2, z, h * 0.6 + 3]));
    cz.push(C(klocek(0, 0, 60, 5, 3.2, 24), m('#b3a184', spoiny(3, 1.5))), C(suma(...[-70, -58, -46, 47, 60, 72].map((x) => suma(walec(x, 52, 0.7, 0, 19), elipsa(x, 20, 52, 4, 3, 4)))), m('#4f8a3a')));
    return { cz, k: { x0: -98, x1: 98, y0: -2, y1: 63, gora: 0.13, zas: 120 } };
  },
  chichenitza: () => {
    const w = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => spoiny(3, 1.35, 0.1, 0.14)(x, y, z, nx, ny, nz), k = m('#cbbd9c', w);
    const sch = (z: 0 | 1, s: number): D => (x, y, c) => { const p = z ? x : c, q = z ? c : x, v = s * p - (31.5 - y * 0.86); return max(v * 0.7, 6 - s * p, abs(q) - 5, y - 25, -y); };
    return { cz: [grunt(0, 0, 46, 46, '#86a04c'), C(schodki(0, 0, 28, 11, 24, 9), k), C(suma(sch(0, 1), sch(1, 1), sch(1, -1)), m('#d8cbab', (_x, y) => (y % 0.9 < 0.4 ? -0.22 : 0.05))), C(suma(...[-5.6, 5.6].map((q) => suma((x: number, y: number, c: number) => max((c - (32 - y * 0.86)) * 0.7, 4 - c, abs(x - q) - 0.7, y - 25.4, -y)))), m('#b8a987')), C(suma(elipsa(-5.6, 1.4, 33, 1.1, 1.4, 2), elipsa(5.6, 1.4, 33, 1.1, 1.4, 2)), m('#a89a7a')), C(bez(klocek(0, 24, 0, 8, 6, 7), klocek(0, 24, 7, 2.6, 4.2, 3)), k), C(klocek(0, 24, 2, 3, 4.4, 4), m('#3b332c')), C(suma(klocek(0, 28.4, 0, 8.5, 0.7, 7.5), klocek(0, 30, 0, 8.4, 0.6, 7.4)), k)], k: { x0: -44, x1: 44, y0: -7, y1: 32, gora: 0.16, bok: 0.42, zas: 50 } };
  },
  tikal: () => {
    const cz: Czesc[] = [], k = m('#b9ad97', (x, y, z) => (szum3(x / 4, y / 3, z / 4) - 0.5) * 0.5 + (y % 5 < 0.6 ? -0.14 : 0));
    const wieza = (x: number, z: number, h: number, r: number) => { cz.push(C(schodki(x, z, r, r * 0.42, h * 0.68, 9), k, [x, h * 0.34, z, r + h * 0.4]), C((a, b, c) => max((c - z - (r + 2 - b * (r * 0.72) / (h * 0.68))) * 0.7, z - c, abs(a - x) - r * 0.2, b - h * 0.68, -b), m('#cabfa8', (_x, y) => (y % 1.6 < 0.7 ? -0.2 : 0.04))), C(bez(klocek(x, h * 0.68, z, r * 0.42, h * 0.1, r * 0.34), klocek(x, h * 0.68, z + r * 0.4, r * 0.08, h * 0.07, r * 0.3)), k), C(skalne(klocek(x, h * 0.78, z - r * 0.1, r * 0.24, h * 0.22, r * 0.14, 0.6), 0.5, 2), k, [x, h * 0.9, z, h * 0.2])); };
    wieza(-34, 0, 50, 19); wieza(36, -46, 62, 22); wieza(92, -120, 52, 18);
    for (let i = 0; i < 46; i++) { const x = -110 + i * 5.4 + hash(i, 2) * 6, z = -30 + hash(i, 3) * 56 - (i % 3) * 30, r = 7 + hash(i, 4) * 5; if (abs(x + 34) < 15 && z > 6) continue; cz.push(C(skalne(elipsa(x, 5 + hash(i, 5) * 5, z, r, r * 0.8, r), 1.8, 4), m(['#3f7a35', '#4c8a3c', '#35692f', '#5a9440'][i % 4], (a, b, c) => (szum3(a, b, c) - 0.5) * 0.6), [x, 8, z, r + 4])); }
    return { cz, k: { x0: -108, x1: 130, y0: 0, y1: 64, gora: 0.14, bok: 0.12, zas: 200 } };
  },
  teotihuacan: () => {
    const k = m('#b0946f', (x, y, z) => (szum3(x / 5, y / 3, z / 5) - 0.5) * 0.36 + (y % 3 < 0.5 ? -0.1 : 0)), cz: Czesc[] = [C(schodki(0, 0, 112, 72, 30, 2), k), C((x, y, z) => { const t = y < 17 ? 0 : y < 34 ? 1 : y < 49 ? 2 : y < 60 ? 3 : 4, r = [112, 88, 62, 40, 24][t] - (y - [0, 17, 34, 49, 60][t]) * 0.95; return max((max(abs(x), abs(z)) - r) * 0.65, y - 65, -y); }, k), C((x, y, z) => max((z - (119 - y * 1.5)) * 0.55, -z, abs(x) - 13, y - 64, -y), m('#c4aa84', (_x, y) => (y % 2.4 < 1 ? -0.2 : 0.05)))];
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cz.push(C(suma(klocek(s * (60 + i * 46), 0, 176, 15, 7, 11), klocek(s * (60 + i * 46), 7, 176, 11, 6, 8)), k));
    return { cz, k: { x0: -190, x1: 190, y0: -8, y1: 72, gora: 0.2, bok: 0.16, zas: 260 } };
  },
  hagiasophia: () => {
    const r = m('#cf8f76', (x, y, z, nx, ny, nz) => (ny < 0.5 && y % 5 < 0.6 ? 0.1 : 0) + okna(6, 9, 0.32, 0.5, 0.5)(x, y, z, nx, ny, nz)), o = m('#8d98a3', (x, y, z) => (abs((Math.atan2(z, x) * 9) % 1) < 0.2 ? -0.12 : 0)), b = m('#e6dfd0');
    const cz: Czesc[] = [C(suma(klocek(0, 0, 0, 37, 20, 35), klocek(0, 20, 0, 25, 12, 30), klocek(0, 0, 38, 30, 11, 6)), r), C(suma(klocek(0, 32, 0, 18, 7, 18), walec(0, 0, 17.6, 39, 43)), m('#d9a084', (x, y, z) => (y > 39 && abs((Math.atan2(z, x) * 6.4) % 1) < 0.45 ? -0.5 : 0))), C(elipsa(0, 42, 0, 17, 13, 17), o, [0, 48, 0, 20]), C(walec(0, 0, 0.4, 54, 61, 0.1), m('#d6a93c')), C(suma(elipsa(-20, 28, 0, 15, 13, 16), elipsa(20, 28, 0, 15, 13, 16)), o), C(suma(elipsa(-31, 18, 14, 9, 8, 9), elipsa(31, 18, 14, 9, 8, 9), elipsa(0, 10, 42, 9, 7, 7)), o), C(suma(...[-21, 21].map((x) => suma(klocek(x, 0, 22, 4, 33, 9), klocek(x, 0, 32, 4, 22, 4)))), m('#c07e66'))];
    for (const x of [-48, 48]) for (const z of [-34, 34]) cz.push(C(suma(walec(x, z, 3.6, 0, 18), walec(x, z, 2.2, 18, 58), walec(x, z, 3.2, 40, 42.4)), b, [x, 29, z, 31]), C(walec(x, z, 2.5, 58, 72, 0.1), o));
    cz.push(grunt(0, 0, 76, 62, '#8fa35c'));
    return { cz, k: { x0: -66, x1: 66, y0: -9, y1: 74, gora: 0.16, bok: 0.3, zas: 95 } };
  },
  sagrada: () => {
    const cz: Czesc[] = [], k = m('#cba877', (x, y, z) => (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.4), otw = (x: number, y: number, z: number, nx: number, _n: number, nz: number) => (y > 34 && y < 92 && (y % 3.4) < 1.6 && abs(((abs(nz) > abs(nx) ? x : z) * 0.9 + 100) % 2) < 1.1 ? -0.42 : 0);
    const wz = (x: number, z: number, r: number, h: number) => cz.push(C((a, b, c) => { const t = b / h, q = r * (t < 0.35 ? 1 : Math.pow(max(0, 1 - (t - 0.35) / 0.65), 0.55)); return max(hypot(a - x, c - z) - q - 0.35, b - h, -b) * 0.6; }, m('#c9a673', (a, b, c, nx, ny, nz) => otw(a, b, c, nx, ny, nz) + (szum3(a, b / 2, c) - 0.5) * 0.24), [x, h / 2, z, h / 2 + r]), C(suma(kula(x, h + 1.4, z, 1.7), klocek(x, h, z, 0.6, 5.4, 0.6), klocek(x, h + 2.4, z, 2, 1, 0.6)), m(['#e0b43c', '#d8573a', '#e8e2d2'][(abs(x) | 0) % 3])));
    for (const [x, h] of [[-16, 94], [-6.4, 107], [6.4, 107], [16, 94]] as const) wz(x, 20, 4.4, h);
    for (const [x, h] of [[-18, 98], [18, 98]] as const) wz(x, -22, 4.4, h);
    wz(0, -4, 9, 150); wz(-11, 2, 5, 118); wz(11, 2, 5, 118);
    const por = (x: number, w: number, h: number): D => (a, b, c) => max((abs(a - x) - w * (1 - b / h)) * 0.6, abs(c - 24) - 4, -b);
    cz.push(C(bez(skalne(suma(por(0, 11, 46), por(-13, 7, 34), por(13, 7, 34)), 0.9, 2.4), por(0, 5, 24), por(-13, 3.2, 17), por(13, 3.2, 17)), k), C(klocek(0, 0, 21, 20, 20, 1), m('#4a3a2e')), C(klocek(0, 0, -6, 24, 44, 24), m('#c3a27a', okna(6, 14, 0.4, 0.62, 0.45))), C(rzad(ostroslup(0, 44, 16, 2.6, 9), 6.8, -3, 3), k));
    return { cz, k: { x0: -34, x1: 34, y0: -2, y1: 158, gora: 0.02, bok: 0.28, zas: 90 } };
  },
  neuschwanstein: () => {
    const cz: Czesc[] = [], b = m('#ece6da', okna(3, 4.4, 0.3, 0.42, 0.6)), d = m('#54667c', (x, y) => ((x + y) % 1.6 < 0.4 ? -0.1 : 0)), g = m('#c9786a', okna(3, 4, 0.34, 0.5, 0.6));
    const wz = (x: number, z: number, r: number, y0: number, y1: number, h: number) => cz.push(C(suma(walec(x, z, r, y0, y1), walec(x, z, r * 1.25, y1 - 2.4, y1)), b, [x, (y0 + y1) / 2, z, (y1 - y0) / 2 + r]), C(walec(x, z, r * 1.35, y1, y1 + h, 0.1), d, [x, y1 + h / 2, z, h]));
    const bl = (x: number, z: number, hx: number, hz: number, y0: number, h: number, hd: number, os: 'x' | 'z', mt = b) => cz.push(C(klocek(x, y0, z, hx, h, hz), mt), C(dach(x, y0 + h, z, hx + 0.5, hd, hz + 0.5, os), d));
    bl(-4, 0, 11, 6.5, 0, 26, 9, 'x'); bl(-17, -1, 4, 6, 0, 22, 8, 'z'); bl(14, 2, 8, 4.6, 0, 15, 6, 'x'); bl(27, 5, 5, 6, 0, 12, 5, 'z', g); wz(33, 9, 2.4, 0, 18, 7); wz(21, 9, 2.2, 0, 18, 7);
    wz(8, 6, 2.6, 0, 40, 11); wz(4, -5, 3.2, 0, 52, 13); wz(-15, 6, 2, 10, 32, 8); wz(-21, 5, 1.8, 8, 27, 7); wz(6.6, 0, 1.4, 25, 36, 6);
    cz.push(C(skalne((x, y, z) => max(y, hypot(max(0, abs(x - 5) - 24), max(0, abs(z) - 6)) - 7 + y * 0.55, -34 - y) * 0.75, 2, 6, 1.8), m('#8d8a7c', pasy(5, 0.16), (x, y, z) => (szum3(x / 5, y / 5, z / 5) > 0.52 ? hex('#4d7a3c') : 0))));
    for (let i = 0; i < 26; i++) { const x = -40 + i * 3.6 + hash(i, 1) * 3, z = 10 + hash(i, 2) * 14; cz.push(C(walec(x, z, 3, -34 + hash(i, 3) * 6, -14 + hash(i, 4) * 8, 0.1), m(i % 2 ? '#2f6440' : '#3a7446', (a, y) => (y % 3 < 0.8 ? -0.24 : 0)))); }
    return { cz, k: { x0: -42, x1: 50, y0: -30, y1: 68, gora: 0.1, bok: -0.3, zas: 90 } };
  },
  montsaintmichel: () => {
    const cz: Czesc[] = [], k = m('#b8aa92', okna(5, 7, 0.24, 0.42, 0.4)), d = m('#6b7684');
    cz.push(C(skalne((x, y, z) => max((hypot(x, z * 1.15) - 86 + y * 1.35) * 0.55, y - 48, -y), 3, 12), m('#7d7f66', pasy(8, 0.14), (x, y, z) => (szum3(x / 10, y / 10, z / 10) > 0.48 ? hex('#5b7f46') : 0))));
    cz.push(C(bez(walec(0, 0, 92, 0, 12, 90), walec(0, 0, 87, 8, 20)), m('#a3957e', spoiny(5, 2.4))));
    for (let i = 0; i < 40; i++) { const a = -0.3 + i * 0.097 * 1.0, r = 72 - (i % 3) * 13, y = 8 + (i % 3) * 10, x = cos(a) * r, z = sin(a) * r * 0.9; cz.push(C(suma(klocek(x, y - 6, z, 4.6, 14, 4)), m(['#d8cbb0', '#c9b797', '#bfae92'][i % 3], okna(3, 4.4, 0.36, 0.5, 0.5)), [x, y + 2, z, 12]), C(dach(x, y + 8, z, 5.2, 5, 4.6, 'x'), d, [x, y + 10, z, 9])); }
    cz.push(C(suma(klocek(0, 36, 0, 34, 24, 26), klocek(-24, 30, 8, 14, 26, 22), klocek(26, 30, 4, 14, 22, 20)), k), C(suma(dach(-24, 56, 8, 14, 9, 22, 'z'), dach(26, 52, 4, 14, 8, 20, 'z')), d), C(klocek(0, 58, 0, 28, 20, 9), k), C(dach(0, 78, 0, 28, 9, 9.6, 'x'), d), C(klocek(0, 60, 0, 6.6, 42, 6.6), k), C(ostroslup(0, 102, 0, 7, 46), d), C(suma(kula(0, 149, 0, 1.4), kapsula(0, 149, 0, 0, 155, 0, 0.8, 0.3)), m('#e2b33a')), C(rzad(suma(klocek(0, 58, 11, 1, 18, 3), ostroslup(0, 76, 12, 1.4, 7)), 8, -3, 3), k));
    return { cz, k: { x0: -98, x1: 98, y0: -2, y1: 157, gora: 0.08, bok: 0.15, zas: 150 } };
  },
  malbork: () => {
    const cz: Czesc[] = [], c = m('#a8503a', (x, y, z, nx, ny, nz) => spoiny(2.4, 1, 0.1, 0.1)(x, y, z, nx, ny, nz) + okna(6, 9, 0.24, 0.5, 0.5)(x, y, z, nx, ny, nz)), d = m('#c2683c', (x, y) => ((x + y) % 2 < 0.5 ? -0.12 : 0.02));
    const bl = (x: number, z: number, hx: number, hz: number, h: number, hd: number, os: 'x' | 'z') => { cz.push(C(klocek(x, 0, z, hx, h, hz), c), C(dach(x, h, z, hx + 0.6, hd, hz + 0.6, os), d)); };
    const wz = (x: number, z: number, r: number, h: number, hd: number) => { cz.push(C(suma(klocek(x, 0, z, r, h, r), klocek(x, h - 3, z, r + 0.8, 3, r + 0.8)), c, [x, h / 2, z, h * 0.6 + r]), C(ostroslup(x, h, z, r + 0.8, hd), d)); };
    bl(-52, 0, 30, 9, 26, 13, 'x'); bl(-52, -34, 30, 9, 26, 13, 'x'); bl(-79, -17, 8, 17, 26, 12, 'z'); wz(-26, 4, 6, 58, 12); wz(-82, 8, 4.4, 36, 8); wz(-24, -34, 4, 38, 9);
    bl(20, -14, 36, 9, 22, 13, 'x'); bl(48, 6, 10, 18, 30, 15, 'z'); wz(38, 22, 3, 36, 7); wz(58, 22, 3, 36, 7); bl(-4, 8, 14, 7, 17, 10, 'x');
    cz.push(C(klocek(0, 0, 32, 100, 9, 2), m('#b05a40', (x, y, z, nx, ny, nz) => spoiny(2.6, 1.1, 0.1, 0.1)(x, y, z, nx, ny, nz))), C(rzad(klocek(0, 9, 32, 1.4, 2.4, 2), 5, -20, 20), c)); for (const x of [-98, -48, 6, 62, 98]) cz.push(C(walec(x, 32, 5.4, 0, 15), c, [x, 8, 32, 11]), C(walec(x, 32, 6.4, 15, 24, 0.1), d));
    return { cz, k: { x0: -106, x1: 106, y0: -2, y1: 72, gora: 0.17, bok: 0.14, zas: 140 } };
  },
  fushimi: () => {
    const cz: Czesc[] = [], c = m('#e0502c', (_x, y) => (y < 0.5 ? -0.5 : 0)), cz2 = m('#2a2430');
    for (let i = 0; i < 26; i++) { const z = -i * 1.1, x = sin(i * 0.17) * 1.2 * (i / 8), y = i * 0.1; cz.push(C(suma(walec(x - 1.5, z, 0.17, y, y + 3.4), walec(x + 1.5, z, 0.17, y, y + 3.4), klocek(x, y + 2.7, z, 1.8, 0.22, 0.1)), c, [x, y + 1.8, z, 2.6]), C(klocek(x, y + 3.25, z, 2.15, 0.2, 0.2), c), C(klocek(x, y + 3.45, z, 2.3, 0.14, 0.26), cz2), C(suma(walec(x - 1.5, z, 0.2, y, y + 0.4), walec(x + 1.5, z, 0.2, y, y + 0.4)), cz2)); }
    cz.push(C((x, y, z) => (y - max(0, -z) * 0.091 + 0.02) * 0.9 + max(0, abs(x - sin(-z / 1.1 * 0.17) * 1.2 * (-z / 8.8)) - 2) * 0.0 + (z > 5 ? z - 5 : 0), m('#b8a88c', (x, _y, z) => (abs(x - sin(-z / 1.1 * 0.17) * 1.2 * (-z / 8.8)) > 1.35 ? (szum(x * 1.4 + 60, z * 1.1 + 90) - 0.5) * 0.9 : abs((z * 1.2 + 90) % 1) < 0.12 || abs((x + 90) % 1.1) < 0.1 ? -0.2 : 0), (x, _y, z) => (abs(x - sin(-z / 1.1 * 0.17) * 1.2 * (-z / 8.8)) > 1.35 ? hex('#4a7038') : 0))));
    return { cz, k: { x0: -7.5, x1: 7.5, y0: -0.4, y1: 5.2, gora: 0.05, zas: 20, persp: 1.1 } };
  },
  borobudur: () => {
    const cz: Czesc[] = [], k = m('#857f78', (x, y, z) => (szum3(x / 1.4, y / 1.4, z / 1.4) - 0.5) * 0.5 + (y % 2.8 < 0.5 ? -0.16 : 0)), st = (x: number, y: number, z: number, r: number): D => suma(walec(x, z, r * 1.1, y, y + r * 0.35), elipsa(x, y + r * 0.4, z, r, r * 1.05, r), klocek(x, y + r * 1.3, z, r * 0.24, r * 0.3, r * 0.24), walec(x, z, r * 0.16, y + r * 1.5, y + r * 2.4, 0.05));
    for (let i = 0; i < 6; i++) { const r = 58 - i * 6, y = i * 4; cz.push(C(suma(klocek(0, y, 0, r, 4, r * 0.62), klocek(0, y, 0, r * 0.62, 4, r)), k)); if (i) { cz.push(C(przesun(rzad(st(0, y + 4, 0, 1.4), 5.4, -Math.floor(r * 0.62 / 5.4), Math.floor(r * 0.62 / 5.4)), 0, 0, r - 1), k)); } }
    for (const [r, n, y] of [[24, 32, 24], [17, 24, 26.6], [10.5, 16, 29.2]] as const) cz.push(C(walec(0, 0, r + 2.6, y, y + 2.6), k), C(wkolo(st(r, y + 2.6, 0, 1.7), n), m('#918b83', (x, y2) => ((x + y2) % 1 < 0.4 ? -0.25 : 0))));
    cz.push(C(st(0, 31.8, 0, 6.2), m('#918b83')), C((x, y, z) => max((z - (62 - y * 1.3)) * 0.6, -z, abs(x) - 3, y - 25, -y), m('#9d968c', (_x, y) => (y % 1.2 < 0.5 ? -0.2 : 0.04))));
    return { cz, k: { x0: -64, x1: 64, y0: -2, y1: 48, gora: 0.3, bok: 0.35, zas: 90 } };
  },
  bagan: () => {
    const cz: Czesc[] = [], pag = (x: number, z: number, s: number, i: number) => { const c = m(['#b0603f', '#c07a50', '#a4543a', '#d8c49a'][i % 4], (a, b, c2, nx, ny, nz) => spoiny(1.6 * s, 0.8 * s, 0.1, 0.12)(a, b, c2, nx, ny, nz)); cz.push(C(suma(klocek(x, 0, z, 9 * s, 6 * s, 9 * s), klocek(x, 6 * s, z, 7 * s, 2.4 * s, 7 * s), klocek(x, 8.4 * s, z, 5.4 * s, 2.2 * s, 5.4 * s), dach(x, 0, z + 9 * s, 2.6 * s, 8 * s, 1.6 * s, 'z')), c, [x, 5 * s, z, 15 * s]), C(zlane(1.4 * s, elipsa(x, 11 * s, z, 4 * s, 5 * s, 4 * s), walec(x, z, 1.9 * s, 14 * s, 22 * s, 0.2 * s)), c, [x, 15 * s, z, 10 * s]), C(klocek(x, 0, z + 10.2 * s, 1.2 * s, 4 * s, 0.7 * s), m('#33262a')), C(walec(x, z, 0.6 * s, 20.6 * s, 24.4 * s, 0.05), m('#e6bb48'))); };
    pag(0, 0, 1.7, 0); for (let i = 0; i < 26; i++) { const z = -26 - i * 14 + hash(i, 3) * 10, x = (hash(i, 1) - 0.5) * (150 + i * 16); if (abs(x) < 18 && z > -60) continue; pag(x, z, 0.7 + hash(i, 2) * 0.9, i + 1); }
    for (let i = 0; i < 50; i++) { const z = 24 - i * 7, x = (hash(i, 11) - 0.5) * (170 + i * 8), r = 2.4 + hash(i, 12) * 2.6; cz.push(C(drzewka(x, z, r), m(i % 2 ? '#6f9440' : '#557f38'), [x, r, z, r * 1.5])); }
    cz.push(grunt(0, -150, 330, 190, '#a9a457'));
    return { cz, k: { x0: -96, x1: 96, y0: -6, y1: 66, gora: 0.15, zas: 330 } };
  },
  lalibela: () => {
    const k = m('#b26a4c', (x, y, z) => (szum3(x / 1.4, y / 2, z / 1.4) - 0.5) * 0.4), g = (x: number, y: number, z: number) => max(y - 0.2 - szum(x / 5 + 40, z / 5 + 40) * 0.7, -14 - y) * 0.9;
    const krz: D = suma(klocek(0, -12, 0, 6, 12, 2.1), klocek(0, -12, 0, 2.1, 12, 6)), dol = klocek(0, -12, 0, 11.4, 20, 11.4, 0.5);
    const rys = (x: number, _y: number, z: number) => { const r = max(min(max(abs(x) - 6, abs(z) - 2.1), max(abs(x) - 2.1, abs(z) - 6)), -9); return abs((r + 9) % 0.9) < 0.26 ? -0.3 : 0.05; };
    return { cz: [C(bez(g, dol, klocek(13, -12, 5, 7, 14, 1)), m('#a9674a', (x, y, z) => (szum3(x, y, z) - 0.5) * 0.36, (x, y, z, _a, ny) => (ny > 0.6 && szum3(x * 1.2, y, z * 1.2) > 0.6 ? hex('#8f8a4c') : 0))), C(krz, { ...k, w: (x, y, z, nx, ny, nz) => (ny > 0.7 ? rys(x, y, z) : (abs(y + 6) < 0.3 || abs(y + 2.5) < 0.25 ? 0.16 : 0) + okna(4, 4, 0.18, 0.3, 0.6)(x, y, z, nx, ny, nz)) }), C(klocek(0, -13, 0, 11, 1, 11), m('#8f583f'))], k: { x0: -19, x1: 19, y0: -14, y1: 6, gora: 0.72, bok: 0.5, zas: 34 } };
  },
  abusimbel: () => {
    const k = m('#c89a62', (x, y, z) => pasy(4, 0.16)(x, y, z) + (szum3(x, y, z) - 0.5) * 0.12), cz: Czesc[] = [C(bez(skalne((x, y, z) => max(z + 3 + y * 0.12, -y, y - 40 + abs(x) * 0.1, -z - 30) * 0.9, 1.6, 9), klocek(0, 0, 0, 20, 31, 5)), k), C(suma(klocek(0, 0, -4.6, 20, 30, 1.6), klocek(0, 29.4, -3.4, 20.6, 2.2, 2.4)), m('#cfa269', (x, y) => (y > 26 && y < 29 && abs((x + 50) % 1.8) < 0.8 ? -0.24 : 0))), C(klocek(0, 0, -3, 1.6, 8.4, 1), m('#33241e'))];
    const kol = (x: number, uszk = false) => { const p: D[] = [klocek(x, 0, -1, 3.2, 8.4, 2.6, 0.4), klocek(x - 1.5, 0, 2.4, 1.05, 8.6, 1.2, 0.5), klocek(x + 1.5, 0, 2.4, 1.05, 8.6, 1.2, 0.5), klocek(x - 1.5, 7, 0.8, 1.1, 2, 2.6, 0.6), klocek(x + 1.5, 7, 0.8, 1.1, 2, 2.6, 0.6)]; if (!uszk) p.push(klocek(x, 8, -1.6, 2.5, 7.6, 1.5, 0.7), kapsula(x - 3, 14.2, -1.4, x - 2.6, 9.6, 0, 0.8), kapsula(x + 3, 14.2, -1.4, x + 2.6, 9.6, 0, 0.8), elipsa(x, 17.6, -1, 1.6, 2.1, 1.6), klocek(x, 15.4, -1.6, 2.5, 4.2, 0.9, 0.5), walec(x, -1.4, 1.5, 19, 23.4, 1.1), klocek(x, 14.6, 0.4, 0.4, 1.7, 0.4, 0.1)); cz.push(C(skalne(zlane(0.5, ...p), 0.12, 1.2), k, [x, 11, 0, 14])); };
    kol(-13.6); kol(-5.8, true); kol(5.8); kol(13.6); cz.push(C(skalne(suma(klocek(-6, 0, 6, 1.8, 1.8, 1.6, 0.6), klocek(-3.4, 0, 7, 1.2, 1.2, 1.4, 0.5)), 0.3, 1), k));
    return { cz, k: { x0: -30, x1: 30, y0: -1, y1: 37, gora: 0.04, bok: 0.24, zas: 44 } };
  },
  persepolis: () => {
    const cz: Czesc[] = [], k = m('#bfae92', (x, y, z) => (szum3(x, y, z) - 0.5) * 0.3), kan = m('#cbbb9f', (x) => (abs((x * 2.4 + 90) % 1) < 0.4 ? -0.14 : 0.03)), kol = (x: number, z: number, h: number) => cz.push(C(suma(walec(x, z, 0.95, 0, h, 0.78), walec(x, z, 1.5, 0, 1.2, 1.1), ...(h > 17 ? [klocek(x, h, z, 1.8, 1.6, 0.8, 0.3), elipsa(x - 1.8, h + 1.4, z, 0.8, 0.9, 0.6), elipsa(x + 1.8, h + 1.4, z, 0.8, 0.9, 0.6)] : [])), kan, [x, h / 2, z, h / 2 + 3]));
    [[-30, -14, 19], [-21, -20, 19], [-12, -12, 19], [-3, -22, 19], [6, -14, 12], [15, -20, 19], [24, -12, 19], [33, -18, 7], [-36, -26, 19], [42, -24, 19], [-15, -4, 6]].forEach(([x, z, h]) => kol(x, z, h));
    for (const x of [-9, 9]) cz.push(C(skalne(suma(klocek(x, 0, 6, 1.6, 11.6, 4), klocek(x, 0, 9.6, 1.4, 5, 2.6, 0.6), kapsula(x, 5, 10, x, 9.4, 11.4, 1.6, 1.1)), 0.24, 1.4), k)); cz.push(C(klocek(0, 11.6, 5, 12, 1.4, 3), k));
    cz.push(C(klocek(0, -7, -10, 64, 7, 26), m('#a99a80', spoiny(5, 2.3, 0.08, 0.2))), C((x, y, z) => max((y + 7 - max(0, 6.8 - max(0, abs(x) - 5) * 0.34)) * 0.9, 15.8 - z, z - 21, abs(x) - 26, -7 - y), m('#b8a98e', (x, y) => (abs((y + 20) % 0.8) < 0.35 ? -0.2 : 0.03) + (x > 90 ? 0 : 0))));
    return { cz, k: { x0: -62, x1: 62, y0: -8, y1: 24, gora: 0.12, bok: 0.22, zas: 80 } };
  },
  wielkimur: () => {
    // Grzbiet z murem wijącym się w dal i wieżami.
    const os = (z: number) => sin(z / 34 + 0.5) * 22 * min(1, -z / 40 + 0.2) + sin(z / 13) * 4, wys = (z: number) => max(0, -z) * 0.2 + sin(z / 21) * 6 + sin(z / 9 + 2) * 2, kam = m('#b6a88e', (x, y, z, nx, ny, nz) => (ny > 0.7 ? (abs((z + 900) % 1.6) < 0.3 ? -0.18 : 0) : spoiny(1.6, 0.8, 0.14, 0.2)(x, y - wys(z), z, nx, ny, nz)));
    const mur: D = (x, y, z) => { const a = x - os(z), h = y - wys(z), kr = ((z + 900) % 2 < 1.1 ? 1.5 : 0.7); return min(max(abs(a) - 3.2, h, -h - 14), max(abs(abs(a) - 2.9) - 0.35, h - kr, -h - 1)) * 0.52 + (z > 14 ? z - 14 : 0); };
    const cz: Czesc[] = [C(mur, kam)];
    for (const z of [-22, -66, -118, -176, -236]) { const x = os(z), y = wys(z); cz.push(C(bez(suma(klocek(x, y - 14, z, 4.4, 20, 4.4), rzad2(x, y + 6, z)), klocek(x, y, z, 1.2, 3.4, 9), klocek(x - 2.6, y + 3, z, 0.6, 1.6, 9), klocek(x + 2.6, y + 3, z, 0.6, 1.6, 9)), m('#a8997e', spoiny(1.8, 0.9, 0.12, 0.2)), [x, y, z, 14])); }
    cz.push(C(skalne((x, y, z) => { const a = abs(x - os(z)); return (y - wys(z) + 3 + max(0, a - 3) * 0.62 + szum(x / 16 + 40, z / 16 + 90) * 7) * 0.5; }, 1.6, 4), m('#5c8a3e', (x, y, z) => (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.7, (x, y, z) => (szum3(x / 7 + 9, y / 7, z / 7) > 0.56 ? hex('#7a9a44') : 0))));
    return { cz, k: { x0: -52, x1: 52, y0: -4, y1: 60, gora: 0.16, bok: -0.24, zas: 270 } };
  },
  wioskaHallstatt: () => {
    const cz: Czesc[] = [], d = m('#6e4f3c', (x, y) => ((x + y * 2) % 1.4 < 0.4 ? -0.14 : 0));
    for (let i = 0; i < 24; i++) { const r = Math.floor(i / 8), x = -44 + (i % 8) * 12 + hash(i, 1) * 5 + r * 3, z = -r * 11, y = r * 8, h = 9 + hash(i, 2) * 5; cz.push(C(klocek(x, y - 8, z, 4.4, h + 8, 4), m(['#efe6d0', '#e8c98f', '#d9a27c', '#c9d3c0', '#f2efe6', '#b98a62'][i % 6], (a, b, c, nx, ny, nz) => okna(2.9, 3.4, 0.36, 0.46, 0.6)(a, b, c, nx, ny, nz) + (b > y + h * 0.55 && i % 2 ? -0.2 : 0)), [x, y, z, 15]), C(dach(x, y + h, z, 5.3, 5.4, 4.8, 'z'), d, [x, y + h + 3, z, 9])); }
    cz.push(C(klocek(6, 0, 3, 2.6, 24, 2.6), m('#e9dfc6', okna(2.6, 6, 0.3, 0.4, 0.6))), C(suma(ostroslup(6, 24, 3, 3, 5), walec(6, 3, 0.9, 28, 46, 0.05)), m('#4b5a5e')), C(klocek(0, -9, -14, 60, 9.4, 20), m('#7f8a70')));
    return { cz, k: { x0: -54, x1: 54, y0: -1, y1: 48, gora: 0.08, bok: 0.05, zas: 70 } };
  },
  kosciolBled: () => {
    const cz: Czesc[] = [C(skalne((x, y, z) => (hypot(x / 34, y / 7, z / 24) - 1) * 7, 0.8, 5), m('#4f7d3c', (x, y, z) => (szum3(x / 2, y / 2, z / 2) - 0.5) * 0.5)), C(klocek(4, 4, 0, 9, 8, 5), m('#f1ebdc', okna(4, 7, 0.24, 0.4, 0.5))), C(dach(4, 12, 0, 9.6, 6, 5.6, 'x'), m('#a5573c')), C(klocek(-10, 4, 2, 2.7, 22, 2.7), m('#efe8d6', okna(3, 9, 0.24, 0.3, 0.6))), C(suma(ostroslup(-10, 26, 2, 3.2, 5), walec(-10, 2, 1.3, 29, 34, 1.6), walec(-10, 2, 1.7, 34, 43, 0.05)), m('#5a4a48')), C(klocek(18, 4, 4, 4, 5, 4), m('#e6d5ad')), C(dach(18, 9, 4, 4.6, 4, 4.6, 'z'), m('#9c5038'))];
    for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI, x = cos(a) * (22 + hash(i, 1) * 7), z = sin(a) * 15 + 2, r = 3 + hash(i, 2) * 2.4; if (z > 8 && abs(x) < 6) continue; cz.push(C(drzewka(x, z, r), m(['#3f7038', '#4e8240', '#2f5f3a'][i % 3]), [x, r + 2, z, r * 2])); }
    cz.push(C((x, y, z) => max((z - (25 - y * 1.6)) * 0.5, 4 - z, abs(x) - 2.2, y - 6, -y), m('#cfc4ae', (_x, y) => (y % 0.9 < 0.4 ? -0.2 : 0))));
    return { cz, k: { x0: -38, x1: 38, y0: 0, y1: 44, gora: 0.14, zas: 50 } };
  },
};
/** Blanki na wieży. */
function rzad2(x: number, y: number, z: number): D { return (a, b, c) => { const p = a - x, q = c - z, u = abs(p) > abs(q) ? q : p; return max(abs(max(abs(p), abs(q)) - 4) - 0.4, b - y - ((u + 90) % 2.2 < 1.2 ? 1.5 : 0.6), y - b); }; }
function skalaD(d: D, s: number): D { return (a, b, c) => d(a / s, b / s, c / s) * s; }
