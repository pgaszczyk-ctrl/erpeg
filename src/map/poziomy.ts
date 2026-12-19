type Point = { x: number; y: number };
export type Level = -1 | 0 | 1;
export function ease(t: number) {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
}

// Position, not a timer: a reversal or a reload at either mouth gives the same view.
// The floor comes into view first. Daylight remains for the first five metres.
export function tunnelLight(depthM: number) {
  return { floor: ease(depthM / 6), darkness: ease((depthM - 5) / 10) };
}

// Taper the stone paving into the existing path beyond each mouth.
export const apronLengthM = 13.5;
export function apronWidthM(outwardM: number) {
  return 5.4 - outwardM * 0.21;
}

export class Axis {
  readonly segments;
  key?: string;
  readonly piers: number[] = [];
  readonly points: Point[];
  readonly bounds;
  readonly rise: number;
  readonly length: number;
  readonly width: number;
  readonly level: Level;
  readonly start: number;
  readonly end: number;
  constructor(points: Point[], width: number, level: Level, start = 0, end = 0, rise = 7) {
    this.points = points;
    this.rise = rise;
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    this.bounds = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    this.width = width;
    this.level = level;
    this.start = start;
    this.end = end;
    let s = 0;
    this.segments = points.slice(1).map((b, i) => {
      const a = points[i],
        len = Math.hypot(b.x - a.x, b.y - a.y);
      const seg = { ...a, s, len, u: (b.x - a.x) / len, v: (b.y - a.y) / len };
      s += len;
      return seg;
    });
    this.length = s;
  }
  at(s: number, d = 0) {
    const a = this.segments.find((a) => s <= a.s + a.len) ?? this.segments[this.segments.length - 1];
    return { x: a.x + (s - a.s) * a.u - d * a.v, y: a.y + (s - a.s) * a.v + d * a.u };
  }
  // Extend the terminal tangents to distinguish a portal crossing from a side entry.
  project(x: number, y: number) {
    let best = Infinity,
      s = 0,
      d = 0;
    for (let i = 0; i < this.segments.length; i++) {
      const a = this.segments[i],
        dx = x - a.x,
        dy = y - a.y;
      const t = dx * a.u + dy * a.v,
        h = dy * a.u - dx * a.v;
      const beyond = t < 0 ? t : Math.max(0, t - a.len),
        dd = h * h + beyond * beyond;
      if (dd >= best) continue;
      best = dd;
      // Beyond an internal vertex, signed perpendicular distance alone
      // would admit a point far beyond a sharp bend.
      d = (t < 0 && i > 0) || (t > a.len && i + 1 < this.segments.length) ? Math.sign(h || 1) * Math.sqrt(dd) : h;
      s = a.s + t - ((t < 0 ? i > 0 : i < this.segments.length - 1) ? beyond : 0);
    }
    return { s, d };
  }
  // Exaggerated vertical projection in the 2.5D view, independent of OSM layer.
  lift(s: number) {
    return this.height(s) * 1.95;
  }
  height(s: number) {
    return this.level === 1 ? this.rise * ease(s / (this.start || 1)) * ease((this.length - s) / (this.end || 1)) : 0;
  }
  inside(s: number, d: number, margin = 0) {
    return s >= 0 && s <= this.length && Math.abs(d) <= this.width - margin;
  }
}

