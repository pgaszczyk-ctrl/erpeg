// Widok „Popatrz” z Wielkiego Muru: prawdziwa linia muru i wieże z mapy na prawdziwych wysokościach (scripts/widoki/mur-wysokosci.py), widziane
// z samego muru → public/widoki/rys/wielkimur.bin.  node scripts/widoki/mur-widok.mjs   (podgląd: PLIK=out.png S=1830 KIER=1 DZIEL=3)
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { bayer, hash, hex, mieszaj, nowy, OBRYS, szum } from '../../../src/gen/wspolne';
import { hypot, rampa, szum3 } from '../../../src/gen/rzezbiarz';
import { zapiszRysunek } from '../../../src/gen/rysunekBin';
import { WYSOKOSCI } from '../../../src/content/widoki';
import { arkada, murLinia, naLinii } from './budowle';
const { abs, max, min, floor, sqrt, sin, cos, round } = Math, E = process.env, DZ = +(E.DZIEL ?? 1);
const G = JSON.parse(readFileSync('.cache/mur-wys.json', 'utf8')) as { x0: number; z0: number; s: number; w: number; h: number; v: number[] };
const V = Float32Array.from(G.v), w3 = (t: number) => t * t * (3 - 2 * t);
void w3;
/** Wysokość terenu: gładko (sześcienne B-spline), bez załamań na kratce. */
const T = (x: number, z: number) => {
  const u = max(1, min(G.w - 3, (x - G.x0) / G.s)), v = max(1, min(G.h - 3, (z - G.z0) / G.s)), i = floor(u), j = floor(v), a = u - i, b = v - j, W = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], A = W(a), B = W(b); let s = 0;
  for (let q = 0; q < 4; q++) { const r = (j + q - 1) * G.w + i - 1; s += B[q] * (A[0] * V[r] + A[1] * V[r + 1] + A[2] * V[r + 2] + A[3] * V[r + 3]); } return s;
};
const L = murLinia(), N = floor(L.L / 3), P = Array.from({ length: N + 1 }, (_, i) => naLinii(L.p, L.s, i * 3)), W = 3.7, GR = 0.9, R = W + GR, DNO = -15;
// Mur idzie grzbietem: chodnik nad najwyższym miejscem swojego przekroju, wygładzony wzdłuż.
const kr = (i: number) => { const a = P[max(0, i - 1)], b = P[min(N, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const hs0 = P.map(([x, z], i) => { const [a, b] = kr(i); let m = -9; for (let o = -6; o <= 6; o += 3) m = max(m, T(x - b * o, z + a * o)); return m + 7.5; }), HS = hs0.map((_, i) => { let s = 0, w = 0; for (let k = -10; k <= 10; k++) { const j = i + k; if (j < 0 || j > N) continue; const g = Math.exp(-k * k / 22); s += hs0[j] * g; w += g; } return s / w; });
const wysL = (s: number) => { const u = max(0, min(N - 0.001, s / 3)), i = floor(u); return HS[i] + (HS[i + 1] - HS[i]) * (u - i); };
// Odległość od linii i miejsce na niej w pasie 26 m, siatka co 0,75 m.
const X0 = min(...P.map((p) => p[0])) - 30, Z0 = min(...P.map((p) => p[1])) - 30, KS = 0.75, gw = Math.ceil((max(...P.map((p) => p[0])) + 30 - X0) / KS), gh = Math.ceil((max(...P.map((p) => p[1])) + 30 - Z0) / KS), FD = new Float32Array(gw * gh).fill(26), FS = new Float32Array(gw * gh);
for (let i = 0; i < N; i++) {
  const [ax, az] = P[i], [bx, bz] = P[i + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1, l = sqrt(l2);
  for (let j = floor((min(az, bz) - 26 - Z0) / KS); j <= (max(az, bz) + 26 - Z0) / KS; j++) for (let k = floor((min(ax, bx) - 26 - X0) / KS); k <= (max(ax, bx) + 26 - X0) / KS; k++) { const x = X0 + k * KS - ax, z = Z0 + j * KS - az, t = max(0, min(1, (x * ex + z * ez) / l2)), d = hypot(x - ex * t, z - ez * t), q = j * gw + k; if (d < FD[q]) { FD[q] = d; FS[q] = i * 3 + t * l; } }
}
const pole = (x: number, z: number): [number, number] => { const u = (x - X0) / KS, v = (z - Z0) / KS; if (u < 0 || v < 0 || u > gw - 2 || v > gh - 2) return [26, 0]; const i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * gw + i, d = (FD[q] * (1 - a) + FD[q + 1] * a) * (1 - b) + (FD[q + gw] * (1 - a) + FD[q + gw + 1] * a) * b; const s = FS[q]; return [d, d < 24 && abs(FS[q + gw + 1] - s) < 6 && abs(FS[q + 1] - s) < 6 && abs(FS[q + gw] - s) < 6 ? (s * (1 - a) + FS[q + 1] * a) * (1 - b) + (FS[q + gw] * (1 - a) + FS[q + gw + 1] * a) * b : s]; };
const wieze = L.wieze.map((t) => ({ x: t.x, z: t.z, s: t.s, c: cos(t.k), si: sin(t.k), y: wysL(t.s), paw: hash(round(t.s), 3, 5) < 0.4 }));
/** Korony drzew: w każdej kratce jedno, trochę przesunięte. */
const KO = 6.4;
const korona = (x: number, z: number): [number, number] => { const i = floor(x / KO), j = floor(z / KO); let m = 0, id = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = i + a, v = j + b, r = 2.7 + hash(u, v, 21) * 2.6, dx = x - (u + 0.2 + hash(u, v, 22) * 0.6) * KO, dz = z - (v + 0.2 + hash(u, v, 23) * 0.6) * KO, d2 = dx * dx + dz * dz; if (d2 < r * r) { const h = sqrt(r * r - d2) * 1.25 + 2 + hash(u, v, 24) * 3; if (h > m) { m = h; id = hash(u, v, 25); } } } return [m, id]; };
/** Kępki liści na koronie. */
const liscie = (x: number, y: number, z: number) => (szum3(x / 1.5, y / 1.5, z / 1.5) - 0.5) * 1.5 + (szum3(x / 0.6 + 9, y / 0.6, z / 0.6) - 0.5) * 0.6;
const TER = 0, MUR = 1, CHOD = 2, WIE = 3, DACH = 4, CZERW = 5, BLA = 6; let co = TER;
const D = (x: number, y: number, z: number, dal: number) => {
  const [d, s] = pole(x, z), t = T(x, z); let m = (y - t - (d < 26 ? max(0, min(1, (d - 7) / 5)) : 1) * (dal < 900 ? korona(x, z)[0] + (dal < 260 && y - t < 14 ? liscie(x, y, z) : 0) : 4.5 + szum(x / 9 + 900, z / 9 + 900) * 3)) * 0.55; co = TER;
  if (d < 25.5) {
    const h = y - wysL(s), b = max((d - R + h * 0.09) * 0.95, h + 0.1, DNO - h) * 0.72; if (b < m) { m = b; co = MUR; }
    const c = max(d - W, abs(h + 0.05) - 0.1) * 0.72; if (c < m + 0.02) { if (c < m) m = c; co = CHOD; }
    const e = max(abs(d - W - GR / 2) - GR / 2, -h, h - (((s % 3.4) + 3.4) % 3.4 < 2 ? 2.3 : 1.2)) * 0.6; if (e < m) { m = e; co = BLA; }
  } else m = min(m, max(3, 12));
  for (const w of wieze) {
    const X = x - w.x, Z = z - w.z, q0 = max(abs(X), abs(Z)); if (q0 > 60) { continue; }
    const a = X * w.c + Z * w.si, b = Z * w.c - X * w.si, h = y - w.y, H = 9.2, q = max(abs(a), abs(b)), r = 6.4;
    if (q > r + 4) { m = min(m, q - r - 1.5); continue; }
    let k = max(q - r + h * 0.05, h - H, DNO - 6 - h); k = max(k, -max(arkada(d, h, 2.5, 5.2), -0.02 - h)); const ok = (u: number) => arkada(u, h - 3, 0.75, 2.8); for (const [u, v] of [[a, b], [b, a]]) k = max(k, -max(min(ok(u - 3.6), ok(u), ok(u + 3.6)), r - 1.3 - abs(v), 3 - h, abs(u) < 1.5 && h < 6 && abs(v) > 0 && d < 6 ? 0 : -9)); k *= 0.85; if (k < m) { m = k; co = WIE; }
    const e = max(abs(q - r + 0.2) - 0.5, H - h - 0.6, h - H - (((abs(a) > abs(b) ? b : a) + 60.5) % 2.8 < 1.6 ? 1.9 : 0.8)) * 0.8; if (e < m) { m = e; co = BLA; }
    if (w.paw) { const p = max(abs(a) - 3.6, abs(b) - 2.8, h - H - 2.8, H - h); if (p < m) { m = p; co = CZERW; } const f = max((abs(b) * 0.62 + h - H - 5.4) * 0.8, abs(a) - 4.6, H + 2.5 - h); if (f < m) { m = f; co = DACH; } }
  }
  return m;
};
const LIG = [-0.5, 0.62, 0.6], RAMPA = [0.34, 0.5, 0.68, 0.86, 1.05, 1.24], ZIEL = ['#4f7f38', '#5d8c3c', '#6f9a42', '#3f6f3a', '#86a548', '#a8a24a', '#48784a'].map(hex), MG = hex('#b7d0dd');
const cegla = (a: number, h: number, i: number) => { const r = floor((h + 90) / 1.0), u = (a + 900) / 2.1 + (r & 1 ? 0.5 : 0); return ((h + 90) % 1 < 0.2 || u % 1 < 0.08 ? -0.14 : (hash(floor(u), r, i) - 0.5) * 0.2); };
export function rysuj(s0: number, kier: number, W0: number, H0: number, rad: number, wz: number, bok: number, ob: number, e0: number) {
  const [cx, cz] = naLinii(L.p, L.s, s0), [nx0, nz0] = naLinii(L.p, L.s, s0 + kier * 70), l = hypot(nx0 - cx, nz0 - cz), fx = (nx0 - cx) / l, fz = (nz0 - cz) / l, ox = cx - fz * bok, oz = cz + fx * bok, oy = wysL(s0) + wz, az0 = Math.atan2(fx, -fz) + ob, sk = H0 / (rad * H0 / W0), o = nowy(W0, H0), gl = new Float32Array(W0 * H0).fill(1e9);
  // Światło stałe względem patrzącego: z lewej, z góry i zza pleców.
  const ca = cos(az0), sa = sin(az0), lig = [LIG[0] * ca - LIG[2] * sa, LIG[1], LIG[0] * sa + LIG[2] * ca];
  for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) {
    const a = az0 + (i + 0.5 - W0 / 2) / sk, e = e0 + (H0 / 2 - j - 0.5) / sk, n = sqrt(1 + e * e), dx = sin(a) / n, dy = e / n, dz = -cos(a) / n; let t = 1.5, tr = false; const q = j * W0 + i;
    for (let k = 0; k < 420 && t < 3000; k++) { const y = oy + dy * t; if (y > 1060 && dy > 0) break; const d = D(ox + dx * t, y, oz + dz * t, t); if (d < t / sk * 0.35) { tr = true; break; } t += max(t / sk * 0.35, d); }
    if (!tr) continue;
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, h = max(0.05, t / sk * 0.8); D(x, y, z, t); const c = co, f = (u: number, v: number, w: number) => D(u, v, w, t); let nx = f(x + h, y, z) - f(x - h, y, z), ny = f(x, y + h, z) - f(x, y - h, z), nz = f(x, y, z + h) - f(x, y, z - h); const M = hypot(nx, ny, nz) || 1; nx /= M; ny /= M; nz /= M;
    let S = max(0, nx * lig[0] + ny * lig[1] + nz * lig[2]); if (S > 0.05 && t < 1500) { let p = h * 6; for (let k = 0; k < 40 && p < 160; k++) { const d = f(x + nx * h * 3 + lig[0] * p, y + ny * h * 3 + lig[1] * p, z + nz * h * 3 + lig[2] * p); if (d < h * 0.5) { S *= 0.3; break; } p += max(h * 3, d); } }
    let to = 0.3 + S * 0.72 + ny * 0.06 + (hash(i, j, 3) - 0.5) * 0.05, B = 0; const [dd, s] = pole(x, z), blisko = min(1, 260 / t);
    if (c === TER) { const [, id] = korona(x, z), g = szum(x / 60 + 200, z / 60 + 200); B = ZIEL[floor((id * 0.55 + g * 0.45) * 6.99)]; to += (szum3(x / 0.8, y / 0.8, z / 0.8) - 0.5) * 0.55 * blisko + (y < T(x, z) + 2 ? -0.16 : 0); }
    else if (c === CHOD) { const sp = abs(wysL(s + 3) - wysL(s - 3)) / 6; B = hex('#cdbb98'); to += (sp > 0.2 ? (((s % 1.1) + 1.1) % 1.1 < 0.36 ? -0.3 : 0.05) : ((s % 1.9) + 1.9) % 1.9 < 0.2 || abs(dd % 1.6 - 0.1) < 0.08 ? -0.14 : (hash(floor(s / 1.9), floor(dd / 1.6), 3) - 0.5) * 0.14) * blisko; }
    else if (c === MUR || c === BLA || c === WIE) { const w = wieze.find((r) => max(abs(r.x - x), abs(r.z - z)) < 11); const a2 = c === MUR || !w ? s : abs(nx * w.c + nz * w.si) > abs(nz * w.c - nx * w.si) ? (z - w.z) * w.c - (x - w.x) * w.si : (x - w.x) * w.c + (z - w.z) * w.si, h2 = y - (w && c !== MUR ? w.y : wysL(s)); B = hex(c === BLA ? '#bcaa8b' : c === WIE ? '#b5a384' : '#a8987c'); to += (ny > 0.7 ? 0 : cegla(a2, h2, 5) * blisko) + (szum3(x / 5, y / 4, z / 5) - 0.5) * 0.26; if (c === MUR && szum3(x / 4 + 7, y / 3, z / 4) > 0.68) B = hex('#7d8a5c'); }
    else if (c === CZERW) { B = hex('#9c4a34'); } else B = hex('#6f7672');
    to = max(0, min(5, floor(to * 5.3 + (bayer(i, j) - 0.5) * 0.8))); let k = rampa(B, RAMPA)[to]; const mg = max(0, min(0.86, (t - 260) / 2300)) ** 0.8; k = mieszaj(k, MG, floor(mg * 11 + bayer(i, j)) / 11); o.px[q] = k; gl[q] = t;
  }
  // Tusz na sylwetkach: tym słabszy, im dalej.
  const wy = o.px.slice(); for (let j = 0; j < H0; j++) for (let i = 0; i < W0; i++) { const q = j * W0 + i; if (gl[q] > 1e8) continue; let e = 0; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = i + a, Y = j + b; if (X < 0 || Y < 0 || X >= W0 || Y >= H0) continue; const r = gl[Y * W0 + X]; if (r - gl[q] > max(1.4, gl[q] * 0.09)) e = max(e, r > 1e8 ? 0.8 : 0.6); } if (e) wy[q] = mieszaj(o.px[q], OBRYS, e * max(0.2, 1 - gl[q] / 1300)); }
  o.px.set(wy); return o;
}
const H1 = round((WYSOKOSCI.wielkimur ?? 1) * 290 / DZ), W1 = round(1100 / DZ), t0 = Date.now(), n = (k: string, d: number) => +(E[k] ?? d);
const o = rysuj(n('S', 2060), n('KIER', -1), W1, H1, n('RAD', 2.92), n('WZ', 16), n('BOK', 0), n('OB', 0.09), n('EL', -0.035));
if (E.PLIK) { const p = new PNG({ width: o.w, height: o.h }), Q = new Uint32Array(p.data.buffer, p.data.byteOffset, o.w * o.h); for (let i = 0; i < Q.length; i++) Q[i] = o.px[i] || 0xffe0b888; writeFileSync(E.PLIK, PNG.sync.write(p)); }
else writeFileSync('public/widoki/rys/wielkimur.bin', zapiszRysunek(o));
console.log(o.w, o.h, Date.now() - t0, 'ms');
