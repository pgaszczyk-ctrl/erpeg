// Cuda, które stoją też w samym świecie gry jako jeden duży rysunek (scenes/CudaWTerenie.ts), a nie tylko w widoku „Popatrz”.
// Rysunek to ta sama bryła co w widoku (gen/motywy.ts), wypalona w wielkości świata: public/widoki/teren/<id>.bin.
// `bud` = budowla z mapy: staje na jej obrysie i ją zastępuje (promień w metrach, w którym budynki do niej należą);
// `szer` = szerokość wolno stojącego (px mapy); `woda` = stoi w wodzie. Miejsca: cudaWTerenie.json, znalezione na żywej mapie
// przez `node scripts/widoki/teren.mjs` (trzeba powtórzyć po zmianie wielkości albo kształtu bryły).
import MIEJSCA from './cudaWTerenie.json';

export interface WTerenie { motyw?: string; bud?: number; szer?: number; woda?: boolean; /** Środek budowli, gdy punkt cudu leży gdzie indziej. */ cel?: [number, number]; /** Głębokość podstawy w ułamku szerokości. */ gl?: number }
export const W_TERENIE: Record<string, WTerenie> = {
  piramidy: { bud: 60, szer: 300, cel: [29.9773, 31.1325], gl: 0.3 }, tajmahal: { bud: 60, szer: 190, cel: [27.17502, 78.04214] }, eiffel: { bud: 75, szer: 130, cel: [48.85826, 2.2945], gl: 0.5 }, chrystusrio: { bud: 18, szer: 90, cel: [-22.95192, -43.21049] },
  opera: { bud: 110, szer: 220, cel: [-33.85678, 151.2153] }, stonehenge: { szer: 150, cel: [51.17888, -1.82622], gl: 0.6 }, moai: { szer: 190, cel: [-27.1258, -109.2769] }, koloseum: { bud: 100, szer: 300, cel: [41.89021, 12.49223], gl: 0.5 }, akropol: { bud: 45, szer: 160, cel: [37.97153, 23.72664] },
  angkor: { bud: 110, szer: 300, cel: [13.41247, 103.86699] }, chichenitza: { bud: 35, szer: 150, cel: [20.68297, -88.56865], gl: 0.45 }, tikal: { bud: 130, szer: 330, cel: [17.22204, -89.62363] }, teotihuacan: { bud: 110, szer: 300, cel: [19.69247, -98.84351] }, hagiasophia: { bud: 60, szer: 200, cel: [41.00853, 28.97995] },
  sagrada: { bud: 60, szer: 130, cel: [41.40363, 2.17435] }, neuschwanstein: { bud: 80, szer: 160, cel: [47.5576, 10.7498] }, montsaintmichel: { bud: 120, szer: 260, cel: [48.63605, -1.51144], gl: 0.45 }, malbork: { bud: 130, szer: 320, cel: [54.03985, 19.02815] }, borobudur: { bud: 65, szer: 230, cel: [-7.60787, 110.20375], gl: 0.45 },
  persepolis: { szer: 190, cel: [29.9355, 52.8905] }, bled: { motyw: 'kosciolBled', bud: 70, szer: 110, woda: true, cel: [46.3633, 14.0901] },
  delicatearch: { szer: 70 }, baobaby: { szer: 170 }, oldmanstorr: { szer: 170 }, bajkal: { motyw: 'szamanka', szer: 110, woda: true }, navagio: { motyw: 'wrak', szer: 90, cel: [37.85945, 20.62485] }, titicaca: { motyw: 'uros', szer: 150, woda: true }, galapagos: { motyw: 'zolw', szer: 90 }, atakama: { motyw: 'rekaPustyni', szer: 54 }, jokulsarlon: { motyw: 'goraLodowa', szer: 150, woda: true },
};
/** [szerokość, długość geograficzna środka podstawy, szerokość w px mapy, głębokość i szerokość zabudowy, którą zastępuje]. */
export const TEREN_MIEJSCA = MIEJSCA as unknown as Record<string, [number, number, number, number?, number?]>;
export const motywWTerenie = (id: string) => W_TERENIE[id]?.motyw ?? id;
/** Głębokość podstawy (px mapy): tyle rysunek zajmuje na ziemi. */
export const glebokoscWTerenie = (id: string, szer: number) => Math.min(70, Math.max(8, szer * (W_TERENIE[id]?.gl ?? 0.22)));

/** Czy punkt leży przy dużym cudzie (bliżej niż r metrów): bez jaskiń, gangów i łowisk, żeby nic nie stało na piramidzie. */
export function przyDuzymCudzie(city: { toLatLon(x: number, y: number): { lat: number; lon: number } }, x: number, y: number, r = 170) {
  const { lat, lon } = city.toLatLon(x, y);
  if (!Number.isFinite(lat + lon)) return false;
  const k = 111320 * Math.cos(lat * Math.PI / 180);
  // Podstawa leży u dołu rysunku, a sam cud ciągnie się na północ.
  for (const id in TEREN_MIEJSCA) { const [a, b] = TEREN_MIEJSCA[id], dy = (lat - a) * 111320, dx = (lon - b) * k; if (Math.abs(dx) < r && dy < r * 1.4 && dy > -r * 0.7) return true; }
  return false;
}
