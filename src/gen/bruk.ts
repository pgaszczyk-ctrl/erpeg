// Generator świata Exp-lore – bruk według klimatu i trakty między miastami (właściciel 29.11.2026:
// „kostka zależna od strefy klimatycznej, drobne kilkupikselowe dekoracje – mech, piach z pobocza, dziury;
// rysuj fragmenty i sklejaj”; „drogi między miastami to fantasy – nie jeden długi ciąg kostki”).
//
// Kamień to gotowy FRAGMENT (stempel: kształt, fazka, pęknięcia), liczony raz na styl i rozmiar i trzymany
// w pamięci; każdy kamień świata bierze swój stempel i odcień z hasha swoich współrzędnych w siatce,
// więc kawałki mapy sklejają się bez szwów, a piksel kosztuje tylko odczyt z tablicy.
// Trakt (droga poza zabudową): ubita ziemia/żwir z koleinami wzdłuż brzegów, trawiastym garbem pośrodku
// szerokich dróg, postrzępionym brzegiem w trawę i resztkami kostki tam, gdzie miasto się kończy.
import { Obraz, hex, hash, szum, bayer, mieszaj } from './wspolne';

type Kamien = 'kostka' | 'otoczak' | 'plyta';

interface StylBruku {
  kamien: Kamien;
  /** Rozmiar oczka kamienia w px generatora (z fugą). Płyty: szerokość to minimum, dochodzi do +szerRozrzut. */
  szer: number; wys: number; szerRozrzut?: number;
  /** Odcienie kamienia od ciemnego do jasnego. */
  kolory: string[];
  fuga: string;
  /** Mnożniki dekoracji: mech w fugach, piach z pobocza, dziury i ubytki. */
  mech: number; piach: number; dziury: number;
  /** Kolory trawy/mchu w fugach tego klimatu i piachu z pobocza. */
  mechKolor: string[]; piachKolor: string[];
  /** Trakt: 4 odcienie nawierzchni (ciemny→jasny), koleina, kamyk. */
  trakt: string[]; koleina: string; kamyk: string;
}

const UMIARKOWANY: StylBruku = {
  kamien: 'kostka', szer: 8, wys: 6,
  kolory: ['#625c66', '#69636d', '#706a74', '#77717b', '#807a83'], fuga: '#57515b',
  mech: 0.6, piach: 0.6, dziury: 0.5,
  mechKolor: ['#3f5a2c', '#4f6b33', '#5f7a3a'], piachKolor: ['#8a7550', '#9c8660', '#ad976d'],
  trakt: ['#7a6448', '#866f50', '#92795a', '#a08766'], koleina: '#5e4a34', kamyk: '#b3a58c',
};

