// Bajkowe i steampunkowe dekoracje (właściciel, 25.12.2026: „nie po 5, tylko po 20 – rusz wyobraźnię”). Każda to kilka
// prostych brył w px świata (bohater ma 24), rysuje je silnik src/loch/wejscieBryla.ts. +y = przód, z = w górę.
import type { Mat } from '../loch/wejscieBryla';

export type TypBajkowy = 'luk' | 'oczko' | 'tiara' | 'ksiega' | 'kociol' | 'miotly' | 'jajo' | 'olbrzym' | 'kwiaty' | 'drzwi' | 'ksiezyc' | 'slimak' | 'czajnik' | 'dynia' | 'lewitujacy';
export type TypParowy = 'pompa' | 'gramofon' | 'zegar' | 'batyskaf' | 'boja' | 'skrzynie' | 'balon' | 'kret' | 'telegraf' | 'traktor' | 'zraszacz' | 'sowa' | 'latarnia' | 'samowar' | 'organy';

type V = [number, number, number];
/** Narzędzia modelarza: wszystkie wymiary przed skalowaniem. */
export interface Narzedzia {
  seed: number;
  r: () => number;
  /** Dowolna bryła: funkcja odległości, materiał, środek i promień. */
  wlasna(d: (x: number, y: number, z: number) => number, m: Mat, c: V, r: number): void;
  pal(a: V, b: V, g: number, m: Mat): void;
  box(x: number, y: number, z: number, a: number, b: number, c: number, m: Mat, zaok?: number): void;
  /** Elipsoida o półosiach a, b, c. */
  kula(x: number, y: number, z: number, a: number, m: Mat, b?: number, c?: number): void;
  /** Pionowy walec albo stożek od z0 (promień r0) do z1 (promień r1). */
  walec(x: number, y: number, z0: number, z1: number, r0: number, m: Mat, r1?: number): void;
  /** Tarcza zwrócona do patrzącego. */
  tarcza(x: number, y: number, z: number, r: number, gr: number, m: Mat): void;
  /** Obręcz: os 'y' = zwrócona do patrzącego, 'z' = leżąca, 'x' = bokiem. */
  obrecz(x: number, y: number, z: number, R: number, g: number, m: Mat, os?: 'x' | 'y' | 'z'): void;
  kamien(x: number, y: number, rx: number, ry: number, h: number): void;
  baza(x: number, y: number, rx: number, ry: number, h: number): void;
  paproc(x: number, y: number, n: number): void;
  bluszcz(x: number, y: number, z: number, n: number): void;
  swieci(x: number, y: number, z: number): void;
}

const kolo = (t: Narzedzia, x: number, y: number, z: number, R: number, m: Mat, os: 'x' | 'y' = 'y') => {
  t.obrecz(x, y, z, R, 0.9, m, os);
  for (let i = 0; i < 3; i++) { const a = i * 1.047 + 0.3, u = Math.cos(a) * R, w = Math.sin(a) * R; t.pal(os === 'y' ? [x - u, y, z - w] : [x, y - u, z - w], os === 'y' ? [x + u, y, z + w] : [x, y + u, z + w], 0.5, m); }
  t.kula(x, y, z, 1.3, 'mosiadz');
};

