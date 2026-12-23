// The testers' teleport stone (content/kamienTeleportacji.ts): reads coordinates as copied from Google Maps and finds
// the nearest place on the world map where the hero can stand – the point itself, the nearest street, else open ground;
// from the sea or a lake the nearest shore. No DOM and no scene here, so scripts/tests/teleport.mjs runs it in Node.
import type { CityMap } from './map/CityMap';
import { PX_PER_M, ROAD_KINDS } from './map/CityMap';
import { kafelSwiata } from './map/world';

/** What the server says about this login's character: given one ('dar'), may buy one ('sklep'), or no stone (null). */
export const kamien: { token: string; stan: 'dar' | 'sklep' | null } = { token: '', stan: null };

export interface LatLon { lat: number; lon: number }

const wSwiecie = (lat: number, lon: number): LatLon | null =>
  Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;

/** "51.2477, 22.5678", "51,2477 22,5678", "51°14'51.9\"N 22°34'04.3\"E", or a whole Google Maps link. Null = not coordinates. */
export function odczytajWspolrzedne(tekst: string): LatLon | null {
  let t = tekst.trim();
  if (/^https?:/i.test(t)) {
    try { t = decodeURIComponent(t); } catch { /* keep as pasted */ }
    // The pin (!3d…!4d…) is what was picked; @… is only the middle of the screen.
    const m = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(t) ?? /[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/.exec(t)
      ?? /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(t);
    return m && wSwiecie(+m[1], +m[2]);
  }
  t = t.replace(/[−–]/g, '-').replace(/^[([]|[)\]]$/g, '').trim();
  const L = String.raw`(\d+(?:[.,]\d+)?)`;
  const strona = String.raw`(?:\s*${L}\s*°\s*(?:${L}\s*['’′]\s*)?(?:${L}\s*(?:"|”|″|''|’’|′′)\s*)?([NSEW])\s*)`;
  const dms = new RegExp(`^${strona}[,;]?${strona}$`, 'i').exec(t);
  if (dms) {
    const kat = (i: number) => {
      const [st, min, sek] = [1, 2, 3].map(k => Number((dms[i + k] ?? '0').replace(',', '.')));
      const s = dms[i + 4].toUpperCase();
      return { s, v: (st + min / 60 + sek / 3600) * (s === 'S' || s === 'W' ? -1 : 1) };
    };
    const a = kat(0), b = kat(4);
    const ns = (s: string) => s === 'N' || s === 'S';
    if (ns(a.s) === ns(b.s)) return null;
    return ns(a.s) ? wSwiecie(a.v, b.v) : wSwiecie(b.v, a.v);
  }
  const kropki = /^(-?\d+(?:\.\d+)?)\s*(?:[,;]\s*|\s)(-?\d+(?:\.\d+)?)$/.exec(t);
  // Decimal commas (Polish keyboard) need a separate separator: "51,2477 22,5678" / "51,2477, 22,5678" / "51,2477; 22,5678".
  const przecinki = /^(-?\d+,\d+)\s*(?:[;,]\s+|;|\s)\s*(-?\d+,\d+)$/.exec(t);
  const m = przecinki ?? kropki;
  return m && wSwiecie(+m[1].replace(',', '.'), +m[2].replace(',', '.'));
}

// ---------------------------------------------------------------- the nearest shore, from world tiles

const RAD = Math.PI / 180;
const kolo = (d: number) => ((d + 540) % 360 + 360) % 360 - 180;
function metry(a: LatLon, b: LatLon) {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
const kafX = (z: number, lon: number) => (lon + 180) / 360 * 2 ** z;
const kafY = (z: number, lat: number) => (1 - Math.asinh(Math.tan(Math.max(-85.05, Math.min(85.05, lat)) * RAD)) / Math.PI) / 2 * 2 ** z;
const naLatLon = (z: number, x: number, y: number): LatLon =>
  ({ lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) / RAD, lon: kolo(x / 2 ** z * 360 - 180) });

type Pierscien = { x: number; y: number }[];
/** One tile's land, water and roads in tile units (0…1 inside the tile). */
interface Kawalek { tx: number; ty: number; lad: Pierscien[][]; woda: Pierscien[][]; drogi: Pierscien[] }

const wPolu = (rings: Pierscien[], x: number, y: number) => {
  let w = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i].y > y !== r[j].y > y && x < (r[j].x - r[i].x) * (y - r[i].y) / (r[j].y - r[i].y) + r[i].x) w = !w;
  return w;
};

/** The map server answers 429 when asked too fast: wait and ask again. */
async function cierpliwie<T>(f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) try { return await f(); } catch (e) {
    if (i === 3) throw e;
    await new Promise(ok => setTimeout(ok, 700 * 2 ** i * (1 + Math.random() * .5)));
  }
}

