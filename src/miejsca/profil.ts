// ============================================================================
//  PROFIL MIEJSCA (atlas łowisk, etap 1; właściciel 13.12.2026) – jedno wspólne
//  rozpoznanie „co to za miejsce” dla scenek, a w dalszych etapach dla bestiariusza,
//  łowisk dziczy, legend i fortów. Bez Phasera: działa też w testach w Node.
//
//  Biom bierzemy z tego, co gra RYSUJE (rodzaje obszarów pod podłożem 09 i udział
//  zabudowy – CityMap.zabudowa), nie z surowych tagów OSM: przy ubogich danych
//  rysowany grunt i tak jest jedynym, co gracz widzi.
// ============================================================================

import { PX_PER_M, distToPolyline, type CityMap } from '../map/CityMap';
import { punktPamieci } from '../content/miejscaPamieci';
import { PRZEJETE } from '../content/przejete';
import { PROFIL } from '../content/scenki';

/** Gdzie jesteśmy w skali zabudowy. */
export type Zabudowa = 'miasto' | 'wies' | 'dzicz';
/** Czym jest grunt pod nogami (rysowany). */
export type Grunt = 'bruk' | 'trawa' | 'pole' | 'las' | 'zarosla' | 'mokradlo' | 'park' | 'woda' | 'piasek' | 'cmentarz' | 'dzialki';

export interface ProfilMiejsca {
  zabudowa: Zabudowa;
  /** CityMap.zabudowa 0..1 (udział budynków w kwadracie 200 m). */
  gestosc: number;
  grunt: Grunt;
  /** Co jest w okolicy (promień PROFIL.okolicaM): przydaje się do wyboru scenki. */
  blisko: { las: boolean; pole: boolean; woda: boolean; budynek: boolean; dzialki: boolean; park: boolean };
  /** Miejsce wykluczone z wszelkich stworów: miejsce pamięci albo teren szpitala/szkoły/policji/świątyni. */
  zakazane: boolean;
  /** Odległość (m) do najbliższej drogi tranzytowej (major) lub toru – pas neutralny. */
  doTraktuM: number;
}

const GRUNT: [string, Grunt][] = [
  ['water', 'woda'], ['cemetery', 'cmentarz'], ['allotments', 'dzialki'], ['park', 'park'], ['wetland', 'mokradlo'],
  ['forest', 'las'], ['scrub', 'zarosla'], ['farmland', 'pole'], ['sand', 'piasek'], ['bare', 'piasek'], ['grass', 'trawa'],
];

/** Drzwi zakazanych miejsc (jak w przejete.ts), liczone od nowa, gdy przybędzie miejsc. */
const zakazaneCache = new WeakMap<CityMap, { n: number; z: { x: number; y: number; r: number }[] }>();
export function wZakazanym(city: CityMap, x: number, y: number) {
  let c = zakazaneCache.get(city);
  if (!c || c.n !== city.places.length) {
    const z: { x: number; y: number; r: number }[] = [];
    for (const p of city.places) { const m = PRZEJETE.zakazaneWokol[p.kind]; if (m) z.push({ x: p.door.x, y: p.door.y, r: m * PX_PER_M }); }
    c = { n: city.places.length, z };
    zakazaneCache.set(city, c);
  }
  return c.z.some((q) => Math.abs(q.x - x) < q.r && Math.abs(q.y - y) < q.r && Math.hypot(q.x - x, q.y - y) < q.r);
}

/** Odległość (px) do najbliższej linii tranzytowej (droga 'major', tor kolejowy/tramwajowy) w promieniu r px. */
export function doTraktu(city: CityMap, x: number, y: number, r: number) {
  let best = Infinity;
  for (const l of city.query({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).lines) {
    if (!PROFIL.trakty.includes(l.kind)) continue;
    const d = distToPolyline(l.pts, x, y) - l.width / 2;
    if (d < best) best = d;
  }
  return best;
}

export function gruntW(city: CityMap, x: number, y: number): Grunt {
  const k = city.areaKindsAt(x, y);
  for (const [a, g] of GRUNT) if (k.includes(a)) return g;
  return city.surfaceAt(x, y) === 'trawa' ? 'trawa' : 'bruk';
}

export function profilMiejsca(city: CityMap, x: number, y: number): ProfilMiejsca {
  const P = PROFIL, M = PX_PER_M;
  const gestosc = city.zabudowa(x, y);
  const zabudowa: Zabudowa = gestosc >= P.miastoOd ? 'miasto' : gestosc >= P.wiesOd ? 'wies' : 'dzicz';
  const blisko = { las: false, pole: false, woda: false, budynek: false, dzialki: false, park: false };
  const R = P.okolicaM * M;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    for (const f of [0.5, 1]) {
      const k = city.areaKindsAt(x + Math.cos(a) * R * f, y + Math.sin(a) * R * f);
      if (k.includes('forest') || k.includes('scrub')) blisko.las = true;
      if (k.includes('farmland')) blisko.pole = true;
      if (k.includes('water') || k.includes('wetland')) blisko.woda = true;
      if (k.includes('allotments')) blisko.dzialki = true;
      if (k.includes('park')) blisko.park = true;
    }
  }
  blisko.budynek = !!city.buildingWithin(x, y, R);
  const zakazane = !!punktPamieci(city, x, y) || wZakazanym(city, x, y);
  const dt = doTraktu(city, x, y, P.traktSzukajM * M);
  return { zabudowa, gestosc, grunt: gruntW(city, x, y), blisko, zakazane, doTraktuM: dt / M };
}