export type Span = { pts: Point[]; level: 1 | -1; kind: string; layer: number; cutA?: boolean; cutB?: boolean };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const last = (a: Point[]) => a[a.length - 1];
function flip(a: Span): Span {
  return { ...a, pts: a.pts.slice().reverse(), cutA: a.cutB, cutB: a.cutA };
}
function clean(s: Span, m: number) {
  const pts = s.pts.filter((p, i, v) => Number.isFinite(p.x + p.y) && (!i || dist(p, v[i - 1]) > 0.1 * m));
  return { ...s, pts };
}
function compatible(a: Span, b: Span) {
  return a.level === b.level && a.layer === b.layer && a.kind === b.kind;
}
// A buffered MVT can contain a reversed prefix, an entire second copy,
// or a few metres of overlap on either side of the actual tile boundary.
function join(a: Span, b: Span, m: number): Span | undefined {
  const x = new Axis(a.pts, 0, a.level),
    y = new Axis(b.pts, 0, b.level);
  const close = (p: Point) => {
    const q = x.project(p.x, p.y);
    return Math.abs(q.d) < 1.3 * m && q.s >= -m && q.s <= x.length + m;
  };
  if (b.pts.every(close) && close(y.at(y.length / 2))) return a;
  const p = last(a.pts),
    q = y.project(p.x, p.y),
    u = x.segments.at(-1)!,
    v = y.segments.find((t) => t.s + t.len >= q.s);
  if (!v || q.s < -1.3 * m || q.s >= y.length - 0.2 * m || Math.abs(q.d) > 1.3 * m || u.u * v.u + u.v * v.v < 0.84)
    return;
  if (q.s > 2 * m && !close(b.pts[0])) return;
  const tail = b.pts.filter((_, i) => i > 0 && (y.segments[i]?.s ?? y.length) > q.s + 0.2 * m);
  if (tail.length) return { ...a, pts: a.pts.concat(tail), cutB: b.cutB };
}
export function stitch(raw: Span[], m: number) {
  const parts = raw.map((s) => clean(s, m)).filter((s) => s.pts.length > 1);
  // Longest first so a contained, clipped copy cannot become a portal.
  parts.sort(
    (a, b) =>
      dist(b.pts[0], last(b.pts)) - dist(a.pts[0], last(a.pts)) || a.pts[0].x - b.pts[0].x || a.pts[0].y - b.pts[0].y,
  );
  const merged: Span[] = [];
  for (let a of parts) {
    for (let i = 0; i < merged.length; i++) {
      const b = merged[i];
      if (!compatible(a, b)) continue;
      const tolerance = Math.max(100 * m, dist(a.pts[0], last(a.pts)));
      if (
        Math.min(
          dist(a.pts[0], b.pts[0]),
          dist(a.pts[0], last(b.pts)),
          dist(last(a.pts), b.pts[0]),
          dist(last(a.pts), last(b.pts)),
        ) > tolerance
      )
        continue;
      const match =
        join(b, a, m) ?? join(b, flip(a), m) ?? join(flip(b), a, m) ?? join(flip(b), flip(a), m) ?? join(a, b, m);
      if (!match) continue;
      merged.splice(i, 1);
      a = match;
      i = -1;
    }
    merged.push(a);
  }
  const axes = merged.filter((s) => !s.cutA && !s.cutB).map((raw) => ({ raw, a: new Axis(raw.pts, 0, raw.level) }));
  const result: { span: Span; half: number }[] = [];
  while (axes.length) {
    const { raw, a } = axes.shift()!;
    if (a.length < 14 * m || a.length > 2000 * m) continue;
    let half =
      raw.level === -1
        ? 5.4
        : (({ major: 7, medium: 6, minor: 5, service: 4 } as Record<string, number>)[raw.kind] ?? 3);
    let span = raw;
    // A divided road has two coextensive, consistently spaced lanes.
    for (let i = 0; i < axes.length; i++) {
      const b = axes[i].a;
      if (!compatible(raw, axes[i].raw) || Math.abs(b.length - a.length) > Math.min(a.length * 0.15, 22 * m)) continue;
      if (Math.min(dist(a.points[0], b.points[0]), dist(a.points[0], last(b.points))) > 19 * m) continue;
      const reverse = dist(a.at(0), b.at(0)) > dist(a.at(0), b.at(b.length));
      const n = Math.max(6, Math.ceil(a.length / (12 * m)));
      const points: Point[] = [],
        widths: number[] = [];
      for (let j = 0; j <= n; j++) {
        const f = j / n,
          p = a.at(f * a.length),
          q = b.at((reverse ? 1 - f : f) * b.length);
        const w = dist(p, q) / m;
        if (w > 19 || w < 1.6) break;
        widths.push(w);
        points.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      }
      if (points.length !== n + 1 || Math.max(...widths) - Math.min(...widths) > 5) continue;
      span = { ...raw, pts: points };
      half = Math.min(15, half + widths.reduce((x, y) => x + y) / widths.length / 2);
      axes.splice(i, 1);
      break;
    }
    result.push({ span, half });
  }
  return result;
}

