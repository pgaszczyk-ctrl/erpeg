import { CityMap, PX_PER_M as m, distToPolyline } from './CityMap';
import { rng } from '../rng';
import { kto } from './sektory';
import range from './zasieg-stad.json';

const chamois = new Set(range.chamois);
export function region(lat: number, lon: number) {
  const row = range.sheep[Math.floor((90 - lat) * 4)] ?? [],
    x = (lon + 180) * 4;
  let sheep = false;
  for (let i = 0; i < row.length; i += 2)
    if (x >= row[i] && x < row[i + 1]) {
      sheep = true;
      break;
    }
  const u = Math.floor(((180 + lon) / 360) * 512),
    v = Math.floor((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 256);
  return { sheep, chamois: chamois.has(v * 512 + u) };
}
type Point = { x: number; y: number };
export type Animal = Point & {
  ox: number;
  oy: number;
  phase: number;
  heading: number;
  stride: number;
  running: boolean;
  jump: number;
  turn: number;
};
export type Herd = Point & {
  goat: boolean;
  members: Animal[];
  goal: Point;
  time: number;
  next: number;
  alarm: number;
  random: () => number;
  ground: Ground;
};
const forbidden = new Set([
  'water',
  'glacier',
  'paved',
  'pitch',
  'parking',
  'plaza',
  'residential',
  'industrial',
  'farmland',
  'allotments',
]);
const rock = new Set(['rock']);
const meadow = new Set(['grass']);
const brush = new Set(['forest', 'scrub']);
const radius = 48 * m;
export const cell = 180 * m;

// Quantised footprint checks. Sampled only along the next short stride, with
// a 2 px margin to cover rounding and keep feet clear of trail edges.
export class Ground {
  private map: CityMap;
  private center: Point;
  private goat: boolean;
  private pass = new Map<number, boolean>();
  private lines: CityMap['lines'];
  constructor(map: CityMap, center: Point, goat: boolean) {
    this.map = map;
    this.center = center;
    this.goat = goat;
    const r = radius + 10;
    this.lines = map.query({ x0: center.x - r, y0: center.y - r, x1: center.x + r, y1: center.y + r }).lines;
  }
  free(x: number, y: number) {
    const c = this.map;
    if ((x - this.center.x) ** 2 + (y - this.center.y) ** 2 > radius * radius) return false;
    x = Math.round(x);
    y = Math.round(y);
    const key = (x - Math.floor(this.center.x)) * 512 + y - Math.floor(this.center.y);
    const known = this.pass.get(key);
    if (known !== undefined) return known;
    const tr = c.terrain!,
      zone = tr.zoneAt(x, y);
    const ok =
      Number.isFinite(tr.heightAt(x, y)) &&
      tr.slopeAt(x, y) < (this.goat ? 0.92 : 0.42) &&
      !c.areaOfKindAt(x, y, forbidden) &&
      !c.atFall(x, y) &&
      !c.przeszkoda?.(x, y) &&
      (zone > 0 || !c.areaOfKindAt(x, y, brush)) &&
      (this.goat || (!c.areaOfKindAt(x, y, rock) && (zone === 1 || c.areaOfKindAt(x, y, meadow)))) &&
      !this.lines.some(
        (l) =>
          x >= l.x0 - 3 &&
          x <= l.x1 + 3 &&
          y >= l.y0 - 3 &&
          y <= l.y1 + 3 &&
          distToPolyline(l.pts, x, y) < l.width / 2 + 2.6,
      ) &&
      !c.buildingWithin(x, y, 3) &&
      !c.nearWater(x, y, 2.4);
    if (this.pass.size >= 4096) this.pass.clear();
    this.pass.set(key, ok);
    return ok;
  }
  walk(a: Point, dx: number, dy: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let i = 1; i <= n; i++) if (!this.free(a.x + (dx * i) / n, a.y + (dy * i) / n)) return false;
    return true;
  }
}
export function generate(city: CityMap, i: number, j: number): Herd | null {
  const tr = city.terrain;
  // The cell's own numbers in the sector that owns it: the same herd whichever map it is seen from.
  const { kx, ky } = kto(city, cell, i, j);
  // Thin suitable cells independently of the member RNG. Avoid a herd on every ledge.
  if (!tr || city.loch || rng(Math.imul(kx, 73856093) ^ Math.imul(ky, 19349663))() >= 0.25) return null;
  const r = rng(Math.imul(kx, 83492791) ^ Math.imul(ky, 19349663) ^ 0x42c7f),
    ox = (i + 0.5) * cell,
    oy = (j + 0.5) * cell;
  const { lat, lon } = city.toLatLon(ox, oy),
    allowed = region(lat, lon);
  if (!allowed.chamois && !allowed.sheep) return null;
  for (let k = 0; k < 16; k++) {
    const x = ox + (r() - 0.5) * cell * 0.64,
      y = oy + (r() - 0.5) * cell * 0.64;
    const zone = tr.zoneAt(x, y),
      s = tr.slopeAt(x, y);
    if (!Number.isFinite(s) || s > 0.86) continue;
    const rocky = city.areaOfKindAt(x, y, rock);
    const goat = allowed.chamois && (rocky || zone === 2 || (zone === 1 && s > 0.45));
    if (
      !goat &&
      !(
        allowed.sheep &&
        !rocky &&
        s < 0.34 &&
        (zone === 1 ||
          (zone === 0 && tr.zoneHeight(x, y) > -750 && city.areaOfKindAt(x, y, meadow) && tr.heightAt(x, y) > 450))
      )
    )
      continue;
    const origin = { x, y },
      ground = new Ground(city, origin, goat);
    if (!ground.free(x, y)) continue;
    const members: Animal[] = [],
      n = goat ? 2 + Math.floor(r() * 6) : 8 + Math.floor(r() * 18);
    for (let tries = 0; tries < n * 6 && members.length < n; tries++) {
      const angle = r() * 2 * Math.PI,
        d = Math.sqrt(r()) * (goat ? 15 : 8 + Math.sqrt(n) * 1.85) * m;
      const dx = Math.cos(angle) * d,
        dy = Math.sin(angle) * d;
      if (members.some((a) => (a.ox - dx) ** 2 + (a.oy - dy) ** 2 < 65) || !ground.free(x + dx, y + dy)) continue;
      members.push({
        x: x + dx,
        y: y + dy,
        ox: dx,
        oy: dy,
        phase: r() * 7,
        heading: r() * Math.PI * 2,
        stride: r(),
        running: false,
        jump: 0,
        turn: 0,
      });
    }
    if (members.length >= (goat ? 2 : 8))
      return { x, y, goat, ground, members, goal: origin, time: 0, next: 2 + r() * 4, alarm: 0, random: r };
  }
  return null;
}

