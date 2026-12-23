// Czyje jest to miejsce na mapie świata (właściciel, 23.12.2026: „gra ma działać płynnie na całym świecie”).
// Świat poza przygotowanymi mapami dzieli się na sektory 0,1° (worldRules.ts). Bohater idzie po jednej, niekończącej
// się mapie i nie przeładowuje sceny na linii sektora, ale wszystko, co losujemy z numeru kratki (grupy, obozy,
// drzewa, kapsle…), musi wyjść tak samo na każdej mapie. Dlatego kratki liczy zawsze sektor, w którym leży ich
// środek, we WŁASNYCH współrzędnych; tutaj zamieniamy je na współrzędne mapy, po której idziemy.
// We własnym sektorze nic się nie zmienia: te same numery, te same pozycje.
// CityMap nie może tego importować (split-map uruchamia go w Node), stąd zaczepy w map/world.ts.
import { PX_PER_M, type CityMap } from './CityMap';

interface Punkt { x: number; y: number }
/** Kratka siatki K: `cx, cy` w jednostkach kratki TEJ mapy (u sąsiada ułamkowe), `id, kx, ky` u właściciela. */
export interface Kratka { cx: number; cy: number; id: string; kx: number; ky: number }
/** Sektor widziany z mapy: prostokąt i przeliczenie x' = ax·x + bx, y' = ay·y + by na jego współrzędne. */
export interface Sektor { id: string; x0: number; y0: number; x1: number; y1: number; ax: number; bx: number; ay: number; by: number }

const ID = /^w:(-?[\d.]+),(-?[\d.]+)$/;
const srodki = new Map<string, { lat: number; lon: number } | null>();
/** Środek mapy świata z jej id albo null (Lublin, miasteczka, lochy, hale). */
export function srodekMapy(id: string) {
  let o = srodki.get(id);
  if (o === undefined) {
    const m = ID.exec(id);
    srodki.set(id, o = m ? { lat: Number(m[1]), lon: Number(m[2]) } : null);
  }
  return o;
}

// To samo odwzorowanie co CityMap.fromLatLon (metry na stopień w środku mapy).
const mLat = (lat: number) => 111132.954 - 559.822 * Math.cos((2 * lat * Math.PI) / 180);
const mLon = (lat: number) => 111412.84 * Math.cos((lat * Math.PI) / 180);

type Zmiana = { ax: number; bx: number; ay: number; by: number };
const zmiany = new Map<string, Zmiana>();
/** Przeliczenie px mapy świata `z` na px mapy świata `na`. Z samych id, więc działa też dla map niewczytanych. */
function zmiana(z: string, na: string): Zmiana {
  const k = z + '>' + na;
  let t = zmiany.get(k);
  if (!t) zmiany.set(k, (t = policzZmiane(z, na)));
  return t;
}
function policzZmiane(z: string, na: string): Zmiana {
  const a = srodekMapy(z)!, b = srodekMapy(na)!;
  if (z === na) return { ax: 1, bx: 0, ay: 1, by: 0 };
  return {
    ax: mLon(b.lat) / mLon(a.lat), bx: (a.lon - b.lon) * mLon(b.lat) * PX_PER_M,
    ay: mLat(b.lat) / mLat(a.lat), by: (b.lat - a.lat) * mLat(b.lat) * PX_PER_M,
  };
}

const stopnie = (n: number) => n / 10;
const idSektora = (i: number, j: number) => `w:${stopnie(j).toFixed(4)},${stopnie(i).toFixed(4)}`;

interface Siatka { o: { lat: number; lon: number }; wlasny: Sektor; znane: Map<number, Sektor> }
const siatki = new WeakMap<CityMap, Siatka | null>();
/** null = mapa jest jednym sektorem (przygotowana, loch, obrócona makieta). */
function siatka(city: CityMap): Siatka | null {
  let s = siatki.get(city);
  if (s !== undefined) return s;
  const o = srodekMapy(city.id);
  // Obrócony rzut (?obrot=, tylko makieta) nie ma prostokątnych sektorów.
  if (!o || Math.abs(city.fromLatLon(o.lat, o.lon + 0.01).y) > 1e-6) s = null;
  else {
    s = { o, wlasny: undefined as unknown as Sektor, znane: new Map() };
    s.wlasny = sektor(city.id, s, Math.floor(o.lon * 10 + 0.5), Math.floor(o.lat * 10 + 0.5));
  }
  siatki.set(city, s);
  return s;
}