type Ground = { heightAt?: (x: number, y: number) => number; road?: (x: number, y: number) => boolean };
export class Crossings {
  readonly axes: Axis[] = [];
  readonly m: number;
  private buckets = new Map<string, Axis[]>();
  private geo?: (x: number, y: number) => { lat: number; lon: number };
  constructor(m: number, geo?: (x: number, y: number) => { lat: number; lon: number }) {
    this.m = m;
    this.geo = geo;
  }
  wycinekDrog(){return {axes:this.axes,buckets:this.buckets};}
  static zWycinka(m:number,d:ReturnType<Crossings['wycinekDrog']>){
    const c=new Crossings(m);
    for(const a of d.axes)Object.setPrototypeOf(a,Axis.prototype);
    Object.assign(c,d);
    return c;
  }
  private cell(n: number) {
    return Math.floor(n / (256 * this.m));
  }
  nearby(x: number, y: number, r = 0) {
    const out = new Set<Axis>();
    for (let i = this.cell(x - r); i <= this.cell(x + r); i++)
      for (let j = this.cell(y - r); j <= this.cell(y + r); j++)
        for (const a of this.buckets.get(i + ',' + j) ?? []) {
          const b = a.bounds,
            pad = 40 * this.m + r;
          if (x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad) out.add(a);
        }
    return out;
  }
  near(x: number, y: number, r = 0) {
    return this.nearby(x, y, r).size > 0;
  }
  add(raw: Span[], ground: Ground = {}) {
    const m = this.m;
    for (const { span, half } of stitch(raw, m)) {
      const core = new Axis(span.pts, half * m, span.level),
        mid = core.at(core.length / 2);
      if (
        [...this.nearby(mid.x, mid.y)].some((a) => {
          const q = a.project(mid.x, mid.y);
          return (
            a.level === span.level &&
            a.inside(q.s, q.d) &&
            Math.abs(a.length - a.start - a.end - core.length) < Math.max(3 * m, 0.05 * core.length)
          );
        })
      )
        continue;
      const rise = Math.min(7, Math.max(2.5, (core.length / m) * 0.1));
      const ramp = (s: number, dir: number) => {
        if (span.level < 0) return 0;
        const p = core.at(s),
          q = core.at(s + dir * 36 * m);
        const h = ground.heightAt;
        const gain = h ? h(q.x, q.y) - h(p.x, p.y) : 0;
        return (
          m * Math.min((core.length / m) * 0.45, 44, Math.max(8, (rise - (Number.isFinite(gain) ? gain : 0)) / 0.16))
        );
      };
      const start = ramp(0, -1),
        end = ramp(core.length, 1);
      const points = span.pts.slice();
      if (start) points.unshift(core.at(-start));
      if (end) points.push(core.at(core.length + end));
      const a = new Axis(points, half * m, span.level, start, end, rise);
      if (this.geo) {
        // Core midpoint survives cuts, reversal and changes to the terrain ramps.
        const ll = this.geo(mid.x, mid.y);
        a.key = ll.lat.toFixed(6) + ',' + ll.lon.toFixed(6);
      }
      if (span.level === 1) {
        const n = Math.max(1, Math.round(core.length / (31 * m)));
        for (let i = 0; i <= n; i++) {
          const s = start + 3 * m + (i * (core.length - 6 * m)) / n;
          if (!this.occupied(a, s, ground.road)) a.piers.push(s);
        }
      }
      const b = a.bounds,
        pad = 40 * m;
      this.axes.push(a);
      for (let i = this.cell(b.x0 - pad); i <= this.cell(b.x1 + pad); i++)
        for (let j = this.cell(b.y0 - pad); j <= this.cell(b.y1 + pad); j++) {
          const k = i + ',' + j;
          if (!this.buckets.has(k)) this.buckets.set(k, []);
          this.buckets.get(k)!.push(a);
        }
    }
  }
  private occupied(a: Axis, s: number, road?: Ground['road']) {
    if (!road) return false;
    for (const side of [-1, 1])
      for (const offset of [-2, 0, 2]) {
        const p = a.at(s + offset * this.m, side * a.width);
        if (road(p.x, p.y)) return true;
      }
    return false;
  }
  clearRoads(a: Axis, road: NonNullable<Ground['road']>) {
    for (let i = a.piers.length - 1; i >= 0; i--) if (this.occupied(a, a.piers[i], road)) a.piers.splice(i, 1);
  }
  tunnelPaving(x: number, y: number) {
    for (const a of this.nearby(x, y))
      if (a.level === -1) {
        const { s, d } = a.project(x, y),
          out = Math.max(-s, s - a.length, 0) / this.m;
        if (out <= apronLengthM && Math.abs(d) <= (out === 0 ? 10 : apronWidthM(out)) * this.m) return true;
      }
    return false;
  }
  matches(pts: number[], unit: number, level: Level) {
    if (pts.length < 4) return false;
    for (const a of this.nearby(pts[0] * unit, pts[1] * unit)) {
      if (a.level !== level) continue;
      const start = a.project(pts[0] * unit, pts[1] * unit),
        finish = a.project(pts.at(-2)! * unit, pts.at(-1)! * unit);
      // A street running across the deck's footprint remains a ground road,
      // including when it consists of several short vector fragments.
      if (Math.abs(finish.s - start.s) < Math.abs(finish.d - start.d) * 1.6) continue;
      let ok = true;
      for (let i = 0; i < pts.length; i += 2) {
        const { s, d } = a.project(pts[i] * unit, pts[i + 1] * unit);
        if (Math.abs(d) > a.width || s < a.start - 3 * this.m || s > a.length - a.end + 3 * this.m) {
          ok = false;
          break;
        }
      }
      if (ok) return true;
    }
    return false;
  }
  at(level: unknown, x: number, y: number, key?: string) {
    if (level !== 1 && level !== -1) return;
    let best: Axis | undefined,
      distance = Infinity;
    for (const a of this.nearby(x, y))
      if (level === a.level) {
        const { s, d } = a.project(x, y);
        if (!a.inside(s, d)) continue;
        let error = Math.abs(d);
        if (key && a.key) {
          const [lat, lon] = key.split(',').map(Number),
            [u, v] = a.key.split(',').map(Number);
          error = 111320 * Math.hypot(lat - u, (lon - v) * Math.cos((lat * Math.PI) / 180));
          if (error > 8) continue;
        }
        if (error < distance) {
          best = a;
          distance = error;
        }
      }
    return best;
  }
  restore(level: unknown, x: number, y: number, key?: string): Level {
    return this.at(level, x, y, key)?.level ?? 0;
  }
  pillar(x: number, y: number, margin = 0) {
    // Collision runs for every actor and each corner of the feet, including
    // path searches. Read one bucket directly without allocating a Set.
    const group = this.buckets.get(this.cell(x) + ',' + this.cell(y));
    if (!group) return false;
    for (const a of group)
      if (a.piers.length) {
        const b = a.bounds,
          pad = a.width + 2 * this.m + margin;
        if (x < b.x0 - pad || x > b.x1 + pad || y < b.y0 - pad || y > b.y1 + pad) continue;
        const { s, d } = a.project(x, y);
        if (
          Math.abs(Math.abs(d) - a.width) <= 1.5 * this.m + margin &&
          a.piers.some((p) => Math.abs(p - s) <= 1.65 * this.m + margin)
        )
          return true;
      }
    return false;
  }
  step(level: Level, x: number, y: number, tx: number, ty: number, margin: number, current?: Axis): Level | null {
    let active = current ?? this.at(level, x, y);
    if (level && !active) return null;
    const n = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / this.m));
    for (let i = 1; i <= n; i++) {
      const px = x + ((tx - x) * i) / n,
        py = y + ((ty - y) * i) / n;
      if (active) {
        const { s, d } = active.project(px, py);
        if (Math.abs(d) > active.width - margin) return null;
        if (s < 0 || s > active.length) active = undefined;
      } else {
        for (const a of this.nearby(px, py)) {
          const { s, d } = a.project(px, py);
          if (!a.inside(s, d, margin)) continue;
          const prev = a.project(px - (tx - x) / n, py - (ty - y) / n);
          if ((prev.s < 0 || prev.s > a.length) && Math.abs(prev.d) <= a.width - margin) {
            active = a;
            break;
          }
        }
      }
      if (!active && this.pillar(px, py, margin)) return null;
    }
    return active?.level ?? 0;
  }
}
