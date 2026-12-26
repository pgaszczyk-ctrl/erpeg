import { rysujWodospad, type OpisWodospadu, type RysunekWodospadu } from '../gen/wodospad';
import { WorkerGrafiki } from '../workerGrafiki';
import type { Okno } from '../gen/budynki';
import type { Rodzaj } from '../gen';
import type { Area, Line } from './CityMap';
import { nawierzchniaDrogi } from './nawierzchnia';
import { GEN_DOTS, MARGINES, RODZAJE, ziemia, ustawRysunkiUpraw, obrazBudynku, brylaWejscia, brylaSprzetu, type ZlecenieSprzetu, type ZlecenieWejscia, type Zlecenie, type Rodzaj09, type Budynek09 } from './ziemia09';
import type { Sprite, DoZebrania, ZrodloPary, WielkoscMiasta } from '../gen';

/** Obraz wysokiego budynku z Web Workera (px generatora) i jego wyloty pary. */
export interface ObrazBudynku { obraz: HTMLCanvasElement; x0: number; y0: number; okna: Okno[]; wyrzuty: ZrodloPary[] }
import type { Drzewo09 } from './drzewa09';
import type { Siedlisko } from '../siedliska/typy';
import type { RysunekWejscia } from '../loch/wejscieBryla';
import type { Sprzet } from './sprzetyZiemia';
import { obrysPlamy } from '../siedliska/kolizje';
import { ustawOzdoby } from '../gen/budynki';

// Ziemia z generatora (overhaul 09, ?wyglad=09): zamiast wzorów z plików grafika każdy piksel kawałka mapy
// liczy generator z `src/gen`. Obszary OSM trafiają najpierw na pomocnicze płótno „mapy rodzajów”
// (każdy rodzaj = swój kolor-identyfikator), z którego generator czyta rodzaj podłoża w punkcie.

/**
 * Włącznik nowego wyglądu. Na serwerze testowym jest domyślnie włączony (właściciel 5.10.2026: bez dopisków);
 * `?wyglad=0` wyłącza i zapamiętuje to w telefonie (localStorage `exp-wyglad`), `?wyglad=09` włącza
 * (też na produkcji, gdy kiedyś tam trafi).
 */
export const WYGLAD_09 = (() => {
  const q = new URLSearchParams(location.search).get('wyglad');
  try {
    if (q === '09') localStorage.setItem('exp-wyglad', '09');
    else if (q !== null) localStorage.setItem('exp-wyglad', '0');
    const zapisany = localStorage.getItem('exp-wyglad');
    // Since 1.010 (owner, 6 Oct 2026: „przerzuć wszystko z testa na produkcję”) on by default everywhere.
    return zapisany === null ? true : zapisany === '09';
  } catch {
    return q !== '0';
  }
})();

const ID = Object.fromEntries(RODZAJE.map((r, i) => [r, i])) as Record<Rodzaj09, number>;
/** Kolory-identyfikatory: kod z trzech kanałów, więc pośrednie piksele (wygładzone brzegi) rozpoznajemy po braku dopasowania. */
const KOD = RODZAJE.map((_, i) => [(i * 37 + 11) & 255, (i * 91 + 53) & 255, (i * 151 + 97) & 255] as const);
/** Rodzaj po czerwonym kanale (kody mają różne R) i pełny kod jako liczba (kolejność bajtów ImageData). */
const PO_R = new Int16Array(256).fill(-1);
KOD.forEach(([r], i) => (PO_R[r] = i));
const KOD_32 = KOD.map(([r, g, b]) => (b << 16) | (g << 8) | r);
const kolor = (r: Rodzaj09) => `rgb(${KOD[ID[r]].join(',')})`;

