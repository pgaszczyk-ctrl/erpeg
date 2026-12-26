// Maps of any place on Earth, made from the Protomaps world map (one big
// file of OpenStreetMap vector tiles, read in small pieces). Our own maps
// (Lublin, the region's towns) are prepared ahead in build-map; a world map
// is made while the hero walks: each 1 km tile of the game is made from the
// zoom-15 world tiles under it (see CityMap.world).
//
// Where the world map lives: WORLD_BASE (Cloudflare R2), pinned by WORLD_ARCHIVE
// in worldRules.ts. `?world=<url of a .pmtiles file>` overrides it for tests.

import { lang } from '../i18n';
import { PMTiles, type Source, type RangeResponse } from 'pmtiles';
import { DZUNGLA, pokrycieZSatelity, zarosnietaSkala } from './dzungla';
import { PODKLAD, floraW, wczytajFlore } from './flora';
import { VectorTile, type VectorTileFeature } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { discoveryPlan } from './planOdkryc';
import { punktPamieci } from '../content/miejscaPamieci';
import { przyDuzymCudzie, ustawKladki } from '../content/cudaWTerenie';
import { Crossings, type Span } from './poziomy';
import { Terrain } from './terrain';
import { WORLD_ARCHIVE } from './worldRules';
import { sektorW, wlasciciel } from './sektory';
import { SZOPY } from '../content/budynki';
import { przejazdy, type Droga } from './przejazdy';
import { CityMap, PX_PER_M, type Building, type Place, type SourceSpan, type RawTile, type WorldLoader } from './CityMap';

/** The bucket holding the immutable world map archives (not stored in the repository). */
export const WORLD_BASE = 'https://pub-e885d1b5314941a1bc22df18bed8e25d.r2.dev';
const Z = 15;
// Same open structures omitted by build-map.mjs for Lublin. A canopy's outline is not a wall,
// regardless of its area (the small-shed exception alone blocked large station roofs).
const OPEN_ROOFS = new Set(['roof', 'carport', 'shelter', 'bicycle_parking', 'canopy']);

let pm: Promise<PMTiles> | null = null;

/** The world map file (opened once). */
function worldFile(): Promise<PMTiles> {
  pm ??= (async () => {
    const override = new URLSearchParams(location.search).get('world');
    if (override) return new PMTiles(override);
    if (!WORLD_BASE) throw new Error('Mapa świata nie jest jeszcze gotowa');
    return new PMTiles(`${WORLD_BASE}/${WORLD_ARCHIVE}`);
  })();
  pm.catch(() => (pm = null));
  return pm;
}

/** For tests in Node: read the world map from any source (e.g. a local file). */
export function useWorldSource(src: Source) {
  pm = Promise.resolve(new PMTiles(src));
}
export type { Source, RangeResponse };

function projectSpans(map:CityMap,rows:SourceSpan[]):Span[]{
  return rows.map(([level,kind,layer,path])=>({level,kind,layer,pts:path.map(([lon,lat])=>map.fromLatLon(lat,lon))}));
}
export function installCrossings(map:CityMap){
  const c=map.crossings=new Crossings(PX_PER_M,(x,y)=>map.toLatLon(x,y));
  map.onTile(box=>map.markCrossings(box));
  if(map.sourceSpans.length){
    c.add(projectSpans(map,map.sourceSpans));
    if(map.lines.length)map.markCrossings({x0:map.minX,y0:map.minY,x1:map.width,y1:map.height});
  }
}

const bins=new Set<string>(),supplements=new Map<string,Promise<SourceSpan[]>>();
export function setLevelSources(keys:string[]){bins.clear();for(const k of keys)bins.add(k)}
async function supplement(map:CityMap,north:number,west:number,south:number,east:number){
  const jobs:Promise<SourceSpan[]>[]=[];
  if(!bins.size)return [];
  for(let x=Math.floor(west*10);x<=Math.floor(east*10);x++)for(let y=Math.floor(south*10);y<=Math.floor(north*10);y++){
    const key=x+'_'+y;
    if(!bins.has(key))continue;
    let job=supplements.get(key);
    if(!job){
      job=fetch('map/levels/'+key+'.json').then(r=>{if(!r.ok)throw Error('Missing levels');return r.json() as Promise<SourceSpan[]>});
      if(supplements.size>=16)supplements.delete(supplements.keys().next().value!);
      supplements.set(key,job);
    }
    jobs.push(job.catch(()=>{supplements.delete(key);return []}));
  }
  return projectSpans(map,(await Promise.all(jobs)).flat());
}

/** Low-level projection, also used to read old saves. New arrivals use travel.getSurfaceMap. */
export function worldMap(lat: number, lon: number) {
  const id = `w:${lat.toFixed(4)},${lon.toFixed(4)}`;
  return CityMap.world(id, { lat, lon }, (map) => {
    installCrossings(map);
    map.terrain = new Terrain((x, y) => map.toLatLon(x, y), PX_PER_M);
    ustawKladki(map);
    map.onTile(discoveryPlan(map,PX_PER_M,(c,x,y)=>punktPamieci(c,x,y)||przyDuzymCudzie(c,x,y,14)));
    return worldLoader(map);
  });
}

/** The place a world map id stands for ('w:lat,lon'), or null for our own maps. */
export function worldOrigin(id: string) {
  const m = id.match(/^w:(-?[\d.]+),(-?[\d.]+)$/);
  return m ? { lat: Number(m[1]), lon: Number(m[2]) } : null;
}

// ---------------------------------------------------------------- towns (asked of passers-by)

/** A named town or village near a point: its centre, how far it reaches (m) and how big it is. */
export type Miejscowosc = { name: string; lat: number; lon: number; r: number; size: 'city' | 'town' | 'village' };
const ZASIEG_MIEJSCOWOSCI = { city: 6000, town: 2500, village: 1000 };
const WAGA_MIEJSCOWOSCI = { city: 3, town: 2, village: 1 };
const ZL = 11;
const placesCache = new Map<string, Promise<Miejscowosc[]>>();

