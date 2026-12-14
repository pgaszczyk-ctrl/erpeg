// Planer fortu osadniczego (atlas, etap 6) – czysta funkcja: ta sama mapa + ta sama kratka = ten sam fort u wszystkich
// graczy, po każdym wczytaniu i w każdej kolejności kafli (wołany, gdy cała okolica kratki jest wczytana). Bez Phasera.
//  1. Skupisko: domy (≥ 50 m², bez usług i zakazanych miejsc) łączone, gdy ramki dzieli ≤ grupujM; z długiej ulicówki
//     bierze się zwarty fragment kilkunastu domów (od domu-ziarna, najbliższe najpierw).
//  2. Odludzie: w promieniu odludzieM najwyżej odludzieMaks budynków (zwarte miasto odpada).
//  3. Obwód: raster 2 m – pas marginesM wokół domów, domknięcie luk (dylatacja + erozja domknijM), dziury wypełnione;
//     odjęte: zapas od linii tranzytowych (szosa, droga główna, tory, rzeka), woda, obce budynki przecięte murem.
//     Zostaje spójny kawałek z największą liczbą domów (fragment osady, gdy szosa dzieli wieś).
//  4. Mur = zewnętrzny brzeg rastra, uproszczony (Douglas–Peucker) tylko tak, żeby nie wejść na dom, tor ani wodę.
//  5. Bramy na przecięciach z bocznymi drogami i ścieżkami; gdy żadnej – brama w stronę najbliższej drogi.
//  6. Role: brama (warta), skład z wozem (plac najdalej od domów), maszyna/wozownia (przy największym domu),
//     dom rady (duży dom najdalej od bramy – wejście do wnętrza), schody na mur i zejście przy wieży drugiej bramy.
// W środku nie może stać szkoła, szpital, posterunek ani miejsce pamięci; świątynia jest neutralna (zostaje).
import { rng } from '../rng';
import { FORT, ZALOGI, type Zaloga } from '../content/forty';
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
}

export interface GrupaFortu { id: string; rola: 'brama' | 'patrol' | 'sklad' | 'maszyna' | 'rada' | 'mur'; x: number; y: number; sklad: { kind: RodzajWroga; x: number; y: number }[]; moc: number }