export const MODELE: Record<TypBajkowy | TypParowy, (t: Narzedzia) => void> = {
  // ------------------------------------------------------------- bajkowe
  /** Dwa młode drzewa splecione w bramę, u szczytu wisi lampion. */
  luk(t) {
    for (const q of [-1, 1]) {
      t.pal([q * 11, 0, 0], [q * 12, 0, 9], 1.8, 'kora'); t.pal([q * 12, 0, 9], [q * 9, 0, 18], 1.5, 'kora'); t.pal([q * 9, 0, 18], [q * 1, 0, 24], 1.1, 'kora');
      for (let i = 0; i < 6; i++) { const u = i / 5; t.kula(q * (12.5 - u * u * 11), (t.r() - 0.5) * 3, 9 + u * 16, 2.6 + t.r() * 1.4, 'lisc', 2.4, 2.2); }
      t.baza(q * 11, 0, 3, 2.5, 16);
    }
    for (let i = 0; i < 5; i++) t.kula(-9 + i * 4.6, 2.2, 20 + Math.sin(i * 2) * 3, 1, i % 2 ? 'fiolet' : 'trzon');
    t.pal([0, 0, 23], [0, 0, 19], 0.4, 'zelazo'); t.kula(0, 0, 17.4, 1.9, 'swiatlo'); t.swieci(0, 0, 17);
    t.paproc(-14, 3, 5); t.paproc(14, 3, 4);
  },
  /** Oczko wodne, które świeci od spodu; na liściu siedzi żaba w koronie. */
  oczko(t) {
    t.wlasna((x, y, z) => Math.max((Math.hypot(x / 13, y / 9) - 1) * 9, Math.abs(z - 0.4) - 0.4), 'krysztal', [0, 0, 0], 14);
    for (let i = 0; i < 13; i++) { const a = i * 0.483; t.kamien(Math.cos(a) * 14.5, Math.sin(a) * 10.5, 2.4 + t.r(), 2, 1.8 + t.r() * 1.4); }
    t.walec(-4, 1, 0.6, 1.4, 3.2, 'lisc'); t.walec(5, -3, 0.6, 1.3, 2.6, 'lisc'); t.walec(3, 4, 0.6, 1.3, 2, 'lisc');
    t.kula(-4, 1, 3, 1.9, 'lisc', 1.6, 1.6); for (const q of [-1, 1]) t.kula(-4 + q * 0.9, 1.8, 4.6, 0.8, 'trzon'); t.walec(-4, 0.6, 5, 6.6, 1.1, 'mosiadz', 1.5);
    t.kula(5, -3, 2.4, 1.4, 'fiolet', 1.4, 1);
    for (const x of [-12, 11]) for (let i = 0; i < 3; i++) { t.pal([x + i, -8, 0], [x + i * 1.6 - 1, -9, 8 + i * 2], 0.4, 'lisc'); t.kula(x + i * 1.6 - 1, -9, 9 + i * 2, 0.8, 'kora', 0.8, 1.6); }
    t.baza(0, 0, 14, 10, 2); t.swieci(0, 0, 2);
  },
  /** Zgubiony kapelusz czarodzieja, wielki jak namiot. Spod ronda wystaje światło. */
  tiara(t) {
    t.walec(0, 0, 0.6, 2, 13, 'fiolet', 12.2);
    t.walec(0, 0, 1, 11, 8.4, 'fiolet', 5.6); t.pal([0, 0, 11], [3, 0, 17], 4, 'fiolet'); t.pal([3, 0, 17], [8, 0, 20], 2.4, 'fiolet'); t.pal([8, 0, 20], [11, 0, 18], 1.2, 'fiolet');
    t.walec(0, 0, 2.4, 5, 8.6, 'mosiadz', 8.1); t.box(0, 8, 3.7, 2, 0.8, 1.9, 'swiatlo', 0.2);
    for (const [x, y, z] of [[-3, 6.4, 8], [3.6, 5.6, 9.5], [1, 5, 13]]) t.kula(x, y, z, 0.9, 'swiatlo');
    t.baza(0, 0, 11, 9, 14); t.swieci(0, 8, 4);
  },
  /** Otwarta księga na pniu, świeca i okulary; strony same się przewracają, gdy nikt nie patrzy. */
  ksiega(t) {
    t.walec(0, 0, 0, 8, 6.4, 'kora', 5.6); t.walec(0, 0, 8, 8.6, 5, 'sloje');
    for (const q of [-1, 1]) t.wlasna((x, y, z) => { const u = q * x, zz = 10.6 + u * 0.14 - Math.max(0, u - 5) * 0.4; return Math.max(Math.abs(u - 4) - 4, Math.abs(y - 0.5) - 5.4, Math.abs(z - zz) - 0.9) * 0.8; }, 'trzon', [q * 4, 0.5, 11], 8);
    t.box(0, 0.5, 9.3, 8.8, 6, 0.5, 'plotno', 0.2); t.pal([0, 6, 11], [0.6, 8.6, 6], 0.5, 'plotno');
    t.walec(-7.6, -5, 9, 14, 1.2, 'trzon'); t.kula(-7.6, -5, 15.6, 0.9, 'swiatlo', 0.9, 1.5); t.swieci(-7.6, -5, 15);
    t.baza(0, 0, 7, 6, 11); t.paproc(8, 5, 4);
  },
  /** Kociołek nad ogniem, w środku coś zielonego i chyba żywego. */
  kociol(t) {
    for (const [x, y] of [[-8, 4], [8, 4], [0, -7]]) t.pal([x, y, 0], [0, 0, 21], 0.8, 'kora');
    t.pal([0, 0, 20], [0, 0, 14], 0.4, 'zelazo');
    t.wlasna((x, y, z) => Math.max(Math.hypot(x, y, (z - 8) * 1.05) - 6.2, z - 11.4), 'zelazo', [0, 0, 8], 7);
    t.obrecz(0, 0, 11.4, 5.6, 0.9, 'zelazo', 'z'); t.walec(0, 0, 10.6, 11.6, 4.8, 'runa');
    for (const [x, y] of [[-2, 1], [1.6, -1], [0.6, 2.4]]) t.kula(x, y, 12, 1.1, 'runa');
    for (const a of [0.3, 1.4, 2.5]) t.pal([Math.cos(a) * 7, Math.sin(a) * 5, 0.8], [-Math.cos(a) * 7, -Math.sin(a) * 5, 0.8], 1, 'kora');
    for (const [x, y] of [[-2.4, 4.6], [1.6, 5.4], [4, 3.4]]) t.kula(x, y, 2, 1.3, 'swiatlo', 1.1, 2);
    t.baza(0, 0, 7, 6, 12); t.swieci(0, 4, 3);
  },
  /** Parking dla mioteł: stojak, trzy miotły i szyld z cennikiem. */
  miotly(t) {
    for (const x of [-11, 11]) t.pal([x, 0, 0], [x, 0, 13], 1.1, 'drewno');
    t.pal([-12, 0, 11.4], [12, 0, 11.4], 0.9, 'drewno');
    for (const [x, q, m] of [[-6.5, 1, 'sloma'], [0, -0.6, 'kora'], [6, 1.4, 'sloma']] as const) {
      t.pal([x, 4, 6], [x + q, -1, 24], 0.65, 'sloje');
      t.walec(x - q * 0.1, 4.6, 0.4, 7, 2.9, m, 1.1); t.obrecz(x, 4, 6.6, 1.2, 0.5, 'plotno', 'z');
    }
    t.box(12.4, 1.6, 14.6, 3.6, 0.5, 2.7, 'sloje', 0.2); t.box(12.4, 2.2, 15.2, 2.4, 0.3, 0.35, 'kora', 0.1); t.box(12.4, 2.2, 13.8, 1.8, 0.3, 0.35, 'kora', 0.1);
    t.baza(0, 1, 12, 4, 9);
  },
  /** Wielkie nakrapiane jajo w gnieździe z konarów. Jest ciepłe. */
  jajo(t) {
    for (let i = 0; i < 15; i++) { const a = i * 0.419 + t.r() * 0.2, b = a + 1 + t.r() * 0.5, R = 9.5 + t.r() * 2.5; t.pal([Math.cos(a) * R, Math.sin(a) * R * 0.75, 0.8 + t.r() * 3], [Math.cos(b) * R, Math.sin(b) * R * 0.75, 1.6 + t.r() * 3.4], 0.9, t.r() < 0.5 ? 'kora' : 'drewno'); }
    t.wlasna((x, y, z) => { const u = (z - 10) / 10, g = 6.8 * (1 - u * 0.16); return (Math.hypot(x / g, y / g, u) - 1) * 6; }, 'kapelusz', [0, 0, 10], 10.5);
    t.kula(4.6, 4.6, 2, 1.6, 'trzon', 1.2, 0.8); t.baza(0, 0, 11, 8, 15); t.swieci(0, 4, 6);
  },
  /** Kamienny olbrzym zasnął dawno temu: z trawy wystaje głowa i jedna dłoń. */
  olbrzym(t) {
    t.kula(0, -2, 7, 10.5, 'skala', 8.4, 11); t.box(0, 6, 7.5, 1.9, 2.6, 3, 'skala', 1.2); t.box(0, 4.4, 12, 7.6, 2.2, 1.4, 'skala', 0.9);
    for (const q of [-1, 1]) { t.box(q * 4.2, 6, 10, 2, 0.6, 0.55, 'zelazo', 0.2); t.kula(q * 10, -1, 7.4, 2, 'skala', 2, 3); }
    t.box(0, 6.4, 3, 4, 0.7, 0.6, 'zelazo', 0.2);
    for (let i = 0; i < 9; i++) t.kula((t.r() - 0.5) * 15, -3 + (t.r() - 0.5) * 9, 16.4 - Math.abs(t.r() - 0.5) * 3, 2.4 + t.r() * 1.6, 'lisc', 2.4, 1.8);
    for (let i = 0; i < 4; i++) t.pal([13 + i * 2, 8, 0], [12.4 + i * 2.1, 6.4, 4.4 - Math.abs(i - 1.4)], 1.05, 'skala');
    t.baza(0, 0, 11, 9, 16); t.baza(16, 8, 5, 2.4, 4); t.paproc(-11, 6, 6); t.paproc(5, 10, 4);
  },
  /** Kwiaty wyższe od człowieka, każdy patrzy w inną stronę. */
  kwiaty(t) {
    const kwiat = (x: number, y: number, h: number, R: number, m: Mat, q: number) => {
      t.pal([x, y, 0], [x + q * 0.5, y, h * 0.55], 0.8, 'lisc'); t.pal([x + q * 0.5, y, h * 0.55], [x + q, y + 0.6, h], 0.7, 'lisc');
      for (const u of [-1, 1]) t.wlasna((X, Y, Z) => (Math.hypot((X - x - u * 2.8) / 3, (Y - y) / 1.2, (Z - h * 0.3 - (X - x) * u * 0.5) / 0.9) - 1) * 0.8, 'lisc', [x + u * 2.8, y, h * 0.36], 4);
      for (let i = 0; i < 7; i++) { const a = i * 0.898; t.kula(x + q + Math.cos(a) * R * 0.72, y + 1.2, h + Math.sin(a) * R * 0.72, R * 0.46, m, 0.8, R * 0.46); }
      t.kula(x + q, y + 2, h, R * 0.42, 'mosiadz', 1.2, R * 0.42); t.baza(x, y, 1.6, 1.4, h);
    };
    kwiat(-9, 1, 17, 5, 'fiolet', -1); kwiat(1, -2, 25, 6, 'kapelusz', 1.4); kwiat(9.6, 3, 14, 4.4, 'trzon', 1); kwiat(-3, 6, 9, 3.2, 'dyniowy', 0);
  },
  /** Drzwi donikąd: sama framuga w trawie, przez szparę świeci. */
  drzwi(t) {
    for (const q of [-1, 1]) t.box(q * 6.4, 0, 12.5, 1.4, 1.8, 12.5, 'jasny', 0.3);
    t.box(0, 0, 26, 9, 2.2, 1.6, 'jasny', 0.4); t.box(0, 0.6, 28.4, 3, 1.4, 1.2, 'mosiadz', 0.5); t.box(0, 1.4, 0.7, 9, 3.4, 0.8, 'mur', 0.3);
    t.wlasna((x, y, z) => { const u = x + 5, X = u * 0.93 + (y - 0.4) * 0.36, Y = -u * 0.36 + (y - 0.4) * 0.93; return Math.max(Math.abs(X - 4.8) - 4.7, Math.abs(Y) - 0.6, Math.abs(z - 12.8) - 11.4); }, 'wiosko', [-0.8, 1.6, 12.8], 13);
    t.box(0, -1, 12.6, 4.9, 0.4, 11.6, 'swiatlo', 0.1); t.kula(2.8, 4.6, 12, 0.9, 'mosiadz');
    t.box(1, 8, 0.6, 4.4, 2.2, 0.5, 'plotno', 0.2); t.baza(0, 0, 8, 2.6, 22); t.swieci(3, 1, 11);
  },
  /** Księżyc na haku pasterskim, ściągnięty niżej, żeby było jaśniej. */
  ksiezyc(t) {
    t.pal([-4, 0, 0], [-4, 0, 22], 1, 'zelazo'); t.pal([-4, 0, 22], [-1, 0, 27], 0.9, 'zelazo'); t.pal([-1, 0, 27], [4, 0, 27], 0.8, 'zelazo'); t.pal([4, 0, 27], [5, 0, 24], 0.6, 'zelazo');
    t.wlasna((x, y, z) => Math.max(Math.hypot(x - 5, y * 1.6, z - 18) - 5.6, 5.2 - Math.hypot(x - 8, y * 0.7, z - 19)), 'swiatlo', [5, 0, 18], 6);
    for (const [x, z] of [[10.4, 22], [9.6, 14]]) { t.pal([4, 0, 27], [x, 0, z + 1], 0.25, 'zelazo'); t.kula(x, 0, z, 0.9, 'swiatlo'); }
    t.walec(-4, 0, 0, 2.4, 3.2, 'mur', 2.2); t.baza(-4, 0, 3, 2.4, 20); t.swieci(4, 0, 18);
  },
  /** Ślimak z domem na grzbiecie: komin, okno i skrzynka na listy. */
  slimak(t) {
    t.pal([-11, 0, 2], [9, 0, 2.4], 2.6, 'sloma'); t.pal([9, 0, 2.4], [13, 0.6, 8], 2.1, 'sloma');
    for (const q of [-1, 1]) { t.pal([13, 0.6 + q, 9], [15, 0.6 + q * 2, 14], 0.45, 'sloma'); t.kula(15, 0.6 + q * 2, 14.4, 1, 'kora'); }
    t.wlasna((x, y, z) => { const X = x + 1, Z = z - 11, rr = Math.hypot(X, Z), a = Math.atan2(Z, X); return (Math.hypot(rr, y * 1.45) - 8.6 - 0.55 * Math.cos(rr * 1.7 - a)) * 0.7; }, 'dyniowy', [-1, 0, 11], 10);
    t.tarcza(-1.6, 5.4, 10, 2.4, 1.2, 'drewno'); t.tarcza(-1.6, 5.9, 10, 1.6, 1.2, 'swiatlo');
    t.pal([-5, -1, 17], [-5.6, -1, 23], 1.3, 'miedz'); t.box(-5.6, -1, 23.4, 1.9, 1.9, 0.6, 'mosiadz', 0.3);
    t.baza(0, 0, 13, 4.6, 14); t.swieci(-1.6, 6, 10);
  },
  /** Podwieczorek dla kogoś dużego: imbryk, filiżanki i niedojedzone ciastko. */
  czajnik(t) {
    t.walec(0, 0, 0, 6.6, 1.8, 'drewno'); t.walec(0, 0, 6.6, 7.6, 12, 'trzon'); t.walec(0, 0, 7.6, 7.9, 9, 'plotno');
    t.kula(-1, -1.4, 13, 5.2, 'wiosko', 5, 4.8); t.walec(-1, -1.4, 17.2, 18.4, 3, 'wiosko', 1.4); t.kula(-1, -1.4, 19.2, 1, 'mosiadz');
    t.pal([3.6, -1.4, 12], [8, -1.4, 16.6], 1.1, 'wiosko'); t.obrecz(-6.4, -1.4, 13, 2.8, 0.7, 'wiosko', 'y');
    for (const [x, y] of [[-6, 5.4], [6, 4.6]]) { t.walec(x, y, 7.9, 8.4, 2.9, 'trzon'); t.walec(x, y, 8.4, 11, 1.5, 'trzon', 2.2); t.walec(x, y, 10.6, 11.1, 1.6, 'kora'); }
    t.box(0.6, 6.6, 8.7, 1.8, 1.3, 0.9, 'dyniowy', 0.4); t.kula(0.6, 6.6, 10, 0.7, 'kapelusz');
    t.baza(0, 0, 10, 8, 12);
  },
  /** Dynia, w której ktoś zamieszkał: drzwi, dwa okna i dym z ogonka. */
  dynia(t) {
    t.wlasna((x, y, z) => { const a = Math.atan2(y, x), R = 11.4 * (1 - 0.1 * Math.abs(Math.sin(a * 5))); return (Math.hypot(Math.hypot(x, y) / R, (z - 7.6) / 8.2) - 1) * 7; }, 'dyniowy', [0, 0, 7.6], 12.5);
    t.pal([0, 0, 15], [1, 0, 19], 1.5, 'lisc'); t.pal([1, 0, 19], [4, 0, 20.6], 1, 'lisc');
    t.wlasna((x, y, z) => Math.max((z > 5.4 ? Math.hypot(x, z - 5.4) : Math.abs(x)) - 2.9, Math.abs(y - 10) - 1.6), 'drewno', [0, 10, 4], 6); t.kula(1.6, 12, 4.4, 0.6, 'mosiadz');
    for (const q of [-1, 1]) { t.tarcza(q * 6.4, 8, 8.6, 1.7, 1.6, 'swiatlo'); }
    for (const x of [-13, 12]) t.kula(x, 5, 2, 2.6, 'dyniowy', 2.4, 2);
    t.pal([4, 0, 20], [-10, 4, 0.6], 0.4, 'lisc'); t.baza(0, 0, 11.4, 9.6, 13); t.swieci(6, 9, 8);
  },
  /** Kawałek łąki, który odczepił się od ziemi i wisi. Pod nim został krąg jasnej trawy. */
  lewitujacy(t) {
    t.wlasna((x, y, z) => { const u = (15 - z) / 8, R = 9.4 * Math.sqrt(Math.max(0.02, 1 - Math.max(0, u) ** 1.4)); return Math.max((Math.hypot(x, y * 1.25) - R) * 0.6, z - 15, 7 - z); }, 'skala', [0, 0, 11], 11);
    t.walec(0, 0, 14.6, 16, 9.6, 'lisc', 8.8);
    t.pal([2, -1, 16], [3, -1, 22], 0.9, 'kora'); for (const [x, z, R] of [[1, 24, 3.4], [5, 23, 2.8], [3, 27, 2.6]]) t.kula(x, -1, z, R, 'lisc', R * 0.8, R * 0.8);
    t.box(-4.6, 1, 17.6, 1.9, 1.6, 1.6, 'jasny', 0.2); t.walec(-4.6, 1, 19.2, 21.6, 2.9, 'plotno', 0.3); t.box(-4.6, 2.6, 17.4, 0.6, 0.4, 0.8, 'swiatlo', 0.1);
    t.obrecz(0, 0, 0.3, 9, 0.7, 'runa', 'z'); for (const [x, y, z] of [[-7, 3, 4], [8, 2, 6], [3, 5, 3]]) t.kula(x, y, z, 1.2, 'skala');
    t.baza(0, 0, 9, 7, 14); t.swieci(0, 0, 3);
  },
  // ------------------------------------------------------------- steampunk
  /** Ręczna pompa z kołem zamachowym i kamiennym korytem. */
  pompa(t) {
    t.walec(-4, -1, 0, 16, 2.4, 'zelazo', 2); for (const z of [1, 8, 15]) t.walec(-4, -1, z, z + 1.4, 3, 'mosiadz'); t.kula(-4, -1, 17.4, 2.2, 'miedz');
    t.pal([-4, -1, 12], [1.6, 2, 12], 1.1, 'miedz'); t.pal([1.6, 2, 12], [2, 2.4, 9.4], 1.1, 'miedz'); t.pal([-4, -1, 17], [-11, -1, 22], 0.8, 'zelazo');
    kolo(t, -8, 2.4, 8, 4.6, 'miedz');
    t.wlasna((x, y, z) => Math.max(Math.abs(x - 4.6) - 6, Math.abs(y - 3) - 3.4, z - 4.4, -Math.max(Math.abs(x - 4.6) - 4.8, Math.abs(y - 3) - 2.2, 2 - z)), 'mur', [4.6, 3, 2], 8); t.box(4.6, 3, 2.6, 4.8, 2.2, 0.5, 'krysztal', 0.1);
    t.baza(-5, 0, 5, 3.4, 14); t.baza(5, 3, 6.4, 3.6, 5);
  },
  /** Gramofon z tubą na skrzyni po herbacie. */
  gramofon(t) {
    t.box(0, 0, 4, 6.4, 5, 4, 'drewno', 0.4); t.box(0, 0, 9.4, 5, 4.4, 1.6, 'sloje', 0.5); t.walec(0, 0.6, 11, 11.7, 4, 'zelazo'); t.walec(0, 0.6, 11.7, 12, 1.3, 'plotno');
    t.pal([-4.4, -3, 11], [-4.8, -3, 17], 0.9, 'mosiadz'); t.pal([-4.8, -3, 17], [-1.6, 0, 20], 1.2, 'mosiadz');
    t.wlasna((x, y, z) => { const u = (x + 1.6) * 0.62 + y * 0.6 + (z - 20) * 0.5, w = Math.hypot(x + 1.6 - u * 0.62, y - u * 0.6, z - 20 - u * 0.5), R = 1.1 + Math.max(0, u) ** 1.6 * 0.12; return Math.max(Math.abs(w - R) - 0.7, u - 10.5, -u) * 0.6; }, 'mosiadz', [2, 3.4, 23], 11);
    t.pal([5.4, 1, 9.6], [8.4, 1, 9.6], 0.5, 'zelazo'); t.pal([8.4, 1, 9.6], [8.4, 1, 7], 0.6, 'mosiadz'); t.baza(0, 0, 7, 5.6, 14);
  },
  /** Zegar szafkowy wyniesiony na dwór; chodzi, ale o innej porze. */
  zegar(t) {
    t.box(0, 0, 2, 5.6, 4, 2, 'kora', 0.4); t.box(0, 0, 13, 4, 3, 10, 'drewno', 0.4); t.box(0, 0, 25, 5.2, 3.8, 4.4, 'drewno', 0.6);
    t.wlasna((x, y, z) => Math.max(Math.abs(x) * 0.8 + (z - 29) - 4.4, 29 - z, Math.abs(y) - 3.6) * 0.75, 'kora', [0, 0, 30], 7); t.kula(0, 0, 34, 1.1, 'mosiadz');
    t.tarcza(0, 3.8, 25, 3.7, 0.7, 'mosiadz'); t.tarcza(0, 4.4, 25, 3, 0.7, 'trzon'); t.box(0.2, 5.2, 26, 0.35, 0.3, 1.3, 'zelazo', 0.1); t.box(0.9, 5.2, 24.8, 1, 0.3, 0.35, 'zelazo', 0.1);
    t.box(0, 3.1, 13, 2.6, 0.4, 7.6, 'zelazo', 0.2); t.pal([0, 3.6, 19], [1, 3.6, 10], 0.35, 'mosiadz'); t.tarcza(1.1, 3.8, 9, 1.6, 0.5, 'mosiadz');
    t.bluszcz(-3.6, 3.4, 20, 9); t.baza(0, 0, 6, 4.4, 24);
  },
  /** Miedziany batyskaf wyrzucony na brzeg, z trzema okrągłymi oknami. */
  batyskaf(t) {
    t.kula(0, 0, 9.4, 11, 'miedz', 8, 8.4); for (const x of [-6, 0, 6]) t.wlasna((X, Y, Z) => Math.max((Math.hypot(X / 11.5, Y / 8.5, (Z - 9.4) / 8.9) - 1) * 8, Math.abs(X - x) - 0.6), 'mosiadz', [x, 0, 9.4], 10);
    for (const x of [-3.2, 3.2]) { t.tarcza(x, 7.2, 10, 2.3, 1.4, 'mosiadz'); t.tarcza(x, 7.8, 10, 1.6, 1.4, 'krysztal'); }
    t.walec(0, 0, 16.6, 20, 3.6, 'miedz'); t.walec(0, 0, 20, 21, 4.2, 'mosiadz'); t.pal([-3, -2, 17], [-3, -2, 26], 0.8, 'zelazo'); t.pal([-3, -2, 26], [0, -1, 26], 1, 'mosiadz');
    kolo(t, -12, 0, 8, 4, 'mosiadz', 'x'); for (const x of [-6, 6]) t.box(x, 4, 1, 1.4, 5, 1, 'zelazo', 0.4);
    t.paproc(9, 8, 4); t.baza(0, 0, 11.4, 8, 14); t.swieci(3, 8, 10);
  },
  /** Mosiężna boja z latarnią i dzwonem, przechylona w piasku. */
  boja(t) {
    t.walec(0, 0, 0, 5, 8, 'plotno', 9); t.walec(0, 0, 5, 6.4, 9.2, 'mosiadz', 8.6); t.walec(0, 0, 6.4, 8.4, 6.4, 'trzon', 4.6);
    for (const [x, y] of [[-3.6, -2.4], [3.6, -2.4], [-3.6, 2.4], [3.6, 2.4]]) t.pal([x, y, 8], [x * 0.35, y * 0.35, 21], 0.6, 'zelazo');
    t.walec(0, 0, 11.4, 14.6, 2.2, 'mosiadz', 1.1); t.walec(0, 0, 20.6, 21.6, 2.6, 'mosiadz'); t.box(0, 0, 23.4, 1.6, 1.6, 1.9, 'swiatlo', 0.4); t.walec(0, 0, 25.2, 27.4, 2.5, 'miedz', 0.5);
    t.pal([8, 3, 1], [14, 6, 0.6], 0.7, 'zelazo'); t.obrecz(15.4, 6.6, 0.8, 1.6, 0.6, 'zelazo', 'z'); t.baza(0, 0, 8.6, 7, 14); t.swieci(0, 1, 23);
  },
  /** Skrzynie z częściami: sprężyny, kółka i beczka oleju. */
  skrzynie(t) {
    t.box(-5, -1, 4, 5.4, 4.6, 4, 'drewno', 0.3); for (const x of [-9.6, -0.4]) t.box(x, -1, 4, 0.7, 4.9, 4.2, 'zelazo', 0.2);
    t.box(-4, -2, 10.6, 4, 3.6, 2.8, 'sloje', 0.3); t.box(-4, 1.7, 10.6, 1.4, 0.4, 1.1, 'mosiadz', 0.2);
    t.walec(7, -1, 0, 9.6, 4, 'miedz', 4); for (const z of [1.4, 7]) t.walec(7, -1, z, z + 1, 4.4, 'zelazo');
    t.obrecz(3.4, 5.4, 1, 2.8, 0.9, 'mosiadz', 'z'); t.obrecz(-7.6, 5.6, 2.6, 2.2, 0.8, 'miedz', 'y'); for (let i = 0; i < 4; i++) t.obrecz(-4, -2, 14 + i * 1.1, 1.4, 0.35, 'zelazo', 'z');
    t.baza(-4, 0, 7, 5.4, 11); t.baza(7, 0, 4.4, 4, 9);
  },
  /** Zacumowany balon: łatana czasza, wiklinowy kosz i worki z piaskiem. */
  balon(t) {
    t.wlasna((x, y, z) => { const u = (z - 34) / 12, R = 10.6 * Math.sqrt(Math.max(0.03, 1 - u * u)) * (u < 0 ? 1 + u * 0.42 : 1); return Math.max((Math.hypot(x, y) - R * (1 - 0.04 * Math.abs(Math.sin(Math.atan2(y, x) * 4)))) * 0.75, Math.abs(z - 34) - 11.8); }, 'plotno', [0, 0, 34], 13);
    t.wlasna((x, y, z) => Math.abs(Math.hypot(x, y) - 10.6) < 1.6 ? Math.max(Math.abs(z - 34) - 1.2, Math.hypot(x, y) - 11.2) : Math.max(Math.abs(z - 34) - 1.2, Math.abs(Math.hypot(x, y) - 10.6) - 0.6), 'mosiadz', [0, 0, 34], 12);
    for (const [x, y] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) t.pal([x, y, 7], [x * 1.3, y * 1.3, 24], 0.35, 'kora');
    t.box(0, 0, 4.4, 5, 4, 3.6, 'sloma', 0.8); t.box(0, 0, 8, 5.5, 4.5, 0.7, 'drewno', 0.4); t.walec(0, 0, 9, 12, 1.6, 'miedz'); t.kula(0, 0, 13.4, 1, 'swiatlo', 1, 1.6);
    for (const x of [-6, 6]) t.kula(x, 3.4, 4, 1.5, 'jasny', 1.4, 2); for (const x of [-13, 13]) { t.pal([x * 0.4, 2, 7], [x, 6, 0], 0.3, 'sloma'); t.pal([x, 6, 0], [x, 6, 2], 0.6, 'zelazo'); }
    t.baza(0, 0, 6, 5, 26); t.swieci(0, 2, 13);
  },
  /** Mechaniczny kret: świder, gąsienice i siodełko. Wiercił, aż zabrakło węgla. */
  kret(t) {
    t.wlasna((x, y, z) => { const u = (14 - x) / 11, R = 5.8 * u * (1 + 0.12 * Math.sin(x * 2.2 + Math.atan2(z - 6, y) * 2)); return Math.max((Math.hypot(y, z - 6) - R) * 0.7, x - 14, 3 - x); }, 'zelazo', [8, 0, 6], 9);
    t.wlasna((x, y, z) => Math.max(Math.hypot(y, z - 6.6) - 6, Math.abs(x + 4) - 7), 'miedz', [-4, 0, 6.6], 10); for (const x of [2.6, -4, -10.6]) t.wlasna((X, Y, Z) => Math.max(Math.hypot(Y, Z - 6.6) - 6.6, Math.abs(X - x) - 0.7), 'mosiadz', [x, 0, 6.6], 7);
    for (const y of [-5.6, 5.6]) { t.pal([-9, y, 2.4], [1, y, 2.4], 2.4, 'zelazo'); for (const x of [-8, -4, 0]) t.tarcza(x, y + (y > 0 ? 2.2 : -2.2), 2.4, 1.5, 0.6, 'mosiadz'); }
    t.pal([-9, -1, 12], [-9, -1, 19], 1.2, 'zelazo'); t.walec(-9, -1, 18.6, 19.8, 1.9, 'mosiadz'); t.box(-3, 0, 13.4, 2.4, 2.2, 0.8, 'plotno', 0.5); t.tarcza(-6.6, 6, 8.4, 1.5, 1, 'swiatlo');
    t.baza(-3, 0, 11, 7, 13); t.baza(9, 0, 5, 4, 7); t.swieci(-6.6, 7, 8);
  },
  /** Słup telegrafu z porcelanowymi izolatorami i tubą do krzyczenia. */
  telegraf(t) {
    t.pal([0, 0, 0], [0, 0, 32], 1.3, 'kora'); for (const [z, a] of [[29, 8], [24.6, 6]]) { t.pal([-a, 0.6, z], [a, 0.6, z], 0.8, 'drewno'); for (const x of [-a + 1, -a / 2.4, a / 2.4, a - 1]) { t.walec(x, 0.6, z + 0.8, z + 3, 0.9, 'runa', 0.6); } }
    t.box(0, 2.4, 12, 2.8, 1.6, 3.4, 'drewno', 0.4); t.tarcza(-0.9, 4.2, 13.4, 0.9, 0.5, 'mosiadz'); t.tarcza(1.1, 4.2, 13.4, 0.9, 0.5, 'mosiadz');
    t.pal([2.6, 2.4, 11], [5, 4, 10], 0.6, 'miedz'); t.wlasna((x, y, z) => Math.max(Math.hypot(x - 6, z - 10) - 0.8 - (y - 4) * 0.7, Math.abs(y - 5.4) - 1.5) * 0.7, 'mosiadz', [6, 5.4, 10], 3);
    t.kamien(-2.4, 1.6, 2.2, 2, 2); t.kamien(2.4, 1.4, 2, 1.8, 1.6); t.baza(0, 0, 2.6, 2.4, 26);
  },
  /** Parowy traktor, który odmówił orki i zarósł na miedzy. */
  traktor(t) {
    t.wlasna((x, y, z) => Math.max(Math.hypot(y, z - 9) - 4, Math.abs(x - 4) - 7.6), 'miedz', [4, 0, 9], 9.5); for (const x of [-2, 4, 10.6]) t.wlasna((X, Y, Z) => Math.max(Math.hypot(Y, Z - 9) - 4.5, Math.abs(X - x) - 0.6), 'mosiadz', [x, 0, 9], 6);
    t.walec(9, 0, 12, 21, 1.6, 'zelazo', 1.4); t.walec(9, 0, 20.6, 22.6, 1.5, 'mosiadz', 2.4); t.box(-7, 0, 8, 4, 4.4, 2.4, 'drewno', 0.4); t.box(-9.6, 0, 13, 0.7, 3, 3, 'plotno', 0.5);
    for (const y of [-5.4, 5.4]) { kolo(t, -7, y, 6.6, 6, 'zelazo'); kolo(t, 8.6, y * 0.86, 3.8, 3.2, 'zelazo'); }
    t.pal([-3.6, 0, 12], [-5.4, 0, 16], 0.5, 'zelazo'); t.obrecz(-5.6, 0, 16.2, 1.8, 0.5, 'mosiadz', 'x'); t.bluszcz(2, 4, 12, 7); t.paproc(-2, 8, 5); t.paproc(12, 6, 4);
    t.baza(0, 0, 13, 6.6, 13);
  },
  /** Zraszacz na trzech kołach: zbiornik i mosiężne ramię z dyszami. */
  zraszacz(t) {
    t.walec(0, 0, 5, 14, 5, 'miedz', 5); t.kula(0, 0, 14, 5, 'miedz', 5, 2.6); for (const z of [6, 12]) t.walec(0, 0, z, z + 1, 5.4, 'mosiadz');
    for (const x of [-5.6, 5.6]) kolo(t, x, 2, 3.6, 3.2, 'zelazo', 'x'); t.pal([0, 0, 16], [0, 0, 22], 0.9, 'mosiadz'); t.pal([-12, 1, 22], [12, -1, 22], 0.8, 'mosiadz');
    for (const x of [-12, -6, 6, 12]) { t.pal([x, x / -12, 22], [x, x / -12 + 1, 20], 0.5, 'miedz'); t.walec(x, x / -12 + 1, 18.6, 20.2, 1.2, 'mosiadz', 0.6); }
    t.tarcza(0, 5.2, 10, 1.8, 0.8, 'mosiadz'); t.tarcza(0, 5.8, 10, 1.2, 0.6, 'trzon'); t.baza(0, 0, 7, 5.4, 16);
  },
  /** Mechaniczna sowa na słupku. Mruga jednym okiem naraz. */
  sowa(t) {
    t.pal([0, 0, 0], [0, 0, 14], 1.5, 'kora'); t.pal([-4, 0, 13.6], [5, 0, 14.4], 1, 'kora'); t.kula(0.4, 0, 19.4, 3.9, 'miedz', 3.4, 4.8); t.kula(0.4, 0.2, 25, 3.7, 'mosiadz', 3.2, 3);
    for (const q of [-1, 1]) { t.tarcza(0.4 + q * 1.7, 3, 25.2, 1.6, 0.8, 'zelazo'); t.tarcza(0.4 + q * 1.7, 3.6, 25.2, 1, 0.6, 'swiatlo'); t.pal([0.4 + q * 2, 0, 27], [0.4 + q * 3.4, 0, 30], 0.7, 'mosiadz'); t.kula(0.4 + q * 3.7, -0.4, 19, 1.4, 'zelazo', 2.6, 4.2); t.pal([0.4 + q * 1.2, 1.4, 15.6], [0.4 + q * 1.4, 2, 14.4], 0.5, 'mosiadz'); }
    t.kula(0.4, 3.8, 23.8, 0.7, 'dyniowy', 0.8, 1); for (const z of [17.6, 19.6, 21.4]) t.box(0.4, 3.4, z, 1.8, 0.3, 0.3, 'mosiadz', 0.1);
    t.baza(0, 0, 2.6, 2.2, 20); t.swieci(0.4, 4, 25);
  },
  /** Krzywa latarnia gazowa, po której wspina się bluszcz. */
  latarnia(t) {
    t.walec(0, 0, 0, 3, 3, 'zelazo', 2); t.pal([0, 0, 2], [1, 0, 14], 1.1, 'zelazo'); t.pal([1, 0, 14], [-0.6, 0, 25], 0.9, 'zelazo'); t.walec(0.9, 0, 13, 14.4, 1.8, 'mosiadz');
    t.pal([-0.6, 0, 25], [3, 0, 29], 0.8, 'zelazo'); t.pal([3, 0, 29], [6.4, 0, 28.6], 0.7, 'zelazo'); t.pal([6.4, 0, 28.6], [6.6, 0, 27], 0.5, 'zelazo');
    t.walec(6.6, 0, 25.6, 27.4, 2.7, 'mosiadz', 0.8); t.box(6.6, 0, 23.4, 1.7, 1.7, 2.1, 'swiatlo', 0.5); t.walec(6.6, 0, 20.4, 21.3, 2, 'mosiadz');
    for (const [z, n] of [[20, 6], [14, 6], [9, 5]]) t.bluszcz(z > 15 ? 0 : 1, 1, z, n); t.paproc(-4, 2, 4); t.baza(0, 0, 3, 2.6, 24); t.swieci(6.6, 0, 23);
  },
  /** Samowar na wózku, obok stołek i kubek. */
  samowar(t) {
    t.box(0, 0, 6, 7.4, 4.6, 0.8, 'drewno', 0.3); for (const x of [-6, 6]) t.pal([x, -3, 0], [x, -3, 6], 0.7, 'drewno'); kolo(t, 5, 5.2, 3.4, 3.2, 'drewno'); t.pal([-6, 3.4, 0], [-6, 3.4, 6], 0.7, 'drewno'); t.pal([-7, 0, 6.4], [-13, 0, 9], 0.7, 'drewno');
    t.walec(0, 0, 6.8, 8.4, 2.8, 'mosiadz', 2); t.kula(0, 0, 12, 4.4, 'mosiadz', 4.2, 4.2); t.walec(0, 0, 15.4, 16.6, 3, 'miedz', 2.4); t.walec(0, 0, 16.6, 19.6, 1.3, 'mosiadz'); t.kula(0, 0, 21, 2, 'wiosko', 2, 1.7);
    for (const q of [-1, 1]) t.obrecz(q * 5, 0, 13, 1.5, 0.5, 'kora', 'y'); t.pal([0, 4, 10.4], [0, 6.4, 10], 0.7, 'mosiadz'); t.pal([-1, 5.6, 11.4], [1, 5.6, 11.4], 0.4, 'zelazo');
    t.walec(4.6, 2.4, 6.8, 9, 1, 'trzon', 1.3); t.walec(-5, 2.6, 6.8, 8.8, 1, 'trzon', 1.3); t.walec(12.6, 4, 0, 5, 1, 'drewno'); t.walec(12.6, 4, 5, 6.2, 2.9, 'plotno');
    t.baza(0, 0, 8, 5, 12); t.baza(12.6, 4, 2.6, 2.2, 5); t.swieci(0, 3, 9);
  },
  /** Parowe organy ogrodowe: rząd piszczałek i klawisze dla deszczu. */
  organy(t) {
    t.box(0, -1, 4.6, 9.4, 4, 4.6, 'drewno', 0.4); t.box(0, 4, 7.6, 7, 2.2, 0.7, 'trzon', 0.2); for (let i = 0; i < 6; i++) t.box(-5.4 + i * 2.2, 3.6, 8.5, 0.5, 1.5, 0.4, 'zelazo', 0.1);
    for (let i = 0; i < 7; i++) { const x = -8 + i * 2.7, h = 26 - Math.abs(i - 3) * 3.4; t.walec(x, -2, 9, h, 1.15, i % 2 ? 'miedz' : 'mosiadz'); t.walec(x, -2, h, h + 1, 1.6, 'mosiadz', 1.3); t.box(x, -0.9, 11.4, 0.6, 0.4, 0.7, 'zelazo', 0.1); }
    t.box(0, -2, 14.6, 9.4, 0.9, 0.6, 'kora', 0.2); t.pal([9.4, -2, 4], [13, -2, 4], 1.3, 'miedz'); t.pal([13, -2, 4], [13, -2, 0], 1.3, 'miedz'); t.tarcza(0, 3.1, 4, 1.8, 0.7, 'mosiadz');
    t.bluszcz(-8, 3, 9, 7); t.baza(0, 0, 10, 5, 18);
  },
};
export const TYPY_NOWE = Object.keys(MODELE) as (TypBajkowy | TypParowy)[];