/** Style po id regionu (src/content/styleRegionow.ts; drzewa używają tego samego klucza). */
export const STYLE_BRUKU: Record<string, StylBruku> = {
  umiarkowany: UMIARKOWANY,
  // Skandynawia: duża, szorstka kostka granitowa w zimnej szarości, dużo mchu.
  polnoc: { ...UMIARKOWANY, szer: 10, wys: 8, kolory: ['#575d64', '#5e646c', '#687079', '#747b83', '#7f868d'], fuga: '#4a4f55',
    mech: 1.3, piach: 0.25, mechKolor: ['#3a5230', '#486238', '#587342'], trakt: ['#6c6a64', '#77756e', '#828079', '#8e8c84'], koleina: '#55534d', kamyk: '#a6a49c' },
  // Śródziemnomorze: jasne płyty wapienne różnej szerokości, piach w fugach.
  srodziemnomorski: { ...UMIARKOWANY, kamien: 'plyta', szer: 12, wys: 10, szerRozrzut: 7, kolory: ['#a99777', '#b9a88a', '#c6b597', '#d2c3a6', '#ddd0b5'], fuga: '#8e7d62',
    mech: 0.15, piach: 1.1, dziury: 0.35, mechKolor: ['#6a7340', '#7b844a'], piachKolor: ['#c7ae7b', '#d6bf8d', '#e0cc9c'],
    trakt: ['#b49c72', '#c0a87d', '#ccb489', '#d8c196'], koleina: '#9a8360', kamyk: '#ece0c4' },
  // Bałkany: kaldrma – okrągłe otoczaki z rzeki w ziemi.
  balkany: { ...UMIARKOWANY, kamien: 'otoczak', szer: 7, wys: 6, kolory: ['#736b62', '#827a70', '#91897e', '#a0988c', '#aea698'], fuga: '#5a5148',
    mech: 0.5, piach: 0.7, trakt: ['#8a7456', '#967f60', '#a28a6a', '#ae9675'], koleina: '#6a5640', kamyk: '#c2b8a6' },
  // Kraje suche: płyty z piaskowca, wszędzie nawiany piach, bez mchu.
  suchy: { ...UMIARKOWANY, kamien: 'plyta', szer: 11, wys: 9, szerRozrzut: 6, kolory: ['#a8875a', '#b38f5c', '#c2a06a', '#cfae78', '#d8bc88'], fuga: '#937650',
    mech: 0, piach: 1.6, dziury: 0.3, piachKolor: ['#c9ad78', '#d6bc88', '#e2c998'], trakt: ['#c2a575', '#ccb080', '#d6bb8b', '#e0c696'], koleina: '#a88c60', kamyk: '#efe2c2' },
  // Azja: duże szare płyty, mech w szczelinach.
  azja: { ...UMIARKOWANY, kamien: 'plyta', szer: 15, wys: 12, szerRozrzut: 5, kolory: ['#696b66', '#757772', '#81837d', '#8d8f89', '#999b94'], fuga: '#565853',
    mech: 1.1, piach: 0.3, mechKolor: ['#3e5a30', '#4c6a38', '#5c7a42'], trakt: ['#7e6e58', '#8a7a63', '#96856e', '#a2917a'], koleina: '#625444', kamyk: '#b8b0a2' },
  // Afryka: czerwonawe kamienie w laterycie, czerwona ubita droga.
  afryka: { ...UMIARKOWANY, kamien: 'otoczak', szer: 8, wys: 7, kolory: ['#7a4c34', '#8c5a3e', '#9a6646', '#a87452', '#b4805e'], fuga: '#6a3e28',
    mech: 0.15, piach: 1.2, piachKolor: ['#b0703f', '#be7e4b', '#c98c58'], trakt: ['#9c5c36', '#a8663e', '#b47148', '#c07c52'], koleina: '#7a4428', kamyk: '#d0a07c' },
  // Ameryka Łacińska: kolonialny bruk z otoczaków, trawa w fugach.
  ameryka_lacinska: { ...UMIARKOWANY, kamien: 'otoczak', szer: 8, wys: 7, kolory: ['#645e55', '#6c665c', '#7c766c', '#8a8378', '#968f83'], fuga: '#4f5a36',
    mech: 0.9, piach: 0.5, mechKolor: ['#4a6a30', '#5a7a38', '#6a8a42'], trakt: ['#8a6a48', '#967552', '#a2805c', '#ae8b66'], koleina: '#684e34', kamyk: '#c4b298' },
};

interface StylGotowy { s: StylBruku; kolory: number[]; fuga: number; mech: number[]; piach: number[]; trakt: number[]; koleina: number; kamyk: number }
const GOTOWE = new Map<string, StylGotowy>();
function styl(klimat: string | undefined): StylGotowy {
  const k = klimat && STYLE_BRUKU[klimat] ? klimat : 'umiarkowany';
  let g = GOTOWE.get(k);
  if (!g) {
    const s = STYLE_BRUKU[k];
    g = { s, kolory: s.kolory.map(hex), fuga: hex(s.fuga), mech: s.mechKolor.map(hex), piach: s.piachKolor.map(hex), trakt: s.trakt.map(hex), koleina: hex(s.koleina), kamyk: hex(s.kamyk) };
    GOTOWE.set(k, g);
  }
  return g;
}

