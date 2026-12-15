// Rekwizyty fortu rysowane kodem (px generatora, światło z NW, obrys jak u budynków): wóz ze skrzyniami w składzie,
// ciepła maszyna krasnoludów (mosiężny kocioł z trybem i żarzącym się okienkiem; zatrzymana – ciemna), wozownia
// z ładunkiem (chorągwie), drezyna parowa (rabusie), schody na mur i proporzec na wieży. Kotwica (kx, ky) = punkt na ziemi.
import { nowy, hex, hash, ustaw, obrysuj, ciemniej, jasniej, mieszaj, OBRYS, type Obraz } from '../gen/wspolne';
import { wielokat, zKolumn, type Kolumna } from '../siedliska/rysunki';

export interface Rysunek { o: Obraz; kx: number; ky: number }

const DREWNO = [hex('#4a3220'), hex('#6f4e31'), hex('#8a6238'), hex('#a7804e')];
const MOSIADZ = [hex('#6a4a1a'), hex('#9a7030'), hex('#c8922a'), hex('#ecc56a')];
const MIEDZ = [hex('#6a3418'), hex('#9a4e26'), hex('#c06a3a'), hex('#e09060')];
const ZELAZO = [hex('#2e2c30'), hex('#47454a'), hex('#625f66')];

function prost(o: Obraz, x0: number, y0: number, w: number, h: number, c: (x: number, y: number) => number) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) ustaw(o, x, y, c(x, y));
}

/** Wóz drabiniasty ze skrzyniami (skład części). */
export function rysujWoz(): Rysunek {
  const o = nowy(46, 34);
  // Skrzynia wozu (z boku) + koła.
  prost(o, 6, 14, 32, 10, (x, y) => (y === 14 ? DREWNO[3] : (x - 6) % 6 === 0 ? DREWNO[0] : DREWNO[y < 19 ? 2 : 1]));
  for (const kx of [12, 32]) for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    const d = Math.hypot(x, y);
    if (d < 5.5) ustaw(o, kx + x, 26 + y, d > 4.2 ? DREWNO[0] : d < 1.4 ? MOSIADZ[2] : (x === 0 || y === 0) ? DREWNO[1] : 0);
  }
  // Dyszel.
  for (let x = 0; x < 7; x++) ustaw(o, x, 20, DREWNO[1]);
  // Skrzynie i beczka na wozie.
  prost(o, 9, 6, 10, 8, (x, y) => (y === 6 || x === 9 ? DREWNO[3] : x === 18 ? DREWNO[0] : (y === 10 ? MOSIADZ[1] : DREWNO[2])));
  prost(o, 20, 4, 9, 10, (x, y) => (y === 4 || x === 20 ? DREWNO[3] : x === 28 ? DREWNO[0] : (x === 24 ? ZELAZO[1] : DREWNO[2])));
  for (let y = 5; y < 14; y++) for (let x = 30; x < 37; x++) ustaw(o, x, y, y === 8 || y === 11 ? ZELAZO[1] : x < 32 ? DREWNO[3] : x > 34 ? DREWNO[0] : DREWNO[2]);
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 22, ky: 31 };
}

/** Ciepła maszyna: mosiężny kocioł na kamiennym cokole, tryb z boku, okienko pieca; `stoi` = wygaszona. */
export function rysujMaszyne(klatka: number, stoi: boolean): Rysunek {
  const o = nowy(40, 46);
  // Cokół.
  prost(o, 6, 36, 28, 7, (x, y) => ((x + (y > 39 ? 3 : 0)) % 6 === 0 || y === 39 ? hex('#4e4a48') : x < 14 ? hex('#a9a39a') : hex('#8e8880')));
  // Kocioł (walec stojący): jasna lewa strona, ciemna prawa.
  for (let y = 10; y < 36; y++) for (let x = 9; x < 31; x++) {
    const u = (x - 9) / 22;
    let c = MOSIADZ[u < 0.2 ? 3 : u < 0.55 ? 2 : u < 0.85 ? 1 : 0];
    if (y % 8 === 0) c = MIEDZ[1];
    if ((x === 10 || x === 29) && y % 4 === 2) c = MOSIADZ[3];
    ustaw(o, x, y, c);
  }
  // Kopuła.
  for (let y = 4; y < 10; y++) for (let x = 9; x < 31; x++) if (Math.hypot((x - 20) / 11, (y - 10) / 6) < 1) ustaw(o, x, y, MIEDZ[x < 17 ? 3 : x < 24 ? 2 : 1]);
  // Komin.
  prost(o, 22, 0, 4, 6, (x) => ZELAZO[x < 24 ? 2 : 1]);
  // Okienko pieca.
  const zar = stoi ? [hex('#2a2224'), hex('#3a3034')] : klatka % 2 ? [hex('#ffb040'), hex('#ff7a20')] : [hex('#ffd070'), hex('#ff9030')];
  prost(o, 15, 24, 10, 7, (x, y) => (y === 24 || x === 15 || x === 24 || y === 30 ? ZELAZO[0] : zar[(x + y) % 2]));
  // Tryb z boku (obraca się co klatkę).
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x) + (stoi ? 0 : klatka * 0.39);
    const zab = Math.cos(a * 8) > 0.3;
    if (d < 4.2 || (d < 6 && zab)) ustaw(o, 33 + x, 22 + y, d < 1.5 ? ZELAZO[0] : d < 3 ? MOSIADZ[1] : MOSIADZ[d < 4.5 ? 2 : 0]);
  }
  // Manometr.
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) < 2.6) ustaw(o, 12 + x, 15 + y, Math.hypot(x, y) > 1.8 ? MOSIADZ[0] : hex('#f2ead8'));
  ustaw(o, 12 + (stoi ? -1 : 1), 14, hex('#a02020'));
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 20, ky: 42 };
}