/** Rodzaj podłoża z rodzaju obszaru OSM (leśne i pola zmieniają odmianę wg id obszaru). */
function rodzajObszaru(a: Area): Rodzaj09 {
  switch (a.kind) {
    case 'grass': return 'trawa';
    case 'park': return 'park';
    case 'forest': return a.id % 3 === 0 ? 'las_iglasty' : 'las_lisciasty';
    case 'scrub': return 'zarosla';
    case 'wetland': return 'mokradlo';
    case 'water': return 'woda';
    case 'farmland': return a.orchard ? 'sad' : a.id % 2 ? 'pole_orka' : 'pole_zboze';
    case 'cemetery': return 'cmentarz';
    case 'allotments': return 'laka'; // działki: łąka z drzewami owocowymi (drzewa09.ts)
    case 'pitch': return a.arena ? 'piasek' : 'trawa'; // a stadium's bowl = the Arena's sand (no trees)
    case 'playground': return 'plac';
    case 'parking': return 'targ'; // parkingi jako plac targowy ze straganami (targ09.ts)
    case 'plaza': return 'plac';
    case 'paved': return 'bruk';
    case 'sand': return 'piasek';
    case 'rock': return 'skala';
    case 'glacier': case 'snow': return 'lod';
    case 'bare': return 'gola'; // satelita: goła ziemia (dzungla.ts)
    default: return 'trawa';
  }
}


let rodzajeCanvas: HTMLCanvasElement | null = null;

/** Granice pierścieni (liczone raz), żeby pomijać dziury i obszary poza kawałkiem. */
const ramki = new WeakMap<number[], [number, number, number, number]>();
function ramka(r: number[]) {
  let b = ramki.get(r);
  if (!b) {
    b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < r.length; i += 2) {
      if (r[i] < b[0]) b[0] = r[i];
      if (r[i + 1] < b[1]) b[1] = r[i + 1];
      if (r[i] > b[2]) b[2] = r[i];
      if (r[i + 1] > b[3]) b[3] = r[i + 1];
    }
    ramki.set(r, b);
  }
  return b;
}

function sciezkaObszaru(ctx: CanvasRenderingContext2D, rings: number[][], x0: number, y0: number, x1: number, y1: number) {
  ctx.beginPath();
  for (const r of rings) {
    const b = ramka(r);
    if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue;
    ctx.moveTo(r[0], r[1]);
    for (let i = 2; i < r.length; i += 2) ctx.lineTo(r[i], r[i + 1]);
    ctx.closePath();
  }
}

/**
 * Mapa rodzajów kawałka (x0, y0, `rozmiar` px mapy): obszary, drogi, woda i tory na pomocniczym płótnie.
 * `szerokoscDrogi` = jak gruba ma być droga na mapie (px mapy); `poza` rysuje kształt poza granicą miasta (las).
 */
