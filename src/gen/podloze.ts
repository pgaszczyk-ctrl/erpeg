// Podłoże liczone piksel po pikselu we współrzędnych ŚWIATA (px obrazu = 0,5 px mapy),
// więc sąsiednie kawałki mapy łączą się bez szwów i nic nie trzeba wczytywać.
import { Obraz, hex, hash, szum, bayer, ciemniej } from './wspolne';
import { kolorBruku, kolorTraktu } from './bruk';
import { kolorGolej, kolorMchu, kolorPlazy, kolorTrawy, type BarwyZiemi } from './ziemie';
import type { ProfilFlory } from '../content/flora';

export type Rodzaj =
  | 'trawa' | 'laka' | 'park' | 'las_lisciasty' | 'las_iglasty' | 'bruk' | 'chodnik' | 'plac' | 'droga'
  | 'piasek' | 'woda' | 'pole_orka' | 'pole_zboze' | 'zarosla' | 'parking' | 'cmentarz' | 'mokradlo' | 'skala' | 'tory'
  /** Wydeptana ziemia siedlisk (obóz z palisadą, src/siedliska). */
  | 'klepisko'
  /** Bagno siedlisk: błoto (spowalnia) i płycizna (brodzenie). */
  | 'bloto' | 'plycizna'
  /** Droga poza zabudową (trakt między miastami, src/gen/bruk.ts): ubita ziemia z koleinami zamiast kostki. */
  | 'trakt'
  /** Świat z satelity (map/dzungla.ts): goła ziemia w kolorach miejsca i lodowiec albo wieczny śnieg. */
  | 'gola' | 'lod';

/** Co jeszcze wie malarz podłoża: klimat (kostka), odległość od brzegu drogi i zabudowa (trakt). */
export interface OpcjePodloza {
  klimat?: string;
  /** Wilgotny las tropikalny: ściółka zielona od mchu i siewek zamiast brązowych liści. */
  dzungla?: boolean;
  /** Region przyrodniczy (map/flora.ts): profil w punkcie, udział mchu i gołej ziemi, prawdziwe barwy ziemi. Brak = jak w Polsce. */
  flora?: { w: (x: number, y: number) => ProfilFlory; mech: number; gola: number; barwy: BarwyZiemi };
  /** Odległość piksela drogi od jej brzegu (px generatora; 0 = poza drogą). */
  odl?: (x: number, y: number) => number;
  /** Zabudowa 0..1 (1 = miasto). */
  miasto?: (x: number, y: number) => number;
}

const P = (a: string[]) => a.map(hex);
const SZARA_SKALA: BarwyZiemi = { c: hex('#55515a'), j: hex('#a39ea0') };
const T = {
  trawa: P(['#3f6a2e', '#4a7433', '#558039', '#628d40', '#70994a', '#80a552']),
  trawa_blysk: P(['#93b75a', '#a4c264', '#2f5426']),
  laka: P(['#5a8238', '#6a9441', '#7ba54b', '#93b75a']),
  park: P(['#3a6229', '#456f33', '#507b38', '#5c873e', '#678f44', '#75994c']),
  dzungla: P(['#26452a', '#2f5530', '#3a6634', '#467839', '#588a40']),
  liscie: P(['#3b4f2a', '#46592d', '#566233', '#6b5a34', '#7d6538']),
  igly: P(['#3d3d26', '#4a4529', '#5a4c2c', '#6b5530', '#45552e']),
  chodnik: P(['#857e71', '#948d80', '#a19a8b', '#aea797', '#6a6358', '#5f6a3e', '#bab3a2']),
  plac: P(['#a08e74', '#b09d81', '#bfac8f', '#7a6a55']),
  droga: P(['#866744', '#98784e', '#ab8a5a', '#bf9c68', '#d3bb88', '#6a4f35']),
  piasek: P(['#b39b69', '#c7ae7b', '#d6bf8d', '#a28a5c']),
  woda: P(['#25506a', '#2e6380', '#3b7892', '#4a8aa2']),
  orka: P(['#5e4430', '#6d5038', '#7d5d41', '#4c3627']),
  zboze: P(['#b89a4c', '#c9ab58', '#d8bc68', '#9c8240']),
  zarosla: P(['#34502a', '#3f5f2e', '#4c6d34', '#2a4224']),
  parking: P(['#55525a', '#605d65', '#6b6870', '#d8d4c8']),
  skala: P(['#6c6870', '#7f7a80', '#948f92', '#55515a']),
  mokradlo: P(['#3d5a34', '#4a6a3a', '#3a6070', '#566f40']),
  klepisko: P(['#5f4a34', '#6e563c', '#7d6344', '#8c7050', '#4c3b2a', '#596d36']),
  bloto: P(['#3e3426', '#4a3d2b', '#564732', '#33402a', '#8a9a7a']),
  plycizna: P(['#3d5848', '#466452', '#50705a', '#2f4a3c', '#8fb0a0']),
};

