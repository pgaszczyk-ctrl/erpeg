import { FOG_CELL } from '../../map/Fog';
import { ROAD_KINDS, type CityMap } from '../../map/CityMap';
import type { Paleta } from './paleta';
import type { Ulica } from './etykiety';
import { polaczOdcinki } from './etykiety';

// The two closest views (streets, district), drawn from the game's own map: the same buildings and streets the hero
// walks among, only calmer. The unknown land is a sheet of plain paper with nothing but the main roads and water on it.

export interface Widok { W: number; H: number; dpr: number; /** Canvas px per map px. */ s: number; x0: number; y0: number; x1: number; y1: number }

const RZEKI = new Set(['river', 'stream', 'ditch']);
const DUZE = new Set(['major', 'medium']);
const KOLEJNOSC = ['steps', 'path', 'track', 'service', 'platform', 'pedestrian', 'minor', 'medium', 'major'];

export function rysujMiasto(ctx: CanvasRenderingContext2D, city: CityMap, w: Widok, p: Paleta, zblizenie: number) {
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
  if (zblizenie === 0) {
    ctx.fillStyle = p.budynek;
    ctx.strokeStyle = p.budynekKrawedz;
    ctx.lineWidth = dpr / s;
    for (const b of buildings) { pierscienie(b.rings); ctx.fill('evenodd'); ctx.stroke(); }
  } else {
    // Further out the houses are one quiet tint, without outlines.
    ctx.fillStyle = p.zabudowa;
    for (const b of buildings) { if ((b.x1 - b.x0) * s < 2 * dpr) continue; pierscienie(b.rings); ctx.fill('evenodd'); }
  }
  const drogi = zblizenie === 0 ? KOLEJNOSC : KOLEJNOSC.filter((k) => k !== 'steps' && k !== 'path' && k !== 'track' && k !== 'service' && k !== 'platform');
  const min = (k: string) => (k === 'major' ? 5 : k === 'medium' ? 4 : k === 'service' ? 1.5 : 2.4) * dpr;
  const szer = (k: string) => (n: number) => Math.max(n, min(k));
  const cienka = (k: string) => k === 'path' || k === 'steps' || k === 'track';
  for (const k of drogi) if (!cienka(k)) maluj(k, p.krawedz, (n) => szer(k)(n) + 2 * dpr);
  for (const k of drogi) {
    if (cienka(k)) maluj(k, p.sciezka, () => 1.3 * dpr, [4, 3]);
    else maluj(k, DUZE.has(k) ? p.drogaDuza : k === 'pedestrian' ? p.plac : p.droga, szer(k));
  }
  maluj('rail', p.tory, () => 2.2 * dpr);
  maluj('rail', p.teren, () => 1.1 * dpr, [5, 5]);
  if (zblizenie === 0) maluj('tram', p.tory, () => dpr);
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

let maska: HTMLCanvasElement | null = null, arkusz: HTMLCanvasElement | null = null;

/** The unknown land: paper over everything unexplored; on it only the main roads and the water, faintly. */
export function rysujNieznane(ctx: CanvasRenderingContext2D, city: CityMap, w: Widok, p: Paleta, znane: (gx: number, gy: number) => boolean) {
  const krok = Math.max(2, Math.round(2 * w.dpr)); // canvas px per sample
  const n = Math.ceil(w.W / krok), m = Math.ceil(w.H / krok);
  maska ??= document.createElement('canvas');
  arkusz ??= document.createElement('canvas');
  if (maska.width !== n || maska.height !== m) { maska.width = n; maska.height = m; }
  const mc = maska.getContext('2d', { willReadFrequently: true })!;
  const img = mc.createImageData(n, m);
  for (let j = 0; j < m; j++) {
    const gy = Math.floor((w.y0 + ((j + 0.5) * krok) / w.s) / FOG_CELL);
    for (let i = 0; i < n; i++) if (!znane(Math.floor((w.x0 + ((i + 0.5) * krok) / w.s) / FOG_CELL), gy)) img.data[(j * n + i) * 4 + 3] = 255;
  }
  mc.putImageData(img, 0, 0);
  if (arkusz.width !== w.W || arkusz.height !== w.H) { arkusz.width = w.W; arkusz.height = w.H; }
  const a = arkusz.getContext('2d')!;
  a.setTransform(1, 0, 0, 1, 0, 0);
  a.globalCompositeOperation = 'source-over';
  a.fillStyle = p.mgla;
  a.fillRect(0, 0, w.W, w.H);
  // Hatching fixed to the map, so it moves with the ground.
  const odstep = 9 * w.dpr;
  const faza = (((-(w.x0 + w.y0) * w.s) % odstep) + odstep) % odstep;
  a.strokeStyle = p.mglaKreska;
  a.lineWidth = 2 * w.dpr;
  a.beginPath();
  for (let d = faza - odstep; d < w.W + w.H + odstep; d += odstep) { a.moveTo(d, 0); a.lineTo(d - w.H, w.H); }
  a.stroke();
  a.setTransform(w.s, 0, 0, w.s, -w.x0 * w.s, -w.y0 * w.s);
  a.lineJoin = a.lineCap = 'round';
  a.fillStyle = p.mglaWoda;
  for (const o of city.areasIn(w)) if (o.kind === 'water' && (o.x1 - o.x0) * w.s > 12 * w.dpr) {
    a.beginPath();
    for (const r of o.rings) { a.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) a.lineTo(r[i], r[i + 1]); a.closePath(); }
    a.fill('evenodd');
  }
  const linie = city.queryLines(w);
  for (const [rodzaje, kolor, szer] of [[['river'], p.mglaWoda, 3], [['medium'], p.mglaDroga, 2.5], [['major'], p.mglaDroga, 4.5]] as const) {
    a.beginPath();
    for (const l of linie) if ((rodzaje as readonly string[]).includes(l.kind)) { a.moveTo(l.pts[0], l.pts[1]); for (let i = 2; i < l.pts.length; i += 2) a.lineTo(l.pts[i], l.pts[i + 1]); }
    a.strokeStyle = kolor;
    a.lineWidth = (szer * w.dpr) / w.s;
    a.stroke();
  }
  a.setTransform(1, 0, 0, 1, 0, 0);
  a.globalCompositeOperation = 'destination-in';
  a.imageSmoothingEnabled = true;
  a.drawImage(maska, 0, 0, n * krok, m * krok);
  a.globalCompositeOperation = 'source-over';
  ctx.drawImage(arkusz, 0, 0);
}

const WAGA: Record<string, number> = { major: 4, medium: 3, pedestrian: 3, minor: 2, service: 1, path: 1, track: 1, steps: 1 };

/** The named streets in view as long lines in canvas px; `odWagi`: 2 = also side streets, 3 = the bigger ones only. */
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