export function mapaRodzajow(
  areas: Area[],
  lines: Line[],
  szerokoscDrogi: (l: Line) => number,
  poza: ((c: CanvasRenderingContext2D) => void) | null,
  x0: number,
  y0: number,
  rozmiar: number,
  perony: number[][] = [],
  /** Siedliska (src/siedliska) sięgające kawałka: wnętrze obrysu = klepisko, ścieżki = ziemna droga. */
  siedliska: Pick<Siedlisko, 'obrys' | 'sciezki' | 'placki' | 'podstawa' | 'bloto' | 'plycizny' | 'oczka' | 'wyspy' | 'skaly'>[] = [],
): Omit<Zlecenie, 'budynki' | 'noc' | 'sciete' | 'tory' | 'perony' | 'pola' | 'miesiac' | 'zebrane' | 'dojrzale' | 'miasto'> {
  const N = rozmiar * GEN_DOTS;
  const S = N + 2 * MARGINES;
  if (!rodzajeCanvas) rodzajeCanvas = document.createElement('canvas');
  const rc = rodzajeCanvas;
  if (rc.width !== S) { rc.width = S; rc.height = S; }
  const g = rc.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = kolor('trawa');
  g.fillRect(0, 0, S, S);
  g.setTransform(GEN_DOTS, 0, 0, GEN_DOTS, MARGINES - x0 * GEN_DOTS, MARGINES - y0 * GEN_DOTS);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const m = MARGINES / GEN_DOTS + 2;
  const bx0 = x0 - m, by0 = y0 - m, bx1 = x0 + rozmiar + m, by1 = y0 + rozmiar + m;

  for (const a of areas) {
    if (a.kind === 'paved') continue;
    sciezkaObszaru(g, a.rings, bx0, by0, bx1, by1);
    g.fillStyle = kolor(rodzajObszaru(a));
    g.fill('evenodd');
  }
  // Siedliska zmieniają teren (nie są nakładką): klepisko w obrysie (z zapasem pod pale) i wydeptane ścieżki.
  for (const sd of siedliska) {
    g.beginPath();
    g.moveTo(sd.obrys[0], sd.obrys[1]);
    for (let i = 2; i < sd.obrys.length; i += 2) g.lineTo(sd.obrys[i], sd.obrys[i + 1]);
    g.closePath();
    g.fillStyle = g.strokeStyle = kolor(sd.podstawa && sd.podstawa !== 'brak' ? (sd.podstawa as Rodzaj09) : 'klepisko');
    if (sd.podstawa === 'brak') { /* rumowisko: teren zostaje, tylko plamy skał */ } else if (sd.placki) {
      // Wielki obóz: wydeptany pas wzdłuż palisady (~4 m z każdej strony) i placki pod namiotami/ogniskami – reszta zostaje.
      g.lineWidth = 15;
      g.stroke();
      for (let i = 0; i < sd.placki.length; i += 3) {
        g.beginPath();
        g.arc(sd.placki[i], sd.placki[i + 1], sd.placki[i + 2], 0, Math.PI * 2);
        g.fill();
      }
    } else {
      g.lineWidth = 3;
      g.fill();
      g.stroke();
    }
    // Bagno: plamy błota, płycizny, głębokie oczka (woda – generator maluje brzegi), suche wysepki z trawą.
    for (const [lista, r] of [[sd.skaly, 'skala'], [sd.bloto, 'bloto'], [sd.plycizny, 'plycizna'], [sd.oczka, 'woda'], [sd.wyspy, 'zarosla']] as [number[] | undefined, Rodzaj09][]) {
      if (!lista) continue;
      g.fillStyle = kolor(r);
      for (let i = 0; i < lista.length; i += 4) {
        const p = obrysPlamy(lista, i);
        g.beginPath();
        g.moveTo(p[0], p[1]);
        for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]);
        g.closePath();
        g.fill();
      }
    }
    g.strokeStyle = kolor('droga');
    for (const sc of sd.sciezki) {
      g.beginPath();
      g.moveTo(sc.pts[0], sc.pts[1]);
      for (let i = 2; i < sc.pts.length; i += 2) g.lineTo(sc.pts[i], sc.pts[i + 1]);
      g.lineWidth = sc.w;
      g.stroke();
    }
  }
  // Hard streets go over dirt paths at crossings, independently of tile/feature order.
  // Prepared paving polygons may still join parallel streets; world lines use the
  // very same cobble material without needing a prebuilt city-wide polygon layer.
  for (const bruk of [false, true]) for (const l of lines) {
    const nawierzchnia = nawierzchniaDrogi(l.kind);
    if ((nawierzchnia === 'bruk') !== bruk) continue;
    const woda = l.kind === 'river' || l.kind === 'stream' || l.kind === 'ditch';
    // Tram tracks are only grooves in the road (owner, 7 Oct 2026): the ground under them is road, not ballast.
    const tor = l.kind === 'rail';
    let r: Rodzaj | null = null;
    if (woda) r = 'woda';
    else if (tor) r = 'tory';
    else r = nawierzchnia;
    if (!r) continue;
    g.beginPath();
    g.moveTo(l.pts[0], l.pts[1]);
    for (let i = 2; i < l.pts.length; i += 2) g.lineTo(l.pts[i], l.pts[i + 1]);
    g.strokeStyle = kolor(r);
    g.lineWidth = woda ? l.width : tor ? Math.max(l.width, 4) : l.kind === 'tram' ? Math.max(l.width, 4) : szerokoscDrogi(l);
    g.stroke();
  }
  for (const a of areas) {
    if (a.kind !== 'paved') continue;
    sciezkaObszaru(g, a.rings, bx0, by0, bx1, by1);
    g.fillStyle = kolor('bruk');
    g.fill('evenodd');
  }
  // Perony: z OSM (obszary i linie 4 m) i dorysowane przy stacjach bez nich (perony.ts).
  g.fillStyle = g.strokeStyle = kolor('peron');
  for (const a of areas) {
    if (a.kind !== 'platform') continue;
    sciezkaObszaru(g, a.rings, bx0, by0, bx1, by1);
    g.fill('evenodd');
  }
  for (const l of lines) {
    if (l.kind !== 'platform') continue;
    g.beginPath();
    g.moveTo(l.pts[0], l.pts[1]);
    for (let i = 2; i < l.pts.length; i += 2) g.lineTo(l.pts[i], l.pts[i + 1]);
    g.lineCap = 'butt';
    g.lineWidth = l.width;
    g.stroke();
    g.lineCap = 'round';
  }
  if (perony.length) {
    sciezkaObszaru(g, perony, bx0, by0, bx1, by1);
    g.fill('nonzero');
  }
  if (poza) { g.fillStyle = kolor('las_iglasty'); poza(g); }

  // Odczyt rodzajów; piksele „pośrednie” (wygładzone brzegi) dostają rodzaj sąsiada z lewej albo z góry.
  const dane = new Uint32Array(g.getImageData(0, 0, S, S).data.buffer);
  const ids = new Uint8Array(S * S);
  let ost = 0;
  for (let k = 0; k < S * S; k++) {
    const v = dane[k];
    const id = PO_R[v & 255];
    // Pewne tylko przy zgodnych wszystkich trzech kanałach; inaczej rodzaj sąsiada z lewej (albo z góry na początku wiersza).
    if (id >= 0 && (v & 0xffffff) === KOD_32[id]) ost = id;
    else ost = k % S ? ost : k >= S ? ids[k - S] : 0;
    ids[k] = ost;
  }
  return { ids, S, X0: x0 * GEN_DOTS, Y0: y0 * GEN_DOTS, N };
}


