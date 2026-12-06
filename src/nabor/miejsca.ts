// Where „Nabór do straży” happens, for ANY start spot (design: docs/EXP-LORE_samouczek.md, „Generowanie i nawigacja”).
// Every distance is measured along walkable ground (the same collisions as the hero's feet), never in a straight
// line over walls or rivers. Each point has a stand-in when no fitting place lies within reach.
import { PX_PER_M, distToPolyline, type CityMap, type Place } from '../map/CityMap';
import { NABOR } from '../content/nabor';

type Pt = { x: number; y: number };
type Mapa = Pick<CityMap, 'isFree' | 'places'> & Partial<Pick<CityMap, 'surfaceAt' | 'query'>>;

/** Room for the hero's feet (the same box the walk checks). */
export const wolne = (c: Pick<CityMap, 'isFree'>, x: number, y: number) => c.isFree(x, y + 4, 3, 2);

/** Straight walk without hitting anything (3 px steps). */
export function prosto(c: Pick<CityMap, 'isFree'>, a: Pt, b: Pt) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
  for (let i = 1; i <= n; i++) if (!wolne(c, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
  return true;
}

export interface Siatka {
  /** Walking distance (px) from the source to a point, or null when it can't be reached. */
  droga(p: Pt): number | null;
  /** Every reached grid point with its walking distance. */
  punkty: { x: number; y: number; d: number }[];
}

/**
 * Walkable distances from `zrodlo` up to `maksM` metres of walking: a Dijkstra over a grid of `krokM` metres (8
 * neighbours), every edge checked with the hero's collision box. Stops at `limit` points.
 */
export function siatkaDrog(c: Pick<CityMap, 'isFree'>, zrodlo: Pt, maksM: number, krokM: number, limit = 60000): Siatka {
  const step = krokM * PX_PER_M, maks = maksM * PX_PER_M;
  const key = (i: number, j: number) => i * 100003 + j;
  const dist = new Map<number, number>([[key(0, 0), 0]]);
  const punkty: { x: number; y: number; d: number }[] = [];
  // A small binary heap (distance, i, j).
  const h: [number, number, number][] = [[0, 0, 0]];
  const push = (e: [number, number, number]) => { h.push(e); let k = h.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (h[p][0] <= h[k][0]) break; [h[p], h[k]] = [h[k], h[p]]; k = p; } };
  const pop = () => { const top = h[0], last = h.pop()!; if (h.length) { h[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === k) break; [h[m], h[k]] = [h[k], h[m]]; k = m; } } return top; };
  const done = new Set<number>();
  const N: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  while (h.length && punkty.length < limit) {
    const [d, i, j] = pop();
    const k = key(i, j);
    if (done.has(k)) continue;
    done.add(k);
    const a = { x: zrodlo.x + i * step, y: zrodlo.y + j * step };
    punkty.push({ ...a, d });
    for (const [di, dj, w] of N) {
      const ni = i + di, nj = j + dj, nk = key(ni, nj);
      if (done.has(nk)) continue;
      const nd = d + w * step;
      if (nd > maks || nd >= (dist.get(nk) ?? Infinity)) continue;
      const b = { x: zrodlo.x + ni * step, y: zrodlo.y + nj * step };
      if (!wolne(c, b.x, b.y) || !prosto(c, a, b)) continue;
      dist.set(nk, nd);
      push([nd, ni, nj]);
    }
  }
  const droga = (p: Pt) => {
    const gi = Math.round((p.x - zrodlo.x) / step), gj = Math.round((p.y - zrodlo.y) / step);
    let best: number | null = null;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const k = key(gi + di, gj + dj);
      if (!done.has(k)) continue;
      const q = { x: zrodlo.x + (gi + di) * step, y: zrodlo.y + (gj + dj) * step };
      if (!prosto(c, q, p)) continue;
      const dd = dist.get(k)! + Math.hypot(q.x - p.x, q.y - p.y);
      if (best === null || dd < best) best = dd;
    }
    return best;
  };
  return { droga, punkty };
}

