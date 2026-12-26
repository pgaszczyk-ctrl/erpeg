// Duże cuda na mapie gry: bryły ustawione na prawdziwych obrysach i wysokościach z OSM (osm.ts), rysowane rzutem gry (rzut.ts).
import { hash, hex, szum } from '../../../src/gen/wspolne';
import { MOTYWY } from '../../../src/gen/motywy';
import { bez, dach, elipsa, graniak, hypot, kapsula, klocek, kula, obroc, okna, przesun, skalne, spoiny, suma, szum3, walec, wspolne, zlane, type D, type Mat } from '../../../src/gen/rzezbiarz';
import ClipperLib from 'clipper-lib';
import { C, bryla, budynki, dachObrysu, kat, kolo, obrys, postaw, prost, skarpa, surowe, wOsi, wOsiach, type Obiekt, type P2 } from './osm';
import type { Cz, Model } from './rzut';
const { abs, max, min, sin, cos, PI, exp, log, sqrt, floor, round } = Math;
const m = (c: string, w?: Mat['w'], k?: Mat['k'], bezTuszu = false): Mat => ({ c, w, k, bezTuszu });

/** Pudełko dookoła punktu. */
const pud = (x: number, z: number, r: number, y0: number, y1: number, rz = r): Cz['box'] => [x - r, y0, z - rz, x + r, y1, z + rz];
/** Ostrołuk: przekrój otworu o pół-szerokości w i wysokości h. */
const arka = (a: number, y: number, w: number, h: number) => { const k = h * 0.58, t = (y - k) / (h - k); return (abs(a) - (t <= 0 ? w : t >= 1 ? 0 : w * (1 - t ** 1.7) ** 0.75)) * 0.75 + (y > h ? y - h : 0); };
/** Łuk pełny. */
const arkada = (a: number, y: number, w: number, h: number) => (y < h - w ? abs(a) - w : hypot(a, y - h + w) - w);
/** Kopuła cebulasta (Tadż Mahal) i zwykła czasza. */
const cebula = (x: number, y: number, z: number, r: number): D => suma(walec(x, z, r * 0.92, y, y + r * 0.7), zlane(r * 0.4, elipsa(x, y + r * 1.15, z, r, r * 1.02, r), walec(x, z, r * 0.42, y + r * 1.6, y + r * 2.25, 0.2)));
const czasza = (x: number, y: number, z: number, r: number, h: number): D => (a, b, c) => max((hypot((a - x) / r, (b - y) / h, (c - z) / r) - 1) * min(r, h), y - b);
const zeb = (co: number, sz: number, moc: number): Mat['w'] => (x, _y, z, nx, ny, nz) => (ny < 0.5 && abs((((abs(nz) > abs(nx) ? x : z) % co) + co) % co - co / 2) < sz / 2 ? moc : 0);
const razem = (...f: Mat['w'][]): Mat['w'] => (...a) => f.reduce((s, q) => s + (q ? q(...a) : 0), 0);
const plamy = (s: number, moc: number): Mat['w'] => (x, y, z) => (szum3(x / s, y / s, z / s) - 0.5) * moc;
const blisko = (b: Obiekt, x: number, z: number, r: number) => hypot(b.cx - x, b.cz - z) < r;
/** Ruiny i mastaby: niski kamienny blok z obrysu mapy zamiast domu z oknami. */
const blok = (b: Obiekt, h: number, mat: Mat, cof = 0.8) => skarpa(b.g, 0, h, cof, mat);
/** Rzeźba z widoku „Popatrz” postawiona na mapie: szer px mapy na całą szerokość jej kadru. */
const zMotywu = (id: string, szer: number, k = 0, kolizja?: [number, number], bez_ = 0): Model => {
  const q = MOTYWY[id](); if (bez_) q.cz.splice(-bez_); const w = q.k.x1 - q.k.x0, g = (q.k.zas ?? w) * 0.6, cz = q.cz.filter((c) => !c.m.bezTuszu).map((c): Cz => ({ ...c, box: c.b ? [c.b[0] - c.b[3], max(-1, c.b[1] - c.b[3]), c.b[2] - c.b[3], c.b[0] + c.b[3], min(q.k.y1 + 2, c.b[1] + c.b[3]), c.b[2] + c.b[3]] : c.v ? [c.v[0] - c.v[2], 0, c.v[1] - c.v[2], c.v[0] + c.v[2], q.k.y1, c.v[1] + c.v[2]] : [q.k.x0, -0.5, -g, q.k.x1, q.k.y1, g] }));
  const p = szer * 2 / w; return { cz: k ? postaw(cz, 0, 0, k) : cz, ppm: p, kolizja: kolizja ?? [2 / p * 2, 10 / p * 2] };
};