/** The towns and villages of one zoom-11 world tile (~12 km), read once. */
function placesOfTile(tx: number, ty: number, lang: 'pl' | 'en') {
  const key = `${tx},${ty},${lang}`;
  let p = placesCache.get(key);
  if (!p) {
    p = (async () => {
      const file = await worldFile();
      const t = await file.getZxy(ZL, tx, ty, AbortSignal.timeout?.(9000));
      if (!t) return [];
      const vt = new VectorTile(new PbfReader(new Uint8Array(t.data)));
      const l = vt.layers.places;
      const out: Miejscowosc[] = [];
      const nn = 2 ** ZL;
      for (let i = 0; l && i < l.length; i++) {
        const f = l.feature(i);
        const pr = f.properties;
        const size = pr.kind === 'locality' && (pr.kind_detail === 'city' || pr.kind_detail === 'town' || pr.kind_detail === 'village') ? pr.kind_detail : null;
        if (!size || !pr.name) continue;
        const q = f.loadGeometry()[0]?.[0];
        if (!q) continue;
        const x = tx + q.x / l.extent, y = ty + q.y / l.extent;
        const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / nn))) * 180) / Math.PI;
        const name = String((lang === 'pl' ? pr['name:pl'] : pr['name:en']) ?? pr.name);
        out.push({ name, lat, lon: (x / nn) * 360 - 180, r: ZASIEG_MIEJSCOWOSCI[size], size });
      }
      return out;
    })();
    p.catch(() => placesCache.delete(key));
    placesCache.set(key, p);
  }
  return p;
}

/**
 * Which town or village (lat, lon) belongs to (bug report 67: 50 km north of Toruń people still said „Toruń”):
 * read only when a passer-by is asked. Inside a town's reach the biggest such town wins; else the nearest,
 * a city counting as 3× nearer and a town 2× (the suburbs of a city belong to it).
 */
export async function nearestLocality(lat: number, lon: number, lang: 'pl' | 'en'): Promise<Miejscowosc | null> {
  const nn = 2 ** ZL;
  const tx = Math.floor(((lon + 180) / 360) * nn);
  const ty = Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * nn);
  const lists = await Promise.all([-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => placesOfTile(tx + dx, ty + dy, lang).catch(() => []))));
  const all = lists.flat();
  const m = (p: Miejscowosc) => Math.hypot((p.lat - lat) * 111_320, (p.lon - lon) * 111_320 * Math.cos((lat * Math.PI) / 180));
  const inside = all.filter((p) => m(p) <= p.r).sort((a, b) => WAGA_MIEJSCOWOSCI[b.size] - WAGA_MIEJSCOWOSCI[a.size] || m(a) - m(b));
  if (inside.length) return inside[0];
  return all.sort((a, b) => m(a) / WAGA_MIEJSCOWOSCI[a.size] - m(b) / WAGA_MIEJSCOWOSCI[b.size])[0] ?? null;
}

/** All towns and villages of the 3×3 zoom-11 tiles round (lat, lon) (~35 km): what milestones point to. */
export async function miejscowosciWokol(lat: number, lon: number, lang: 'pl' | 'en'): Promise<Miejscowosc[]> {
  const nn = 2 ** ZL;
  const tx = Math.floor(((lon + 180) / 360) * nn);
  const ty = Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * nn);
  const lists = await Promise.all([-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => placesOfTile(tx + dx, ty + dy, lang).catch(() => []))));
  return lists.flat();
}

// ---------------------------------------------------------------- low-zoom tiles (city boards)

const kafleCache = new Map<string, Promise<VectorTile | null>>();

/** Any world tile, read once (city boards read zoom 6/8/9 tiles: main roads, built-up land, water, towns). */
export function kafelSwiata(z: number, tx: number, ty: number): Promise<VectorTile | null> {
  const nn = 2 ** z;
  tx = ((tx % nn) + nn) % nn;
  const key = `${z}/${tx}/${ty}`;
  let p = kafleCache.get(key);
  if (!p) {
    p = (async () => {
      if (ty < 0 || ty >= nn) return null;
      const t = await (await worldFile()).getZxy(z, tx, ty);
      return t ? new VectorTile(new PbfReader(new Uint8Array(t.data))) : null;
    })();
    p.catch(() => kafleCache.delete(key));
    kafleCache.set(key, p);
  }
  return p;
}

// ---------------------------------------------------------------- continents (map screen)

/** A land outline: [lat, lon, onTileEdge (1/0)] per point – edges along the tile's border are not coastline. */
export type Lad = Float64Array[];
const landCache = new Map<string, Promise<Lad[] | null>>();

/** The land (Protomaps `earth`) of one low-zoom world tile, for the map screen's continent outlines. */
export function landOfTile(z: number, tx: number, ty: number): Promise<Lad[] | null> {
  const nn = 2 ** z;
  tx = ((tx % nn) + nn) % nn;
  const key = `${z}/${tx}/${ty}`;
  let p = landCache.get(key);
  if (!p) {
    p = (async () => {
      if (ty < 0 || ty >= nn) return null;
      const file = await worldFile();
      const t = await file.getZxy(z, tx, ty);
      if (!t) return null; // not in this world file (test samples): leave it unknown
      const vt = new VectorTile(new PbfReader(new Uint8Array(t.data)));
      const l = vt.layers.earth;
      const out: Lad[] = [];
      for (let i = 0; l && i < l.length; i++) {
        const rings: Lad = [];
        for (const ring of l.feature(i).loadGeometry()) {
          const a = new Float64Array(ring.length * 3);
          ring.forEach((q, j) => {
            const x = tx + q.x / l.extent, y = ty + q.y / l.extent;
            a[j * 3] = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / nn))) * 180) / Math.PI;
            a[j * 3 + 1] = (x / nn) * 360 - 180;
            a[j * 3 + 2] = q.x <= 0 || q.y <= 0 || q.x >= l.extent || q.y >= l.extent ? 1 : 0;
          });
          rings.push(a);
        }
        out.push(rings);
      }
      return out;
    })();
    p.catch(() => landCache.delete(key));
    landCache.set(key, p);
  }
  return p;
}

