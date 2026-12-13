// ============================================================================
//  Planer scenek (atlas, etap 1) – czysty, bez Phasera (test „minuty do akcji”
//  w Node używa dokładnie tego samego kodu co gra).
//
//  Kratka SCENKI.kratkaM, ziarno = mapa + kratka + wersja planu (bez nonce'u
//  logowania): to samo wejście w tym samym miejscu dla każdej postaci. Kandydaci
//  = punkty na przechodnich drogach (bez dróg tranzytowych); z każdego punktu
//  szukamy rekwizytu obok drogi zgodnie z geometrią scenki (ściana budynku,
//  skraj lasu, pole…), z wolnym dojściem od drogi i z miejscem na grupę.
// ============================================================================

import { PX_PER_M, ROAD_KINDS, distToPolyline, type CityMap, type Line } from '../map/CityMap';
import { punktPamieci } from '../content/miejscaPamieci';
import { OPISY_SCENEK, SCENKI, type OpisScenki } from '../content/scenki';
import { doTraktu, profilMiejsca, wZakazanym, type ProfilMiejsca } from '../miejsca/profil';
import type { RodzajWroga } from '../content/fabula';
import { rng } from '../rng';

const M = PX_PER_M;

export interface Scenka {
  id: string;
  typ: string;
  /** Rekwizyt (finał). */
  x: number;
  y: number;
  /** Punkt na drodze, przy którym zaczyna się trop. */
  droga: { x: number; y: number };
  /** Tropy z innych pobliskich dróg (każdy też budzi podpowiedź). */
  tropy: { x: number; y: number }[];
  slady: { x: number; y: number; a: number }[];
  czlonkowie: { x: number; y: number; kind: RodzajWroga }[];
  elita: { x: number; y: number; kind: RodzajWroga };
  profil: ProfilMiejsca;
}

export function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Punkty co `krok` px na liniach, tylko wewnątrz ramki. */
function probki(lines: Line[], box: { x0: number; y0: number; x1: number; y1: number }, krok: number) {
  const out: { x: number; y: number; dx: number; dy: number; l: Line }[] = [];
  for (const l of lines) {
    let reszta = 0;
    for (let i = 0; i + 3 < l.pts.length; i += 2) {
      const ax = l.pts[i], ay = l.pts[i + 1], bx = l.pts[i + 2], by = l.pts[i + 3];
      const L = Math.hypot(bx - ax, by - ay);
      if (!L) continue;
      const ux = (bx - ax) / L, uy = (by - ay) / L;
      for (let s = reszta; s < L; s += krok) {
        const x = ax + ux * s, y = ay + uy * s;
        if (x >= box.x0 && x < box.x1 && y >= box.y0 && y < box.y1) out.push({ x, y, dx: ux, dy: uy, l });
      }
      reszta = (reszta - L) % krok;
      if (reszta < 0) reszta += krok;
    }
  }
  return out;
}

export class PlanerScenek {
  private cache = new Map<string, Scenka | null>();
  /** Dlaczego kratka nie ma scenki (dla raportu testu „minuty do akcji”). */
  readonly powody = new Map<string, string>();
  readonly komorka = SCENKI.kratkaM * M;

  constructor(
    private city: CityMap,
    /** Punkty do omijania (dom bohatera, drzwi ważnych miejsc, wejścia lochów…): true = za blisko. */
    private omijaj: (x: number, y: number) => boolean = () => false,
  ) {}

