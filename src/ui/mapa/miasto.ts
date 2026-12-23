import { ROAD_KINDS, type CityMap } from '../../map/CityMap';
import type { Paleta } from './paleta';
import type { Ulica } from './etykiety';
import { polaczOdcinki } from './etykiety';

// The closest view (the district), drawn from the game's own map: the same buildings and streets the hero
// walks among, only calmer. What the hero doesn't know is covered afterwards (nieznane.ts).

export interface Widok { W: number; H: number; dpr: number; /** Canvas px per map px. */ s: number; x0: number; y0: number; x1: number; y1: number }

const RZEKI = new Set(['river', 'stream', 'ditch']);
const DUZE = new Set(['major', 'medium']);
const KOLEJNOSC = ['pedestrian', 'minor', 'medium', 'major'];

export function rysujMiasto(ctx: CanvasRenderingContext2D, city: CityMap, w: Widok, p: Paleta) {
  const { areas, lines, buildings } = city.query(w);
  const { s, dpr } = w;
  const TEREN: Record<string, string> = {
    water: p.woda, forest: p.las, scrub: p.las, wetland: p.las, park: p.park, cemetery: p.park, grass: p.park, pitch: p.park, playground: p.park,
    farmland: p.pole, allotments: p.pole, plaza: p.plac, parking: p.plac, sand: p.piasek, rock: p.skala, glacier: p.skala,
  };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = p.teren;
  ctx.fillRect(0, 0, w.W, w.H);
  ctx.setTransform(s, 0, 0, s, -w.x0 * s, -w.y0 * s);
  ctx.lineJoin = ctx.lineCap = 'round';
  const pierscienie = (rings: number[][]) => {
    ctx.beginPath();
    for (const r of rings) {
      ctx.moveTo(r[0], r[1]);
      for (let i = 2; i < r.length; i += 2) ctx.lineTo(r[i], r[i + 1]);
      ctx.closePath();
    }
  };
  for (const a of areas) {
    // The streets are drawn from their lines below (the merged paving has thousands of holes and no hierarchy).
    const kolor = TEREN[a.kind];
    if (!kolor || (a.x1 - a.x0) * s < 3 * dpr) continue;
    pierscienie(a.rings);
    ctx.fillStyle = kolor;
    ctx.fill('evenodd');
  }
  const linia = (pts: number[]) => {
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  };
  const grupy = new Map<string, typeof lines>();
  for (const l of lines) {
    const g = grupy.get(l.kind);
    if (g) g.push(l);
    else grupy.set(l.kind, [l]);
  }
  const maluj = (rodzaj: string, kolor: string, szer: (naMapie: number) => number, kreski: number[] = []) => {
    const g = grupy.get(rodzaj);
    if (!g) return;
    ctx.beginPath();
    for (const l of g) linia(l.pts);
    ctx.strokeStyle = kolor;
    ctx.setLineDash(kreski.map((k) => (k * dpr) / s));
    ctx.lineWidth = (szer(g[0].width * s) / s);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  for (const r of RZEKI) maluj(r, p.woda, (n) => Math.max(n, (r === 'river' ? 2.5 : 1) * dpr));
  // The houses are one quiet tint, without outlines.
  ctx.fillStyle = p.zabudowa;
  for (const b of buildings) { if ((b.x1 - b.x0) * s < 2 * dpr) continue; pierscienie(b.rings); ctx.fill('evenodd'); }
  const min = (k: string) => (k === 'major' ? 5 : k === 'medium' ? 4 : 2.4) * dpr;
  const szer = (k: string) => (n: number) => Math.max(n, min(k));
  for (const k of KOLEJNOSC) maluj(k, p.krawedz, (n) => szer(k)(n) + 2 * dpr);
  for (const k of KOLEJNOSC) maluj(k, DUZE.has(k) ? p.drogaDuza : k === 'pedestrian' ? p.plac : p.droga, szer(k));
  maluj('rail', p.tory, () => 2.2 * dpr);
  maluj('rail', p.teren, () => 1.1 * dpr, [5, 5]);
  // Beyond the map's edge.
  if (city.boundary.length) {
    ctx.beginPath();
    ctx.rect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0);
    for (const r of city.boundary) { linia(r); ctx.closePath(); }
    ctx.fillStyle = p.poza;
    ctx.fill('evenodd');
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

const WAGA: Record<string, number> = { major: 4, medium: 3, pedestrian: 3 };

/** The bigger named streets in view as long lines in canvas px; `odWagi` = the least weight. */
export function uliceWidoku(city: CityMap, w: Widok, odWagi: number): Ulica[] {
  const poNazwie = new Map<string, { waga: number; k: number[][] }>();
  for (const l of city.queryLines(w)) {
    const waga = WAGA[l.kind] ?? 0;
    if (!l.name || !ROAD_KINDS.has(l.kind) || waga < odWagi) continue;
    const klucz = `${l.name}|${waga}`;
    let u = poNazwie.get(klucz);
    if (!u) poNazwie.set(klucz, (u = { waga, k: [] }));
    u.k.push(l.pts.map((v, i) => (i % 2 ? v - w.y0 : v - w.x0) * w.s));
  }
  return [...poNazwie].flatMap(([klucz, u]) =>
    polaczOdcinki(u.k, 2.5 * w.s).map((pts) => ({ nazwa: klucz.slice(0, klucz.lastIndexOf('|')), waga: u.waga, pts })));
}
