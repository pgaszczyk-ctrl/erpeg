// Cuda, które stoją też w samym świecie gry (scenes/CudaWTerenie.ts), a nie tylko w widoku „Popatrz”.
// Budowle stoją na swoich prawdziwych obrysach z OSM, z prawdziwymi wysokościami i w skali mapy (scripts/widoki/teren/budowle.ts),
// wypalone w rzucie gry: public/widoki/teren/<id>.bin. Plik .json zapisuje `node scripts/widoki/teren.mjs [id…]`.
import MIEJSCA from './cudaWTerenie.json';
import { naKladce, odlOdcinka } from '../siedliska/kolizje';
import type { CityMap } from '../map/CityMap';

/** Środek (szerokość, długość geograficzna), granice tego, co stoi na ziemi (px mapy od środka: x0, y0, x1, y1) i zastępowane obrysy. */
export interface MiejsceCudu { /** Budowla ciągnąca się kilometrami (Wielki Mur): jej przebieg w px mapy od środka. */ linia?: number[]; ll: [number, number]; r: [number, number, number, number]; strefa: number[][]; /** Cud, do którego należy (piramidy to trzy osobne bryły). */ cud?: string }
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
/** Chodnik na Wielkim Murze jest znany, zanim wczyta się jego rysunek: kto zapisał grę na murze, na nim się budzi. */
export function ustawKladki(city: CityMap) {
  const ll = city.toLatLon(0, 0), L = Object.values(TEREN_MIEJSCA).filter((q) => q.linia && Math.abs(q.ll[0] - ll.lat) < 1.5 && Math.abs(q.ll[1] - ll.lon) < 1.5).map((q) => {
    const p = city.fromLatLon(q.ll[0], q.ll[1]), k = q.linia!.map((v, i) => v + Math.round(i & 1 ? p.y : p.x)), X = k.filter((_, i) => !(i & 1)), Y = k.filter((_, i) => i & 1);
    return { k, x0: Math.min(...X) - 9, x1: Math.max(...X) + 9, y0: Math.min(...Y) - 9, y1: Math.max(...Y) + 9 };
  });
  if (!L.length) return;
  const doMuru = (x: number, y: number, r: number) => L.some((q) => {
    if (x < q.x0 - r || x > q.x1 + r || y < q.y0 - r || y > q.y1 + r) return false;
    for (let i = 0; i + 3 < q.k.length; i += 2) if (odlOdcinka(x, y, q.k[i], q.k[i + 1], q.k[i + 2], q.k[i + 3]) < r) return true;
    return false;
  });
  // Blanki i ściana, która opada na ekranie o 25 px w dół i 9 w prawo: nic tam nie stanie (stojaki, złoża, tablice), zanim wczyta się rysunek.
  city.podBudowla = (x, y) => doMuru(x, y, 13) || doMuru(x - 4.5, y - 12.5, 13) || doMuru(x - 9, y - 25, 13);
  city.kladka = (x, y) => doMuru(x, y, 7.5) || city.siedliska.some((q) => naKladce(q, x, y));
}
