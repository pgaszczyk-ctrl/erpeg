import type { CityMap, Line } from '../map/CityMap';

type Punkt = { x: number; y: number };
/** The street under someone's feet or wheels. A strolling person may use a line shifted off the tram rails. */
export type Ulica = Pick<Line, 'pts' | 'width'>;
/** `i` = place on the street's own polyline (whole number = its vertex), `kier` = the way it is followed. */
type Wezel = Punkt & { l: Ulica; i: number; kier: 1 | -1; s: number };

/** How much of the way already covered is kept (waiting people step back, a dead end turns them round). */
const OGON = 40;
const nast = (i: number, kier: 1 | -1) => (kier > 0 ? Math.floor(i) + 1 : Math.ceil(i) - 1);
const odl = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);

/** The nearest point of a street: distance and its place on the polyline. */
export function rzut(pts: number[], p: Punkt) {
  let d2 = Infinity, i = 0, x = pts[0], y = pts[1];
  for (let n = 2; n < pts.length; n += 2) {
    const ax = pts[n - 2], ay = pts[n - 1], dx = pts[n] - ax, dy = pts[n + 1] - ay, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / len)) : 0;
    const qx = ax + dx * t, qy = ay + dy * t, e = (qx - p.x) ** 2 + (qy - p.y) ** 2;
    if (e < d2) { d2 = e; i = n / 2 - 1 + t; x = qx; y = qy; }
  }
  return { d: Math.sqrt(d2), i, x, y };
}

/**
 * A way along the streets that grows ahead of whoever follows it: vertex by vertex, and at the end of one street
 * onto the next one that meets it. Only a short piece is ever kept, so it costs the same after 100 m and 100 km.
 */
export class Trasa {
  private w: Wezel[];
  /** The cursor: px along the kept piece. */
  s = 0;

  constructor(l: Ulica, i: number, kier: 1 | -1) {
    const a = Math.max(0, Math.min(l.pts.length / 2 - 1, i)), n = Math.min(l.pts.length / 2 - 2, Math.floor(a)), t = a - n;
    this.w = [{ x: l.pts[n * 2] + (l.pts[n * 2 + 2] - l.pts[n * 2]) * t, y: l.pts[n * 2 + 1] + (l.pts[n * 2 + 3] - l.pts[n * 2 + 1]) * t, l, i: a, kier, s: 0 }];
  }

  private get koniec() { return this.w[this.w.length - 1]; }
  /** Px of known way ahead of the cursor. */
  get zapas() { return this.koniec.s - this.s; }
  /** Px that can still be stepped back. */
  get zaPlecami() { return this.s - this.w[0].s; }

  private dodaj(p: Punkt, l: Ulica, i: number, kier: 1 | -1) {
    const k = this.koniec, d = odl(k, p);
    // A shared vertex: the same spot, only the street changes.
    if (d < 0.01) this.w[this.w.length - 1] = { ...k, l, i, kier };
    else this.w.push({ x: p.x, y: p.y, l, i, kier, s: k.s + d });
  }

  private odcinek(s: number) {
    const w = this.w;
    let n = 1;
    while (n < w.length - 1 && w[n].s < s) n++;
    return n;
  }

