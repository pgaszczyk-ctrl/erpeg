// Planer fortu osadniczego (atlas, etap 6) – czysta funkcja: ta sama mapa + ta sama kratka = ten sam fort u wszystkich
// graczy, po każdym wczytaniu i w każdej kolejności kafli (wołany, gdy cała okolica kratki jest wczytana). Bez Phasera.
//  1. Skupisko: domy (≥ 50 m², bez usług i zakazanych miejsc) łączone, gdy ramki dzieli ≤ grupujM; z długiej ulicówki
//     bierze się zwarty fragment kilkunastu domów (od domu-ziarna, najbliższe najpierw).
//  2. Odludzie: w promieniu odludzieM najwyżej odludzieMaks budynków (zwarte miasto odpada).
//  3. Obwód jak w obozach (właściciel 14.12.2026): wypukła obwiednia domów z zapasem marginesM, zapisana promieniem
//     w F.boki kierunkach od środka skupiska i lekko pofalowana; przycięta przed tranzytem (szosa, droga główna, tory,
//     rzeka), wodą i terenem zakazanym. Budynek przecięty murem: środkiem w środku – wciągnięty, inaczej mur się cofa.
//  4. W środku całe klepisko (jak mały obóz), drzewa wykarczowane; mur ciągły i gruby (siedliska/rysunki.ts rysujMur).
//  5. Bramy na przecięciach z bocznymi drogami i ścieżkami; gdy żadnej – brama w stronę najbliższej drogi.
//  6. Role: brama (warta), skład z wozem (plac najdalej od domów), maszyna/wozownia (przy największym domu),
//     dom rady (duży dom najdalej od bramy – wejście do wnętrza), schody na mur i zejście przy wieży drugiej bramy.
// W środku nie może stać szkoła, szpital, posterunek ani miejsce pamięci; świątynia jest neutralna (zostaje).
import { rng } from '../rng';
import { FORT, ZALOGI, stylMuru, type StylMuru, type Zaloga } from '../content/forty';
import type { RodzajWroga } from '../content/fabula';
import { hashSiedliska } from '../siedliska/plan';
import { wWielokacie, odlegloscOdObrysu } from '../siedliska/kolizje';
import type { Brama, Pal, Rekwizyt, Siedlisko } from '../siedliska/typy';

export type RolaBudynku = 'dom' | 'szopa' | 'swiatynia' | 'zakazany' | 'usluga';
/** Budynek dla planera: ramka = sam obrys (bez zapasu na ściany, który ma CityMap.Building). */
export interface BudynekFortu { id: number; rings: number[][]; x0: number; y0: number; x1: number; y1: number; m2: number; rola: RolaBudynku; drzwi?: { x: number; y: number } }
export interface LiniaFortu { kind: string; pts: number[]; width: number }
export interface Ramka { x0: number; y0: number; x1: number; y1: number }

/** Pytania planera o teren – w grze odpowiada CityMap (scenes/Forty.ts), w testach plik mapy. */
export interface TerenFortu {
  budynki(r: Ramka): BudynekFortu[];
  linie(r: Ramka): LiniaFortu[];
  /** Woda albo mokradło. */
  woda(x: number, y: number): boolean;
  /** Teren zakazany (miejsce pamięci, okolica szpitala, szkoły…) – fort tu nie stanie. */
  zakazane(x: number, y: number): boolean;
  /** Ile budynków (każdych) w promieniu r od punktu. */
  ileBudynkow(x: number, y: number, r: number): number;
  /** Udział (%) powierzchni budynków w kole o promieniu r (drugie podejście planera). */
  udzial?(x: number, y: number, r: number): number;
  /** Położenie geograficzne punktu (załogi zależą od obszaru świata); null = nieznane (wtedy jak w Europie). */
  latLon?(x: number, y: number): { lat: number; lon: number } | null;
}

export interface GrupaFortu { id: string; rola: 'brama' | 'patrol' | 'sklad' | 'maszyna' | 'rada' | 'mur'; x: number; y: number; sklad: { kind: RodzajWroga; x: number; y: number }[]; moc: number }

export interface DaneFortu {
  zaloga: Zaloga;
  /** Wygląd muru: krasnoludy kamień, inne załogi wg obszaru świata (content/forty.ts stylMuru). */
  mur: StylMuru;
  /** Domy w obwodzie (id budynków). */
  domy: number[];
  /** Wszystkie budynki w obwodzie (też szopy, świątynia). */
  budynki: number[];
  /** Skład: wóz z ładunkiem. */
  sklad: { x: number; y: number };
  /** Ciepła maszyna (krasnoludy) albo wozownia z ładunkiem (chorągwie): punkt przed drzwiami największego domu. */
  maszyna: { x: number; y: number; budynek: number };
  /** Dom rady: jego budynek i drzwi (wejście do wnętrza). */
  rada: { budynek: number; x: number; y: number };
  /** Schody na mur (od placu) i zejście (przy wieży innej bramy); oba po stronie osady. Brak = mur bez wejścia. */
  schody: { x: number; y: number; nx: number; ny: number } | null;
  zejscie: { x: number; y: number } | null;
  /** Chodnik obronny: łamana po murze od schodów do zejścia (px mapy). */
  chodnik: number[];
  grupy: GrupaFortu[];
}

export interface Fort extends Siedlisko { fort: DaneFortu }

const TAU = Math.PI * 2;

function losujWage<T>(lista: [T, number][], u: number): T {
  const suma = lista.reduce((s, [, w]) => s + w, 0);
  let t = u * suma;
  for (const [k, w] of lista) if ((t -= w) < 0) return k;
  return lista[0][0];
}

const odstepRamek = (a: Ramka, b: Ramka) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
const srodek = (b: Ramka) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });

