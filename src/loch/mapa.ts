// Loch jako mała osobna mapa (jak mapy miasteczek): ściany to „budynki” (zatrzymują bohatera, potwory, pociski
// i wzrok – mgła wojny działa sama), podłoga to jeden utwardzony obszar (pełna prędkość). MapRenderer jej nie
// maluje: rysunek robi scenes/Lochy.ts (LochWnetrze). Id mapy niesie wszystko, co potrzebne do odtworzenia:
//   loch:<rodzaj>:<seed>:<lat>:<lon>
import {komora,type Sala} from '../kampania/gra/komora';
import { CityMap, PX_PER_M } from '../map/CityMap';
import { jaskiniowy, klasaGlebi, type RodzajLochu } from '../content/lochy';
import { poziomSzybu, poziomyGlebi, postawSzyb, postawWyrwe, seedJaskini, wyrwaDomu } from './glebia';
import { SKALE, regionZloz, skalaZLitery, surowceW, type SkalaLochu } from '../content/kopalnie';
import { planLochu, poziomyLochu, type PlanLochu } from './plan';
import { obrysDomu, planDomu } from './dom';
import type { Podziemie } from '../balans/wejscia';
import { planPodziemia } from './podziemia';
import { murFortu, planMuru, pomostMuru } from '../forty/mur';
import { LITERA_FRAKCJI, type Frakcja } from '../content/przejete';

export interface IdLochu { /** Dalsza część walki z ulicy: kanał, nora, tunel, jama albo kryjówka. */ kanal?:Podziemie; sala?:Sala; rodzaj: RodzajLochu; seed: number; lat: number; lon: number; tutorial?: boolean; /** A mission stage's dungeon (Etap typ 'loch'). */ misja?: boolean; /** Level below the surface (1 = first, default). */ poziom?: number; /** Caves and mines: size (content/kopalnie.ts; default 'zwykly'). */ skala?: SkalaLochu; /** Zajęty dom (src/loch/dom.ts): kto, ile pięter, piwnica, klasa parteru. Piętro 0 = piwnica. */ dom?: { frakcja: Frakcja; pieter: number; piwnica: boolean; klasa: number }; /** Jaskinia pod piwnicą domu: poziom 1 = −2 (etap 5, src/loch/glebia.ts). */ glebia?: number; /** Mur fortu (etap 6, src/forty/mur.ts): chodnik obronny zamiast domu. */ mur?: boolean }

export const RODZAJ_PODZIEMIA: Record<Podziemie, RodzajLochu> = { kanal: 'podziemia', norka: 'jaskinia', tunel: 'jaskinia', jama: 'jaskinia', melina: 'dom' };

export const jestLochem = (id: string) => id.startsWith('loch:');

/** Names of mission dungeons by map id (set when going down; the HUD and map screen read them). */
export const nazwyLochow = new Map<string, string>();

export function idLochu(l: IdLochu) {
  const p = l.poziom !== undefined && l.poziom !== 1 ? `:p${l.poziom}` : '';
  const k = l.skala && l.skala !== 'zwykly' ? `:k${SKALE[l.skala].litera}` : '';
  const d = l.dom ? `:h${l.dom.klasa}${LITERA_FRAKCJI[l.dom.frakcja]}${l.dom.pieter}${l.dom.piwnica ? 1 : 0}${l.glebia ? `:g${l.glebia}` : ''}${l.mur ? ':m' : ''}` : '';
  return `loch:${l.kanal ? l.kanal+':' : l.sala ? l.sala+':' : l.tutorial ? 'prolog:' : l.misja ? 'misja:' : ''}${l.rodzaj}:${l.seed}:${l.lat.toFixed(5)}:${l.lon.toFixed(5)}${d}${k}${p}`;
}

/** The same dungeon, another level. In the cave under a house the level is the cave's (0 = back in the cellar). */
export function idPoziomu(id: string, poziom: number) {
  const l = czytajIdLochu(id);
  if (l?.glebia) return idGlebi(id, poziom);
  return l ? idLochu({ ...l, poziom }) : id;
}