/** Piksele ziemi → płótno N×N (albo N × H: obraz budynku). */
function naPlotno(px: Uint32Array, N: number, H = px.length / N) {
  const c = document.createElement('canvas');
  c.width = N;
  c.height = H;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer as ArrayBuffer, px.byteOffset, px.byteLength), N, H), 0, 0);
  return c;
}

/**
 * Ziemia liczona w tle: dwa Web Workery (po kolei zlecenia), a gdy przeglądarka ich nie da – od razu w grze.
 */
/** Gotowy kawałek: ziemia z budynkami i pniami oraz drzewa, którym gra stawia korony. */
export interface Gotowe { ziemia: HTMLCanvasElement; drzewa: Drzewo09[]; para: [number, number][]; fale: [number, number][]; zbior: DoZebrania[]; okna: Okno[]; wyrzuty: ZrodloPary[]; sprzety: Sprzet[]; computeMs?: number }

/** Warzywa z rysunkami od grafika (zamówienie 12, public/uprawy/uprawa_<warzywo>_<faza>.png). */
export const WARZYWA_RYSUNKI = ['marchewka', 'dynia', 'kapusta', 'brokul', 'salata', 'ziemniak', 'burak'];
const FAZY_RYSUNKOW = ['mloda', 'dorosla_1', 'dorosla_2', 'dorosla_3', 'dojrzala_1', 'dojrzala_2', 'po_zbiorze'];

/** Wczytuje rysunki roślin (podstawa: środek dolnej krawędzi). Brakujące pomija – wtedy roślinę rysuje kod. */
export async function wczytajRysunkiUpraw(): Promise<Record<string, Sprite>> {
  const out: Record<string, Sprite> = {};
  const { rysunki } = await import('./rysunki09');
  await Promise.all(WARZYWA_RYSUNKI.flatMap((u) => FAZY_RYSUNKOW.map((f) => new Promise<void>((ok) => {
    const img = new Image();
    const timeout = window.setTimeout(() => { img.onload = img.onerror = null; ok(); }, 8000);
    img.onload = () => {
      window.clearTimeout(timeout);
      try {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height);
      out[`${u}_${f}`] = { o: { w: img.width, h: img.height, px: new Uint32Array(d.data.buffer.slice(0)) }, bx: Math.floor(img.width / 2), by: img.height - 1 };
      } finally { ok(); }
    };
    img.onerror = () => { window.clearTimeout(timeout); ok(); };
    img.src = rysunki[`uprawa_${u}_${f}`];
  }))));
  return out;
}

