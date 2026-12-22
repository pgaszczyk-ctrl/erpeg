import { courtyard } from '../scripts/siec/dziedziniec.mjs';
import { portyW, mapyPortow } from './porty/registry';
import { recoverArtillery,finishArtilleryRecovery,rollbackArtilleryRecovery,artilleryTransit } from './artillery/client';
import type Phaser from 'phaser';
import { CityMap, PX_PER_M } from './map/CityMap';
import { PIES, MARTIN } from './content/postacie';
import { addVillageCamps, pickHotels } from './hotels';
import { session } from './quests';
import { Terrain } from './map/terrain';
import { worldMap, worldOrigin, installCrossings, setLevelSources } from './map/world';
import { worldMapId, surfaceBindingMatches, registerSurfaceRegion } from './map/worldRules';
import { DUZE_MIASTA, POWROT, WOZNICA, POCIAG } from './content/pociagi';
import { rng } from './rng';
import { showJourney, serverNow, syncClock } from './journey';
import { takeResume } from './update';
import { live } from './walka/live';
import { flyToGameLocation, loadingGame, revealLoadedGame } from './ui/loadingMap';
import type { GameScene } from './scenes/GameScene';
import { jestLochem, mapaLochu, czytajIdLochu, nazwyLochow } from './loch/mapa';
import { LOCHY, LOCH_TEKSTY } from './content/lochy';

// Coachmen at railway stations take the hero to other maps: Lublin and the
// small town maps by the region's stations (public/map/world.json, made by
// scripts/build-maps.mjs). Where they can go comes from the train timetables
// (GTFS: which station follows which); without them, the nearest stations.

export interface Station { name: string; lon: number; lat: number }
interface World {
  lublin: Station[];
  towns: { id: string; name: string; stations: Station[]; bbox?: [number, number, number, number] }[];
  /** Neighbouring stations along a railway line: "<map>|<station>" pairs. */
  edges: { from: string; to: string }[];
}

export interface Stop extends Station { key: string; mapId: string; mapName: string }
export interface Trip {
  to: Stop;
  km: number;
  /** A station on the way, for trips to the one after next. */
  via: string | null;
  price: number;
}

/** How many destinations a coachman offers. */
const MAX_TRIPS = 5;

let world: World = { lublin: [], towns: [], edges: [] };
const stops = new Map<string, Stop>();
const maps = new Map<string, CityMap>();
const loadingMaps = new Map<string, Promise<CityMap>>();

export async function loadWorld() {
  const res = await fetch('map/world.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Nie udało się wczytać zasad mapy świata');
  const next: World = await res.json();
  if (!Array.isArray(next.lublin) || !Array.isArray(next.towns) || !Array.isArray(next.edges) ||
    next.towns.some(t => !t.bbox || t.bbox.length !== 4 || !t.bbox.every(Number.isFinite)))
    throw new Error('Nieaktualne zasady mapy świata. Odśwież grę.');
  world = next;
  setLevelSources((next as World & {levels?:string[]}).levels??[]);
  stops.clear();
  for (const s of world.lublin) stops.set(`lublin|${s.name}`, { ...s, key: `lublin|${s.name}`, mapId: 'lublin', mapName: 'Lublin' });
  for (const t of world.towns) for (const s of t.stations) stops.set(`${t.id}|${s.name}`, { ...s, key: `${t.id}|${s.name}`, mapId: t.id, mapName: t.name });
}

/** Stations, towns and rail links (the map screen's region view). */
export function worldInfo() {
  return { world, stops };
}