/** Free ground in a circle of `r` px round a point (checked on a ring and a cross every few px). */
export function placWolny(c: Pick<CityMap, 'isFree'>, p: Pt, r: number) {
  if (!wolne(c, p.x, p.y)) return false;
  for (const f of [0.35, 0.7, 1]) {
    const n = Math.max(8, Math.round((Math.PI * 2 * r * f) / 6));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (!wolne(c, p.x + Math.cos(a) * r * f, p.y + Math.sin(a) * r * f)) return false;
    }
  }
  return true;
}

/** The recruitment point: ~100 m of walking from the start, with room for three people. Stand-in: nearest free spot. */
export function planNaboru(c: Mapa, start: Pt): { p: Pt; zastepczy: boolean } {
  const s = siatkaDrog(c, start, NABOR.naborM * 1.8, 4, 12000);
  const cel = NABOR.naborM * PX_PER_M;
  let best: { p: Pt; score: number } | null = null;
  for (const q of s.punkty) {
    if (q.d < cel * 0.6) continue;
    if (!placWolny(c, q, 5 * PX_PER_M)) continue;
    const score = Math.abs(q.d - cel);
    if (!best || score < best.score) best = { p: q, score };
  }
  if (best) return { p: best.p, zastepczy: false };
  // Same side of every obstacle: the farthest reachable point with any room, else the start itself.
  const far = [...s.punkty].sort((a, b) => b.d - a.d).find((q) => placWolny(c, q, 3 * PX_PER_M));
  return { p: far ?? start, zastepczy: true };
}

/** A spot by a door with room for a person, on the walkable side (null: none). */
export function obokDrzwi(c: Pick<CityMap, 'isFree'>, door: Pt): Pt | null {
  for (const r of [2.5, 3.5, 5]) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = { x: door.x + Math.cos(a) * r * PX_PER_M, y: door.y + Math.sin(a) * r * PX_PER_M };
    if (wolne(c, p.x, p.y) && prosto(c, door, p)) return p;
  }
  return null;
}

export interface Posterunek { place?: Place; drzwi: Pt; urzednik: Pt; droga: number; zastepczy: boolean }

/**
 * The guard post: a police station, else an office, by walking distance from the recruitment point – first within
 * 500 m, then wider up to 1.5 km. Never refused for being near. Stand-in: a field post on reachable ground.
 */
export function planPosterunku(c: Mapa, od: Pt): Posterunek {
  // The walking grid grows only as far as needed: 500 m first (most towns end here), then the whole 1.5 km.
  let s = siatkaDrog(c, od, NABOR.posterunekOdM * 1.15, 8, 30000);
  const zKind = (kinds: Place['kind'][]) => c.places.filter((p) => kinds.includes(p.kind) && Math.hypot(p.door.x - od.x, p.door.y - od.y) <= NABOR.posterunekDoM * PX_PER_M);
  for (const R of [NABOR.posterunekOdM, 1000, NABOR.posterunekDoM]) {
    if (R > NABOR.posterunekOdM && s.punkty.length < 60000 && !(s as { pelna?: boolean }).pelna) { s = siatkaDrog(c, od, NABOR.posterunekDoM * 1.15, 10, 60000); (s as { pelna?: boolean }).pelna = true; }
    for (const kinds of [['police'], ['office']] as Place['kind'][][]) {
      const cand = zKind(kinds).map((p) => {
        const u = obokDrzwi(c, p.door);
        const d = u ? s.droga(u) : null;
        return { p, u, d };
      }).filter((x) => x.u && x.d !== null && x.d <= R * PX_PER_M).sort((a, b) => a.d! - b.d!);
      if (cand[0]) return { place: cand[0].p, drzwi: cand[0].p.door, urzednik: cand[0].u!, droga: cand[0].d!, zastepczy: false };
    }
  }
  // A field post: about 250 m of walking away (closer is fine), with room for a tent and a clerk.
  const cel = 250 * PX_PER_M;
  const pole = s.punkty.filter((q) => q.d >= 60 * PX_PER_M && q.d <= 600 * PX_PER_M && placWolny(c, q, 5 * PX_PER_M))
    .sort((a, b) => Math.abs(a.d - cel) - Math.abs(b.d - cel))[0]
    ?? [...s.punkty].sort((a, b) => b.d - a.d).find((q) => placWolny(c, q, 3 * PX_PER_M))
    ?? od;
  return { drzwi: pole, urzednik: pole, droga: 'd' in pole ? (pole as { d: number }).d : 0, zastepczy: true };
}

