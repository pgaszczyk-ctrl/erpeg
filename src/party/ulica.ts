// Plan ulicy wokół walki drużyny (docs/sql/party_wrogowie.sql): 80 × 80 kratek po 2 m, od północnego zachodu wierszami. Serwer rusza wrogami,
// więc bez planu przechodziliby przez budynki i bili przez ściany. Generator: wywołujący liczy po kawałku.
import { PX_PER_M as M, type CityMap } from '../map/CityMap';
import type { PlanUlicy } from './combatProtocol';

const N = 80, BOK = 2 * M;

export function* planUlicy(city: CityMap, x: number, y: number, sciana: (x: number, y: number) => boolean): Generator<undefined, PlanUlicy> {
  const x0 = x - N / 2 * BOK, y0 = y - N / 2 * BOK, a = city.toLatLon(x0, y0), b = city.toLatLon(x0 + N * BOK, y0 + N * BOK);
  let bits = '', n = 0;
  for (let i = 0; i < N * N; i++) {
    const cx = x0 + (i % N + 0.5) * BOK, cy = y0 + (Math.floor(i / N) + 0.5) * BOK;
    // Zajęta, gdy ściana zasłania środek albo przynajmniej dwa z czterech rogów wnętrza (cienka palisada też się liczy).
    let zle = sciana(cx, cy) ? 2 : 0;
    for (let k = 0; k < 4 && zle < 2; k++) if (sciana(cx + (k % 2 ? 0.32 : -0.32) * BOK, cy + (k < 2 ? -0.32 : 0.32) * BOK)) zle++;
    n = n * 2 + (zle < 2 ? 1 : 0);
    if (i % 4 === 3) { bits += n.toString(16); n = 0; }
    if (i % 16 === 15) yield;
  }
  return { w: N, h: N, lat: a.lat, lon: a.lon, dlat: (a.lat - b.lat) / N, dlon: (b.lon - a.lon) / N, bits };
}
