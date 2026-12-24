// Flora i ziemia miejsca na mapach świata: kafle public/ziemia (scripts/ziemia/zloz.py; ekoregiony RESOLVE 2017, ESA WorldCover
// 2021, kolory Sentinel-2 cloudless 2016 EOX – wszystko CC BY 4.0). Kratka 0,1° (ok. 11 km). Mapy Lublina i miasteczek nie mają
// flory: wyglądają jak dotąd. Bez Phasera i DOM-u; testy w Node podają własne `zrodlo`.
import { unzlibSync } from 'fflate';
import { FLORA, profilFlory, type ProfilFlory } from '../content/flora';
import { szum } from '../gen/wspolne';
import type { BarwyZiemi } from '../gen/ziemie';

/** Podkład z satelity: co przeważa w kratce (zloz.py). */
export const PODKLAD = { nic: 0, las: 1, krzewy: 2, trawa: 3, pole: 4, gola: 5, lod: 6, mokradlo: 7 } as const;
export interface MiejsceFlory { n: number; profil: ProfilFlory; /** Udziały 0..1. */ mech: number; gola: number; podklad: number; barwy: BarwyZiemi }

const N = 100, POLE = N * N;
const kafle = new Map<string, Uint8Array | null>();
const wDrodze = new Map<string, Promise<void>>();
/** Skąd brać kafle (gra: obok strony; Node: z dysku). */
export const ZIEMIA = { zrodlo: async (k: string): Promise<Uint8Array | null> => {
  const r = await fetch(`ziemia/${k}.bin`);
  return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
} };

const kratka = (lat: number, lon: number): [number, number] => [Math.max(0, Math.min(1799, Math.floor((90 - lat) * 10))), ((Math.floor((lon + 180) * 10) % 3600) + 3600) % 3600];
function wczytaj(k: string): Promise<void> {
  if (kafle.has(k)) return Promise.resolve();
  let p = wDrodze.get(k);
  if (!p) {
    p = (async () => {
      for (let i = 0; ; i++) {
        try {
          const b = await ZIEMIA.zrodlo(k);
          // Serwer gry na brak pliku może odesłać stronę HTML: zlib zaczyna się od bajtu 0x78.
          kafle.set(k, b && b[0] === 0x78 ? unzlibSync(b) : null);
          return;
        } catch (e) {
          if (i >= 2) { console.warn('ziemia', k, e); return; } // bez zapamiętania: spróbuje przy następnym kafelku
          await new Promise((ok) => setTimeout(ok, 500 * 2 ** i));
        }
      }
    })().finally(() => wDrodze.delete(k));
    wDrodze.set(k, p);
  }
  return p;
}
/** Kafle wokół punktu (z zapasem 0,3°, więc granica kafla nie przychodzi za późno). */
export async function wczytajFlore(lat: number, lon: number) {
  const s = new Set<string>();
  for (const a of [-0.3, 0.3]) for (const b of [-0.3, 0.3]) { const [y, x] = kratka(lat + a, lon + b); s.add(`${Math.floor(x / N)}_${Math.floor(y / N)}`); }
  await Promise.all([...s].map(wczytaj));
}

const kolor565 = (a: number, b: number) => { const v = a << 8 | b, r = v >> 11, g = v >> 5 & 63, c = v & 31; return ((255 << 24) | ((c << 3 | c >> 2) << 16) | ((g << 2 | g >> 4) << 8) | (r << 3 | r >> 2)) >>> 0; };
function bajt(y: number, x: number, w: number) {
  const k = kafle.get(`${Math.floor(x / N)}_${Math.floor(y / N)}`);
  return k ? k[w * POLE + (y % N) * N + (x % N)] : -1;
}
/** Kratka pod punktem albo null (morze, brak pliku, jeszcze nie wczytana). */
export function floraW(lat: number, lon: number): MiejsceFlory | null {
  const [y, x] = kratka(lat, lon), n = bajt(y, x, 0);
  if (n < 0 || n === 255 || n >= FLORA.length) return null;
  return { n, profil: profilFlory(n), mech: bajt(y, x, 1) / 100, gola: bajt(y, x, 2) / 100, podklad: bajt(y, x, 3),
    barwy: { c: kolor565(bajt(y, x, 4), bajt(y, x, 5)), j: kolor565(bajt(y, x, 6), bajt(y, x, 7)) } };
}
/**
 * Numer profilu z falującą granicą regionów: kratki mają 11 km, więc prosta krawędź byłaby widoczna. Szum we współrzędnych
 * geograficznych, żeby sąsiednie mapy świata widziały tę samą granicę.
 */
export function profilW(lat: number, lon: number): number | null {
  const a = (szum(lon * 37, lat * 53) - 0.5) * 0.09 + (szum(lon * 230 + 9, lat * 330 + 4) - 0.5) * 0.025;
  const b = (szum(lon * 37 + 31, lat * 53 + 17) - 0.5) * 0.11 + (szum(lon * 230 + 21, lat * 330 + 7) - 0.5) * 0.03;
  return (floraW(lat + a, lon + b) ?? floraW(lat, lon))?.n ?? null;
}

/** To, co dostaje malarz kawałka (Web Worker): jeden profil albo siatka co `b` px generatora od (x0, y0), i ziemia miejsca. */
export interface FloraZlecenia { ids: number | { x0: number; y0: number; b: number; w: number; h: number; v: Uint8Array }; mech: number; gola: number; barwy: BarwyZiemi }

interface MapaLL { id: string; toLatLon(x: number, y: number): { lat: number; lon: number } }
export const maFlore = (m: MapaLL) => m.id.startsWith('w:');
/** Flora prostokąta mapy (px mapy) dla malarza; `G` = px generatora na px mapy. */
export function floraKawalka(m: MapaLL, x0: number, y0: number, x1: number, y1: number, G: number): FloraZlecenia | undefined {
  if (!maFlore(m)) return undefined;
  const s = m.toLatLon((x0 + x1) / 2, (y0 + y1) / 2), f = floraW(s.lat, s.lon);
  if (!f) return undefined;
  const b = 32, w = Math.ceil((x1 - x0) * G / b) + 2, h = Math.ceil((y1 - y0) * G / b) + 2, v = new Uint8Array(w * h);
  let jeden = true;
  // Krok siatki to ok. 4 m: najpierw co ósmy węzeł, cała siatka tylko przy granicy regionów.
  const wez = (i: number, j: number) => { const p = m.toLatLon(x0 + i * b / G, y0 + j * b / G); return profilW(p.lat, p.lon) ?? f.n; };
  for (let j = 0; j < h && jeden; j += 8) for (let i = 0; i < w; i += 8) if (wez(i, j) !== f.n) { jeden = false; break; }
  if (jeden && wez(w - 1, h - 1) !== f.n) jeden = false;
  if (!jeden) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = wez(i, j);
  return { ids: jeden ? f.n : { x0: x0 * G, y0: y0 * G, b, w, h, v }, mech: f.mech, gola: f.gola, barwy: f.barwy };
}
/** Profil w punkcie mapy (px mapy); null = mapa bez flory. */
export function profilMapy(m: MapaLL, x: number, y: number): ProfilFlory | null {
  if (!maFlore(m)) return null;
  const p = m.toLatLon(x, y), n = Number.isFinite(p.lat) ? profilW(p.lat, p.lon) : null;
  return n === null ? null : profilFlory(n);
}
