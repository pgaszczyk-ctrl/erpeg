// Które budynki są dziś zajęte (chochliki, bandyci…): liczone w grze z mapy, bez zapisu na serwerze.
// Ten sam dzień + ta sama mapa = te same budynki u wszystkich graczy. Dzień ustala się przy wejściu do gry
// (nie o północy – budynek nie może ściemnieć na oczach gracza).
import type { Building, CityMap } from './map/CityMap';
import { PX_PER_M } from './map/CityMap';
import { kluczKratki, kratkaW, kratki, type Kratka } from './map/sektory';
import { FRAKCJE, PRZEJETE, type Frakcja } from './content/przejete';
import { punktPamieci } from './content/miejscaPamieci';

/** Dzień zajęć: ustawiany przy wejściu do gry (startSession), `?przejeteDzien=` w testach. */
let dzien = '';
export function ustawDzienPrzejec(d = (() => { const t = new Date(); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; })()) {
  try { dzien = new URLSearchParams(location.search).get('przejeteDzien') || d; } catch { dzien = d; }
}
export const dzienPrzejec = () => dzien;

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const pole = (r: number[]) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += (r[j] - r[i]) * (r[j + 1] + r[i + 1]) / 2; return Math.abs(a); };

interface Decyzja { b: Building | null; frakcja?: Frakcja }

export class Przejecia {
  private kratka = PRZEJETE.kratkaM * PX_PER_M;
  private kandydaciKratki = new Map<string, { box: ReturnType<Przejecia['ramka']>; lista: Building[] }>();
  private decyzje = new Map<string, Decyzja>();
  private miejsca: Set<Building> | null = null;
  private miejscaIle = -1;
  /** Dodatkowe wykluczenia z gry (dom, hotel, budynki misji, świątynie, zabytki). */
  wyklucz: (b: Building) => boolean = () => false;
  /** Zapadła decyzja i jakiś budynek jest zajęty: przemaluj jego okolicę (mogła być namalowana wcześniej). */
  onNowy: (b: Building) => void = () => {};

  constructor(private map: CityMap) {}

  /** Budynki z miejscem gry (sklep, szkoła, szpital…): nigdy zajęte – usługi muszą działać, zakazane miejsca odpadają. */
  private zMiejscem(b: Building) {
    const pl = this.map.places;
    if (!this.miejsca || this.miejscaIle !== pl.length) {
      this.miejsca = new Set();
      for (const p of pl) if (p.building) this.miejsca.add(p.building);
      this.miejscaIle = pl.length;
    }
    return this.miejsca.has(b);
  }

  /** Drzwi zakazanych miejsc (szpital, szkoła…) z promieniem ich terenu; liczone od nowa, gdy przybędzie miejsc. */
  private zakazane: { x: number; y: number; r: number }[] = [];
  private zakazaneIle = -1;
  private wZakazanym(x: number, y: number) {
    const pl = this.map.places;
    if (this.zakazaneIle !== pl.length) {
      this.zakazane = [];
      for (const p of pl) { const m = PRZEJETE.zakazaneWokol[p.kind]; if (m) this.zakazane.push({ x: p.door.x, y: p.door.y, r: m * PX_PER_M }); }
      this.zakazaneIle = pl.length;
    }
    return this.zakazane.some((z) => Math.abs(z.x - x) < z.r && Math.abs(z.y - y) < z.r && Math.hypot(z.x - x, z.y - y) < z.r);
  }

  private kandydat(b: Building) {
    if (b.open || b.brama) return false;
    const m2 = pole(b.rings[0]) / (PX_PER_M * PX_PER_M);
    if (m2 < PRZEJETE.minM2 || m2 > PRZEJETE.maksM2) return false;
    if (this.zMiejscem(b) || this.wyklucz(b)) return false;
    if (b.name && PRZEJETE.zakazanaNazwa.test(b.name)) return false;
    const sx = (b.x0 + b.x1) / 2, sy = (b.y0 + b.y1) / 2;
    return !this.wZakazanym(sx, sy) && !punktPamieci(this.map, sx, sy);
  }

  private ramka(cx: number, cy: number) {
    const k = this.kratka;
    return { x0: cx * k, y0: cy * k, x1: (cx + 1) * k, y1: (cy + 1) * k };
  }

  /** Kandydaci kratki (środek budynku w kratce) albo null, gdy jej kafelki jeszcze nie dojechały. */
  private kandydaci(q: Kratka, i = 0, j = 0): Building[] | null {
    // Sąsiad w siatce właściciela kratki, nawet gdy leży już za linią sektora: ta sama „waga okolicy” z każdej mapy.
    const cx = q.cx + i, cy = q.cy + j, kl = kluczKratki(this.map, { id: q.id, kx: q.kx + i, ky: q.ky + j });
    const z = this.kandydaciKratki.get(kl);
    if (z) return z.lista;
    const box = this.ramka(cx, cy);
    if (!this.map.ready(box)) return null;
    const out: Building[] = [];
    for (const b of this.map.query(box).buildings) {
      const sx = (b.x0 + b.x1) / 2, sy = (b.y0 + b.y1) / 2;
      if (sx < box.x0 || sx >= box.x1 || sy < box.y0 || sy >= box.y1) continue;
      if (this.kandydat(b)) out.push(b);
    }
    out.sort((a, b) => a.id - b.id);
    this.kandydaciKratki.set(kl, { box, lista: out });
    return out;
  }

