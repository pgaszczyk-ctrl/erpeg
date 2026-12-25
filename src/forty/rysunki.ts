// Rekwizyty fortu rysowane kodem (px generatora, światło z NW, obrys jak u budynków): wóz ze skrzyniami w składzie,
// ciepła maszyna krasnoludów (mosiężny kocioł z trybem i żarzącym się okienkiem; zatrzymana – ciemna), wozownia
// z ładunkiem (chorągwie), drezyna parowa (rabusie), schody na mur i proporzec na wieży. Kotwica (kx, ky) = punkt na ziemi.
import { nowy, hex, hash, ustaw, obrysuj, ciemniej, jasniej, mieszaj, OBRYS, type Obraz } from '../gen/wspolne';
import { wielokat, zKolumn, type Kolumna } from '../siedliska/rysunki';

export interface Rysunek { o: Obraz; kx: number; ky: number }

const DREWNO = [hex('#4a3220'), hex('#6f4e31'), hex('#8a6238'), hex('#a7804e')];
const MOSIADZ = [hex('#6a4a1a'), hex('#9a7030'), hex('#c8922a'), hex('#ecc56a')];
const ZELAZO = [hex('#2e2c30'), hex('#47454a'), hex('#625f66')];

function prost(o: Obraz, x0: number, y0: number, w: number, h: number, c: (x: number, y: number) => number) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) ustaw(o, x, y, c(x, y));
}

/** Szopa łodzi (Kajmanie Bractwo): daszek z liści palmowych na palach, pod nim dwie dłubanki z łupem, wiosło oparte o pal. */
export function rysujSzopeLodzi(): Rysunek {
  const o = nowy(54, 40);
  const LISC = [hex('#3a5a28'), hex('#56803a'), hex('#7aa250'), hex('#a8c470')];
  for (const x of [5, 47]) prost(o, x, 12, 3, 25, (xx) => DREWNO[xx === x ? 3 : 1]);
  // Daszek z liści: frędzle na dole, żyłki ukośnie.
  wielokat(o, [1, 15, 53, 15, 46, 3, 8, 3], (x, y) => ((x * 2 + y) % 5 === 0 ? LISC[0] : y < 7 ? LISC[3] : (x + y) % 3 === 0 ? LISC[1] : LISC[2]));
  for (let x = 1; x < 53; x += 2) ustaw(o, x, 15 + ((x * 7) % 3 === 0 ? 1 : 0), LISC[0]);
  // Dwie dłubanki (z boku): wydłużone, ciemniejsze wnętrze, na jednej skrzynka z łupem.
  const lodz = (x0: number, y0: number, dl: number) => {
    for (let x = 0; x < dl; x++) {
      const k = Math.min(x, dl - 1 - x), gl = Math.min(4, 1 + Math.floor(k / 2));
      for (let y = 0; y < gl; y++) ustaw(o, x0 + x, y0 + y, y === 0 ? (k < 2 ? DREWNO[3] : DREWNO[1]) : y === gl - 1 ? DREWNO[0] : DREWNO[2]);
    }
  };
  lodz(10, 30, 34);
  lodz(13, 24, 28);
  prost(o, 22, 18, 9, 6, (x, y) => (y === 18 || x === 22 ? DREWNO[3] : x === 30 ? DREWNO[0] : y === 21 ? MOSIADZ[1] : DREWNO[2]));
  for (let x = 23; x < 30; x++) if (x % 2) ustaw(o, x, 17, MOSIADZ[3]);
  // Wiosło oparte o prawy pal.
  for (let t = 0; t < 18; t++) ustaw(o, 44 - Math.floor(t * 0.35), 18 + t, DREWNO[1]);
  prost(o, 37, 33, 3, 4, () => DREWNO[2]);
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 27, ky: 37 };
}

/** Wozownia z ładunkiem (Wolne Chorągwie): daszek na słupach, pod nim skrzynie pod plandeką. */
export function rysujWozownie(): Rysunek {
  const o = nowy(48, 40);
  for (const x of [6, 40]) prost(o, x, 12, 3, 24, (xx) => DREWNO[xx === x ? 3 : 1]);
  wielokat(o, [2, 14, 46, 14, 40, 4, 8, 4], (x, y) => ((x + y) % 4 === 0 ? DREWNO[0] : y < 8 ? DREWNO[3] : DREWNO[2]));
  // Plandeka na ładunku (czerwony pas chorągwi).
  for (let y = 22; y < 36; y++) for (let x = 11; x < 38; x++) ustaw(o, x, y, y < 25 ? hex('#b0a080') : (x + y) % 9 === 0 ? hex('#7a6a50') : y > 31 && y < 34 ? hex('#8a2a24') : hex('#9a8a68'));
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 24, ky: 37 };
}

