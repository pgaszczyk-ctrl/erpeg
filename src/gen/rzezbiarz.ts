// Rzeźbiarz: małe bryły 3D z prostych kształtów → jeden obrazek w pikselach (światło z lewej z góry, sześć tonów, tuszowy obrys),
// w tym samym stylu co reszta gry. Używany raz, przy przygotowaniu widoku cudu świata (gen/motywy.ts). Bez DOM-u i Phasera.
// Układ: x w prawo, y w górę, z ku patrzącemu; ziemia na y = 0. Jednostki dowolne – liczy się kadr {x0,x1,y0,y1}.
import { bayer, hash, hex, mieszaj, nowy, rgb, szum, OBRYS, type Obraz } from './wspolne';

/** Odległość punktu od bryły (ujemna w środku). */
export type D = (x: number, y: number, z: number) => number;
export interface Mat { /** O ile bliżej patrzącego (m) liczy się ta część przy zasłanianiu bohatera. */ glab?: (x: number, z: number) => number; /** Ziemia pod nogami: chodnik i ściany w dół (rysowane osobno pod resztą). */ podloga?: boolean; /** Schody: po nich można wejść (scripts/widoki/teren/rzut.ts). */ schody?: boolean; /** Barwa. */ c: string; /** Zmiana jasności w punkcie (wzory, spoiny, okna). */ w?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number; /** Inna barwa w punkcie (0 = zwykła). */ k?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number; /** Świeci sam z siebie. */ swieci?: boolean; /** Bez kreski na brzegu (grunt, woda, piana). */ bezTuszu?: boolean }
export interface Czesc { d: D; m: Mat; /** Kula ograniczająca [x, y, z, r]: dalej nie trzeba liczyć dokładnie. */ b?: [number, number, number, number]; /** Pień, wieża: walec ograniczający [x, z, promień] bez końca w górę i w dół. */ v?: [number, number, number] }

