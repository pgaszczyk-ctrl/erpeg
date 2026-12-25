// Cuda, które stoją też w samym świecie gry (scenes/CudaWTerenie.ts), a nie tylko w widoku „Popatrz”.
// Budowle stoją na swoich prawdziwych obrysach z OSM, z prawdziwymi wysokościami i w skali mapy (scripts/widoki/teren/budowle.ts),
// wypalone w rzucie gry: public/widoki/teren/<id>.bin. Plik .json zapisuje `node scripts/widoki/teren.mjs [id…]`.
import MIEJSCA from './cudaWTerenie.json';

/** Środek (szerokość, długość geograficzna), granice tego, co stoi na ziemi (px mapy od środka: x0, y0, x1, y1) i zastępowane obrysy. */
export interface MiejsceCudu { ll: [number, number]; r: [number, number, number, number]; strefa: number[][]; /** Cud, do którego należy (piramidy to trzy osobne bryły). */ cud?: string }
export const TEREN_MIEJSCA = MIEJSCA as unknown as Record<string, MiejsceCudu>;

export function wWielokacieP(P: number[], x: number, y: number) {
  let w = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > y !== P[j + 1] > y && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) w = !w;
  return w;
}
/** Czy punkt leży przy dużym cudzie (bliżej niż r metrów od podstawy): bez jaskiń, gangów i łowisk, żeby nic nie stało na piramidzie. */
export function przyDuzymCudzie(city: { toLatLon(x: number, y: number): { lat: number; lon: number } }, x: number, y: number, r = 90) {
  const { lat, lon } = city.toLatLon(x, y);
  if (!Number.isFinite(lat + lon)) return false;
  const k = 111320 * Math.cos(lat * Math.PI / 180), M = 1.92;
  for (const id in TEREN_MIEJSCA) {
    const { ll: [a, b], r: [x0, y0, x1, y1] } = TEREN_MIEJSCA[id], dy = (a - lat) * 111320, dx = (lon - b) * k;
    // Bryła ciągnie się na ekranie na północ od podstawy.
    if (dx > x0 / M - r && dx < x1 / M + r && dy > y0 / M - r * 1.4 && dy < y1 / M + r) return true;
  }
  return false;
}
