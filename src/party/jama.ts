// Wspólne podziemie drużyny (fale III–V): co klient mówi serwerowi o poziomie, na którym stoi.
// Serwer porusza wrogami, więc dostaje plan podłogi. Bez niego przechodziliby przez skałę.
import type { CityMap } from '../map/CityMap';
import type { GatunekGrupy } from '../balans/grupy/dane';

/** Zejście z ulicy razem z drużyną: grupa, za którą idziemy, i jej rodzina. */
export type Zejscie = { klucz: string; gatunek: GatunekGrupy };
export type PlanPoziomu = { map: string; w: number; h: number; lat: number; lon: number; dlat: number; dlon: number; bits: string };

/** Podłoga wierszami, po 4 kratki na znak szesnastkowy, dopełnione zerami na końcu. */
export function planPoziomu(city: CityMap): PlanPoziomu {
  const p = city.loch!, a = city.toLatLon(0, 0), b = city.toLatLon(p.T, p.T);
  let bits = '';
  for (let i = 0; i < p.w * p.h; i += 4) {
    let n = 0;
    for (let k = 0; k < 4; k++) n = n * 2 + (p.siatka[i + k] === 1 && i + k < p.w * p.h ? 1 : 0);
    bits += n.toString(16);
  }
  return { map: city.id, w: p.w, h: p.h, lat: a.lat, lon: a.lon, dlat: a.lat - b.lat, dlon: b.lon - a.lon, bits };
}