/** Ozdoby steampunkowe od grafika (zamówienie 15, public/swiat/ozdoby/<nazwa>.png, klatki obok siebie; robi je scripts/ozdoby.sh). */
export const OZDOBY_PLIKI: Record<string, number> = { manometr: 1, zawor: 1, lampa_scienna: 2, zegar: 1, zebatka: 1, bulaj: 1, wentylator: 3,
  // Dekoracje placów zamiast dawnych straganów (paczka „smoki_swinka_dekoracje”, scripts/dekoracje-plac.py).
  plac_lawka_trybiki: 1, plac_donica_miedziana: 1, plac_gablota_ogloszen: 1 };

/** Wczytuje ozdoby: jedna klatka → `nazwa`, kilka → `nazwa#0`, `nazwa#1`…; podstawa = środek dolnej krawędzi klatki. */
export async function wczytajOzdoby(): Promise<Record<string, Sprite>> {
  const out: Record<string, Sprite> = {};
  const { rysunki } = await import('./rysunki09');
  await Promise.all(Object.entries(OZDOBY_PLIKI).map(([n, k]) => new Promise<void>((ok) => {
    const img = new Image();
    const timeout = window.setTimeout(() => { img.onload = img.onerror = null; ok(); }, 8000);
    img.onload = () => {
      window.clearTimeout(timeout);
      try {
      const w = Math.floor(img.width / k);
      for (let f = 0; f < k; f++) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = img.height;
        const g = c.getContext('2d')!;
        g.drawImage(img, -f * w, 0);
        const d = g.getImageData(0, 0, w, img.height);
        out[k > 1 ? `${n}#${f}` : n] = { o: { w, h: img.height, px: new Uint32Array(d.data.buffer.slice(0)) }, bx: Math.floor(w / 2), by: img.height - 1 };
      }
      } finally { ok(); }
    };
    img.onerror = () => { window.clearTimeout(timeout); ok(); };
    img.src = rysunki[n];
  })));
  return out;
}

/** Zlecenie kawałka porzucone w kolejce, zanim poszło do workera (kawałek już niepotrzebny). */
export const ODRZUCONE = 'zlecenie-odrzucone';
export interface OpcjeZlecenia {
  /** Czy wynik jeszcze się przyda; false = zlecenie odpada z kolejki. */
  zywe?: () => boolean;
  /** Pilność (mniejsza = wcześniej), liczona na nowo przy każdym wyborze. */
  waga?: () => number;
}

type WynikMapy = { nr: number; px: Uint32Array; sprzety: Sprzet[]; drzewa: Drzewo09[]; para: [number, number][]; fale: [number, number][]; zbior: DoZebrania[]; okna: Okno[]; wyrzuty: ZrodloPary[]; cien?: Uint32Array; S?: number; bud?: boolean; wej?: Omit<RysunekWejscia, 'px'>; x0?: number; y0?: number; computeMs?: number; wodospad?: RysunekWodospadu };
export type ObrazWejscia = Omit<RysunekWejscia, 'px'> & { obraz: HTMLCanvasElement };

class ZiemiaWTle {
  private workery: WorkerGrafiki<WynikMapy>[] = [];
  private czeka = new Map<number, (g: Gotowe) => void>();
  private nr = 0;
  private kolej = 0;
  private wymiar = new Map<number, number>();