export function rememberMap(city: CityMap) {
  if (!worldOrigin(city.id) && !city.loch && !mapyPortow.get(city.id)?.virtual) registerSurfaceRegion(city.id, (lat, lon) => city.hasLatLon(lat, lon));
  // The same station twice (a bus station is both a building and its outline in OSM): keep one.
  const keep = city.places.filter((p, i, all) => p.kind !== 'station' || !all.some((q, j) => j < i && q.kind === 'station' && q.name === p.name && Math.hypot(q.door.x - p.door.x, q.door.y - p.door.y) < 300 * PX_PER_M));
  if (keep.length !== city.places.length) city.places.splice(0, city.places.length, ...keep);
  // Stations on the map that the railway list doesn't know (bus stations): coachmen can drive there too.
  for (const p of city.places) {
    if (p.kind !== 'station' || /#\d+$/.test(p.id) || stops.has(`${city.id}|${p.name}`)) continue;
    const ll = city.toLatLon(p.door.x, p.door.y);
    stops.set(`${city.id}|${p.name}`, { name: p.name, ...ll, key: `${city.id}|${p.name}`, mapId: city.id, mapName: mapName(city.id) });
  }
  pickHotels(city);
  addSecondCoachmen(city);
  addVillageCamps(city);
  maps.set(city.id, city);
}

export function cachedMap(id: string) {
  return maps.get(id);
}

/** Lublin or a town map, loaded once and kept (towns are small). */
export async function getMap(id: string) {
  const known = maps.get(id);
  if (known) return known;
  // A dungeon (src/loch/): made from its id, never kept (small and quick to make again).
  if (jestLochem(id)) return mapaLochu(id);
  const w = worldOrigin(id);
  if (w) {
    // Made from the world map as the hero walks (places come with the tiles).
    const city = worldMap(w.lat, w.lon);
    maps.set(id, city);
    return city;
  }
  let pending = loadingMaps.get(id);
  if (!pending) {
    const station = mapyPortow.get(id);
    // The fallback is deterministic. A regular static deployment has no pilot HTTP
    // service generating JSON, and a return seal must work without that service.
    const arrival = station?.virtual && station.id.startsWith('air-')
      ? Promise.resolve(new CityMap(courtyard(station), id))
      : CityMap.load(station?.path ?? (id === 'lublin' ? 'map/lublin.json' : `map/towns/${id}.json`), id);
    pending = arrival
      .then(city => {
        installCrossings(city);
        if (Terrain.prepared && !location.search.includes('wzgorza='))
          city.terrain = new Terrain((x,y)=>city.toLatLon(x,y),PX_PER_M);
        rememberMap(city); return city;
      }).finally(() => loadingMaps.delete(id));
    loadingMaps.set(id, pending);
  }
  return pending;
}

/**
 * The one entry point for surface arrivals (including walking and loading a save).
 * Prepared geographic extracts have fixed ownership, independent of station/visitor.
 * Lublin first, then regional extracts in id order, then the fixed world grid.
 * Never fall back to another source after a load error: that would create another world.
 */
export async function getSurfaceMap(lat: number, lon: number): Promise<CityMap> {
  const id = worldMapId(lat, lon); // validate even when the point belongs to a prepared map
  // Makieta wysokości (?wzgorza=): zawsze mapa świata (tylko ona umie się obracać, ?obrot=).
  if (typeof location !== 'undefined' && location.search.includes('wzgorza=')) return getMap(id);
  const lublin = await getMap('lublin');
  if (lublin.hasLatLon(lat, lon)) return lublin;
  const candidates = world.towns.filter(t => t.bbox && lon >= t.bbox[0] && lat >= t.bbox[1] && lon <= t.bbox[2] && lat <= t.bbox[3])
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  for (const t of candidates) {
    const city = await getMap(t.id);
    if (city.hasLatLon(lat, lon)) return city;
  }
  const [port] = portyW({minLat:lat,maxLat:lat,minLon:lon,maxLon:lon})
  if (port) return getMap(port.map)
  return getMap(id);
}

/** Reproject a saved position through geography; never reinterpret old pixels at a new origin. */
export async function surfacePosition(at: { crossing?: string; level?: number; m: string; x: number; y: number }) {
  if (jestLochem(at.m)) return { city: await getMap(at.m), at: { ...at } };
  const old = await getMap(at.m);
  if(mapyPortow.has(at.m)) return {city:old,at:{...at}};
  const ll = old.toLatLon(at.x, at.y);
  const city = await getSurfaceMap(ll.lat, ll.lon);
  const name = mapName(at.m);
  if (worldOrigin(city.id) && name !== 'Daleko' && !name.startsWith('w:')) nameWorldMap(city.id, name);
  return { city, at: { crossing:at.crossing,level: at.level, m: city.id, ...city.fromLatLon(ll.lat, ll.lon) } };
}

/** Keep money, progress, quest anchors and actual geographic positions during unification. */
async function normalizeSurfaceState() {
  for (const key of ['at', 'tu'] as const) {
    const old = session[key];
    if (old) session[key] = (await surfacePosition(old)).at;
  }
  const a = session.abandoned;
  if (a && !jestLochem(a.m ?? 'lublin')) {
    const old = await getMap(a.m ?? 'lublin');
    const { city, at } = await surfacePosition({ m: old.id, x: a.x, y: a.y, level:a.level, crossing:a.crossing });
    for (const e of a.enemies ?? []) {
      const ll = old.toLatLon(e.x, e.y);
      Object.assign(e, city.fromLatLon(ll.lat, ll.lon));
    }
    Object.assign(a, at, { s: PX_PER_M });
  }
  // Scenarios and the recruit prologue store geographic anchors already. Preserve
  // their instances, choices, rewards and dungeon IDs; only update their surface owner.
  for (const m of Object.values(session.gen)) {
    const b = m.scenariusz;
    if (b?.anchors[0]) b.mapId = (await getSurfaceMap(b.anchors[0].lat, b.anchors[0].lon)).id;
    // A taken ordinary job can retain its issuer's identity after an origin change.
    if (m.placeId) {
      const match = m.placeId.match(/^(w:[^/]+)\/([^:]+):(-?\d+):(-?\d+)(.*)$/);
      if (match && !m.dawca) {
        const old = await getMap(match[1]);
        const ll = old.toLatLon(Number(match[3]) * old.unitPx, Number(match[4]) * old.unitPx);
        m.dawca = { ...ll, mapId: (await getSurfaceMap(ll.lat, ll.lon)).id };
      }
      m.placeId = await normalizePlaceId(m.placeId, m.adres);
    }
  }
  const p = session.story.prolog;
  const anchor = p?.anchors.mentor;
  if (p && anchor) p.originMapId = (await getSurfaceMap(anchor.lat, anchor.lon)).id;
  for (const s of session.byl) s.mapId = (await getSurfaceMap(s.lat, s.lon)).id;
}

async function normalizePlaceId(id: string, name: string) {
  const paper = id.match(/^gazeta:(w:[^:]+):(-?[\d.]+):(-?[\d.]+)$/);
  if (paper) {
    const { at } = await surfacePosition({ m: paper[1], x: Number(paper[2]), y: Number(paper[3]) });
    return `gazeta:${at.m}:${at.x}:${at.y}`;
  }
  const m = id.match(/^(w:[^/]+)\/([^:]+):(-?\d+):(-?\d+)(.*)$/);
  if (!m) return id;
  const old = await getMap(m[1]);
  const { at, city } = await surfacePosition({ m: old.id, x: Number(m[3]) * old.unitPx, y: Number(m[4]) * old.unitPx });
  if (city.id === old.id) return id;
  await city.ensure(at.x, at.y, 200 * PX_PER_M);
  const nearby = city.places.filter(p => p.kind === m[2] && p.name === name && Math.hypot(p.door.x - at.x, p.door.y - at.y) < 100 * PX_PER_M)
    .sort((a, b) => Math.hypot(a.door.x - at.x, a.door.y - at.y) - Math.hypot(b.door.x - at.x, b.door.y - at.y));
  if (nearby[0]) return nearby[0].id;
  return `${city.id === 'lublin' ? '' : `${city.id}/`}${m[2]}:${Math.round(at.x / city.unitPx)}:${Math.round(at.y / city.unitPx)}${m[5]}`;
}

/** How far around the hero the map is loaded (tiled maps). */
export const LOAD_RADIUS = 2000 * PX_PER_M;

/**
 * Loads the map tiles the scene needs right away: around where the hero
 * appears, home, an unfinished session's spot and the fixed characters'
 * streets (nothing to do for small maps without tiles).
 */
export async function prepareMap(city: CityMap) {
  // Around the hero now (the rest comes while playing, see GameScene.update).
  const near = 420 * PX_PER_M;
  const pts: { x: number; y: number; r: number }[] = [];
  if (session.arrive) pts.push({ ...session.arrive, r: near });
  if (city.id === 'lublin') {
    if (!session.arrive) pts.push({ x: session.startX, y: session.startY, r: near });
    // Do not wait for remote neighbourhoods merely to create their walking NPCs.
    // Active return/collection quests still need their exact target at login.
    const fixedStreets = [
      ...(['active', 'goal'].includes(session.missions['npc-pies']) ? PIES.ulice : []),
      ...(session.missions[MARTIN.zadanie.id] === 'active' ? [MARTIN.ulica] : []),
    ];
    for (const street of fixedStreets) {
      const p = city.findStart(street);
      if (p) pts.push({ ...p, r: 400 * PX_PER_M });
    }
  }
  for (const m of Object.values(session.gen)) {
    if (!m.scenariusz || !surfaceBindingMatches(m.scenariusz.mapId, city.id, m.scenariusz.anchors) || !['active', 'goal'].includes(session.missions[m.id])) continue;
    for (const ll of m.scenariusz.anchors) pts.push({ ...city.fromLatLon(ll.lat,ll.lon), r:100 * PX_PER_M });
  }
  const a = session.abandoned;
  if (a && (a.m ?? 'lublin') === city.id) pts.push({ x: a.x, y: a.y, r: near });
  await Promise.all(pts.map((p) => city.ensure(p.x, p.y, p.r)));
}

/**
 * Starts the game where the character was last saved: the last hotel (on
 * its map), or home. There are no teleports.
 */
export async function enterWorld(game: Phaser.Game) {
  await recoverArtillery();
  try {
  await normalizeSurfaceState();
  // Still on the way: the ride screen until the cart arrives (the load point is its station already).
  // New controls test (walka/live.ts): a finished ride makes the arrival station the start, not the last spot.
  if (session.jazda) {
    session.tu = null;
    session.abandoned = null;
    await syncClock();
    if (serverNow() < session.jazda.end) await showJourney(session.jazda);
    session.jazda = null;
  }
  let city = maps.get('lublin')!;
  // Reloaded for a new version (update.ts): back where the hero stood, once.
  const back = artilleryTransit.active ? null : takeResume(session.name);
  // An interrupted session can be on a different map from the last quiet save.
  const a = session.abandoned;
  const resume = a && a.hp > 0 && !session.immortal && !jestLochem(a.m ?? 'lublin')
    ? { ...a, m: a.m ?? 'lublin' } : null;
  let at = back ?? resume ?? ((live() && session.tu) || session.at);
  if (back || !resume) session.abandoned = null;
  // Saved in a dungeon (shouldn't happen – saves keep its entrance): the hotel or home instead.
  if (at && jestLochem(at.m)) at = session.at && !jestLochem(session.at.m) ? session.at : null;
  if (at) {
    try {
      const resolved = await surfacePosition(at);
      city = resolved.city;
      at = resolved.at;
    } catch {
      if(artilleryTransit.active)throw new Error('Artillery destination map unavailable');
      at = null; // that map is gone: home
    }
  }
  session.arrive = at ? { x: at.x, y: at.y, crossing:"crossing" in at && typeof at.crossing==="string"?at.crossing:undefined, level: "level" in at && typeof at.level === "number" ? at.level : undefined } : null;
  const intro = loadingGame();
  const start = session.arrive ?? { x: session.startX, y: session.startY };
  const ll = city.toLatLon(start.x, start.y);
  if (intro) flyToGameLocation(ll.lat, ll.lon, async () => {
    const { portretPostaci, wygladGracza } = await import('./ui/postacEdytor');
    return portretPostaci(wygladGracza(session.look, session.name));
  });
  await prepareMap(city);
  // A far city's platform could be an island between tracks (saved before this was checked): walk-out spot.
  if (at && !back && worldOrigin(city.id) && session.arrive && !city.crossings?.restore(session.arrive.level,session.arrive.x,session.arrive.y+5,session.arrive.crossing)) session.arrive = city.reachableNear(session.arrive.x, session.arrive.y);
  game.registry.set('city', city);
  const scene = game.scene.getScene('game') as GameScene;
  const created = intro || artilleryTransit.active ? new Promise<void>((resolve) => scene.events.once('create', resolve)) : Promise.resolve();
  game.scene.start('game');
  if (!intro && !artilleryTransit.active) return;
  await created;
  await scene.waitForWorld();
  await finishArtilleryRecovery();
  await revealLoadedGame(() => scene.waitForWorld());
  } catch(e){
    if(artilleryTransit.active&&await rollbackArtilleryRecovery()){game.scene.stop('ui');game.scene.stop('game');await enterWorld(game);return;}
    throw e;
  }
}

export function mapName(id: string) {
  const port = mapyPortow.get(id);
  if(port)return port.name;
  const loch = czytajIdLochu(id);
  if (loch) return (nazwyLochow.get(id) ?? LOCHY[loch.rodzaj].nazwa) + ((loch.poziom ?? 1) > 1 ? ` · ${LOCH_TEKSTY.poziom(loch.poziom!)}` : '');
  if (worldOrigin(id)) return worldNames.get(id) ?? 'Daleko';
  return id === 'lublin' ? 'Lublin' : world.towns.find((t) => t.id === id)?.name ?? id;
}
const cityMapId = (c: { lat: number; lon: number }) => worldMapId(c.lat, c.lon);
const worldNames = new Map<string, string>(DUZE_MIASTA.map((c) => [cityMapId(c), c.nazwa]));
/** A world map's name for the HUD (ports: porty.ts names the map a ferry lands on). */
export function nameWorldMap(id: string, name: string) {
  if (!worldNames.has(id)) worldNames.set(id, name);
}

export type Offer = Trip & { level?: number; statek?: boolean; train?: boolean };

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The four sides of the world a coachman can drive to. */
export type Strona = 'N' | 'S' | 'E' | 'W';
export const STRONY: Record<Strona, string> = { N: 'na północ', S: 'na południe', E: 'na wschód', W: 'na zachód' };

/** Price of a ride: the fee + per km, rounded up (content/pociagi.ts WOZNICA / POCIAG). */
export const ridePrice = (d: number, train = false) => {
  const t = train ? POCIAG : WOZNICA;
  return Math.ceil((t.oplata + d * t.zaKm) / WOZNICA.zaokraglenie) * WOZNICA.zaokraglenie;
};

/** Speed of a ride, km/h: a long-distance train or a coach. */
export const rideKmh = (train?: boolean) => (train ? POCIAG.kmh : WOZNICA.kmh);

const slotNow = () => Math.floor(Date.now() / (WOZNICA.zmianaCoMin * 60_000));

/**
 * At a big station each coachman drives one side of the world (drawn again
 * with the rides every half hour; one side stays without a coachman).
 * null = an ordinary station's only coachman, who goes anywhere.
 */
export function coachSide(mapId: string, who: string, big: boolean): Strona | null {
  if (!big) return null;
  const base = who.replace(/#\d+$/, '');
  const n = /#(\d+)$/.exec(who);
  const i = n ? Number(n[1]) - 1 : 0;
  const r = rng(hashStr(`${mapId}|${base}|strony|${slotNow()}`));
  const sides: Strona[] = ['N', 'S', 'E', 'W'];
  for (let k = sides.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1));
    [sides[k], sides[j]] = [sides[j], sides[k]];
  }
  return sides[i] ?? null;
}

