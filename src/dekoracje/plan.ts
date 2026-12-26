// Dekoracje terenu (właściciel, 25.12.2026: „trzeba nam więcej dekoracji”): kłody, pniaki, głazy, stogi, ule, studnie,
// strachy na wróble, łódki, sągi drewna i karmniki. Nic nie jest zapisane: w kratce świata stoi najwyżej jedna rzecz,
// dobrana do gruntu, zawsze ta sama. Ziemię, cień i kolizje dostają jak wejścia do jaskiń, więc nie pływają po mapie.
import { distToPolyline, ROAD_KINDS, type CityMap } from '../map/CityMap';
import { wPolanie } from '../map/polana';
import { hash } from '../gen/wspolne';
import { kluczKratki, kratki, type Kratka } from '../map/sektory';
import { punktPamieci } from '../content/miejscaPamieci';
import { stylRegionu } from '../content/styleRegionow';
import { GEN_DOTS as G } from '../map/ziemia09';
import { kolizjaWejscia, zasiegWejscia, ZWYKLE_DEKORACJE, type TypDekoracji, type WejscieMapy } from '../loch/wejscieBryla';

/**
 * Miejsca rozpoznawane wokół punktu. Jedno miejsce może mieć ich kilka, np. działka przy domu i przy ścieżce.
 * Właściciel, 25.12.2026: „zastanów się, gdzie takie dekory można stawiać, żeby nie wyszedł nagle teleskop na środku pola”.
 */
export type Miejsce =
  | 'las' // głęboko w lesie
  | 'skraj' // granica lasu i otwartego terenu
  | 'lesna' // w lesie przy ścieżce
  | 'park' | 'alejka' // park, park przy ścieżce
  | 'dzialki' | 'dom' // ogródki działkowe, trawa obok domu poza centrum
  | 'pole' | 'miedza' // środek pola, brzeg pola
  | 'laka' | 'odludzie' // otwarta trawa, trawa z dala od domów i dróg
  | 'droga' // trawa przy drodze poza miastem
  | 'brzeg' | 'molo' // przy wodzie, przy wodzie i ścieżce
  | 'tory' | 'widok'; // przy torach, punkt widokowy z mapy

/** Gdzie co wolno postawić i jak chętnie. Czego tu nie ma, tego w danym miejscu nie będzie. */
export const GDZIE: Record<TypDekoracji, Partial<Record<Miejsce, number>>> = {
  // Zwykłe.
  kloda: { las: 3, skraj: 2 }, pniak: { las: 2.4, skraj: 1.6, lesna: 2.4 }, glazy: { las: 1.4, skraj: 1, laka: 1.6, odludzie: 2, brzeg: 1.6 },
  stog: { pole: 4, miedza: 4 }, strach: { pole: 3, dzialki: 2 }, drwa: { skraj: 2, lesna: 2.6, dom: 2 }, ule: { miedza: 1.4, dzialki: 3, skraj: 1, laka: 0.8 },
  studnia: { dom: 2.6, dzialki: 1 }, lodka: { brzeg: 6, molo: 6 }, karmnik: { park: 3, alejka: 3, dzialki: 2, dom: 1.6 },
  // Bajkowe: las, ustronia, ogrody i parkowe alejki.
  grzyby: { las: 2.6, skraj: 1.4 }, krysztaly: { las: 1.4, odludzie: 1.2 }, krag: { odludzie: 2.4, laka: 0.8 }, domek: { las: 1.8, lesna: 1.6 }, galaz: { lesna: 2, alejka: 1.4, skraj: 1 },
  luk: { lesna: 2.4, alejka: 2 }, oczko: { las: 1.4, park: 1.2, laka: 0.8 }, tiara: { las: 1, odludzie: 0.8 }, ksiega: { alejka: 1.4, park: 1, lesna: 0.8 }, kociol: { las: 1.6 },
  miotly: { dom: 1.8, dzialki: 1, lesna: 0.6 }, jajo: { las: 1, odludzie: 0.8 }, olbrzym: { odludzie: 1.6, laka: 0.8, skraj: 0.6 }, kwiaty: { dzialki: 1.8, laka: 0.8, park: 1, dom: 1 },
  drzwi: { odludzie: 1.2, laka: 0.7, skraj: 0.6 }, ksiezyc: { alejka: 1.8, lesna: 0.6 }, slimak: { dzialki: 1.4, park: 1.2, brzeg: 0.7 }, czajnik: { park: 1.6, dzialki: 1.4, dom: 0.8 },
  dynia: { dzialki: 1.8, miedza: 1.4 }, lewitujacy: { odludzie: 1.4 },
  // Steampunk: tam, gdzie ktoś pracuje, jeździ, mieszka albo spaceruje.
  kociolek: { tory: 1.6, dom: 1 }, zebatki: { tory: 1.4, skraj: 0.9, droga: 0.8 }, automat: { lesna: 1.2, skraj: 0.9, tory: 1 }, luneta: { widok: 8, molo: 1.4, alejka: 0.5 }, wiatrak: { miedza: 1.4, dom: 0.9 },
  pompa: { dom: 2, dzialki: 1.6 }, gramofon: { alejka: 1.2, park: 0.8, dom: 0.6 }, zegar: { alejka: 1.4 }, batyskaf: { brzeg: 1.6, molo: 2 }, boja: { brzeg: 1.6, molo: 2 },
  skrzynie: { tory: 2.4, dom: 1.4, droga: 0.7 }, balon: { laka: 1.2 }, kret: { tory: 1.6, miedza: 0.8 }, telegraf: { tory: 2.6, droga: 2.2 }, traktor: { miedza: 2.2 },
  zraszacz: { pole: 1.4, dzialki: 1.3 }, sowa: { lesna: 1.4, skraj: 0.7, alejka: 0.9 }, latarnia: { alejka: 2.2, droga: 0.9, molo: 1.2 }, samowar: { dom: 1.4, dzialki: 1.3, park: 0.6 }, organy: { alejka: 1.3, park: 0.9 },
};
export const ZWYKLE = ZWYKLE_DEKORACJE;