/** The tiles of zoom `z` covering a lat/lon box (at most 25). */
export function tilesOver(z: number, s: number, w: number, n: number, e: number) {
  const nn = 2 ** z;
  const tx = (lon: number) => Math.floor(((lon + 180) / 360) * nn);
  const ty = (lat: number) => Math.floor(((1 - Math.asinh(Math.tan((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)) / Math.PI) / 2) * nn);
  const out: [number, number][] = [];
  for (let x = tx(w); x <= tx(e); x++) for (let y = ty(n); y <= ty(s); y++) if (out.length < 25) out.push([x, y]);
  return out;
}

/** Already read (for drawing without waiting). */
export function landReady(z: number, tx: number, ty: number) {
  const nn = 2 ** z;
  return landCache.get(`${z}/${((tx % nn) + nn) % nn}/${ty}`);
}

// ---------------------------------------------------------------- tiles

const n = 2 ** Z;
const tileX = (lon: number) => Math.floor(((lon + 180) / 360) * n);
const tileY = (lat: number) => Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
const lonOf = (x: number) => (x / n) * 360 - 180;
const latOf = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;

// ensure() can legitimately return an empty tile outside a regional archive.
// For a transfer we need to distinguish that case from an open field.
const loadedWorld = new WeakMap<CityMap, Set<number>>()
export function worldCovered(city:CityMap,lat:number,lon:number) {
  return loadedWorld.get(city)?.has(tileX(lon)*n+tileY(lat)) ?? false
}

const ROAD: Record<string, string | null> = {
  motorway: 'major', trunk: 'major', primary: 'major', motorway_link: 'major', trunk_link: 'major', primary_link: 'major',
  secondary: 'medium', secondary_link: 'medium', tertiary: 'medium', tertiary_link: 'medium',
  residential: 'minor', unclassified: 'minor', living_street: 'minor', road: 'minor',
  service: 'service', driveway: 'service', track: 'track', pedestrian: 'pedestrian',
  footway: 'path', path: 'path', cycleway: 'path', bridleway: 'path', steps: 'steps',
  // Drawn along the roads already (build-map drops them too).
  sidewalk: null, crossing: null, corridor: null, platform: 'platform',
};

const LANDUSE: Record<string, string> = {
  forest: 'forest', wood: 'forest', scrub: 'scrub', grass: 'grass', grassland: 'grass', meadow: 'grass',
  recreation_ground: 'grass', village_green: 'grass', heath: 'grass', park: 'park', garden: 'park',
  cemetery: 'cemetery', allotments: 'allotments', farmland: 'farmland', orchard: 'orchard', vineyard: 'farmland',
  pitch: 'pitch', stadium: 'pitch', track: 'pitch', playground: 'playground', parking: 'parking',
  pedestrian: 'plaza', platform: 'platform', wetland: 'wetland', marsh: 'wetland', swamp: 'wetland',
  bare_rock: 'rock', scree: 'rock', shingle: 'rock', glacier: 'glacier', sand: 'sand', beach: 'sand', dune: 'sand',
};

/** National parks and nature reserves: not drawn, only kept for CityMap.wChronionym (no vehicle rentals there). */
const CHRONIONE = new Set(['national_park', 'nature_reserve']);

const WATER_LINE: Record<string, string> = { river: 'river', stream: 'stream', canal: 'stream', ditch: 'ditch', drain: 'ditch' };

/** Ferry landings of the world map become ports with a captain (porty.ts sets it on the test server). */
export const PORTY_Z_MAPY = { on: false };

/** World map point of interest → an odd place for the boards' scouting notes (as scripts/tablice/osobliwosci.mjs). */
function rodzajOsobliwosci(p: Record<string, unknown>): string | null {
  switch (String(p.kind ?? '')) {
    case 'ruins': return 'ruiny';
    case 'archaeological_site': return 'stanowisko';
    case 'fortification': case 'fort': case 'bunker': return 'fort';
    case 'technical_monument': return 'zabytek';
    case 'water_tower': return 'wieza';
    case 'windmill': return 'wiatrak';
    case 'watermill': return 'mlyn';
    case 'wayside_shrine': case 'wayside_cross': return 'kapliczka';
    case 'viewpoint': return 'widok';
    default: return null;
  }
}

/** World map point of interest → the game's place. */
function placeKind(p: Record<string, unknown>): Place['kind'] | null {
  if (/\bmc ?donald['’]?s\b/i.test(String(p.name ?? ''))) return 'maker';
  const kind = String(p.kind ?? '');
  const detail = String(p.kind_detail ?? '');
  if (kind === 'car_repair' || detail === 'car_repair') return 'workshop';
  const source=String(p.amenity??detail);
  if (source==='library')return 'library';
  if (source==='kindergarten'||source==='preschool'||kind==='preschool')return 'school';
  const named = !!p.name;
  switch (kind === 'shop' ? detail : kind) {
    case 'supermarket': case 'discount': return 'shop';
    case 'convenience': return named || p.brand || p['name:pl'] || p['name:en'] ? 'shop' : null;
    case 'kindergarten': case 'school': return 'school';
    // Mosques are temples too (report 19 Nov 2026: temples by faith); other faiths stay out until they have a look.
    case 'place_of_worship': return named && (!detail || detail === 'christian' || detail === 'muslim') ? 'church' : null;
    case 'townhall': return named ? 'office' : null;
    case 'hospital': return named ? 'hospital' : null;
    case 'police': return 'police';
    case 'library': return 'library';
    case 'bank': return 'bank';
    case 'university': case 'college': return named ? 'university' : null;
    case 'fuel': case 'pharmacy': return 'alchemist';
    case 'doityourself': case 'hardware': case 'sports': case 'outdoor': return 'gear';
    case 'hotel': case 'hostel': case 'guest_house': case 'motel': return 'hotel';
    case 'camp_site': case 'caravan_site': return 'camp';
    case 'station': case 'bus_station': return named ? 'station' : null;
    case 'ferry_terminal': return PORTY_Z_MAPY.on ? 'port' : null;
    default: return null;
  }
}

/** Unnamed places in the player's language (report #9: „Sklep” in Burgas for an English player too). */
const DEFAULT_NAME_EN: Partial<Record<Place['kind'], string>> = {
  shop: 'Shop', police: 'Police station', library: 'Library', bank: 'Bank', alchemist: 'Petrol station',
  workshop: 'Car workshop', port: 'Ferry pier', gear: 'DIY store', hotel: 'Hotel', camp: 'Campsite',
};
const DEFAULT_NAME: Partial<Record<Place['kind'], string>> = {
  shop: 'Sklep', police: 'Komenda Policji', library: 'Biblioteka', bank: 'Bank', alchemist: 'Stacja paliw',
  workshop: 'Warsztat samochodowy', port: 'Przystań promowa', gear: 'Market budowlany', hotel: 'Hotel', camp: 'Pole namiotowe',
};

/**
 * Turns a building around its middle so its longest wall lies at one of the 8 "pixel" angles (like build-map's G8 for
 * Lublin – owner, 6 Oct 2026: unturned buildings on world maps had ragged, stair-stepped sides). Rings in half-metres;
 * if a corner would land on a road (within 2 m of a road line it wasn't near before), it stays as it is.
 */
const KATY = [0, 26.565, 45, 63.435, 90, 116.565, 135, 153.435];
/** Road segments of a tile in a grid of KRATKA half-metres (each in every cell its box ± 2 m touches). */
const KRATKA = 32;
function roadGrid(segs: number[][]) {
  const g = new Map<number, number[][]>();
  for (const s of segs) {
    const x0 = Math.floor((Math.min(s[0], s[2]) - 4) / KRATKA), x1 = Math.floor((Math.max(s[0], s[2]) + 4) / KRATKA);
    const y0 = Math.floor((Math.min(s[1], s[3]) - 4) / KRATKA), y1 = Math.floor((Math.max(s[1], s[3]) + 4) / KRATKA);
    // A very long segment (a straight road across the tile) in many cells is fine: tiles are 1 km.
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      const k = i * 100003 + j;
      let a = g.get(k);
      if (!a) g.set(k, (a = []));
      a.push(s);
    }
  }
  return g;
}

function straighten(rings: number[][][], roads: Map<number, number[][]>) {
  const r = rings[0];
  const n = r.length;
  if (n < 3) return;
  let best = -1, ang = 0, cx = 0, cy = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = r[i], [bx, by] = r[(i + 1) % n];
    const L = (bx - ax) ** 2 + (by - ay) ** 2;
    if (L > best) [best, ang] = [L, Math.atan2(by - ay, bx - ax)];
    cx += ax / n;
    cy += ay / n;
  }
  const deg = (((ang * 180) / Math.PI) % 180 + 180) % 180;
  let cel = 0, bd = 999;
  for (const k of [...KATY, 180]) if (Math.abs(deg - k) < bd) [bd, cel] = [Math.abs(deg - k), k % 180];
  if (bd < 0.5) return;
  const d = ((cel - deg) * Math.PI) / 180, co = Math.cos(d), si = Math.sin(d);
  const turn = ([x, y]: number[]) => [cx + (x - cx) * co - (y - cy) * si, cy + (x - cx) * si + (y - cy) * co];
  // Only the road segments in the corner's grid cell (all of a tile's were checked: 9 s in Kraków's demo, owner 7.10.2026).
  const near = (x: number, y: number) => (roads.get(Math.floor(x / KRATKA) * 100003 + Math.floor(y / KRATKA)) ?? []).some(([ax, ay, bx, by]) => {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y) < 4; // 2 m
  });
  const turned = rings.map((ring) => ring.map(turn));
  for (let i = 0; i < n; i++) if (near(turned[0][i][0], turned[0][i][1]) && !near(r[i][0], r[i][1])) return;
  turned.forEach((ring, i) => (rings[i] = ring));
}