/** Proporzec na drzewcu (klatka = falowanie). */
export function rysujProporzec(kolor: string, klatka: number): Rysunek {
  const o = nowy(22, 30);
  for (let y = 2; y < 30; y++) ustaw(o, 3, y, DREWNO[y < 3 ? 3 : 1]);
  ustaw(o, 3, 1, MOSIADZ[3]);
  const k = hex(kolor);
  for (let x = 4; x < 20; x++) {
    const fala = Math.round(Math.sin(x * 0.5 + klatka * 1.6) * 1.2);
    const h = Math.round(8 - (x - 4) * 0.4);
    for (let y = 0; y < h; y++) ustaw(o, x, 3 + fala + y + Math.floor((x - 4) * 0.2), y === 0 ? jasniej(k) : y === h - 1 ? ciemniej(k) : hash(x, y, 3) < 0.1 ? ciemniej(k) : k);
  }
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 3, ky: 29 };
}

/**
 * Wrota bramy fortu (właściciel 14.12.2026: „brama, którą rozwala się 3 ciosami albo otwiera akcją”): dwa skrzydła
 * z pionowych desek z żelaznymi okuciami między słupami bramy. Współrzędne świata w px generatora: (ax, ay) i (bx, by)
 * = słupy, (nx, ny) = normalna na zewnątrz fortu. `zamknieta` – skrzydła w świetle bramy; `otwarta` – odchylone do
 * środka; `rozbita` – poszarpane resztki przy słupach i deski na ziemi.
 */
export function rysujWrota(ax: number, ay: number, bx: number, by: number, nx: number, ny: number, stan: 'zamknieta' | 'otwarta' | 'rozbita', seed: number) {
  const L = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / L, ty = (by - ay) / L, H = 26;
  const kol: Kolumna[] = [];
  const deska = (u: number, z: number) => {
    if ((z >= 5 && z < 7) || (z >= H - 8 && z < H - 6)) return (Math.floor(u) % 5 === 2 && (z === 5 || z === H - 8)) ? MOSIADZ[3] : ZELAZO[z % 2 ? 0 : 1];
    return Math.floor(u) % 3 === 0 ? DREWNO[0] : DREWNO[1 + (hash(Math.floor(u / 3), 0, seed) < 0.5 ? 1 : 0)];
  };
  // Skrzydło: od zawiasu (hx, hy) w kierunku (dx, dy) na długość d, grubość 3 px w poprzek.
  const skrzydlo = (hx: number, hy: number, dx: number, dy: number, d: number, wys: (u: number) => number) => {
    const px = -dy, py = dx;
    for (let u = 0; u <= d; u += 0.5) {
      const h = wys(u);
      if (h <= 0) continue;
      for (let w = -1.5; w <= 1.5; w += 0.5) kol.push({ x: hx + dx * u + px * w, y: hy + dy * u + py * w, z0: 0, z1: h, kolor: (z) => deska(u, z), wierzch: DREWNO[3] });
    }
  };
  const pol = L / 2;
  if (stan === 'zamknieta') {
    skrzydlo(ax, ay, tx, ty, pol - 0.5, () => H);
    skrzydlo(bx, by, -tx, -ty, pol - 0.5, () => H);
  } else if (stan === 'otwarta') {
    skrzydlo(ax, ay, -nx, -ny, pol - 1, () => H);
    skrzydlo(bx, by, -nx, -ny, pol - 1, () => H);
  } else {
    skrzydlo(ax, ay, tx, ty, pol * 0.45, (u) => Math.round(4 + hash(Math.floor(u / 1.5), 1, seed) * 14 - u * 0.4));
    skrzydlo(bx, by, -tx, -ty, pol * 0.4, (u) => Math.round(3 + hash(Math.floor(u / 1.5), 2, seed) * 12 - u * 0.4));
    // Deski na ziemi po stronie wnętrza.
    for (let k = 0; k < 5; k++) {
      const a = hash(k, 3, seed) * Math.PI, d = 6 + hash(k, 4, seed) * 10, c = 0.3 + hash(k, 5, seed) * 0.4;
      const sx = ax + tx * L * c - nx * d, sy = ay + ty * L * c - ny * d;
      for (let u = 0; u < 8; u += 0.5) for (let w = 0; w <= 1.5; w += 0.5)
        kol.push({ x: sx + Math.cos(a) * u - Math.sin(a) * w, y: sy + Math.sin(a) * u + Math.cos(a) * w, z0: 0, z1: 1, kolor: () => DREWNO[1], wierzch: DREWNO[2 + (k % 2)] });
    }
  }
  return zKolumn(kol);
}