  /** Position and direction (unit vector) at `s`, and the street's width there. */
  punkt(s = this.s) {
    const w = this.w;
    if (w.length < 2) return { x: w[0].x, y: w[0].y, dx: 0, dy: 1, szer: w[0].l.width };
    const n = this.odcinek(s), a = w[n - 1], b = w[n], len = b.s - a.s || 1;
    const t = Math.max(0, Math.min(1, (s - a.s) / len));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len, szer: b.l.width };
  }

  /** The cursor follows someone who doesn't ride exactly on the line. Never jumps to a distant part of the way. */
  dogon(p: Punkt, do_: number) {
    let best = Infinity, s = this.s;
    for (let n = Math.max(1, this.odcinek(this.s) - 1); n < this.w.length && this.w[n - 1].s <= this.s + do_; n++) {
      const a = this.w[n - 1], b = this.w[n], len = b.s - a.s;
      if (!len) continue;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)));
      const d = Math.hypot(a.x + (b.x - a.x) * t - p.x, a.y + (b.y - a.y) * t - p.y);
      if (d < best - 1e-6) { best = d; s = a.s + len * t; }
    }
    this.s = Math.max(this.s - do_, Math.min(this.s + do_, s));
    return best;
  }

  /** Make sure `min` px lie ahead. False = the street ends sooner and nothing leads on (`dalej` refused). */
  dopelnij(min: number, dalej?: (t: Trasa) => boolean) {
    for (let guard = 0; this.zapas < min && guard < 200; guard++) {
      const { l, i, kier } = this.koniec, n = nast(i, kier);
      if (n >= 0 && n < l.pts.length / 2) this.dodaj({ x: l.pts[n * 2], y: l.pts[n * 2 + 1] }, l, n, kier);
      else if (!dalej?.(this)) return false;
    }
    // Drop what lies far behind.
    let n = 0;
    while (n < this.w.length - 2 && this.w[n + 1].s < this.s - OGON) n++;
    if (n) this.w.splice(0, n);
    if (this.w[0].s > 1e4) { const od = this.w[0].s; for (const q of this.w) q.s -= od; this.s -= od; }
    return true;
  }

  /** Turn round where the cursor is: back along the way covered, then on along that street. */
  zawroc() {
    const p = this.punkt(), n = this.w.length < 2 ? 0 : this.odcinek(this.s), za = this.w.slice(0, Math.max(1, n));
    const o = za[za.length - 1], k = o.kier, m = nast(o.i, k);
    const start: Wezel = { x: p.x, y: p.y, l: o.l, i: (o.i + m) / 2, kier: -k as 1 | -1, s: 0 };
    this.w = [start];
    this.s = 0;
    for (let j = za.length - 1; j >= 0; j--) this.dodaj(za[j], za[j].l, za[j].i, -za[j].kier as 1 | -1);
  }

  /**
   * At the end of a street: the next one. Streets meet in a shared vertex, in the middle of a longer street, or (world
   * tiles) overlap where the tiles cut them – so the test is the distance to the street, not a common vertex.
   * Prefers going straight on; never turns back by more than ~115°.
   */
  naNastepna(city: Pick<CityMap, 'queryLines'>, pasuje: (l: Line) => boolean, los: () => number, wolne?: (x: number, y: number) => boolean, r = 4) {
    const P = this.koniec, w = this.w;
    let q = w.length - 2;
    while (q > 0 && P.s - w[q].s < 6) q--;
    const o = w[Math.max(0, q)], len = odl(o, P) || 1, hx = (P.x - o.x) / len, hy = (P.y - o.y) / len;
    const opcje: { l: Line; kier: 1 | -1; i: number; x: number; y: number; waga: number }[] = [];
    for (const l of city.queryLines({ x0: P.x - r, y0: P.y - r, x1: P.x + r, y1: P.y + r })) {
      if (!pasuje(l) || l.pts.length < 4) continue;
      const z = rzut(l.pts, P);
      if (z.d > r) continue;
      for (const kier of [1, -1] as const) {
        let n = nast(z.i, kier);
        // A direction from a point a few px further on (the join may sit right at a vertex).
        while (n + kier >= 0 && n + kier < l.pts.length / 2 && Math.hypot(l.pts[n * 2] - z.x, l.pts[n * 2 + 1] - z.y) < 5) n += kier;
        if (n < 0 || n >= l.pts.length / 2) continue;
        const dx = l.pts[n * 2] - z.x, dy = l.pts[n * 2 + 1] - z.y, d = Math.hypot(dx, dy);
        if (d < 5) continue;
        const cos = (dx * hx + dy * hy) / d;
        if (cos < -0.42) continue;
        if (wolne) {
          let ok = true;
          for (let e = Math.min(4, d); ok && e <= Math.min(d, 40); e += 6) ok = wolne(z.x + dx * e / d, z.y + dy * e / d);
          if (!ok) continue;
        }
        opcje.push({ l, kier, i: z.i, x: z.x, y: z.y, waga: (cos + 0.6) ** 2 });
      }
    }
    if (!opcje.length) return false;
    let x = los() * opcje.reduce((a, b) => a + b.waga, 0);
    const c = opcje.find((b) => (x -= b.waga) <= 0) ?? opcje[opcje.length - 1];
    this.dodaj(c, c.l, c.i, c.kier);
    return true;
  }
}