  zaplanowane(cx: number, cy: number) { return this.cache.has(`${cx},${cy}`); }
  /** Scenka kratki (raz zaplanowana zostaje). Wymaga wczytanych kafli wokół kratki. */
  kratka(cx: number, cy: number): Scenka | null {
    const k = `${cx},${cy}`;
    if (this.cache.has(k)) return this.cache.get(k)!;
    const s = this.planuj(cx, cy);
    this.cache.set(k, s);
    return s;
  }
  /** Wszystkie scenki w ramce (px). */
  w(box: { x0: number; y0: number; x1: number; y1: number }) {
    const K = this.komorka, out: Scenka[] = [];
    for (let cx = Math.floor(box.x0 / K); cx <= Math.floor(box.x1 / K); cx++)
      for (let cy = Math.floor(box.y0 / K); cy <= Math.floor(box.y1 / K); cy++) {
        const s = this.kratka(cx, cy);
        if (s) out.push(s);
      }
    return out;
  }

  private naDrodze(x: number, y: number, zapas: number) {
    const r = 20 * M;
    return this.city.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).lines
      .some((l) => ROAD_KINDS.has(l.kind) && distToPolyline(l.pts, x, y) < l.width / 2 + zapas);
  }

  /** Wolne przejście w linii prostej (próbki co 2 px). */
  private przejscie(ax: number, ay: number, bx: number, by: number) {
    const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 2);
    for (let i = 1; i < n; i++) if (this.city.isBlocked(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
    return true;
  }

  private rodzajeWokol(x: number, y: number, r: number) {
    const s = new Set(this.city.areaKindsAt(x, y));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      for (const k of this.city.areaKindsAt(x + Math.cos(a) * r, y + Math.sin(a) * r)) s.add(k);
    }
    return s;
  }

  /** Czy miejsce rekwizytu pasuje do geometrii scenki. */
  private pasuje(o: OpisScenki, x: number, y: number) {
    const c = this.city;
    if (c.areaKindsAt(x, y).some((k) => k === 'water' || k === 'cemetery' || k === 'pitch' || k === 'playground' || k === 'platform')) return false;
    switch (o.geometria) {
      case 'przy_budynku': return c.buildingWithin(x, y, 9 * M) && !c.buildingWithin(x, y, 2.5 * M);
      case 'ulica': return !c.buildingWithin(x, y, 2.5 * M);
      case 'utwardzone': return !c.buildingWithin(x, y, 2.5 * M) && c.surfaceAt(x, y) === 'asfalt';
      case 'przy_polu': { const k = this.rodzajeWokol(x, y, 8 * M); return k.has('farmland') && !k.has('forest'); }
      case 'przy_drzewach': { const k = this.rodzajeWokol(x, y, 10 * M); return k.has('allotments') || k.has('farmland') || k.has('forest') || k.has('scrub') || k.has('park'); }
      case 'skraj_lasu': { const k = this.rodzajeWokol(x, y, 10 * M); return k.has('forest') || k.has('scrub'); }
      case 'zagroda': return !c.buildingWithin(x, y, 3 * M) && c.buildingWithin(x, y, 40 * M);
    }
  }

  private dozwolone(o: OpisScenki, p: ProfilMiejsca) {
    if (!o.zabudowa.includes(p.zabudowa)) return false;
    switch (o.geometria) {
      case 'przy_budynku': return p.blisko.budynek;
      case 'przy_polu': return p.blisko.pole;
      case 'przy_drzewach': return p.blisko.dzialki || p.blisko.pole || p.blisko.las || p.blisko.park;
      case 'skraj_lasu': return p.blisko.las;
      case 'zagroda': return p.blisko.budynek;
      default: return true;
    }
  }

  /** Luka: co najwyżej jedna z czterech kratek obok (góra/dół/boki) wygrała pierwszy rzut przy tej samej szansie. */
  private luka(cx: number, cy: number, szansa: number) {
    let wygrane = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (rng(hashSeed(`${this.city.id}:scenka:v${SCENKI.wersja}:${cx + dx},${cy + dy}`))() <= szansa) wygrane++;
    }
    return wygrane <= 1;
  }

  private planuj(cx: number, cy: number): Scenka | null {
    const c = this.city, S = SCENKI, K = this.komorka;
    const box = { x0: cx * K, y0: cy * K, x1: (cx + 1) * K, y1: (cy + 1) * K };
    const key = `${cx},${cy}`, nic = (p: string) => { this.powody.set(key, p); return null; };
    if (punktPamieci(c, (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2)) return nic('miejsce pamięci');
    const r = rng(hashSeed(`${c.id}:scenka:v${S.wersja}:${cx},${cy}`));
    const linie = [...c.query(box).lines].filter((l) => S.drogi.includes(l.kind) && !l.bridge).sort((a, b) => a.id - b.id);
    const pk = probki(linie, box, S.probkaM * M);
    if (!pk.length) return nic('brak przechodniej drogi');
    const rzut = r();
    // Tasowanie (stałe ziarno), potem do 28 prób.
    for (let i = pk.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pk[i], pk[j]] = [pk[j], pk[i]]; }
    const typy = Object.keys(OPISY_SCENEK);
    let szansaSprawdzona = false;
    for (const p of pk.slice(0, 28)) {
      const prof = profilMiejsca(c, p.x, p.y);
      if (prof.zakazane || prof.doTraktuM < S.odTraktuM * 0.6) continue;
      if (!szansaSprawdzona) {
        szansaSprawdzona = true;
        // Łatanie luk (atlas s. 15, krok 3): kratka, która przegrała losowanie, i tak dostaje scenkę, gdy co najwyżej
        // jedna z czterech sąsiednich wygrała swoje losowanie (pierwszy rzut ich stałych ziaren – bez planowania).
        if (rzut > S.szansa[prof.zabudowa] && !this.luka(cx, cy, S.szansa[prof.zabudowa])) return nic('losowanie (pusta kratka)');
      }
      const ok = typy.filter((t) => this.dozwolone(OPISY_SCENEK[t], prof));
      if (!ok.length) continue;
      // Różnorodność: w sąsiednich kratkach promowany jest inny typ (stała reguła po współrzędnych).
      const prom = ok[Math.abs(cx * 7 + cy * 13) % ok.length];
      const wagi = ok.map((t) => OPISY_SCENEK[t].waga * (t === prom ? 2.2 : 1));
      let u = r() * wagi.reduce((a, b) => a + b, 0), typ = ok[0];
      for (let i = 0; i < ok.length; i++) if ((u -= wagi[i]) < 0) { typ = ok[i]; break; }
      const s = this.ustaw(cx, cy, typ, p, prof, r);
      if (s) return s;
    }
    return nic(szansaSprawdzona ? 'brak miejsca na rekwizyt i grupę' : 'tylko przy trakcie lub w zakazanym miejscu');
  }

  private ustaw(cx: number, cy: number, typ: string, p: { x: number; y: number; dx: number; dy: number }, prof: ProfilMiejsca, r: () => number): Scenka | null {
    const c = this.city, S = SCENKI, o = OPISY_SCENEK[typ];
    const strona = r() < 0.5 ? 1 : -1;
    for (let t = 0; t < 18; t++) {
      const sgn = t % 2 ? -strona : strona;
      const d = (S.odDrogiM[0] + r() * (S.odDrogiM[1] - S.odDrogiM[0])) * M;
      const jit = (r() - 0.5) * 0.9;
      // Prostopadle do drogi, z lekkim odchyleniem.
      const nx = -p.dy * sgn, ny = p.dx * sgn;
      const ax = nx * Math.cos(jit) - ny * Math.sin(jit), ay = nx * Math.sin(jit) + ny * Math.cos(jit);
      const x = p.x + ax * d, y = p.y + ay * d;
      if (!c.isFree(x, y, 6, 6) || this.naDrodze(x, y, 4 * M)) continue;
      if (doTraktu(c, x, y, S.odTraktuM * 1.5 * M) < S.odTraktuM * M) continue;
      if (wZakazanym(c, x, y) || punktPamieci(c, x, y) || this.omijaj(x, y)) continue;
      if (!this.pasuje(o, x, y)) continue;
      if (!this.przejscie(p.x, p.y, x, y)) continue;
      // Grupa: elitka przy rekwizycie, reszta w pierścieniu wokół – każde miejsce wolne i dostępne od rekwizytu.
      const ile = o.grupa.ile[0] + Math.floor(r() * (o.grupa.ile[1] - o.grupa.ile[0] + 1));
      const miejsca: { x: number; y: number }[] = [];
      for (let k = 0; k < ile * 10 && miejsca.length < ile + 1; k++) {
        const a = r() * Math.PI * 2;
        const dd = (miejsca.length === 0 ? 3 + r() * 2 : S.grupaM[0] + r() * (S.grupaM[1] - S.grupaM[0])) * M;
        const qx = x + Math.cos(a) * dd, qy = y + Math.sin(a) * dd;
        if (!c.isFree(qx, qy, 4, 4) || this.naDrodze(qx, qy, 1.5 * M) || wZakazanym(c, qx, qy) || !this.przejscie(x, y, qx, qy)) continue;
        if (miejsca.some((m) => Math.hypot(m.x - qx, m.y - qy) < 3 * M)) continue;
        miejsca.push({ x: qx, y: qy });
      }
      if (miejsca.length < Math.min(ile, o.grupa.ile[0]) + 1) continue;
      const [el, ...reszta] = miejsca;
      const slady: Scenka['slady'] = [];
      const a = Math.atan2(y - p.y, x - p.x);
      for (let i = 0; i < S.sladow; i++) {
        const f = (i + 0.6) / (S.sladow + 0.6);
        slady.push({ x: p.x + (x - p.x) * f + (r() - 0.5) * 3, y: p.y + (y - p.y) * f + (r() - 0.5) * 3, a });
      }
      // Tropy z innych dróg: najbliższy punkt każdej innej przechodniej linii w zasięgu, z wolnym dojściem.
      const tropy: { x: number; y: number }[] = [];
      const R = S.inneDrogiM * M;
      const inne = [...c.query({ x0: x - R, y0: y - R, x1: x + R, y1: y + R }).lines]
        .filter((l) => S.drogi.includes(l.kind) && !l.bridge).sort((a, b) => a.id - b.id);
      for (const l of inne) {
        if (tropy.length >= S.innychTropow) break;
        const q = najblizszy(l, x, y);
        if (Math.hypot(q.x - x, q.y - y) > R || Math.hypot(q.x - p.x, q.y - p.y) < 40 * M || tropy.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < 40 * M)) continue;
        if (doTraktu(c, q.x, q.y, S.odTraktuM * M) < S.odTraktuM * 0.5 * M || !this.przejscie(q.x, q.y, x, y)) continue;
        tropy.push(q);
        const aa = Math.atan2(y - q.y, x - q.x);
        for (let i = 0; i < 2; i++) { const f = (i + 0.5) / 4; slady.push({ x: q.x + (x - q.x) * f, y: q.y + (y - q.y) * f, a: aa }); }
      }
      return {
        id: `${c.id}:scenka:v${S.wersja}:${cx},${cy}`, typ, x, y, droga: { x: p.x, y: p.y }, tropy, slady, profil: prof,
        elita: { ...el, kind: o.elita }, czlonkowie: reszta.map((q) => ({ ...q, kind: o.grupa.kind })),
      };
    }
    return null;
  }
}

function najblizszy(l: Line, x: number, y: number) {
  let best = { x: l.pts[0], y: l.pts[1] }, bd = Infinity;
  for (let i = 0; i + 3 < l.pts.length; i += 2) {
    const ax = l.pts[i], ay = l.pts[i + 1], dx = l.pts[i + 2] - ax, dy = l.pts[i + 3] - ay, L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
    const qx = ax + dx * t, qy = ay + dy * t, d = Math.hypot(qx - x, qy - y);
    if (d < bd) { bd = d; best = { x: qx, y: qy }; }
  }
  return best;
}