function odlOdcinka(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

/** Odległość (w kratkach) od zaznaczonych kratek – dwa przejścia (3–4 chamfer), wynik /3. */
function odleglosc(zrodla: Uint8Array, W: number, H: number) {
  const D = new Float32Array(W * H);
  const INF = 1e9;
  for (let i = 0; i < W * H; i++) D[i] = zrodla[i] ? 0 : INF;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let d = D[i];
    if (x > 0) d = Math.min(d, D[i - 1] + 3);
    if (y > 0) {
      d = Math.min(d, D[i - W] + 3);
      if (x > 0) d = Math.min(d, D[i - W - 1] + 4);
      if (x < W - 1) d = Math.min(d, D[i - W + 1] + 4);
    }
    D[i] = d;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x;
    let d = D[i];
    if (x < W - 1) d = Math.min(d, D[i + 1] + 3);
    if (y < H - 1) {
      d = Math.min(d, D[i + W] + 3);
      if (x < W - 1) d = Math.min(d, D[i + W + 1] + 4);
      if (x > 0) d = Math.min(d, D[i + W - 1] + 4);
    }
    D[i] = d;
  }
  for (let i = 0; i < W * H; i++) D[i] /= 3;
  return D;
}

/** Punkt w budynku albo bliżej niż r od jego ściany. */
function blisko(b: BudynekFortu, x: number, y: number, r: number) {
  if (x < b.x0 - r || x > b.x1 + r || y < b.y0 - r || y > b.y1 + r) return false;
  let w = false;
  for (const ring of b.rings) {
    if (wWielokacie(ring, x, y)) w = !w;
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) if (odlOdcinka(x, y, ring[i * 2], ring[i * 2 + 1], ring[((i + 1) % n) * 2], ring[((i + 1) % n) * 2 + 1]) < r) return true;
  }
  return w;
}

/** Wypukła otoczka punktów (łańcuch monotoniczny), wierzchołki po kolei. */
function otoczkaWypukla(p: [number, number][]): [number, number][] {
  const pts = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const kr = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const dol: [number, number][] = [], gora: [number, number][] = [];
  for (const q of pts) { while (dol.length >= 2 && kr(dol[dol.length - 2], dol[dol.length - 1], q) <= 0) dol.pop(); dol.push(q); }
  for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; while (gora.length >= 2 && kr(gora[gora.length - 2], gora[gora.length - 1], q) <= 0) gora.pop(); gora.push(q); }
  return dol.slice(0, -1).concat(gora.slice(0, -1));
}