export interface DaneFortu {
  zaloga: Zaloga;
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

/** Douglas–Peucker na zamkniętym wielokącie (pary x, y). */
function uprosc(pts: number[], tol: number): number[] {
  const n = pts.length / 2;
  if (n < 4) return pts;
  // Zaczynamy od dwóch najdalszych punktów (stabilny podział zamkniętej łamanej).
  let a = 0, b = 0, best = -1;
  for (let i = 0; i < n; i++) { const d = Math.hypot(pts[i * 2] - pts[0], pts[i * 2 + 1] - pts[1]); if (d > best) { best = d; b = i; } }
  const keep = new Uint8Array(n);
  keep[a] = keep[b] = 1;
  const krok = (i0: number, i1: number) => {
    const stos: [number, number][] = [[i0, i1]];
    while (stos.length) {
      const [s, e] = stos.pop()!;
      const len = (e - s + n) % n;
      if (len < 2) continue;
      let md = -1, mi = -1;
      for (let k = 1; k < len; k++) {
        const i = (s + k) % n;
        const d = odlOdcinka(pts[i * 2], pts[i * 2 + 1], pts[s * 2], pts[s * 2 + 1], pts[e * 2], pts[e * 2 + 1]);
        if (d > md) { md = d; mi = i; }
      }
      if (md > tol) { keep[mi] = 1; stos.push([s, mi], [mi, e]); }
    }
  };
  krok(a, b);
  krok(b, a);
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

/**
 * Fort kratki (cx, cy) albo null. `M` = px mapy na metr, `mapa` = id mapy (ziarno). `dom` = dom gracza (brak fortu
 * w promieniu FORT.odDomuKm). Wynik ma kształt Siedlisko (typ 'fort', teren zostaje), więc rejestr, kolizje, Worker
 * i Widok obsługują go jak obozy.
 */
export function planujFort(mapa: string, cx: number, cy: number, t: TerenFortu, M: number, dom: { x: number; y: number } | null, pilot?: { x: number; y: number; id: string; zaloga?: Zaloga }): Fort | null {
  const F = FORT;
  const K = F.kratkaM * M;
  const id = pilot ? `${mapa}:fort:pilot-${pilot.id}` : `${mapa}:fort:${cx},${cy}`;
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
  return null;
}

function sprobuj(id: string, seed: number, start: BudynekFortu, domy: BudynekFortu[], wszystkie: BudynekFortu[], t: TerenFortu, M: number, r: () => number, dom: { x: number; y: number } | null, stalaZaloga?: Zaloga): Fort | null {
  const F = FORT;
  // 1. Fragment: od domu-ziarna, zawsze najbliższy do ziarna sąsiad skupiska (zwarty kawałek ulicówki).
  const cel = F.domow[0] + Math.floor(r() * (F.domow[1] - F.domow[0] + 1));
  const s0 = srodek(start);
  const wybrane = new Set<BudynekFortu>([start]);
  while (wybrane.size < cel) {
    let best: BudynekFortu | null = null, bd = Infinity;
    for (const b of domy) {
      if (wybrane.has(b)) continue;
      let blisko = false;
      for (const q of wybrane) if (odstepRamek(q, b) <= F.grupujM * M) { blisko = true; break; }
      if (!blisko) continue;
      const s = srodek(b), d = Math.hypot(s.x - s0.x, s.y - s0.y);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best) break;
    wybrane.add(best);
  }
  if (wybrane.size < F.minDomow) return null;
  const lista = [...wybrane];
  const sx = lista.reduce((a, b) => a + srodek(b).x, 0) / lista.length, sy = lista.reduce((a, b) => a + srodek(b).y, 0) / lista.length;
  // 2. Odludzie i dom gracza.
  for (const [rM, maks] of F.odludzie) if (t.ileBudynkow(sx, sy, rM * M) > maks) return null;
  if (dom && Math.hypot(dom.x - sx, dom.y - sy) < F.odDomuKm * 1000 * M) return null;
  if (t.zakazane(sx, sy)) return null;

  // 3. Raster.
  const g = F.kratkaRastraM * M;
  const pad = (F.marginesM + F.domknijM + 14) * M;
  const R0 = { x0: Math.min(...lista.map((b) => b.x0)) - pad, y0: Math.min(...lista.map((b) => b.y0)) - pad, x1: Math.max(...lista.map((b) => b.x1)) + pad, y1: Math.max(...lista.map((b) => b.y1)) + pad };
  const W = Math.ceil((R0.x1 - R0.x0) / g), H = Math.ceil((R0.y1 - R0.y0) / g);
  if (W * H > 260_000) return null;
  const X = (i: number) => R0.x0 + (i + 0.5) * g, Y = (j: number) => R0.y0 + (j + 0.5) * g;
  const obce = wszystkie.filter((b) => !wybrane.has(b) && b.x1 > R0.x0 && b.x0 < R0.x1 && b.y0 < R0.y1 && b.y1 > R0.y0);
  // Kratki budynków (wybrane = 1, obce = indeks+2 w tablicy obcych przez osobną mapę).
  const nasze = new Uint8Array(W * H), wszystkieB = new Uint8Array(W * H);
  const obcyW = new Int32Array(W * H).fill(-1);
  const zaznacz = (b: BudynekFortu, f: (i: number) => void) => {
    const i0 = Math.max(0, Math.floor((b.x0 - R0.x0) / g)), i1 = Math.min(W - 1, Math.ceil((b.x1 - R0.x0) / g));
    const j0 = Math.max(0, Math.floor((b.y0 - R0.y0) / g)), j1 = Math.min(H - 1, Math.ceil((b.y1 - R0.y0) / g));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X(i), y = Y(j);
      let w = false;
      for (const ring of b.rings) if (wWielokacie(ring, x, y)) w = !w;
      // Bardzo mały dom: zaznacz chociaż kratkę środka.
      if (w) f(j * W + i);
    }
  };
  for (const b of lista) zaznacz(b, (i) => { nasze[i] = 1; wszystkieB[i] = 1; });
  obce.forEach((b, k) => zaznacz(b, (i) => { wszystkieB[i] = 1; obcyW[i] = k; }));
  for (const b of lista) { const s = srodek(b); const i = Math.floor((s.x - R0.x0) / g), j = Math.floor((s.y - R0.y0) / g); if (i >= 0 && j >= 0 && i < W && j < H) { nasze[j * W + i] = 1; wszystkieB[j * W + i] = 1; } }
  const dNasze = odleglosc(nasze, W, H);
  const reg = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) reg[i] = dNasze[i] * F.kratkaRastraM <= F.marginesM ? 1 : 0;
  // Domknięcie luk: dylatacja, potem erozja.
  const dReg = odleglosc(reg, W, H);
  const dyl = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) dyl[i] = dReg[i] * F.kratkaRastraM <= F.domknijM ? 1 : 0;
  const neg = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) neg[i] = dyl[i] ? 0 : 1;
  // Brzeg rastra to „zewnątrz” (erozja od brzegu też działa).
  for (let i = 0; i < W; i++) { neg[i] = 1; neg[(H - 1) * W + i] = 1; }
  for (let j = 0; j < H; j++) { neg[j * W] = 1; neg[j * W + W - 1] = 1; }
  const dNeg = odleglosc(neg, W, H);
  for (let i = 0; i < W * H; i++) reg[i] = reg[i] || dNeg[i] * F.kratkaRastraM > F.domknijM ? 1 : 0;
  // Obce budynki przecięte obwodem: w większości w środku – dołączone (z marginesem), inaczej wycięte.
  const wSrodkuObcy = new Map<number, [number, number]>();
  for (let i = 0; i < W * H; i++) if (obcyW[i] >= 0) { const q = wSrodkuObcy.get(obcyW[i]) ?? [0, 0]; q[0]++; if (reg[i]) q[1]++; wSrodkuObcy.set(obcyW[i], q); }
  const dolaczone = new Uint8Array(W * H), wyciete = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const k = obcyW[i];
    if (k < 0) continue;
    const [n, w] = wSrodkuObcy.get(k)!;
    if (w === 0) continue;
    if (w / n >= 0.5) dolaczone[i] = 1; else wyciete[i] = 1;
  }
  const dDol = odleglosc(dolaczone, W, H), dWyc = odleglosc(wyciete, W, H);
  for (let i = 0; i < W * H; i++) {
    if (dDol[i] * F.kratkaRastraM <= 4) reg[i] = 1;
    if (dWyc[i] * F.kratkaRastraM <= 3) reg[i] = 0;
  }
  // Tranzyt i woda: poza fortem (wygrywają ze wszystkim).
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
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (!reg[k]) continue;
    if (dTr[k] < F.odTraktuM * M || t.woda(X(i), Y(j)) || t.zakazane(X(i), Y(j))) reg[k] = 0;
  }
  // Brzeg rastra zawsze zewnątrz.
  for (let i = 0; i < W; i++) { reg[i] = 0; reg[(H - 1) * W + i] = 0; }
  for (let j = 0; j < H; j++) { reg[j * W] = 0; reg[j * W + W - 1] = 0; }
  // 4. Spójny kawałek z największą liczbą domów (fragment, gdy szosa dzieli osadę).
  const lab = new Int32Array(W * H).fill(-1);
  let nLab = 0;
  const stos: number[] = [];
  for (let s = 0; s < W * H; s++) {
    if (!reg[s] || lab[s] >= 0) continue;
    lab[s] = nLab; stos.push(s);
    while (stos.length) {
      const k = stos.pop()!, x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (reg[q] && lab[q] < 0) { lab[q] = nLab; stos.push(q); }
      }
    }
    nLab++;
  }
  if (!nLab) return null;
  // Dom należy do kawałka, gdy cały (każda jego kratka) w nim leży.
  const calyW = (b: BudynekFortu): number => {
    let l = -2;
    const i0 = Math.max(0, Math.floor((b.x0 - R0.x0) / g)), i1 = Math.min(W - 1, Math.ceil((b.x1 - R0.x0) / g));
    const j0 = Math.max(0, Math.floor((b.y0 - R0.y0) / g)), j1 = Math.min(H - 1, Math.ceil((b.y1 - R0.y0) / g));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let w = false;
      for (const ring of b.rings) if (wWielokacie(ring, X(i), Y(j))) w = !w;
      if (!w) continue;
      const q = lab[j * W + i];
      if (q < 0) return -1;
      if (l === -2) l = q; else if (l !== q) return -1;
    }
    return l;
  };
  const ile = new Array(nLab).fill(0);
  const domW = new Map<BudynekFortu, number>();
  for (const b of lista) { const l = calyW(b); domW.set(b, l); if (l >= 0) ile[l]++; }
  let najl = 0;
  for (let l = 1; l < nLab; l++) if (ile[l] > ile[najl]) najl = l;
  if (ile[najl] < F.minDomow) return null;
  for (let k = 0; k < W * H; k++) reg[k] = lab[k] === najl ? 1 : 0;
  // Wypełnij dziury (staw w środku zostaje wodą, ale mur go nie okrąża).
  const zew = new Uint8Array(W * H);
  stos.length = 0;
  for (let i = 0; i < W; i++) for (const j of [0, H - 1]) { const k = j * W + i; if (!reg[k] && !zew[k]) { zew[k] = 1; stos.push(k); } }
  for (let j = 0; j < H; j++) for (const i of [0, W - 1]) { const k = j * W + i; if (!reg[k] && !zew[k]) { zew[k] = 1; stos.push(k); } }
  while (stos.length) {
    const k = stos.pop()!, x = k % W, y = (k / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = ny * W + nx;
      if (!reg[q] && !zew[q]) { zew[q] = 1; stos.push(q); }
    }
  }
  for (let k = 0; k < W * H; k++) if (!zew[k]) reg[k] = 1;

  // 5. Obrys: śledzenie brzegu (Moore) po środkach kratek.
  let k0 = -1;
  for (let k = 0; k < W * H && k0 < 0; k++) if (reg[k]) k0 = k;
  const N8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const kontur: number[] = [];
  {
    let cur = k0, dir = 6;
    const sx0 = k0 % W, sy0 = (k0 / W) | 0;
    for (let it = 0; it < W * H * 2; it++) {
      const x = cur % W, y = (cur / W) | 0;
      kontur.push(X(x), Y(y));
      let found = -1;
      for (let k = 0; k < 8; k++) {
        const d = (dir + 6 + k) % 8, nx = x + N8[d][0], ny = y + N8[d][1];
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && reg[ny * W + nx]) { found = d; break; }
      }
      if (found < 0) break;
      cur = (y + N8[found][1]) * W + (x + N8[found][0]);
      dir = found;
      if (cur === k0 && kontur.length > 4 && (cur % W) === sx0 && ((cur / W) | 0) === sy0) break;
    }
  }
  if (kontur.length < 12) return null;
  // Kontrola: odcinek muru nie może wejść na dom (zapas 1,5 m), wodę ani pas tranzytu.
  const dBud = odleglosc(wszystkieB, W, H);
  const kratka = (x: number, y: number) => {
    const i = Math.floor((x - R0.x0) / g), j = Math.floor((y - R0.y0) / g);
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  const dobryMur = (ob: number[]) => {
    const n = ob.length / 2;
    for (let i = 0; i < n; i++) {
      const ax = ob[i * 2], ay = ob[i * 2 + 1], bx = ob[((i + 1) % n) * 2], by = ob[((i + 1) % n) * 2 + 1];
      const L = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (0.8 * M)));
      for (let q = 0; q <= L; q++) {
        const x = ax + ((bx - ax) * q) / L, y = ay + ((by - ay) * q) / L, k = kratka(x, y);
        if (k < 0) return false;
        if (dBud[k] * F.kratkaRastraM < 1.5 || dTr[k] < F.odTraktuM * 0.6 * M || t.woda(x, y)) return false;
      }
    }
    return true;
  };
  let obrys = kontur;
  for (const tol of [2.2, 1.2, 0.6]) { const u = uprosc(kontur, tol * M); if (u.length >= 8 && dobryMur(u)) { obrys = u; break; } }
  if (obrys === kontur && !dobryMur(kontur)) return null;
  // Domy w obwodzie: wybrane w środku; budynki obce w środku – zakazane albo z usługą = fort odpada (świątynia zostaje).
  const wObrysie = (b: BudynekFortu) => { const s = srodek(b); return wWielokacie(obrys, s.x, s.y); };
  const domyFortu = lista.filter((b) => wObrysie(b) && domW.get(b) === najl);
  if (domyFortu.length < F.minDomow) return null;
  const budynkiFortu = wszystkie.filter(wObrysie);
  if (budynkiFortu.some((b) => b.rola === 'zakazany' || b.rola === 'usluga')) return null;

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
  const losowa = losujWage(Object.entries(ZALOGI).map(([k, z]) => [k as Zaloga, z.waga] as [Zaloga, number]), r());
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
  for (const [dx, dy, rodz] of [[-4, 0, 'rury'], [4, 1, zaloga === 'tryby' ? 'zwoje' : 'lup']] as const) rek(maszyna.x + dx * M, maszyna.y + dy * M, rodz);

  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < obrys.length; i += 2) { x0 = Math.min(x0, obrys[i]); y0 = Math.min(y0, obrys[i + 1]); x1 = Math.max(x1, obrys[i]); y1 = Math.max(y1, obrys[i + 1]); }
  const fort: Fort = {
    id, typ: 'fort', wersja: F.wersja, seed, rozmiar: 'twierdza', x: cxF, y: cyF, obrys,
    ramka: { x0: x0 - 10 * M, y0: y0 - 20 * M, x1: x1 + 10 * M, y1: y1 + 10 * M },
    bramy, pale, sciany, namioty: [], ognisko: { x: sklad.x, y: sklad.y }, ogniska: [], wieze, rekwizyty, sciezki: [],
    spawny: [], jaskinia: null, podstawa: 'brak', drzewa: 1, trudnosc: 4,
    stwory: { czlonkowie: [], berserk: [], moc: 1, szef: Z.szef, obstawa: Z.obstawa, ileObstawy: 2 },
    fort: { zaloga, domy: domyFortu.map((b) => b.id), budynki: budynkiFortu.map((b) => b.id), sklad, maszyna, rada, schody, zejscie, chodnik, grupy },
  };
  return fort;
}