function sektor(mapa: string, s: Siatka, i: number, j: number): Sektor {
  const k = i * 4096 + j;
  let q = s.znane.get(k);
  if (!q) {
    const { o } = s, id = idSektora(i, j);
    const sx = mLon(o.lat) * PX_PER_M, sy = mLat(o.lat) * PX_PER_M;
    s.znane.set(k, q = {
      id, ...zmiana(mapa, id),
      x0: ((i - 0.5) / 10 - o.lon) * sx, x1: ((i + 0.5) / 10 - o.lon) * sx,
      y0: (o.lat - (j + 0.5) / 10) * sy, y1: (o.lat - (j - 0.5) / 10) * sy,
    });
  }
  return q;
}

const wewnatrz = (q: Sektor, x: number, y: number) => x >= q.x0 && x < q.x1 && y > q.y0 && y <= q.y1;
const kolumna = (s: Siatka, x: number) => Math.floor((s.o.lon + x / (mLon(s.o.lat) * PX_PER_M)) * 10 + 0.5);
const wiersz = (s: Siatka, y: number) => Math.floor((s.o.lat - y / (mLat(s.o.lat) * PX_PER_M)) * 10 + 0.5);

/** Sektor, w którym leży punkt; null = mapa bez sektorów. */
export function sektorW(city: CityMap, x: number, y: number): Sektor | null {
  const s = siatka(city);
  if (!s) return null;
  return wewnatrz(s.wlasny, x, y) ? s.wlasny : sektor(city.id, s, kolumna(s, x), wiersz(s, y));
}
/** Sektory sięgające ramki (własny też, gdy sięga); [] = mapa bez sektorów. */
export function sektoryW(city: CityMap, b: { x0: number; y0: number; x1: number; y1: number }): Sektor[] {
  const s = siatka(city);
  if (!s) return [];
  if (wewnatrz(s.wlasny, b.x0, b.y0) && wewnatrz(s.wlasny, b.x1, b.y1)) return [s.wlasny];
  const out: Sektor[] = [];
  for (let j = wiersz(s, b.y1); j <= wiersz(s, b.y0); j++)
    for (let i = kolumna(s, b.x0); i <= kolumna(s, b.x1); i++) out.push(sektor(city.id, s, i, j));
  return out;
}

/** Id mapy, do której należy punkt, i jego współrzędne na niej. */
export function wlasciciel(city: CityMap, x: number, y: number): { id: string } & Punkt {
  const q = sektorW(city, x, y);
  return !q || q.id === city.id ? { id: city.id, x, y } : { id: q.id, x: q.ax * x + q.bx, y: q.ay * y + q.by };
}

/** Kratki siatki K sięgające ramki. Kratka należy do sektora, w którym leży jej środek. */
export function kratki(city: CityMap, K: number, x0: number, y0: number, x1: number, y1: number): Kratka[] {
  const out: Kratka[] = [];
  const s = siatka(city), id = city.id;
  const wlasne = !s || (wewnatrz(s.wlasny, x0 - K, y0 - K) && wewnatrz(s.wlasny, x1 + K, y1 + K));
  if (wlasne) {
    const a = Math.floor(x0 / K), b = Math.floor(x1 / K), c = Math.floor(y0 / K), d = Math.floor(y1 / K);
    for (let cx = a; cx <= b; cx++) for (let cy = c; cy <= d; cy++) out.push({ cx, cy, id, kx: cx, ky: cy });
    return out;
  }
  for (const q of sektoryW(city, { x0: x0 - K, y0: y0 - K, x1: x1 + K, y1: y1 + K })) {
    const kw = K / q.ax, kh = K / q.ay;
    const a = Math.floor((q.ax * x0 + q.bx) / K), b = Math.floor((q.ax * x1 + q.bx) / K);
    const c = Math.floor((q.ay * y0 + q.by) / K), d = Math.floor((q.ay * y1 + q.by) / K);
    for (let kx = a; kx <= b; kx++) for (let ky = c; ky <= d; ky++) {
      const lx = (kx * K - q.bx) / q.ax, ly = (ky * K - q.by) / q.ay;
      if (!wewnatrz(q, lx + kw / 2, ly + kh / 2)) continue;
      out.push(q.id === id ? { cx: kx, cy: ky, id, kx, ky } : { cx: lx / K, cy: ly / K, id: q.id, kx, ky });
    }
  }
  return out;
}