export const DEKORACJE_TERENU = {
  /** Bok kratki (px mapy), w której stoi najwyżej jedna rzecz. */
  kratkaPx: 64,
  /** Szansa na zwykłą rzecz w kratce według miejsca (liczy się największa). */
  szansa: { las: 0.34, skraj: 0.3, lesna: 0.3, park: 0.1, alejka: 0.12, dzialki: 0.26, dom: 0.14, pole: 0.14, miedza: 0.24, laka: 0.1, odludzie: 0.14, droga: 0, brzeg: 0.3, molo: 0.3, tory: 0, widok: 0 } as Record<Miejsce, number>,
  /** Niezwykłości: w bloku 3×3 kratki (ok. 100 m) próbują dwie, w parku i na działkach cztery, na polu prawie żadna. */
  blok: 3, szansaNiezwyklej: 0.7, szansaNaPolu: 0.05,
  /** Powyżej tej gęstości zabudowy trawniki zostają puste (parki i działki nie). */
  miastoOd: 0.45,
};
/** Rozmiary względem modelu; czego nie ma na liście, stoi w skali 1. */
const SKALA: Partial<Record<TypDekoracji, number>> = { kloda: 1.05, pniak: 1.1, stog: 1.1, ule: 1.1, studnia: 1.15, strach: 1.15, lodka: 1.1, drwa: 0.95, karmnik: 1.15, krag: 1.05, domek: 1.05, galaz: 1.1, automat: 1.05, wiatrak: 1.05, olbrzym: 1.1, balon: 1.05 };
const KATY = [-0.35, -0.15, 0.15, 0.35];

type Stan = { komorki: Map<string, WejscieMapy | null>; kubelki: Map<number, ((x: number, y: number) => boolean)[]>; planuje: boolean };
const stany = new WeakMap<CityMap, Stan>();
const KUB = 32, kubelek = (x: number, y: number) => (Math.floor(x / KUB) + 1_000_000) * 4_000_000 + Math.floor(y / KUB) + 1_000_000;

export const dekoracjeWlaczone = () => typeof location === 'undefined' || new URLSearchParams(location.search).get('dekoracje') !== '0';

function stan(city: CityMap): Stan {
  let s = stany.get(city);
  if (!s) {
    stany.set(city, s = { komorki: new Map(), kubelki: new Map(), planuje: false });
    const q = s;
    city.przeszkodaDekoracji = (x, y) => {
      if (q.planuje) return false;
      const l = q.kubelki.get(kubelek(x, y));
      return !!l && l.some((f) => f(x, y));
    };
  }
  return s;
}

