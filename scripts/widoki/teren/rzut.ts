// Bryła stojąca na mapie gry, w jej własnym rzucie: punkt na wysokości h widać o h wyżej i o 0,35 h w lewo (jak ściany budynków),
// 1 m na ziemi = 1 m mapy. Dzięki temu podstawa leży dokładnie na obrysie z OSM. Układ: x na wschód, y w górę, z na południe; metry.
import { bayer, hash, hex, mieszaj, nowy, OBRYS, type Obraz } from '../../../src/gen/wspolne';
import { rampa, type Czesc } from '../../../src/gen/rzezbiarz';

const { abs, max, min, sqrt, floor, ceil } = Math;
/** Część z pudełkiem [x0, y0, z0, x1, y1, z1], poza którym jej nie ma. */
export interface Cz extends Czesc { box: [number, number, number, number, number, number]; /** Tylko w widoku „Popatrz”: na mapie tę ziemię i domy rysuje sama gra. */ widok?: boolean }
export interface Model { cz: Cz[]; /** Px rysunku na jednostkę (3,84 = prawdziwa wielkość na mapie). */ ppm?: number;
  /** Powyżej `chmury` bryła rozpływa się w chmurach, `szczyt` = koniec rysunku. */ chmury?: number; szczyt?: number;
  /** Obrysy (x, z), które ta bryła zastępuje: budynki z mapy w środku nie są malowane. */ strefa?: [number, number][][];
  /** Na jakiej wysokości coś stoi na drodze (kolizja). */ kolizja?: [number, number];
  /** Budowla, po której się chodzi (Wielki Mur): poziom 0 = jej wierzch, ziemia leży na `dno` (ujemne). Chodnik i ściany w dół są podłogą pod
   * bohaterem, a ściany nie wpuszczają. `odcinek` = które punkty rysuje ten kawałek, `otoczka` = gdzie nie rosną drzewa, `linia` = przebieg. */
  dno?: number; odcinek?: (x: number, z: number) => boolean; otoczka?: [number, number][]; linia?: [number, number][]; /** [pół szerokości, x, z…] w metrach, już na ekranie. */ kladki?: number[][] }
/** „Na jakim z” dla podłogi, po której się chodzi. */
export const PODLOGA = -32767;
export interface Wypalony { o: Obraz; /** Położenie lewego górnego rogu względem środka (px rysunku). */ x0: number; y0: number; /** Na jakim z (px rysunku) stoi to, co widać; -32768 = nic. */ gdzie: Int16Array; cien: Uint8Array; cx0: number; cy0: number; cw: number; ch: number; /** Ściany w dół (px rysunku), gdy budowla ma chodnik na górze. */ sciany?: Uint8Array }

