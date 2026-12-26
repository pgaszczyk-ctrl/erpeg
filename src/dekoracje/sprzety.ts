// Nagrobki i sprzęty uliczne jako bryły (właściciel, 25.12.2026: „nagrobki muszą być pod kątem, mieć płyty gdzieniegdzie,
// połamane, bez symboli religijnych; inne płaskie dekory, jak baniaczki czy kotły, też przerysować na bryły i dać kąty”).
// Wymiary w px świata (bohater ma 24), +y = przód, z = w górę. Rysuje je silnik src/loch/wejscieBryla.ts,
// stawia src/map/Sprzety.ts (osobne obrazki, sortowane z postaciami); płyty nagrobne leżą w ziemi kawałka mapy.
import type { Mat } from '../loch/wejscieBryla';
import type { Narzedzia } from './modele';

/** Stojące nagrobki. */
export type TypNagrobka = 'n_luk' | 'n_prosty' | 'n_skos' | 'n_zlamany' | 'n_kolumna' | 'n_obelisk' | 'n_glaz' | 'n_rodzinny' | 'n_zebatka' | 'n_bluszcz';
/** Leżące płyty i obrzeża (malowane w ziemi). */
export type TypPlyty = 'p_cala' | 'p_pekla' | 'p_zapadla' | 'p_ziemna' | 'p_rama';
export type TypSprzetu = TypNagrobka | TypPlyty
  | 'lawka' | 'kosz' | 'hydrant' | 'slup' | 'studzienka' | 'donica' | 'skrzynki' | 'poczta' | 'bicykl'
  | 'donica_miedziana' | 'lawka_trybiki' | 'gablota' | 'kociol_parowy' | 'sygnal' | 'zegar_peron' | 'wiata'
  | 'plotek' | 'poidlo' | 'pasnik' | 'kamienie'
  // Obozy i forty (src/siedliska/Widok.ts, src/scenes/Forty.ts); przy ruchomych `seed` to numer klatki.
  | 'o_totem' | 'o_kokosy' | 'o_kosci' | 'o_legowisko'
  | 'o_skrzynia' | 'o_beczka' | 'o_drewno' | 'o_pienek' | 'o_zwoje' | 'o_rury' | 'o_lup' | 'o_gar' | 'o_rozen' | 'o_wieza' | 'o_glaz' | 'f_woz' | 'f_maszyna' | 'f_drezyna' | 'f_schody';

/** Promień rysunku w px świata (przed skalą). */
export const ZASIEG_SPRZETU: Record<TypSprzetu, number> = {
  n_luk: 11, n_prosty: 11, n_skos: 11, n_zlamany: 15, n_kolumna: 11, n_obelisk: 11, n_glaz: 12, n_rodzinny: 16, n_zebatka: 11, n_bluszcz: 12,
  p_cala: 23, p_pekla: 23, p_zapadla: 23, p_ziemna: 23, p_rama: 23,
  lawka: 15, kosz: 8, hydrant: 9, slup: 12, studzienka: 9, donica: 9, skrzynki: 18, poczta: 12, bicykl: 17,
  donica_miedziana: 10, lawka_trybiki: 16, gablota: 14, kociol_parowy: 26, sygnal: 8, zegar_peron: 10, wiata: 20,
  plotek: 18, poidlo: 14, pasnik: 15, kamienie: 13,
  o_totem: 10, o_kokosy: 11, o_kosci: 11, o_legowisko: 11,
  o_skrzynia: 9, o_beczka: 8, o_drewno: 12, o_pienek: 10, o_zwoje: 10, o_rury: 13, o_lup: 10, o_gar: 12, o_rozen: 16, o_wieza: 18, o_glaz: 11, f_woz: 27, f_maszyna: 24, f_drezyna: 26, f_schody: 16,
};
/** Leżą w ziemi: bohater zawsze stoi na nich, nigdy za nimi. */
export const PLASKIE: ReadonlySet<string> = new Set<TypSprzetu>(['studzienka']);

const KAMIENIE: Mat[] = ['granit', 'marmur', 'piaskowiec', 'lastryko'];