/** Rozpoznaje miejsca, do których pasuje punkt (px mapy). Pusty zbiór = tu nic nie stawiamy. */
export function miejscaW(city: CityMap, x: number, y: number): Set<Miejsce> {
  const m = new Set<Miejsce>(), rodzaje = city.areaKindsAt(x, y);
  if (rodzaje.includes('cemetery')) return m;
  const grunt = city.surfaceAt(x, y), gestosc = city.zabudowa(x, y), park = rodzaje.includes('park'), dzialki = rodzaje.includes('allotments');
  if (!['las', 'pole', 'trawa', 'piasek'].includes(grunt) && !dzialki) return m;
  let las = 0, pole = 0;
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785, g = city.surfaceAt(x + Math.cos(a) * 48, y + Math.sin(a) * 48);
    if (g === 'las') las++; else if (g === 'pole') pole++;
  }
  let sciezka = false, tory = false;
  for (const l of city.query({ x0: x - 90, y0: y - 90, x1: x + 90, y1: y + 90 }).lines) {
    if (l.kind === 'rail') tory ||= distToPolyline(l.pts, x, y) < 80;
    else if (ROAD_KINDS.has(l.kind)) sciezka ||= distToPolyline(l.pts, x, y) < 24 + 24 + l.width / 2;
  }
  const woda = city.areaNear(x, y, 28, 'water');
  if (woda && grunt !== 'pole' && !dzialki) { m.add(sciezka ? 'molo' : 'brzeg'); return m; }
  for (const o of city.osobliwe) if (o.rodzaj === 'widok' && Math.hypot(o.x - x, o.y - y) < 60) m.add('widok');
  if (tory && !dzialki && grunt !== 'pole') m.add('tory');
  if (grunt === 'las') m.add(sciezka ? 'lesna' : las >= 7 ? 'las' : 'skraj');
  else if (dzialki) m.add('dzialki');
  else if (park) m.add(sciezka ? 'alejka' : 'park');
  else if (grunt === 'pole') m.add(pole < 7 ? 'miedza' : 'pole');
  else if (gestosc < DEKORACJE_TERENU.miastoOd) {
    if (city.buildingWithin(x, y, 72)) m.add('dom');
    else if (las >= 2) m.add('skraj');
    else if (pole >= 2) m.add('miedza');
    else if (sciezka) m.add('droga');
    else { m.add('laka'); if (gestosc < 0.03 && !city.buildingWithin(x, y, 150)) m.add('odludzie'); }
    if (sciezka) m.add('droga');
  }
  return m;
}

/** Losuje rzecz pasującą do miejsc; `null`, gdy nic nie pasuje. */
export function dobierz(miejsca: ReadonlySet<Miejsce>, zwykla: boolean, los: number): TypDekoracji | null {
  const l: [TypDekoracji, number][] = [];
  let suma = 0;
  for (const t of Object.keys(GDZIE) as TypDekoracji[]) {
    if (ZWYKLE.has(t) !== zwykla) continue;
    let w = 0;
    for (const m of miejsca) w = Math.max(w, GDZIE[t][m] ?? 0);
    if (w) { l.push([t, w]); suma += w; }
  }
  let r = los * suma;
  for (const [t, w] of l) if ((r -= w) <= 0) return t;
  return l.at(-1)?.[0] ?? null;
}