// ---------------------------------------------------------------- stemple kamieni (fragmenty)
/** Wartości w stemplu: 0 = fuga, 1 = cień (dół/prawo), 2 = lico, 3 = blask (góra/lewo), 4 = pęknięcie, 5 = ubytek. */
const FUGA = 0, CIEN = 1, LICO = 2, BLASK = 3, PEK = 4;
const STEMPLE = new Map<string, Uint8Array>();
const WARIANTY = 6;

/** Stempel kamienia w × h (ostatnia kolumna i wiersz = fuga), wariant 0..5 (kształt narożników, pęknięcie). */
function stempel(kamien: Kamien, w: number, h: number, wariant: number): Uint8Array {
  const klucz = `${kamien}|${w}|${h}|${wariant}`;
  let t = STEMPLE.get(klucz);
  if (t) return t;
  t = new Uint8Array(w * h);
  const iw = w - 1, ih = h - 1;              // wnętrze kamienia bez fugi
  const pekniety = wariant === 5, ukos = wariant === 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = LICO;
    if (x >= iw || y >= ih) v = FUGA;
    else if (kamien === 'otoczak') {
      // Owal wpisany w oczko, przesunięty i spłaszczony według wariantu – kamienie z rzeki nie są równe.
      const cx = (iw - 1) / 2 + ((wariant % 3) - 1) * 0.35, cy = (ih - 1) / 2 + ((wariant >> 1) % 2 ? 0.3 : -0.2);
      const rx = iw / 2 - (wariant % 2) * 0.3, ry = ih / 2 - ((wariant >> 2) % 2) * 0.4;
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      if (d > 0.95) v = FUGA;
      else if (d > 0.45 && dx + dy > 0.35) v = CIEN;
      else if (dx + dy < -0.55) v = BLASK;
    } else {
      // Kostka/płyta: ścięte narożniki (wariant), jasna górna-lewa fazka, ciemna dolna-prawa.
      const narozniki = wariant % 3;
      if (narozniki > 0 && ((x === 0 && y === 0) || (narozniki > 1 && x === iw - 1 && y === ih - 1))) v = FUGA;
      else if (y === 0 || x === 0) v = BLASK;
      else if (y === ih - 1 || x === iw - 1) v = CIEN;
    }
    t[y * w + x] = v;
  }
  if ((pekniety || ukos) && iw > 4) {
    // Pęknięcie po skosie przez lico (płyty i kostka), w otoczaku krótka rysa.
    for (let y = 1; y < ih - 1; y++) {
      const x = Math.round(ukos ? (y / ih) * iw : iw - 1 - (y / ih) * (iw * 0.7));
      if (x > 0 && x < iw - 1 && t[y * w + x] !== FUGA) t[y * w + x] = PEK;
    }
  }
  STEMPLE.set(klucz, t);
  return t;
}

/** Kamień pod pikselem świata: współrzędne oczka (do hasha), lokalny piksel i jego rozmiar. */
function kamienW(s: StylBruku, x: number, y: number): { kx: number; ky: number; lx: number; ly: number; w: number; h: number } {
  const ky = Math.floor(y / s.wys), ly = y - ky * s.wys;
  if (s.kamien === 'plyta') {
    // Rzędy płyt, w każdym rzędzie płyty o szerokości z hasha rzędu; przesunięcie rzędu też z hasha.
    const w = s.szer + Math.floor(hash(ky, 0, 611) * ((s.szerRozrzut ?? 0) + 1));
    const off = Math.floor(hash(ky, 1, 611) * w), kx = Math.floor((x + off) / w);
    return { kx, ky, lx: x + off - kx * w, ly, w, h: s.wys };
  }
  const sx = x + (ky & 1) * (s.szer >> 1);    // co drugi rząd przesunięty o pół kamienia
  const kx = Math.floor(sx / s.szer);
  return { kx, ky, lx: sx - kx * s.szer, ly, w: s.szer, h: s.wys };
}

