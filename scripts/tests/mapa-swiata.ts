// Prawdziwa mapa świata gry i prawdziwe wysokości w Node (SWIAT=1 w dzungla.mjs, cuda-swiata.mjs).
// Gracze korzystają z tego samego serwera: co najwyżej kilka zapytań na sekundę.
import { createRequire } from 'node:module';
import { useWorldSource, worldMap, type RangeResponse } from '../../src/map/world';
import { worldMapId } from '../../src/map/worldRules';
import { PX_PER_M as M, type CityMap } from '../../src/map/CityMap';
import { Terrain } from '../../src/map/terrain';

const { PNG } = createRequire(process.cwd() + '/')('pngjs');
const SWIAT = 'https://pub-e885d1b5314941a1bc22df18bed8e25d.r2.dev/world-20261103.pmtiles';
const TEREN = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';

async function pobierz(url: string, init?: RequestInit) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, init).catch((e) => { if (i > 4) throw e; return null; });
    if (r?.ok) return r;
    if (i > 4) throw Error(`HTTP ${r?.status} ${url}`);
    await new Promise((ok) => setTimeout(ok, 700 * 2 ** i));
  }
}
let kolejka = Promise.resolve();
useWorldSource({ getKey: () => SWIAT, async getBytes(o: number, n: number): Promise<RangeResponse> {
  kolejka = kolejka.then(() => new Promise((ok) => setTimeout(ok, 120)));
  await kolejka;
  return { data: await (await pobierz(SWIAT, { headers: { Range: `bytes=${o}-${o + n - 1}` } })).arrayBuffer() };
} });
Object.assign(Terrain, { prepared: false });

const png = new Map<string, Promise<Float32Array>>();
/** Mapa świata, na której leży punkt – z wysokościami, jak w grze. */
export function mapaSwiata(lat: number, lon: number): CityMap {
  const [, a, b] = /w:(.+),(.+)/.exec(worldMapId(lat, lon))!;
  const city = worldMap(+a, +b);
  const t = new Terrain((x, y) => city.toLatLon(x, y), M);
  Object.assign(t, { fetchTile(x: number, y: number) {
    const k = `${x}/${y}`;
    if (!png.has(k)) png.set(k, pobierz(`${TEREN}/13/${k}.png`).then((r) => r.arrayBuffer()).then((d) => {
      const { data } = PNG.sync.read(Buffer.from(d));
      return Float32Array.from({ length: 65536 }, (_, i) => data[4 * i] * 256 + data[4 * i + 1] + data[4 * i + 2] / 256 - 32768);
    }));
    return png.get(k);
  } });
  city.terrain = t;
  return city;
}
export { M };