const pick = (t: number[], v: number) => t[Math.max(0, Math.min(t.length - 1, Math.floor(v * t.length)))];

/**
 * Chodnik z płyt, ale NIE równy: rzędy ok. 12–14 px z przesunięciem, płyty różnej szerokości (10–20 px),
 * każda płyta w innym odcieniu i lekko „przechylona” (jasna górna krawędź, ciemna dolna), część pęknięta,
 * część zapadnięta (ciemniejsza), wyszczerbione narożniki, mech i trawa w fugach.
 */
function chodnik(x: number, y: number, n1: number, n2: number, h: number): number {
  const C = T.chodnik;
  const rz = Math.floor(y / 13), yr = y - rz * 13;
  const szer = 10 + Math.floor(hash(rz, 0, 51) * 11), off = Math.floor(hash(rz, 1, 51) * szer);
  const kol = Math.floor((x + off) / szer), xr = (x + off) - kol * szer;
  const id = hash(kol, rz, 52), id2 = hash(kol, rz, 53);
  const sz = szer - 1 - (id2 < 0.3 ? 1 : 0);          // fuga czasem szersza
  const yb = 12 - (id < 0.25 ? 1 : 0);                 // płyta czasem niższa (krzywa fuga)
  const fuga = xr >= sz || yr >= yb;
  if (fuga) return h < 0.18 ? C[5] : h < 0.24 ? T.trawa[1] : C[4];
  // wyszczerbiony narożnik
  if (id2 > 0.82 && ((xr === 0 && yr === 0) || (xr <= 1 && yr === 0 && id2 > 0.93))) return C[4];
  let t = id * 0.55 + n2 * 0.25 + n1 * 0.2;
  if (id2 > 0.9) t -= 0.35;                            // zapadnięta, ciemniejsza
  let c = pick(C.slice(0, 4), t);
  if (yr === 0 || xr === 0) c = id2 > 0.9 ? C[0] : C[6];           // jasna górna/lewa krawędź
  else if (yr === yb - 1 || xr === sz - 1) c = C[Math.max(0, Math.floor(t * 4) - 1)]; // ciemniejsza dolna/prawa
  // pęknięcie po skosie
  if (id > 0.86 && Math.abs(xr - Math.round((yr * sz) / yb * (id2 < 0.5 ? 1 : -1) + (id2 < 0.5 ? 0 : sz))) < 1 && hash(x, y, 54) < 0.8) c = C[4];
  if (h > 0.985) c = C[4];                             // drobne plamki
  return c;
}

/** Rodzaj z postrzępioną granicą (ten sam rozrzut co w malujPodloze – używają go też brzegi wody). */
export function rodzajPostrzepiony(rodzajW: (x: number, y: number) => Rodzaj | null, x: number, y: number): Rodzaj | null {
  const jx = Math.round((hash(x, y, 31) - 0.5) * 3), jy = Math.round((hash(x, y, 32) - 0.5) * 3);
  return rodzajW(x + jx, y + jy) ?? rodzajW(x, y);
}

