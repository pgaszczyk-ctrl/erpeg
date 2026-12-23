// The teleport stone without a browser: reading coordinates, the nearest shore and the landing on real world tiles.
import assert from 'node:assert/strict';
import { openSync, readSync, fstatSync } from 'node:fs';
import { ladowisko, najblizszyLad, odczytajWspolrzedne } from '../../src/teleport';
import { useWorldSource, worldMap, type RangeResponse } from '../../src/map/world';
import { worldMapId } from '../../src/map/worldRules';
import { PX_PER_M, type CityMap } from '../../src/map/CityMap';

const blisko = (t: string, lat: number, lon: number) => {
  const w = odczytajWspolrzedne(t);
  assert(w && Math.abs(w.lat - lat) < 1e-3 && Math.abs(w.lon - lon) < 1e-3, `${t} → ${JSON.stringify(w)}`);
};
blisko('51.24775, 22.56785', 51.24775, 22.56785);
blisko('  (51.24775,22.56785) ', 51.24775, 22.56785);
blisko('-33.8568 151.2153', -33.8568, 151.2153);
blisko('−33.8568, −70.5', -33.8568, -70.5);
blisko('51,24775, 22,56785', 51.24775, 22.56785);
blisko('51,24775 22,56785', 51.24775, 22.56785);
blisko('51,24775; 22,56785', 51.24775, 22.56785);
blisko('51, 22', 51, 22);
blisko(`51°14'51.9"N 22°34'04.3"E`, 51.24775, 22.56786);
blisko('33°51′24″S, 151°12′55″E', -33.8567, 151.2153);
blisko('51.24775° N, 22.56785° E', 51.24775, 22.56785);
blisko('22.5° W 10.25° S', -10.25, -22.5);
blisko('https://www.google.com/maps/place/Zamek/@51.25,22.57,17z/data=!3m1!4b1!4m6!3m5!1s0x0!8m2!3d51.2506!4d22.5724', 51.2506, 22.5724);
blisko('https://www.google.com/maps/@50.0547,19.9354,15z', 50.0547, 19.9354);
blisko('https://maps.google.com/?q=50.0547,19.9354', 50.0547, 19.9354);
for (const zle of ['', 'Lublin', '51.2', '91, 10', '10, 181', '51.2, 22.5, 3', '51°N 22°N', 'https://maps.app.goo.gl/abc']) assert.equal(odczytajWspolrzedne(zle), null, zle);
console.log('✓ współrzędne');

let zapytan = 0;
const [plik, ...punkty] = process.argv.slice(2);
if (plik.startsWith('http')) {
  // The live world map (needs the network): the only way to check a real ocean.
  // Players use the same server: at most ~6 requests a second from here.
  let kolejka = Promise.resolve();
  useWorldSource({ getKey: () => plik, async getBytes(o: number, n: number): Promise<RangeResponse> {
    kolejka = kolejka.then(() => new Promise(ok => setTimeout(ok, 160)));
    await kolejka; zapytan++;
    const r = await fetch(plik, { headers: { Range: `bytes=${o}-${o + n - 1}` } });
    if (r.status !== 206) throw Error(`HTTP ${r.status}`);
    return { data: await r.arrayBuffer() };
  } });
} else {
  const f = openSync(plik, 'r'), rozmiar = fstatSync(f).size;
  useWorldSource({ getKey: () => plik, async getBytes(o: number, n: number): Promise<RangeResponse> {
    const b = Buffer.alloc(Math.min(n, rozmiar - o)); readSync(f, b, 0, b.length, o);
    return { data: b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer };
  } });
}
const mapy = new Map<string, CityMap>();
const mapa = async (lat: number, lon: number) => {
  const id = worldMapId(lat, lon);
  if (!mapy.has(id)) { const [, a, b] = /w:(.+),(.+)/.exec(id)!; const m = worldMap(+a, +b); m.terrain = null as never; mapy.set(id, m); }
  return mapy.get(id)!;
};
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lat - b.lat) * 111.13, (a.lon - b.lon) * 111.32 * Math.cos(a.lat * Math.PI / 180));
for (const p of punkty) {
  const [nazwa, wsp, maks] = p.split('|');
  const cel = odczytajWspolrzedne(wsp)!, t0 = performance.now();
  const lad = await najblizszyLad(cel), w = await ladowisko(cel, mapa);
  const t = Math.round(performance.now() - t0), ile = zapytan; zapytan = 0;
  console.log(`${nazwa}: ląd ${lad ? km(cel, lad).toFixed(3) : '–'} km, lądowanie ${w ? `${km(cel, w).toFixed(3)} km (${w.lat.toFixed(5)}, ${w.lon.toFixed(5)})` : '–'}, ${t} ms${ile ? `, ${ile} zapytań` : ''}`);
  assert(w, `${nazwa}: a landing`);
  assert(w.city.isFree(w.x, w.y, 4, 4) && w.city.reachesFar(w.x, w.y, 12), `${nazwa}: free and walkable`);
  assert(!w.city.buildingAt(w.x, w.y), `${nazwa}: not in a building`);
  assert(km(cel, w) <= Number(maks), `${nazwa}: near enough`);
}
void PX_PER_M;