/** Co stoi w kratce; `undefined` = mapa jeszcze niewczytana, zapytaj później. */
function zaplanuj(city: CityMap, q: Kratka): WejscieMapy | null | undefined {
  const D = DEKORACJE_TERENU, K = D.kratkaPx, { kx, ky } = q;
  // Środek kratki, żeby sąsiednie rzeczy nigdy na siebie nie weszły.
  const x = Math.round((q.cx + 0.28 + 0.44 * hash(kx, ky, 8101)) * K * G) / G, y = Math.round((q.cy + 0.28 + 0.44 * hash(kx, ky, 8102)) * K * G) / G;
  if (!city.ready({ x0: x - 160, y0: y - 160, x1: x + 160, y1: y + 160 })) return undefined;
  // Dwie wybrane kratki bloku dostają niezwykłość, reszta najwyżej coś zwykłego.
  const B = D.blok, bx = Math.floor(kx / B), by = Math.floor(ky / B), nr = kx - bx * B + (ky - by * B) * B;
  const kolej = (nr * 4 + Math.floor(hash(bx, by, 8111) * B * B)) % (B * B), zielen = kolej < 4 && city.areaKindsAt(x, y).some((k) => k === 'park' || k === 'allotments');
  const niezwykla = kolej < (zielen ? 4 : 2);
  const los = hash(kx, ky, 8103);
  if (los > (niezwykla ? D.szansaNiezwyklej : 0.36)) return null;
  // Wolny grunt dookoła: z dala od dróg, budynków, wody i miejsc pamięci.
  if (city.isBlocked(x, y) || city.buildingWithin(x, y, 28)) return null;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const r of [9, 17]) if (city.isBlocked(x + c * r, y + s * r) || city.roadAt(x + c * r, y + s * r)) return null;
    if (city.roadAt(x + c * 24, y + s * 24)) return null;
  }
  const miejsca = miejscaW(city, x, y);
  if (!miejsca.size || punktPamieci(city, x, y)) return null;
  if (niezwykla && miejsca.has('pole') && los > D.szansaNaPolu) return null;
  if (!niezwykla && los > Math.max(...[...miejsca].map((m) => D.szansa[m]))) return null;
  const ll = city.toLatLon(x, y), sucho = Number.isFinite(ll.lat) && stylRegionu(ll.lat, ll.lon).id === 'suchy';
  let typ = dobierz(miejsca, !niezwykla, hash(kx, ky, 8104));
  if (sucho && typ && ZWYKLE.has(typ) && typ !== 'lodka') typ = 'glazy';
  if (!typ) return null;
  const seed = Math.floor(hash(kx, ky, 8105) * 4);
  return { id: `deko:${q.id}:${kx},${ky}`, typ, x: Math.round(x * G), y: Math.round(y * G), kat: KATY[Math.floor(hash(kx, ky, 8106) * 4)], skala: SKALA[typ] ?? 1, seed };
}

/** Dekoracje w ramce (px mapy), bez tych, które weszłyby na wejście do jaskini, obóz albo wiatę. */
export function dekoracjeW(city: CityMap, b: { x0: number; y0: number; x1: number; y1: number }): WejscieMapy[] {
  if (city.loch || !dekoracjeWlaczone()) return [];
  const s = stan(city), out: WejscieMapy[] = [];
  s.planuje = true;
  try {
    for (const q of kratki(city, DEKORACJE_TERENU.kratkaPx, b.x0, b.y0, b.x1, b.y1)) {
      const k = kluczKratki(city, q);
      let w = s.komorki.get(k);
      if (w === undefined) {
        w = zaplanuj(city, q);
        if (w === undefined) continue;
        s.komorki.set(k, w);
        if (w) {
          const g = w, stoi = kolizjaWejscia(g, G), f = (x: number, y: number) => stoi(x, y) && !zajete(city, g);
          const X = g.x / G, Y = g.y / G;
          for (const key of new Set([[-16, -16], [16, -16], [-16, 16], [16, 16], [0, 0]].map(([dx, dy]) => kubelek(X + dx, Y + dy)))) {
            const l = s.kubelki.get(key);
            if (l) l.push(f); else s.kubelki.set(key, [f]);
          }
        }
      }
      if (w && !zajete(city, w)) out.push(w);
    }
  } finally { s.planuje = false; }
  return out;
}

const zajete = (city: CityMap, w: WejscieMapy) => {
  const x = w.x / G, y = w.y / G;
  // Ta sama decyzja dla rysunku i kolizji, także gdy wiata doszła już po zaplanowaniu dekoracji.
  if (city.polany.size) {
    const r = zasiegWejscia(w) / G;
    for (const p of city.polany.values()) if (wPolanie(p, x, y, r)) return true;
  }
  return city.wejscia.some((e) => Math.hypot(e.x - w.x, e.y - w.y) < 90 * G) ||
    city.siedliska.some((q) => x > q.ramka.x0 - 16 && x < q.ramka.x1 + 16 && y > q.ramka.y0 - 16 && y < q.ramka.y1 + 16);
};