/** Kolor podłoża danego rodzaju w punkcie świata (x, y). */
export function kolorPodloza(r: Rodzaj, x: number, y: number, op?: OpcjePodloza): number {
  // Kostka w stylu klimatu (Polska: szary granit 8×6 jak dotąd).
  if (r === 'bruk') return kolorBruku(op?.klimat, x, y);
  if (r === 'trakt') return kolorTraktu(op?.klimat, x, y, op?.odl?.(x, y) ?? 5, op?.miasto?.(x, y) ?? 0, kolorPodloza('trawa', x, y));
  const n1 = szum(x / 9, y / 9), n2 = szum(x / 3.3 + 20, y / 3.3 + 7), h = hash(x, y, 1);
  const mix = n1 * 0.55 + n2 * 0.35 + h * 0.25 - 0.08;
  const fl = op?.flora;
  if (fl) { const c = ziemiaSwiata(r, x, y, fl, mix, h, op!.miasto?.(x, y) ?? 0); if (c) return c; }
  switch (r) {
    case 'trawa': case 'park': { // duże plamy jaśniejszej/ciemniejszej trawy + drobna faktura + pojedyncze błyski i cienie
      const duze = szum(x / 46 + 5, y / 46 + 9) - 0.5, t = mix * 0.85 + 0.12 + duze * 0.55;
      if (h < 0.012) return T.trawa_blysk[hash(x, y, 6) < 0.5 ? 0 : 1];
      if (h > 0.992) return T.trawa_blysk[2];
      return pick(r === 'park' ? T.park : T.trawa, t);
    }
    case 'laka': { const c = pick(T.laka, mix); return h < 0.006 ? hex(['#e8d06a', '#e6e6e6', '#d97aa0', '#8aa6e0'][Math.floor(hash(x, y, 2) * 4)]) : c; }
    case 'las_lisciasty': case 'las_iglasty': if (op?.dzungla) return h < 0.03 ? T.liscie[3] : h > 0.985 ? T.trawa_blysk[0] : pick(T.dzungla, mix * 0.8 + (szum(x / 40 + 3, y / 40 + 6) - 0.5) * 0.5 + 0.08);
      if (r === 'las_iglasty') return h < 0.04 ? T.igly[4] : pick(T.igly.slice(0, 4), mix);
      return h < 0.05 ? T.liscie[3 + (h < 0.025 ? 1 : 0)] : pick(T.liscie.slice(0, 3), mix);
    case 'zarosla': return pick(T.zarosla, mix);
    case 'chodnik': return chodnik(x, y, n1, n2, h);
    case 'plac': { const ry = Math.floor(y / 16), ox = (ry & 1) * 12;
      if (y % 16 === 15 || (x + ox) % 24 === 23) return T.plac[3];
      return pick(T.plac.slice(0, 3), hash(Math.floor((x + ox) / 24), ry, 5) * 0.6 + n2 * 0.4); }
    case 'droga': { if (h < 0.02) return T.droga[4]; if (h > 0.985) return T.droga[5]; return pick(T.droga.slice(0, 4), n1 * 0.6 + n2 * 0.5 - 0.05); }
    case 'piasek': return pick(T.piasek.slice(0, 3), n1 * 0.5 + 0.25 + Math.sin((x + y * 0.3) * 0.5 + n1 * 6) * 0.12);
    case 'woda': { const t = n1 * 0.7 + szum(x / 30, y / 30) * 0.5 - 0.2; return ((y + Math.floor(n1 * 7)) % 6 === 0 && h < 0.4) ? T.woda[3] : pick(T.woda.slice(0, 3), t); }
    case 'pole_orka': return (y % 4 === 0) ? T.orka[3] : pick(T.orka.slice(0, 3), n2 * 0.6 + h * 0.4);
    case 'pole_zboze': return (y % 3 === 0 && h < 0.5) ? T.zboze[3] : pick(T.zboze.slice(0, 3), n2 * 0.6 + h * 0.4);
    case 'parking': return ((x % 24) === 0 && (y % 40) < 28) ? T.parking[3] : pick(T.parking.slice(0, 3), mix);
    case 'cmentarz': return pick(T.park, mix * 0.8);
    case 'mokradlo': return n1 > 0.62 ? T.mokradlo[2] : pick([T.mokradlo[0], T.mokradlo[1], T.mokradlo[3]], mix);
    case 'gola': return kolorGolej('ziemia', x, y, SZARA_SKALA);
    case 'lod': return lodowiec(x, y, n1, n2);
    case 'skala': return pick(T.skala, n1 * 0.6 + n2 * 0.6 - 0.1);
    case 'klepisko': { // wydeptana ziemia: ciemniejsze placki, rzadkie kępki trawy przy brzegach deptania
      const plama = szum(x / 14 + 3, y / 14 + 8);
      if (h < 0.01 && plama > 0.55) return T.klepisko[5];
      if (h > 0.99) return T.klepisko[4];
      return pick(T.klepisko.slice(0, 4), plama * 0.7 + n2 * 0.4 - 0.1);
    }
    case 'bloto': { // mokre błoto: ciemne placki, zielonkawe zastoiny i rzadkie błyski wody
      const pl = szum(x / 11 + 4, y / 11 + 2);
      if (h < 0.012) return T.bloto[4];
      return pl > 0.64 ? T.bloto[3] : pick(T.bloto.slice(0, 3), pl * 0.8 + n2 * 0.3 - 0.1);
    }
    case 'plycizna': { // mętna płycizna: poziome zmarszczki, przebłyski
      const t = n1 * 0.6 + szum(x / 24, y / 24) * 0.5 - 0.15;
      if ((y + Math.floor(n1 * 5)) % 5 === 0 && h < 0.35) return T.plycizna[4];
      return t > 0.62 ? T.plycizna[3] : pick(T.plycizna.slice(0, 3), t);
    }
    case 'tory': return pick([hex('#6c6660'), hex('#7c756d'), hex('#8c847a'), hex('#5a544e')], h * 0.7 + n2 * 0.3);
  }
}

