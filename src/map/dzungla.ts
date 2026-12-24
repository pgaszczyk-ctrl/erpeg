// ============================================================================
//  DŻUNGLA Z MAPY SATELITARNEJ (zgłoszenie z Wenezueli, 24.12.2026: „a tak to szarawo, a to niby dżungla”)
//
//  W tropikach OpenStreetMap często nie ma narysowanego lasu, a całe płaskowyże bywają jednym obszarem „goła skała”
//  (Auyán-tepui przy Salto Ángel). Gra rysowała tam łąkę albo szary kamień. Mapa świata ma w małych przybliżeniach
//  (do 7) warstwę `landcover` ze zdjęć satelitarnych, z dokładnością ok. 80 m. W strefie międzyzwrotnikowej:
//   • tam, gdzie satelita widzi las, a kafelek nie jest zabudowany, POD wszystkim innym leży las,
//   • wielki obszar skał, który satelita widzi jako las, to też las (właściciel, 24.12.2026: płaskowyż ma być gęstą dżunglą). Małe skały zostają.
//  Dokładniejsze dane OSM (woda, pola, piaski, wsie) zawsze przykrywają tę warstwę. Poza tropikami nic się nie zmienia.
//
//  CAŁY ŚWIAT (właściciel, 24.12.2026: „chciałbym taką zasadę dla całego świata… najpierw satelita, potem osm”): kolejność
//  warstw w world.ts to 1) podkład kratki 0,1° (map/flora.ts, WorldCover), 2) kształty z `landcover` – las, zarośla, goła
//  ziemia, śnieg, trawa, 3) konkrety z OSM. Granica parku czy rezerwatu niczego nie maluje, a duży niezabudowany `park`
//  (parki narodowe) też nie. Jak to wygląda (gatunki, mech, trawa, kolor ziemi), mówi region przyrodniczy: content/flora.ts.
//  Bez Phasera i DOM. Test: node scripts/tests/dzungla.mjs
// ============================================================================
import type { VectorTile } from '@mapbox/vector-tile';

export const DZUNGLA = {
  /** Szerokość geograficzna zwrotników. */
  zwrotnik: 23.5,
  /** Najgłębsze przybliżenie z warstwą `landcover`. */
  zoom: 7,
  /** Więcej budynków w kafelku (ok. 1,2 km) = wieś albo miasto: tam nie dosadzamy lasu. */
  maksBudynkow: 20,
  /** Skała mniejsza niż ta część kafelka i niesięgająca jego brzegu zostaje skałą: satelita mógł jej nie zobaczyć. */
  malaSkala: 0.1,
  /** `park` OSM większy niż ta część niezabudowanego kafelka to park narodowy albo krajobrazowy, nie miejski trawnik. */
  duzyPark: 0.3,
};

type Punkt = [number, number];
/** Pierścienie lasu w jednostkach kafelka (0…1) kafelka mapy świata. */
export type Las = Punkt[][];

/** Przycina pierścień do kwadratu 0…1 (Sutherland–Hodgman). */
function przytnij(r: Punkt[]): Punkt[] {
  for (const [os, znak, granica] of [[0, 1, 0], [0, -1, -1], [1, 1, 0], [1, -1, -1]] as const) {
    const w = (p: Punkt) => p[os] * znak - granica;
    const out: Punkt[] = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[(i + r.length - 1) % r.length], b = r[i], da = w(a), db = w(b);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db), p: Punkt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        p[os] = granica * znak; // dokładnie na brzegu, żeby sąsiednie kafelki się stykały
        out.push(p);
      }
      if (db >= 0) out.push(b);
    }
    r = out;
    if (r.length < 3) return [];
  }
  return r;
}

/** Las widziany z satelity w kafelku (z, tx, ty); `kafel` = kafelek przybliżenia DZUNGLA.zoom, w którym on leży. */
export const lasZSatelity = (kafel: VectorTile | null, z: number, tx: number, ty: number): Las => pokrycieZSatelity(kafel, z, tx, ty, 'forest');
/** Dowolny rodzaj pokrycia: forest, scrub, grassland, barren, farmland, glacier, urban_area. */
export function pokrycieZSatelity(kafel: VectorTile | null, z: number, tx: number, ty: number, rodzaj: string): Las {
  const l = kafel?.layers.landcover, k = 2 ** (z - DZUNGLA.zoom);
  if (!l) return [];
  const ox = tx % k, oy = ty % k, out: Las = [];
  for (let i = 0; i < l.length; i++) {
    const f = l.feature(i);
    if (f.type !== 3 || f.properties.kind !== rodzaj) continue;
    const s = k / l.extent;
    for (const r of f.loadGeometry()) {
      const p = r.map((q): Punkt => [q.x * s - ox, q.y * s - oy]);
      if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
      const c = przytnij(p);
      if (c.length) out.push(c);
    }
  }
  return out;
}

/** Czy satelita widzi las w punkcie (0…1 w kafelku). */
export function wLesie(las: Las, x: number, y: number) {
  let c = false;
  for (const r of las) for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/** Czy ten obszar skał (pierścienie 0…1, zewnętrzny pierwszy) naprawdę porasta las. */
export function zarosnietaSkala(las: Las, r: Punkt[]) {
  if (!las.length) return false;
  let pole = 0, brzeg = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    pole += r[j][0] * r[i][1] - r[i][0] * r[j][1];
    if (r[i][0] <= 0 || r[i][1] <= 0 || r[i][0] >= 1 || r[i][1] >= 1) brzeg = true;
  }
  if (!brzeg && Math.abs(pole) / 2 < DZUNGLA.malaSkala) return false;
  let w = 0, n = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = (i + 0.5) / 8, y = (j + 0.5) / 8;
    if (!wLesie([r], x, y)) continue;
    n++;
    if (wLesie(las, x, y)) w++;
  }
  // Wąski skrawek przy brzegu nie trafia w siatkę: pytamy jego wierzchołki.
  if (!n) for (const [x, y] of r) { n++; if (wLesie(las, Math.min(0.999, Math.max(0.001, x)), Math.min(0.999, Math.max(0.001, y)))) w++; }
  return w * 2 > n;
}
