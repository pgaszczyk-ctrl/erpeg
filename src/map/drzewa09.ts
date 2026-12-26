import type { ProfilFlory } from '../content/flora';
import { LICZBA_POKROJOW, drzewo, hash, szum, GATUNKI, type Rodzaj, type Drzewo, type PoraDrzewa } from '../gen';

// Drzewa overhaulu 09 (docs/paczka-dla-programisty/dane/gatunki_osm.json, SPEC_09 punkt 3): rozmieszczenie gęste
// i deterministyczne we współrzędnych świata (px generatora = px mapy × 2), więc każdy kawałek mapy i każdy telefon
// widzi te same drzewa w tych samych miejscach. Bez DOM-u (liczy się też w Web Workerze).

/** Dlaczego drzewa nie wolno ściąć (SPEC_09 punkt 4); sad = owocowe, potrząsa się nimi. */
export type Ochrona = 'park' | 'ozdobne' | 'sad' | 'gruby';
interface Regula { odstep: number; gestosc: number; wagi: [string, number][]; skraj?: boolean; chop?: number; ochrona?: Ochrona }

/** Reguły po rodzaju podłoża; odstęp w px mapy (z gatunki_osm.json, już ×0,55), gęstość = szansa w kratce. */
const REGULY: Partial<Record<Rodzaj, Regula>> = {
  park: { odstep: 12, gestosc: 0.63, ochrona: 'park', wagi: [['lipa', 0.3], ['dab', 0.25], ['buk', 0.15], ['brzoza', 0.15], ['krzak', 0.15]] },
  cmentarz: { odstep: 11, gestosc: 0.2, ochrona: 'park', wagi: [['lipa', 0.4], ['brzoza', 0.2], ['swierk', 0.2], ['krzak', 0.2]] },
  // Działki (w mapie rodzajów jako łąka): drzewa owocowe.
  laka: { odstep: 9, gestosc: 0.49, ochrona: 'sad', wagi: [['jablon', 0.45], ['sliwa', 0.25], ['grusza', 0.15], ['krzak', 0.15]] },
  mokradlo: { odstep: 9, gestosc: 0.56, chop: 0.2, wagi: [['olcha', 0.4], ['wierzba', 0.4], ['brzoza', 0.2]] },
  zarosla: { odstep: 6, gestosc: 0.9, chop: 0.2, wagi: [['krzak', 0.7], ['brzoza', 0.15], ['sosna', 0.15]] },
  las_iglasty: { odstep: 9, gestosc: 1, chop: 0.3, wagi: [['sosna', 0.65], ['swierk', 0.3], ['brzoza', 0.05]], skraj: true },
  // Lasy bez rodzaju liści w danych: las mieszany.
  las_lisciasty: { odstep: 9, gestosc: 1, chop: 0.3, wagi: [['sosna', 0.35], ['dab', 0.2], ['brzoza', 0.2], ['swierk', 0.15], ['buk', 0.1]], skraj: true },
  // Goła ziemia (tylko mapy świata): z rzadka to, co rośnie w okolicy na otwartym terenie.
  gola: { odstep: 16, gestosc: 0.09, ochrona: 'ozdobne', wagi: [['krzak', 1]] },
  trawa: { odstep: 16, gestosc: 0.17, ochrona: 'ozdobne', wagi: [['lipa', 0.3], ['brzoza', 0.3], ['krzak', 0.4]] },
};
/** Bliżej wody (gatunki_osm.json biomy.przyWodzieZamien). */
const PRZY_WODZIE: Record<string, string> = { lapacho: 'figowiec', lapacho_rozowe: 'figowiec', tropikalne: 'figowiec', dab: 'olcha', buk: 'olcha', lipa: 'wierzba', sosna: 'olcha' };
/** Kratka losowania (px generatora); gęstość reguły przeliczona na nią. */
const KRATKA = 12;
/** Kępy i polany (gatunki_osm.json kepy: szum w skali 120 px mapy, poniżej progu polana). */
const KEPY_SKALA = 240, PROG_POLANY = 0.32;
/** Ile wariantów każdego gatunku. */
export const WARIANTY = LICZBA_POKROJOW;