interface Plyta { x?: number; y?: number; z?: number; a: number; b: number; h: number; m: Mat; /** Przechył na bok i w tył (rad). */ bok?: number; tyl?: number; szczyt?: 'luk' | 'prosty' | 'skos'; /** Złamana na tej wysokości. */ zlam?: number }
/** Stojąca tablica: łukowa, prosta albo ścięta, przechylona, czasem ułamana. */
function tablica(t: Narzedzia, p: Plyta) {
  const { x = 0, y = 0, z = 0, a, b, h, m, bok = 0, tyl = 0, szczyt = 'luk', zlam } = p, cb = Math.cos(bok), sb = Math.sin(bok), ct = Math.cos(tyl), st = Math.sin(tyl), q = t.seed * 1.7;
  t.wlasna((X, Y, Z) => {
    const dx = X - x, dy = Y - y, dz = Z - z, u = dx * cb - dz * sb, w0 = dx * sb + dz * cb, v = dy * ct + w0 * st, w = -dy * st + w0 * ct;
    let d = Math.max(Math.abs(u) - a, -w - 2, w - h);
    if (szczyt === 'luk' && w > h - a * 0.8) d = Math.max(d, Math.hypot(u, (w - (h - a * 0.8)) / 0.8) - a);
    if (szczyt === 'skos') d = Math.max(d, (Math.abs(u) * 0.8 + (w - h) + a * 0.35) * 0.78);
    if (zlam !== undefined) d = Math.max(d, (w - zlam - Math.sin(u * 0.9 + q) * 1.1 - u * 0.35) * 0.8);
    return Math.max(d, Math.abs(v) - b) - 0.15;
  }, m, [x + sb * h * 0.5, y - st * h * 0.5, z + h * 0.5], Math.hypot(a, b, h * 0.5) + 2.5);
}
/** Wyryte linijki napisu na przodzie tablicy. */
function napis(t: Narzedzia, z: number, y: number, a: number, bok = 0, tyl = 0, x = 0) {
  for (const [dz, k] of [[0, 0.6], [-2.4, 0.4]]) {
    const Z = z + dz, X = x + Math.sin(bok) * Z, Y = y - Math.sin(tyl) * Z;
    t.wlasna((px, py, pz) => Math.max(Math.abs(px - X) - a * k, Math.abs(py - Y) - 0.35, Math.abs(pz - Z - (px - X) * -Math.sin(bok)) - 0.3), 'napis', [X, Y, Z], a);
  }
}
const pick = <T>(t: Narzedzia, l: T[]) => l[Math.floor(t.r() * l.length)];
const kamien = (t: Narzedzia): Mat => KAMIENIE[t.seed % KAMIENIE.length];
/** Znicz: czerwone szkło z mosiężnym daszkiem. */
const znicz = (t: Narzedzia, x: number, y: number, z: number) => { t.walec(x, y, z, z + 2.1, 1.15, 'plotno', 1); t.walec(x, y, z + 2.1, z + 2.9, 1.2, 'mosiadz', 0.3); };
const bukiet = (t: Narzedzia, x: number, y: number, z: number) => {
  t.kula(x, y, z + 0.7, 1.9, 'lisc', 1.5, 1);
  for (let i = 0; i < 4; i++) t.kula(x + (t.r() - 0.5) * 3, y + (t.r() - 0.5) * 2.2, z + 1.5 + t.r() * 0.7, 0.75, pick(t, ['fiolet', 'plotno', 'sloma', 'trzon'] as Mat[]));
};
const NA_PLYCIE = (t: Narzedzia, z: number) => {
  const u = t.r();
  if (u < 0.4) znicz(t, (t.r() - 0.5) * 4, 5 + t.r() * 7, z);
  else if (u < 0.75) bukiet(t, (t.r() - 0.5) * 4, 5 + t.r() * 6, z);
};
const trybik = (t: Narzedzia, x: number, y: number, z: number, R: number, m: Mat, bok = false, obrot = 0) => {
  t.wlasna((X, Y, Z) => {
    const u = bok ? Y - y : X - x, g = bok ? X - x : Y - y, w = Z - z, r = Math.hypot(u, w), zab = R + (Math.cos((Math.atan2(w, u) + obrot) * 8) > 0 ? 0.9 : -0.3);
    return Math.max(Math.abs(r - (zab + R * 0.42) / 2) - (zab - R * 0.42) / 2, Math.abs(g) - 0.55) * 0.8;
  }, m, [x, y, z], R + 2);
};
const beczka = (t: Narzedzia, x: number, y: number, h: number, R: number) => {
  t.wlasna((X, Y, Z) => Math.max(Math.hypot(X - x, Y - y) - R * (1 - 0.16 * ((Z / h) * 2 - 1) ** 2), Math.abs(Z - h / 2) - h / 2) * 0.9, 'drewno', [x, y, h / 2], Math.hypot(R, h / 2) + 1);
  for (const q of [0.2, 0.8]) t.obrecz(x, y, h * q, R * 0.96, 0.45, 'zelazo', 'z');
  t.walec(x, y, h - 0.6, h + 0.05, R * 0.74, 'sloje');
};
const skrzynia = (t: Narzedzia, x: number, y: number, z: number, a: number, kat: number) => {
  const c = Math.cos(kat), s = Math.sin(kat);
  const pud = (A: number, B: number, C: number, ox: number, oy: number, oz: number, m: Mat) => t.wlasna((X, Y, Z) => {
    const dx = X - x, dy = Y - y, u = dx * c + dy * s - ox, v = -dx * s + dy * c - oy, w = Z - z - a - oz;
    return Math.max(Math.abs(u) - A, Math.abs(v) - B, Math.abs(w) - C);
  }, m, [x + ox * c - oy * s, y + ox * s + oy * c, z + a + oz], Math.hypot(A, B, C) + 0.5);
  pud(a - 0.5, a - 0.5, a - 0.2, 0, 0, 0, 'drewno');
  for (const q of [-1, 1]) { pud(a, a, 0.7, 0, 0, q * (a - 0.7), 'sloje'); for (const w of [-1, 1]) pud(0.7, 0.7, a, q * (a - 0.7), w * (a - 0.7), 0, 'sloje'); }
};
/** Ławka: żeliwne boki, siedzisko i oparcie z desek; boki z trybami w wersji parowej. */
const lawka = (t: Narzedzia, dl: number, tryby: boolean) => {
  for (const q of [-1, 1]) {
    const x = q * (dl - 1.6);
    t.pal([x, 3.4, 0], [x, 2.6, 6.4], 0.75, 'zelazo'); t.pal([x, -3.2, 0], [x, -3, 6.4], 0.75, 'zelazo'); t.pal([x, -3, 6.4], [x, -4.6, 13.6], 0.75, 'zelazo');
    t.pal([x, 3, 6.2], [x, -3, 6.2], 0.7, 'zelazo'); t.pal([x, 2.8, 9.4], [x, -3.4, 9.6], 0.7, tryby ? 'mosiadz' : 'zelazo');
    if (tryby) trybik(t, x + q * 0.9, 0.2, 5, 3, 'miedz', true);
  }
  for (const [y, z] of [[2.6, 7], [0.2, 7], [-2.2, 7]]) t.box(0, y, z, dl, 0.95, 0.5, 'sloje', 0.2);
  for (const [y, z] of [[-3.9, 10], [-4.4, 12.7]]) t.box(0, y, z, dl, 0.45, 1, 'sloje', 0.2);
  t.baza(0, 0, dl, 4, 9);
};

/** Kocioł: kamienny cokół, nitowany zbiornik, komin, manometr, palenisko. */
const kociol = (t: Narzedzia, zar: boolean) => {
  t.box(0, 0, 1.6, 15, 12, 1.6, 'jasny', 0.4); for (const [x, y] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) t.walec(x, y, 3.2, 6, 1.6, 'zelazo');
  t.walec(0, 0, 5.4, 28, 10.4, 'mosiadz'); t.kula(0, 0, 28, 10.4, 'mosiadz', 10.4, 5); t.kula(0, 0, 5.6, 10.4, 'miedz', 10.4, 2.4);
  for (const z of [8, 17.4, 27]) { t.obrecz(0, 0, z, 10.4, 1, 'miedz', 'z'); for (let i = 0; i < 14; i++) { const a = i * 0.449; t.kula(Math.cos(a) * 11.3, Math.sin(a) * 11.3, z, 0.6, 'zelazo'); } }
  t.walec(4.6, -2.6, 28, 42, 2.9, 'zelazo', 2.6); t.obrecz(4.6, -2.6, 41.4, 3, 0.9, 'mosiadz', 'z'); t.walec(4.6, -2.6, 41, 42.2, 2, 'napis');
  t.tarcza(-1, 11.2, 22.4, 4, 1.4, 'miedz'); t.tarcza(-1, 12, 22.4, 3.1, 1, 'trzon'); t.pal([-1, 13.2, 22.4], [0.8, 13.2, 24.2], 0.35, 'plotno');
  t.box(0, 11, 12.2, 4.6, 1.4, 3.6, 'zelazo', 0.4); t.box(0, 12, 12.2, 3.6, 0.7, 2.6, zar ? 'swiatlo' : 'napis', 0.2); for (const x of [-2, 0, 2]) t.box(x, 12.6, 12.2, 0.42, 0.4, 2.8, 'zelazo', 0.1);
  t.baza(0, 0, 14, 11, 30);
};