/** Odległość od (x, y) w kierunku (dx, dy) do brzegu wielokąta wypukłego, w którym leży punkt. */
function promienWKierunku(o: [number, number][], x: number, y: number, dx: number, dy: number) {
  let best = 0;
  for (let i = 0; i < o.length; i++) {
    const [ax, ay] = o[i], [bx, by] = o[(i + 1) % o.length];
    const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const tt = ((ax - x) * ey - (ay - y) * ex) / den, u = ((ax - x) * dy - (ay - y) * dx) / den;
    if (tt > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.max(best, tt);
  }
  return best;
}

/**
 * Fort kratki (cx, cy) albo null. `M` = px mapy na metr, `mapa` = id mapy (ziarno). `dom` = dom gracza (brak fortu
 * w promieniu FORT.odDomuKm). `numer` = numery kratki u właściciela, gdy (cx, cy) są ułamkowe (map/sektory.ts). Wynik ma kształt Siedlisko (typ 'fort', teren zostaje), więc rejestr, kolizje, Worker
 * i Widok obsługują go jak obozy.
 */
export function planujFort(mapa: string, cx: number, cy: number, t: TerenFortu, M: number, dom: { x: number; y: number } | null, pilot?: { x: number; y: number; id: string; zaloga?: Zaloga }, numer = `${cx},${cy}`): Fort | null {
  const F = FORT;
  const K = F.kratkaM * M;
  const id = pilot ? `${mapa}:fort:pilot-${pilot.id}` : `${mapa}:fort:${numer}`;
  const seed = hashSiedliska(`${id}:v${F.wersja}`);
  const r = rng(seed);
  // Pilotaż (FORT_PILOTAZ): fort zawsze, skupisko od domu najbliższego wskazanego punktu.
  if (r() > F.szansa && !pilot) return null;
  const brzeg = F.odBrzeguM * M;
  const wnetrze: Ramka = { x0: cx * K + brzeg, y0: cy * K + brzeg, x1: (cx + 1) * K - brzeg, y1: (cy + 1) * K - brzeg };
  const wszystkie = t.budynki({ x0: cx * K - 200 * M, y0: cy * K - 200 * M, x1: (cx + 1) * K + 200 * M, y1: (cy + 1) * K + 200 * M });
  const domy = wszystkie.filter((b) => b.rola === 'dom' && b.m2 >= F.minM2 && b.m2 <= F.maksM2);
  const ziarna = domy.filter((b) => { const s = srodek(b); return s.x > wnetrze.x0 && s.x < wnetrze.x1 && s.y > wnetrze.y0 && s.y < wnetrze.y1; })
    .map((b) => ({ b, h: pilot ? Math.hypot(srodek(b).x - pilot.x, srodek(b).y - pilot.y) : hashSiedliska(`${id}|${b.id}`) })).sort((a, b) => a.h - b.h).map((q) => q.b);
  for (const start of ziarna.slice(0, 6)) {
    const f = sprobuj(id, seed, start, domy, wszystkie, t, M, r, dom, pilot?.zaloga);
    if (f) return f;
  }
  // Drugie podejście (mapy świata, 14.12.2026) – tylko gdy zwykłe nic nie dało, więc istniejące forty się nie
  // zmieniają: dalsze ziarna; gęstość okolicy także jako udział powierzchni domów (gęsta wieś Afryki czy Indii ma
  // dużo małych domów); potem skupisko luźniejsze (rozproszone zagrody: Galicja, Rwanda, Vermont).
  if (pilot) return null;
  const R = F.drugie;
  let drogich = 0;
  for (const grupujM of [F.grupujM, R.grupujM]) {
    const zakres = grupujM === F.grupujM ? ziarna.slice(6, R.ziaren) : ziarna.slice(0, R.ziaren);
    for (const start of zakres) {
      const f = sprobuj(id, seed, start, domy, wszystkie, t, M, r, dom, undefined, { grupujM, udzial: true, drogie: () => ++drogich <= R.drogich });
      if (f) return f;
      if (drogich > R.drogich) return null;
    }
  }
  return null;
}

/** Indeks siatki domów (dla danej listy i odstępu): indeksy domów, których ramka może być ≤ g od ramki b. */
const SASIEDZTWA = new WeakMap<BudynekFortu[], Map<number, (b: BudynekFortu) => number[]>>();
function sasiedztwo(domy: BudynekFortu[], g: number) {
  let m = SASIEDZTWA.get(domy);
  if (!m) SASIEDZTWA.set(domy, (m = new Map()));
  let f = m.get(g);
  if (f) return f;
  const C = 64 * 1.92, siatka = new Map<string, number[]>();
  domy.forEach((b, k) => {
    for (let i = Math.floor(b.x0 / C); i <= Math.floor(b.x1 / C); i++) for (let j = Math.floor(b.y0 / C); j <= Math.floor(b.y1 / C); j++) {
      const key = `${i},${j}`, l = siatka.get(key);
      if (l) l.push(k); else siatka.set(key, [k]);
    }
  });
  f = (b: BudynekFortu) => {
    const out = new Set<number>();
    for (let i = Math.floor((b.x0 - g) / C); i <= Math.floor((b.x1 + g) / C); i++) for (let j = Math.floor((b.y0 - g) / C); j <= Math.floor((b.y1 + g) / C); j++)
      for (const k of siatka.get(`${i},${j}`) ?? []) out.add(k);
    return [...out];
  };
  m.set(g, f);
  return f;
}

/** Opcje drugiego podejścia: odstęp skupiska, gęstość także jako udział powierzchni, limit drogich prób (raster). */
interface OpcjeProby { grupujM: number; udzial: boolean; drogie: () => boolean }

function sprobuj(id: string, seed: number, start: BudynekFortu, domy: BudynekFortu[], wszystkie: BudynekFortu[], t: TerenFortu, M: number, r: () => number, dom: { x: number; y: number } | null, stalaZaloga?: Zaloga, o?: OpcjeProby): Fort | null {
  const F = FORT;
  // 1. Fragment: od domu-ziarna, zawsze najbliższy do ziarna sąsiad skupiska (zwarty kawałek ulicówki).
  const cel = F.domow[0] + Math.floor(r() * (F.domow[1] - F.domow[0] + 1));
  const s0 = srodek(start);
  const wybrane = new Set<BudynekFortu>([start]);
  // Sąsiedzi przez siatkę (ten sam wynik co pętla po wszystkich domach: najbliższy ziarnu, remis – wcześniejszy na liście).
  const gr = (o?.grupujM ?? F.grupujM) * M, sasiedzi = sasiedztwo(domy, gr);
  const kandydaci = new Set<number>();
  const dodaj = (b: BudynekFortu) => { for (const k of sasiedzi(b)) if (!wybrane.has(domy[k]) && odstepRamek(b, domy[k]) <= gr) kandydaci.add(k); };
  dodaj(start);
  while (wybrane.size < cel) {
    let best = -1, bd = Infinity;
    for (const k of kandydaci) {
      const s = srodek(domy[k]), d = Math.hypot(s.x - s0.x, s.y - s0.y);
      if (d < bd || (d === bd && k < best)) { bd = d; best = k; }
    }
    if (best < 0) break;
    kandydaci.delete(best);
    wybrane.add(domy[best]);
    dodaj(domy[best]);
  }
  if (wybrane.size < F.minDomow) return null;
  const lista = [...wybrane];
  const sx = lista.reduce((a, b) => a + srodek(b).x, 0) / lista.length, sy = lista.reduce((a, b) => a + srodek(b).y, 0) / lista.length;
  // 2. Najpierw odległość od domu. Dla odrzuconych skupisk nie skanuj zabudowy w promieniu 1–2 km.
  if (dom && Math.hypot(dom.x - sx, dom.y - sy) < F.odDomuKm * 1000 * M) return null;
  const liczba = F.odludzie.every(([rM, maks]) => t.ileBudynkow(sx, sy, rM * M) <= maks);
  if (!liczba && !(o?.udzial && t.udzial && F.odludzieUdzial.every(([rM, maks]) => t.udzial!(sx, sy, rM * M) <= maks))) return null;
  if (t.zakazane(sx, sy)) return null;
  if (o && !o.drogie()) return null;

  // 3. Obrys jak w obozach (właściciel 14.12.2026: „obwarowany cały obszar, a nie dziwne cienkie odnogi”): wypukła
  //    obwiednia domów z zapasem marginesM, zapisana jako promień w każdym z F.boki kierunków od środka skupiska,
  //    lekko pofalowana na zewnątrz; promień przycięty przed linią tranzytową, wodą i terenem zakazanym. Budynek
  //    przecięty murem: środkiem w obrysie – wciągnięty do fortu (mur go obchodzi), inaczej mur cofa się przed nim.
  const g = F.kratkaRastraM * M;
  const pad = F.zapasRastraM * M;
  const R0 = { x0: Math.min(...lista.map((b) => b.x0)) - pad, y0: Math.min(...lista.map((b) => b.y0)) - pad, x1: Math.max(...lista.map((b) => b.x1)) + pad, y1: Math.max(...lista.map((b) => b.y1)) + pad };
  const W = Math.ceil((R0.x1 - R0.x0) / g), H = Math.ceil((R0.y1 - R0.y0) / g);
  if (W * H > 260_000) return null;
  const X = (i: number) => R0.x0 + (i + 0.5) * g, Y = (j: number) => R0.y0 + (j + 0.5) * g;
  const kratka = (x: number, y: number) => {
    const i = Math.floor((x - R0.x0) / g), j = Math.floor((y - R0.y0) / g);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  // Budynki w rastrze: indeks budynku w każdej jego kratce.
  const bR = wszystkie.filter((b) => b.x1 > R0.x0 && b.x0 < R0.x1 && b.y0 < R0.y1 && b.y1 > R0.y0);
  const budW = new Int32Array(W * H).fill(-1);
  bR.forEach((b, k) => {
    const i0 = Math.max(0, Math.floor((b.x0 - R0.x0) / g)), i1 = Math.min(W - 1, Math.ceil((b.x1 - R0.x0) / g));
    const j0 = Math.max(0, Math.floor((b.y0 - R0.y0) / g)), j1 = Math.min(H - 1, Math.ceil((b.y1 - R0.y0) / g));
    let jest = false;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let w = false;
      for (const ring of b.rings) if (wWielokacie(ring, X(i), Y(j))) w = !w;
      if (w) { budW[j * W + i] = k; jest = true; }
    }
    if (!jest) { const q = kratka(srodek(b).x, srodek(b).y); if (q >= 0) budW[q] = k; }
  });
  const zBud = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) zBud[i] = budW[i] >= 0 ? 1 : 0;
  const dBud = odleglosc(zBud, W, H);
  // Tranzyt: odległość (px mapy) od krawędzi linii tranzytowej.
  const tranzyt = t.linie(R0).filter((l) => F.tranzyt.includes(l.kind));
  const bramne = t.linie(R0).filter((l) => F.bramne.includes(l.kind));
  const dTr = new Float32Array(W * H).fill(1e9);
  for (const l of tranzyt) {
    const zas = l.width / 2 + F.odTraktuM * M + g;
    for (let k = 0; k + 3 < l.pts.length; k += 2) {
      const ax = l.pts[k], ay = l.pts[k + 1], bx = l.pts[k + 2], by = l.pts[k + 3];
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - zas - R0.x0) / g)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + zas - R0.x0) / g));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - zas - R0.y0) / g)), j1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + zas - R0.y0) / g));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = odlOdcinka(X(i), Y(j), ax, ay, bx, by) - l.width / 2;
        if (d < dTr[j * W + i]) dTr[j * W + i] = d;
      }
    }
  }
  const N = F.boki;
  const fazy = [r() * TAU, r() * TAU];
  const szum = Array.from({ length: N }, () => r() - 0.5);
  const fala = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * TAU;
    return 1 + F.fala * (0.5 + 0.5 * (Math.sin(a * 2 + fazy[0]) * 0.55 + Math.sin(a * 3 + fazy[1]) * 0.3 + szum[i] * 0.3));
  });
  const zlyPunkt = (x: number, y: number) => {
    const k = kratka(x, y);
    return k < 0 || dTr[k] < F.odTraktuM * M || t.woda(x, y) || t.zakazane(x, y);
  };
  const wnetrzeFortu = new Set<BudynekFortu>(lista);
  // Promienie: wypukła obwiednia (każdy wierzchołek domu otoczony kółkiem marginesu), fala, przycięcie.
  const promienie = () => {
    const pkt: [number, number][] = [];
    const m = F.marginesM * M;
    for (const b of wnetrzeFortu) for (const ring of b.rings) for (let k = 0; k + 1 < ring.length; k += 2)
      for (let q = 0; q < 8; q++) pkt.push([ring[k] + Math.cos((q / 8) * TAU) * m, ring[k + 1] + Math.sin((q / 8) * TAU) * m]);
    const otoczka = otoczkaWypukla(pkt);
    const rho: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, dx = Math.cos(a), dy = Math.sin(a);
      let p = promienWKierunku(otoczka, sx, sy, dx, dy) * fala[i];
      for (let d = 0; d < p + 2 * M; d += 1 * M) if (zlyPunkt(sx + dx * d, sy + dy * d)) { p = Math.min(p, d - 2 * M); break; }
      rho.push(Math.max(0, p));
    }
    return rho;
  };
  const wielokat = (rho: number[]) => { const o: number[] = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU; o.push(sx + Math.cos(a) * rho[i], sy + Math.sin(a) * rho[i]); } return o; };
  // Kłopoty muru: odcinki, które wchodzą na budynek (zapas 1,5 m), w pas tranzytu albo w wodę; zwraca też budynki.
  const klopoty = (rho: number[]) => {
    const zle: number[] = [];
    const bud = new Set<number>();
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, ai = (i / N) * TAU, aj = (j / N) * TAU;
      const ax = sx + Math.cos(ai) * rho[i], ay = sy + Math.sin(ai) * rho[i], bx = sx + Math.cos(aj) * rho[j], by = sy + Math.sin(aj) * rho[j];
      const L = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (0.8 * M)));
      let zly = false;
      for (let q = 0; q <= L; q++) {
        const x = ax + ((bx - ax) * q) / L, y = ay + ((by - ay) * q) / L, k = kratka(x, y);
        if (k < 0) { zly = true; continue; }
        if (dBud[k] * F.kratkaRastraM < 4) {
          // Blisko budynku (raster 2 m jest za gruby): dokładnie – w obrysie albo bliżej niż 1,5 m od ściany.
          const ki = k % W, kj = (k / W) | 0;
          for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
            const ii = ki + di, jj = kj + dj;
            if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
            const bi = budW[jj * W + ii];
            if (bi < 0 || bud.has(bi)) continue;
            if (blisko(bR[bi], x, y, 1.5 * M)) { bud.add(bi); zly = true; }
          }
        }
        if (dTr[k] < F.odTraktuM * 0.6 * M || t.woda(x, y)) zly = true;
      }
      if (zly) zle.push(i);
    }
    return { zle, bud };
  };
  let rho = promienie();
  for (let it = 0; it < 4; it++) {
    const ob = wielokat(rho);
    let dodane = 0;
    for (const k of klopoty(rho).bud) {
      const b = bR[k];
      if (wnetrzeFortu.has(b) || b.rola === 'zakazany' || b.rola === 'usluga') continue;
      const s = srodek(b);
      if (!wWielokacie(ob, s.x, s.y)) continue;
      wnetrzeFortu.add(b);
      dodane++;
    }
    if (!dodane) break;
    rho = promienie();
  }
  // Co zostało: mur cofa się (oba końce złego odcinka bliżej środka), aż ominie wszystko.
  for (let it = 0; ; it++) {
    const { zle } = klopoty(rho);
    if (!zle.length) break;
    if (it >= 80) return null;
    for (const i of zle) { rho[i] *= 0.96; rho[(i + 1) % N] *= 0.96; }
  }
  if (Math.max(...rho) > F.maksPromienM * M || Math.min(...rho) < 6 * M) return null;
  const obrys = wielokat(rho);
  // Wnętrze w rastrze (do szukania miejsc na role).
  const reg = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (wWielokacie(obrys, X(i), Y(j))) reg[j * W + i] = 1;
  // Domy w obwodzie: każdy dom środkiem w obrysie; budynek zakazany albo z usługą w środku = fort odpada (świątynia zostaje).
  const wObrysie = (b: BudynekFortu) => { const s = srodek(b); return wWielokacie(obrys, s.x, s.y); };
  const budynkiFortu = wszystkie.filter(wObrysie);
  if (budynkiFortu.some((b) => b.rola === 'zakazany' || b.rola === 'usluga')) return null;
  const domyFortu = budynkiFortu.filter((b) => b.rola === 'dom' && b.m2 >= F.minM2 && b.m2 <= F.maksM2);
  if (domyFortu.length < F.minDomow) return null;

  // 6. Bramy.
  const M2 = M;
  const bramy: Brama[] = [];
  const n = obrys.length / 2;
  const cxF = domyFortu.reduce((a, b) => a + srodek(b).x, 0) / domyFortu.length, cyF = domyFortu.reduce((a, b) => a + srodek(b).y, 0) / domyFortu.length;
  const normalna = (x: number, y: number, ex: number, ey: number) => {
    // Prostopadła do odcinka, zwrócona na zewnątrz (punkt obok nie leży w obrysie).
    const L = Math.hypot(ex, ey) || 1;
    let nx = ey / L, ny = -ex / L;
    if (wWielokacie(obrys, x + nx * 2 * M2, y + ny * 2 * M2)) { nx = -nx; ny = -ny; }
    return { nx, ny };
  };
  for (const l of bramne) for (let k = 0; k + 3 < l.pts.length; k += 2) {
    const ax = l.pts[k], ay = l.pts[k + 1], bx = l.pts[k + 2], by = l.pts[k + 3];
    for (let i = 0; i < n; i++) {
      const cx = obrys[i * 2], cy = obrys[i * 2 + 1], dx = obrys[((i + 1) % n) * 2], dy = obrys[((i + 1) % n) * 2 + 1];
      const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
      if (Math.abs(den) < 1e-9) continue;
      const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const px = ax + (bx - ax) * u, py = ay + (by - ay) * u;
      const w = Math.max(F.bramaM * M, l.width + 3 * M);
      // Blisko innej bramy: jedna brama (szersza z dwóch), bez sztucznego poszerzania przez narożnik.
      const blisko = bramy.find((q) => Math.hypot(q.x - px, q.y - py) < F.laczBramyM * M);
      if (blisko) { if (w > blisko.szer) blisko.szer = w; continue; }
      const { nx, ny } = normalna(px, py, dx - cx, dy - cy);
      bramy.push({ x: px, y: py, nx, ny, szer: w, sciezka: true });
    }
  }
  if (!bramy.length) {
    // Brak drogi przez obwód: brama na wierzchołku najbliższym jakiejkolwiek drogi na zewnątrz.
    let best = -1, bd = Infinity;
    for (let i = 0; i < n; i++) for (const l of bramne) for (let k = 0; k + 3 < l.pts.length; k += 2) {
      const d = odlOdcinka(obrys[i * 2], obrys[i * 2 + 1], l.pts[k], l.pts[k + 1], l.pts[k + 2], l.pts[k + 3]);
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0 || bd > 120 * M) return null;
    const j = (best + 1) % n;
    const px = (obrys[best * 2] + obrys[j * 2]) / 2, py = (obrys[best * 2 + 1] + obrys[j * 2 + 1]) / 2;
    const { nx, ny } = normalna(px, py, obrys[j * 2] - obrys[best * 2], obrys[j * 2 + 1] - obrys[best * 2 + 1]);
    bramy.push({ x: px, y: py, nx, ny, szer: F.bramaM * M });
  }
  // Stała kolejność: główna brama = najbliższa tranzytu (od strony szosy), dalej po kącie.
  const odTr = (b: Brama) => { const k = kratka(b.x, b.y); return k < 0 ? 1e9 : dTr[k]; };
  bramy.sort((a, b) => odTr(a) - odTr(b) || Math.atan2(a.y - cyF, a.x - cxF) - Math.atan2(b.y - cyF, b.x - cxF));
  bramy.splice(F.maksBram);

  // Pale i ściany.
  const pale: Pal[] = [], sciany: number[] = [];
  const krok = F.palCoM * M;
  let odc = 0, wOdcinku = 0, prev: Pal | null = null;
  const wBramie = (px: number, py: number) => bramy.some((b) => Math.hypot(px - b.x, py - b.y) < b.szer / 2);
  let pierwszy: Pal | null = null;
  for (let i = 0; i < n; i++) {
    const ax = obrys[i * 2], ay = obrys[i * 2 + 1], bx = obrys[((i + 1) % n) * 2], by = obrys[((i + 1) % n) * 2 + 1];
    const L = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.round(L / krok));
    for (let j = 0; j < k; j++) {
      const u = j / k, px = ax + (bx - ax) * u, py = ay + (by - ay) * u;
      if (wBramie(px, py)) { if (prev) { odc++; wOdcinku = 0; } prev = null; continue; }
      if (wOdcinku >= 5) { odc++; wOdcinku = 0; }
      const pal: Pal = { x: px, y: py, odc, seed: (seed + pale.length * 7919) >>> 0 };
      if (prev) sciany.push(prev.x, prev.y, px, py);
      pierwszy ??= pal;
      pale.push(pal);
      wOdcinku++;
      prev = pal;
    }
  }
  if (prev && pierwszy && !wBramie((prev.x + pierwszy.x) / 2, (prev.y + pierwszy.y) / 2) && Math.hypot(prev.x - pierwszy.x, prev.y - pierwszy.y) < krok * 1.8)
    sciany.push(prev.x, prev.y, pierwszy.x, pierwszy.y);
  for (const b of bramy) for (const s of [-1, 1]) {
    const tx = -b.ny, ty = b.nx;
    pale.push({ x: b.x + tx * s * (b.szer / 2 + 0.3 * M), y: b.y + ty * s * (b.szer / 2 + 0.3 * M), odc: ++odc, seed: (seed + odc * 104729) >>> 0, brama: true });
  }

  // Dojście od bram: kratki obwodu wolne od budynków, do których da się dojść z którejkolwiek bramy (role tylko tam –
  // nikt nie stoi na zamkniętym podwórku między domami a murem).
  const dost = new Uint8Array(W * H);
  {
    const kolejka: number[] = [];
    for (const b of bramy) {
      const k = kratka(b.x - b.nx * 3 * M, b.y - b.ny * 3 * M);
      if (k >= 0 && reg[k] && !dost[k]) { dost[k] = 1; kolejka.push(k); }
    }
    while (kolejka.length) {
      const k = kolejka.pop()!, x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (!dost[q] && reg[q] && dBud[q] * F.kratkaRastraM >= 1) { dost[q] = 1; kolejka.push(q); }
      }
    }
  }
  // Wolne miejsca w środku (z dala od domów i muru) – do grup, składu i schodów.
  const wolne = (x: number, y: number, odDomu: number, odMuru: number) => {
    const k = kratka(x, y);
    if (k < 0 || !reg[k] || !dost[k] || dBud[k] * F.kratkaRastraM < odDomu || t.woda(x, y)) return false;
    if (!wWielokacie(obrys, x, y) || odlegloscOdObrysu(obrys, x, y) < odMuru * M) return false;
    return !tranzyt.some((l) => { for (let q = 0; q + 3 < l.pts.length; q += 2) if (odlOdcinka(x, y, l.pts[q], l.pts[q + 1], l.pts[q + 2], l.pts[q + 3]) < l.width / 2 + 4 * M) return true; return false; });
  };
  const naDrodze = (x: number, y: number, r0: number) => bramne.some((l) => { for (let q = 0; q + 3 < l.pts.length; q += 2) if (odlOdcinka(x, y, l.pts[q], l.pts[q + 1], l.pts[q + 2], l.pts[q + 3]) < l.width / 2 + r0) return true; return false; });
  const zajete: { x: number; y: number; r: number }[] = [];
  const szukaj = (x0: number, y0: number, odDomu: number, odMuru: number, drogaOK = true, odstep = 6 * M) => {
    for (let k = 0; k < 160; k++) {
      const a = k * 2.399963, d = Math.sqrt(k) * 2.2 * M;
      const x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d;
      if (!wolne(x, y, odDomu, odMuru)) continue;
      if (!drogaOK && naDrodze(x, y, 2.5 * M)) continue;
      if (zajete.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + odstep)) continue;
      return { x, y };
    }
    return null;
  };
  // Skład: najbardziej otwarte miejsce (najdalej od domów) – plac.
  let sklad = { x: cxF, y: cyF }, sd = -1;
  for (let k = 0; k < W * H; k++) {
    if (!reg[k]) continue;
    const x = X(k % W), y = Y((k / W) | 0);
    if (!wolne(x, y, 6, 8)) continue;
    const d = dBud[k] - Math.hypot(x - cxF, y - cyF) / g * 0.08;
    if (d > sd) { sd = d; sklad = { x, y }; }
  }
  if (sd < 0) return null;
  zajete.push({ x: sklad.x, y: sklad.y, r: 8 * M });
  // Maszyna: przed drzwiami największego domu (punkt wolny najbliżej jego drzwi albo ściany).
  const wgWielkosci = [...domyFortu].sort((a, b) => b.m2 - a.m2 || a.id - b.id);
  const przed = (b: BudynekFortu) => szukaj(b.drzwi?.x ?? srodek(b).x, b.drzwi?.y ?? b.y1 - 20, 2.5, 4, true, 5 * M);
  let maszyna: DaneFortu['maszyna'] | null = null;
  for (const b of wgWielkosci) { const p = przed(b); if (p) { maszyna = { ...p, budynek: b.id }; zajete.push({ ...p, r: 6 * M }); break; } }
  if (!maszyna) return null;
  // Dom rady: z trzech największych (bez maszynowni) ten najdalej od głównej bramy.
  const kandRady = wgWielkosci.filter((b) => b.id !== maszyna!.budynek).slice(0, 4)
    .sort((a, b) => Math.hypot(srodek(b).x - bramy[0].x, srodek(b).y - bramy[0].y) - Math.hypot(srodek(a).x - bramy[0].x, srodek(a).y - bramy[0].y));
  let rada: DaneFortu['rada'] | null = null;
  for (const b of kandRady) { const p = przed(b); if (p) { rada = { budynek: b.id, ...p }; zajete.push({ ...p, r: 7 * M }); break; } }
  if (!rada) return null;

  // Wieże: przy bramach (po stronie osady), potem w najostrzejszych narożnikach.
  const wieze: { x: number; y: number }[] = [];
  for (const b of bramy) {
    if (wieze.length >= Math.min(2, F.wiez)) break;
    const tx = -b.ny, ty = b.nx;
    for (const s of [1, -1]) {
      const x = b.x + tx * s * (b.szer / 2 + 4 * M) - b.nx * 3.5 * M, y = b.y + ty * s * (b.szer / 2 + 4 * M) - b.ny * 3.5 * M;
      const k = kratka(x, y);
      if (k >= 0 && dost[k] && dBud[k] * F.kratkaRastraM > 4 && !naDrodze(x, y, 3 * M) && wWielokacie(obrys, x, y)) { wieze.push({ x, y }); zajete.push({ x, y, r: 4 * M }); break; }
    }
  }
  const narozniki: { i: number; kat: number }[] = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n;
    const a1 = Math.atan2(obrys[i * 2 + 1] - obrys[p * 2 + 1], obrys[i * 2] - obrys[p * 2]), a2 = Math.atan2(obrys[q * 2 + 1] - obrys[i * 2 + 1], obrys[q * 2] - obrys[i * 2]);
    narozniki.push({ i, kat: Math.abs(((a2 - a1 + 3 * Math.PI) % TAU) - Math.PI) });
  }
  narozniki.sort((a, b) => b.kat - a.kat || a.i - b.i);
  for (const { i } of narozniki) {
    if (wieze.length >= F.wiez) break;
    const vx = obrys[i * 2], vy = obrys[i * 2 + 1];
    const dx = cxF - vx, dy = cyF - vy, L = Math.hypot(dx, dy) || 1;
    const x = vx + (dx / L) * 4 * M, y = vy + (dy / L) * 4 * M;
    const k = kratka(x, y);
    if (k < 0 || !dost[k] || dBud[k] * F.kratkaRastraM < 4 || naDrodze(x, y, 3 * M) || wBramie(vx, vy)) continue;
    if (wieze.some((w) => Math.hypot(w.x - x, w.y - y) < 30 * M)) continue;
    wieze.push({ x, y });
    zajete.push({ x, y, r: 4 * M });
  }

  // Schody na mur (przy murze, blisko składu) i zejście przy wieży innej bramy; chodnik = łamana po murze między nimi.
  const najblizszyWierzch = (x: number, y: number) => { let b = 0, bd = Infinity; for (let i = 0; i < n; i++) { const d = Math.hypot(obrys[i * 2] - x, obrys[i * 2 + 1] - y); if (d < bd) { bd = d; b = i; } } return b; };
  let schody: DaneFortu['schody'] = null, zejscie: DaneFortu['zejscie'] = null, chodnik: number[] = [];
  {
    const iS = najblizszyWierzch(sklad.x, sklad.y);
    const cel = bramy.length > 1 ? bramy[1] : bramy[0];
    const iZ = najblizszyWierzch(cel.x, cel.y);
    if (iS !== iZ) {
      // Krótsza droga po obwodzie, bez przechodzenia przez bramy (chodnik biegnie nad bramą – to most nad wejściem).
      const pr = (a: number, b: number, kier: number) => { const out: number[] = []; for (let i = a; ; i = (i + kier + n) % n) { out.push(obrys[i * 2], obrys[i * 2 + 1]); if (i === b) break; } return out; };
      const d1 = pr(iS, iZ, 1), d2 = pr(iS, iZ, -1);
      const dl = (p: number[]) => { let s = 0; for (let k = 2; k < p.length; k += 2) s += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); return s; };
      chodnik = dl(d1) <= dl(d2) ? d1 : d2;
      if (dl(chodnik) >= 30 * M) {
        const wsrodek = (x: number, y: number) => { const dx = cxF - x, dy = cyF - y, L = Math.hypot(dx, dy) || 1; return { nx: dx / L, ny: dy / L }; };
        const a = wsrodek(chodnik[0], chodnik[1]);
        const sx = chodnik[0] + a.nx * 3 * M, sy = chodnik[1] + a.ny * 3 * M;
        const b = wsrodek(chodnik[chodnik.length - 2], chodnik[chodnik.length - 1]);
        const zx = chodnik[chodnik.length - 2] + b.nx * 3 * M, zy = chodnik[chodnik.length - 1] + b.ny * 3 * M;
        const ks = kratka(sx, sy), kz = kratka(zx, zy);
        if (ks >= 0 && kz >= 0 && dost[ks] && dost[kz] && dBud[ks] * F.kratkaRastraM > 2 && dBud[kz] * F.kratkaRastraM > 2) {
          schody = { x: sx, y: sy, nx: a.nx, ny: a.ny };
          zejscie = { x: zx, y: zy };
          zajete.push({ x: sx, y: sy, r: 3 * M }, { x: zx, y: zy, r: 3 * M });
        } else chodnik = [];
      } else chodnik = [];
    }
  }

  // Załoga i grupy.
  // Załogi, które obsadzają forty w tym miejscu świata (krasnoludy tylko w Europie, właściciel 14.12.2026).
  const ll = t.latLon?.(start.x0 / 2 + start.x1 / 2, start.y0 / 2 + start.y1 / 2) ?? null;
  const tu = Object.entries(ZALOGI).filter(([, z]) => !ll || !z.obszar || z.obszar(ll.lat, ll.lon));
  const losowa = losujWage(tu.map(([k, z]) => [k as Zaloga, z.waga] as [Zaloga, number]), r());
  const zaloga = stalaZaloga ?? losowa;
  const Z = ZALOGI[zaloga];
  const grupy: GrupaFortu[] = [];
  const wokol = (x: number, y: number, kinds: RodzajWroga[]) => kinds.map((kind, i) => {
    const a = (i / Math.max(1, kinds.length)) * TAU + 0.6, d = (i ? 2.6 : 0) * M;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    return { kind, x: wolne(px, py, 1, 2) ? px : x, y: wolne(px, py, 1, 2) ? py : y };
  });
  const warta = () => Z.warta[Math.floor(r() * Z.warta.length)];
  // Brama główna: warta 6–9 m za bramą.
  {
    const b = bramy[0];
    const p = szukaj(b.x - b.nx * 8 * M, b.y - b.ny * 8 * M, 2, 3);
    if (p) { zajete.push({ ...p, r: 5 * M }); grupy.push({ id: `${id}:brama`, rola: 'brama', ...p, sklad: wokol(p.x, p.y, [warta(), warta(), Z.strzelec].slice(0, 2 + (r() < 0.5 ? 1 : 0))), moc: FORT.moc.brama }); }
  }
  // Skład: 2–3 przy wozie.
  grupy.push({ id: `${id}:sklad`, rola: 'sklad', x: sklad.x + 3 * M, y: sklad.y + 2 * M, sklad: wokol(sklad.x + 3 * M, sklad.y + 2 * M, [warta(), warta(), ...(r() < 0.5 ? [Z.strzelec] : [])]), moc: FORT.moc.sklad });
  // Maszyna: strzelec i majster.
  grupy.push({ id: `${id}:maszyna`, rola: 'maszyna', x: maszyna.x, y: maszyna.y + 3 * M, sklad: wokol(maszyna.x, maszyna.y + 3 * M, [Z.majster, Z.strzelec]), moc: FORT.moc.maszyna });
  // Rada: szef i obstawa.
  grupy.push({ id: `${id}:rada`, rola: 'rada', x: rada.x, y: rada.y + 3 * M, sklad: wokol(rada.x, rada.y + 3 * M, [Z.szef, Z.obstawa, Z.obstawa]), moc: FORT.moc.rada });
  // Patrole: na ulicach w głębi, najdalej od bramy.
  const ilePatroli = Math.max(1, Math.round(domyFortu.length / F.domowNaPatrol) - 1);
  const ulice: { x: number; y: number; d: number }[] = [];
  for (const l of bramne) for (let q = 0; q + 3 < l.pts.length; q += 2) {
    const L = Math.hypot(l.pts[q + 2] - l.pts[q], l.pts[q + 3] - l.pts[q + 1]), kk = Math.max(1, Math.floor(L / (8 * M)));
    for (let u = 0; u <= kk; u++) {
      const x = l.pts[q] + ((l.pts[q + 2] - l.pts[q]) * u) / kk, y = l.pts[q + 1] + ((l.pts[q + 3] - l.pts[q + 1]) * u) / kk;
      if (wolne(x, y, 2, 6)) ulice.push({ x, y, d: Math.hypot(x - bramy[0].x, y - bramy[0].y) });
    }
  }
  ulice.sort((a, b) => b.d - a.d || a.x - b.x);
  for (const u of ulice) {
    if (grupy.filter((q) => q.rola === 'patrol').length >= ilePatroli) break;
    if (zajete.some((q) => Math.hypot(q.x - u.x, q.y - u.y) < q.r + 14 * M)) continue;
    zajete.push({ x: u.x, y: u.y, r: 6 * M });
    grupy.push({ id: `${id}:patrol${grupy.length}`, rola: 'patrol', x: u.x, y: u.y, sklad: wokol(u.x, u.y, [warta(), warta(), ...(r() < 0.4 ? [Z.strzelec] : [])]), moc: FORT.moc.patrol });
  }

  // Rekwizyty: skrzynie i beczki przy składzie, rury przy maszynie, drewno przy bramie.
  const rekwizyty: Rekwizyt[] = [];
  const rek = (x: number, y: number, rodzaj: Rekwizyt['rodzaj']) => { if (wolne(x, y, 1.5, 2.5) && !naDrodze(x, y, 1.5 * M)) rekwizyty.push({ x, y, rodzaj, seed: (seed + rekwizyty.length * 31) >>> 0 }); };
  for (const [dx, dy, rodz] of [[-6, -3, 'skrzynia'], [-6, 1, 'beczka'], [6, -4, 'skrzynia'], [-3, 5, 'zwoje']] as const) rek(sklad.x + dx * M, sklad.y + dy * M, rodz);
  for (const [dx, dy, rodz] of [[-4, 0, 'rury'], [4, 1, Z.rekwizyt]] as const) rek(maszyna.x + dx * M, maszyna.y + dy * M, rodz);

  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < obrys.length; i += 2) { x0 = Math.min(x0, obrys[i]); y0 = Math.min(y0, obrys[i + 1]); x1 = Math.max(x1, obrys[i]); y1 = Math.max(y1, obrys[i + 1]); }
  const fort: Fort = {
    id, typ: 'fort', wersja: F.wersja, seed, rozmiar: 'twierdza', x: cxF, y: cyF, obrys,
    ramka: { x0: x0 - 10 * M, y0: y0 - 20 * M, x1: x1 + 10 * M, y1: y1 + 10 * M },
    bramy, pale, sciany, namioty: [], ognisko: { x: sklad.x, y: sklad.y }, ogniska: [], wieze, rekwizyty, sciezki: [],
    spawny: [], jaskinia: null, drzewa: 0, trudnosc: 4,
    stwory: { czlonkowie: [], berserk: [], moc: 1, szef: Z.szef, obstawa: Z.obstawa, ileObstawy: 2 },
    fort: { zaloga, mur: stylMuru(zaloga, ll), domy: domyFortu.map((b) => b.id), budynki: budynkiFortu.map((b) => b.id), sklad, maszyna, rada, schody, zejscie, chodnik, grupy },
  };
  return fort;
}