// Dziewięć klas w siatce świata. Każdy kwadrat 3×3 zawiera każdą klasę raz.
// Przesunięcie kolumn w każdym rzędzie przełamuje regularność, bez zależności od kolejności generowania.
function wariant(i: number, j: number) {
  const x = i + Math.floor(hash(0, j, 519) * 3);
  const w = ((j % 3 + 3) % 3) * 3 + ((x % 3 + 3) % 3);
  return w === 8 && hash(i, j, 506) < 0.25 ? WARIANTY - 1 : w;
}

const KIERUNKI = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
// Próbki mieszczą się w marginesie mapy rodzajów. Woda ma pierwszeństwo przed aleją.
function sasiedztwo(x: number, y: number, teren: (x: number, y: number) => Rodzaj | null, aleja: boolean) {
  let droga = false;
  for (const d of [10, 20, 32]) {
    for (const [dx, dy] of KIERUNKI) {
      const krok = dx && dy ? Math.round(d * 0.707) : d;
      const r = teren(x + krok * dx, y + krok * dy);
      if (r === 'woda') return 'woda';
      if (aleja && d <= 20 && (r === 'bruk' || r === 'trakt' || r === 'droga')) droga = true;
    }
  }
  return droga ? 'droga' : null;
}

/**
 * Drzewo: podstawa pnia (px generatora), gatunek, wariant; `c` = da się ściąć (ma zacios), `o` = dlaczego nie
 * (owocowe: 'sad'). Krzaki nie mają ani jednego, ani drugiego.
 * `z` = miejsce u właściciela, gdy drzewo rośnie w sąsiednim sektorze mapy świata (losy drzewa takie same z każdej mapy).
 */
export interface Drzewo09 { x: number; y: number; g: string; w: number; c?: 1; o?: Ochrona; z?: [number, number] }

/** Sektor mapy świata w px generatora (map/sektory.ts): prostokąt na tej mapie i x' = ax·x + bx, y' = ay·y + by u niego. */
export interface SektorDrzew { x0: number; y0: number; x1: number; y1: number; ax: number; bx: number; ay: number; by: number }
const CALA_MAPA: SektorDrzew = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity, ax: 1, bx: 0, ay: 1, by: 0 };
/** Stały identyfikator drzewa (to samo miejsce = to samo drzewo w każdym kawałku i na każdym telefonie). */
export const idDrzewa = (t: { x: number; y: number }) => `${t.x},${t.y}`;
/** Gatunki z owocami (potrząsanie zamiast ścinania). */
export const OWOCOWE = new Set(['jablon', 'grusza', 'sliwa']);

/** Drzewa, których podstawa leży w prostokącie świata (px generatora). `wolne` = czy nie stoi w budynku. */
export function rozstawDrzewa(x0: number, y0: number, w: number, h: number, rodzajW: (x: number, y: number) => Rodzaj | null, klimat: string, wolne: (x: number, y: number) => boolean, sadW?: (x: number, y: number) => boolean, sektory?: SektorDrzew[], flora?: (x: number, y: number) => ProfilFlory): Drzewo09[] {
  const out: Drzewo09[] = [];
  // Każdy sektor sadzi po swojemu, we własnej siatce: drzewo nie zmienia miejsca, gdy patrzy się na nie z sąsiedniej mapy.
  for (const s of sektory ?? [CALA_MAPA]) sadzWSektorze(out, s, x0, y0, w, h, rodzajW, klimat, wolne, sadW, flora);
  return out;
}