const LOD = P(['#c3d6e0', '#d6e4ea', '#e6eff2', '#f4f9fa']);
const SUCHA = P(['#5c5230', '#6f6238', '#827242', '#96844e', '#4a5a2e']);
/** Lód i firn: błękitne szczeliny w poprzek spływu, biel z lekkim cieniem. */
function lodowiec(x: number, y: number, n1: number, n2: number) {
  const s = szum(x / 60 + 3, y / 13 + 8), d = Math.abs(s - 0.5);
  if (d < 0.012 && n1 > 0.42) return hex('#5f9bbd');
  if (d < 0.03 && n1 > 0.36) return hex('#9cc6da');
  return pick(LOD, n1 * 0.5 + n2 * 0.25 + s * 0.35 - 0.03);
}

/** Podłoża zależne od regionu przyrodniczego; 0 = rysuj zwyczajnie. */
function ziemiaSwiata(r: Rodzaj, x: number, y: number, fl: NonNullable<OpcjePodloza['flora']>, mix: number, h: number, miasto: number): number {
  const f = fl.w(x, y), b = fl.barwy;
  switch (r) {
    case 'trawa': case 'zarosla': {
      if (f.mech === 'babelkowy' || f.mech === 'porosty') { const m = kolorMchu(f.mech, x, y, Math.min(0.5, (f.mech === 'babelkowy' ? 0.2 : 0.06) + fl.mech * 0.8) * (1 - miasto)); if (m) return m; }
      return f.runi === 'zwykla' ? 0 : kolorTrawy(f.runi, x, y, miasto > 0.75 ? null : b);
    }
    // Skwery się podlewa: na sucho zostaje zwykły park, tam gdzie trawa jest bujna – taka jak dokoła.
    case 'park': return f.runi === 'bujna' || f.runi === 'tropikalna' ? kolorTrawy(f.runi, x, y, null, true) : 0;
    case 'las_lisciasty': case 'las_iglasty': {
      const m = kolorMchu(f.mech === 'porosty' && f.gola === 'lawa' ? 'dywan' : f.mech, x, y, f.wLesie);
      if (m) return m;
      if (f.dzungla) return h < 0.03 ? T.liscie[3] : h > 0.985 ? T.trawa_blysk[0] : pick(T.dzungla, mix * 0.8 + (szum(x / 40 + 3, y / 40 + 6) - 0.5) * 0.5 + 0.08);
      if (f.sciolka === 'sucha') return h < 0.05 ? SUCHA[4] : pick(SUCHA.slice(0, 4), mix * 0.85 + (szum(x / 33 + 3, y / 33 + 6) - 0.5) * 0.45 + 0.05);
      return f.sciolka === 'igly' ? (h < 0.04 ? T.igly[4] : pick(T.igly.slice(0, 4), mix)) : 0;
    }
    // Piasek w głębi pustyni ma kolor miejsca (Sossusvlei, Sahara), na wybrzeżu kolor plaży regionu.
    case 'piasek': return fl.gola > 0.35 && f.gola !== 'lawa' && f.gola !== 'rumosz' ? kolorGolej('piasek', x, y, b) : kolorPlazy(f.plaza, x, y);
    case 'skala': return f.id === 'europa' ? 0 : kolorMchu(f.mech, x, y, f.naGolej ?? 0) || kolorGolej(f.gola === 'lawa' ? 'lawa' : 'rumosz', x, y, fl.gola > 0.15 || f.gola === 'lawa' ? b : SZARA_SKALA);
    case 'gola': {
      const m = kolorMchu(f.mech, x, y, Math.max(f.naGolej ?? 0, fl.mech / Math.max(0.05, fl.mech + fl.gola)));
      if (m) return m;
      // Jedno miejsce to nie jeden rodzaj gruntu: jęzory lawy między żwirem, żwirowe łachy na piasku.
      const n = szum(x / 210 + 5, y / 180 + 2) + (szum(x / 21 + 7, y / 17 + 3) - 0.5) * 0.16 + (szum(x / 5, y / 5 + 8) - 0.5) * 0.07;
      return kolorGolej(f.gola === 'lawa' ? (n > 0.5 ? 'zwir' : 'lawa') : f.gola === 'piasek' ? (n > 0.76 ? 'zwir' : 'piasek') : f.gola === 'rumosz' ? (n > 0.55 ? 'zwir' : 'rumosz') : f.gola, x, y, b);
    }
    default: return 0;
  }
}