const { abs, max, min, sqrt, cos, sin, PI } = Math;
/** Math.hypot jest w przeglądarkach kilka razy wolniejszy. */
export const hypot = (a: number, b: number, c = 0) => sqrt(a * a + b * b + c * c);
export const kula = (x: number, y: number, z: number, r: number): D => (a, b, c) => hypot(a - x, b - y, c - z) - r;
export const elipsa = (x: number, y: number, z: number, rx: number, ry: number, rz: number): D => (a, b, c) => { const p = hypot((a - x) / rx, (b - y) / ry, (c - z) / rz); return (p - 1) * min(rx, ry, rz) * (p > 1 ? 1 : 1); };
/** Prostopadłościan: środek podstawy, pół szerokości, wysokość, pół głębokości, zaokrąglenie. */
export const klocek = (x: number, y: number, z: number, hx: number, h: number, hz: number, r = 0): D => { const cy = y + h / 2, hy = h / 2; return (a, b, c) => { const p = abs(a - x) - hx + r, q = abs(b - cy) - hy + r, s = abs(c - z) - hz + r; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(max(p, q, s), 0) - r; }; };
/** Walec albo stożek ścięty od y0 do y1 (promień r u dołu, r2 u góry). */
export const walec = (x: number, z: number, r: number, y0: number, y1: number, r2 = r): D => { const L = y1 - y0, n = L / hypot(L, r2 - r); return (a, b, c) => { const t = max(0, min(1, (b - y0) / L)), q = (hypot(a - x, c - z) - (r + (r2 - r) * t)) * n, h = max(y0 - b, b - y1); return q > 0 && h > 0 ? hypot(q, h) : max(q, h); }; };
/** Graniastosłup foremny o n bokach. */
export const graniak = (x: number, z: number, r: number, y0: number, y1: number, n: number, obrot = 0, r2 = r): D => (a, b, c) => { const px = a - x, pz = c - z, t = max(0, min(1, (b - y0) / (y1 - y0))), R = r + (r2 - r) * t, k = Math.atan2(pz, px) + obrot, s = 2 * PI / n, q = k - Math.round(k / s) * s, d = hypot(px, pz) * cos(q) - R; return max(d * 0.96, y0 - b, b - y1); };
export const kapsula = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, r2 = r): D => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = dx * dx + dy * dy + dz * dz || 1; return (a, b, c) => { const t = max(0, min(1, ((a - x0) * dx + (b - y0) * dy + (c - z0) * dz) / L)); return hypot(a - x0 - dx * t, b - y0 - dy * t, c - z0 - dz * t) - (r + (r2 - r) * t); }; };
/** Obręcz leżąca w płaszczyźnie XY (łuk). */
export const obrecz = (x: number, y: number, z: number, R: number, r: number, rz = r): D => (a, b, c) => { const q = hypot(a - x, b - y) - R; return (hypot(q / r, (c - z) / rz) - 1) * min(r, rz); };
/** Ostrosłup o podstawie prostokątnej. */
export const ostroslup = (x: number, y: number, z: number, hx: number, h: number, hz = hx): D => (a, b, c) => { const n = sqrt(1 + (hx / h) ** 2), m = sqrt(1 + (hz / h) ** 2), t = 1 - (b - y) / h; return max((abs(a - x) - hx * t) / n, (abs(c - z) - hz * t) / m, y - b); };
/** Dach dwuspadowy z kalenicą wzdłuż z (os 'z') albo x. */
export const dach = (x: number, y: number, z: number, hx: number, h: number, hz: number, os: 'x' | 'z' = 'z'): D => (a, b, c) => { const p = os === 'z' ? a - x : c - z, q = os === 'z' ? c - z : a - x, w = os === 'z' ? hx : hz, l = os === 'z' ? hz : hx, n = sqrt(1 + (w / h) ** 2); return max((abs(p) - w * (1 - (b - y) / h)) / n, abs(q) - l, y - b); };
export const suma = (...d: D[]): D => (a, b, c) => { let m = 1e9; for (const f of d) { const v = f(a, b, c); if (v < m) m = v; } return m; };
export const bez = (d: D, ...o: D[]): D => (a, b, c) => { let m = d(a, b, c); for (const f of o) { const v = -f(a, b, c); if (v > m) m = v; } return m; };
export const wspolne = (...d: D[]): D => (a, b, c) => { let m = -1e9; for (const f of d) { const v = f(a, b, c); if (v > m) m = v; } return m; };
/** Miękkie zlanie brył (skały, ciała). */
export const zlane = (k: number, ...d: D[]): D => (a, b, c) => { let m = d[0](a, b, c); for (let i = 1; i < d.length; i++) { const v = d[i](a, b, c), h = max(k - abs(m - v), 0) / k; m = min(m, v) - h * h * k * 0.25; } return m; };
export const przesun = (d: D, x: number, y: number, z: number): D => (a, b, c) => d(a - x, b - y, c - z);
export const obroc = (d: D, kat: number, x = 0, z = 0): D => { const C = cos(kat), S = sin(kat); return (a, b, c) => { const p = a - x, q = c - z; return d(p * C + q * S + x, b, q * C - p * S + z); }; };
/** Obrót w płaszczyźnie obrazu (pochylenie na bok). */
export const pochyl = (d: D, kat: number, x = 0, y = 0): D => { const C = cos(kat), S = sin(kat); return (a, b, c) => { const p = a - x, q = b - y; return d(p * C + q * S + x, q * C - p * S + y, c); }; };
export const skala = (d: D, s: number): D => (a, b, c) => d(a / s, b / s, c / s) * s;
/** Szum przestrzenny 0..1. */
export const szum3 = (x: number, y: number, z: number) => (szum(x + 31.7, y + z * 0.37 + 11) + szum(z + 57.1, y - x * 0.41 + 43)) * 0.5;
/** Nierówna skała: grubość `g`, wielkość guzów `s`; pionowe rozciągnięcie `py`. */
export const skalne = (d: D, g: number, s: number, py = 1): D => (a, b, c) => { const q = d(a, b, c); return q > g * 2.5 ? q - g : q - (szum3(a / s, b / s / py, c / s) - 0.5) * 2 * g - (szum3(a / s * 2.9, b / s / py * 2.9, c / s * 2.9) - 0.5) * g * 0.8; };
/** Powtórzenie wzdłuż x co `co`, od i0 do i1 (włącznie). */
export const rzad = (d: D, co: number, i0: number, i1: number): D => (a, b, c) => { const i = max(i0, min(i1, Math.round(a / co))); return d(a - i * co, b, c); };
export const rzadZ = (d: D, co: number, i0: number, i1: number): D => (a, b, c) => { const i = max(i0, min(i1, Math.round(c / co))); return d(a, b, c - i * co); };
/** Powtórzenie dokoła osi (n kopii; bryła narysowana przy +x). */
export const wkolo = (d: D, n: number, x = 0, z = 0): D => (a, b, c) => { const p = a - x, q = c - z, s = 2 * PI / n, k = Math.atan2(q, p), u = k - Math.round(k / s) * s, r = hypot(p, q); return d(r * cos(u) + x, b, r * sin(u) + z); };