/** Signed area of a ring in tile coordinates (y down): > 0 for outer rings in vector tiles. */
function ringArea(r: { x: number; y: number }[]) {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j].x - r[i].x) * (r[j].y + r[i].y);
  return a;
}

/** Polygons (outer ring first, then its holes) of a vector tile feature. */
function polygons(f: VectorTileFeature) {
  const out: { x: number; y: number }[][][] = [];
  for (const r of f.loadGeometry()) {
    if (r.length < 4) continue;
    const a = ringArea(r);
    if (a > 0 || !out.length) out.push([r]);
    else out[out.length - 1].push(r);
  }
  return out;
}

/** The game tile loader for a world map: converts the world tiles under each game tile. */
const areaOf = (r: number[][]) => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]);
  return a / 2;
};

function worldLoader(map: CityMap): WorldLoader {
  const k = map.unitPx;
  // Each world tile is converted once; game tiles that share it reuse it.
  const done = new Map<number, Promise<RawTile>>();

  const convert = async (tx: number, ty: number): Promise<RawTile> => {
    const out: RawTile = { a: [], l: [], b: [], p: [], k: [], q: [], o: [] };
    const file = await worldFile();
    const t = await file.getZxy(Z, tx, ty, AbortSignal.timeout?.(14000));
    if (!t) return out;
    const vt = new VectorTile(new PbfReader(new Uint8Array(t.data)));
    let coverage=loadedWorld.get(map)
    if(!coverage)loadedWorld.set(map,coverage=new Set())
    coverage.add(tx*n+ty)
    const lon0 = lonOf(tx), lon1 = lonOf(tx + 1), lat0 = latOf(ty), lat1 = latOf(ty + 1);
    // Tile coordinates → map units (half-metres), as CityMap stores them. Rounded in the sector the tile's middle lies
    // in (sektory.ts): a wall or a road is the same shape on every map it is seen from, not half a metre off, so
    // whatever is planned round it (camps, scenes, doors) comes out the same too.
    const srodek = map.fromLatLon((lat0 + lat1) / 2, (lon0 + lon1) / 2);
    const s = sektorW(map, srodek.x, srodek.y);
    const obcy = s && s.id !== map.id ? s : null;
    const proj = (ext: number) => (q: { x: number; y: number }) => {
      const p = map.fromLatLon(lat0 + (lat1 - lat0) * (q.y / ext), lon0 + (lon1 - lon0) * (q.x / ext));
      if (!obcy) return [Math.round(p.x / k), Math.round(p.y / k)];
      return [(Math.round((obcy.ax * p.x + obcy.bx) / k) * k - obcy.bx) / obcy.ax / k, (Math.round((obcy.ay * p.y + obcy.by) / k) * k - obcy.by) / obcy.ay / k];
    };
    const flat = (pts: number[][]) => {
      const o: number[] = [];
      let px = 0, py = 0;
      for (const [x, y] of pts) {
        if (o.length && x === px && y === py) continue;
        o.push(o.length ? x - px : x, o.length ? y - py : y);
        px = x;
        py = y;
      }
      return o;
    };
    // Stable ids: the world tile, the layer and the feature's number in it.
    const idOf = (layer: number, i: number) => ((tx * n + ty) * 8 + layer) * 2 ** 20 + (i % 2 ** 20);

    const layer = (name: string) => vt.layers[name];
    const each = (name: string, f: (feat: VectorTileFeature, i: number, pr: (q: { x: number; y: number }) => number[]) => void) => {
      const l = layer(name);
      if (!l) return;
      const pr = proj(l.extent);
      for (let i = 0; i < l.length; i++) f(l.feature(i), i, pr);
    };

    // The satellite first (dzungla.ts); in the tropics it also decides about one huge "bare rock" under forest.
    // Without that tile (test samples, no network) the map stays as OSM has it.
    const kd = 2 ** (Z - DZUNGLA.zoom);
    const tropik = Math.abs(lat0) < DZUNGLA.zwrotnik, dziko = (layer('buildings')?.length ?? 0) <= DZUNGLA.maksBudynkow;
    const [satelita] = await Promise.all([kafelSwiata(DZUNGLA.zoom, Math.floor(tx / kd), Math.floor(ty / kd)).catch(() => null), wczytajFlore((lat0 + lat1) / 2, (lon0 + lon1) / 2)]);
    const zSatelity = (k: string) => pokrycieZSatelity(satelita, Z, tx, ty, k);
    const lasSat = zSatelity('forest'), las = tropik ? lasSat : [];
    {
      // The whole world (owner, 24 Dec 2026: „najpierw satelita, potem osm”): what the satellite sees lies under every OSM
      // area of this tile (areas are painted by id, so these ids are the lowest). Towns keep their lawns, not wild woods.
      const pr = proj(1), id0 = idOf(0, 0) - 12, f = floraW((lat0 + lat1) / 2, (lon0 + lon1) / 2);
      const dodaj = (k: number, kind: string, r: [number, number][][]) => { if (r.length) out.a.push([id0 + k, kind, ...r.map((q) => flat(q.map(([x, y]) => pr({ x, y }))))]); };
      const golo = zSatelity('barren'), trawa = zSatelity('grassland'), krzaki = zSatelity('scrub');
      const pusto = !lasSat.length && !golo.length && !trawa.length && !krzaki.length && !zSatelity('farmland').length;
      const calosc: [number, number][][] = [[[0, 0], [1, 0], [1, 1], [0, 1]]];
      if (f?.podklad === PODKLAD.gola) dodaj(0, 'bare', calosc);
      else if (f?.podklad === PODKLAD.lod) dodaj(0, 'snow', calosc);
      else if (pusto && dziko && f?.podklad === PODKLAD.las) dodaj(id0 % 3 ? 0 : 1, 'forest', calosc);
      else if (pusto && dziko && f?.podklad === PODKLAD.krzewy) dodaj(0, 'scrub', calosc);
      dodaj(2, 'grass', f?.podklad === PODKLAD.gola || f?.podklad === PODKLAD.lod ? [...trawa, ...zSatelity('farmland')] : []);
      dodaj(3, 'bare', golo);
      dodaj(4, 'snow', zSatelity('glacier'));
      if (dziko) {
        dodaj(5, 'scrub', krzaki);
        // Never the id of a needle forest (Podloze09).
        dodaj((id0 + 7) % 3 ? 7 : 8, 'forest', lasSat);
      }
    }
    // Salt flats (Uyuni, Etosha) are tagged as wetland: white crust there, not reeds.
    const sol = floraW((lat0 + lat1) / 2, (lon0 + lon1) / 2)?.profil.gola === 'sol';
    each('landuse', (f, i, pr) => {
      if (f.type === 3 && CHRONIONE.has(String(f.properties.kind)))
        polygons(f).forEach((poly, j) => (out.n ??= []).push([idOf(0, i * 8 + (j & 7)), ...poly.map((r) => flat(r.map(pr)))]));
      let kind = LANDUSE[String(f.properties.kind)];
      if (sol && kind === 'wetland') kind = 'bare';
      if (!kind || f.type !== 3) return;
      polygons(f).forEach((poly, j) => {
        // A big unbuilt `park` is a national or nature park: its border says nothing about the ground.
        if (kind === 'park' && dziko && Math.abs(areaOf(poly[0].map((q) => [q.x / f.extent, q.y / f.extent]))) > DZUNGLA.duzyPark) return;
        const zarosnieta = kind === 'rock' && zarosnietaSkala(las, poly[0].map((q) => [q.x / f.extent, q.y / f.extent]));
        out.a.push([idOf(0, i * 8 + (j & 7)), zarosnieta ? 'forest' : kind, ...poly.map((r) => flat(r.map(pr)))]);
      });
    });
    each('water', (f, i, pr) => {
      if (f.type === 3) polygons(f).forEach((poly, j) => {
        const id = idOf(1, i * 8 + (j & 7));
        out.a.push([id, 'water', ...poly.map((r) => flat(r.map(pr)))]);
        if (f.properties.kind === 'ocean') (out.m ??= []).push(id);
      });
      else if (f.type === 2) {
        const kind = WATER_LINE[String(f.properties.kind)];
        if (kind) f.loadGeometry().forEach((g, j) => out.l.push([idOf(1, i * 8 + (j & 7)), kind, 0, flat(g.map(pr)), (f.properties.name as string) || 0]));
      }
    });
    const named: { pts: number[][]; name: string }[] = [];
    const drogi: Droga[] = [];
    each('roads', (f, i, pr) => {
      if (f.type !== 2) return;
      const p = f.properties;
      // Rails: only the main lines – sidings, yards and spurs made freight yards look like a giant station.
      const side = p.service === 'yard' || p.service === 'siding' || p.service === 'spur' || p.service === 'crossover';
      const kind = p.kind === 'rail' ? (p.kind_detail === 'tram' ? 'tram' : p.kind_detail === 'rail' && !side ? 'rail' : null) : ROAD[String(p.kind_detail ?? p.kind)];
      if (!kind) return;
      const yes=(v:unknown)=>v===true||v===1||v==='1'||v==='yes';
      const tunnel=yes(p.is_tunnel)||yes(p.tunnel)||p.brunnel==='tunnel';
      const bridge=yes(p.is_bridge)||yes(p.bridge)||p.brunnel==='bridge';
      const layer=Number(p.layer??(bridge?1:-1));
      f.loadGeometry().forEach((g, j) => {
        const pts = g.map(pr);
        if(bridge!==tunnel && kind!=='rail'&&kind!=='tram'&&kind!=='platform'&&kind!=='steps'&&
           Number.isFinite(layer)&&(bridge?layer>=0:layer<=0)&&g.length>=2){
          const cut=(v:typeof g[number])=>{
            const dx=v.x<0?-1:v.x>f.extent?1:0,dy=v.y<0?-1:v.y>f.extent?1:0;
            if(dx||dy)(out.neighbours??=[]).push([tx+dx,ty+dy]);
            return !!(dx||dy);
          };
          (out.spans??=[]).push({level:bridge?1:-1,kind,layer,cutA:cut(g[0]),cutB:cut(g[g.length-1]),
            pts:pts.map(([x,y])=>({x:x*k,y:y*k}))});
        }
        if(tunnel)return;
        const flags=bridge?1:0;
        if (kind !== 'rail' && kind !== 'tram' && kind !== 'platform') drogi.push({ kind, bridge, pts });
        out.l.push([idOf(2, i * 8 + (j & 7)), kind, flags, flat(pts), (p.name as string) || 0]);
        if (p.name && kind !== 'rail' && kind !== 'tram') named.push({ pts, name: String(p.name) });
      });
    });
    // Buildings, then their house numbers (with the nearest named street).
    const blds: { rings: number[][][]; box: number[]; addr: string[]; levels: number; id: number; architecture: Building['architecture']; feature?: number; warstwa: number }[] = [];
    const nums: { x: number; y: number; n: string }[] = [];
    each('buildings', (f, i, pr) => {
      if (f.type === 1 && f.properties.addr_housenumber) {
        const [x, y] = pr(f.loadGeometry()[0][0]);
        nums.push({ x, y, n: String(f.properties.addr_housenumber) });
      } else if (f.type === 3) {
        if ([f.properties.building, f.properties['building:part'], f.properties.kind_detail].some(k => OPEN_ROOFS.has(String(k ?? '')))
          || Number(f.properties.min_height) >= 2.5) return;
        const h = Number(f.properties.height) || 0;
        polygons(f).forEach((poly, j) => {
          const rings = poly.map((r) => r.map(pr));
          const xs = rings[0].map((q) => q[0]), ys = rings[0].map((q) => q[1]);
          const tags: Record<string,string> = {};
          for (const key of ['building','building:architecture','building:material','building:levels','roof:shape','roof:material','start_date','historic','amenity']) if (f.properties[key] != null) tags[key] = String(f.properties[key]);
          if (!tags.building && f.properties.kind_detail) tags.building = String(f.properties.kind_detail);
          const sourceId = f.id != null ? `feature:${f.id}${j ? `:part:${j}` : ''}` : `tile:${tx}:${ty}:${i}:${j}`;
          blds.push({ rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], addr: [], levels: h ? Math.max(1, Math.round(h / 3)) : SZOPY.domyslniePieter, id: idOf(3, i * 8 + (j & 7)), architecture: { sourceId, idSource:'feature', tags }, feature: f.id, warstwa: Number(f.properties.layer) || 0 });
        });
      }
    });
    const inside = (r: number[][], x: number, y: number) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++)
        if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
      return c;
    };
    const streetNear = (x: number, y: number) => {
      let best = 60 * 2; // half-metres
      let name = '';
      for (const s of named)
        for (const [sx, sy] of s.pts) {
          const d = Math.hypot(sx - x, sy - y);
          if (d < best) [best, name] = [d, s.name];
        }
      return name;
    };
    for (const a of nums) {
      const b = blds.find((b) => a.x >= b.box[0] && a.x <= b.box[2] && a.y >= b.box[1] && a.y <= b.box[3] && inside(b.rings[0], a.x, a.y));
      const street = streetNear(a.x, a.y);
      if (b && street) b.addr.push(`${street} ${a.n}`);
    }
    const castles: { x: number; y: number; name: string }[] = [];
    // Places (shops, schools, …) in map pixels.
    each('pois', (f, _i, pr) => {
      if (f.type !== 1) return;
      const nm = (f.properties['name:pl'] as string) || (f.properties.name as string);
      if (f.properties.kind === 'peak' && nm && f.properties.elevation) {
        const [x, y] = pr(f.loadGeometry()[0][0]);
        out.k!.push([nm, Math.round(Number(f.properties.elevation)), x * k, y * k]);
        return;
      }
      if (['post_office', 'post_box', 'parcel_locker'].includes(String(f.properties.kind))) {
        const [qx, qy] = pr(f.loadGeometry()[0][0]);
        out.q!.push([qx * k, qy * k]);
        return;
      }
      const odd = rodzajOsobliwosci(f.properties);
      if (odd) {
        const [ox, oy] = pr(f.loadGeometry()[0][0]);
        out.o!.push([odd, nm ?? '', ox * k, oy * k]);
      }
      // Castles and palaces: their building keeps its name (drawn whole, never cut into parts).
      if (['castle', 'fort', 'palace'].includes(String(f.properties.kind)) && nm) {
        const [cx, cy] = pr(f.loadGeometry()[0][0]);
        castles.push({ x: cx, y: cy, name: nm });
      }
      if ([f.properties.kind,f.properties.kind_detail,f.properties.amenity].includes('bicycle_rental')) {
        const [x,y]=pr(f.loadGeometry()[0][0]);
        (out.rentals??=[]).push([x*k,y*k]);
      }
      const kind = placeKind(f.properties);
      if (!kind) return;
      const point = f.loadGeometry()[0][0];
      const [x, y] = pr(point);
      // Its id belongs to the sector it stands in, so a shop or a school is the same one from every map (sektory.ts).
      const dokladnie = map.fromLatLon(lat0 + (lat1 - lat0) * (point.y / f.extent), lon0 + (lon1 - lon0) * (point.x / f.extent));
      const w = wlasciciel(map, dokladnie.x, dokladnie.y);
      const id = `${w.id}/${kind}:${Math.round(w.x / k)}:${Math.round(w.y / k)}`;
      const preschool=kind==='school'&&[f.properties.kind,f.properties.amenity,f.properties.kind_detail]
          .some(k=>k==='kindergarten'||k==='preschool');
      const fallback = preschool ? (lang==='pl'?'Przedszkole':'Preschool') : f.properties.kind === 'pharmacy'
        ? (lang === 'pl' ? 'Apteka' : 'Pharmacy')
        : (lang === 'pl' ? DEFAULT_NAME[kind] : DEFAULT_NAME_EN[kind]);
      const name = (f.properties[lang === 'pl' ? 'name:pl' : 'name:en'] as string) || (f.properties.name as string)
        || (kind === 'shop' && String(f.properties.brand || f.properties['name:en'] || f.properties['name:pl'] || '')) || fallback || kind;
      if (kind === 'shop' || kind === 'gear' || kind === 'workshop' || kind === 'maker' || kind === 'alchemist') {
        // Use the source point rather than coordinates relative to the starting town.
        const key = f.id != null ? 'poi:' + f.id : `poi:${tx + point.x / f.extent}:${ty + point.y / f.extent}`;
        const type = f.properties.kind === 'shop' ? f.properties.kind_detail : f.properties.kind;
        out.p!.push([kind, name, x * k, y * k, kind === 'gear' ? String(type) : undefined, key, id]);
        return;
      }
      if (kind === 'school') {
        out.p!.push([kind, name, x * k, y * k, preschool ? 'kindergarten' : String(f.properties['isced:level'] ?? f.properties.kind_detail ?? ''), undefined, id]);
        return;
      }
      out.p!.push([kind, name, x * k, y * k, kind === 'church' && f.properties.kind_detail ? String(f.properties.kind_detail) : undefined, undefined, id]);
    });
    // Tiny sheds and garages without an address (they made towns a maze, bug report 15): under
    // SZOPY.usunM2 dropped, under SZOPY.przejscieM2 drawn but walked through (last field 1).
    // Roads of this tile (half-metres) for the straightening check below: a turned building must not step onto one.
    const roadSegs: number[][] = [];
    for (const l of out.l) {
      if (l[1] === 'rail' || l[1] === 'tram') continue;
      // Points are stored as steps from the previous one (`flat`).
      const q = l[3] as number[];
      let x = q[0], y = q[1];
      for (let i = 2; i + 1 < q.length; i += 2) {
        roadSegs.push([x, y, x + q[i], y + q[i + 1]]);
        x += q[i];
        y += q[i + 1];
      }
    }
    const grid = roadGrid(roadSegs);
    for (const b of blds) {
      // Before straightening: bridge pylons and toll gates standing over the road (map/przejazdy.ts).
      const nad = przejazdy(b.rings, b.box, drogi, b.warstwa, !!b.addr.length);
      if (nad.konstrukcja) {
        // The building's other half may come with the next world tile, where no road touches it.
        if (b.feature !== undefined) (out.nadDroga ??= []).push(b.feature);
        continue;
      }
      straighten(b.rings, grid);
      const m2 = Math.abs(areaOf(b.rings[0])) / 4; // half-metres²
      if (!b.addr.length && m2 < SZOPY.usunM2) continue;
      const open = !b.addr.length && m2 < SZOPY.przejscieM2 ? 1 : 0;
      const castle = castles.find((c) => c.x >= b.box[0] && c.x <= b.box[2] && c.y >= b.box[1] && c.y <= b.box[3] && inside(b.rings[0], c.x, c.y));
      if (castle && b.architecture) b.architecture.tags.historic = 'castle';
      out.b.push([b.id, b.rings.map(flat), b.addr.join(' | ') || 0, castle?.name || 0, b.levels, open, b.architecture, nad.lista.length ? nad.lista : undefined]);
    }
    return out;
  };

  return async (box) => {
    // World tiles under this 1 km game tile.
    // Cztery rogi (rzut może być obrócony – makieta wysokości, ?obrot=): najdalej na zachód/północ i wschód/południe.
    const rogi = [map.toLatLon(box.x0, box.y0), map.toLatLon(box.x1, box.y0), map.toLatLon(box.x0, box.y1), map.toLatLon(box.x1, box.y1)];
    const a = { lat: Math.max(...rogi.map((r) => r.lat)), lon: Math.min(...rogi.map((r) => r.lon)) };
    const b = { lat: Math.min(...rogi.map((r) => r.lat)), lon: Math.max(...rogi.map((r) => r.lon)) };
    const parts: Promise<RawTile>[] = [];
    const used=new Set<number>();
    const extra=supplement(map,a.lat,a.lon,b.lat,b.lon);
    const getPart=(tx:number,ty:number)=>{
        if(tx<0||ty<0||tx>=n||ty>=n||used.has(tx*n+ty))return;
        used.add(tx*n+ty);
        const key=tx*n+ty;
        let job=done.get(key);
        if(!job){
          job=convert(tx,ty);
          if(done.size>=48)done.delete(done.keys().next().value!);
          done.set(key,job);
          job.catch(()=>done.delete(key));
        }
        return job;
    };
    for (let tx = tileX(a.lon); tx <= tileX(b.lon); tx++)
      for (let ty = tileY(a.lat); ty <= tileY(b.lat); ty++) {
        const part=getPart(tx,ty);
        if(part)parts.push(part);
      }
    const lat = (a.lat + b.lat) / 2, lon = (a.lon + b.lon) / 2;
    const nn = 2 ** ZL;
    const cx = Math.floor((lon + 180) / 360 * nn);
    const cy = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * nn);
    const towns = Promise.all([-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy =>
      placesOfTile((cx + dx + nn) % nn, cy + dy, lang))));
    const [all, nearby] = await Promise.all([Promise.all(parts), towns.catch(() => null), map.terrain?.load(box)]);
    // A clipped span must have both portals before it can replace the old
    // surface bridge. Look one source tile beyond the requested box only
    // in the actual cut directions. Missing continuations stay flat.
    const halo=all.flatMap(t=>t.neighbours??[]).map(([x,y])=>getPart(x,y)).filter((p):p is Promise<RawTile>=>!!p);
    const adjacent=await Promise.all(halo.map(p=>p.catch(()=>null)));
    const margin=250*PX_PER_M;
    const relevant=(s:Span)=>{
      const x=s.pts.map(p=>p.x),y=s.pts.map(p=>p.y);
      return Math.min(...x)<box.x1+margin && Math.max(...x)>box.x0-margin &&
             Math.min(...y)<box.y1+margin && Math.max(...y)>box.y0-margin;
    };
    const primary=[...await extra,...all.flatMap(t=>t.spans??[])].filter(relevant);
    const cuts=primary.flatMap(s=>[...(s.cutA?[s.pts[0]]:[]),...(s.cutB?[s.pts.at(-1)!]:[])]);
    const spans=primary.concat(adjacent.flatMap(t=>t?.spans??[]).filter(s=>relevant(s)||
      cuts.some(p=>s.pts.some(q=>Math.abs(p.x-q.x)<120*PX_PER_M&&Math.abs(p.y-q.y)<120*PX_PER_M))));
    if(spans.length)map.crossings!.add(spans,{heightAt:(x,y)=>map.terrain?.heightAt?.(x,y)??NaN});
    const townM = nearby === null ? 0 : Math.min(20000, ...nearby.flat().filter(p => p.size !== 'village').map(p =>
      Math.hypot((p.lat - lat) * 111320, (p.lon - lon) * 111320 * Math.cos(lat * Math.PI / 180)) - p.r));
    // Places belong to the game tile they stand in (each is added once).
    const inBox = (x: number, y: number) => x >= box.x0 && x < box.x1 && y >= box.y0 && y < box.y1;
    const nadDroga = new Set(all.flatMap((t) => t.nadDroga ?? []).map((id) => `feature:${id}`));
    return {
      townM,
      rentals: all.flatMap(t=>(t.rentals??[]).filter(([x,y])=>inBox(x,y))),
      a: all.flatMap((t) => t.a),
      l: all.flatMap((t) => t.l),
      b: all.flatMap((t) => (nadDroga.size ? t.b.filter((q) => !nadDroga.has(q[6]?.sourceId.split(':part:')[0] ?? '')) : t.b)),
      p: all.flatMap((t) => t.p!.filter(([, , x, y]) => inBox(x, y))),
      k: all.flatMap((t) => t.k!),
      q: all.flatMap((t) => t.q!.filter(([x, y]) => inBox(x, y))),
      m: all.flatMap((t) => t.m ?? []),
      n: all.flatMap((t) => t.n ?? []),
      // Odd places (ruins, towers, mills…) feed the city boards' scouting notes.
      o: all.flatMap((t) => (t.o ?? []).filter(([, , x, y]) => inBox(x, y))),
    };
  };
}

