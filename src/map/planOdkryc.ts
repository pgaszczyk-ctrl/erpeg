import type { CityMap, RodzajOdkrycia } from './CityMap';
type Rect = { x0: number; y0: number; x1: number; y1: number };
type Candidate = { x: number; y: number; score: number; name: string; post: boolean };
type Entry = [number, number, RodzajOdkrycia, string, string];
const kinds: RodzajOdkrycia[] = ['zapasy', 'zawor', 'depesza'];
const roads = new Set(['major', 'medium', 'minor', 'pedestrian', 'path', 'track', 'service']);

// Allow space for the socket on every side, including at a junction.
export function clearVerge(city: CityMap, x: number, y: number) {
  return !city.roadAt(x,y) && !city.roadAt(x+2,y) && !city.roadAt(x-2,y) &&
    !city.roadAt(x,y+2) && !city.roadAt(x,y-2);
}

// The cell, not a feature number or tile, owns a single reward. The support
// window includes the entire search radius, entrances and a walkability margin.
// Postpone cells straddling a seam until both sides are present.
export function discoveryPlan(city: CityMap, m: number, excluded: (city: CityMap, x: number, y: number) => unknown) {
  const planned = new Map<string, boolean>();
  const step = 310,
    latStep = step / 111132,
    pad = 196 * m;
  // Original POI locations are stable even if a streamed building's selected
  // door depends on which adjacent streets were loaded when it was first seen.
  const sites = city.places.length ? city.places.map((p) => p.door) : city.serviceSites;
  return (box: Rect) => {
    const points: Entry[] = [];
    const corners = [box.x0 - pad, box.x1 + pad].flatMap((x) =>
      [box.y0 - pad, box.y1 + pad].map((y) => city.toLatLon(x, y)),
    );
    const ys = corners.map((p) => p.lat),
      xs = corners.map((p) => p.lon);
    for (let row = Math.floor(Math.min(...ys) / latStep); row <= Math.floor(Math.max(...ys) / latStep); row++) {
      const lat = (row + 0.5) * latStep,
        lonStep = step / (111413 * Math.cos((lat * Math.PI) / 180));
      if (!(lonStep > 0)) continue;
      for (let col = Math.floor(Math.min(...xs) / lonStep); col <= Math.floor(Math.max(...xs) / lonStep); col++) {
        const id = 'disc:' + row + ':' + col;
        if (planned.has(id)) continue;
        const { x: cx, y: cy } = city.fromLatLon(lat, (col + 0.5) * lonStep);
        const area = { x0: cx - pad, y0: cy - pad, x1: cx + pad, y1: cy + pad };
        if (!city.ready(area)) continue;
        planned.set(id, true);
        if (planned.size > 512) planned.delete(planned.keys().next().value!);
        if ([...city.odkrycia.query(area)].some((p) => p.id === id)) continue;
        const { lines, buildings } = city.query(area);
        // Rural footpaths, isolated shelters and highway service areas are not towns.
        const homes = new Set(
          buildings.filter((b) => !b.open).map((b) => Math.round(b.x0 / m) + ',' + Math.round(b.y0 / m)),
        );
        if (homes.size < 6) continue;
        const seed = (Math.imul(row, 73856093) ^ Math.imul(col, 19349663)) >>> 0;
        const candidates: Candidate[] = [];
        function add(x: number, y: number, bonus: number, name = '', post = false) {
          const d = Math.hypot(x - cx, y - cy) / m;
          if (d <= 122) candidates.push({ x: Math.round(x), y: Math.round(y), score: d - bonus, name, post });
        }
        for (const p of city.posts) add(p.x, p.y, 110, '', true);
        for (const l of lines) {
          if (!roads.has(l.kind) || l.bridge || l.pass || l.elevated) continue;
          const p = l.pts;
          for (let i = 0; i + 3 < p.length; i += 2) {
            const dx = p[i + 2] - p[i],
              dy = p[i + 3] - p[i + 1],
              len = Math.hypot(dx, dy);
            if (len < 2 * m) continue;
            const t = Math.max(0, Math.min(1, ((cx - p[i]) * dx + (cy - p[i + 1]) * dy) / (len * len)));
            const bonus = ['major', 'medium', 'pedestrian'].includes(l.kind) ? 95 : l.name ? 15 : 0;
            // Work from the edge (roads have different widths). Try past the corner
            // when the nearest point is inside a crossing. Reverse lines give the same set.
            const side = ((seed & 1) ? 1 : -1) * (dx > 0 || (!dx && dy > 0) ? 1 : -1);
            const verge = l.width/2 + (1.7 + (seed % 7)/10)*m;
            for (const sign of [side,-side]) for (const shift of [0, -12, 12]) {
              const u = t + shift*m/len;
              if (u < 0 || u > 1) continue;
              add(p[i]+dx*u-sign*dy*verge/len, p[i+1]+dy*u+sign*dx*verge/len,
                bonus + (sign === side ? 2 : 0), l.name || '');
            }
          }
        }
        const doors = sites.filter((p) => Math.abs(p.x - cx) < pad && Math.abs(p.y - cy) < pad);
        const old = [...city.odkrycia.query(area)].filter((p) => p.id.startsWith('lub:'));
        for (const { x, y, name, post } of candidates
          .sort((a, b) => a.score - b.score || a.x - b.x || a.y - b.y)
          .slice(0, 48)) {
          if (old.some((p) => Math.hypot(p.x - x, p.y - y) < 95 * m) || !city.insideCity(x, y) || excluded(city, x, y))
            continue;
          if (doors.some((p) => Math.hypot(p.x - x, p.y - y) < 48 * m)) continue;
          if (city.osobliwe.some((p) => Math.hypot(p.x - x, p.y - y) < 36 * m)) continue;
          if (!city.isFree(x, y, 5, 5) || city.isBlocked(x,y) || !city.nearPath(x, y)) continue;
          if (!clearVerge(city,x,y)) continue;
          const land = city.areaKindsAt(x, y);
          if (land.some((k) => ['cemetery', 'water', 'military', 'farmland'].includes(k))) continue;
          if (!city.reachesFar(x, y, 24)) continue;
          const kind = post ? 'poczta' : land.includes('park') ? 'zapasy' : kinds[seed % 3];
          city.addDiscovery(x, y, kind, name, id);
          points.push([x, y, kind, name, id]);
          break;
        }
      }
    }
    return points;
  };
}