/** Wartość stempla pod pikselem (FUGA…PEK) i odcień kamienia 0..1 – wspólne dla koloru i dekoracji. */
function probka(g: StylGotowy, x: number, y: number) {
  const k = kamienW(g.s, x, y);
  const hk = hash(k.kx, k.ky, 613);
  const wariant = Math.floor(hash(k.kx, k.ky, 614) * WARIANTY);
  const v = stempel(g.s.kamien, k.w, k.h, wariant)[k.ly * k.w + k.lx];
  return { v, hk, k };
}

/** Kolor bruku w punkcie świata, w stylu klimatu. */
export function kolorBruku(klimat: string | undefined, x: number, y: number): number {
  const g = styl(klimat);
  const { v, hk, k } = probka(g, x, y);
  if (v === FUGA) return g.fuga;
  // Ubytek: brakujący kamień (rzadko) – ciemny dołek, cień przy górnej krawędzi, jaśniejszy brzeg dolny.
  if (hash(k.kx, k.ky, 615) < 0.012 * g.s.dziury) {
    if (k.ly <= 1) return mieszaj(g.fuga, 0xff000000, 0.35);
    if (k.ly >= k.h - 2) return mieszaj(g.fuga, g.kolory[3], 0.4);
    return hash(x, y, 616) < 0.2 ? g.kamyk : mieszaj(g.fuga, g.piach[0], 0.35);
  }
  const C = g.kolory, n = C.length;
  const baza = Math.min(n - 2, Math.floor(hk * (n - 1)));         // odcień kamienia
  if (v === PEK) return g.fuga;
  if (v === CIEN) return C[Math.max(0, baza - 1)];
  if (v === BLASK) return C[Math.min(n - 1, baza + 2)];
  return hash(x, y, 617) > 0.985 ? C[Math.max(0, baza - 1)] : C[baza + (hash(x, y, 618) < 0.25 ? 1 : 0)];
}

// ---------------------------------------------------------------- trakt
/**
 * Kolor traktu. `d` = odległość od brzegu drogi w px generatora (1 = skraj), `m` = zabudowa 0..1 (resztki bruku
 * pod miastem), `grass` = kolor trawy obok (postrzępiony brzeg).
 */
export function kolorTraktu(klimat: string | undefined, x: number, y: number, d: number, m: number, grass: number): number {
  const g = styl(klimat);
  // Tam, gdzie miasto się kończy, kostka jeszcze leży – coraz rzadziej, kamień po kamieniu.
  if (m > 0.2) {
    const k = kamienW(g.s, x, y);
    if (hash(k.kx, k.ky, 620) < (m - 0.2) * 2.4) return kolorBruku(klimat, x, y);
  }
  const n1 = szum(x / 7 + 11, y / 7 + 3), n2 = szum(x / 2.7, y / 2.7 + 9), h = hash(x, y, 621);
  // Postrzępiony brzeg: trawa wchodzi na skraj drogi językami (szum), nie równą linią.
  const jezyk = szum(x / 5 + 7, y / 5 + 13);
  if (d <= 1 + Math.floor(jezyk * 3) && bayer(x, y) < 0.35 + jezyk * 0.6) return grass;
  const T = g.trakt;
  const baza = T[Math.max(0, Math.min(T.length - 1, Math.floor((n1 * 0.6 + n2 * 0.45 - 0.05) * T.length)))];
  // Koleiny od kół wozów: pas równoległy do brzegu, ale w głębi drogi (wąskie ścieżki ich nie mają), z przerwami;
  // obok jaśniejszy wałek wypchniętej ziemi.
  const plamaK = szum(x / 11 + 1, y / 11 + 5);
  if (d >= 5 && d <= 6 && plamaK > 0.38) return h < 0.06 ? g.kamyk : mieszaj(baza, g.koleina, 0.55 + (plamaK - 0.38) * 0.6);
  if (d === 4 && plamaK > 0.45 && h < 0.5) return T[T.length - 1];
  // Garb pośrodku szerokich traktów: rzadka trawa.
  if (d >= 9 && h < 0.08 + n1 * 0.14) return grass;
  if (h > 0.985) return g.kamyk;
  if (h < 0.012) return g.koleina;
  return baza;
}

