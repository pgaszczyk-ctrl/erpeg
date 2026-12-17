import { distToPolyline, pointInRings, type Building, type CityMap, type Line, type Place } from './CityMap';

/** Older maps stored only the school name. New maps keep the OSM subtype in the existing education field. */
export function przedszkole(p: Pick<Place, 'kind' | 'name' | 'isced'>) {
  if(p.kind!=='school')return false;
  if (p.isced && /(?:^|[;, ])(?:[1-9]|secondary|high_school)(?:$|[;, ])/i.test(p.isced))return false;
  return /^(?:0|0[012]|kindergarten|preschool)$/i.test(p.isced ?? '') ||
    /przedszkol|kindergarten|pre[- ]?school|école maternelle/i.test(p.name);
}
export function miejsceNauki(p: Place) { return p.kind === 'library' || przedszkole(p); }

export type Wieza = { x: number; y: number; r: number };

/** Plan once in map space. The complete eaves and stairs must fit within solid roof. */
export function wiezeNauki(b: Building, places: Place[], city: CityMap, width: (l: Line) => number): Wieza[] {
  const edge = b.rings[0];
  const { buildings, lines } = city.query(b);
  const close = (r: number[]) => r.concat(r[0], r[1]);
  const walls = b.rings.map(close);
  const neighbours = buildings.filter(n => n.id !== b.id && !n.open).map(n => ({
    rings: n.rings, walls: n.rings.map(close),
  }));
  const doors = places.filter(p => p.building === b).map(p => p.door);
  const towers: Wieza[] = [];
  const narrow = Math.min(b.x1-b.x0,b.y1-b.y0) < 14;
  const corners = Array.from({length:edge.length/2}, (_,i) => i*2);
  const distance = (i: number) => Math.min(...doors.map(d=>Math.hypot(d.x-edge[i],d.y-edge[i+1])));
  if (doors.length) corners.sort((i,j)=>distance(i)-distance(j));
  // Largest fitting corner first. Small sites get just one short turret, or the coloured façade.
  for (const r of narrow ? [2.8] : [6.25, 4.5, 2.8]) {
    const gap = r + .6;
    for (const i of corners) {
      const prev = (i + edge.length - 2) % edge.length, next = (i + 2) % edge.length;
      const ax = edge[prev] - edge[i], ay = edge[prev+1] - edge[i+1];
      const bx = edge[next] - edge[i], by = edge[next+1] - edge[i+1];
      const a = Math.hypot(ax, ay), d = Math.hypot(bx, by);
      if (!a || !d) continue;
      const ux = ax/a + bx/d, uy = ay/a + by/d;
      const sin = Math.abs(ax*by - ay*bx) / (a*d);
      if (sin < .45) continue;
      const x = edge[i] + ux*gap/sin, y = edge[i+1] + uy*gap/sin;
      const near = (w: number[]) => distToPolyline(w, x, y) < gap - .001;
      if (!pointInRings(b.rings, x, y) || walls.some(near)) continue;
      if (doors.some(p => Math.hypot(x-p.x, y-p.y) < gap + 5)) continue;
      if (towers.some(p => Math.hypot(x-p.x, y-p.y) < 3*(r+p.r))) continue;
      if (neighbours.some(n => pointInRings(n.rings,x,y) || n.walls.some(near))) continue;
      if (lines.some(l => distToPolyline(l.pts,x,y) < gap + width(l)/2)) continue;
      towers.push({ x, y, r });
      if (towers.length === 2 || r < 4) return towers;
      break;
    }
    if (towers.length && r < 6) break;
  }
  return towers;
}