/** Mury z cegieł albo ciosów: spoiny co (w, h). */
export const spoiny = (w: number, h: number, g = 0.12, moc = 0.22) => (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
  if (ny > 0.7) return 0;
  const u = (abs(nz) > abs(nx) ? x : z) / w + (Math.floor(y / h) & 1) * 0.5, v = y / h, fu = u - Math.floor(u), fv = v - Math.floor(v);
  return (fu < g || fv < g * 1.2 ? -moc : 0) + (hash(Math.floor(u) + 500, Math.floor(v) + 500, 3) - 0.5) * 0.16;
};
export const pasy = (h: number, moc = 0.2, s = 0) => (x: number, y: number, z: number) => (szum((y + szum3(x / 9, y / 9, z / 9) * h * 1.6) / h + 40 + s, 3.5) - 0.5) * 2 * moc;
/** Ciemne okna w siatce. */
export const okna = (w: number, h: number, sw = 0.45, sh = 0.55, moc = 0.75) => (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { if (ny > 0.4) return 0; const u = (abs(nz) > abs(nx) ? x : z) / w, v = y / h; return abs(u - Math.floor(u) - 0.5) < sw / 2 && abs(v - Math.floor(v) - 0.5) < sh / 2 ? -moc : 0; };

export interface KadrBryly { /** Kadr liczony od rzutu punktu (0, 0, 0), a nie od środka kadru: do brył oglądanych z różnych stron. */ srodek?: boolean; x0: number; x1: number; y0: number; y1: number; /** Z góry (rad) i z boku (rad). */ gora?: number; bok?: number; /** Głębokość sceny (promień). */ zas?: number; /** Zbieżność: 0 = rzut równoległy, 0,3 = szeroki obiektyw. */ persp?: number;
  /** Barwa i odległości mgły (od środka sceny w głąb). */
  mgla?: { c: string; od: number; do: number; ile?: number };
  /** Zamiast słońca lampy i szczeliny światła (jaskinie): [x, y, z, barwa, moc, zasięg]; `mrok` = jasność poza nimi. */
  swiatla?: [number, number, number, string, number, number][]; mrok?: number;
  /** Barwa tam, gdzie nie ma nic (puste = przezroczyste). */
  pustka?: string; kroki?: number; /** Jak daleko za środek sceny sięga promień. */ dal?: number }

/** Rysuje bryły na wysokość `H` px. Dół obrazka = y0. */
export function wyrzezb(cz: Czesc[], k: KadrBryly, H: number, seed = 1): Obraz {
  const sk = H / (k.y1 - k.y0), W = Math.max(1, Math.round((k.x1 - k.x0) * sk)), o = nowy(W, H), gl = new Float32Array(W * H).fill(1e9), kto = new Int16Array(W * H).fill(-1);
  const g = k.gora ?? 0.12, b = k.bok ?? 0, Z = k.zas ?? max(k.x1 - k.x0, k.y1 - k.y0), cg = cos(g), sg = sin(g), cb = cos(b), sb = sin(b), P = k.persp ?? 0;
  const mx = (k.x0 + k.x1) / 2, my = (k.y0 + k.y1) / 2;
  // Osie kamery w układzie sceny: e1 w prawo, e2 w górę, e3 od sceny do kamery.
  const eps = 0.35 / sk;
  const e1 = [cb, 0, -sb], e3 = [sb * cg, sg, cb * cg], e2 = [-sb * sg, cg, -cb * sg];
  // Światło stałe względem patrzącego: z lewej, z góry, trochę od przodu.
  const lv = [-0.52, 0.66, 0.54], lig = [0, 1, 2].map((i) => e1[i] * lv[0] + e2[i] * lv[1] + e3[i] * lv[2]);
  const n = cz.length; let lista = cz.map((_, i) => i);
  const wszystkie = lista, bufor: number[] = [];
  /** Tylko części, w których kulę trafia półprosta (reszty nie trzeba liczyć przy każdym kroku). */
  const naPromieniu = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, od: number) => { const dh = dx * dx + dz * dz; bufor.length = 0; for (let i = 0; i < n; i++) { const q = cz[i].b, v = cz[i].v; if (v) { const a = v[0] - ox, c = v[1] - oz, t = dh > 1e-9 ? (a * dx + c * dz) / dh : 0, ex = a - dx * t, ez = c - dz * t, R = v[2] * 1.05 + eps * 9; if (ex * ex + ez * ez > R * R || (t < od && a * a + c * c > R * R * 9)) continue; } if (q) { const a = q[0] - ox, b2 = q[1] - oy, c = q[2] - oz, t = a * dx + b2 * dy + c * dz, R = q[3] * 1.05 + eps * 9; if (t < od - R || a * a + b2 * b2 + c * c - t * t > R * R) continue; } bufor.push(i); } lista = bufor; };
  const licz = (x: number, y: number, z: number): number => { let m = 1e9; for (let w = 0; w < lista.length; w++) { const i = lista[w], c = cz[i], q = c.b, v0 = c.v; if (v0) { const e = hypot(x - v0[0], z - v0[1]) - v0[2]; if (e > m) continue; if (e > Z * 0.12) { if (e < m) { m = e; ost = i; } continue; } } if (q) { const e = hypot(x - q[0], y - q[1], z - q[2]) - q[3]; if (e > m) continue; if (e > Z * 0.12) { if (e < m) { m = e; ost = i; } continue; } } const v = c.d(x, y, z); if (v < m) { m = v; ost = i; } } return m; };
  let ost = 0;
  const DAL = k.dal ?? Z * 1.6, KR = k.kroki ?? 110, PU = k.pustka ? hex(k.pustka) : 0, SW = k.swiatla?.map((q) => ({ x: q[0], y: q[1], z: q[2], c: [hex(q[3]) & 255, hex(q[3]) >>> 8 & 255, hex(q[3]) >>> 16 & 255], m: q[4], r: q[5] })), MG = k.mgla ? hex(k.mgla.c) : 0;
  const RAMPA = [0.34, 0.5, 0.68, 0.86, 1.05, 1.24], tony = cz.map((c) => rampa(hex(c.m.c), RAMPA));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = k.x0 + (i + 0.5) / sk - mx, v = k.y1 - (j + 0.5) / sk - my;
    // Start daleko przed sceną; przy zbieżności promień idzie lekko na zewnątrz.
    let dx = -e3[0] + (e1[0] * u + e2[0] * v) * P / Z, dy = -e3[1] + (e1[1] * u + e2[1] * v) * P / Z, dz = -e3[2] + (e1[2] * u + e2[2] * v) * P / Z; const L = hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
    const U = k.srodek ? u + mx : u, V = k.srodek ? v + my : v, ox = (k.srodek ? 0 : mx) + e1[0] * U + e2[0] * V, oy = (k.srodek ? 0 : my) + e1[1] * U + e2[1] * V, oz = e1[2] * U + e2[2] * V;
    let t = P ? Math.max(-Z * 1.6, -Z / P * 0.97) : -Z * 1.6, traf = false;
    naPromieniu(ox, oy, oz, dx, dy, dz, t);
    for (let q = 0; q < KR; q++) { const d = licz(ox + dx * t, oy + dy * t, oz + dz * t); if (d < eps) { traf = true; break; } t += max(eps, d * 0.86); if (t > DAL) break; }
    if (!traf) { if (PU) { o.px[j * W + i] = PU; gl[j * W + i] = Z * 1.6; } continue; }
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, w = ost, c = cz[w];
    if (y < (k.srodek ? -0.5 : k.y0 - 0.01)) continue;
    const h = eps * 1.2, f = c.d; let nx = f(x + h, y, z) - f(x - h, y, z), ny = f(x, y + h, z) - f(x, y - h, z), nz = f(x, y, z + h) - f(x, y, z - h); const N = hypot(nx, ny, nz) || 1; nx /= N; ny /= N; nz /= N;
    const q = j * W + i; gl[q] = t; kto[q] = w;
    let S = max(0, nx * lig[0] + ny * lig[1] + nz * lig[2]);
    // Cień rzucany i zagłębienia.
    if (!SW && S > 0.05) { naPromieniu(x, y, z, lig[0], lig[1], lig[2], 0); let a = eps * 8, ci = 1; for (let r = 0; r < 14; r++) { const d = licz(x + nx * eps * 4 + lig[0] * a, y + ny * eps * 4 + lig[1] * a, z + nz * eps * 4 + lig[2] * a); if (d < eps * 0.7) { ci = 0.3; break; } a += max(eps * 5, d); if (a > Z) break; } S *= ci; }
    lista = wszystkie;
    const zag = max(0, 1 - licz(x + nx * eps * 7, y + ny * eps * 7, z + nz * eps * 7) / (eps * 7));
    let T = 0.3 + S * 0.72 + ny * 0.06 - zag * 0.24 + (c.m.w?.(x, y, z, nx, ny, nz) ?? 0) + (hash(i, j, seed) - 0.5) * 0.05;
    if (c.m.swieci) T = 0.95;
    const in_ = c.m.k?.(x, y, z, nx, ny, nz);
    if (SW && !c.m.swieci) {
      // Każda lampa barwi to, na co świeci; tony zostają w sześciu stopniach.
      let R = k.mrok ?? 0.12, G = R, B = R * 1.15;
      for (const l of SW) { const a = l.x - x, b2 = l.y - y, d2 = l.z - z, e = hypot(a, b2, d2), n2 = max(0, (nx * a + ny * b2 + nz * d2) / e) * 0.8 + 0.2, f2 = l.m * n2 / (1 + (e / l.r) ** 2 * 1.5); R += l.c[0] / 255 * f2; G += l.c[1] / 255 * f2; B += l.c[2] / 255 * f2; }
      const M = max(R, G, B, 0.001), w2 = (c.m.w?.(x, y, z, nx, ny, nz) ?? 0), J = max(0, M * (1 + w2 * 1.3) * (1 - zag * 0.5)), st = Math.floor(min(1.3, J ** 0.8) * 11 + (bayer(i, j) - 0.5) * 0.9) / 11, b3 = in_ || hex(c.m.c);
      o.px[q] = rgb((b3 & 255) * R / M * st, (b3 >>> 8 & 255) * G / M * st, (b3 >>> 16 & 255) * B / M * st);
    } else {
      const to = max(0, min(5, Math.floor(T * 5.3 + (bayer(i, j) - 0.5) * 0.8)));
      o.px[q] = in_ ? rampa(in_, RAMPA)[to] : tony[w][to];
    }
    if (k.mgla) { const u2 = max(0, min(1, (t - k.mgla.od) / (k.mgla.do - k.mgla.od))) * (k.mgla.ile ?? 1); if (u2 > 0) o.px[q] = mieszaj(o.px[q], MG, Math.floor(u2 * 9 + bayer(i, j)) / 9); }
  }
  // Tusz: sylwetka i skoki głębokości.
  const wyn = o.px.slice(), prog = (P ? 0.09 : 0.05) * Z;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i; if (!(o.px[q] >>> 24)) continue;
    if (kto[q] < 0) continue;
    if (cz[kto[q]].m.bezTuszu) { let br = 9; for (let r = 1; r < 9 && br === 9; r++) if (i - r < 0 || i + r >= W || j - r < 0 || !(o.px[q - r] >>> 24) || !(o.px[q + r] >>> 24) || (j + r < H && !(o.px[q + r * W] >>> 24)) || (j - r >= 0 && !(o.px[q - r * W] >>> 24))) br = r; if (br < 9 && br / 9 < bayer(i, j)) wyn[q] = 0; continue; }
    let e = 0;
    for (const [a, c] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = i + a, Y = j + c; if (Y >= H) continue; const r = X < 0 || Y < 0 || X >= W ? (PU ? 0 : 1e9) : gl[Y * W + X]; if (r > 1e8) e = max(e, 0.86); else if (r - gl[q] > prog) e = max(e, SW ? 0.35 : 0.55); }
    if (e && k.mgla) e *= 1 - max(0, min(1, (gl[q] - k.mgla.od) / (k.mgla.do - k.mgla.od))) * 0.9;
    if (e) wyn[q] = mieszaj(o.px[q], OBRYS, e);
  }
  return { w: W, h: H, px: wyn };
}
const pamiecRamp = new Map<number, Uint32Array>();
export function rampa(c: number, R: number[]) {
  let t = pamiecRamp.get(c);
  if (!t) {
    t = new Uint32Array(6); const r = c & 255, g = c >>> 8 & 255, b = c >>> 16 & 255;
    for (let i = 0; i < 6; i++) { const s = R[i], z = Math.max(0, 0.86 - s) * 0.34, w = Math.max(0, s - 1); t[i] = rgb(r * s * (1 - z * 0.5) + w * 46, g * s * (1 - z * 0.3) + w * 34, b * s + z * 56 + w * 8); }
    if (pamiecRamp.size > 4000) pamiecRamp.clear();
    pamiecRamp.set(c, t);
  }
  return t;
}