// ---------------------------------------------------------------- dekoracje na bruku
/**
 * Drobne, kilkupikselowe ozdoby na bruku (po malujPodloze): mech w fugach, piach z pobocza przy brzegach,
 * pojedyncze ukruszenia/dołki. `odl(x, y)` = odległość od brzegu drogi (0 = poza drogą), `jestBruk` = piksel bruku.
 */
export function ozdobyBruku(o: Obraz, x0: number, y0: number, klimat: string | undefined, jestBruk: (x: number, y: number) => boolean, odl: (x: number, y: number) => number) {
  const g = styl(klimat), s = g.s;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const x = x0 + i, y = y0 + j;
    if (!jestBruk(x, y)) continue;
    const d = odl(x, y);
    // Piach i ziemia nawiane z pobocza: przy skraju gęsto, dalej plamami (szum), w suchym klimacie szerzej.
    const zasieg = 2 + 3 * s.piach;
    if (d > 0 && d <= zasieg) {
      const plama = szum(x / 9 + 5, y / 9 + 1);
      const p = (1 - (d - 1) / zasieg) * (0.35 + plama * 0.9) * Math.min(1.4, s.piach);
      if (bayer(x, y) < p * 0.85) { o.px[j * o.w + i] = g.piach[Math.floor(hash(x, y, 630) * g.piach.length)]; continue; }
    }
    const { v } = probka(g, x, y);
    // Mech w fugach: kępki tylko na fugach, w plamach (cień budynków, rzadziej uczęszczane skraje – szum).
    if (v === FUGA && s.mech > 0) {
      const plama = szum(x / 13 + 2, y / 13 + 8);
      if (hash(x, y, 631) < (plama - 0.35) * 0.9 * s.mech) { o.px[j * o.w + i] = g.mech[Math.floor(hash(x, y, 632) * g.mech.length)]; continue; }
    }
    // Ukruszenia: drobny dołek 2×2 z ciemnym górnym i jasnym dolnym pikselem (światło z NW).
    const cx = Math.floor(x / 5), cy = Math.floor(y / 5);
    if (hash(cx, cy, 633) < 0.035 * s.dziury) {
      const px = cx * 5 + 1 + Math.floor(hash(cx, cy, 634) * 3), py = cy * 5 + 1 + Math.floor(hash(cx, cy, 635) * 3);
      if (x === px && y === py) o.px[j * o.w + i] = mieszaj(g.fuga, 0xff000000, 0.3);
      else if ((x === px + 1 && y === py) || (x === px && y === py + 1)) o.px[j * o.w + i] = g.fuga;
      else if (x === px + 1 && y === py + 1) o.px[j * o.w + i] = g.kolory[g.kolory.length - 1];
    }
  }
}

/**
 * Odległość (px generatora, do `maks`) każdego piksela drogi od najbliższego piksela poza drogą – mapa chamferowa
 * 3-4 na siatce S×S. Wynik 0 poza drogą.
 */