/** Streets the dummy keeps away from (car roads and pedestrian streets – not park paths). */
const ULICE = new Set(['major', 'medium', 'minor', 'service', 'pedestrian']);
/** Soft ground a dummy can be dug into: a lawn or bare earth (owner, 6 Dec 2026: never on a pavement). */
const ZIEMIA = new Set(['trawa', 'piasek', 'pole', 'bloto']);

/**
 * May the training dummy stand here? On grass or earth (also round its foot), and at least NABOR.kuklaOdUlicyM
 * from the edge of any street or paved square (owner, 6 Dec 2026). Maps without ground data say yes.
 */
export function miejsceNaKukle(c: Mapa, p: Pt): boolean {
  if (!c.surfaceAt || !c.query) return true;
  const R = NABOR.kuklaOdUlicyM * PX_PER_M;
  if (!ZIEMIA.has(c.surfaceAt(p.x, p.y))) return false;
  for (const l of c.query({ x0: p.x - R - 40, y0: p.y - R - 40, x1: p.x + R + 40, y1: p.y + R + 40 }).lines) {
    if (ULICE.has(l.kind) && distToPolyline(l.pts, p.x, p.y) - l.width / 2 < R) return false;
  }
  // Paved squares, car parks and road polygons have no line: sample the ground round the dummy.
  for (const f of [0.15, 0.5, 1]) {
    const n = f < 0.5 ? 8 : 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (c.surfaceAt(p.x + Math.cos(a) * R * f, p.y + Math.sin(a) * R * f) === 'asfalt') return false;
    }
  }
  return true;
}

/** The training square: 200–400 m of walking from the post, room for the dummy, the trainer, four recruits and a
 *  line of fire. Stand-in: the nearest reachable open spot (smaller room accepted). */
export function planPlacu(c: Mapa, od: Pt): { p: Pt; zastepczy: boolean } {
  const s = siatkaDrog(c, od, NABOR.placDoM * 1.6, 6, 40000);
  const r = NABOR.placPromienM * PX_PER_M;
  const lo = NABOR.placOdM * PX_PER_M, hi = NABOR.placDoM * PX_PER_M, mid = (lo + hi) / 2;
  const w = s.punkty.filter((q) => q.d >= lo && q.d <= hi).sort((a, b) => Math.abs(a.d - mid) - Math.abs(b.d - mid));
  for (const q of w) if (miejsceNaKukle(c, q) && placWolny(c, q, r)) return { p: q, zastepczy: false };
  // No fitting lawn at 200–400 m: the nearest-to-ideal lawn anywhere in reach, smaller room accepted.
  const wszystkie = [...s.punkty].sort((a, b) => Math.abs(a.d - mid) - Math.abs(b.d - mid));
  for (const f of [1, 0.8, 0.6, 0.45]) {
    const any = wszystkie.find((q) => q.d > 20 * PX_PER_M && miejsceNaKukle(c, q) && placWolny(c, q, r * f));
    if (any) return { p: any, zastepczy: true };
  }
  // Last resort (no lawn at all within reach): any open ground.
  for (const f of [0.8, 0.6, 0.45]) {
    const any = [...s.punkty].sort((a, b) => Math.abs(a.d - mid) - Math.abs(b.d - mid)).find((q) => q.d > 20 * PX_PER_M && placWolny(c, q, r * f));
    if (any) return { p: any, zastepczy: true };
  }
  return { p: od, zastepczy: true };
}