  constructor() {
    try {
      // Owner, 7 Dec 2026 („bardzo długo wisi” the loading cover): the first view waits for 4–6 chunks of 2–5 s each,
      // two workers did them two at a time. Up to 4 where there are cores and memory (each worker keeps its own caches).
      const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
      const ile = Math.max(1, Math.min(mem <= 4 ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1));
      for (let i = 0; i < ile; i++) {
        const w = new WorkerGrafiki<WynikMapy>(() => new Worker(new URL('./ziemia09.worker.ts', import.meta.url), { type: 'module' }), data => {
          const e = { data };
          if (e.data.wodospad) {
            this.wodospady.get(e.data.nr)?.(e.data.wodospad);
            this.wodospady.delete(e.data.nr);
            return;
          }
          if (e.data.wej) {
            const ok = this.wejscia.get(e.data.nr);
            this.wejscia.delete(e.data.nr);
            ok?.({ ...e.data.wej, obraz: naPlotno(e.data.px, e.data.S!) });
            return;
          }
          if (e.data.bud) {
            const ok = this.budynki.get(e.data.nr);
            this.budynki.delete(e.data.nr);
            ok?.({ obraz: naPlotno(e.data.px, e.data.S!), x0: e.data.x0!, y0: e.data.y0!, okna: e.data.okna, wyrzuty: e.data.wyrzuty });
            return;
          }
          if (e.data.cien) {
            const ok = this.pojazdy.get(e.data.nr);
            this.pojazdy.delete(e.data.nr);
            ok?.({ obraz: naPlotno(e.data.px, e.data.S!), cien: naPlotno(e.data.cien, e.data.S!) });
            return;
          }
          const gotowe = this.czeka.get(e.data.nr);
          const N = this.wymiar.get(e.data.nr)!;
          this.czeka.delete(e.data.nr);
          this.wymiar.delete(e.data.nr);
          const idx = this.workerZlecenia.get(e.data.nr);
          this.workerZlecenia.delete(e.data.nr);
          if (idx !== undefined) this.zajete[idx] = Math.max(0, this.zajete[idx] - 1);
          queueMicrotask(() => this.pompuj());
          gotowe?.({ ziemia: naPlotno(e.data.px, N), drzewa: e.data.drzewa, para: e.data.para, fale: e.data.fale, zbior: e.data.zbior, okna: e.data.okna, wyrzuty: e.data.wyrzuty, sprzety: e.data.sprzety, computeMs: e.data.computeMs });
        });
        this.workery.push(w);
      }
    } catch {
      this.workery = [];
    }
  }

  private pojazdy = new Map<number, (k: { obraz: HTMLCanvasElement; cien: HTMLCanvasElement }) => void>();
  private budynki = new Map<number, (k: ObrazBudynku) => void>();
  private fasady = new Set<number>();
  private wejscia = new Map<number, (k: ObrazWejscia) => void>();

  /** Wejście do jaskini, kopalni, krypty albo katakumb (src/loch/wejscieBryla.ts), liczone w tle. */
  wejscie(z: Omit<ZlecenieWejscia, 'nr'>): Promise<ObrazWejscia> {
    const tu = () => { const o = brylaWejscia(z); return { ...o, obraz: naPlotno(o.px, o.w) }; };
    if (!this.workery.length) return Promise.resolve(tu());
    const nr = ++this.nr;
    return new Promise((ok, nie) => {
      this.wejscia.set(nr, ok);
      this.workery[this.kolej++ % this.workery.length].zlec(nr, { nr, ...z }, () => {
        this.wejscia.delete(nr);
        try { ok(tu()); } catch (e) { nie(e); }
      });
    });
  }

  /** Obrazek nagrobka albo sprzętu ulicznego (src/map/Sprzety.ts), liczony w tle. */
  sprzet(sprzet: ZlecenieSprzetu['sprzet'], cwierc: number, snieg: number): Promise<ObrazWejscia> {
    const z = { sprzet: { typ: sprzet.typ, kat: sprzet.kat, seed: sprzet.seed, skala: sprzet.skala }, cwierc, snieg };
    const tu = () => { const o = brylaSprzetu(z); return { ...o, obraz: naPlotno(o.px, o.w) }; };
    if (!this.workery.length) return Promise.resolve(tu());
    const nr = ++this.nr;
    return new Promise((ok, nie) => {
      this.wejscia.set(nr, ok);
      this.workery[this.kolej++ % this.workery.length].zlec(nr, { nr, ...z }, () => {
        this.wejscia.delete(nr);
        try { ok(tu()); } catch (e) { nie(e); }
      });
    });
  }