  private decyzja(q: Kratka): Decyzja | null {
    const { cx, cy } = q, kl = kluczKratki(this.map, q);
    const d = this.decyzje.get(kl);
    if (d) return d;
    if (!dzien) return null;
    const wlasne = this.kandydaci(q);
    if (!wlasne) return null;
    // „Waga” okolicy: wszyscy kandydaci w 3×3 kratkach. Szansa kratki = c × (jej kandydaci / okolica): każde miasteczko
    // dostaje razem ok. jednego zajętego, duże miasto ok. jednego na każde 3×3 km zabudowy – Lublin kilkanaście.
    let okolica = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = i || j ? this.kandydaci(q, i, j) : wlasne;
      if (!c) return null; // sąsiad niegotowy: zdecydujemy, gdy dojedzie
      okolica += c.length;
    }
    const brzeg = PRZEJETE.odBrzeguM * PX_PER_M, box = this.ramka(cx, cy);
    const wSrodku = wlasne.filter((b) => {
      const sx = (b.x0 + b.x1) / 2, sy = (b.y0 + b.y1) / 2;
      return sx > box.x0 + brzeg && sx < box.x1 - brzeg && sy > box.y0 + brzeg && sy < box.y1 - brzeg;
    });
    const szansa = okolica >= PRZEJETE.okolicaOd && wlasne.length >= PRZEJETE.kratkaOd ? Math.min(PRZEJETE.maks, (PRZEJETE.K * wlasne.length * (okolica < PRZEJETE.miasteczkoDo ? PRZEJETE.miasteczko : 1)) / okolica) : 0;
    const ziarno = `${q.id}|${dzien}|${q.kx},${q.ky}`;
    let wynik: Decyzja = { b: null };
    if (wSrodku.length && hashStr(ziarno) < szansa) {
      let best = wSrodku[0], bh = 2;
      for (const b of wSrodku) { const h = hashStr(`${ziarno}|${b.id}`); if (h < bh) { bh = h; best = b; } }
      const lista = Object.entries(FRAKCJE) as [Frakcja, typeof FRAKCJE[Frakcja]][];
      let suma = 0; for (const [, f] of lista) suma += f.waga;
      let r = hashStr(`${ziarno}|frakcja`) * suma, frakcja = lista[0][0];
      for (const [k, f] of lista) { if (r < f.waga) { frakcja = k; break; } r -= f.waga; }
      wynik = { b: best, frakcja };
    }
    this.decyzje.set(kl, wynik);
    // Kawałki pod budynkiem mogły być już namalowane po zwykłemu (decyzja zapada przy pierwszym pytaniu): przemaluj.
    if (wynik.b) { const b = wynik.b; queueMicrotask(() => this.onNowy(b)); }
    return wynik;
  }

  /** Kto zajął ten budynek dziś (undefined = nikt albo jeszcze nie wiadomo). */
  frakcja(b: Building): Frakcja | undefined {
    if (this.map.loch) return undefined;
    const q = kratkaW(this.map, this.kratka, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
    const d = this.decyzja(q);
    if (!d) { this.czekaja.set(kluczKratki(this.map, q), q); return undefined; }
    return d.b?.id === b.id ? d.frakcja : undefined;
  }

  /** Kratki, o które pytano, zanim dojechały kafelki: po każdym nowym kafelku próbujemy jeszcze raz. */
  private czekaja = new Map<string, Kratka>();
  /** Nowy kafelek mapy: kandydaci jego okolicy od nowa (mogli dojść), czekające kratki rozstrzygnięte, jeśli się da. */
  poKafelku(box: { x0: number; y0: number; x1: number; y1: number }) {
    for (const [kl, { box: b }] of this.kandydaciKratki)
      if (b.x0 <= box.x1 && b.x1 >= box.x0 && b.y0 <= box.y1 && b.y1 >= box.y0) this.kandydaciKratki.delete(kl);
    for (const [kl, q] of [...this.czekaja]) {
      const d = this.decyzja(q);
      if (!d) continue;
      this.czekaja.delete(kl);
    }
  }

  /** Teren daleko z tyłu oddany (CityMap.zwolnij): kandydaci trzymali jego budynki, a decyzje i tak zostają. */
  poZwolnieniu(daleko: (b: { x0: number; y0: number; x1: number; y1: number }) => boolean) {
    for (const [kl, { box }] of this.kandydaciKratki) if (daleko(box)) this.kandydaciKratki.delete(kl);
  }

  /** Zajęte budynki w kratkach, które już rozstrzygnięto (testy, mapa, przyszłe wieści w Kurierze). */
  lista() {
    const out: { b: Building; frakcja: Frakcja }[] = [];
    for (const d of this.decyzje.values()) if (d.b && d.frakcja) out.push({ b: d.b, frakcja: d.frakcja });
    return out;
  }

  /** Rozstrzyga wszystkie kratki w ramce (testy, liczenie ile zajętych na mapie). */
  policz(box: { x0: number; y0: number; x1: number; y1: number }) {
    for (const q of kratki(this.map, this.kratka, box.x0, box.y0, box.x1, box.y1)) this.decyzja(q);
    return this.lista();
  }
}