const SK = 0.35;
export function rzut(m: Model, seed = 1, kadr?: Wypalony): Wypalony {
  const P = m.ppm ?? 3.84, cz = m.cz.filter((c) => !c.widok), n = cz.length, H = m.szczyt ?? max(...cz.map((c) => c.box[4])), D0 = m.dno ?? 0;
  // Pudełko każdej części na obrazku.
  const ek = cz.map(({ box: b }) => { const y1 = min(b[4], H), y0 = max(D0, b[1]); return [(b[0] - SK * y1) * P, (b[2] - y1) * P, (b[3] - SK * y0) * P, (b[5] - y0) * P]; });
  const x0 = kadr?.x0 ?? floor(min(...ek.map((e) => e[0]))) - 2, y0 = kadr?.y0 ?? floor(min(...ek.map((e) => e[1]))) - 2, x1 = kadr ? x0 + kadr.o.w : ceil(max(...ek.map((e) => e[2]))) + 2, y1 = kadr ? y0 + kadr.o.h : ceil(max(...ek.map((e) => e[3]))) + 2, W = x1 - x0, Hh = y1 - y0;
  const o = nowy(W, Hh), gdzie = new Int16Array(W * Hh).fill(-32768), gl = new Float32Array(W * Hh).fill(1e9), kto = new Int16Array(W * Hh).fill(-1), sciany = m.dno ? new Uint8Array(W * Hh) : undefined, poza = m.odcinek ? new Uint8Array(W * Hh) : undefined;
  const eps = 0.3 / P, L = sqrt(SK * SK + 2), dx = -SK / L, dy = -1 / L, dz = -1 / L;
  // Światło z lewej, z góry i trochę od przodu, żeby południowe ściany były czytelne.
  const lig = [-0.56, 0.7, 0.44];
  const RAMPA = [0.34, 0.5, 0.68, 0.86, 1.05, 1.24], tony = cz.map((c) => rampa(hex(c.m.c), RAMPA));
  let lista: number[] = [], ost = 0;
  const licz = (x: number, y: number, z: number) => {
    let q = 1e9;
    for (let w = 0; w < lista.length; w++) {
      const i = lista[w], b = cz[i].box, ax = max(b[0] - x, x - b[3], 0), ay = max(b[1] - y, y - b[4], 0), az = max(b[2] - z, z - b[5], 0), e = ax * ax + ay * ay + az * az;
      if (e > 1 && e >= q * q && q > 0) continue;
      const d = e > 16 ? sqrt(e) : cz[i].d(x, y, z); if (d < q) { q = d; ost = i; }
    }
    return q;
  };
  const przezPudelko = (b: number[], x: number, y: number, z: number, a: number[]) => { let t0 = 0, t1 = 1e9; for (let k = 0; k < 3; k++) { const p = [x, y, z][k], u = (b[k] - p) / a[k], v = (b[k + 3] - p) / a[k]; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } return t1 >= t0; };
  const KAF = 12;
  for (let ty = 0; ty < Hh; ty += KAF) for (let tx = 0; tx < W; tx += KAF) {
    const X = tx + x0, Y = ty + y0, kaf: number[] = []; let hm = 0;
    for (let i = 0; i < n; i++) if (ek[i][0] < X + KAF + 1 && ek[i][2] > X - 1 && ek[i][1] < Y + KAF + 1 && ek[i][3] > Y - 1) { kaf.push(i); hm = max(hm, min(H, cz[i].box[4])); }
    if (!kaf.length) continue;
    for (let j = ty; j < min(Hh, ty + KAF); j++) for (let i = tx; i < min(W, tx + KAF); i++) {
      const sx = (i + x0 + 0.5) / P, sz = (j + y0 + 0.5) / P, h0 = hm + 0.02, ox = sx + SK * h0, oz = sz + h0;
      lista = kaf; let t = 0, traf = false; const T = (h0 - D0) * L;
      for (let q = 0; q < 260 && t < T; q++) { const d = licz(ox + dx * t, h0 + dy * t, oz + dz * t); if (d < eps) { traf = true; break; } t += max(eps, d * 0.84); }
      if (!traf) continue;
      const x = ox + dx * t, y = h0 + dy * t, z = oz + dz * t, w = ost, c = cz[w], f = c.d, h = eps * 1.2, q = j * W + i;
      let nx = f(x + h, y, z) - f(x - h, y, z), ny = f(x, y + h, z) - f(x, y - h, z), nz = f(x, y, z + h) - f(x, y, z - h); const N = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= N; ny /= N; nz /= N;
      let S = max(0, nx * lig[0] + ny * lig[1] + nz * lig[2]);
      const zag = max(0, 1 - licz(x + nx * eps * 9, y + ny * eps * 9, z + nz * eps * 9) / (eps * 9));
      if (S > 0.05) {
        lista = []; for (let u = 0; u < n; u++) if (przezPudelko(cz[u].box, x, y, z, lig)) lista.push(u);
        let a = eps * 8, ci = 1; for (let r = 0; r < 40 && a < 90; r++) { const d = licz(x + nx * eps * 4 + lig[0] * a, y + ny * eps * 4 + lig[1] * a, z + nz * eps * 4 + lig[2] * a); if (d < eps * 0.7) { ci = 0; break; } ci = min(ci, d / a * 9); a += max(eps * 3, d); }
        S *= 0.32 + 0.68 * ci;
      }
      const T2 = 0.3 + S * 0.72 + ny * 0.05 - zag * 0.24 + (c.m.w?.(x, y, z, nx, ny, nz) ?? 0) + (hash(i, j, seed) - 0.5) * 0.04, in_ = c.m.k?.(x, y, z, nx, ny, nz);
      const to = max(0, min(5, floor(T2 * 5.3 + (bayer(i, j) - 0.5) * 0.28)));
      o.px[q] = c.m.swieci ? hex(c.m.c) : in_ ? rampa(in_, RAMPA)[to] : tony[w][to]; gl[q] = t - h0 * L; kto[q] = w; gdzie[q] = max(-32000, min(32000, Math.round((z + (c.m.glab?.(x, z) ?? 0)) * P)));
      if (sciany && y < 0.4) { gdzie[q] = PODLOGA; if (y < -0.3 && !c.m.schody) sciany[q] = 1; }
      if (poza && !m.odcinek!(x, z)) poza[q] = 1;
      gl[q] = -y; // wysokość wystarcza do obrysu: wyżej = bliżej patrzącego
    }
  }
  // Tusz na sylwetce i na skokach wysokości; cienkie pręty dostają tylko lżejszą krawędź.
  const wyn = o.px.slice(), prog = 5 / P * 1.6;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i; if (kto[q] < 0) continue; const c = cz[kto[q]];
    let e = 0; const pr = c.m.bezTuszu ? 0.3 : 0.84;
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = i + a, Y = j + b, r = X < 0 || Y < 0 || X >= W || Y >= Hh ? 1e9 : gl[Y * W + X]; if (r > 1e8) e = max(e, pr); else if (r - gl[q] > prog) e = max(e, pr * 0.72); }
    const y = -gl[q];
    let k = e ? mieszaj(o.px[q], OBRYS, e) : o.px[q];
    if (m.chmury) { const u = max(0, min(1, (y - m.chmury * 0.62) / (m.chmury * 0.5))); if (u > 0) k = mieszaj(k, hex('#dfe9f2'), floor(u * 0.8 * 7 + bayer(i, j)) / 7); const v = (y - m.chmury) / (H - m.chmury); if (v > 0 && bayer(i, j) < v * 1.1) k = 0; }
    wyn[q] = k;
  }
  if (poza) for (let q = 0; q < wyn.length; q++) if (poza[q]) { wyn[q] = 0; sciany![q] = 0; }
  o.px.set(wyn); for (let q = 0; q < wyn.length; q++) if (!wyn[q]) gdzie[q] = -32768;
  // Cień na ziemi jak u budynków: w prawo i w dół, pół metra na metr wysokości, najwyżej 70 m.
  const sl = [-0.62, 1, -0.3], hc = min(H, m.chmury ?? 1e9), cx0 = floor(min(...cz.map((c) => c.box[0])) * P), cy0 = floor(min(...cz.map((c) => c.box[2])) * P);
  const cw = ceil(max(...cz.map((c) => c.box[3] + 0.62 * (min(hc, c.box[4]) - D0) - SK * D0)) * P) - cx0 + 2, ch = ceil(max(...cz.map((c) => c.box[5] + 0.3 * (min(hc, c.box[4]) - D0) - D0)) * P) - cy0 + 2, KC = 2, cien = new Uint8Array(ceil(cw / KC) * ceil(ch / KC)), cww = ceil(cw / KC);
  for (let j = 0; j < ceil(ch / KC); j++) for (let i = 0; i < cww; i++) {
    const x = (cx0 + (i + 0.5) * KC) / P + SK * D0, z = (cy0 + (j + 0.5) * KC) / P + D0; if (m.odcinek && !m.odcinek(x, z)) continue; lista = []; for (let u = 0; u < n; u++) if (przezPudelko(cz[u].box, x, D0 + 0.05, z, sl)) lista.push(u);
    if (!lista.length) continue;
    for (let r = 0, a = 0.1; r < 60 && a < hc - D0; r++) { const d = licz(x + sl[0] * a, D0 + 0.05 + a, z + sl[2] * a); if (d < 0.25) { cien[j * cww + i] = 1; break; } a += max(0.3, d * 0.75); }
  }
  return { o, x0, y0, gdzie, cien, cx0, cy0, cw: cww, ch: ceil(ch / KC), sciany };
}

/** Czy na tej wysokości coś stoi: siatka co `kr` metrów (kolizje). */
export function podstawa(m: Model, kr: number) {
  const [a, b] = m.kolizja ?? [1.2, 3.2], cz = m.cz.filter((c) => !c.widok && !c.m.schody && c.box[1] < b && c.box[4] > a), Q = (v: number) => floor(v / kr);
  if (!cz.length) return { x0: 0, z0: 0, w: 0, h: 0, t: new Uint8Array(0) };
  const x0 = Q(min(...cz.map((c) => c.box[0]))), z0 = Q(min(...cz.map((c) => c.box[2]))), w = Q(max(...cz.map((c) => c.box[3]))) - x0 + 1, h = Q(max(...cz.map((c) => c.box[5]))) - z0 + 1, t = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (x0 + i + 0.5) * kr, z = (z0 + j + 0.5) * kr; for (const c of cz) if (x > c.box[0] - kr && x < c.box[3] + kr && z > c.box[2] - kr && z < c.box[5] + kr && (c.d(x, a, z) < kr * 0.3 || c.d(x, b, z) < kr * 0.3)) { t[j * w + i] = 1; break; } }
  return { x0, z0, w, h, t };
}
export { abs };
