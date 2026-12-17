// Teren planera fortów z prawdziwej mapy (CityMap) – wspólny dla gry (scenes/Forty.ts) i testu Node
// (scripts/tests/forty-plan.ts), więc test sprawdza dokładnie to, co widzi gracz. Bez Phasera.
import { PX_PER_M, type Building, type CityMap } from '../map/CityMap';
import { PRZEJETE } from '../content/przejete';
import { punktPamieci } from '../content/miejscaPamieci';
import type { BudynekFortu, RolaBudynku, TerenFortu } from './plan';

const WODA = new Set(['water', 'wetland']);
const pole = (r: number[]) => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += (r[j] - r[i]) * (r[j + 1] + r[i + 1]) / 2; return Math.abs(a); };

export function terenFortu(city: CityMap, wyklucz: (b: Building) => boolean = () => false): TerenFortu {
  const M = PX_PER_M;
  // Miejsca gry (sklep, szkoła…): budynek z usługą nie trafia do fortu, świątynia jest neutralna.
  const zMiejscem = new Map<Building, string>();
  let ileMiejsc = -1;
  const miejsca = () => {
    if (ileMiejsc === city.places.length) return;
    zMiejscem.clear();
    for (const p of city.places) if (p.building) zMiejscem.set(p.building, p.kind);
    ileMiejsc = city.places.length;
  };
  const zakazaneDrzwi = () => city.places.filter((p) => PRZEJETE.zakazaneWokol[p.kind] && p.kind !== 'church').map((p) => ({ x: p.door.x, y: p.door.y, r: PRZEJETE.zakazaneWokol[p.kind] * M }));
  let drzwi: { x: number; y: number; r: number }[] = [], drzwiIle = -1;
  const wZakazanym = (x: number, y: number) => {
    if (drzwiIle !== city.places.length) { drzwi = zakazaneDrzwi(); drzwiIle = city.places.length; }
    return drzwi.some((z) => Math.abs(z.x - x) < z.r && Math.abs(z.y - y) < z.r && Math.hypot(z.x - x, z.y - y) < z.r);
  };
  const rola = (b: Building, m2: number): RolaBudynku => {
    const k = zMiejscem.get(b);
    if (k === 'church') return 'swiatynia';
    if (k) return 'usluga';
    if (wyklucz(b)) return 'usluga';
    if (b.name && PRZEJETE.zakazanaNazwa.test(b.name)) return /kości|kosciol|cerk|kaplic|klasztor|synagog|meczet|church|chapel|monaster|mosque/i.test(b.name) ? 'swiatynia' : 'zakazany';
    const sx = (b.x0 + b.x1) / 2, sy = (b.y0 + b.y1) / 2;
    if (wZakazanym(sx, sy) || punktPamieci(city, sx, sy)) return 'zakazany';
    return m2 < 50 ? 'szopa' : 'dom';
  };
  const cache = new WeakMap<Building, BudynekFortu>();
  const pola = new WeakMap<Building, number>();
  return {
    budynki(r) {
      miejsca();
      const out: BudynekFortu[] = [];
      for (const b of city.buildingsIn(r)) {
        if (b.open || !b.rings.length) continue;
        let q = cache.get(b);
        if (!q) {
          const ring = b.rings[0];
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (let i = 0; i < ring.length; i += 2) { x0 = Math.min(x0, ring[i]); y0 = Math.min(y0, ring[i + 1]); x1 = Math.max(x1, ring[i]); y1 = Math.max(y1, ring[i + 1]); }
          const m2 = pole(ring) / (M * M);
          q = { id: b.id, rings: b.rings, x0, y0, x1, y1, m2, rola: rola(b, m2), drzwi: b.door };
          cache.set(b, q);
        }
        out.push(q);
      }
      return out.sort((a, b) => a.id - b.id);
    },
    linie(r) {
      return city.query(r).lines.filter((l) => !l.bridge).map((l) => ({ kind: l.kind, pts: l.pts, width: l.width })).sort((a, b) => a.pts[0] - b.pts[0] || a.pts[1] - b.pts[1]);
    },
    woda(x, y) {
      return city.areaOfKindAt(x, y, WODA);
    },
    ileBudynkow(x, y, r) {
      let n = 0;
      for (const b of city.buildingsIn({ x0: x - r, y0: y - r, x1: x + r, y1: y + r })) if (Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) < r) n++;
      return n;
    },
    // Zachowaj kolejność sumowania z CityMap.query przy progach powierzchni.
    udzial(x, y, r) {
      let a = 0;
      for (const b of city.buildingsIn({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }).sort((a, b) => a.id - b.id)) {
        if (b.open || !b.rings.length || Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) >= r) continue;
        let m = pola.get(b);
        if (m === undefined) pola.set(b, (m = pole(b.rings[0]) / (M * M)));
        a += m;
      }
      return (100 * a) / (Math.PI * (r / M) ** 2);
    },
    latLon(x, y) {
      return city.toLatLon(x, y);
    },
    zakazane(x, y) {
      return wZakazanym(x, y) || !!punktPamieci(city, x, y);
    },
  };
}