export const SPRZETY: Record<TypSprzetu, (t: Narzedzia) => void> = {
  // ------------------------------------------------------------- nagrobki
  n_luk(t) {
    const m = kamien(t), bok = (t.r() - 0.5) * 0.2, tyl = t.r() * 0.16;
    t.box(0, 0, 0.9, 6, 2.4, 0.9, m, 0.2); tablica(t, { a: 4.7, b: 1.2, h: 13 + t.r() * 2, m, bok, tyl, z: 1.4 }); napis(t, 9.6, 1.35, 4.7, bok, tyl); t.baza(0, 0, 5.5, 2, 13);
  },
  n_prosty(t) {
    const m = kamien(t), bok = (t.r() - 0.5) * 0.14;
    t.box(0, 0, 1, 6.4, 2.6, 1, m, 0.2); tablica(t, { a: 5.2, b: 1.4, h: 10.5, m, bok, szczyt: 'prosty', z: 1.6 }); t.box(0, 0, 12.4, 5.8, 1.8, 0.6, m, 0.2); napis(t, 9, 1.5, 5, bok); t.baza(0, 0, 6, 2.2, 12);
  },
  /** Stary kamień, który mocno się przechylił. */
  n_skos(t) {
    const m = kamien(t), bok = (t.r() < 0.5 ? -1 : 1) * (0.24 + t.r() * 0.14), tyl = 0.08 + t.r() * 0.14;
    tablica(t, { a: 4.6, b: 1.3, h: 13, m, bok, tyl, szczyt: 'skos' }); napis(t, 8.4, 1.4, 4.4, bok, tyl);
    t.kamien(3.5, 2.6, 1.6, 1.3, 1.2); t.kamien(-4, 1.8, 1.3, 1.1, 1); t.paproc(-5, 2, 4); t.baza(0, 0, 5, 2, 12);
  },
  /** Pęknięty w pół: dół stoi, góra leży oparta obok. */
  n_zlamany(t) {
    const m = kamien(t), bok = (t.r() - 0.5) * 0.12, s = t.r() < 0.5 ? -1 : 1;
    t.box(0, 0, 0.9, 6, 2.4, 0.9, m, 0.2); tablica(t, { a: 4.8, b: 1.3, h: 14, m, bok, zlam: 6 + t.r() * 1.5, z: 1.2 });
    // Leżący odłamek z zaokrąglonym czubem.
    const x0 = s * 5.5, y0 = 6.5, k = s * 0.7, c = Math.cos(k), q = Math.sin(k);
    t.wlasna((x, y, z) => { const dx = x - x0, dy = y - y0, u = dx * c + dy * q, v = -dx * q + dy * c, w = z - 1.1 - v * 0.16; return Math.max(Math.abs(u) - 4.6, -v - 3.6 + Math.sin(u * 1.1) * 0.9, Math.hypot(u, Math.max(0, v)) - 4.6, Math.abs(w) - 1.1) * 0.92; }, m, [x0, y0, 1.2], 7);
    for (let i = 0; i < 4; i++) t.kamien(-s * (2 + t.r() * 5), 3 + t.r() * 4, 0.9 + t.r(), 0.8 + t.r() * 0.7, 0.9 + t.r() * 0.6);
    t.baza(0, 0, 5.5, 2, 7);
  },
  /** Ułamana kolumna na cokole. */
  n_kolumna(t) {
    const m = kamien(t), q = t.seed;
    t.box(0, 0, 1, 5, 5, 1, m, 0.2); t.box(0, 0, 3.4, 3.8, 3.8, 1.5, m, 0.2); t.walec(0, 0, 4.9, 6.1, 3.3, m, 2.9);
    t.wlasna((x, y, z) => Math.max(Math.hypot(x, y) - 2.4 + Math.max(0, Math.cos(Math.atan2(y, x) * 8)) * 0.3, z - 14.5 - x * 0.55 - Math.sin(y * 1.3 + q) * 0.9, 5 - z) * 0.85, m, [0, 0, 10.5], 7);
    t.baza(0, 0, 4.4, 4.4, 14);
  },
  n_obelisk(t) {
    const m = kamien(t), bok = (t.r() - 0.5) * 0.1, H = 19 + t.r() * 3;
    t.box(0, 0, 1.1, 4.8, 4.8, 1.1, m, 0.2); t.box(0, 0, 3.3, 3.8, 3.8, 1.2, m, 0.2);
    t.wlasna((x, y, z) => { const X = x - bok * z, a = 2.8 - z * 0.06; return Math.max(Math.abs(X) - a, Math.abs(y) - a, (Math.max(Math.abs(X), Math.abs(y)) + (z - H) * 0.55) * 0.85, 4 - z) * 0.95; }, m, [bok * H * 0.6, 0, H * 0.55], H * 0.55 + 2);
    t.box(bok * 9, 2.5, 9.4, 1.5, 0.35, 1.7, 'mosiadz', 0.2); t.baza(0, 0, 4, 4, 18);
  },
  /** Polny głaz z mosiężną tabliczką. */
  n_glaz(t) {
    t.kamien(0, -0.5, 6.4, 3.8, 11 + t.r() * 2); t.kamien(-5.5, 1.8, 2.4, 2, 2.6); t.kamien(5.6, 1.4, 1.9, 1.7, 1.9);
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 2.7, Math.abs(y - 3.2 + (z - 5) * 0.18) - 0.5, Math.abs(z - 5) - 1.8), 'mosiadz', [0, 3.2, 5], 4);
    t.paproc(6, 3, 4); t.baza(0, 0, 6, 3.4, 11);
  },
  /** Szeroki grobowiec rodzinny: dwie tablice w ramie z daszkiem. */
  n_rodzinny(t) {
    const m = kamien(t);
    t.box(0, 0, 1.1, 11.5, 3.2, 1.1, m, 0.2); t.box(0, 0, 8, 10.4, 1.5, 6, m, 0.2);
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 11.4, Math.abs(y) - 2.2, (Math.abs(x) * 0.26 + (z - 17.4)) * 0.95, 13.6 - z), m, [0, 0, 15], 12.5);
    for (const q of [-1, 1]) { t.box(q * 5, 1.7, 8.2, 3.9, 0.4, 4.4, t.seed % 2 ? 'granit' : 'marmur', 0.2); napis(t, 10.6, 2.25, 3.6, 0, 0, q * 5); }
    t.walec(0, 1.9, 2.2, 4.4, 0.9, 'miedz', 1.5); t.kula(0, 1.9, 5.2, 1.6, 'lisc', 1.4, 1.2); t.baza(0, 0, 11, 2.8, 15);
  },
  /** Nagrobek mechanika: w kamieniu zębatka i mosiężna rurka. */
  n_zebatka(t) {
    const m = kamien(t), bok = (t.r() - 0.5) * 0.12;
    t.box(0, 0, 0.9, 6, 2.6, 0.9, m, 0.2); tablica(t, { a: 5, b: 1.4, h: 13.5, m, bok, szczyt: 'prosty', z: 1.2 });
    trybik(t, bok * 10, 1.75, 10, 2.7, 'miedz'); for (const z of [5.4, 3.6]) t.box(bok * z, 1.7, z, 2.9, 0.3, 0.42, 'napis', 0.1);
    t.pal([-6, 0, 0.5], [-6 + bok * 9, 0, 11], 0.8, 'mosiadz'); t.kula(-6 + bok * 9, 0, 11.6, 1.2, 'mosiadz'); t.baza(0, 0, 5.8, 2.2, 13);
  },
  /** Zapomniany, zarośnięty bluszczem. */
  n_bluszcz(t) {
    const m = kamien(t), bok = (t.r() - 0.5) * 0.34, tyl = 0.05 + t.r() * 0.18;
    tablica(t, { a: 4.8, b: 1.4, h: 13, m, bok, tyl });
    for (let i = 0; i < 9; i++) { const u = i / 8, a = i * 2.1; t.kula(Math.sin(a) * 4.2 + Math.sin(bok) * u * 12, 1.2 - Math.sin(tyl) * u * 12 + (i % 3) * 0.3, 1 + u * 11.5, 1.5 + t.r() * 0.8, 'lisc', 1, 1.2); }
    t.kula(-4.5, 1.5, 0.7, 2.6, 'lisc', 2, 1.2); t.kula(4.2, 2, 0.6, 2.2, 'lisc', 1.8, 1); t.paproc(6, 2, 5); t.baza(0, 0, 5, 2.4, 12);
  },
  // Płyty: początek pod nagrobkiem, leżą w stronę przodu.
  p_cala(t) {
    const m = kamien(t);
    t.box(0, 9.5, 0.8, 6.4, 8.4, 0.8, m, 0.2); t.box(0, 9.5, 2.1, 5.3, 7.3, 0.8, m, 0.3);
    for (const [y, a] of [[7, 3.4], [9, 2.4]]) t.box(0, y, 2.9, a, 0.42, 0.12, 'napis', 0.05);
    NA_PLYCIE(t, 2.9); t.baza(0, 9.5, 6.4, 8.4, 3);
  },
  /** Pęknięta w poprzek, każda połowa osiadła inaczej. */
  p_pekla(t) {
    const m = kamien(t), q = t.seed * 1.3, k = (t.r() - 0.5) * 0.6, a1 = 0.05 + t.r() * 0.05, a2 = -0.05 - t.r() * 0.07, s = 9 + t.r() * 2;
    const linia = (x: number, y: number) => y - s - x * k - Math.sin(x * 0.9 + q) * 0.8;
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 5.8, 1.6 - y, linia(x, y) + 0.8, Math.abs(z - 1.6 - (y - 6) * a1 - x * 0.03) - 1) * 0.92, m, [0, 6, 1.6], 9);
    t.wlasna((x, y, z) => Math.max(Math.abs(x - 0.6) - 5.8, y - 18, 0.8 - linia(x, y), Math.abs(z - 1.2 - (y - 14) * a2 + x * 0.05) - 1) * 0.92, m, [0.6, 14, 1.2], 9);
    for (let i = 0; i < 3; i++) t.kamien(-4 + t.r() * 9, s + (t.r() - 0.5) * 2, 0.8, 0.7, 0.9);
    t.kula(-1 + t.r() * 3, s, 0.9, 1.4, 'lisc', 1, 1.1); t.baza(0, 9.5, 6, 8.4, 2.4);
  },
  /** Zapadnięta jednym rogiem w ziemię, na niej mech i liście. */
  p_zapadla(t) {
    const m = kamien(t), a = t.r() < 0.5 ? -1 : 1, X = 0.13 * a;
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 5.6, Math.abs(y - 9.5) - 7.8, Math.abs(z - 1.1 - x * X + (y - 9.5) * 0.09) - 1) * 0.92, m, [0, 9.5, 1.1], 11);
    t.kula(-a * 5.4, 15.5, 0.4, 2.8, 'ziemia', 2.4, 1); t.kula(-a * 5.8, 4, 0.4, 2.2, 'lisc', 2.6, 1.1); t.kula(a * 2, 12, 2, 1.7, 'lisc', 1.2, 0.6); t.paproc(-a * 6, 16, 4); t.baza(0, 9.5, 5.6, 7.8, 2.2);
  },
  /** Ziemny kopczyk w obrzeżu z polnych kamieni. */
  p_ziemna(t) {
    t.kula(0, 9.5, 0, 5.2, 'ziemia', 7.6, 2.6);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; if (t.r() < 0.16) continue; t.kamien(Math.cos(a) * 5.9, 9.5 + Math.sin(a) * 8.3, 1.3 + t.r() * 0.5, 1.2 + t.r() * 0.4, 1.4 + t.r() * 0.7); }
    if (t.r() < 0.7) bukiet(t, 0, 11, 2); else for (let i = 0; i < 4; i++) t.kula(-3 + i * 2, 8 + t.r() * 4, 2.2, 1, 'lisc', 0.9, 0.8);
    t.baza(0, 9.5, 5.8, 8.2, 2.6);
  },
  /** Niska kamienna rama, w środku żwir i roślina. */
  p_rama(t) {
    const m = kamien(t);
    for (const q of [-1, 1]) t.box(q * 5.8, 9.5, 1.2, 0.8, 8.6, 1.2, m, 0.2);
    for (const y of [1.6, 17.6]) t.box(0, y, 1.2, 6.6, 0.8, 1.2, m, 0.2);
    t.box(0, 9.5, 0.4, 5.2, 8, 0.4, 'piaskowiec', 0.1);
    t.kula(0, 8, 1.4, 2.6, 'lisc', 2.2, 1.8); for (let i = 0; i < 5; i++) t.kula((t.r() - 0.5) * 4, 7 + t.r() * 3, 2.9 + t.r() * 0.5, 0.75, pick(t, ['fiolet', 'plotno', 'trzon'] as Mat[]));
    if (t.r() < 0.6) znicz(t, 2.6, 14, 0.8); t.baza(0, 9.5, 6.6, 8.8, 2.4);
  },

  // ------------------------------------------------------------- ulica
  lawka: (t) => lawka(t, 11, false),
  lawka_trybiki: (t) => lawka(t, 10.5, true),
  kosz(t) {
    t.walec(0, 0, 0, 0.9, 3.6, 'zelazo'); t.walec(0, 0, 0.9, 9, 2.9, 'zelazo', 3.6); t.obrecz(0, 0, 3.4, 3.2, 0.4, 'mosiadz', 'z');
    t.walec(0, 0, 9, 9.9, 4.1, 'mosiadz'); t.walec(0, 0, 9.4, 10, 2.9, 'napis'); t.baza(0, 0, 3.6, 3.6, 9);
  },
  hydrant(t) {
    t.walec(0, 0, 0, 1.1, 4, 'mosiadz', 3.6); t.walec(0, 0, 1, 8.4, 2.7, 'zelazo', 2.4); t.walec(0, 0, 8.4, 9.4, 3.4, 'mosiadz'); t.kula(0, 0, 9.4, 2.7, 'miedz', 2.7, 2.6); t.walec(0, 0, 11.6, 13, 0.9, 'mosiadz');
    t.pal([-4.4, 0, 5.8], [4.4, 0, 5.8], 1.3, 'zelazo'); for (const q of [-1, 1]) t.pal([q * 4.4, 0, 5.8], [q * 5, 0, 5.8], 1.7, 'mosiadz');
    t.tarcza(0, 2.9, 5.6, 1.7, 0.8, 'mosiadz'); t.baza(0, 0, 3.8, 3.8, 11);
  },
  /** Okrągły słup ogłoszeniowy: plakaty oklejają go dookoła. */
  slup(t) {
    t.walec(0, 0, 0, 2.4, 7, 'zelazo', 6.6); t.walec(0, 0, 2.4, 27, 5.8, 'plakat'); t.obrecz(0, 0, 2.8, 5.8, 0.6, 'mosiadz', 'z');
    t.walec(0, 0, 27, 28.6, 7.2, 'zelazo'); t.obrecz(0, 0, 28.6, 6.6, 0.6, 'mosiadz', 'z'); t.walec(0, 0, 28.6, 33, 6.2, 'miedz', 1.4); t.kula(0, 0, 33.6, 1.5, 'mosiadz'); t.baza(0, 0, 6.4, 6.4, 28);
  },
  studzienka(t) {
    t.walec(0, 0, 0, 0.7, 6.4, 'zelazo'); t.obrecz(0, 0, 0.7, 5.6, 0.5, 'mosiadz', 'z'); t.walec(0, 0, 0.6, 0.85, 4.8, 'napis');
    for (let i = -2; i <= 2; i++) t.pal([i * 1.9, -Math.sqrt(22 - (i * 1.9) ** 2), 0.9], [i * 1.9, Math.sqrt(22 - (i * 1.9) ** 2), 0.9], 0.45, 'zelazo');
  },
  donica(t) {
    const skrzynka = t.seed % 2 === 0;
    if (skrzynka) { t.box(0, 0, 2.6, 4.6, 3, 2.6, 'drewno', 0.2); for (const z of [0.9, 4.4]) t.box(0, 0, z, 4.9, 3.3, 0.5, 'zelazo', 0.1); }
    else { t.walec(0, 0, 0, 4.6, 2.5, 'plotno', 3.7); t.walec(0, 0, 4.4, 5.6, 4.3, 'plotno'); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; t.kula(Math.cos(a) * 2.6, Math.sin(a) * 1.8, 6.4 + t.r() * 1.4, 1.8, 'lisc', 1.6, 1.5); }
    for (let i = 0; i < 6; i++) t.kula((t.r() - 0.5) * 7, (t.r() - 0.4) * 4.4, 7.8 + t.r() * 2, 0.95, (['fiolet', 'trzon', 'sloma', 'plotno'] as Mat[])[(t.seed + (i % 3)) % 4]);
    t.baza(0, 0, 4, 3.4, 7);
  },
  donica_miedziana(t) {
    t.walec(0, 0, 0, 1, 3.4, 'zelazo'); t.kula(0, 0, 4.2, 5, 'miedz', 5, 3.8); t.walec(0, 0, 6.6, 8, 4.4, 'miedz', 4.9); t.obrecz(0, 0, 8, 4.8, 0.6, 'mosiadz', 'z'); t.walec(0, 0, 7.4, 8, 4.2, 'ziemia');
    for (const q of [-1, 1]) t.obrecz(q * 5.4, 0, 5.4, 1.4, 0.45, 'mosiadz', 'y');
    for (let i = 0; i < 7; i++) { const a = i * 0.9; t.kula(Math.cos(a) * 2.7, Math.sin(a) * 2.2, 9.4 + t.r() * 2, 2, 'lisc', 1.8, 1.6); }
    for (let i = 0; i < 4; i++) t.kula((t.r() - 0.5) * 6, 1 + t.r() * 2, 10.5 + t.r() * 2, 0.95, t.seed % 2 ? 'plotno' : 'trzon');
    t.baza(0, 0, 4.8, 4.8, 9);
  },
  skrzynki(t) {
    skrzynia(t, -6, 1, 0, 4.8, 0.25); skrzynia(t, 4, -4, 0, 5, -0.32); beczka(t, 7.6, 5, 11, 4.2);
    if (t.seed % 2) skrzynia(t, -5.4, 0.4, 9.6, 3.6, -0.4); else { t.kula(-6, 1, 10.6, 3.2, 'plotno', 2.8, 2.2); }
    t.baza(-6, 1, 5, 5, 11); t.baza(4, -4, 5.4, 5.4, 10); t.baza(7.6, 5, 4, 4, 11);
  },
  /** Automat poczty pneumatycznej: żeliwna kolumna, okienko, wrzutnia i rura w ziemię. */
  poczta(t) {
    t.box(0, 0, 0.9, 5.2, 4.4, 0.9, 'mosiadz', 0.3); t.box(0, 0, 10, 4, 3.3, 8.6, 'zelazo', 0.9); t.box(0, 0, 18.9, 4.7, 4, 0.7, 'mosiadz', 0.3); t.kula(0, 0, 19.4, 3.9, 'miedz', 3.2, 3);
    t.kula(0, 0, 22.8, 0.9, 'mosiadz'); t.box(0, 3.3, 13.8, 2.3, 0.5, 3, 'mosiadz', 0.3); t.box(0, 3.6, 13.8, 1.7, 0.5, 2.4, 'wiosko', 0.2);
    t.box(0, 3.4, 7, 2.6, 0.7, 1.9, 'mosiadz', 0.2); t.box(0, 3.9, 7.4, 1.8, 0.5, 0.42, 'napis', 0.1);
    t.pal([4, 0, 14], [7, 0, 14], 1, 'mosiadz'); t.pal([7, 0, 14], [7, 0, 0], 1, 'mosiadz'); t.obrecz(7, 0, 5, 1.2, 0.5, 'zelazo', 'z'); t.baza(0, 0, 5, 4, 19);
  },
  /** Welocyped oparty o stojak. */
  bicykl(t) {
    const kolo = (x: number, z: number, R: number) => { t.obrecz(x, 0, z, R, 0.55, 'zelazo', 'y'); for (let i = 0; i < 4; i++) { const a = i * 0.785 + 0.2; t.pal([x - Math.cos(a) * R, 0, z - Math.sin(a) * R], [x + Math.cos(a) * R, 0, z + Math.sin(a) * R], 0.22, 'mosiadz'); } t.kula(x, 0, z, 0.9, 'mosiadz'); };
    kolo(4, 8.2, 7.4); kolo(-9, 3.2, 2.7);
    t.pal([4, 0, 16.4], [-3.6, 0, 13], 0.6, 'plotno'); t.pal([-3.6, 0, 13], [-9, 0, 3.4], 0.6, 'plotno'); t.pal([4, 0, 16.6], [4, 0, 8.4], 0.55, 'zelazo');
    t.pal([4.6, -3.4, 18], [4.6, 3.4, 18], 0.5, 'mosiadz'); t.pal([4, 0, 16.4], [4.6, 0, 18], 0.5, 'mosiadz'); t.kula(-0.6, 0, 15.6, 2, 'drewno', 1.1, 0.8); t.baza(0, 0, 11, 1.2, 9);
  },
  gablota(t) {
    for (const q of [-1, 1]) { t.pal([q * 7, 0, 0], [q * 7, 0, 19], 0.9, 'drewno'); t.walec(q * 7, 0, 0, 1.4, 1.6, 'mosiadz'); }
    t.box(0, 0, 11, 6.6, 0.9, 5, 'drewno', 0.2); t.box(0, 0.8, 11, 5.8, 0.4, 4.3, 'sloje', 0.1);
    for (const [x, z, a, c, m] of [[-3.4, 12.2, 1.7, 2.2, 'trzon'], [0.8, 11.6, 1.6, 1.8, 'trzon'], [4, 12.4, 1.3, 1.6, 'sloma'], [-2, 8.6, 1.4, 1, 'plotno'], [3.4, 8.8, 1.7, 1.1, 'trzon']] as [number, number, number, number, Mat][]) t.box(x, 1.3, z, a, 0.25, c, m, 0.05);
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 9.4, (Math.abs(y) * 0.8 + (z - 20.6)) * 0.78, 19.2 - z - Math.abs(y) * 0.8, Math.abs(y) - 2.8), 'drewno', [0, 0, 19], 11);
    t.pal([-9.4, 0, 20.4], [9.4, 0, 20.4], 0.6, 'mosiadz'); t.baza(0, 0, 7.6, 1.8, 17);
  },
  /** Duży kocioł przy rurociągu: z boku zawór i rura w ziemię. */
  kociol_parowy(t) {
    kociol(t, true);
    t.pal([10, 3, 15], [15.6, 3, 15], 1.3, 'mosiadz'); t.obrecz(16, 3, 15, 3, 0.7, 'plotno', 'x'); t.kula(16, 3, 15, 1, 'mosiadz'); t.pal([-10, 2, 21], [-14, 2, 21], 1.2, 'miedz'); t.pal([-14, 2, 21], [-14, 2, 2], 1.2, 'miedz'); t.kula(-14, 2, 21, 1.5, 'mosiadz');
  },

  // ------------------------------------------------------------- dworzec
  sygnal(t) {
    t.walec(0, 0, 0, 1.4, 2.9, 'mosiadz', 2.2); t.walec(0, 0, 1.4, 15, 1.05, 'zelazo'); for (const z of [5, 10]) t.obrecz(0, 0, z, 1.1, 0.5, 'mosiadz', 'z');
    t.box(0, 0, 18.6, 2.9, 2.6, 3.4, 'mosiadz', 0.6); t.walec(0, 0, 22, 23.4, 3.8, 'miedz', 1); t.kula(0, 0, 23.8, 0.8, 'mosiadz');
    t.tarcza(0, 2.8, 18.6, 2.3, 0.7, 'zelazo'); t.kula(0, 3, 18.6, 1.9, (['plotno', 'lisc', 'swiatlo'] as Mat[])[t.seed % 3], 1.2, 1.9); t.baza(0, 0, 2.4, 2.4, 20);
  },
  zegar_peron(t) {
    t.walec(0, 0, 0, 1.6, 4, 'mosiadz', 3); t.walec(0, 0, 1.6, 14, 1.4, 'zelazo'); t.obrecz(0, 0, 8, 1.5, 0.6, 'mosiadz', 'z');
    t.tarcza(0, 0, 20, 6.2, 1.8, 'mosiadz'); t.tarcza(0, 1.6, 20, 5, 0.6, 'trzon');
    for (let i = 0; i < 8; i++) { const a = i * 0.785; t.box(Math.cos(a) * 3.9, 2.3, 20 + Math.sin(a) * 3.9, 0.4, 0.2, 0.4, 'napis', 0.05); }
    t.pal([0, 2.5, 20], [2.6, 2.5, 21.8], 0.4, 'plotno'); t.pal([0, 2.5, 20], [0, 2.5, 23], 0.35, 'napis'); t.walec(0, 0, 26, 28, 0.9, 'mosiadz'); t.obrecz(0, 0, 28.4, 1.8, 0.4, 'miedz', 'z'); t.baza(0, 0, 3.4, 3.4, 22);
  },
  /** Człon wiaty (24 px wzdłuż peronu): słup, wsporniki i szklany dach w mosiężnej ramie. */
  wiata(t) {
    t.walec(0, -4, 0, 1.6, 2.1, 'mosiadz'); t.walec(0, -4, 1.6, 25, 1.1, 'zelazo'); t.pal([0, -4, 17], [0, 3.6, 25], 0.7, 'zelazo'); t.pal([0, -4, 20], [0, -8, 25.6], 0.6, 'zelazo');
    const dach = (y: number) => 25.6 + Math.abs(y + 4) * 0.16;
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 12, Math.abs(y) - 9, Math.abs(z - dach(y)) - 0.45), 'szklo', [0, 0, 26.4], 15.5);
    for (const x of [-11.6, -4, 4, 11.6]) for (const [a, b] of [[-9, -4], [-4, 9]]) t.pal([x, a, dach(a) + 0.4], [x, b, dach(b) + 0.4], 0.55, Math.abs(x) > 6 ? 'zelazo' : 'mosiadz');
    for (const y of [-9, 9]) t.pal([-12, y, dach(y)], [12, y, dach(y)], 0.95, 'mosiadz'); t.pal([-12, -4, 25.8], [12, -4, 25.8], 0.8, 'mosiadz'); t.baza(0, -4, 1.6, 1.6, 6);
  },

  // ------------------------------------------------------------- przy trakcie
  plotek(t) {
    const zlamana = t.seed % 3 === 0;
    for (let i = -2; i <= 2; i++) { const x = i * 7, p = (t.r() - 0.5) * 1.6; t.pal([x, 0, 0], [x + p, (t.r() - 0.5) * 1.2, 9 + t.r() * 1.4], 1, 'drewno'); t.kula(x + p, 0, 9.8, 1, 'sloje', 0.9, 0.5); }
    for (let i = -2; i < 2; i++) for (const z of [3.8, 7.2]) {
      const x = i * 7;
      if (zlamana && i === 1) { if (z > 5) t.pal([x, 0.9, z], [x + 5, 3.4, 0.7], 0.7, 'sloje'); continue; }
      t.pal([x - 0.8, 0.9, z + (t.r() - 0.5)], [x + 7.8, 0.9, z + (t.r() - 0.5)], 0.72, 'sloje');
    }
    t.baza(0, 0, 15, 1.4, 6);
  },
  poidlo(t) {
    for (const q of [-1, 1]) { t.box(0, q * 3.5, 4.4, 10, 0.7, 2.5, 'drewno', 0.2); t.box(q * 9.6, 0, 4.2, 0.7, 3.8, 2.9, 'drewno', 0.2); for (const y of [-2.6, 2.6]) t.pal([q * 7.5, y, 0], [q * 7, y * 0.8, 3], 0.9, 'drewno'); t.box(q * 4.8, 0, 4.4, 0.5, 4.4, 2.7, 'zelazo', 0.1); }
    t.box(0, 0, 4, 9.4, 3.2, 1.9, 'wiosko', 0.1); t.box(-3, -0.4, 5.95, 2.4, 0.4, 0.15, 'krysztal', 0.05); t.pal([11.6, -2, 0], [11.6, -2, 11], 0.8, 'mosiadz'); t.pal([11.6, -2, 11], [8.6, -1, 10.4], 0.7, 'mosiadz'); t.baza(0, 0, 10, 4, 6);
  },
  pasnik(t) {
    for (const q of [-1, 1]) { t.pal([q * 9, -3.4, 0], [q * 8.6, 0, 17], 0.9, 'drewno'); t.pal([q * 9, 3.4, 0], [q * 8.6, 0, 17], 0.9, 'drewno'); }
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 8.2, Math.abs(y) - (z - 3.4) * 0.42 - 0.6, z - 11.6, 4 - z) * 0.85, 'sloma', [0, 0, 8], 10.5);
    for (let i = -4; i <= 4; i++) for (const q of [-1, 1]) t.pal([i * 2, q * 0.8, 4], [i * 2, q * 4.4, 12], 0.4, 'sloje');
    for (const q of [-1, 1]) t.pal([-9, q * 4.6, 12], [9, q * 4.6, 12], 0.7, 'drewno');
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 11, (Math.abs(y) * 0.62 + (z - 20)) * 0.84, 19 - Math.abs(y) * 0.62 - z, Math.abs(y) - 6.4), 'drewno', [0, 0, 18], 13); t.baza(0, 0, 9, 4, 15);
  },
  kamienie(t) {
    t.kamien(0, 0, 5 + t.r() * 2.4, 4 + t.r(), 6 + t.r() * 3); if (t.r() < 0.7) t.kamien(6 + t.r() * 2, 2, 2.8, 2.4, 2.8 + t.r()); if (t.r() < 0.5) t.kamien(-6, 2.6, 2.2, 1.9, 1.8); t.paproc(-4, 4, 4); t.baza(0, 0, 5.4, 4, 6);
  },

  // ------------------------------------------------------------- obozy i forty
  // Wioska małpoludów i gniazdo chupacabry. Jak pozostałe rekwizyty obracają się razem z mapą.
  o_totem(t) {
    t.walec(0, 0, 0, 17, 3.4, 'kora', 3);
    const pas = t.seed % 2 ? 'fiolet' : 'miedz';
    for (const z of [4, 11]) {
      t.obrecz(0, 0, z - 2, 3.1, 0.7, pas, 'z');
      for (const d of [-1, 1]) {
        t.tarcza(d * 1.5, 2.8, z + 1.5, 1.2, 0.5, 'trzon');
        t.tarcza(d * 1.5, 3.4, z + 1.5, 0.6, 0.2, 'napis');
      }
      t.kula(0, 3.4, z, 0.9, 'drewno', 1.2, 1);
    }
    for (const i of [-2, -1, 0, 1, 2]) t.pal([i, 0, 16], [i * 2.4, 0, 22 - Math.abs(i)], 1.1, i % 2 ? pas : 'lisc');
    t.baza(0, 0, 3.4, 3.4, 19);
  },
  o_kokosy(t) {
    t.kula(0, 0, 0.4, 8, 'lisc', 4, 0.6);
    for (const [x, y, z] of [[-5, 1, 3], [0, 1, 3], [-2.5, -2, 5.7]]) {
      t.kula(x, y, z, 2.8, 'kora');
      t.kula(x, y + 2.3, z + 1.4, 0.7, 'sloje');
    }
    for (let i = 0; i < 4; i++) t.pal([4 + i, 1, 1.5], [4, i - 2, 5.5], 0.9, 'sloma');
    t.baza(0, 0, 7.5, 3, 5);
  },
  o_kosci(t) {
    for (const [x, y, u, v] of [[-7, 0, 1, 3], [-7, 3, 0, -2], [1, -3, 8, -1]]) {
      t.pal([x, y, 1], [u, v, 1], 0.65, 'trzon');
      for (const [a, b] of [[x, y], [u, v]]) t.kula(a, b, 1, 1.1, 'trzon');
    }
    if (t.seed % 3 !== 1) {
      t.kula(4, 1, 3, 3.1, 'trzon', 2.6, 3.3);
      for (const d of [-1, 1]) {
        t.kula(4 + d * 1.3, 3.3, 3, 1, 'napis');
        t.pal([4 + d * 2, 1, 5], [4 + d * 4, 0, 8], 0.9, 'trzon');
      }
    }
    t.baza(0, 0, 7, 3, 2);
  },
  o_legowisko(t) {
    t.kula(0, 0, 0.5, 8, 'ziemia', 5, 1);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      t.kula(7 * Math.cos(a), 4 * Math.sin(a), 1, 1.9, t.r() < 0.5 ? 'lisc' : 'kora', 1.7, 1 + t.r());
    }
    t.baza(0, 0, 8, 5, 2);
  },
  o_skrzynia(t) { skrzynia(t, 0, 0, 0, 5, 0); t.box(0, 5, 6, 1, 0.5, 1.2, 'mosiadz', 0.1); t.baza(0, 0, 5, 5, 10); },
  o_beczka(t) { beczka(t, 0, 0, 11.5, 4.5); t.baza(0, 0, 4.2, 4.2, 11); },
  o_drewno(t) {
    for (const [x, z] of [[-6, 2.4], [0, 2.4], [6, 2.4], [-3, 6.8], [3, 6.8], [0, 11]]) { t.pal([x, -5, z], [x, 5, z], 2.3, 'kora'); t.tarcza(x, 6.6, z, 1.9, 0.9, 'sloje'); }
    t.baza(0, 0, 8, 6, 10);
  },
  o_pienek(t) { t.pal([-6, 0, 2.7], [6, 0, 2.7], 2.7, 'kora'); t.wlasna((x, y, z) => Math.max(Math.hypot(y, z - 2.7) - 2.2, Math.abs(x) - 8.9), 'sloje', [0, 0, 2.7], 9); t.pal([2, 0, 5], [3.4, 1, 7.6], 0.7, 'kora'); t.baza(0, 0, 8, 2.8, 5); },
  o_zwoje(t) { for (const [x, y, z, R] of [[-4, 0, 1.4, 4], [3.6, 1.4, 1.4, 3.8], [-0.4, 0.2, 4, 3.8]]) for (const d of [0, 1.3]) t.obrecz(x, y, z + d, R, 0.95, 'miedz', 'z'); t.baza(0, 0.5, 8, 4.4, 5); },
  o_rury(t) {
    for (const [y, z] of [[-2.2, 1.8], [2, 1.8], [0, 5]]) { t.pal([-10, y, z], [10, y, z], 1.7, 'mosiadz'); for (const x of [-9, 9]) t.obrecz(x, y, z, 1.8, 0.7, 'miedz', 'x'); t.wlasna((X, Y, Z) => Math.max(Math.hypot(Y - y, Z - z) - 1, Math.abs(X) - 11.9), 'napis', [0, y, z], 12); }
    t.wlasna((x, y, z) => Math.max(Math.abs(Math.hypot(y * 0.95, z - 3) - 4.4) - 0.45, Math.abs(x) - 0.8), 'sloma', [0, 0, 3], 6); t.baza(0, 0, 10.5, 4, 5);
  },
  /** Otwarta skrzynia: monety, mosiężne części i tryb. */
  o_lup(t) {
    t.box(0, 0, 3.2, 6, 4.4, 3.2, 'drewno', 0.2); for (const x of [-4.4, 4.4]) t.box(x, 0, 3.3, 0.7, 4.8, 3.4, 'mosiadz', 0.1);
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 6.2, Math.abs(Math.hypot(y + 5.4, z - 9.4) - 4) - 0.7, -(y + 4.6) - 5, y + 4.2 - (z - 9) * 0.5), 'drewno', [0, -5.4, 9.4], 8);
    for (let i = 0; i < 12; i++) t.kula((t.r() - 0.5) * 9, (t.r() - 0.5) * 6, 6.6 + t.r() * 1.1, 1.2, i % 4 ? 'mosiadz' : 'miedz', 1.2, 0.7);
    trybik(t, -2, 1, 8.6, 2.8, 'miedz', false, 0.3); t.kula(2.6, 0, 8.2, 1.1, 'krysztal', 1, 1.4); t.baza(0, 0, 6, 4.6, 7);
  },
  /** Kociołek na trójnogu, zupa bulgocze (trzy klatki). */
  o_gar(t) {
    const k = t.seed % 3;
    for (const [x, y] of [[-8.5, 3], [8.5, 3], [0, -7]]) t.pal([x, y, 0], [x * 0.06, y * 0.06, 22], 0.6, 'kora');
    t.pal([0, 0, 21.6], [0, 0, 15.4], 0.35, 'zelazo'); t.obrecz(0, 0, 12.6, 4.2, 0.4, 'zelazo', 'y'); t.kula(0, 0, 9, 5.4, 'zelazo', 5.4, 4); t.walec(0, 0, 10.6, 12.6, 5, 'zelazo', 5.6);
    t.walec(0, 0, 11.6, 12.4, 4.8, 'lisc'); for (let i = 0; i < 3; i++) { const a = (i + k * 0.7) * 2.1; t.kula(Math.cos(a) * 2.6, Math.sin(a) * 2.2, 12.6, 0.9 + ((i + k) % 3) * 0.3, i === k ? 'dyniowy' : 'lisc', 1, 0.7); }
    t.baza(0, 0, 5, 4, 3);
  },
  /** Pieczeń na rożnie, kręci się (trzy klatki). */
  o_rozen(t) {
    const k = (t.seed % 3) * 0.7;
    for (const q of [-1, 1]) { t.pal([q * 11, 0, 0], [q * 11, 0, 12], 0.8, 'kora'); t.pal([q * 11, 0, 11.4], [q * 12.4, 1, 14], 0.6, 'kora'); t.pal([q * 11, 0, 11.4], [q * 10, -1, 14], 0.6, 'kora'); }
    t.pal([-13, 0, 12.6], [13, 0, 12.6], 0.45, 'zelazo'); t.pal([13, 0, 12.6], [13, Math.cos(k * 3) * 2, 12.6 + Math.sin(k * 3) * 2], 0.4, 'zelazo');
    t.kula(0, 0, 12.6, 6.4, 'ruda', 3.6, 3.4); t.kula(-5, 0, 12.6, 2.6, 'ruda', 2.2, 2.1);
    for (const [x, a] of [[4.6, 0], [4.6, 2.4], [-3, 1.1], [-3, 3.5]]) t.pal([x, Math.cos(a + k) * 3, 12.6 + Math.sin(a + k) * 3], [x + 1.4, Math.cos(a + k) * 5, 12.6 + Math.sin(a + k) * 5], 0.8, 'ruda');
    t.baza(0, 0, 6, 2, 3);
  },
  /** Strażnica: cztery nogi ze stężeniami, pomost z barierką, daszek z desek i latarnia. */
  o_wieza(t) {
    for (const x of [-1, 1]) for (const y of [-1, 1]) t.pal([x * 9.5, y * 8, 0], [x * 7.4, y * 6.2, 29], 1.15, 'kora');
    for (const y of [-1, 1]) { t.pal([-9, y * 7.6, 4], [7.8, y * 6.6, 24], 0.6, 'drewno'); t.pal([9, y * 7.6, 4], [-7.8, y * 6.6, 24], 0.6, 'drewno'); }
    for (let i = 0; i < 6; i++) t.pal([-3, 8.2 - i * 0.2, 3 + i * 4.4], [2.4, 8.2 - i * 0.2, 3 + i * 4.4], 0.5, 'sloje'); for (const x of [-3, 2.4]) t.pal([x, 8.4, 0], [x, 7.2, 29], 0.55, 'drewno');
    t.box(0, 0, 29.4, 9.8, 8.4, 0.8, 'sloje', 0.1);
    for (const y of [-1, 1]) t.box(0, y * 8, 33.6, 9.6, 0.4, 1.9, 'drewno', 0.1); for (const x of [-1, 1]) t.box(x * 9.4, 0, 33.6, 0.4, 8, 1.9, 'drewno', 0.1);
    for (const x of [-1, 1]) for (const y of [-1, 1]) t.pal([x * 9, y * 7.6, 30], [x * 9, y * 7.6, 43], 0.8, 'kora');
    t.wlasna((x, y, z) => Math.max(Math.abs(x) - 11.6, (Math.abs(y) * 0.6 + (z - 50)) * 0.86, 48.4 - Math.abs(y) * 0.6 - z, Math.abs(y) - 10.4), 'drewno', [0, 0, 46], 16); t.pal([-11.6, 0, 50], [11.6, 0, 50], 0.8, 'kora');
    t.pal([9.4, 8, 42], [10.8, 9.6, 41], 0.4, 'zelazo'); t.box(10.8, 9.6, 38.6, 1, 1, 1.5, 'swiatlo', 0.3); t.walec(10.8, 9.6, 40.1, 41.2, 1.5, 'mosiadz', 0.4);
    t.baza(0, 0, 9, 8, 14);
  },
  /** Głaz rumowiska: promień ok. 6, skala z planu. */
  o_glaz(t) { t.kamien(0, 0, 6, 5, 8 + t.r() * 3); if (t.r() < 0.6) t.kamien(t.r() < 0.5 ? -5 : 5, 2.4, 2.6, 2.2, 3); t.baza(0, 0, 6, 5, 8); },
  f_woz(t) {
    const kolo = (x: number, y: number) => { t.obrecz(x, y, 6, 5.2, 0.8, 'drewno', 'y'); for (let i = 0; i < 3; i++) { const a = i * 1.047; t.pal([x - Math.cos(a) * 5, y, 6 - Math.sin(a) * 5], [x + Math.cos(a) * 5, y, 6 + Math.sin(a) * 5], 0.4, 'sloje'); } t.kula(x, y, 6, 1.5, 'mosiadz', 1.4, 1.5); };
    for (const x of [-10, 10]) { kolo(x, 9); kolo(x, -9); t.pal([x, -9, 6], [x, 9, 6], 0.7, 'zelazo'); }
    t.box(0, 0, 8.4, 17, 7, 0.8, 'drewno', 0.1); for (const y of [-7, 7]) { t.box(0, y, 12.2, 17, 0.5, 3, 'drewno', 0.1); for (let i = -2; i <= 2; i++) t.box(i * 7.4, y * 1.06, 12, 0.7, 0.6, 3.6, 'sloje', 0.1); } for (const x of [-17, 17]) t.box(x, 0, 12, 0.5, 7, 2.8, 'drewno', 0.1);
    t.pal([-17, 2, 8], [-25, 2, 3], 0.8, 'sloje'); t.pal([-17, -2, 8], [-25, -2, 3], 0.8, 'sloje');
    skrzynia(t, -10, 0, 9.2, 4.8, 0.1); skrzynia(t, 0.6, -1, 9.2, 5.4, -0.14); t.wlasna((X, Y, Z) => Math.max(Math.hypot(X - 11, Y) - 4.2 * (1 - 0.16 * ((Z - 9.2) / 5.5 - 1) ** 2), Math.abs(Z - 14.7) - 5.5), 'drewno', [11, 0, 14.7], 7.5); for (const z of [11.4, 18]) t.obrecz(11, 0, z, 4, 0.5, 'zelazo', 'z');
    t.baza(0, 0, 17, 9, 14);
  },
  /** Ciepła maszyna krasnoludów: kocioł z obracającym się trybem; klatka 4 = wygaszona. */
  f_maszyna(t) {
    const k = (t.seed - 1) % 5, stoi = k === 4;
    kociol(t, !stoi); t.pal([9, 4, 17], [14, 4, 17], 1.4, 'zelazo'); trybik(t, 14.6, 4, 17, 6.6, 'miedz', true, stoi ? 0 : k * 0.196); t.kula(15.4, 4, 17, 1.8, 'mosiadz');
    t.pal([-10, 2, 21], [-14, 2, 21], 1.2, 'miedz'); t.pal([-14, 2, 21], [-14, 2, 2], 1.2, 'miedz');
  },
  /** Drezyna parowa na kawałku toru; klatka 4 = wygaszona. */
  f_drezyna(t) {
    const k = (t.seed - 1) % 5, stoi = k === 4, a = stoi ? 0 : [0.3, 0, -0.3, 0][k];
    for (let i = -4; i <= 4; i++) t.box(i * 5.4, 0, 0.5, 1.3, 9, 0.5, 'drewno', 0.1); for (const y of [-6, 6]) t.box(0, y, 1.5, 24, 0.6, 0.7, 'zelazo', 0.1);
    for (const x of [-10, 10]) for (const y of [-6, 6]) { t.obrecz(x, y, 5, 3, 0.8, 'zelazo', 'y'); t.kula(x, y, 5, 1.4, 'mosiadz', 1, 1.4); }
    t.box(0, 0, 8.4, 16, 7, 0.9, 'sloje', 0.1); t.walec(-9, 0, 9, 21, 4.4, 'miedz'); t.kula(-9, 0, 21, 4.4, 'miedz', 4.4, 2.4); t.obrecz(-9, 0, 13, 4.5, 0.6, 'mosiadz', 'z'); t.obrecz(-9, 0, 19, 4.5, 0.6, 'mosiadz', 'z');
    t.walec(-10, -1, 22, 31, 1.5, 'zelazo', 1.9); t.box(-9, 4.2, 12.6, 2.4, 0.7, 1.9, stoi ? 'napis' : 'swiatlo', 0.2); t.tarcza(-8, 4.5, 17, 1.6, 0.7, 'trzon');
    t.pal([1, 0, 9], [1, 0, 17], 1, 'zelazo'); t.pal([1 - Math.cos(a) * 7, 0, 17 - Math.sin(a) * 7], [1 + Math.cos(a) * 7, 0, 17 + Math.sin(a) * 7], 0.8, 'drewno'); for (const q of [-1, 1]) t.pal([1 + q * Math.cos(a) * 7, -2.4, 17 + q * Math.sin(a) * 7], [1 + q * Math.cos(a) * 7, 2.4, 17 + q * Math.sin(a) * 7], 0.6, 'mosiadz');
    skrzynia(t, 11, 0, 9.2, 3.9, 0.1); t.kula(11, 0, 16.8, 5, 'plotno', 4.6, 1.6); t.baza(0, 0, 17, 7, 10);
  },
  /** Schody na mur: drewniane stopnie w górę, od patrzącego. */
  f_schody(t) {
    for (let i = 0; i < 8; i++) t.box(0, 9 - i * 2.9, 1.5 + i * 2.7, 7.4, 1.9, 0.7, 'sloje', 0.1);
    for (const x of [-7.4, 7.4]) { t.pal([x, 10.6, 0.8], [x, -12, 21.8], 0.9, 'drewno'); t.pal([x, 10.6, 0], [x, 10.6, 9], 0.7, 'drewno'); t.pal([x, -11.6, 0], [x, -11.6, 29], 0.9, 'kora'); t.pal([x, 10.6, 8.6], [x, -11.6, 29], 0.6, 'drewno'); t.pal([x, -1, 0], [x, -1, 11], 0.7, 'kora'); }
    t.baza(0, -2, 7, 9, 10);
  },
};