/**
 * Drezyna parowa (Parowi Rabusie z Doliny): krótki odcinek toru na podkładach, platforma na kołach, mały pionowy kocioł
 * z kominem na jednym końcu, dźwignia pompy pośrodku (kołysze się co klatkę), skrzynia z łupem pod plandeką na drugim;
 * `stoi` = wygaszona (dźwignia w poziomie, okienko ciemne).
 */
export function rysujDrezyne(klatka: number, stoi: boolean): Rysunek {
  const o = nowy(58, 44);
  // Podkłady i szyny.
  for (let x = 2; x < 56; x += 6) prost(o, x, 36, 4, 5, (xx, y) => (y === 36 ? DREWNO[3] : xx === x ? DREWNO[2] : DREWNO[1]));
  for (const y of [37, 40]) for (let x = 0; x < 58; x++) ustaw(o, x, y, y === 37 ? ZELAZO[2] : ZELAZO[1]);
  // Koła (z boku, na szynie).
  for (const kx of [14, 42]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x) + (stoi ? 0 : klatka * 0.8);
    if (d < 4.5) ustaw(o, kx + x, 33 + y, d > 3.3 ? ZELAZO[0] : d < 1.2 ? MOSIADZ[2] : Math.abs(Math.sin(a * 2)) < 0.3 ? ZELAZO[2] : ZELAZO[1]);
  }
  // Platforma (deski z mosiężną listwą).
  prost(o, 6, 26, 46, 4, (x, y) => (y === 26 ? DREWNO[3] : y === 29 ? MOSIADZ[1] : (x - 6) % 7 === 0 ? DREWNO[0] : DREWNO[2]));
  // Kocioł (pionowy walec) z kominem na lewym końcu.
  for (let y = 10; y < 26; y++) for (let x = 8; x < 20; x++) {
    const u = (x - 8) / 12;
    let c = MIEDZ[u < 0.2 ? 3 : u < 0.55 ? 2 : u < 0.85 ? 1 : 0];
    if (y % 5 === 0) c = MOSIADZ[1];
    ustaw(o, x, y, c);
  }
  prost(o, 11, 2, 5, 8, (x, y) => (y === 2 ? ZELAZO[2] : ZELAZO[x < 13 ? 2 : 1]));
  prost(o, 10, 1, 7, 2, () => ZELAZO[0]);
  const zar = stoi ? [hex('#2a2224'), hex('#3a3034')] : klatka % 2 ? [hex('#ffb040'), hex('#ff7a20')] : [hex('#ffd070'), hex('#ff9030')];
  prost(o, 11, 19, 6, 4, (x, y) => (y === 19 || x === 11 || x === 16 || y === 22 ? ZELAZO[0] : zar[(x + y) % 2]));
  // Dźwignia pompy: słupek i belka kołysząca się (4 klatki).
  prost(o, 27, 16, 3, 10, (x) => ZELAZO[x === 27 ? 2 : 1]);
  const kat = stoi ? 0 : [-0.32, -0.12, 0.32, 0.12][klatka % 4];
  for (let t = -11; t <= 11; t++) {
    const x = Math.round(28.5 + Math.cos(kat) * t), y = Math.round(15 + Math.sin(kat) * t);
    ustaw(o, x, y, MOSIADZ[2]); ustaw(o, x, y + 1, MOSIADZ[0]);
  }
  for (const t of [-11, 11]) { const x = Math.round(28.5 + Math.cos(kat) * t), y = Math.round(15 + Math.sin(kat) * t); prost(o, x - 1, y - 2, 3, 2, () => DREWNO[1]); }
  // Skrzynia z łupem pod plandeką (wystaje złoto) na prawym końcu.
  prost(o, 36, 16, 14, 10, (x, y) => (y === 16 || x === 36 ? DREWNO[3] : x === 49 ? DREWNO[0] : y === 21 ? ZELAZO[1] : DREWNO[2]));
  for (let y = 11; y < 17; y++) for (let x = 37; x < 50; x++) if (y > 12 || (x > 39 && x < 47)) ustaw(o, x, y, y < 14 && x > 41 && x < 46 ? MOSIADZ[3] : (x + y) % 7 === 0 ? hex('#7a6a50') : hex('#a89a78'));
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 29, ky: 39 };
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

/** Schody na chodnik obronny (drewniane, oparte o mur; wejście od strony osady). */
export function rysujSchody(): Rysunek {
  const o = nowy(26, 34);
  for (let s = 0; s < 7; s++) {
    const y = 30 - s * 4, x0 = 4 + s;
    prost(o, x0, y, 16, 3, (x, yy) => (yy === y ? DREWNO[3] : x === x0 ? DREWNO[2] : DREWNO[1]));
  }
  for (let y = 4; y < 33; y++) { ustaw(o, 3 + Math.floor((33 - y) / 4), y, DREWNO[0]); ustaw(o, 20 + Math.floor((33 - y) / 4), y, DREWNO[0]); }
  obrysuj(o, OBRYS, (c) => mieszaj(c, OBRYS, 0.45));
  return { o, kx: 12, ky: 33 };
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
