import { distToPolyline, PX_PER_M, type CityMap, type Building } from './CityMap';
import type { Rura09 } from './rury09';

export interface Podworko {
  x: number;
  y: number;
  dx: number;
  dy: number; // half span in world pixels
  seed: number;
  plot: boolean;
}

type Point = { x: number; y: number };
const d2 = (p: Point, x: number, y: number) => (p.x - x) ** 2 + (p.y - y) ** 2;

// Tags are preferred. With no address or type a compact house also needs
// neighbouring homes and a residential street, never just a forest track.
export function residential(m: CityMap,b: Building) {
  const tags=b.architecture?.tags;
  if(tags?.amenity||tags?.historic)return false;
  const kind=tags?.building;
  if(kind&&kind!=='yes'&&kind!=='building')
    return /^(house|apartments|residential|detached|semidetached_house|terrace|bungalow|farm)$/.test(kind);
  if(b.addresses.length)return true;
  const x=(b.x0+b.x1)/2,y=(b.y0+b.y1)/2,r=64*PX_PER_M;
  const area=(b.x1-b.x0)*(b.y1-b.y0)/(PX_PER_M*PX_PER_M);
  if(area<62||area>590)return false;
  const {buildings,lines}=m.query({x0:x-r,y0:y-r,x1:x+r,y1:y+r});
  return buildings.filter(h=>!h.open&&!h.name).length>=4&&
    lines.some(l=>l.kind==='minor'&&!l.bridge&&distToPolyline(l.pts,x,y)<r);
}

/** One owner chunk, including both supports and a margin for trees on the boundary.
 * Only residential-scale buildings. Try the rear/side wall away from the door. */
export function podworka(
  m: CityMap,
  x0: number,
  y0: number,
  size: number,
  trees: Point[],
  pipes: Rura09[],
  dots: number,
  extras: Point[],
) {
  const out: Podworko[] = [];
  const houses = m
    .buildingsIn({ x0, y0, x1: x0 + size, y1: y0 + size })
    .filter(
      (b) =>
        !b.open &&
        !b.name &&
        b.rings.length &&
        b.seed % 3 !== 0 &&
        b.x1 - b.x0 < 110 &&
        b.y1 - b.y0 < 110 &&
        b.levels <= 5 && residential(m,b),
    )
    .sort((a, b) => a.seed - b.seed);
  if (!houses.length) return out;
  const doors = m.places.filter(({ door: p }) => p.x > x0 - 40 && p.y > y0 - 40 && p.x < x0 + size + 40 && p.y < y0 + size + 40);
  for (const b of houses) {
    if (out.length >= 5) break;
    const ring = b.rings[0];
    const cx = (b.x0 + b.x1) / 2,
      cy = (b.y0 + b.y1) / 2;
    if (cx < x0 || cx >= x0 + size || cy < y0 || cy >= y0 + size) continue;
    // Quantise the bearing, so the two posts keep their world positions on a quarter turn.
    walls: for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const vx = ring[i] - ring[j],
        vy = ring[i + 1] - ring[j],
        len = Math.hypot(vx, vy);
      if (len < 18) continue;
      const mx = (ring[i] + ring[j]) / 2,
        my = (ring[i + 1] + ring[j + 1]) / 2;
      for (const gap of [19, 28]) {
        const off = (((my - cy) * vx - (mx - cx) * vy > 0 ? 1 : -1) * gap) / len;
        const x = Math.round(mx - off * vy),
          y = Math.round(my + off * vx);
        if (x < x0 + 34 || x > x0 + size - 34 || y < y0 + 34 || y > y0 + size - 34) continue;
        if (
          out.some((p) => d2(p, x, y) < 78 ** 2) ||
          doors.some((p) => d2(p.door, x, y) < 62 ** 2) ||
          m.tablice.some((p) => d2(p, x, y) < 52 ** 2) ||
          m.przyOdkryciu(x, y) ||
          (b.door && d2(b.door, x, y) < 26 ** 2)
        )
          continue;
        if (
          m.surfaceAt(x, y) !== 'trawa' ||
          m.areaKindsAt(x, y).some((k) => ['park', 'cemetery', 'industrial', 'forest', 'pitch', 'allotments'].includes(k))
        )
          continue;
        const dx = Math.abs(vx) > Math.abs(vy) ? 18 : 9,
          dy = (vx * vy < 0 ? -1 : 1) * (dx === 18 ? 9 : 18);
        const lines = m.query({ x0: x - 40, y0: y - 40, x1: x + 40, y1: y + 40 }).lines;
        // Check the whole span, not just its ends. Margins exceed half the sample spacing.
        let clear = true;
        for (let n = -4; n <= 4; n++) {
          const a = x + (dx * n) / 4,
            c = y + (dy * n) / 4;
          if (
            m.surfaceAt(a, c) !== 'trawa' ||
            m.buildingWithin(a, c, 7) ||
            m.isBlocked(a, c) ||
            lines.some((l) => distToPolyline(l.pts, a, c) < l.width / 2 + 9) ||
            pipes.some((l) => distToPolyline(l.pts, a * dots, c * dots) < 7 * dots) ||
            trees.some((t) => (t.x - a * dots) ** 2 + (t.y - c * dots) ** 2 < (12 * dots) ** 2) ||
            extras.some((t) => d2(t, a, c) < 16 ** 2)
          ) {
            clear = false;
            break;
          }
        }
        if (clear) {
          out.push({ x, y, dx, dy, seed: b.seed >>> 0, plot: (b.seed >>> 4) % 4 === 0 });
          break walls;
        }
      }
    }
  }
  return out;
}