/** Which side of the world `b` lies from `a`. */
function sideOf(a: { lat: number; lon: number }, b: { lat: number; lon: number }): Strona {
  const dy = b.lat - a.lat;
  const dx = (b.lon - a.lon) * Math.cos((a.lat * Math.PI) / 180);
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'N' : 'S';
}

/**
 * A coachman's three rides (content/pociagi.ts WOZNICA), drawn again every
 * half hour: one of the nearest stations, one 10–50 km away and a long-distance
 * train to a big city 100–400 km away, all priced by the km. With `side` only
 * destinations that way. On a far city's map: back to Lublin and another big
, or the nearest one
 * if none is within reach. `who` tells coachmen apart (a big station has three).
 */
export function coachOffers(mapId: string, at: { lat: number; lon: number }, stationName: string, who: string, side: Strona | null = null): Offer[] {
  const r = rng(hashStr(`${mapId}|${who}|${slotNow()}`));
  const pick = <T,>(list: T[]) => (list.length ? list[Math.floor(r() * list.length)] : undefined);
  const here: Station = { name: stationName, ...at };
  const way = (s: { lat: number; lon: number }) => !side || sideOf(here, s) === side;
  const out: Offer[] = [];
  const far = (not?: string) => {
    const cities = DUZE_MIASTA.filter((c) => {
      const d = km(here, { name: c.nazwa, ...c });
      return c.nazwa !== not && d >= WOZNICA.dalekoOdKm && d <= WOZNICA.maksKm && way(c);
    });
    const c = pick(cities);
    if (!c) return;
    const to: Stop = { name: c.nazwa, lat: c.lat, lon: c.lon, key: `w|${c.nazwa}`, mapId: cityMapId(c), mapName: c.nazwa };
    const d = km(here, to);
    out.push({ to, km: d, via: null, price: ridePrice(d, true), level: WOZNICA.odPoziomu, train: true });
  };
  if (worldOrigin(mapId)) {
    // A far city: rides to other cities within reach (Lublin is just one of them); no forced way home.
    const here2 = worldNames.get(mapId);
    const lublin = world.lublin.find((s) => /główny/i.test(s.name)) ?? world.lublin[0];
    const cands: Stop[] = DUZE_MIASTA.filter((c) => c.nazwa !== here2).map((c) => ({ name: c.nazwa, lat: c.lat, lon: c.lon, key: `w|${c.nazwa}`, mapId: cityMapId(c), mapName: c.nazwa }));
    if (lublin) cands.push({ ...lublin, key: `lublin|${lublin.name}`, mapId: 'lublin', mapName: POWROT.nazwa });
    const ok = cands.filter((c) => km(here, c) <= WOZNICA.maksKm && way(c)).sort((a, b) => km(here, a) - km(here, b));
    // Nobody within reach (a city beyond the limit, reached before it): the nearest one anyway.
    const list = ok.length ? ok : [...cands].sort((a, b) => km(here, a) - km(here, b)).slice(0, 1);
    const nearest = list[0];
    const other = pick(list.slice(1));
    for (const to of [nearest, other]) {
      if (!to) continue;
      const d = km(here, to);
      // Between far cities (Lublin included) it's always a long-distance train.
      out.push({ to, km: d, via: null, price: ridePrice(d, true), level: to.mapId === 'lublin' ? undefined : WOZNICA.odPoziomu, train: true });
    }
    return out;
  }
  const others = [...stops.values()].filter((s) => !(s.mapId === mapId && s.name === stationName) && km(here, s) > 0.3 && way(s)).sort((a, b) => km(here, a) - km(here, b));
  const near = pick(others.slice(0, WOZNICA.bliskichDoWyboru));
  if (near) out.push({ to: near, km: km(here, near), via: null, price: ridePrice(km(here, near)) });
  const mid = pick(others.filter((s) => s !== near && km(here, s) >= WOZNICA.srednioOdKm && km(here, s) <= WOZNICA.srednioDoKm));
  if (mid) out.push({ to: mid, km: km(here, mid), via: null, price: ridePrice(km(here, mid)) });
  far();
  return out;
}

