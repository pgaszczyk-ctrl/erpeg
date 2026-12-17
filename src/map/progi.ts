import type { CityMap } from './CityMap';
import records from './wodospady.json';

// Flat triples in 1° cells. OSM positions are precise. A GeoNames FLLS record
// can only activate a fall if a mapped channel corroborates its position.
const grid: Record<string, number[]> = records;
export type Fall = { x: number; y: number; vx: number; vy: number; half: number; height: number; lat: number };

export function localFalls(city: CityMap, x: number, y: number, m: number) {
  const ll = city.toLatLon(x, y);
  const out: Fall[] = [];
  if (city.loch || !Number.isFinite(ll.lat + ll.lon)) return out;
  const r = 900 * m;
  const sources: { x: number; y: number; lat: number; height: number }[] = [];
  for (let i = Math.floor(ll.lat) - 1; i <= Math.floor(ll.lat) + 1; i++)
    for (let j = Math.floor(ll.lon) - 1; j <= Math.floor(ll.lon) + 1; j++) {
      const data = grid[i * 360 + j];
      if (!data) continue;
      for (let k = 0; k < data.length; k += 3) {
        const lat = data[k],
          lon = data[k + 1],
          p = city.fromLatLon(lat, lon);
        if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r) sources.push({ ...p, lat, height: data[k + 2] });
      }
    }
  for (const p of sources.sort((a, b) => b.height - a.height)) {
    const osm = p.height >= 0;
    if (!osm && out.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < 120 * m)) continue;
    const search = (osm ? 6 : 15) * m;
    const { lines } = city.query({ x0: p.x - search, y0: p.y - search, x1: p.x + search, y1: p.y + search });
    let cx = p.x,
      cy = p.y,
      vx = 0,
      vy = 1,
      best = search,
      half = 1.5 * m;
    for (const l of lines) {
      if (l.kind !== 'stream' && l.kind !== 'river') continue;
      const a = l.pts;
      for (let k = 2; k < a.length; k += 2) {
        const dx = a[k] - a[k - 2],
          dy = a[k + 1] - a[k - 1],
          len = Math.hypot(dx, dy);
        if (!len) continue;
        const t = Math.max(0, Math.min(1, ((p.x - a[k - 2]) * dx + (p.y - a[k - 1]) * dy) / (len * len)));
        const u = a[k - 2] + t * dx,
          v = a[k - 1] + t * dy,
          d = Math.hypot(u - p.x, v - p.y);
        if (d >= best) continue;
        best = d;
        vx = dx / len;
        vy = dy / len;
        cx = u;
        cy = v;
        half = l.width / 2;
      }
    }
    if (!osm && best === search) continue;
    // Keep the visual axis downhill when a tile reverses a polyline.
    const z = city.terrain;
    if (z && z.heightAt(cx + vx * 8 * m, cy + vy * 8 * m) > z.heightAt(cx - vx * 8 * m, cy - vy * 8 * m)) {
      vx = -vx;
      vy = -vy;
    }
    const neighbour = out.find((f) => Math.hypot(cx - f.x, cy - f.y) < 10 * m);
    if (neighbour && Math.hypot(cx - neighbour.x, cy - neighbour.y) < m) continue;
    out.push({ x: cx, y: cy, vx, vy, half, lat: p.lat, height: p.height > 0 ? p.height : (neighbour?.height ?? 12) });
  }
  return out;
}