  /** Optional relief renders may use spare workers only. Never queue a
   * trail of obsolete heights or fall back to generation on the UI thread. */
  elewacja(b: Budynek09, noc: boolean, miasto: WielkoscMiasta) {
    if(this.kolejka.length || this.fasady.size>=2)return;
    const i=this.workery.findIndex((_,j)=>!this.zajete[j] && !this.fasady.has(j));
    if(i<0)return;
    this.fasady.add(i);
    return this.budynek(b,noc,miasto,i).finally(()=>this.fasady.delete(i));
  }

  /** Wysoki budynek jako osobny obrazek (px generatora, lewy-górny róg x0, y0), liczony w tle. */
  budynek(b: Budynek09, noc: boolean, miasto: WielkoscMiasta, worker?: number): Promise<ObrazBudynku> {
    if (!this.workery.length) {
      const g = obrazBudynku(b, noc, miasto);
      return Promise.resolve({ obraz: naPlotno(g.obraz.px.slice(), g.obraz.w), x0: g.x0, y0: g.y0, okna: g.okna, wyrzuty: g.para.filter((z) => z.okres) });
    }
    const nr = ++this.nr;
    const w = this.workery[worker ?? this.kolej++ % this.workery.length];
    return new Promise((ok, nie) => {
      this.budynki.set(nr, ok);
      w.zlec(nr, { nr, budynek: b, noc, miasto }, () => {
        this.budynki.delete(nr);
        try {
          const g = obrazBudynku(b, noc, miasto);
          ok({ obraz: naPlotno(g.obraz.px.slice(), g.obraz.w), x0: g.x0, y0: g.y0, okna:g.okna, wyrzuty:g.para.filter(z=>z.okres) });
        } catch (e) { nie(e); }
      });
    });
  }

  private wodospady = new Map<number, (r: RysunekWodospadu) => void>();
  /** Wielki wodospad (gen/wodospad.ts): skalna ściana i klatki wody, liczone w tle (na telefonie ok. sekundy). */
  wodospad(opis: OpisWodospadu): Promise<RysunekWodospadu> {
    if (!this.workery.length) return Promise.resolve(rysujWodospad(opis));
    const nr = ++this.nr, w = this.workery[this.kolej++ % this.workery.length];
    return new Promise((ok, nie) => {
      this.wodospady.set(nr, ok);
      w.zlec(nr, { nr, wodospad: opis }, () => {
        this.wodospady.delete(nr);
        try { ok(rysujWodospad(opis)); } catch (e) { nie(e); }
      });
    });
  }

  /** Klatka pojazdu kolejowego (model z generator/pojazdy.ts) w kierunku `kat` stopni, z cieniem; liczona w tle. */
  pojazd(typ: string, kat: number): Promise<{ obraz: HTMLCanvasElement; cien: HTMLCanvasElement }> {
    if (!this.workery.length) return Promise.reject(new Error('bez Web Workera'));
    const nr = ++this.nr;
    const w = this.workery[this.kolej++ % this.workery.length];
    return new Promise((ok, nie) => {
      this.pojazdy.set(nr, ok);
      w.zlec(nr, { nr, pojazd: typ, kat }, () => { this.pojazdy.delete(nr); nie(new Error('Brak klatki pojazdu')); });
    });
  }

  /** Rysunki roślin na pola: do każdego Web Workera (przed kolejnymi zleceniami, kolejność wiadomości jest zachowana) i do liczenia w grze. */
  ustawRysunki(r: Record<string, Sprite>, ozdoby: Record<string, Sprite> = {}) {
    ustawRysunkiUpraw(r);
    ustawOzdoby(ozdoby);
    for (const w of this.workery) w.przygotuj({ rysunki: r, ozdoby });
  }