export function odlegloscOdBrzegu(droga: Uint8Array, S: number, maks = 30): Uint8Array {
  const D = new Uint16Array(S * S), M = maks * 3;
  for (let k = 0; k < S * S; k++) D[k] = droga[k] ? M : 0;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i; if (!D[k]) continue;
    let v = D[k];
    if (i > 0) v = Math.min(v, D[k - 1] + 3);
    if (j > 0) { v = Math.min(v, D[k - S] + 3); if (i > 0) v = Math.min(v, D[k - S - 1] + 4); if (i < S - 1) v = Math.min(v, D[k - S + 1] + 4); }
    D[k] = v;
  }
  for (let j = S - 1; j >= 0; j--) for (let i = S - 1; i >= 0; i--) {
    const k = j * S + i; if (!D[k]) continue;
    let v = D[k];
    if (i < S - 1) v = Math.min(v, D[k + 1] + 3);
    if (j < S - 1) { v = Math.min(v, D[k + S] + 3); if (i < S - 1) v = Math.min(v, D[k + S + 1] + 4); if (i > 0) v = Math.min(v, D[k + S - 1] + 4); }
    D[k] = v;
  }
  const out = new Uint8Array(S * S);
  for (let k = 0; k < S * S; k++) out[k] = D[k] ? Math.max(1, Math.round(D[k] / 3)) : 0;
  return out;
}

// ---------------------------------------------------------------- przydrożne drobiazgi przy traktach
// (właściciel, 29.11.2026: „czasem jakieś inne głazy mogą leżeć, jakiś kawałek płotka, poidło lub paśnik”)
type Drobiazg = 'glazy' | 'plotek' | 'poidlo' | 'pasnik';
const ZIELONE = new Set(['trawa', 'laka', 'park', 'zarosla', 'pole_orka', 'pole_zboze']);
/** Szansa na komórkę 32×32 px przy skraju traktu i udziały rodzajów (bez paśnika i poidła w krajach suchych – tam więcej głazów). */
const DROBIAZGI = { komorka: 32, szansa: 0.05, udzialy: { glazy: 0.45, plotek: 0.3, poidlo: 0.13, pasnik: 0.12 } as Record<Drobiazg, number> };

function wybierzDrobiazg(u: number, klimat?: string): Drobiazg {
  const w = { ...DROBIAZGI.udzialy };
  if (klimat === 'suchy') { w.glazy += w.pasnik; w.pasnik = 0; }
  let s = 0;
  const suma = Object.values(w).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(w) as [Drobiazg, number][]) { s += v / suma; if (u < s) return k; }
  return 'glazy';
}

/**
 * Rzadkie drobiazgi na trawie tuż przy traktach. Komórki świata 32×32 px: w wylosowanej szuka piksela traktu
 * z trawą 2 px obok (sprawdzane lokalnie, więc sąsiednie kawałki mapy wybierają to samo), stawia przedmiot 6 px
 * od skraju w stronę trawy. Rysowane w ziemi (bez kolizji), kodem, w pikselach świata.
 */
export function ozdobyTraktu(o: Obraz, x0: number, y0: number, rodzajW: (x: number, y: number) => string | null, klimat?: string) {
  const C = DROBIAZGI.komorka;
  for (let cy = Math.floor((y0 - C) / C) * C; cy < y0 + o.h + C; cy += C)
    for (let cx = Math.floor((x0 - C) / C) * C; cx < x0 + o.w + C; cx += C) {
      const kx = cx / C, ky = cy / C;
      if (hash(kx, ky, 701) >= DROBIAZGI.szansa) continue;
      const start = Math.floor(hash(kx, ky, 702) * C * C);
      let miejsce: { x: number; y: number; nx: number; ny: number } | null = null;
      for (let k = 0; k < C * C && !miejsce; k += 3) {
        const q = (start + k) % (C * C), x = cx + (q % C), y = cy + Math.floor(q / C);
        if (rodzajW(x, y) !== 'trakt') continue;
        for (const [nx, ny] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const g = rodzajW(x + nx * 2, y + ny * 2);
          if (g && ZIELONE.has(g) && ZIELONE.has(rodzajW(x + nx * 8, y + ny * 8) ?? '') && ZIELONE.has(rodzajW(x + nx * 12, y + ny * 12) ?? '')) { miejsce = { x, y, nx, ny }; break; }
        }
      }
      if (!miejsce) continue;
      const od = miejsce.nx ? 10 : 7; // a side road (west/east of us): the bit is wider than tall
      const px = miejsce.x + miejsce.nx * od, py = miejsce.y + miejsce.ny * (miejsce.ny > 0 ? 12 : 4);
      const rodzaj = wybierzDrobiazg(hash(kx, ky, 703), klimat);
      rysujDrobiazg(o, px - x0, py - y0, rodzaj, miejsce.nx !== 0, (kx * 7919 + ky * 104729) | 0, klimat);
    }
}