/**
 * Maluje prostokąt świata (x0, y0, w, h) do obrazu, biorąc rodzaj z funkcji `rodzajW(x, y)`.
 * Granice rodzajów są postrzępione (próbkowanie z przesunięciem ±1–2 px z hasha) – bez pasków krawędzi od grafika.
 * `rodzajW` w grze: odczyt z płótna „mapy rodzajów” (obszary OSM wypełnione kolorami-identyfikatorami, bez wygładzania).
 */
export function malujPodloze(o: Obraz, x0: number, y0: number, rodzajW: (x: number, y: number) => Rodzaj | null, cien?: Uint8Array, op?: OpcjePodloza) {
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const x = x0 + i, y = y0 + j;
    const r = rodzajPostrzepiony(rodzajW, x, y);
    if (!r) continue;
    let c = kolorPodloza(r, x, y, op);
    if (cien && cien[j * o.w + i]) c = ciemniej(c);
    o.px[j * o.w + i] = c;
  }
}

/** Ciemniejszy pasek wzdłuż granicy trawy z drogą (krawężnik ziemi): wywołać po malujPodloze. */
export function obwodka(o: Obraz, x0: number, y0: number, rodzajW: (x: number, y: number) => Rodzaj | null, z: Rodzaj, przy: Rodzaj[]) {
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const x = x0 + i, y = y0 + j;
    if (rodzajW(x, y) !== z) continue;
    let blisko = false;
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const r = rodzajW(x + dx, y + dy); if (r && przy.includes(r)) blisko = true; }
    if (blisko && bayer(x, y) < 0.7) o.px[j * o.w + i] = ciemniej(o.px[j * o.w + i]) ;
  }
}