/** The 3×3 tiles of one zoom around a point. */
async function blok(z: number, p: LatLon, promien = 1): Promise<Kawalek[]> {
  const n = 2 ** z, cx = Math.floor(kafX(z, p.lon)), cy = Math.floor(kafY(z, p.lat));
  const adresy = new Map<string, [number, number]>();
  for (let i = -promien; i <= promien; i++) for (let j = -promien; j <= promien; j++) {
    const x = ((cx + i) % n + n) % n, y = cy + j;
    if (y >= 0 && y < n) adresy.set(`${x}/${y}`, [x, y]);
  }
  const out = await Promise.all([...adresy.values()].map(async ([tx, ty]): Promise<Kawalek | null> => {
    const vt = await cierpliwie(() => kafelSwiata(z, tx, ty));
    if (!vt) return null;
    const k: Kawalek = { tx, ty, lad: [], woda: [], drogi: [] };
    const czytaj = (nazwa: string, f: (g: Pierscien[], typ: number, p: Record<string, unknown>) => void) => {
      const l = vt.layers[nazwa];
      for (let i = 0; l && i < l.length; i++) {
        const o = l.feature(i);
        f(o.loadGeometry().map(r => r.map(q => ({ x: q.x / l.extent, y: q.y / l.extent }))), o.type, o.properties);
      }
    };
    czytaj('earth', (g, typ) => { if (typ === 3) k.lad.push(g); });
    czytaj('water', (g, typ) => { if (typ === 3) k.woda.push(g); });
    czytaj('roads', (g, typ, p) => {
      if (typ === 2 && !['rail', 'ferry', 'aerialway', 'aeroway', 'pier'].includes(String(p.kind)) && !p.is_tunnel) k.drogi.push(...g);
    });
    return k;
  }));
  return out.filter((k): k is Kawalek => !!k);
}

const suchy = (b: Kawalek[], z: number, x: number, y: number) => {
  const n = 2 ** z, tx = (Math.floor(x) % n + n) % n, ty = Math.floor(y);
  const k = b.find(q => q.tx === tx && q.ty === ty);
  if (!k) return false;
  const u = x - Math.floor(x), v = y - ty;
  return k.lad.some(r => wPolu(r, u, v)) && !k.woda.some(r => wPolu(r, u, v));
};

type Trafienie = { p: LatLon; d: number };
/** The point of the outlines nearest to `cel`; `dobry` turns a segment's nearest point into a landing or refuses it. */
function najblizej(linie: { tx: number; ty: number; r: Pierscien; zamkniety: boolean }[], z: number, cel: LatLon, dobry: (x: number, y: number, nx: number, ny: number) => [number, number] | null): Trafienie | null {
  const kosL = Math.max(.02, Math.cos(cel.lat * RAD)), kand: { x: number; y: number; nx: number; ny: number; d: number }[] = [];
  const n = 2 ** z;
  for (const { tx, ty, r, zamkniety } of linie) {
    const px = (i: number) => {
      const g = naLatLon(z, tx + r[i].x, ty + r[i].y);
      return { X: kolo(g.lon - cel.lon) * kosL, Y: g.lat - cel.lat };
    };
    let a = px(0);
    for (let i = 1; i <= r.length - (zamkniety ? 0 : 1); i++) {
      const j = i % r.length, b = px(j), dx = b.X - a.X, dy = b.Y - a.Y;
      // At the antimeridian side opposite to the target a segment can wrap round the world: its ends are enough.
      const t = Math.abs(dx) > 180 * kosL ? 0 : Math.max(0, Math.min(1, -(a.X * dx + a.Y * dy) / (dx * dx + dy * dy || 1)));
      const p = r[i - 1], q = r[j], x = tx + p.x + (q.x - p.x) * t, y = ty + p.y + (q.y - p.y) * t;
      const L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      kand.push({ x, y, nx: -(q.y - p.y) / L, ny: (q.x - p.x) / L, d: metry(cel, naLatLon(z, x, Math.min(n, Math.max(0, y)))) });
      a = b;
    }
  }
  kand.sort((a, b) => a.d - b.d);
  for (const k of kand) {
    const w = dobry(k.x, k.y, k.nx, k.ny);
    if (w) return { p: naLatLon(z, w[0], w[1]), d: k.d };
  }
  return null;
}

/** Nearest dry ground in the block, a step away from the water's edge. */
function brzeg(b: Kawalek[], z: number, cel: LatLon) {
  const linie = b.flatMap(k => [...k.lad, ...k.woda].flat().filter(r => r.length > 2).map(r => ({ tx: k.tx, ty: k.ty, r, zamkniety: true })));
  return najblizej(linie, z, cel, (x, y, nx, ny) => {
    for (const krok of [1 / 1024, 1 / 256]) for (const s of [1, -1])
      if (suchy(b, z, x + nx * krok * s, y + ny * krok * s)) return [x + nx * krok * s, y + ny * krok * s];
    return null;
  });
}

const droga = (b: Kawalek[], z: number, cel: LatLon) =>
  najblizej(b.flatMap(k => k.drogi.filter(r => r.length > 1).map(r => ({ tx: k.tx, ty: k.ty, r, zamkniety: false }))), z, cel, (x, y) => [x, y]);

