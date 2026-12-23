import type { VectorTile, VectorTileLayer } from '@mapbox/vector-tile';
import { kafelSwiata, tilesOver } from '../../map/world';
import { lang } from '../../i18n';
import type { Paleta } from './paleta';

// The wide views (region, world) are drawn from the world map's own low-zoom tiles: the same way for every
// place on Earth. Mercator, so a tile is a square on the screen; its shapes are kept as paths and only moved.

export interface Kadr { W: number; H: number; /** Canvas px per whole-world width. */ skala: number; lat: number; lon: number }

const mx = (lon: number) => (lon + 180) / 360;
const my = (lat: number) => (1 - Math.asinh(Math.tan((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)) / Math.PI) / 2;
const zMx = (x: number) => x * 360 - 180;
const zMy = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

/** `km` = half of the view's shorter side. */
export const kadr = (W: number, H: number, lat: number, lon: number, km: number): Kadr =>
  ({ W, H, lat, lon, skala: (Math.min(W, H) / (2 * km)) * 40075 * Math.cos((lat * Math.PI) / 180) });
export const naEkran = (k: Kadr, lat: number, lon: number) =>
  [k.W / 2 + (mx(lon) - mx(k.lon)) * k.skala, k.H / 2 + (my(lat) - my(k.lat)) * k.skala] as const;
export const zEkranu = (k: Kadr, x: number, y: number) =>
  ({ lat: zMy(my(k.lat) + (y - k.H / 2) / k.skala), lon: zMx(mx(k.lon) + (x - k.W / 2) / k.skala) });

interface Nazwa { nazwa: string; lat: number; lon: number; typ: 'miasto' | 'miasteczko' | 'wies' | 'dzielnica'; ludzie: number }
interface Kafel { ziemia: Path2D | null; las: Path2D; park: Path2D; pole: Path2D; zabudowa: Path2D; woda: Path2D; rzeki: Path2D; autostrady: Path2D; glowne: Path2D; srednie: Path2D; tory: Path2D; extent: number; nazwy: Nazwa[] }

const LAS = new Set(['forest', 'wood', 'nature_reserve', 'national_park', 'protected_area', 'scrub']);
const PARK = new Set(['park', 'cemetery', 'golf_course', 'recreation_ground', 'grass', 'grassland', 'meadow', 'garden', 'zoo', 'allotments']);
const ZABUDOWA = new Set(['residential', 'commercial', 'industrial', 'urban_area', 'retail', 'university', 'college', 'school', 'hospital', 'railway']);

const gotowe = new Map<string, Kafel | null>();
const wDrodze = new Set<string>();

function rozbierz(vt: VectorTile, z: number, x: number, y: number): Kafel {
  const P = () => new Path2D();
  const k: Kafel = { ziemia: null, las: P(), park: P(), pole: P(), zabudowa: P(), woda: P(), rzeki: P(), autostrady: P(), glowne: P(), srednie: P(), tory: P(), extent: 4096, nazwy: [] };
  const kazdy = (l: VectorTileLayer | undefined, f: (p: Record<string, unknown>, rysuj: (cel: Path2D) => void, typ: number) => void) => {
    for (let i = 0; l && i < l.length; i++) {
      k.extent = l.extent;
      const c = l.feature(i);
      f(c.properties, (cel) => {
        for (const r of c.loadGeometry()) {
          r.forEach((q, j) => (j ? cel.lineTo(q.x, q.y) : cel.moveTo(q.x, q.y)));
          if (c.type === 3) cel.closePath();
        }
      }, c.type);
    }
  };
  const L = vt.layers;
  if (L.earth) {
    k.ziemia = P();
    const zm = k.ziemia;
    kazdy(L.earth, (_p, rysuj, typ) => { if (typ === 3) rysuj(zm); });
  }
  for (const l of [L.landcover, L.landuse]) kazdy(l, (p, rysuj, typ) => {
    const r = String(p.kind);
    if (typ !== 3) return;
    if (LAS.has(r)) { if (r === 'forest' || r === 'wood' || r === 'scrub') rysuj(k.las); }
    else if (PARK.has(r)) rysuj(k.park);
    else if (r === 'farmland') rysuj(k.pole);
    else if (ZABUDOWA.has(r)) rysuj(k.zabudowa);
  });
  kazdy(L.water, (p, rysuj, typ) => {
    if (typ === 3) rysuj(k.woda);
    else if (typ === 2 && (p.kind === 'river' || p.kind === 'canal')) rysuj(k.rzeki);
  });
  kazdy(L.roads, (p, rysuj) => {
    if (p.kind === 'highway') rysuj(k.autostrady);
    else if (p.kind === 'major_road') rysuj(p.kind_detail === 'trunk' || p.kind_detail === 'primary' ? k.glowne : k.srednie);
    else if (p.kind === 'rail') { if (!p.kind_detail || p.kind_detail === 'rail') rysuj(k.tory); }
  });
  const n = 2 ** z, l = L.places;
  for (let i = 0; l && i < l.length; i++) {
    const c = l.feature(i), p = c.properties, d = String(p.kind_detail);
    const typ = p.kind === 'locality' ? (({ city: 'miasto', town: 'miasteczko', village: 'wies' }) as const)[d]
      : p.kind === 'macrohood' || (p.kind === 'neighbourhood' && d === 'suburb') ? 'dzielnica' as const : undefined;
    const q = c.loadGeometry()[0]?.[0];
    const nazwa = lang === 'pl' ? p['name:pl'] ?? p.name : p['name:en'] ?? p.name;
    // Points in the tile's margin belong to the neighbour too.
    if (!typ || !q || !nazwa || q.x < 0 || q.y < 0 || q.x >= l.extent || q.y >= l.extent) continue;
    k.nazwy.push({ nazwa: String(nazwa), lat: zMy((y + q.y / l.extent) / n), lon: zMx((x + q.x / l.extent) / n), typ, ludzie: Number(p.population) || 0 });
  }
  return k;
}

/** The tiles for a view; the missing ones are fetched and `gotowy` runs as each arrives. */
function kafle(k: Kadr, z: number, gotowy: () => void) {
  const a = zEkranu(k, 0, k.H), b = zEkranu(k, k.W, 0);
  const out: { z: number; x: number; y: number; k: Kafel }[] = [];
  let komplet = true;
  for (const [x, y] of tilesOver(z, a.lat, a.lon, b.lat, b.lon)) {
    const klucz = `${z}/${x}/${y}`;
    const g = gotowe.get(klucz);
    if (g) out.push({ z, x, y, k: g });
    if (g !== undefined) continue;
    komplet = false;
    if (wDrodze.has(klucz)) continue;
    wDrodze.add(klucz);
    kafelSwiata(z, x, y).then((vt) => { gotowe.set(klucz, vt ? rozbierz(vt, z, x, y) : null); }, () => {
      // Offline: don't ask again at once with every redraw.
      setTimeout(() => wDrodze.delete(klucz), 5000);
    }).then(() => { if (gotowe.has(klucz)) { wDrodze.delete(klucz); gotowy(); } });
  }
  return { kafle: out, komplet };
}

/** The tile zoom for a view: about 512 CSS px per tile. */
const poziomKafli = (k: Kadr, dpr: number) => Math.max(1, Math.min(12, Math.round(Math.log2(k.skala / dpr / 512) - 0.15)));

/** Draws the ground, water, roads and railways. False while nothing has arrived (offline: the caller's own drawing stays). */
export function rysujPodklad(ctx: CanvasRenderingContext2D, k: Kadr, dpr: number, p: Paleta, gotowy: () => void, drogi: boolean): boolean {
  const z = poziomKafli(k, dpr);
  let lista = kafle(k, z, gotowy).kafle;
  // Tests' small samples hold no low zooms next to them, slow networks take a while: a coarser tile fills in.
  if (!lista.length && z > 2) lista = kafle(k, z - 2, gotowy).kafle;
  if (!lista.length) return false;
  const kazdy = (f: (t: Kafel, px: number) => void) => {
    for (const t of lista) {
      const n = 2 ** t.z, s = k.skala / n / t.k.extent;
      ctx.setTransform(s, 0, 0, s, k.W / 2 + (t.x / n - mx(k.lon)) * k.skala, k.H / 2 + (t.y / n - my(k.lat)) * k.skala);
      f(t.k, dpr / s);
    }
  };
  ctx.lineJoin = ctx.lineCap = 'round';
  const wypelnij = (co: (t: Kafel) => Path2D | null, kolor: string) => {
    ctx.fillStyle = kolor;
    kazdy((t) => { const q = co(t); if (q) ctx.fill(q); }); // nonzero: tile rings carry their winding, overlaps stay filled
  };
  const obrysuj = (co: (t: Kafel) => Path2D, kolor: string, szer: number) => {
    ctx.strokeStyle = kolor;
    kazdy((t, px) => { ctx.lineWidth = szer * px; ctx.stroke(co(t)); });
  };
  // Sea only where a tile has a coast to show; then its land.
  ctx.fillStyle = p.morze;
  kazdy((t) => { if (t.ziemia) ctx.fillRect(-1, -1, t.extent + 2, t.extent + 2); });
  wypelnij((t) => t.ziemia, p.teren);
  wypelnij((t) => t.pole, p.pole);
  wypelnij((t) => t.zabudowa, p.zabudowa);
  wypelnij((t) => t.park, p.park);
  wypelnij((t) => t.las, p.las);
  wypelnij((t) => t.woda, p.woda);
  obrysuj((t) => t.rzeki, p.woda, z >= 9 ? 2 : 1);
  if (drogi) {
    const m = z >= 10 ? 1 : 0.55;
    obrysuj((t) => t.tory, p.tory, 1 * m);
    if (z >= 9) obrysuj((t) => t.srednie, p.krawedz, 2.2 * m);
    if (z >= 9) obrysuj((t) => t.srednie, p.droga, 1.2 * m);
    if (z >= 7) obrysuj((t) => t.glowne, p.krawedz, 4 * m);
    if (z >= 7) obrysuj((t) => t.glowne, p.drogaDuza, 2.6 * m);
    obrysuj((t) => t.autostrady, p.krawedz, 5 * m);
    obrysuj((t) => t.autostrady, p.drogaDuza, 3.4 * m);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return true;
}

/** Where the map's own zero lies on the canvas: whatever is tied to it moves with the ground. */
export const zero = (k: Kadr) => [k.W / 2 - mx(k.lon) * k.skala, k.H / 2 - my(k.lat) * k.skala] as const;

/** Towns and districts of a view, the biggest first; `dz` = how many zooms deeper than the ground's tiles. */
export function nazwyWidoku(k: Kadr, dpr: number, dz: number, gotowy: () => void): Nazwa[] {
  const z = Math.max(3, Math.min(12, poziomKafli(k, dpr) + dz));
  const waga = { miasto: 1e9, miasteczko: 1e8, dzielnica: 1e7, wies: 0 };
  const byly = new Set<string>();
  return kafle(k, z, gotowy).kafle.flatMap((t) => t.k.nazwy)
    .sort((a, b) => waga[b.typ] + b.ludzie - waga[a.typ] - a.ludzie)
    .filter((n) => {
      const klucz = `${n.nazwa}|${n.lat.toFixed(1)}|${n.lon.toFixed(1)}`;
      return !byly.has(klucz) && !!byly.add(klucz);
    });
}