/** Is this a big station ("Główny" in the name or 3+ neighbouring stations)? */
export function bigStation(mapId: string, name: string) {
  const key = `${mapId}|${name}`;
  return /główn/i.test(name) || WOZNICA.dworzecAutobusowy.test(name) || world.edges.filter((e) => e.from === key || e.to === key).length >= 3;
}

/** Big stations get more coachmen (WOZNICA.woznicNaDuzejStacji), each driving one side of the world. */
export function addSecondCoachmen(city: CityMap) {
  for (const p of [...city.places]) {
    if (p.kind !== 'station' || /#\d+$/.test(p.id)) continue;
    if (!bigStation(city.id, p.name)) continue;
    for (let n = 2; n <= WOZNICA.woznicNaDuzejStacji; n++) {
      if (city.places.some((q) => q.id === `${p.id}#${n}`)) continue;
      const door = city.freeNear(p.door.x + (n - 1) * 42 * PX_PER_M, p.door.y + (n % 2 ? -4 : 4) * PX_PER_M);
      city.places.push({ ...p, id: `${p.id}#${n}`, building: null, door });
    }
  }
}

const km = (a: Station, b: Station) => {
  const dy = (a.lat - b.lat) * 111.132;
  const dx = (a.lon - b.lon) * 111.32 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dx, dy);
};