export function simulate(h: Herd, dt: number, px: number, py: number) {
  h.time += dt;
  h.alarm = Math.max(0, h.alarm - dt);
  const herd = h.members;
  let x = 0,
    y = 0,
    near = Infinity;
  for (const a of herd) {
    x += a.x;
    y += a.y;
    near = Math.min(near, (px - a.x) ** 2 + (py - a.y) ** 2);
  }
  x /= herd.length;
  y /= herd.length;
  const alert = near < ((h.goat ? 15 : 10) * m) ** 2;
  if (alert && h.alarm < 1.6) {
    const dir = Math.atan2(y - py, x - px);
    h.alarm = 3.1;
    h.next = h.time + 4;
    const range = 22 * m;
    for (const turn of [0, 0.62, -0.62, 1.3, -1.3]) {
      const gx = x + Math.cos(dir + turn) * range,
        gy = y + Math.sin(dir + turn) * range;
      const d = Math.max(1, Math.hypot(gx - h.x, gy - h.y) / (30 * m));
      const target = { x: h.x + (gx - h.x) / d, y: h.y + (gy - h.y) / d };
      if (h.ground.free(target.x, target.y)) {
        h.goal = target;
        break;
      }
    }
  } else if (h.time > h.next) {
    const dir = h.random() * Math.PI * 2,
      d = (3 + 10 * h.random()) * m;
    h.goal = { x: h.x + Math.cos(dir) * d, y: h.y + Math.sin(dir) * d };
    h.next = h.time + 8 + 7 * h.random();
  }
  for (const a of herd) {
    const t = h.time + a.phase,
      panic = h.alarm > 0;
    a.jump = Math.max(0, a.jump - dt);
    a.running = false;
    if (!panic && t % 7 < 3.2) continue;
    const jitter = panic ? 1 : 3;
    const dx = h.goal.x + a.ox + jitter * Math.cos(t * 0.56) - a.x,
      dy = h.goal.y + a.oy + jitter * Math.sin(t * 0.56) - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.4) continue;
    const step = Math.min(dist, dt * m * (panic ? (h.goat ? 7 : 5.2) : 1.24) * (0.9 + 0.03 * a.phase));
    const angle = Math.atan2(dx, dy);
    for (const turn of [0, 0.75 * (Math.sign(a.turn) || 1), -0.75 * (Math.sign(a.turn) || 1), 1.35, -1.35]) {
      const vx = Math.sin(angle + turn) * step,
        vy = Math.cos(angle + turn) * step;
      if (!h.ground.walk(a, vx, vy)) continue;
      // Preserve a small gap when the formation bends around an obstacle.
      if (
        herd.some((b) => {
          if (b === a) return false;
          const x = a.x - b.x,
            y = a.y - b.y;
          return (x + vx) ** 2 + (y + vy) ** 2 < 38 && x * vx + y * vy < 0;
        })
      )
        continue;
      a.heading = angle + turn;
      a.turn = turn;
      a.x += vx;
      a.y += vy;
      a.running = true;
      a.stride += step / (m * 1.95);
      if (
        h.goat &&
        panic &&
        !a.jump &&
        Math.floor(t * 1.2) !== Math.floor((t - dt) * 1.2) &&
        h.ground.walk(a, Math.sin(a.heading) * 6, Math.cos(a.heading) * 6)
      )
        a.jump = 0.44;
      break;
    }
  }
}