  /**
   * Kolejka kawałków ziemi (punkt 5 worka, 5 XII 2026: po wyjściu z lochu kadr stał za ~30 starymi zleceniami, bo worker
   * robi je po kolei i nie umie porzucić): zlecenia czekają TU, do workera idzie po jednym naraz, a przed wysłaniem
   * odpadają te, których kawałek już niepotrzebny (`zywe`), i wybierane jest najbliższe kadru (`waga`, mniejsza = pilniej).
   */
  private kolejka: { z: Zlecenie; ok: (g: Gotowe) => void; nie: (e: Error) => void; opcje: OpcjeZlecenia }[] = [];
  private zajete: number[] = [];
  private workerZlecenia = new Map<number, number>();
  /** Ile zleceń czeka w kolejce i ile pracuje (do pomiarów). */
  stanKolejki() { return { czeka: this.kolejka.length, pracuje: this.zajete.reduce((a, b) => a + b, 0) }; }

  private pompuj() {
    for (let i = 0; i < this.workery.length; i++) {
      while ((this.zajete[i] ?? 0) < 1 && this.kolejka.length) {
        // Niepotrzebne odpadają, z reszty idzie najpilniejsze.
        const zywe: typeof this.kolejka = [];
        for (const q of this.kolejka) {
          if (q.opcje.zywe && !q.opcje.zywe()) q.nie(new Error(ODRZUCONE));
          else zywe.push(q);
        }
        this.kolejka = zywe;
        let best = -1, bw = Infinity;
        for (let j = 0; j < this.kolejka.length; j++) {
          const w = this.kolejka[j].opcje.waga ? this.kolejka[j].opcje.waga!() : 0;
          if (w < bw) { bw = w; best = j; }
        }
        if (best < 0) break;
        const [q] = this.kolejka.splice(best, 1);
        const nr = ++this.nr;
        this.czeka.set(nr, q.ok);
        this.wymiar.set(nr, q.z.N);
        this.workerZlecenia.set(nr, i);
        this.zajete[i] = (this.zajete[i] ?? 0) + 1;
        this.workery[i].zlec(nr, { nr, ...q.z }, () => {
          this.czeka.delete(nr);
          this.wymiar.delete(nr);
          this.workerZlecenia.delete(nr);
          this.zajete[i]--;
          if (q.opcje.zywe && !q.opcje.zywe()) q.nie(new Error(ODRZUCONE));
          else {
            try { q.ok(this.lokalnie(q.z)); }
            catch (e) { q.nie(e instanceof Error ? e : new Error(String(e))); }
          }
          this.pompuj();
        });
      }
    }
  }

  private lokalnie(z: Zlecenie): Gotowe {
    const start = performance.now();
    const { px, drzewa, para, fale, zbior, okna, wyrzuty, sprzety } = ziemia(z);
    return { ziemia: naPlotno(px,z.N), drzewa, para, fale, zbior, okna, wyrzuty, sprzety, computeMs: performance.now()-start };
  }

  policz(z: Zlecenie, opcje: OpcjeZlecenia = {}): Promise<Gotowe> {
    if (!this.workery.length) return Promise.resolve(this.lokalnie(z));
    return new Promise((ok, nie) => {
      this.kolejka.push({ z, ok, nie, opcje });
      this.pompuj();
    });
  }
}

let wTle: ZiemiaWTle | null = null;
export const ziemiaWTle = () => (wTle ??= new ZiemiaWTle());

/** Rysunki roślin wczytane i wysłane do Web Workerów (raz); kawałki mapy czekają na to przed pierwszym zleceniem. */
let rysunkiGotowe: Promise<void> | null = null;
export const przygotujRysunkiUpraw = () => (rysunkiGotowe ??= Promise.all([wczytajRysunkiUpraw(), wczytajOzdoby()]).then(([r, oz]) => ziemiaWTle().ustawRysunki(r, oz)).catch(() => undefined));

/** Gotowa ziemia na kawałek (transformacja mapy już ustawiona w ctx). */
export function rysujZiemie(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, x0: number, y0: number, rozmiar: number) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x0, y0, rozmiar, rozmiar);
  ctx.restore();
}