function sadzWSektorze(out: Drzewo09[], s: SektorDrzew, x0: number, y0: number, w: number, h: number, rodzajW: (x: number, y: number) => Rodzaj | null, klimat: string, wolne: (x: number, y: number) => boolean, sadW?: (x: number, y: number) => boolean, flora?: (x: number, y: number) => ProfilFlory) {
  const swoj = s.ax === 1 && s.bx === 0 && s.ay === 1 && s.by === 0;
  const mx = (v: number) => (swoj ? v : Math.round((v - s.bx) / s.ax)), my = (v: number) => (swoj ? v : Math.round((v - s.by) / s.ay));
  const kx0 = Math.floor((s.ax * Math.max(x0, s.x0) + s.bx) / KRATKA), ky0 = Math.floor((s.ay * Math.max(y0, s.y0) + s.by) / KRATKA);
  const kx1 = Math.floor((s.ax * Math.min(x0 + w - 1, s.x1) + s.bx) / KRATKA), ky1 = Math.floor((s.ay * Math.min(y0 + h - 1, s.y1) + s.by) / KRATKA);
  for (let ky = ky0; ky <= ky1; ky++) for (let kx = kx0; kx <= kx1; kx++) {
    // OSM orchard: co trzecia kratka, mały rozrzut, sporadyczny ubytek w rzędzie.
    // Testujemy właściwy punkt nawet gdy prostokąt przecina kratkę.
    const sx = kx * KRATKA + 5 + Math.floor(hash(kx, ky, 510) * 3);
    const sy = ky * KRATKA + 5 + Math.floor(hash(kx, ky, 511) * 3);
    const sad = kx % 3 === 0 && ky % 3 === 0 && sadW?.(mx(sx), my(sy)) && rodzajW(mx(sx), my(sy)) === 'laka';
    // (wx, wy) = miejsce w siatce właściciela, (x, y) = to samo na mapie, po której idziemy.
    const wx = sad ? sx : kx * KRATKA + Math.floor((0.15 + hash(kx, ky, 501) * 0.7) * KRATKA);
    const wy = sad ? sy : ky * KRATKA + Math.floor((0.15 + hash(kx, ky, 502) * 0.7) * KRATKA);
    const x = mx(wx), y = my(wy);
    if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) continue;
    const lx = (wx - s.bx) / s.ax, ly = (wy - s.by) / s.ay;
    if (lx < s.x0 || lx >= s.x1 || ly <= s.y0 || ly > s.y1) continue;
    const r = rodzajW(x, y);
    const reg = r && REGULY[r];
    if (!reg || (!sad && r === 'laka' && sadW?.(x, y))) continue;
    const odstep = reg.odstep * 2;
    let szansa = reg.gestosc * Math.min(1, (KRATKA * KRATKA) / (odstep * odstep));
    const kepa = szum(wx / KEPY_SKALA + 31, wy / KEPY_SKALA + 17);
    // Region przyrodniczy: własny skład i gęstość (profil 'europa' nie ma składu, więc rośnie to co w Polsce).
    const fl = flora?.(x, y), skladF = fl && skladRegionu(fl, r!);
    if (skladF && fl!.gestosc) szansa *= r === 'zarosla' ? fl!.gestosc[1] : r === 'trawa' || r === 'gola' ? fl!.gestosc[2] : r === 'park' || r === 'cmentarz' ? 1 : fl!.gestosc[0];
    else if (r === 'gola') continue;
    if (r !== 'trawa' && r !== 'gola') szansa *= kepa < PROG_POLANY ? 0.15 : 1;
    if (hash(kx, ky, 503) >= (sad ? 0.94 : szansa)) continue;
    // Pień na tym samym podłożu (nie na drodze, w wodzie ani przy samym brzegu) i nie w budynku.
    if (rodzajW(x - 3, y) !== r || rodzajW(x + 3, y) !== r || rodzajW(x, y - 3) !== r || rodzajW(x, y + 3) !== r) continue;
    if (!wolne(x, y)) continue;
    // Nie przy torach (trawa między torami na stacji to teren kolei).
    if ([[16, 0], [-16, 0], [0, 16], [0, -16], [12, 12], [-12, -12], [12, -12], [-12, 12]].some(([dx, dy]) => rodzajW(x + dx, y + dy) === 'tory')) continue;
    let g = losuj(reg.wagi, hash(kx, ky, 504));
    // Skraj lasu: częściej krzaki.
    if (reg.skraj && !skladF && g !== 'krzak' && [[32, 0], [-32, 0], [0, 32], [0, -32]].some(([dx, dy]) => rodzajW(x + dx, y + dy) !== r) && hash(kx, ky, 505) < 0.4) g = 'krzak';
    if (skladF) {
      const u = hash(kx, ky, 508);
      // Zakątki: gaj bambusa i gaj palm zamiast równej mieszanki wszędzie.
      g = fl!.dzungla && r === 'las_lisciasty' && kepa > 0.7 && u < 0.45 ? (u < 0.3 ? 'krzak_bambus' : 'palma') : losuj(skladF, u);
    } else if (klimat.startsWith('tropik')) g = tropikalny(klimat, r!, hash(kx, ky, 508), kepa);
    else g = wedlugKlimatu(g, klimat, r!, hash(kx, ky, 508));
    if (sad) {
      const u = hash(Math.floor(kx / 32), ky, 512);
      g = u < 0.55 ? 'jablon' : u < 0.8 ? 'sliwa' : 'grusza';
    }
    const aleja = (r === 'park' || r === 'trawa') && !g.startsWith('krzak');
    if (aleja || PRZY_WODZIE[g]) {
      const obok = sasiedztwo(x, y, rodzajW, aleja);
      if (obok === 'woda') g = (skladF && !PRZY_WODZIE[g]?.startsWith('fig') ? undefined : PRZY_WODZIE[g]) ?? g;
      else if (obok === 'droga' && hash(kx, ky, 513) < 0.76) {
        if (skladF) { if (skladF.some(([k]) => k === 'cyprys')) g = 'cyprys'; }
        else if (klimat === 'umiarkowany') g = 'topola';
        else if (klimat === 'srodziemnomorski' || klimat === 'balkany') g = 'cyprys';
      }
    }
    const t: Drzewo09 = { x, y, g, w: sad ? wariant(ky / 3, kx / 3) : wariant(kx, ky) };
    if (!swoj) t.z = [wx, wy];
    if (OWOCOWE.has(g)) t.o = 'sad';
    else if (!g.startsWith('krzak')) {
      // Ścinalne tylko w lasach i zaroślach, część drzew (gatunki_osm.json chop), i tylko gatunki z zaciosem.
      if (reg.chop && GATUNKI[g].sciecie && hash(kx, ky, 507) < reg.chop) t.c = 1;
      else t.o = reg.ochrona ?? 'gruby';
    }
    out.push(t);
  }
}