/** How far from `p` the 3×3 block surely shows everything (metres to its nearest side). */
const zasiegBloku = (z: number, p: LatLon) => {
  const fx = kafX(z, p.lon) % 1, fy = kafY(z, p.lat) % 1;
  return 40075016 * Math.cos(Math.min(85, Math.abs(p.lat)) * RAD) / 2 ** z * (1 + Math.min(fx, 1 - fx, fy, 1 - fy));
};

/** From close to far: the first zoom whose block surely holds the nearest one; then sharpened on closer tiles. */
async function szukajWSwiecie(cel: LatLon, zoomy: number[], szukaj: (b: Kawalek[], z: number, cel: LatLon) => Trafienie | null) {
  for (const [i, z] of zoomy.entries()) {
    let t = szukaj(await blok(z, cel), z, cel);
    if (!t || (t.d > zasiegBloku(z, cel) && i < zoomy.length - 1)) continue;
    for (const blizej of zoomy.slice(0, i).reverse()) t = szukaj(await blok(blizej, t.p), blizej, cel) ?? t;
    return t.p;
  }
  return null;
}

/** The point itself when it is dry, else the nearest shore anywhere on Earth. */
export async function najblizszyLad(cel: LatLon): Promise<LatLon | null> {
  const p = { lat: Math.max(-85, Math.min(85, cel.lat)), lon: cel.lon };
  if (suchy(await blok(14, p, 0), 14, kafX(14, p.lon), kafY(14, p.lat))) return p;
  return szukajWSwiecie(p, [14, 11, 8, 5, 3, 1], brzeg);
}

// ---------------------------------------------------------------- the exact spot on the game's map

/** Where to stand by (x, y) on loaded ground: the point itself, the nearest street, else the nearest open ground. */
export function stanPrzy(city: CityMap, x: number, y: number, zasiegM: number): { x: number; y: number } | null {
  const M = PX_PER_M, r = zasiegM * M;
  type P = { x: number; y: number; d: number };
  // A small island has no 400 m to walk: then a shorter way out will do.
  for (const wyjscieM of [400, 60, 12]) {
    const wolne = (p: { x: number; y: number }) => city.isFree(p.x, p.y, 4, 4) && city.reachesFar(p.x, p.y, wyjscieM);
    if (wolne({ x, y })) return { x, y };
    const pierwsze = (lista: P[], prob: number) => {
      const zle: P[] = [];
      for (const p of lista.sort((a, b) => a.d - b.d)) {
        if (zle.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 12 * M) || !city.isFree(p.x, p.y, 4, 4)) continue;
        if (wolne(p)) return p;
        if (zle.push(p) >= prob) break;
      }
      return null;
    };
    const ulice: P[] = [], grunt: P[] = [];
    for (const l of city.queryLines({ x0: x - r, y0: y - r, x1: x + r, y1: y + r })) {
      if (!ROAD_KINDS.has(l.kind) || l.elevated) continue;
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const dx = l.pts[i + 2] - l.pts[i], dy = l.pts[i + 3] - l.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (4 * M)));
        for (let s = 0; s <= n; s++) {
          const px = l.pts[i] + dx * s / n, py = l.pts[i + 1] + dy * s / n, d = Math.hypot(px - x, py - y);
          if (d <= r) ulice.push({ x: px, y: py, d });
        }
      }
    }
    const ulica = pierwsze(ulice, 25);
    if (ulica && Math.hypot(ulica.x - x, ulica.y - y) <= 400 * M) return { x: ulica.x, y: ulica.y };
    for (let d = 6; d <= zasiegM; d += Math.max(6, d * .04)) {
      const n = Math.max(8, Math.ceil(2 * Math.PI * d / Math.max(8, d * .06)));
      for (let i = 0; i < n; i++) grunt.push({ x: x + Math.cos(i / n * 2 * Math.PI) * d * M, y: y + Math.sin(i / n * 2 * Math.PI) * d * M, d: d * M });
    }
    const pole = pierwsze(grunt, 25);
    const best = [ulica, pole].filter((p): p is P => !!p).sort((a, b) => a.d - b.d)[0];
    if (best) return { x: best.x, y: best.y };
  }
  return null;
}

/** The nearest landing to a place on Earth, on the map that owns it (`mapa` = travel.getSurfaceMap). */
export async function ladowisko(cel: LatLon, mapa: (lat: number, lon: number) => Promise<CityMap>) {
  const lad = await najblizszyLad(cel);
  if (!lad) return null;
  const sprawdz = async (p: LatLon) => {
    const city = await mapa(p.lat, p.lon), at = city.fromLatLon(p.lat, p.lon);
    for (const m of [500, 1500]) {
      await cierpliwie(() => city.ensure(at.x, at.y, (m + 450) * PX_PER_M));
      const w = stanPrzy(city, at.x, at.y, m);
      if (w) return { city, ...w, ...city.toLatLon(w.x, w.y) };
    }
    return null;
  };
  const tu = await sprawdz(lad);
  if (tu) return tu;
  // Cliffs, a glacier, a big closed site: the nearest road of the wider world.
  const doDrogi = await szukajWSwiecie(lad, [13, 11, 9, 7, 5], droga);
  return doDrogi && sprawdz(doDrogi);
}