/** The cave under a house's cellar, level g (0 = the cellar itself). */
export function idGlebi(id: string, g: number) {
  const l = czytajIdLochu(id);
  if (!l?.dom) return id;
  return idLochu({ ...l, poziom: 0, glebia: g > 0 ? g : undefined });
}

/** How many levels the dungeon has (missions and the prologue: one). */
export function poziomyId(l: IdLochu) {
  if (l.kanal) return {normalne:5,ukryty:false};
  if (l.dom) return { normalne: l.dom.pieter, ukryty: false };
  return l.sala || l.tutorial || l.misja ? { normalne: 1, ukryty: false } : poziomyLochu(l.rodzaj, l.seed, l.skala);
}

export function czytajIdLochu(id: string): IdLochu | null {
  const m = /^loch:(kanal:|norka:|tunel:|jama:|melina:|piec:|sklad:|kotly:|prolog:|misja:)?(krypta|podziemia|jaskinia|kopalnia|dom):(\d+):(-?[\d.]+):(-?[\d.]+)(?::h(\d)([cbkra])(\d)([01])(?::g(\d))?(:m)?)?(?::k([a-z]))?(?::p(\d+))?$/.exec(id);
  if (!m) return null;
  const dom = m[6] ? { klasa: Number(m[6]), frakcja: ((Object.keys(LITERA_FRAKCJI) as Frakcja[]).find((f) => LITERA_FRAKCJI[f] === m[7]) ?? 'chochliki'), pieter: Number(m[8]), piwnica: m[9] === '1' } : undefined;
  if(m[1]&&Object.hasOwn(RODZAJ_PODZIEMIA,m[1].slice(0,-1))){
    const kanal=m[1].slice(0,-1) as Podziemie, rodzaj=RODZAJ_PODZIEMIA[kanal];
    if(m[2]!==rodzaj||m[6]||m[12]||!['3','4','5'].includes(m[13]))return null;
    return {kanal,rodzaj,seed:Number(m[3]),lat:Number(m[4]),lon:Number(m[5]),poziom:Number(m[13])};
  }
  const sala=m[1]==='piec:'?'piec':m[1]==='sklad:'?'sklad':m[1]==='kotly:'?'kotly':undefined;
  if(sala&&(m[2]!=='podziemia'||m[6]||m[12]||m[13]))return null;
  return { ...(sala?{sala}:{}),tutorial: m[1] === 'prolog:', misja: m[1] === 'misja:', rodzaj: m[2] as RodzajLochu, seed: Number(m[3]), lat: Number(m[4]), lon: Number(m[5]), dom, glebia: m[10] ? Number(m[10]) : undefined, mur: !!m[11], skala: skalaZLitery(m[12]), poziom: m[13] ? Number(m[13]) : 1 };
}

