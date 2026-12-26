// Prawdziwe obrysy (scripts/widoki/osm-obrysy.mjs → .cache/osm.json) jako kształty dla rzeźbiarza.
import { readFileSync } from 'node:fs';
import ClipperLib from 'clipper-lib';
import type { D, Mat } from '../../../src/gen/rzezbiarz';
import type { Cz } from './rzut';
const { abs, max, min, sqrt } = Math;
export type P2 = [number, number];
export interface Obiekt { id: number; g: P2[][]; h: number; m: number; czesc: boolean; nazwa: string; cx: number; cz: number; szer: number; gl: number; pole: number; promien: number }
let dane: Record<string, { w: string; id: number; t: number; p: Record<string, unknown>; g: P2[][] }[]> | undefined;
export const surowe = (id: string) => (dane ??= JSON.parse(readFileSync('.cache/osm.json', 'utf8')))![id] ?? [];
export const pole = (r: P2[]) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/** Budynki i ich części: h = wysokość (0 = nieznana), m = od jakiej wysokości. Kawałki przecięte granicą kafla mapy są złączone. */
export function budynki(id: string, R = 1e9): Obiekt[] {
  const G = new Map<string, { q: (typeof dane & object)[string][number]; g: P2[][][] }>();
  for (const q of surowe(id)) if (q.w === 'buildings' && q.t === 3 && q.g[0]?.length > 3) { const k = `${q.id}|${q.p.kind}|${q.p.height}|${q.p.min_height}`; if (!G.has(k)) G.set(k, { q, g: [] }); G.get(k)!.g.push(q.g); }
  return [...G.values()].map(({ q, g }) => {
    let r = g[0];
    if (g.length > 1) {
      const c = new ClipperLib.Clipper(), w = new ClipperLib.Paths(); for (const z of g) c.AddPaths(z.map((u) => u.map(([x, y]) => ({ X: Math.round(x * 100), Y: Math.round(y * 100) }))), ClipperLib.PolyType.ptSubject, true);
      c.Execute(ClipperLib.ClipType.ctUnion, w, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
      r = (w as { X: number; Y: number }[][]).map((u) => u.map((z) => [z.X / 100, z.Y / 100] as P2)).sort((u, v) => abs(pole(v)) - abs(pole(u)));
    }
    const P = r.flat(), X = P.map((u) => u[0]), Z = P.map((u) => u[1]), x0 = min(...X), x1 = max(...X), z0 = min(...Z), z1 = max(...Z), A = abs(pole(r[0]));
    return { id: q.id, g: r, h: Number(q.p.height) || 0, m: Number(q.p.min_height) || 0, czesc: q.p.kind === 'building_part', nazwa: String(q.p.name ?? ''), cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, szer: x1 - x0, gl: z1 - z0, pole: A, promien: sqrt(A / Math.PI) };
  }).filter((q) => Math.hypot(q.cx, q.cz) < R);
}
/** Odległość od obrysu w rzucie z góry (ujemna w środku; pierścienie wewnętrzne = dziury). */
export function obrys(g: P2[][]) {
  const E: number[] = []; for (const r of g) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (a[0] !== b[0] || a[1] !== b[1]) E.push(a[0], a[1], b[0] - a[0], b[1] - a[1], 1 / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)); }
  return (x: number, z: number) => {
    let d = 1e18, w = false;
    for (let i = 0; i < E.length; i += 5) {
      const ax = x - E[i], az = z - E[i + 1], ex = E[i + 2], ez = E[i + 3], t = max(0, min(1, (ax * ex + az * ez) * E[i + 4])), px = ax - ex * t, pz = az - ez * t, q = px * px + pz * pz; if (q < d) d = q;
      if (az < 0 !== az - ez < 0 && ax < ex * az / ez) w = !w;
    }
    return w ? -sqrt(d) : sqrt(d);
  };
}
export const pudlo = (g: P2[][], y0: number, y1: number, o = 0): Cz['box'] => { const X = g.flat().map((p) => p[0]), Z = g.flat().map((p) => p[1]); return [min(...X) - o, y0, min(...Z) - o, max(...X) + o, y1, max(...Z) + o]; };
/** Obrys podniesiony od y0 do y1 (o = o ile szerszy). */
export const bryla = (g: P2[][], y0: number, y1: number, m: Mat, o = 0): Cz => { const f = obrys(g); return { d: (x, y, z) => max(f(x, z) - o, y0 - y, y - y1), m, box: pudlo(g, y0, y1, o) }; };
/** Dach czterospadowy dokładnie z obrysu: każda ściana daje swoją połać; `do_` = najwyżej tak wysoko. */
export const dachObrysu = (g: P2[][], y0: number, spad: number, do_: number, m: Mat, okap = 0.8): Cz => { const f = obrys(g), n = 1 / sqrt(1 + spad * spad); return { d: (x, y, z) => { const q = f(x, z) - okap; return max((y - y0 + q * spad) * n, y0 - y - 0.4, y - y0 - do_, q); }, m, box: pudlo(g, y0 - 0.4, y0 + do_, okap) }; };
/** Skarpa: ku górze coraz węższa (stopnie piramid, cokoły). */
export const skarpa = (g: P2[][], y0: number, y1: number, cofniecie: number, m: Mat): Cz => { const f = obrys(g), s = cofniecie / (y1 - y0), n = 1 / sqrt(1 + s * s); return { d: (x, y, z) => max((f(x, z) + (y - y0) * s) * n, y0 - y, y - y1), m, box: pudlo(g, y0, y1) }; };
export const C = (d: D, m: Mat, box: Cz['box']): Cz => ({ d, m, box });
/** Bryła zrobiona przy (0, 0): przesunięta i obrócona na swoje miejsce; wzory obracają się razem z nią. */
export function postaw(cz: Cz[], x: number, z: number, kat = 0, y0 = 0): Cz[] {
  const c = Math.cos(kat), s = Math.sin(kat), wx = (a: number, b: number) => (a - x) * c + (b - z) * s, wz = (a: number, b: number) => (b - z) * c - (a - x) * s;
  return cz.map((q) => {
    const w = q.m.w, k = q.m.k, b = q.box, R = [[b[0], b[2]], [b[3], b[2]], [b[0], b[5]], [b[3], b[5]]].map(([u, v]) => [u * c - v * s + x, u * s + v * c + z]), X = R.map((p) => p[0]), Z = R.map((p) => p[1]);
    return { d: (a, y, d) => q.d(wx(a, d), y - y0, wz(a, d)), box: [min(...X), b[1] + y0, min(...Z), max(...X), b[4] + y0, max(...Z)],
      m: { ...q.m, w: w && ((a, y, d, nx, ny, nz) => w(wx(a, d), y - y0, wz(a, d), nx * c + nz * s, ny, nz * c - nx * s)), k: k && ((a, y, d, nx, ny, nz) => k(wx(a, d), y - y0, wz(a, d), nx * c + nz * s, ny, nz * c - nx * s)) } };
  });
}
/** Najdłuższa ściana obrysu: kąt, pod którym stoi budowla (−45°..45°). */
export function kat(g: P2[][]) { const K = new Float64Array(360); const r = g[0]; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.5) continue; const k = ((Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 2)) % 1 + 1) % 1; for (let j = -8; j <= 8; j++) K[(Math.round(k * 360) + j + 360) % 360] += l * (9 - abs(j)); } let n = 0; for (let i = 0; i < 360; i++) if (K[i] > K[n]) n = i; const q = n / 360 * Math.PI / 2; return q > Math.PI / 4 ? q - Math.PI / 2 : q; }
/** Obrys w osiach budowli: środek, pół szerokości i pół głębokości. */
export function wOsiach(g: P2[][], k = kat(g)) { const c = Math.cos(k), s = Math.sin(k), U = g[0].map((p) => p[0] * c + p[1] * s), V = g[0].map((p) => p[1] * c - p[0] * s), u = (min(...U) + max(...U)) / 2, v = (min(...V) + max(...V)) / 2; return { k, x: u * c - v * s, z: u * s + v * c, a: (max(...U) - min(...U)) / 2, b: (max(...V) - min(...V)) / 2 }; }
/** Wzór materiału w osiach budowli obróconej o kąt k. */
export const wOsi = (m: Mat, k: number): Mat => { const c = Math.cos(k), s = Math.sin(k), o = <T>(f?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => T) => f && ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => f(x * c + z * s, y, z * c - x * s, nx * c + nz * s, ny, nz * c - nx * s)); return { ...m, w: o(m.w), k: o(m.k) }; };
export const prost = (x: number, z: number, a: number, b: number, k = 0): P2[] => ([[-a, -b], [a, -b], [a, b], [-a, b]] as P2[]).map(([u, v]) => [u * Math.cos(k) - v * Math.sin(k) + x, u * Math.sin(k) + v * Math.cos(k) + z]);
export const kolo = (x: number, z: number, r: number, n = 24): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, z + Math.sin(i / n * 2 * Math.PI) * r]);