function skladRegionu(f: ProfilFlory, r: Rodzaj): [string, number][] | undefined {
  switch (r) {
    case 'las_lisciasty': case 'las_iglasty': return f.las;
    case 'zarosla': return f.zarosla;
    case 'park': case 'cmentarz': return f.park;
    case 'trawa': case 'gola': return f.trawa;
    case 'mokradlo': return f.mokradlo ?? f.las;
    case 'laka': return f.dzungla ? DZUNGLA_WAGI.laka : undefined;
    default: return undefined;
  }
}

/**
 * Gatunki według klimatu (raport 19.11.2026: w Burgas te same lipy co w Lublinie). Zamiana po wylosowaniu, więc
 * rozstaw drzew zostaje ten sam, zmienia się tylko, co rośnie. `u` = 0..1 stałe dla miejsca.
 */
function wedlugKlimatu(g: string, klimat: string, r: Rodzaj, u: number): string {
  const lisciaste = g === 'lipa' || g === 'dab' || g === 'buk' || g === 'brzoza';
  const miejskie = r === 'park' || r === 'trawa' || r === 'cmentarz';
  switch (klimat) {
    case 'srodziemnomorski':
      if (g === 'swierk') return 'sosna';
      if (lisciaste && miejskie) return u < 0.35 ? 'cyprys' : u < 0.6 ? 'palma' : u < 0.8 ? g : 'krzak_kwitnacy';
      if (lisciaste) return u < 0.3 ? 'cyprys' : g;
      return g;
    case 'balkany':
      if (lisciaste && miejskie) return u < 0.25 ? 'cyprys' : u < 0.33 ? 'palma' : g;
      return g;
    case 'suchy': case 'afryka': case 'ameryka_lacinska':
      if (g === 'swierk' || g === 'sosna') return u < 0.5 ? 'palma' : 'jalowiec';
      if (lisciaste) return u < 0.55 ? 'palma' : u < 0.75 ? 'krzak_kwitnacy' : g;
      return g;
    case 'polnoc':
      if (g === 'dab' || g === 'buk' || g === 'lipa') return u < 0.5 ? 'brzoza' : 'swierk';
      return g;
    default:
      return g;
  }
}