/** Właściciel kratki podanej w jednostkach tej mapy (`cx, cy` z `kratki`): do ziaren i trwałych identyfikatorów. */
export function kto(city: CityMap, K: number, cx: number, cy: number): Kratka {
  const wlasna = { cx, cy, id: city.id, kx: cx, ky: cy };
  if (Number.isInteger(cx) && Number.isInteger(cy)) return wlasna;
  // Ułamkowa = z siatki sąsiada: tego, u którego numery wychodzą całe (środek może leżeć o krok od linii).
  const x = (cx + 0.5) * K, y = (cy + 0.5) * K, z = K / 100 + 1;
  let naj = wlasna, blad = 1e-3;
  for (const q of sektoryW(city, { x0: x - z, y0: y - z, x1: x + z, y1: y + z })) {
    if (q.id === city.id) continue;
    const kx = (q.ax * cx * K + q.bx) / K, ky = (q.ay * cy * K + q.by) / K;
    const e = Math.abs(kx - Math.round(kx)) + Math.abs(ky - Math.round(ky));
    if (e < blad) { blad = e; naj = { cx, cy, id: q.id, kx: Math.round(kx) + 0, ky: Math.round(ky) + 0 }; }
  }
  return naj;
}

/** Kratka, w której leży punkt (dokładnie jedna; na szwie sektorów ta, której właściciel ma ten punkt). */
export function kratkaW(city: CityMap, K: number, x: number, y: number): Kratka {
  const q = sektorW(city, x, y);
  if (!q || q.id === city.id) { const cx = Math.floor(x / K), cy = Math.floor(y / K); return { cx, cy, id: city.id, kx: cx, ky: cy }; }
  const kx = Math.floor((q.ax * x + q.bx) / K), ky = Math.floor((q.ay * y + q.by) / K);
  return { cx: (kx * K - q.bx) / q.ax / K, cy: (ky * K - q.by) / q.ay / K, id: q.id, kx, ky };
}

/** Czy koło leży całe u właściciela środka: duże budowle (obóz, fort) nie stają na szwie, więc nie najdą na sąsiednią. */
export function calyUWlasciciela(city: CityMap, K: number, cx: number, cy: number, x: number, y: number, r: number) {
  const q = sektorW(city, (cx + 0.5) * K, (cy + 0.5) * K);
  return !q || (x - r >= q.x0 && x + r < q.x1 && y - r > q.y0 && y + r <= q.y1);
}

/** Jak daleko (stopnie) sprawy z sąsiednich sektorów są „na tej mapie”: ~110 km, dużo więcej niż spacer. */
export const BLISKO_STOPNI = 1;
/** Zapisane miejsce {m, x, y} na mapie, po której idziemy; null = daleko albo na przygotowanej mapie (zostaje, jak było). */
export function naTeMape(city: CityMap, m: string, p: Punkt): Punkt | null {
  const o = srodekMapy(city.id);
  if (!o || !srodekMapy(m) || !siatka(city)) return null;
  const q = przenies(m, city.id, p)!;
  const { lat, lon } = city.toLatLon(q.x, q.y);
  return Math.abs(lat - o.lat) <= BLISKO_STOPNI && Math.abs(lon - o.lon) <= BLISKO_STOPNI ? q : null;
}

/** Dwie mapy świata: ten sam ląd w innych współrzędnych (można przeliczyć punkt bez zmiany miejsca). */
export const tenSamSwiat = (a: string, b: string) => a === b || (!!srodekMapy(a) && !!srodekMapy(b));
/** Punkt z mapy `z` na mapie `na`; null, gdy to nie są dwie mapy świata. */
export function przenies(z: string, na: string, p: Punkt): Punkt | null {
  if (z === na) return { x: p.x, y: p.y };
  if (!tenSamSwiat(z, na)) return null;
  const t = zmiana(z, na);
  return { x: t.ax * p.x + t.bx, y: t.ay * p.y + t.by };
}

/** Klucz kratki w scenie: we własnym sektorze same numery (jak zawsze), u sąsiada poprzedzone jego id i „|”. */
export const kluczKratki = (city: CityMap, q: Pick<Kratka, 'id' | 'kx' | 'ky'>, sep = ',') =>
  `${q.id === city.id ? '' : `${q.id}|`}${q.kx}${sep}${q.ky}`;
/** Ten sam klucz bez id sąsiada: do ziaren, które mają wyjść tak samo na każdej mapie. */
export const bezMapy = (klucz: string) => klucz.slice(klucz.indexOf('|') + 1);
/** Czyja to rzecz: z klucza „mapa|…” albo z identyfikatora zaczynającego się od id mapy świata. */
export const mapaZKlucza = (city: CityMap, klucz: string) => /^w:-?[\d.]+,-?[\d.]+(?=[|:/])/.exec(klucz)?.[0] ?? city.id;