const INK = hex('#1e1a24');
function pix(o: Obraz, x: number, y: number, c: number) { if (x >= 0 && y >= 0 && x < o.w && y < o.h) o.px[y * o.w + x] = c; }
function cien(o: Obraz, x: number, y: number) { if (x >= 0 && y >= 0 && x < o.w && y < o.h) o.px[y * o.w + x] = mieszaj(o.px[y * o.w + x], INK, 0.35); }

/** Jeden drobiazg, (x, y) = punkt na ziemi pod jego środkiem; `pionowo` = droga biegnie z północy na południe. */
function rysujDrobiazg(o: Obraz, x: number, y: number, r: Drobiazg, pionowo: boolean, seed: number, klimat?: string) {
  const DREWNO = [hex('#c08a55'), hex('#9a6a3e'), hex('#7a4f2d'), hex('#5a3820')];
  if (r === 'glazy') {
    // 1–3 obłe głazy w odcieniach skał klimatu, z cieniem na SE.
    const ile = 1 + Math.floor(hash(seed, 1, 711) * 3);
    const SK = klimat === 'afryka' || klimat === 'suchy' ? ['#c9a77a', '#a88457', '#86663f', '#634a2c'] : ['#a8a2a2', '#8a8488', '#6c676c', '#4e4a50'];
    for (let n = 0; n < ile; n++) {
      const w = n === 0 ? 8 + Math.floor(hash(seed, 2, 712) * 5) : 4 + Math.floor(hash(seed, n + 3, 713) * 3);
      const h = Math.max(3, Math.round(w * 0.7));
      const bx = x + (n === 0 ? 0 : (hash(seed, n, 714) < 0.5 ? -1 : 1) * (4 + n * 2)), by = y + (n === 0 ? 0 : 1 + n);
      for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
        const dx = (i + 0.5 - w / 2) / (w / 2), dy = (j + 0.5 - h / 2) / (h / 2);
        const d = dx * dx + dy * dy;
        if (d > 1.05) { if (d < 1.6 && dx + dy > 0.6) cien(o, bx - (w >> 1) + i + 1, by - h + 1 + j + 1); continue; }
        const v = -(dx * 0.6 + dy * 0.8) + (hash(i, j, seed + n) - 0.5) * 0.35;
        const brzeg = d > 0.72;
        pix(o, bx - (w >> 1) + i, by - h + 1 + j, brzeg && (dy > 0.2 || dx > 0.4) ? INK : hex(SK[v > 0.45 ? 0 : v > 0 ? 1 : v > -0.45 ? 2 : 3]));
      }
    }
  } else if (r === 'plotek') {
    // Kawałek krzywego płotu z żerdzi: 3–5 słupków, dwie żerdzie, czasem jedna złamana.
    const slupki = 3 + Math.floor(hash(seed, 1, 721) * 3), krok = 5, zlamana = hash(seed, 2, 722) < 0.35;
    if (!pionowo) {
      const x0 = x - ((slupki - 1) * krok) / 2;
      for (let n = 0; n < slupki; n++) {
        const sx = Math.round(x0 + n * krok), dy = hash(seed, n, 723) < 0.3 ? 1 : 0;
        for (let j = 0; j < 7; j++) { pix(o, sx, y - j + dy, j === 6 ? DREWNO[0] : DREWNO[2]); pix(o, sx + 1, y - j + dy, DREWNO[3]); }
        cien(o, sx + 2, y + 1);
      }
      for (const [hy, kol] of [[4, DREWNO[1]], [2, DREWNO[0]]] as [number, number][])
        for (let i = 0; i <= (slupki - 1) * krok; i++) {
          if (zlamana && hy === 2 && i > (slupki - 1) * krok * 0.6) break;
          pix(o, Math.round(x0 + i), y - hy, kol); pix(o, Math.round(x0 + i), y - hy + 1, DREWNO[3]);
        }
    } else {
      const y0 = y - ((slupki - 1) * krok) / 2;
      for (let i = 0; i <= (slupki - 1) * krok; i++) {
        if (zlamana && i > (slupki - 1) * krok * 0.6) break;
        pix(o, x, Math.round(y0 + i) - 4, DREWNO[1]); pix(o, x + 1, Math.round(y0 + i) - 4, DREWNO[3]); cien(o, x + 2, Math.round(y0 + i) - 2);
      }
      for (let n = 0; n < slupki; n++) {
        const sy = Math.round(y0 + n * krok);
        for (let j = 0; j < 7; j++) { pix(o, x, sy - j, j === 6 ? DREWNO[0] : DREWNO[2]); pix(o, x + 1, sy - j, DREWNO[3]); }
        cien(o, x + 2, sy); cien(o, x + 2, sy + 1);
      }
    }
  } else if (r === 'poidlo') {
    // Drewniane koryto z wodą na krótkich nóżkach (widziane z góry i lekko z przodu).
    const w = 11, x0 = x - 5;
    for (let i = -1; i <= w; i++) { cien(o, x0 + i + 1, y + 1); cien(o, x0 + i + 1, y + 2); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < w; i++) {
      const brzeg = j === 0 || j === 5 || i === 0 || i === w - 1;
      const woda = j >= 1 && j <= 2 && i > 0 && i < w - 1;
      const front = j >= 3;
      pix(o, x0 + i, y - 5 + j, brzeg ? INK : woda ? hex(i % 4 === 1 && j === 1 ? '#8fc4d8' : '#3b7892') : front ? (j === 3 ? DREWNO[1] : DREWNO[2]) : DREWNO[0]);
    }
    pix(o, x0 + 1, y + 1, INK); pix(o, x0 + w - 2, y + 1, INK);
  } else {
    // Paśnik: drewniana drabinka na kozłach z sianem i daszkiem z desek.
    const w = 11, x0 = x - 5;
    for (let i = 0; i < w + 1; i++) { cien(o, x0 + i + 1, y + 1); }
    // Kozły (nogi).
    for (let j = 0; j < 4; j++) { pix(o, x0 + j, y - j, DREWNO[2]); pix(o, x0 + w - 1 - j, y - j, DREWNO[2]); }
    // Drabinka z sianem.
    for (let j = 4; j < 10; j++) for (let i = 1; i < w - 1; i++) {
      const szczebel = i % 3 === 1;
      pix(o, x0 + i, y - j, szczebel ? DREWNO[1] : hex(hash(i, j, seed) < 0.3 ? '#e8cf78' : hash(i, j, seed + 1) < 0.5 ? '#c9a94a' : '#a88a38'));
    }
    for (let i = 0; i < w; i++) { pix(o, x0 + i, y - 4, INK); pix(o, x0 + i, y - 10, DREWNO[0]); pix(o, x0 + i, y - 11, INK); }
    // Daszek.
    for (let i = -1; i <= w; i++) { pix(o, x0 + i, y - 12, i % 2 ? DREWNO[2] : DREWNO[1]); pix(o, x0 + i, y - 13, INK); }
    pix(o, x0, y - 11, INK); pix(o, x0 + w - 1, y - 11, INK);
  }
}