/**
 * Dżungla (właściciel, 24.12.2026: „nie tylko palmy, więcej różnorodnych drzew, liany”): między zwrotnikami cały las
 * ma własny skład gatunków. Liczba i miejsca drzew zostają; zmienia się tylko, co rośnie. Skład zależy też od kępy
 * (ten sam szum co polany), więc gdzieniegdzie jest więcej bambusa albo palm. Sawanna Afryki ma akacje.
 */
const DZUNGLA_WAGI: Partial<Record<Rodzaj, [string, number][]>> = {
  las_lisciasty: [['tropikalne', 0.2], ['kapok', 0.09], ['figowiec', 0.09], ['palma', 0.12], ['cekropia', 0.1], ['paprotnik', 0.1],
    ['lapacho', 0.03], ['lapacho_rozowe', 0.03], ['krzak_banan', 0.1], ['krzak_lisc', 0.1], ['krzak_bambus', 0.04]],
  zarosla: [['krzak_lisc', 0.32], ['krzak', 0.18], ['krzak_kwitnacy', 0.07], ['krzak_banan', 0.1], ['paprotnik', 0.13], ['cekropia', 0.08], ['tropikalne', 0.07], ['palma', 0.05]],
  mokradlo: [['figowiec', 0.3], ['palma', 0.25], ['krzak_bambus', 0.15], ['krzak_lisc', 0.2], ['paprotnik', 0.1]],
  park: [['palma', 0.35], ['lapacho', 0.12], ['lapacho_rozowe', 0.12], ['tropikalne', 0.2], ['figowiec', 0.09], ['krzak_kwitnacy', 0.12]],
  cmentarz: [['palma', 0.4], ['figowiec', 0.2], ['tropikalne', 0.2], ['krzak_kwitnacy', 0.2]],
  trawa: [['palma', 0.3], ['tropikalne', 0.15], ['lapacho', 0.05], ['lapacho_rozowe', 0.05], ['krzak_banan', 0.15], ['krzak_lisc', 0.3]],
  laka: [['jablon', 0.3], ['sliwa', 0.15], ['grusza', 0.1], ['krzak_banan', 0.45]],
};
const SAWANNA_WAGI: [string, number][] = [['akacja', 0.38], ['krzak', 0.34], ['krzak_kwitnacy', 0.08], ['palma', 0.08], ['tropikalne', 0.12]];
function tropikalny(klimat: string, r: Rodzaj, u: number, kepa: number): string {
  if (klimat === 'tropik-afryka' && (r === 'zarosla' || r === 'trawa')) return losuj(SAWANNA_WAGI, u);
  const wagi = DZUNGLA_WAGI[r === 'las_iglasty' ? 'las_lisciasty' : r]!;
  // Zakątki: gaj bambusa i gaj palm zamiast równej mieszanki wszędzie.
  if (r === 'las_lisciasty' && kepa > 0.7 && u < 0.45) return u < 0.3 ? 'krzak_bambus' : 'palma';
  if (r === 'las_lisciasty' && kepa > 0.36 && kepa < 0.42 && u < 0.35) return 'palma';
  return losuj(wagi, u);
}

function losuj(wagi: [string, number][], u: number) {
  for (const [k, v] of wagi) if ((u -= v) < 0) return k;
  return wagi[wagi.length - 1][0];
}

/** Gotowe drzewa (gatunek × wariant), liczone raz. */
const gotowe = new Map<string, Drzewo>();
export function drzewoZ(g: string, w: number, pora: PoraDrzewa = 'lato'): Drzewo {
  if (!GATUNKI[g].lisciaste) pora = 'lato';
  const k = `${g}-${w}-${pora}`;
  let d = gotowe.get(k);
  if (!d) {
    d = drzewo(g, 1000 + w * 77 + g.length * 13, undefined, pora, w);
    gotowe.set(k, d);
  }
  return d;
}

/** Stan drzew na czas sesji: ścięte i strząśnięte drzewa wracają przy następnym logowaniu (jak dawniej). */
export const STAN = { chrust: new Set<string>(), sciete: new Set<string>(), owoce: new Map<string, number>(), zebrane: new Set<string>() };
/** Nowe logowanie: drzewa odrastają, owoce wracają, zebrane warzywa na polach odrastają. */
export function odrostDrzew() {
  STAN.chrust.clear();
  STAN.sciete.clear();
  STAN.owoce.clear();
  STAN.zebrane.clear();
}