/** Mapa lochu z jej planem (`city.loch`). */
export function mapaLochu(id: string): CityMap {
  const l = czytajIdLochu(id);
  if (!l) throw new Error('Nieznany loch');
  if(l.kanal) {
    return mapaZPlanu(planPodziemia(l.kanal,l.seed,l.poziom!),l,id);
  }
  if(l.sala)return mapaZPlanu(komora(l.seed,l.sala),l,id);
  const lv = poziomyId(l);
  const dom = l.rodzaj === 'dom' ? l.dom ?? { frakcja: 'chochliki' as Frakcja, pieter: 1, piwnica: false, klasa: 1 } : null;
  if (dom && l.mur) {
    // Mur fortu: chodnik obronny nad zdjęciem fortu z góry (src/forty/mur.ts; dane z tej strony gry).
    const d = murFortu(l.seed);
    if (!d) throw new Error('Nieznany mur');
    const city = mapaZPlanu(planMuru(l.seed, d, dom.frakcja, dom.klasa), l, id, true);
    // Kroki zatrzymuje gładki brzeg pomostu (ten sam, który rysuje LochWnetrze), nie kratki.
    const pm = pomostMuru(l.seed, d);
    city.przeszkoda = (x, y) => !pm.na(x, y, FORT_ZAPAS_KROKU);
    return city;
  }
  if (dom && l.glebia) {
    // Jaskinia pod domem: zwykły plan jaskini z numeru domu, klasa rośnie z głębokością.
    const sj = seedJaskini(l.seed), K = poziomyGlebi(l.seed), g = Math.min(l.glebia, K);
    const plan = planLochu('jaskinia', sj, false, { poziom: g, normalne: K, ukryty: false }, { skala: 'zwykly', surowce: surowceW(l.lat, l.lon), wRegionie: !!regionZloz(l.lat, l.lon) });
    plan.klasa = klasaGlebi(dom.klasa, g);
    plan.podDomem = { g, poziomy: K, klasaDomu: dom.klasa };
    plan.szyb = g === poziomSzybu(l.seed) ? postawSzyb(plan) : null;
    return mapaZPlanu(plan, l, id);
  }
  if (dom) {
    const ob = obrysDomu(l.seed);
    const poziom = Math.max(dom.piwnica ? 0 : 1, Math.min(dom.pieter, l.poziom ?? 1));
    const plan = planDomu({ rings: ob?.rings ?? [], drzwi: ob?.drzwi ?? { x: 10, y: 14 }, ...dom }, l.seed, poziom);
    if (poziom === 0 && wyrwaDomu(l.seed, dom.piwnica)) plan.wyrwa = postawWyrwe(plan);
    return mapaZPlanu(plan, l, id);
  }
  // Jaskinie i kopalnie: surowce żył i ich liczba z miejsca (region złóż – 2× więcej).
  const opcje = jaskiniowy(l.rodzaj) && !l.tutorial && !l.misja ? { skala: l.skala, surowce: surowceW(l.lat, l.lon), wRegionie: !!regionZloz(l.lat, l.lon) } : { skala: l.skala };
  const plan = planLochu(l.rodzaj, l.seed, l.tutorial, { poziom: Math.min(l.poziom ?? 1, lv.normalne + (lv.ukryty ? 1 : 0)), ...lv }, opcje);
  return mapaZPlanu(plan, l, id);
}

export function mapaZPlanu(plan: PlanLochu, l: IdLochu, id: string, otwarte = false): CityMap {
  const T = plan.T;
  const W = plan.w * T, H = plan.h * T;
  // Jednostki mapy = px (unitsPerM = PX_PER_M → k = 1); pierścienie zapisane różnicowo jak w plikach map.
  const prost = (x0: number, y0: number, x1: number, y1: number) => [x0, y0, x1 - x0, 0, 0, y1 - y0, x0 - x1, 0];
  const dLat = H / PX_PER_M / 111_132, dLon = W / PX_PER_M / (111_320 * Math.cos((l.lat * Math.PI) / 180));
  const raw = {
    unitsPerM: PX_PER_M,
    bounds: { minLat: l.lat - dLat, maxLat: l.lat, minLon: l.lon, maxLon: l.lon + dLon },
    w: W / PX_PER_M,
    h: H / PX_PER_M,
    boundary: [prost(0, 0, W, H)],
    // Otwarte (mur fortu): bez ścian – kroki zatrzymuje brzeg pomostu (city.przeszkoda), wzrok sięga fortu w dole.
    areas: [['paved', prost(T, T, W - T, H - T)]] as [string, ...number[][]][],
    lines: [] as [string, number, number[], string | 0][],
    buildings: (otwarte ? [] : plan.sciany.map(([x0, y0, x1, y1]) => [[prost(x0 * T, y0 * T, x1 * T, y1 * T)], 0, 0, 1])) as [number[][], string | 0, string | 0, number][],
  };
  const city = new CityMap(raw, id);
  city.loch = plan;
  return city;
}

/** Ile px mapy od brzegu pomostu muru stoją stopy (balustrada ma ~1 px). */
const FORT_ZAPAS_KROKU = 1.1;

export type { PlanLochu };