/** The station a coachman stands at: by name on this map, else the nearest one. */
export function stopFor(mapId: string, name: string, lat?: number, lon?: number): Stop | null {
  const exact = stops.get(`${mapId}|${name}`);
  if (exact || lat === undefined || lon === undefined) return exact ?? null;
  let best: Stop | null = null;
  for (const s of stops.values()) if (s.mapId === mapId && (!best || km(s, { name, lat, lon }) < km(best, { name, lat, lon }))) best = s;
  return best;
}

/**
 * Where the coachman at `from` can go (he always waits, no timetable hours):
 * the next stations along the railway lines and the ones after them, or,
 * without timetable data, the nearest stations.
 */
export function tripsFrom(from: Stop): Trip[] {
  const price = (d: number) => ridePrice(d);
  const out = new Map<string, Trip>();
  const add = (to: Stop | undefined, via: string | null) => {
    if (!to || to.key === from.key) return;
    const old = out.get(to.key);
    if (old && (old.via === null || via !== null)) return;
    const d = km(from, to);
    out.set(to.key, { to, km: d, via, price: price(d) });
  };
  const next = (key: string) => {
    const list = new Set<string>();
    for (const e of world.edges) {
      if (e.from === key) list.add(e.to);
      else if (e.to === key) list.add(e.from);
    }
    return list;
  };
  const first = next(from.key);
  for (const k of first) add(stops.get(k), null);
  for (const k of first) {
    for (const k2 of next(k)) if (!first.has(k2)) add(stops.get(k2), stops.get(k)?.name ?? null);
  }
  if (!out.size) {
    // No timetable here: the nearest stations on other maps, by coach.
    const near = [...stops.values()].filter((s) => s.mapId !== from.mapId).sort((a, b) => km(from, a) - km(from, b)).slice(0, 3);
    for (const s of near) add(s, null);
  }
  // Mostly other towns: at most two stations on the map we are on.
  const sorted = [...out.values()].sort((a, b) => a.km - b.km);
  const same = sorted.filter((t) => t.to.mapId === from.mapId).slice(0, 2);
  const other = sorted.filter((t) => t.to.mapId !== from.mapId).slice(0, MAX_TRIPS - same.length);
  return [...other, ...same].sort((a, b) => a.km - b.km);
}