export const NA_MAPIE: Record<string, () => Model> = {
  // Wieża Eiffla: nogi stoją tam, gdzie na mapie (narożniki kwadratu obróconego o 45°), tarasy na 57,6 i 115,7 m.
  eiffel: () => {
    const B = budynki('eiffel').filter((b) => b.czesc && hypot(b.cx, b.cz) < 95), S = Math.SQRT1_2;
    const lin = (T: number[][], h: number) => { let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], t = (h - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };
    const To = [[0, log(61.8)], [57.6, log(33.5)], [115.7, log(17.6)], [276, log(5.2)]], Ti = [[0, 37.6], [57.6, 19.4], [115.7, 8.2], [185, 0], [400, 0]], O = (h: number) => exp(lin(To, h)) - 1.2, I = (h: number) => lin(Ti, h) + 0.8;
    const u = (x: number, z: number) => (x + z) * S, v = (x: number, z: number) => (z - x) * S;
    const noga = (gr: number, co: number) => (x: number, y: number, z: number) => {
      const a0 = abs(u(x, z)), b0 = abs(v(x, z)), o = O(y), i = I(y), c = (o + i) / 2, hw = (o - i) / 2, a = abs(a0 - c), b = abs(b0 - c);
      if (a > hw + 4 || b > hw + 4) return max(a - hw, b - hw) * 0.8;
      const slup = max(abs(a - hw), abs(b - hw)) - gr * 1.15, p = hw * co, t = ((y / p) % 1 + 1) % 1 * p, poz = min(t, p - t) - gr * 0.55;
      const sk = (q: number) => { const w = (q + hw) / (2 * hw) * p; return min(abs(w - t), abs(p - w - t)) * 0.7 - gr * 0.6; };
      const sa = max(min(sk(b0 - c), poz), abs(a - hw) - gr * 0.42, b - hw), sb = max(min(sk(a0 - c), poz), abs(b - hw) - gr * 0.42, a - hw);
      return min(slup, sa, sb) * 0.72;
    };
    const zel = m('#a37a52', (_x, y, _z, _a, ny) => (ny > 0.6 ? 0.12 : 0) - max(0, 40 - y) * 0.001), jas = m('#b98d60', (x, y, z) => (abs((u(x, z) % 3 + 3) % 3 - 1.5) < 0.5 || abs((v(x, z) % 3 + 3) % 3 - 1.5) < 0.5 ? -0.24 : 0) + (y > 63 || y < 58.6 ? 0.1 : 0));
    const kw = (h0: number, h1: number, o: number, i: number) => (x: number, y: number, z: number) => { const q = max(abs(u(x, z)), abs(v(x, z))); return max(q - o, i - q, h0 - y, y - h1) * 0.8; };
    const luk = (x: number, y: number, z: number) => { const a0 = abs(u(x, z)), b0 = abs(v(x, z)), o = O(y), f = (a: number, b: number) => { const r = hypot(a / 40, (y - 6) / 46) * 43, k = ((Math.atan2(y - 6, a) * 24) % 2 + 2) % 2; return max(abs(b - o + 0.9) - 0.8, min(abs(r - 43) - 0.75, abs(r - 38.6) - 0.6, max(abs(r - 40.8) - 2.2, abs(k - 1) - 0.42)), 4 - y) * 0.7; }; return min(f(b0, a0), f(a0, b0)); };
    const cz: Cz[] = [
      C(noga(1.05, 1.02), zel, [-90, 3, -90, 90, 57.8, 90]), C(noga(0.85, 1.0), zel, [-51, 62, -51, 51, 116, 51]), C(noga(0.7, 1.15), zel, [-27, 119, -27, 27, 274, 27]),
      // Wyżej na mapie są chmury; sam szczyt widać tylko w widoku „Popatrz”.
      C(kw(272, 279, 8.4, 0), jas, [-12, 272, -12, 12, 279, 12]), C(suma(walec(0, 0, 4.6, 279, 290, 3), czasza(0, 290, 0, 3.4, 6), walec(0, 0, 0.9, 295, 328, 0.4)), zel, pud(0, 0, 5, 279, 328)),
      C(luk, m('#b08458'), [-88, 4, -88, 88, 53, 88]),
      C(kw(55.6, 58, 34.6, 15), zel, [-50, 55, -50, 50, 58, 50]), C(kw(58, 63.4, 35.4, 13.5), jas, [-51, 58, -51, 51, 63.4, 51]),
      C((x, y, z) => { const a = abs(u(x, z)), b = abs(v(x, z)), q = (p: number, r: number) => max(abs(p - 26) - 5.2, r - 15); return max(min(q(a, b), q(b, a)), 63 - y, y - 69) * 0.8; }, m('#8f4a34', (x, _y, z, _a, ny) => (ny < 0.5 && abs((x + z) % 2.4) < 0.9 ? -0.3 : 0)), [-46, 63, -46, 46, 69, 46]),
      C(kw(113.6, 116, 18.2, 5), zel, [-26, 113, -26, 26, 116, 26]), C(kw(116, 121, 18.9, 4), jas, [-27, 116, -27, 27, 121, 27]), C(kw(121, 126, 12.4, 3), m('#a8794e', (x, _y, z, _a, ny) => (ny < 0.5 && abs((x + z) % 2.2) < 0.8 ? -0.3 : 0)), [-18, 121, -18, 18, 126, 18]),
    ];
    // Kamienne cokoły dokładnie z obrysów mapy.
    for (const b of B.filter((q) => q.h === 4 && q.pole > 200)) cz.push(bryla(b.g, 0, 4, m('#cdbd98', (x, y, z, _a, ny) => (ny < 0.5 && (y % 1.4 < 0.28 || abs((x + z) % 3) < 0.3) ? -0.16 : 0))));
    return { cz, chmury: 158, szczyt: 200, strefa: B.map((b) => b.g[0]) };
  },

  // Giza: trzy piramidy i Sfinks to osobne bryły, każda na swoim obrysie; grobowce dookoła to kamienne mastaby.
  piramidy: () => piramida((b) => b.pole > 50000, 138.8, 146, (b) => b.cx > 320 && b.cx < 400 && b.cz < -40 && b.cz > -200 && b.pole > 1800),
  piramida2: () => piramida((b) => b.pole > 40000 && b.pole < 50000, 136, 143),
  piramida3: () => piramida((b) => b.pole > 9000 && b.pole < 11000, 62, 66, (b) => b.h === 21.2),
  mastabyE: () => mastaby((b) => b.cx > 400 && b.cx < 590 && b.cz > -290 && b.cz < 90),
  mastabyW: () => mastaby((b) => b.cx > -300 && b.cx < 45 && b.cz > -430 && b.cz < -80),
  mastabyS: () => mastaby((b) => (b.cx >= 45 && b.cx <= 400 && b.cz > -88 && b.cz < 70 && b.h !== 29.6) || (b.cx > 285 && b.cx <= 400 && b.cz >= -290 && b.cz <= -88 && b.pole < 1700)),
  sfinks: () => {
    const B = budynki('piramidy'), s = B.find((b) => blisko(b, 491, 225, 6) && !b.czesc)!, t = B.filter((b) => b !== s && blisko(b, 548, 268, 66) && b.pole > 40), k = m('#cfa964', (x, y, z) => (szum3(x / 8, y / 1.5, z / 8) - 0.5) * 0.5), tw = m('#c89f5a', (_x, y) => (floor(y / 1) & 1 ? -0.12 : 0.05));
    // Leży wzdłuż osi wschód–zachód, twarzą na wschód: 73 m długości, 20 m wysokości.
    const c = [C(skalne(zlane(4, klocek(-12, 0, 0, 24, 11, 6, 3), klocek(18, 0, -6, 18, 4.5, 2.4, 1.2), klocek(18, 0, 6, 18, 4.5, 2.4, 1.2), klocek(-30, 0, 0, 8, 8, 9, 3), kapsula(8, 6, 0, 11, 13, 0, 4.5)), 0.5, 4), k, [-40, 0, -11, 38, 15, 11]),
      C(zlane(0.8, elipsa(14.6, 15.6, 0, 4.6, 4.8, 4.6), klocek(11, 9, 0, 4, 11, 6.6, 3.4)), tw, [4, 8, -9, 20, 25, 9]), C(suma(kula(18.2, 17, -1.9, 0.8), kula(18.2, 17, 1.9, 0.8), klocek(18.3, 13.4, 0, 0.7, 0.7, 1.7)), m('#5a4224'), [16, 14, -4, 20, 21, 4])];
    return { cz: [...postaw(c, s.cx, s.cz, 0), ...t.map((b) => blok(b, 6, m('#c9a566', spoiny(3, 1.6)), 0.4))], strefa: [s, ...t].map((b) => b.g[0]) };
  },
  tajmahal: () => {
    const B = budynki('tajmahal', 78), plat = B.find((b) => b.czesc && b.h === 5)!, kor = B.find((b) => b.h === 30)!, X = kor.cx, Z = kor.cz, k = kat(plat.g), mar = m('#f4efe8', razem((x, _y, z, nx, ny, nz) => (ny < 0.4 && abs((((abs(nz) > abs(nx) ? x : z) + 300) % 9) - 4.5) < 0.22 ? -0.12 : 0), plamy(12, 0.08))), c: Cz[] = [];
    const korp: D = (() => { const f = obrys(kor.g.map((r) => r.map(([x, z]) => [x - X, z - Z] as P2))); return (x, y, z) => { let d = max(f(x, z), y - 30, 5 - y); const A = [[x, z], [z, x]]; for (const [a, b] of A) { const g = 23 - abs(b); d = max(d, -max(arka(a, y - 5, 6.4, 23), g)); for (const s of [-19.5, 19.5]) d = max(d, -max(min(arka(a - s, y - 5, 3, 9.5), arka(a - s, y - 17, 3, 9.5)), 25.4 - abs(b))); } return d; }; })();
    c.push(C(korp, mar, [-29, 5, -29, 29, 30, 29]));
    for (const q of [0, PI / 2, PI, -PI / 2]) c.push(...postaw([C((x, y, z) => max(abs(x) - 10.5, abs(z - 27.6) - 1.3, 5 - y, y - 34, -max(arka(x, y - 5, 6.4, 23), -9)), mar, [-11, 5, 26, 11, 34, 29]), C((x, y, z) => max(arka(x, y - 5, 6.4, 23), abs(z - 22.6) - 0.6), m('#cfc6c4', (x, y) => (arka(x, y - 5, 2.4, 9) < 0 ? -0.5 : 0)), [-7, 5, 21, 7, 28, 24])], 0, 0, q));
    c.push(C(walec(0, 0, 15.6, 30, 36), m('#ece6de', zeb(3, 0.7, -0.14)), pud(0, 0, 16, 30, 36)), C(cebula(0, 34.5, 0, 14.8), mar, pud(0, 0, 16, 34, 69)), C(suma(walec(0, 0, 0.4, 66, 74, 0.1), kula(0, 69, 0, 0.9)), m('#d6a93c'), pud(0, 0, 1, 66, 74)));
    for (const x of [-17.5, 17.5]) for (const z of [-17.5, 17.5]) c.push(C(suma(bez(graniak(x, z, 5.2, 30, 36, 8, PI / 8), (a, y, b) => { const t = Math.atan2(b - z, a - x), u = (t / (PI / 4) - round(t / (PI / 4))) * 4; return max(arka(u, y - 30, 1.2, 4.8), 2 - hypot(a - x, b - z)); }), cebula(x, 35.6, z, 4.7)), mar, pud(x, z, 6, 30, 47)));
    const w: Cz[] = postaw(c, X, Z, k);
    for (const b of B.filter((q) => q.czesc && q.h === 41)) w.push(C(suma(walec(b.cx, b.cz, 2.8, 5, 37, 2.1), ...[14, 23, 32, 36.6].map((y) => walec(b.cx, b.cz, 3.7, y, y + 1)), walec(b.cx, b.cz, 2.1, 37, 41), czasza(b.cx, 41, b.cz, 2.7, 3.2), walec(b.cx, b.cz, 0.3, 44, 47, 0.05)), mar, pud(b.cx, b.cz, 4, 5, 47)));
    w.push(bryla(plat.g, 0, 5, wOsi(m('#ebe4db', razem((x, y, z, nx, ny, nz) => (ny < 0.5 ? (arka((((abs(nz) > abs(nx) ? x : z) + 300) % 7) - 3.5, y, 2.2, 4.2) < 0 ? -0.12 : 0) : (floor(x / 3) + floor(z / 3)) & 1 ? -0.07 : 0.02))), k)));
    return { cz: w, strefa: [plat.g[0]] };
  },
  opera: () => {
    const B = budynki('opera', 150), pod = B.find((b) => b.h === 17 && b.pole > 9000) ?? B.find((b) => b.h === 17)!, bok = B.find((b) => blisko(b, -66, 36, 8)), c: Cz[] = [], k0 = kat(pod.g), Y = 11;
    const bia = m('#f7f3e9', (x, y, z, _a, ny) => (abs(((hypot(x, y * 1.3, z) % 3.4) + 3.4) % 3.4 - 1.7) < 0.16 ? -0.1 : 0) + ny * 0.05), szk = m('#6f4f45', (x, y, z) => (abs(((x + z) % 2.6 + 2.6) % 2.6 - 1.3) < 0.25 || abs((y % 3.4 + 3.4) % 3.4 - 1.7) < 0.2 ? 0.26 : -0.12));
    // Żagiel z dwóch kul, jak w prawdziwym projekcie: grzbiet to łuk od tyłu (0) do wysuniętego czubka (−L, H), stopy cofnięte.
    const zagiel = (L: number, H: number, hw: number): Cz[] => {
      const ro = hypot(L, H) * 0.7, d = hypot(L, H) / 2, e = sqrt(ro * ro - d * d), mx = -L / 2, my = H / 2, zc = mx - H / (2 * d) * e, Yc = my - L / (2 * d) * e, qq = ro * ro - Yc * Yc - (-L * 0.42 - zc) ** 2, cc = max(2, (qq - hw * hw) / (2 * hw)), R = sqrt(ro * ro + cc * cc);
      const kl = (o: number): D => (x, y, z) => max(hypot(x - cc, y - Yc, z - zc), hypot(x + cc, y - Yc, z - zc)) - R + o, przod = (o: number): D => (_x, y, z) => { const t = max(0, y) / H, g = -L * (0.42 + 0.58 * t); return (g - z + o) * 0.8; };
      const box: Cz['box'] = [-hw - 1, 0, -L - 1, hw + 1, H + 1, 3];
      return [C(max3(kl(0), (x, y, z) => -kl(1.3)(x, y, z), przod(0), (_x, y) => -y), bia, box), C(max3(kl(1.2), przod(4.5), (_x, y) => -y), szk, box)];
    };
    const hala = (x: number, z: number, k: number, s: number) => { for (const [o, L, H, hw, odw] of [[-6, 44, 30, 24, 0], [20, 50, 42, 27, 0], [46, 48, 50, 25, 0], [40, 36, 32, 21, 1]] as const) c.push(...postaw(postaw(zagiel(L * s, H * s, hw * s), 0, o * s, odw ? PI : 0), x, z, k, Y)); };
    hala(-29, 0, 0.03, 1); hala(23, 6, 0.4, 0.8);
    c.push(...postaw(postaw(zagiel(20, 13, 11), 0, 0, 0), -57, 84, 0.24, Y - 3), ...postaw(postaw(zagiel(21, 15, 11), 0, 0, PI), -58, 82, 0.24, Y - 3));
    c.push(bryla(pod.g, 0, Y, wOsi(m('#c49a84', (x, y, z, nx, ny, nz) => (ny > 0.6 ? (abs((x % 6 + 6) % 6 - 3) < 0.14 ? -0.08 : 0.05) : abs((((abs(nz) > abs(nx) ? x : z) % 2.4) + 2.4) % 2.4 - 1.2) < 0.2 || abs(y - 7.6) < 0.4 ? -0.18 : 0)), k0)));
    // Wielkie schody od południa.
    if (bok) c.push(bryla(bok.g, 0, 4, m('#b78f7b')));
    return { cz: c, strefa: [pod.g[0], ...(bok ? [bok.g[0]] : [])] };
  },
  koloseum: () => {
    const B = budynki('koloseum', 60), g = (h: number) => B.filter((b) => b.czesc && b.h === h && b.pole > 400).sort((a, b) => b.pole - a.pole)[0], zew = g(48.5), caly = B.filter((b) => !b.h && b.pole > 15000).sort((a, b) => b.pole - a.pole)[0], c: Cz[] = [], K = '#d6b98c';
    const O = wOsiach(caly.g, 0.33), kx = O.x, kz = O.z, tr = m(K, razem(plamy(5, 0.34), (_x, y, _z, _a, ny) => (ny < 0.4 && [10.6, 21.6, 32.8, 47].some((q) => abs(y - q) < 0.55) ? 0.14 : 0)));
    // Kąt na elipsie w równych odstępach: 80 arkad jak w oryginale.
    const T: number[] = [0]; for (let i = 1; i <= 720; i++) { const a = (i - 0.5) / 360 * PI; T.push(T[i - 1] + hypot(O.a * sin(a), O.b * cos(a)) * PI / 360); } const obw = T[720];
    const arc = (x: number, z: number) => { const u = (x - kx) * cos(O.k) + (z - kz) * sin(O.k), v = (z - kz) * cos(O.k) - (x - kx) * sin(O.k); let a = Math.atan2(v / O.b, u / O.a) / PI * 360; if (a < 0) a += 720; const i = min(719, floor(a)); return (T[i] + (T[i + 1] - T[i]) * (a - i)) / obw * 80; };
    const mur = (b: Obiekt, y1: number, pi: number[][], okna_: boolean): Cz => { const f = obrys(b.g), q = 5.2; return { d: (x, y, z) => { const e = f(x, z); let d = max(e, -y, y - y1); if (d > 3 || e < -5.5) return d; const t = arc(x, z), a = (t - round(t)) * (obw / 80); for (const [p, h] of pi) if (y > p - 1 && y < p + h + 1) d = max(d, -max(arkada(a, y - p, 2.15, h), p - y, -4.2 - e)); if (okna_ && y > 36) d = max(d, -max(abs(((t * 0.5 - round(t * 0.5)) * obw / 40)) - 0.8, abs(y - 40.5) - 1.3, -2.4 - e)); return min(d, q); }, m: { ...tr, w: razem(tr.w, (x, y, z) => (f(x, z) < -0.7 && f(x, z) > -5 && y < 43 ? -0.42 : 0)) }, box: [b.cx - b.szer / 2, 0, b.cz - b.gl / 2, b.cx + b.szer / 2, y1, b.cz + b.gl / 2] }; };
    c.push(mur(zew, 48.5, [[1, 7.6], [12.2, 7.4], [23.4, 7.2]], true)); for (const b of B.filter((q) => q.h === 48.5 && q !== zew && q.pole > 100)) c.push(mur(b, 47, [[1, 7.6], [12.2, 7.4], [23.4, 7.2]], true));
    // Korpus: widownia opada ku arenie.
    const f = obrys(caly.g.slice(0, 1)), brz = (x: number, z: number) => szum(arc(x, z) * 0.55 + 40, 7.5), wid: D = (x, y, z) => { const e = -f(x, z), t = (e - 5) / 42, top = e < 5 ? 31 - max(0, 0.5 - brz(x, z)) * 26 : min(28 - max(0, 0.5 - brz(x, z)) * 24, 30 - t * 26); return max(-e, (y - max(2.4, top)) * 0.7, -y, e - 50); };
    c.push(C((x, y, z) => { let d = wid(x, y, z); const e = f(x, z); if (d < 3 && e > -5) { const t = arc(x, z), a = (t - round(t)) * (obw / 80); for (const [p, h] of [[1, 7.6], [12.2, 7.4]]) d = max(d, -max(arkada(a, y - p, 2.15, h), p - y, -4.2 - e)); } return d; }, m(K, razem(plamy(4, 0.4), (x, y, z, _a, ny) => { const e = -f(x, z); if (e > 0.7 && e < 5 && y < 21) return -0.42; if (e < 6) return 0; const t = arc(x, z); return (abs((e % 2.6) - 1.3) < 0.5 ? -0.2 : 0.02) + (abs((t * 0.5 % 1) - 0.5) < 0.06 ? -0.22 : 0) - (ny < 0.4 ? 0.1 : 0); })), [caly.cx - caly.szer / 2, 0, caly.cz - caly.gl / 2, caly.cx + caly.szer / 2, 32, caly.cz + caly.gl / 2]));
    // Arena: podłoga i odsłonięte podziemia.
    const u = (x: number, z: number) => (x - kx) * cos(O.k) + (z - kz) * sin(O.k), v = (x: number, z: number) => (z - kz) * cos(O.k) - (x - kx) * sin(O.k), aren = (x: number, z: number) => (hypot(u(x, z) / (O.a - 48), v(x, z) / (O.b - 48)) - 1) * 26;
    c.push(C((x, y, z) => max(aren(x, z), -y, y - (u(x, z) > 18 ? 2.2 : 0.4)), m('#d9bd86'), pud(kx, kz, 50, 0, 2.4)), C((x, y, z) => max(aren(x, z) + 1.5, -y, y - 2, u(x, z) - 17, min(abs((v(x, z) % 5 + 5) % 5 - 2.5) - 0.7, abs((u(x, z) % 13 + 13) % 13 - 6.5) - 0.6)), m('#b2926a'), pud(kx, kz, 50, 0, 2)));
    return { cz: c, strefa: [caly.g[0], zew.g[0]], kolizja: [2.6, 4] };
  },
  akropol: () => {
    const B = budynki('akropol', 60), P = B.filter((b) => b.pole > 1500 && b.pole < 3200 && blisko(b, -2, 3, 14)).sort((a, b) => b.pole - a.pole)[0], O = wOsiach(P.g), dl = max(O.a, O.b), kr = min(O.a, O.b), k = O.a >= O.b ? O.k : O.k + PI / 2, mr = m('#e6d6b4', razem(plamy(3, 0.26), (_x, y, _z, _a, ny) => (ny < 0.4 && y > 13.4 && y < 14.9 ? -0.1 : 0))), c: Cz[] = [];
    for (let i = 0; i < 3; i++) c.push(C(klocek(0, i * 0.6, 0, dl - i * 0.7, 0.6, kr - i * 0.7), m('#d9c8a4', spoiny(2.4, 0.6, 0.1, 0.12)), [-dl, i * 0.6, -kr, dl, (i + 1) * 0.6, kr]));
    const X = dl - 2.9, Zk = kr - 2.9, kol = (x: number, z: number, h: number) => c.push(C(suma(walec(x, z, 0.98, 1.8, 1.8 + h, 0.78), ...(h > 10 ? [walec(x, z, 0.85, 11.6, 12.2, 1.25), klocek(x, 12.1, z, 1.2, 0.5, 1.2)] : [])), m('#ead9b6', (a, _y, b) => (sin(Math.atan2(b - z, a - x) * 14) > 0.3 ? -0.12 : 0.03)), pud(x, z, 1.4, 1.8, 13)));
    for (let i = 0; i < 17; i++) for (const s of [-1, 1]) kol(-X + i * X / 8, s * Zk, s > 0 && (i === 9 || i === 10) ? 5.5 : 10.4); for (let i = 1; i < 7; i++) for (const s of [-1, 1]) kol(s * X, -Zk + i * Zk * 2 / 7, 10.4);
    // Belkowanie z wyrwą po wybuchu, resztki przyczółków i ściany celli.
    c.push(C((x, y, z) => { const a = abs(x) - X - 1.1, b = abs(z) - Zk - 1.1, w = max(a, b), i = max(abs(x) - X + 1.1, abs(z) - Zk + 1.1), dz = z > 0 ? abs(x - 7) - 9 - szum(y + 9, 3) * 3 : abs(x - 4) - 5; return max(w, -i, 12.6 - y, y - 15.6, -dz); }, m('#e2d0ac', (x, y, z, nx, _n, nz) => (y > 14 && y < 15.3 && (((abs(nz) > abs(nx) ? x : z) * 0.93 + 200) % 2) < 0.9 ? -0.16 : 0)), [-dl, 12.6, -kr, dl, 15.6, kr]));
    for (const s of [-1, 1]) c.push(C((x, y, z) => max(abs(x - s * X) - 1, 15.6 - y, y - 15.6 - (kr - 1.8 - abs(z)) * 0.24 + (s > 0 ? max(0, 5 - abs(z)) * 0.7 : 0)), mr, [s * X - 1.1, 15.6, -kr, s * X + 1.1, 20, kr]));
    c.push(C((x, y, z) => { const q = max(abs(abs(z) - 9.6) - 0.6, abs(x) - 24), e = max(abs(abs(x) - 24) - 0.6, abs(z) - 9.6), h = 3 + szum(x / 6 + 40, z / 6 + 9) * 9; return max(min(q, e), 1.8 - y, (y - 1.8 - h) * 0.6); }, m('#dcc9a2', spoiny(2, 1.1)), [-25, 1.8, -11, 25, 13, 11]));
    return { cz: postaw(c, O.x, O.z, k), strefa: B.filter((b) => blisko(b, P.cx, P.cz, 34)).map((b) => b.g[0]), kolizja: [1.2, 6] };
  },
  tikal: () => {
    const B = budynki('tikal', 135), a = B.find((b) => b.h === 47)!, d = B.find((b) => b.h === 38)!, kam = m('#b7b2a2', razem(plamy(3, 0.4), spoiny(2.6, 1.4, 0.08, 0.1)), (x, y, z, _a, ny) => (ny > 0.5 && szum3(x / 5, y, z / 5) > 0.55 ? hex('#8c9a68') : 0));
    // Świątynia I i II patrzą na siebie przez plac; schody od strony placu.
    const sw = (n: number, hs: number, H: number, a0: number, b0: number): Cz[] => { const q: Cz[] = []; for (let i = 0; i < n; i++) { const t = 1 - i / n * 0.66, h = hs / n; q.push(C((x, y, z) => { const w = (y - i * h) * 0.18; return max(abs(x) - a0 * t + w, abs(z) - b0 * t + w, i * h - y, y - (i + 1) * h) * 0.95; }, kam, [-a0 * t, i * h, -b0 * t, a0 * t, (i + 1) * h, b0 * t])); }
      const xs = a0 * 0.36; q.push(C((x, y, z) => { const u = x + a0 + 4.5; return max(abs(z) - 4.4, -y, y - hs, (y - (u / (a0 + 3 - xs)) * hs) * 0.6, x + xs - 2); }, m('#c9c4b2', (_x, y) => (((y / 1.1) % 1 + 1) % 1 < 0.35 ? -0.24 : 0.05)), [-a0 - 4.6, 0, -4.6, -xs + 2.2, hs, 4.6]));
      const hh = (H - hs) * 0.42; q.push(C(bez(klocek(0, hs, 0, a0 * 0.27, hh, b0 * 0.3, 0.3), klocek(-a0 * 0.27, hs, 0, 2, hh * 0.62, 1.3)), kam, pud(0, 0, b0 * 0.31, hs, hs + hh)), C(klocek(a0 * 0.06, hs + hh, 0, a0 * 0.12, H - hs - hh, b0 * 0.22, 0.5), m('#a9a494', razem(plamy(2, 0.5), zeb(2.4, 0.7, -0.16))), pud(0, 0, b0 * 0.3, hs + hh, H))); return q; };
    const Oa = wOsiach(a.g), Od = wOsiach(d.g), r = B.filter((b) => b !== a && b !== d && b.pole > 60);
    return { cz: [...postaw(sw(9, 30, 47, Oa.a, Oa.b), Oa.x, Oa.z, Oa.k), ...postaw(sw(3, 20, 38, Od.a, Od.b), Od.x, Od.z, Od.k + PI), ...r.map((b, i) => blok(b, 4 + hash(i, 3) * 4, kam, 2.2))], strefa: [a, d, ...r].map((b) => b.g[0]) };
  },
  chichenitza: () => {
    // Kwadrat i kąt z mapy; dziewięć stopni, cztery ciągi schodów po 91 stopni, świątynia na górze.
    const B = budynki('chichenitza', 60).filter((b) => b.czesc || b.pole > 1500), b0 = B.filter((b) => b.g[0].length < 9 && abs(b.szer - b.gl) < 8).sort((a, b) => b.pole - a.pole)[0], O = wOsiach(b0.g), A = 27.6, n = 9, hs = 24, h = hs / n, wap = m('#cfc6ae', razem(plamy(3, 0.26), (x, y, z, nx, ny, nz) => { const u = (((abs(nz) > abs(nx) ? x : z) % 4.6) + 4.6) % 4.6, v = ((y % h) + h) % h; return ny < 0.5 && u > 0.7 && v > h * 0.34 && v < h * 0.8 ? -0.13 : 0; })), c: Cz[] = [];
    for (let i = 0; i < n; i++) { const a = A * (1 - i / n * 0.68); c.push(C((x, y, z) => (max(abs(x), abs(z)) - a + (y - i * h) * 0.32) * 0.95 > max(i * h - y, y - (i + 1) * h) ? (max(abs(x), abs(z)) - a + (y - i * h) * 0.32) * 0.95 : max(i * h - y, y - (i + 1) * h), wap, [-a, i * h, -a, a, (i + 1) * h, a])); }
    const sch: Cz[] = [C((x, y, z) => { const t = (A + 4.2 - z) / 24.6; return max(abs(x) - 4.2, -y, y - hs, (y - t * hs) * 0.68, 7 - z); }, m('#ddd4bc', (_x, y) => (((y / 0.95) % 1 + 1) % 1 < 0.36 ? -0.26 : 0.05)), [-4.3, 0, 7, 4.3, hs, A + 4.4]), ...[-1, 1].map((q) => C((x, y, z) => { const t = (A + 4.2 - z) / 24.6; return max(abs(x - q * 4.9) - 0.75, -y, y - hs - 0.8, (y - t * hs - 1) * 0.68, 7 - z); }, m('#e3dac2'), [q * 4.9 - 0.8, 0, 7, q * 4.9 + 0.8, hs + 0.8, A + 5.4]))];
    sch.push(...[-1, 1].map((q) => C(zlane(0.5, klocek(q * 4.9, 0, A + 5.2, 1.2, 2.2, 1.8, 0.4), kula(q * 4.9, 1.8, A + 7, 1.2)), m('#d9d0b8'), pud(q * 4.9, A + 5.6, 3, 0, 3.4))));
    for (let i = 0; i < 4; i++) c.push(...postaw(sch.slice(0, i === 2 ? 5 : 3), 0, 0, i * PI / 2));
    c.push(C(bez(klocek(0, hs, 0, 6.8, 5.4, 6.8), ...[-1, 1].map((q) => klocek(0, hs - 0.1, q * 6.8, 1.1, 3.8, 2)), klocek(6.8, hs - 0.1, 0, 2, 3.8, 1.1), klocek(-6.8, hs - 0.1, 0, 2, 3.8, 1.1)), wap, pud(0, 0, 7, hs, hs + 5.5)), C(klocek(0, hs + 5, 0, 7.3, 1.6, 7.3), m('#dcd3bb', zeb(1.8, 0.5, -0.18)), pud(0, 0, 7.6, hs + 5, hs + 7)));
    return { cz: postaw(c, O.x, O.z, O.k), strefa: [b0, ...B].map((b) => b.g[0]) };
  },
  angkor: () => {
    const B = budynki('angkor', 150), k = kat(B.find((b) => b.pole > 30000)!.g), pia = wOsi(m('#a8977c', razem(plamy(4, 0.34), (x, y, z, nx, ny, nz) => (ny < 0.4 && (y % 4) < 3 && abs((((abs(nz) > abs(nx) ? x : z) + 400) % 2.8) - 1.4) < 0.55 ? -0.3 : 0))), k), da = wOsi(m('#8d8171', razem(plamy(3, 0.3), (x, y, z) => (((y + 9) % 1.1) < 0.4 ? -0.18 : 0.02))), k), c: Cz[] = [];
    for (const b of B) { if (b.promien > 4 && b.szer / b.gl < 1.4 && b.gl / b.szer < 1.4 && b.m > 20 && b.h > 31 && b.szer < 24) continue; const h = b.h || 4; if (b.czesc && !b.m && h === 10) b.m = 4; if (b.czesc && h - b.m >= 5 && min(b.szer, b.gl) < 14) c.push(bryla(b.g, max(0, b.m - 1), b.m + 2.4, pia), dachObrysu(b.g, b.m + 2.4, 1.5, h - b.m - 1.6, da, 0.4)); else c.push(bryla(b.g, b.czesc ? b.m : 0, h, pia)); }
    // Pięć wież jak pąki lotosu.
    const wieza = (x: number, z: number, R: number, y0: number, y1: number) => c.push(C((a, y, b) => { const t = max(0, min(1, (y - y0) / (y1 - y0))), n = 9, s = floor(t * n) / n, r = R * (1 - s ** 2.1) ** 0.62 * (1 + 0.05 * (1 - (t * n % 1))), e = max(abs(a - x), abs(b - z)) * 0.6 + hypot(a - x, b - z) * 0.44; return max(e - max(0.4, r), y0 - y, y - y1) * 0.8; }, m('#9a8b74', razem(plamy(1.6, 0.4), (_a, y) => ((((y - y0) / (y1 - y0) * 9) % 1) < 0.22 ? -0.24 : 0.05))), pud(x, z, R + 1, y0, y1)));
    wieza(-6, 2, 10, 23, 65); for (const [x, z] of [[-32, -24.5], [18.5, -24.5], [-32, 26.5], [18.5, 26.5]]) wieza(x, z, 7, 23, 46);
    return { cz: c, strefa: B.map((b) => b.g[0]) };
  },
  hagiasophia: () => {
    const B = budynki('hagiasophia', 84), gl = B.find((b) => b.czesc && b.h === 25 && b.pole > 5000)!, k = kat(gl.g), sc = wOsi(m('#cf9c80', razem(plamy(6, 0.2), okna(5.5, 7, 0.32, 0.42, 0.5))), k), ol = m('#8d96a0', plamy(3, 0.14)), c: Cz[] = [];
    const min_ = B.filter((b) => b.czesc && b.h === 52 || b.czesc && b.h === 52), wm = B.filter((b) => b.czesc && b.pole < 60 && (b.h === 31 || b.h === 21) && b.szer < 11);
    for (const b of B) {
      if (b.h >= 46 || wm.includes(b) || !b.czesc && b.pole > 9000) continue;
      const kol = b.g[0].length > 14 && abs(b.szer - b.gl) < 3, h = b.h || (kol ? 12 : 17);
      if (kol && b.m > 20 && b.szer > 30) { if (b.h < 45) c.push(C(czasza(b.cx, 25, b.cz, 16.6, 14.5), ol, pud(b.cx, b.cz, 17, 24, 40))); continue; }
      c.push(bryla(b.g, b.m && b.m < 24 ? 0 : b.m, h - (kol ? 3 : 0), sc)); if (kol) c.push(C(czasza(b.cx, h - 3, b.cz, b.szer / 2, b.szer * 0.36), ol, pud(b.cx, b.cz, b.szer / 2, h - 3, h + b.szer * 0.36))); else c.push(bryla(b.g, h, h + 0.7, ol, 0.5));
    }
    const X = 8, Z = 0; c.push(C(walec(X, Z, 17.6, 40, 45.5), m('#c79a80', (a, y, b) => (abs(((Math.atan2(b - Z, a - X) / PI * 20) % 1 + 1) % 1 - 0.5) < 0.24 && y > 41 && y < 44.6 ? -0.5 : 0)), pud(X, Z, 18, 40, 45.5)), C(czasza(X, 45, Z, 17, 12), m('#8d96a0', (a, _y, b) => (abs(((Math.atan2(b - Z, a - X) / PI * 20) % 1 + 1) % 1 - 0.5) < 0.07 ? -0.18 : 0)), pud(X, Z, 17, 45, 57)), C(suma(walec(X, Z, 0.35, 56, 61, 0.1), kula(X, 58, Z, 0.8)), m('#d6a93c'), pud(X, Z, 1, 56, 61)));
    for (const b of wm) { const ceg = b.h === 21, x = b.cx, z = b.cz, q = m(ceg ? '#a9553c' : '#e4dccb', plamy(3, 0.16)); c.push(bryla(b.g, 0, b.h, q), C(suma(graniak(x, z, 3.3, b.h, 50, 12, 0, 2.7), walec(x, z, 3.9, 48.5, 50), walec(x, z, 2.2, 50, 56)), q, pud(x, z, 4, b.h, 56)), C(walec(x, z, 2.9, 56, 71, 0.1), ol, pud(x, z, 3, 56, 71))); }
    void min_; return { cz: c, strefa: B.map((b) => b.g[0]) };
  },
  teotihuacan: () => {
    const B = budynki('teotihuacan', 150), T = B.filter((b) => b.czesc && b.h > 15), P = T.flatMap((b) => b.g[0]), O = wOsiach([P], kat(T.sort((a, b) => b.pole - a.pole)[0].g)), kam = m('#a98a68', razem(plamy(4, 0.4), (x, y, z) => (szum(x * 0.9 + 300, y * 1.6 + z * 0.9 + 300) > 0.72 ? 0.12 : 0))), c: Cz[] = [], A = O.a;
    for (const [a, b, y0, y1] of [[A, A * 0.75, 0, 16.2], [A * 0.69, A * 0.5, 16.2, 32.5], [A * 0.44, A * 0.3, 32.5, 48.7], [A * 0.26, A * 0.18, 48.7, 61], [A * 0.13, A * 0.11, 61, 64.5]]) { const s = (a - b) / (y1 - y0), n = 1 / sqrt(1 + s * s); c.push(C((x, y, z) => max((max(abs(x), abs(z)) - a + (y - y0) * s) * n, y0 - y, y - y1), kam, [-a, y0, -a, a, y1, a])); }
    // Schody od zachodu, ku Alei Zmarłych.
    c.push(C((x, y, z) => { const u = (x + A + 5) / (A * 0.84); return max(abs(z) - 9 - (y < 16 ? 7 : 0), -y, (y - min(61.2, u * 61)) * 0.72, x + A * 0.14); }, m('#c2a27c', (_x, y) => (((y / 1.3) % 1 + 1) % 1 < 0.36 ? -0.26 : 0.05)), [-A - 6, 0, -17, -A * 0.14, 61.5, 17]));
    const r = B.filter((b) => !T.includes(b) && b.pole > 20 && b.pole < 40000);
    return { cz: [...postaw(c, O.x, O.z, O.k), ...r.map((b) => blok(b, b.h || 4, kam, 0.8))], strefa: [prost(O.x, O.z, A, A, O.k), ...r.map((b) => b.g[0])] };
  },
  sagrada: () => {
    const B = budynki('sagrada', 78), kor = B.find((b) => b.pole > 5000)!, c: Cz[] = [], k = PI / 4, pias = m('#c8a77c', razem(plamy(3, 0.36), (x, y, z) => (abs((((x + z) * 0.707) % 5 + 5) % 5 - 2.5) < 0.6 && (y % 11) > 3 && (y % 11) < 9 ? -0.34 : 0)));
    c.push(bryla(kor.g, 0, 24, pias), bryla(kor.g, 24, 26, m('#b7946a', zeb(2.2, 0.8, -0.2)), -0.6), bryla(kor.g, 26, 44, pias, -11), dachObrysu(kor.g.map((r) => r), 44, 0.9, 9, m('#a58a6c', plamy(2, 0.3)), -11.5));
    // Wieże: wrzecionowate, dziurkowane, z barwnym zwieńczeniem – każda w swoim punkcie z mapy.
    const w = (x: number, z: number, R: number, y0: number, H: number, barwa: string, okien = 12) => { c.push(C((a, y, b) => { const t = max(0, min(1, (y - y0) / (H - y0))); return max(hypot(a - x, b - z) - R * (1 - t ** 2.2) ** 0.8 - 0.35, y0 - y, y - H) * 0.8; }, m('#bd9a70', (a, y, b) => { const q = ((Math.atan2(b - z, a - x) / PI * okien / 2) % 1 + 1) % 1; return abs(q - 0.5) < 0.24 && ((y % 4.2) + 4.2) % 4.2 < 2.5 && y > y0 + 8 ? -0.42 : (szum3(a, y, b) - 0.5) * 0.2; }), pud(x, z, R + 0.6, y0, H)), C(suma(kula(x, H - 1, z, 1.5), kapsula(x, H, z, x, H + 5, z, 0.7, 0.4), klocek(x, H + 3, z, 2.1, 1, 0.6), klocek(x, H + 3, z, 0.6, 1, 2.1)), m(barwa), pud(x, z, 2.4, H - 3, H + 6))); };
    for (const b of B.filter((q) => q.czesc && q.h > 95 && q.h < 113 && q.szer < 9.5)) w(b.cx, b.cz, b.szer / 2 + 0.4, 0, b.h, '#d8563c');
    for (const b of B.filter((q) => q.czesc && q.h === 125)) w(b.cx, b.cz, b.szer / 2 + 1.4, 30, 130, '#e9d27a', 10);
    const ma = B.find((q) => q.h === 123)!; w(ma.cx, ma.cz, 9, 20, 134, '#f2f2ea', 16);
    w(0, 4.5, 11.5, 40, 172, '#e8f0f4', 16);
    // Trzy portale: szczyty nad fasadami Narodzenia (pn.-wsch.) i Męki (pd.-zach.).
    for (const [x, z, q] of [[23, -20, PI / 4], [-26, 30, PI / 4 + PI]] as const) c.push(...postaw([C((a, y, b) => max(abs(b) - 3.4, -y, (abs(a) - 19 * (1 - y / 62) - (szum(y / 3 + 40, a / 3 + 40) - 0.5) * 2) * 0.8, -max(arka(a, y, 4, 24), -9), -max(arka(abs(a) - 11, y, 2.4, 15), -9)), m('#b58f62', plamy(1.6, 0.5)), [-20, 0, -4, 20, 62, 4])], x, z, q));
    for (const b of B.filter((q) => q !== kor && q.pole > 60 && (!q.h || q.h < 31) && !blisko(q, 0, 4, 8))) c.push(blok(b, b.h || 9, pias, 0.3));
    void k; return { cz: c, chmury: 142, szczyt: 172, strefa: [kor.g[0], ...B.filter((q) => q !== kor && q.pole > 60).map((b) => b.g[0])] };
  },
  neuschwanstein: () => {
    const B = budynki('neuschwanstein', 98).filter((b) => b.h && b.pole < 1150), k = kat(B.find((b) => b.h === 45 && b.pole > 400)!.g), wap = wOsi(m('#e9e4d8', razem(plamy(5, 0.12), okna(3.6, 4.6, 0.36, 0.5, 0.55))), k), lup = wOsi(m('#5f7388', (_x, y) => (((y % 1.3) + 1.3) % 1.3 < 0.4 ? -0.14 : 0.03)), k), cz_ = wOsi(m('#b4614a', razem(plamy(3, 0.14), okna(3.6, 4.6, 0.34, 0.5, 0.5))), k), c: Cz[] = [];
    for (const b of B) {
      const okr = b.g[0].length > 9 && abs(b.szer - b.gl) < 3 && b.szer < 13, brama = blisko(b, 36, -13, 16) && b.pole < 130;
      if (b.h === 6) { c.push(bryla(b.g, 0, 3, m('#cfc5b0', spoiny(3, 1.4)))); continue; }
      if (okr) { const r = b.szer / 2 + 0.2, y0 = b.m, h = b.h; c.push(C(suma(walec(b.cx, b.cz, r, y0, h), walec(b.cx, b.cz, r * 1.02, h - 3, h - 1.4, r * 1.2), walec(b.cx, b.cz, r * 1.2, h - 1.4, h + 0.6)), wap, pud(b.cx, b.cz, r * 1.3, y0, h + 0.6)), C(walec(b.cx, b.cz, r * 1.3, h + 0.6, h + 0.6 + r * 3.6, 0.05), lup, pud(b.cx, b.cz, r * 1.4, h + 0.6, h + 1 + r * 3.6))); continue; }
      const wys = b.h - (b.pole > 300 ? 9 : 0); c.push(bryla(b.g, b.m, wys, brama ? cz_ : wap), dachObrysu(b.g, wys, 1.7, b.pole > 300 ? 14 : 9, lup, 0.6));
    }
    return { cz: c, strefa: budynki('neuschwanstein', 98).filter((b) => b.h).map((b) => b.g[0]) };
  },
  montsaintmichel: () => {
    // Opactwo na skale; miasteczko u stóp zostaje zwykłymi domami z mapy.
    const B = budynki('montsaintmichel', 75), ab = B.filter((b) => hypot((b.cx + 8) / 1.35, b.cz - 1) < 40), kos = B.find((b) => b.h === 78.5)!, k = kat([budynki('montsaintmichel', 75).find((b) => b.h === 24)!.g[0]]), gr = wOsi(m('#b5aa96', razem(plamy(4, 0.26), okna(4.4, 7.5, 0.26, 0.6, 0.45))), k), dak = wOsi(m('#5c6674', (_x, y) => (((y % 1.4) + 1.4) % 1.4 < 0.4 ? -0.12 : 0.02)), k), c: Cz[] = [], Y = 34;
    const X = -8, Z = 2; c.push(C(skalne((x, y, z) => { const r = hypot((x - X) / 60, (z - Z) / 44), h = Y * min(1, max(0, (1 - r) * 2.6)) ** 0.8; return max((y - h) * 0.5, -y, (r - 1) * 44); }, 1.6, 7), m('#8b8274', plamy(3, 0.4), (x, y, z, _a, ny) => (ny > 0.45 && szum3(x / 9, y / 9, z / 9) > 0.44 ? hex('#6f8f4e') : 0)), [X - 62, 0, Z - 46, X + 62, Y + 3, Z + 46]));
    for (const b of ab) { if (b === kos || b.pole < 60) continue; const h = b.h ? Y + b.h * 0.62 : Y + 16; if (b.h === 2.5) { c.push(bryla(b.g, 8, Y + 2.5, gr)); continue; } if (b.h === 53 || b.h === 38) continue; c.push(bryla(b.g, 6, h, gr), dachObrysu(b.g, h, 1.1, 8, dak, 0.4)); }
    c.push(bryla(kos.g, 10, Y + 20, gr), dachObrysu(kos.g, Y + 20, 1.5, 11, dak, 0.3));
    // Miasteczko i mury u stóp opactwa: tylko w widoku.
    c.push({ widok: true, ...C(skalne((x, y, z) => { const r = hypot((x - 8) / 108, (z - 12) / 92); return max((y - 16 * max(0, 1 - r) ** 0.6) * 0.6, -y, (r - 1) * 80); }, 0.8, 7), m('#9a9080', plamy(4, 0.4), (x, y, z, _a, ny) => (ny > 0.6 && szum3(x / 14, y / 9, z / 14) > 0.42 ? hex('#5f8a45') : 0)), [-104, 0, -84, 120, 18, 108]) });
    for (const b of budynki('montsaintmichel', 135)) if (!ab.includes(b) && !b.czesc && b.pole > 40) { const y0 = 16 * max(0, 1 - hypot((b.cx - 8) / 108, (b.cz - 12) / 92)) ** 0.6; for (const q of [bryla(b.g, 0, y0 + 9, gr), dachObrysu(b.g, y0 + 9, 1.4, 8, dak, 0.4)]) c.push({ ...q, widok: true }); }
    const t = B.find((b) => b.h === 53)!; c.push(...postaw([C(klocek(0, Y, 0, 6.2, 50, 6.2), m('#bdb29e', okna(3.4, 9, 0.36, 0.7, 0.5)), pud(0, 0, 6.4, Y, Y + 50)), C(klocek(0, Y + 50, 0, 6.6, 1.6, 6.6), gr, pud(0, 0, 7, Y + 50, Y + 52)), C((x, y, z) => { const u = (y - Y - 51) / 46; return max((max(abs(x), abs(z)) * 0.7 + hypot(x, z) * 0.35 - 5.6 * max(0, 1 - u) ** 1.25) * 0.8, Y + 51 - y, u - 1); }, dak, pud(0, 0, 6.5, Y + 51, Y + 97)), C(suma(walec(0, 0, 0.5, Y + 95, Y + 102, 0.3), kula(0, Y + 103, 0, 1.1)), m('#e0b445'), pud(0, 0, 1.4, Y + 95, Y + 105))], t.cx, t.cz, k));
    return { cz: c, strefa: [Array.from({ length: 24 }, (_, i) => [X + cos(i / 12 * PI) * 60, Z + sin(i / 12 * PI) * 44] as P2)] };
  },
  malbork: () => {
    const B = budynki('malbork', 150), wys = B.find((b) => b.pole > 3000 && blisko(b, -27, 35, 30))!, k = kat(wys.g), c: Cz[] = [], ceg = wOsi(m('#b4553c', razem(plamy(5, 0.2), (x, y, z) => ((((y % 0.9) + 0.9) % 0.9) < 0.2 ? -0.07 : 0) + 0 * (x + z), okna(6.4, 7, 0.3, 0.5, 0.42))), k), dak = wOsi(m('#c8643f', (x, y, z) => ((((y % 1.2) + 1.2) % 1.2) < 0.4 ? -0.16 : 0.03) + 0 * (x + z)), k), wapn = wOsi(m('#b4553c', plamy(4, 0.22)), k);
    const uzyte = B.filter((b) => b.pole > 55 && !blisko(b, 142, 90, 20));
    for (const b of uzyte) {
      if (b.czesc && b.h === 15) continue; const cienki = b.pole / (b.szer + b.gl) < 4, h = b === wys ? 21 : b.h || (b.pole > 900 ? 14 : cienki ? 7 : 9), okr = b.g[0].length > 9 && abs(b.szer - b.gl) < 3 && b.szer < 24;
      c.push(bryla(b.g, 0, h, cienki ? wapn : ceg)); if (okr) c.push(C(walec(b.cx, b.cz, b.szer / 2 + 0.6, h, h + b.szer * 0.7, 0.1), dak, pud(b.cx, b.cz, b.szer / 2 + 1, h, h + b.szer * 0.7))); else if (cienki) c.push(bryla(b.g, h, h + 1.4, m('#a34c35', zeb(2.4, 1, -0.5)), 0.2)); else c.push(dachObrysu(b.g, h, 1.45, b === wys ? 13 : 10, dak, 0.7));
    }
    // Wieża główna przy kościele i wieżyczki narożne Zamku Wysokiego.
    const w = B.find((b) => b.czesc && b.h === 15); const [wx, wz] = w ? [w.cx, w.cz] : [-3, 36];
    c.push(...postaw([C(klocek(0, 0, 0, 5.2, 52, 5.2), m('#b0523a', razem(plamy(4, 0.16), okna(5, 11, 0.3, 0.55, 0.5))), pud(0, 0, 5.4, 0, 52)), C(suma(...[-1, 0, 1].flatMap((i) => [-1, 0, 1].filter((j) => i || j).map((j) => klocek(i * 4.3, 52, j * 4.3, 1, 2.4, 1)))), m('#a34c35'), pud(0, 0, 5.6, 52, 55)), C(graniak(0, 0, 4, 52, 62, 4, PI / 4, 0.2), dak, pud(0, 0, 4.4, 52, 62))], wx, wz, k));
    return { cz: c, strefa: uzyte.map((b) => b.g[0]) };
  },
  bled: () => {
    const B = budynki('bled', 200).filter((b) => b.cz > 60 && b.pole > 18), c: Cz[] = [], bia = m('#f1ece0', okna(4, 6, 0.3, 0.5, 0.45)), dak = m('#a8553a', (_x, y) => ((((y % 1.1) + 1.1) % 1.1) < 0.35 ? -0.14 : 0.03));
    for (const b of B) {
      const k = kat(b.g); if (b.h === 52) { c.push(...postaw([C(klocek(0, 0, 0, 3.6, 34, 3.6), m('#f1ece0', okna(3.6, 10, 0.3, 0.4, 0.5)), pud(0, 0, 4, 0, 34)), C((x, y, z) => { const u = (y - 34) / 18; return max((max(abs(x), abs(z)) - 4.1 * max(0, 1 - u) ** (u < 0.3 ? 1 : 1.3)) * 0.8, 34 - y, u - 1); }, m('#5b5a60'), pud(0, 0, 4.4, 34, 52)), C(walec(0, 0, 0.2, 51, 55), m('#d6a93c'), pud(0, 0, 0.6, 51, 55))], b.cx, b.cz, k)); continue; }
      const h = blisko(b, -10, 135, 4) ? 11 : b.pole > 200 ? 8 : 6; c.push(bryla(b.g, 0, h, wOsi(bia, k)), dachObrysu(b.g, h, 1.15, 8, wOsi(dak, k), 0.7));
    }
    // Wyspa z drzewami dookoła kościoła (w grze jest na mapie).
    c.push({ widok: true, ...C(skalne((x, y, z) => { const r = hypot((x + 4) / 52, (z - 122) / 82); return max((y - 7 * max(0, 1 - r * r) ** 0.5) * 0.6, -y, (r - 1) * 40); }, 0.6, 6), m('#5f8a45', plamy(5, 0.4)), [-60, 0, 36, 52, 8, 208]) });
    for (let i = 0; i < 46; i++) { const a = i / 46 * 2 * PI, q = 0.74 + hash(i, 4) * 0.16, x = -4 + cos(a) * 52 * q, z = 122 + sin(a) * 82 * q, h = 9 + hash(i, 5) * 7; c.push({ widok: true, ...C(skalne(elipsa(x, h * 0.62, z, 4.6, h * 0.5, 4.6), 0.9, 2.4), m('#3f7a3c', plamy(2, 0.5)), pud(x, z, 6, 0, h + 3)) }); }
    return { cz: c, strefa: B.map((b) => b.g[0]) };
  },
  borobudur: () => {
    const B = budynki('borobudur', 60), S = B.filter((b) => b.czesc && b.h <= 26).sort((a, b) => a.h - b.h), kam = m('#8f8a80', razem(plamy(2, 0.4), zeb(3.4, 1, -0.16)), (x, y, z) => (szum3(x / 7, y / 7, z / 7) > 0.66 ? hex('#7d8a63') : 0)), dz = m('#a39c8e', (_x, y) => ((((y % 0.9) + 0.9) % 0.9) < 0.3 ? -0.2 : 0)), c = S.map((b) => bryla(b.g, b.m, b.h, kam)), X = 8, Z = 8;
    // Balustrady z niszami na każdym tarasie i dzwony stup na trzech okrągłych.
    for (const b of S.filter((q) => q.h < 21)) { const f = obrys(b.g); c.push({ d: (x, y, z) => { const e = f(x, z), u = abs((((x + z) % 5) + 5) % 5 - 2.5); return max(abs(e + 0.9) - 0.7, b.h - y, y - b.h - (u < 1.1 ? 2.6 : 1.4)) * 0.8; }, m: dz, box: [b.cx - b.szer / 2, b.h, b.cz - b.gl / 2, b.cx + b.szer / 2, b.h + 2.8, b.cz + b.gl / 2] }); }
    const stupa = (x: number, y: number, z: number, r: number): D => suma(walec(x, z, r * 1.15, y, y + r * 0.35), czasza(x, y + r * 0.3, z, r, r * 1.5), klocek(x, y + r * 1.7, z, r * 0.32, r * 0.4, r * 0.32), walec(x, z, r * 0.2, y + r * 2, y + r * 3, 0.05)), kr = m('#a8a192', (x, y, z) => ((floor(x * 1.4 + z * 1.4) + floor(y * 1.4)) & 1 ? -0.2 : 0.05));
    for (const [r, n, y] of [[21.5, 32, 22], [16, 24, 24], [11, 16, 26]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, x = X + cos(a) * r, z = Z + sin(a) * r; c.push(C(stupa(x, y, z, 1.55), kr, pud(x, z, 1.9, y, y + 5))); }
    c.push(C(stupa(X, 26, Z, 5.4), dz, pud(X, Z, 6.5, 26, 43)));
    // Schody na osiach.
    for (let i = 0; i < 4; i++) c.push(...postaw([C((x, y, z) => max(abs(x) - 2.2, -y, (y - (58 - z) * 0.62) * 0.8, y - 20.4), m('#b3ac9c', (_x, y) => (((y / 0.9) % 1 + 1) % 1 < 0.35 ? -0.24 : 0.05)), [-2.4, 0, 24, 2.4, 20.5, 60])], X, Z, i * PI / 2));
    return { cz: c, strefa: B.filter((b) => b.pole > 200).map((b) => b.g[0]) };
  },
  persepolis: () => persepolis((b) => b.cx < 0),
  persepolis2: () => persepolis((b) => b.cx >= 0),
  // Wolno stojące: ta sama rzeźba co w widoku, ale położona na ziemi w rzucie gry.
  chrystusrio: () => { const q = zMotywu('chrystusrio', 118, -0.5); return { ...q, kolizja: [1, 5] }; },
  stonehenge: () => zMotywu('stonehenge', 190), moai: () => zMotywu('moai', 280, 0.1, undefined, 1), delicatearch: () => zMotywu('delicatearch', 90, 0.25), baobaby: () => zMotywu('baobaby', 190), oldmanstorr: () => zMotywu('oldmanstorr', 170), bajkal: () => zMotywu('szamanka', 120), navagio: () => zMotywu('wrak', 96, 0.2), titicaca: () => zMotywu('uros', 160, 0.1), galapagos: () => zMotywu('zolw', 96), atakama: () => zMotywu('rekaPustyni', 62, 0.2), jokulsarlon: () => zMotywu('goraLodowa', 170),
};
function max3(...d: D[]): D { return (x, y, z) => { let q = -1e9; for (const f of d) { const v = f(x, y, z); if (v > q) q = v; } return q; }; }
function piramida(ktora: (b: Obiekt) => boolean, h: number, H: number, krolowe?: (b: Obiekt) => boolean): Model {
  const B = budynki('piramidy'), b = B.find(ktora)!, K = krolowe ? B.filter(krolowe) : [], c: Cz[] = [];
  const jedna = (q: Obiekt, wys: number, st: number) => { const O = wOsiach(q.g), a = min(O.a, O.b), s = a / wys, n = 1 / sqrt(1 + s * s), cz_ = h === 136, kam = m('#dcbb7c', razem(plamy(7, 0.2), (x, y, z, nx, _n, nz) => { const w = floor(y / st), u = ((abs(nz) > abs(nx) ? x : z) / (st * 1.7) + (w & 1) * 0.5) % 1; return (hash(w + 50, floor((abs(nz) > abs(nx) ? x : z) / (st * 1.7) + (w & 1) * 0.5) + 900, 3) - 0.5) * 0.16 + (abs(u) < 0.1 ? -0.1 : 0); }), (x, y, z) => (cz_ && y > wys * 0.78 - szum(x / 9 + 50, z / 9 + 50) * 7 ? hex('#efe3c4') : 0));
    // Stopnie z bloków: krawędź każdej warstwy łapie światło.
    c.push(...postaw([C((x, y, z) => { const g = cz_ && y > wys * 0.78 ? y : floor(y / st) * st + st * 0.35 * ((y / st) % 1); return max((max(abs(x), abs(z)) - a + g * s) * n, -y, y - wys + 1) * 0.86; }, kam, [-a, 0, -a, a, wys, a])], O.x, O.z, O.k)); };
  jedna(b, H, 2.9); for (const q of K) jedna(q, q.h === 21.2 ? 24 : 28, 2.4);
  return { cz: c, strefa: [b, ...K].map((q) => q.g[0]) };
}
function mastaby(f: (b: Obiekt) => boolean): Model { const B = budynki('piramidy').filter((b) => f(b) && b.pole > 25 && b.pole < 6000), k = m('#cdaa6c', razem(plamy(5, 0.26), spoiny(3, 1.5, 0.08, 0.12))); return { cz: B.map((b, i) => blok(b, 3.5 + hash(i, 7) * 2.5, k, 0.7)), strefa: B.map((b) => b.g[0]) }; }
function persepolis(f: (b: Obiekt) => boolean): Model {
  const B = budynki('persepolis').filter((b) => f(b) && b.pole > 60 && b.pole < 15000), kam = m('#b3a283', razem(plamy(4, 0.3), spoiny(4, 1.2, 0.07, 0.12))), kol = m('#cdbd9c', (x, y, z) => (szum3(x, y, z) - 0.5) * 0.2), c: Cz[] = [];
  const kolumna = (x: number, z: number, h: number) => c.push(C(suma(walec(x, z, 1.5, 1.4, 3, 1.1), walec(x, z, 0.95, 3, 1.4 + h, 0.8), ...(h > 12 ? [klocek(x, h - 1.4, z, 0.9, 2, 0.9), klocek(x, h + 0.6, z, 2.7, 1.7, 0.8, 0.5)] : [])), kol, pud(x, z, 3, 1.4, 3 + h)));
  const portal = (x: number, z: number, k: number, h: number): void => { c.push(...postaw([C((a, y, b) => max(abs(a) - 3, abs(b) - 1, 1.4 - y, y - 1.4 - h, -max(abs(a) - 1.5, y - h)), kam, [-3, 1.4, -1, 3, 1.4 + h, 1])], x, z, k)); };
  B.forEach((b, i) => {
    c.push(bryla(b.g, 0, 1.4, kam)); const O = wOsiach(b.g), P = (u: number, v: number): P2 => [O.x + u * cos(O.k) - v * sin(O.k), O.z + u * sin(O.k) + v * cos(O.k)], w = obrys(b.g);
    if (b.pole > 12000 && b.cx < 0) { for (let p = -5; p <= 5; p++) for (let q = -5; q <= 5; q++) { const [x, z] = P(p * 9.6, q * 9.6); if (w(x, z) < -4 && (abs(p) < 3.5 || abs(q) < 3.5)) kolumna(x, z, hash(p + 9, q + 9, 4) < 0.16 ? 18.5 : 1.9 + hash(p + 9, q + 9, 5) * 1.6); } }
    else if (b.pole > 3800 && b.pole < 7000) { for (let p = -4.5; p <= 4.5; p++) for (let q = -4.5; q <= 4.5; q++) { const [x, z] = P(p * 6.2, q * 6.2); if (w(x, z) < -3) kolumna(x, z, 1.9 + hash(p + 9, q + 9, 6)); } for (const [u, v, k] of [[-14, -O.b * 0.8, 0], [14, -O.b * 0.8, 0], [-14, O.b * 0.8, 0], [14, O.b * 0.8, 0], [-O.a * 0.8, 0, PI / 2], [O.a * 0.8, 0, PI / 2]]) { const [x, z] = P(u, v); if (w(x, z) < -2) portal(x, z, O.k + k, 9); } }
    else if (blisko(b, -137, -76, 12)) { for (const u of [-5, 5]) for (const v of [-5, 5]) kolumna(...P(u, v), 16); for (const s of [-1, 1]) for (const v of [-4, 4]) { const [x, z] = P(s * 13, v); c.push(C(zlane(1, klocek(x, 1.4, z, 3.4, 8.5, 1.7, 0.4), kula(x + s * 3, 9, z, 1.7)), kam, pud(x, z, 6, 1.4, 11.5))); } }
    else if (b.pole > 700) for (let q = 0; q < 6; q++) { const [x, z] = P((q % 3 - 1) * O.a * 0.55, (q < 3 ? -1 : 1) * O.b * 0.5); if (w(x, z) < -2 && hash(i, q, 8) > 0.3) portal(x, z, O.k + (hash(i, q, 9) > 0.5 ? PI / 2 : 0), 6); }
  });
  return { cz: c, strefa: B.map((b) => b.g[0]), kolizja: [2, 4.5] };
}
// ─── Wielki Mur ─────────────────────────────────────────────────────────────
// Prawdziwa linia chodnika na murze i prawdziwe wieże z mapy. Przekrój jest większy niż w naturze (bohater ma na mapie około 7 m), żeby mur był
// Wielki: 10 m chodnika między blankami, 13 m ściany. Poziom 0 = chodnik; bohater wchodzi schodami i idzie górą przez wieże.
const MUR = { pol: 5, gruby: 1.6, dno: -13, blanki: 3, wieza: 9.4, wys: 10.5, przejscie: 4.3, kawalek: 240 };
interface LiniaMuru { p: P2[]; s: number[]; L: number; wieze: { b: Obiekt; x: number; z: number; s: number; k: number }[]; schody: number[] }
let linia: LiniaMuru | undefined;
const przyLinii = (p: P2[], s: number[], x: number, z: number, od = 0, do_ = p.length - 1) => { let d = 1e9, S = 0; for (let i = max(0, od); i < min(p.length - 1, do_); i++) { const ax = x - p[i][0], az = z - p[i][1], ex = p[i + 1][0] - p[i][0], ez = p[i + 1][1] - p[i][1], l = ex * ex + ez * ez || 1, t = max(0, min(1, (ax * ex + az * ez) / l)), q = hypot(ax - ex * t, az - ez * t); if (q < d) { d = q; S = s[i] + t * sqrt(l); } } return [d, S]; };
function murLinia(): LiniaMuru {
  if (linia) return linia;
  // Kawałki ścieżki „长城” z kafli mapy składają się w jedną linię od północnego zachodu.
  const K = surowe('wielkimur').filter((q) => q.w === 'roads' && String(q.p.name ?? '').includes('长城')).flatMap((q) => q.g).sort((a, b) => min(a[0][1], a[a.length - 1][1]) - min(b[0][1], b[b.length - 1][1])).map((g) => (g[0][1] > g[g.length - 1][1] ? [...g].reverse() : g));
  let p: P2[] = []; for (const g of K) { if (hypot(g[0][0] - g[g.length - 1][0], g[0][1] - g[g.length - 1][1]) < 60 && abs(g[0][1] - g[g.length - 1][1]) < 12) continue; const n = p.length ? g.findIndex(([x, z]) => przyLinii(p, p.map(() => 0), x, z)[0] > 3 && z > p[p.length - 1][1] - 2) : 0; if (n >= 0) p.push(...g.slice(n)); }
  for (let k = 0; k < 2; k++) p = [p[0], ...p.slice(0, -1).flatMap((a, i): P2[] => { const b = p[i + 1]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), p[p.length - 1]];
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = s[s.length - 1], w: LiniaMuru['wieze'] = [];
  for (const b of budynki('wielkimur')) { if (b.pole > 260 || b.pole < 50) continue; const [d, S] = przyLinii(p, s, b.cx, b.cz); if (d > 7 || w.some((q) => abs(q.s - S) < 40) || S < 12 || S > L - 12) continue; const a = naLinii(p, s, S - 7), c = naLinii(p, s, S + 7), q = naLinii(p, s, S); w.push({ b, x: q[0], z: q[1], s: S, k: Math.atan2(c[1] - a[1], c[0] - a[0]) }); }
  // Schody tam, gdzie do muru dochodzą ścieżki, a poza tym co najwyżej co 230 m; nie w wieży.
  const c: number[] = [], wolne = (S: number, r = 26) => S > 20 && S < L - 20 && w.every((q) => abs(q.s - S) > r) && c.every((q) => abs(q - S) > 90);
  for (const q of surowe('wielkimur')) if (q.w === 'roads' && !String(q.p.name ?? '').includes('长城')) for (const g of q.g) for (const [x, z] of [g[0], g[g.length - 1]]) { const [d, S] = przyLinii(p, s, x, z); if (d < 14) for (const o of [0, 14, -14, 28, -28]) if (wolne(S + o)) { c.push(S + o); break; } }
  for (let S = 60; S < L; S += 20) if (wolne(S, 40) && c.every((q) => abs(q - S) > 230)) c.push(S);
  return linia = { p, s, L, wieze: w.sort((a, b) => a.s - b.s), schody: c.sort((a, b) => a - b) };
}
function naLinii(p: P2[], s: number[], S: number): P2 { let i = 0; while (i < s.length - 2 && s[i + 1] < S) i++; const t = (S - s[i]) / (s[i + 1] - s[i] || 1); return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]; }
export const kawalkowMuru = () => round(murLinia().L / MUR.kawalek);
function mur(n: number): Model {
  const { p, s, L, wieze, schody } = murLinia(), N = kawalkowMuru(), A = n * L / N, B = (n + 1) * L / N, Z = 34, a0 = max(0, A - Z), b0 = min(L, B + Z), od = max(0, s.findIndex((q) => q > a0) - 1), k1 = s.findIndex((q) => q >= b0), do_ = k1 < 0 ? p.length - 1 : k1;
  const { pol: W, gruby: G, dno } = MUR, R = W + G;
  // Odległość od linii i miejsce na niej z siatki co pół metra: liczenie jej na nowo w każdym punkcie trwałoby godzinę.
  const X = p.slice(od, do_ + 1).map((q) => q[0]), Y = p.slice(od, do_ + 1).map((q) => q[1]), gx = min(...X) - 30, gz = min(...Y) - 30, gw = Math.ceil((max(...X) + 30 - gx) * 2), gh = Math.ceil((max(...Y) + 30 - gz) * 2), FD = new Float32Array(gw * gh), FS = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const [d, S] = przyLinii(p, s, gx + i / 2, gz + j / 2, od, do_); FD[j * gw + i] = d; FS[j * gw + i] = S; }
  const pr = (F: Float32Array, x: number, z: number) => { const u = max(0, min(gw - 1.01, (x - gx) * 2)), v = max(0, min(gh - 1.01, (z - gz) * 2)), i = floor(u), j = floor(v), q = j * gw + i, a = u - i, b = v - j; return (F[q] * (1 - a) + F[q + 1] * a) * (1 - b) + (F[q + gw] * (1 - a) + F[q + gw + 1] * a) * b; };
  const D = (x: number, z: number) => pr(FD, x, z), S = (x: number, z: number) => { const i = max(0, min(gw - 1, round((x - gx) * 2))), j = max(0, min(gh - 1, round((z - gz) * 2))); return FS[j * gw + i]; };
  const w = wieze.filter((q) => q.s > a0 - 5 && q.s < b0 + 5), sc = schody.filter((q) => q > a0 - 5 && q < b0 + 5);
  const os = (q: number) => { const a = naLinii(p, s, q - 5), c = naLinii(p, s, q + 5), m0 = naLinii(p, s, q), l = hypot(c[0] - a[0], c[1] - a[1]), e: P2 = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; let nn: P2 = [-e[1], e[0]]; if (nn[0] * 0.35 + nn[1] < 0) nn = [-nn[0], -nn[1]]; return { m0, e, nn }; };
  const wSchodach = (x: number, z: number, q: number) => abs(S(x, z) - q) - 4.4;
  const przerwa = (x: number, z: number) => { let d = 1e9; for (const q of sc) d = min(d, wSchodach(x, z, q)); return d; };
  // Cegła warstwami; ułożona wzdłuż linii muru, więc nie ma szwów na zakrętach ani między kawałkami.
  const cegla = (c: string): Mat => m(c, (x, y, z) => { const t = S(x, z), r = floor((y + 60) / 1.3), u = (t / 2.6 + (r & 1 ? 0.5 : 0)) % 1; return ((y + 60) % 1.3 < 0.24 || u < 0.09 ? -0.13 : (hash(floor(t / 2.6 + (r & 1 ? 0.5 : 0)), r, 7) - 0.5) * 0.2) + (y < dno + 4 ? -0.05 : 0) + (szum3(x / 7, y / 4, z / 7) - 0.5) * 0.24; }, (x, y, z) => (y < -2 && szum3(x / 5 + 7, y / 3, z / 5) > 0.7 ? hex('#7d8a5c') : 0));
  const plyty = m('#c9b795', (x, _y, z) => { const t = S(x, z), d = D(x, z), schodki = szum(t / 26 + 40, 3.5) > 0.56; return (schodki ? (t % 1.7 < 0.42 ? -0.24 : 0.05) : t % 2.6 < 0.24 || abs(d % 2.5 - 0.1) < 0.11 ? -0.12 : (hash(floor(t / 2.6), floor(d / 2.5), 3) - 0.5) * 0.13) + (szum(x / 6 + 90, z / 6 + 90) - 0.5) * 0.16; });
  const bx: Cz['box'] = [min(...X) - 20, dno, min(...Y) - 20, max(...X) + 20, 0, max(...Y) + 20], cz: Cz[] = [];
  // Mur w kawałkach po kilkadziesiąt metrów, żeby promień omijał dalekie części.
  const cz2 = (d: D, mat: Mat, y0: number, y1: number, o: number) => { const kr = 24; for (let q = floor(a0 / kr) * kr; q < b0; q += kr) { const P = [0, 0.25, 0.5, 0.75, 1].map((t) => naLinii(p, s, max(a0, min(b0, q + t * kr)))), x = P.map((r) => r[0]), z = P.map((r) => r[1]); cz.push(C(d, mat, [min(...x) - o, y0, min(...z) - o, max(...x) + o, y1, max(...z) + o])); } };
  cz2((x, y, z) => max((D(x, z) - R + y * 0.07) * 0.98, y + 0.25, dno - y), { ...cegla('#a8987c'), podloga: true }, dno, 0, R + 1.4);
  cz2((x, y, z) => max(D(x, z) - W - 0.2, abs(y + 0.15) - 0.15), { ...plyty, podloga: true }, -0.3, 0, W + 0.4);
  // Gzyms pod blankami i same blanki.
  cz2((x, y, z) => max(abs(D(x, z) - W - G / 2) - G / 2 - 0.35, abs(y + 0.5) - 0.5, -przerwa(x, z)), m('#bdab8a'), -1, 0, R + 1);
  cz2((x, y, z) => max(abs(D(x, z) - W - G / 2) - G / 2, -y, y - (S(x, z) % 4 < 2.3 ? MUR.blanki : 1.4), -przerwa(x, z)) * 0.8, { ...cegla('#b6a486'), glab: (x, z) => 3.4 * (D(x, z + 0.6) - D(x, z - 0.6)) / 1.2 }, 0, MUR.blanki, R + 0.4);
  for (const q of sc) {
    const { m0, e, nn } = os(q), h = -dno, dl = h / 0.86, ab = (x: number, z: number): P2 => [(x - m0[0]) * e[0] + (z - m0[1]) * e[1], (x - m0[0]) * nn[0] + (z - m0[1]) * nn[1]], P = [[-5, 0], [5, 0], [-5, R + dl + 1], [5, R + dl + 1]].map(([u, v]) => [m0[0] + e[0] * u + nn[0] * v, m0[1] + e[1] * u + nn[1] * v]), x = P.map((r) => r[0]), z = P.map((r) => r[1]), box: Cz['box'] = [min(...x), dno, min(...z), max(...x), 1.6, max(...z)];
    const st: D = (x2, y, z2) => { const [u, v] = ab(x2, z2), t = v - W; return max(abs(u) - 3.7, y + max(0, floor(t / 1.4 + 0.5) * 1.4) * 0.86, dno - y, -t - 0.5, t - dl - 1.4) * 0.6; };
    cz.push(C(st, { ...m('#c4b28f', (x2, _y, z2, _a, ny) => { const [u, v] = ab(x2, z2); void u; return ny > 0.6 ? ((v - W + 0.7) % 1.4 < 0.4 ? -0.2 : 0.05) : -0.08; }), schody: true }, box));
    cz.push(C((x2, y, z2) => { const [u, v] = ab(x2, z2), t = v - W; return max(abs(abs(u) - 4.3) - 0.8, y + max(0, t) * 0.86 - 1.3, dno - y, 0.4 - t, t - dl - 1.6) * 0.7; }, { ...m('#b09e80'), podloga: true }, box));
  }
  w.forEach((t) => {
    const c = cos(t.k), si = sin(t.k), u = (x: number, z: number) => (x - t.x) * c + (z - t.z) * si, v = (x: number, z: number) => (z - t.z) * c - (x - t.x) * si, h = MUR.wieza, H = MUR.wys, box = (r: number, y0: number, y1: number): Cz['box'] => [t.x - r, y0, t.z - r, t.x + r, y1, t.z + r], r2 = h * 1.5;
    const ot = (a: number, y: number) => arkada(a, y - 3, 1.15, 4), sr = w.indexOf(t), pawilon = hash(round(t.s), 3, 5) < 0.4;
    const kam = m('#b3a182', (x, y, z, nx, ny, nz) => { const a = abs(nx * c + nz * si) > abs(nz * c - nx * si) ? v(x, z) : u(x, z), q = floor((y + 60) / 1.3), k = (a + 60) / 2.6 + (q & 1 ? 0.5 : 0); return ny > 0.6 ? (abs((u(x, z) + 60) % 2.4) < 0.2 || abs((v(x, z) + 60) % 2.4) < 0.2 ? -0.14 : 0.02) : ((y + 60) % 1.3 < 0.24 || k % 1 < 0.09 ? -0.13 : (hash(floor(k), q, sr + 11) - 0.5) * 0.18) + (szum3(x / 6, y / 4, z / 6) - 0.5) * 0.2; });
    // Przejście idzie dokładnie po linii muru; w ścianach po trzy łukowe okna.
    cz.push(C((x, y, z) => { const a = u(x, z), b = v(x, z), d0 = max(abs(a), abs(b)) - h + y * 0.05; if (d0 > 3 || y > H + 2) return max(d0, y - H); let d = max(d0, y - H, dno - y); d = max(d, -max(arkada(D(x, z), y, MUR.przejscie, 7.6), -0.02 - y)); for (const [p2, q2] of [[a, b], [b, a]]) d = max(d, -max(min(ot(p2 - 5.4, y), ot(p2 + 5.4, y)), h - 1.6 - abs(q2), 3 - y)); return d * 0.9; }, kam, box(r2, dno, H)));
    cz.push(C((x, y, z) => { const q = max(abs(u(x, z)), abs(v(x, z))); return max(q - h - 0.5, abs(y - H + 0.4) - 0.5); }, m('#c4b28f'), box(r2, H - 1, H + 0.2)));
    cz.push(C((x, y, z) => { const a = u(x, z), b = v(x, z), q = max(abs(a), abs(b)), e = abs(a) > abs(b) ? b : a; return max(abs(q - h + 0.75) - 0.75, H - y, y - H - ((e + 60.6) % 3.6 < 2.1 ? 2.6 : 1.1)) * 0.8; }, kam, box(r2, H, H + 2.7)));
    if (pawilon) cz.push(...postaw([C(klocek(0, H, 0, 5, 3.6, 4), m('#9c4a34', (x, y) => (y > H + 0.4 && abs((x + 60) % 2 - 1) < 0.5 ? -0.3 : 0)), [-5, H, -4, 5, H + 3.6, 4]), C(dach(0, H + 3.4, 0, 6.6, 3.6, 5.6, 'x'), m('#6f7672', (x) => ((x + 60) % 1.1 < 0.35 ? -0.18 : 0.04)), [-7, H + 3, -6.2, 7, H + 7.4, 6.2])], t.x, t.z, t.k));
  });
  void bx;
  const lin: P2[] = [naLinii(p, s, A)]; for (let q = A + 4; q < B; q += 4) lin.push(naLinii(p, s, q)); lin.push(naLinii(p, s, B));
  // Bez drzew na murze i w pasie, na który opada jego ściana.
  const co = new ClipperLib.ClipperOffset(2, 40), wy = new ClipperLib.Paths(), cl = new ClipperLib.Clipper(), un = new ClipperLib.Paths(), T = (q: P2[]) => q.map(([x, z]) => ({ X: round(x * 100), Y: round(z * 100) }));
  co.AddPath(T(lin), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etOpenButt); co.Execute(wy, 1150);
  for (const f of [0, 0.35, 0.7, 1, 1.35]) cl.AddPaths((wy as { X: number; Y: number }[][]).map((g) => g.map((q) => ({ X: q.X + round(f * 455), Y: q.Y + round(f * 1300) }))), ClipperLib.PolyType.ptSubject, true);
  cl.Execute(ClipperLib.ClipType.ctUnion, un, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  const ot = (ClipperLib.Clipper.CleanPolygons(un, 60) as { X: number; Y: number }[][]).sort((a, b) => abs(ClipperLib.Clipper.Area(b)) - abs(ClipperLib.Clipper.Area(a)))[0].map((q) => [q.X / 100, q.Y / 100] as P2);
  const kladki = [[W - 0.8, ...lin.flat()], ...sc.filter((q) => q >= A - 5 && q <= B + 5).map((q) => { const { m0, nn } = os(q), dl = -dno / 0.86, u = W + dl, t = (v: number): P2 => [m0[0] + nn[0] * v, m0[1] + nn[1] * v], a = t(u), c = t(u + 6); return [3, ...t(-R - 6), ...t(W), a[0] - 0.35 * dno, a[1] - dno, c[0] - 0.35 * dno, c[1] - dno]; })];
  // Mapa zna odcinki muru, wieże i ich tarasy także jako budynki: znika każdy, którego obrys w większości leży przy linii.
  const strefa = budynki('wielkimur').filter((b) => { let n = 0, tu = 0; const g = b.g[0]; for (const [x, z] of g) { const [d, q] = przyLinii(p, s, x, z); if (d < 15) { n++; if (q >= A - 12 && q <= B + 12) tu++; } } return n > g.length * 0.6 && tu; }).map((b) => b.g[0]);
  return { cz, dno, odcinek: (x, z) => { const q = S(x, z); return (q >= A || n === 0) && (q < B || n === N - 1); }, otoczka: ot, linia: lin, kladki, strefa, kolizja: [0.9, 1.3] };
}
for (let i = 0; i < 14; i++) NA_MAPIE[i ? `wielkimur${i}` : 'wielkimur'] = () => mur(i);
export { dach, obroc, przesun, wspolne, kolo, surowe };
export { murLinia, naLinii, przyLinii, arkada };
