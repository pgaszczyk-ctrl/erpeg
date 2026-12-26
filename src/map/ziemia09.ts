import { profilFlory, type ProfilFlory } from '../content/flora';
import type { FloraZlecenia } from './flora';
import type { Runo } from '../gen/runo';
import { pobocza, okruchy } from '../gen/pobocza';
import { skarpy, zachowajDrzewo, type profil } from './skarpy';
import { rotate, ring } from './obrot';
import type { Okno } from '../gen/budynki';
import { swiatyniaNaDachu, opcjeSwiatyni, type Swiatynia, brylaNaDachu, opcjeObrotowe, type FormaObrotowa } from '../gen/swiatynie';
import { czescRegularna, rMaksFormy, wymiaryDachu } from '../gen/dachySwiatyn';
import { prostokatnosc } from '../gen/dachyKsztalt';
import { ksztaltNaDachu, opcjeKsztaltu, type FormaKsztaltu } from '../gen/dachyKsztalt';
import { rozstawDrzewa, drzewoZ, idDrzewa, type Drzewo09, type SektorDrzew } from './drzewa09';
import { promienCienia, malujMost, type Most } from '../gen';
import { tor, kolorPodloza, koleiny, ozdobyBruku, ozdobyTraktu, odlegloscOdBrzegu, szum } from '../gen';
import { rurociagWzdluz } from '../gen';
import type { Rura09 } from './rury09';
import { malujKociol } from './kociol09';
import { wyposazPeron, type Peron09 } from './dworzec09';
import { stragany } from './targ09';
import { pasyPola, uprawaPasa, malujPas, type Sprite, type DoZebrania } from '../gen';
import { malujMozaike, naMozaice, type Mozaika09 } from './mozaika09';
import { grobyW, KROK_KATA } from './groby09';
import { polozPlyte, rysujSprzet, sladSprzetu, type Sprzet } from './sprzetyZiemia';
import { malujSiedlisko } from '../siedliska/ziemia';
import { wWielokacie, odlegloscOdObrysu } from '../siedliska/kolizje';
import type { Siedlisko } from '../siedliska/typy';
import { malujTerenWejscia, przyWejsciu, rysujWejscie, type RysunekWejscia, type WejscieMapy } from '../loch/wejscieBryla';
import { wPolanie, type Polana } from './polana';
import { stylPoId } from '../content/styleRegionow';
import { brudWokol, type Zaniedbanie } from '../gen/przejete';
import { PRZEJETE } from '../content/przejete';
import { GATUNKI, osniezPodloze, oszronPodloze, poraNaZiemi, malujPodloze, malujWode, posiejRuno, runo, nowy, hash, hex, ciemniej, mieszaj, budynek, cienBudynku, tonyZKoloru, MATERIALY, poziomSteampunku, poleM2, type WielkoscMiasta, type ZrodloPary, type Rodzaj, type Obraz } from '../gen';

// Ziemia i budynki kawałka z generatora (overhaul 09) – bez DOM-u, więc liczy się też w Web Workerze (ziemia09.worker.ts).

/** Piksele generatora na piksel mapy (art: 1 px = 0,5 px mapy). */
export const GEN_DOTS = 2;
/** Margines mapy rodzajów dookoła kawałka (woda czyta rodzaj do 32 px od brzegu, granice drżą o ±2). */
export const MARGINES = 40;

/** Rodzaje w mapie rodzajów: podłoża generatora i peron (dla generatora to chodnik, krawędź dorysowujemy sami). */
export type Rodzaj09 = Rodzaj | 'peron' | 'targ' | 'sad';
export const RODZAJE: Rodzaj09[] = [
  'trawa', 'laka', 'park', 'las_lisciasty', 'las_iglasty', 'bruk', 'chodnik', 'plac', 'droga', 'piasek', 'woda',
  'pole_orka', 'pole_zboze', 'zarosla', 'parking', 'cmentarz', 'mokradlo', 'skala', 'tory', 'peron', 'targ', 'klepisko', 'bloto', 'plycizna',
  // Not drawn on the kind canvas: cobbles outside built-up land become 'trakt' in the worker (zabudowa).
  'trakt', 'sad', 'gola', 'lod',
];
const SAD_ID = RODZAJE.indexOf('sad');
const BRUK_ID = RODZAJE.indexOf('bruk'), TRAKT_ID = RODZAJE.indexOf('trakt');
const PERON_ID = RODZAJE.indexOf('peron'), TORY_ID = RODZAJE.indexOf('tory'), TARG_ID = RODZAJE.indexOf('targ');

/** Budynek do namalowania (współrzędne w px generatora = px mapy × GEN_DOTS). */
export interface Budynek09 {
  /** Pixel delta on a render-only copy. Original height and footprint stay canonical. */
  podniesienie?: number;
  widok?:number;
  wieze?: import('./nauka').Wieza[];
  r: number[];
  dziury: number[][];
  h: number;
  seed: number;
  drzwi?: [number, number];
  /** Kolory miejsc wyróżnionych w grze (sklep, szkoła, misja): dach i ściana. */
  hl?: [string, string];
  /** Styl regionu świata (src/content/styleRegionow.ts), np. 'srodziemnomorski'; brak = Polska. */
  region?: string;
  /** Wysokość jednego poziomu gry (px generatora, `ksztaltBudynku`): duże okna, drzwi, mur pruski. */
  poziom?: number;
  /** Wysoki budynek (od POZIOMY.osobnoOd): w kawałku tylko jego cień, sam budynek gra stawia jako osobny obrazek z prześwitem. */
  osobno?: boolean;
  /** Część zabytku od grafika (G12): w kawałku tylko jej cień, obraz zabytku stawia gra (Zabytki.ts). */
  zabytek?: boolean;
  /** Id budynku z mapy (wysokie budynki gra trzyma pod nim). */
  id?: number;
  /** Świątynia innego wyznania: cebulaste kopuły (cerkiew) albo kopuła z minaretem (meczet). */
  swiatynia?: Swiatynia;
  /** Roof form instead of the ordinary hip roof (src/gen/dachySwiatyn.ts / dachyKsztalt.ts). */
  forma?: FormaObrotowa | FormaKsztaltu;
  /** Snow on the roof, 0..1 coverage (src/gen/snieg.ts), quantized so pictures can be cached. */
  snieg?: number;
  /** Hoarfrost on the roof 0..1 (cold nights), quantized. */
  szron?: number;
  /** Zajęty dziś przez chochliki/bandytów (src/przejete.ts): mroczniejszy, brud dookoła, dym. */
  przejety?: Zaniedbanie;
}

export interface Zlecenie {
  osobnePnie?: boolean;
  profil?: ReturnType<typeof profil>;
  /** Climate style id of the chunk's place (content/styleRegionow.ts): trees by climate. */
  klimat?: string;
  /** Between the tropics (dzungla.ts): the trees are tropical whatever the building style. */
  tropik?: boolean;
  /** Region przyrodniczy (map/flora.ts); brak = mapy Lublina i miasteczek, wszystko jak dotąd. */
  flora?: FloraZlecenia;
  /** World maps, only near a sector's line: which sectors plant here (drzewa09.ts SektorDrzew). */
  sektory?: SektorDrzew[];
  /** Keep old footprints for nature placement; omit only old building artwork/shadows. */
  hideArchitecture?: boolean;
  ids: Uint8Array; S: number; X0: number; Y0: number; N: number; budynki: Budynek09[]; noc: boolean;
  /** Cienie od słońca (content/slonce.ts): długość względem zwykłej i siła 0..1; brak = zwykły cień. */
  slonce?: { dl: number; sila: number };
  /** Drzewa ścięte w tej sesji (idDrzewa): zamiast pnia pieniek, bez korony i cienia. */
  sciete: string[];
  /** Tory kolejowe w okolicy kawałka, px generatora. */
  tory: number[][];
  /** Tory tramwajowe: tylko koleiny w jezdni. */
  tramwaje?: number[][];
  /** Perony w okolicy (do steampunkowego wyposażenia, dworzec09.ts). */
  perony: Peron09[];
  /** Pola uprawne i działki sięgające kawałka (pełny obrys w px generatora, ziarno = id obszaru OSM). */
  pola: Pole09[];
  /** Miesiąc gracza (0–11): wygląd upraw. */
  miesiac: number;
  /** Rośliny zebrane w tej sesji (idRosliny): dołek po zbiorze. */
  zebrane: string[];
  /** Udział roślin dojrzałych do zebrania (pokrętło admina pola_dojrzale). */
  dojrzale: number;
  /** Wielkość miejscowości (Lublin = duże): ile steampunku na budynkach (GENERATOR_SWIATA 0.10). */
  miasto: WielkoscMiasta;
  /** Obrazki z kostki w posadzce w okolicy kawałka (content/mozaiki.ts). */
  mozaiki?: Mozaika09[];
  /** Road-side pipes on test, planned once when painting a chunk. */
  rury?: Rura09[];
  /** Mountains (MapRenderer strefyGor): heights over the treeline (m) on a grid of `b` generator px (w × w corners from the kind map's corner); no trees from `las` up. */
  strefy?: { b: number; w: number; h: Float32Array; las: number };
  /** Mountain trails near the chunk (gen px polylines + half width) and their tree-free / thinner bands (gen px from the edge). */
  szlaki?: { linie: { p: number[]; pol: number }[]; wolne: number; rzadziej: number; zostaje: number };
  /** Snow on the ground: constant coverage `p` (0..1), or a grid of coverage every `b` gen px (w × w corners from the kind map's corner; mountains: more snow higher up). */
  snieg?: { p: number } | { b: number; w: number; g: Float32Array };
  /** Hoarfrost 0..1 on the ground (21–7 at ≤ 0 °C, owner 7 Dec 2026). */
  szron?: number;
  /** Pora roku w kawałku (content/poryRoku.ts): kolor trawy i łąk, zimą gołe liściaste rzucają rzadki cień. */
  pora?: 'wiosna' | 'lato' | 'jesien' | 'zima';
  /** Siedliska sięgające kawałka (px generatora, siedliska/ziemia.ts doGeneratora): cienie, palenisko, bez drzew w obrysie. */
  siedliska?: Siedlisko[];
  /** Wejścia do jaskiń i katakumb przy kawałku: ziemia, rumosz i cień pod bryłą, bez drzew i grobów w tym miejscu. */
  wejscia?: WejscieMapy[];
  /** Sama ziemia (z porą roku i śniegiem), bez grobów, drzew i budynków: barwi trawę na kopcu wejścia. */
  tylkoZiemia?: boolean;
  /** Miejsca bez drzew (wypożyczalnie; px generatora). */
  polany?: Polana[];
  /**
   * Built-up land (CityMap.zabudowa) on a grid of `b` gen px, w × h corners from (x0, y0) gen px, 0..255: low = between
   * towns, where streets are 'trakt' (rutted cart road) instead of cobbles and grass grows tall. Missing = all town.
   */
  zabudowa?: { x0: number; y0: number; b: number; w: number; h: number; v: Uint8Array };
  /** Bridges/viaducts (gen px), drawn over the ground, tracks and platforms. */
  mosty?: Most[];
}

/** Pole (farmland) albo działki (allotments) do obsiania pasami (src/gen/pola.ts, zadanie G11). */
export interface Pole09 { r: number[]; seed: number; dz: boolean }

/** Rysunki roślin od grafika (public/uprawy, zamówienie 12), wysłane do Web Workera raz przy starcie gry. */
let RYSUNKI: Record<string, Sprite> | undefined;
export function ustawRysunkiUpraw(r: Record<string, Sprite>) {
  RYSUNKI = r;
}

const losuj = (lista: [string, number][], u: number) => {
  const suma = lista.reduce((s, [, w]) => s + w, 0);
  let t = u * suma;
  for (const [k, w] of lista) if ((t -= w) < 0) return k;
  return lista[0][0];
};

/** Materiał w kolorze wyróżnienia (pięć tonów od ciemnego do jasnego), zapamiętany pod kluczem koloru. */
function materialZKoloru(kolor: string, wzor: 'dachowka' | 'gladki') {
  const klucz = `hl_${wzor}_${kolor}`;
  if (!MATERIALY[klucz]) {
    MATERIALY[klucz] = { ...tonyZKoloru(hex(kolor)), wzor };
  }
  return klucz;
}

function wPierscieniu(r: number[], x: number, y: number) {
  let w = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if ((r[i + 1] > y) !== (r[j + 1] > y) && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) w = !w;
  return w;
}

/** Gotowe obrazy budynków (duży budynek leży w kilku kawałkach mapy; liczony raz). Najdawniej użyte wypadają. */
const pamiec = new Map<string, ReturnType<typeof budynek>>();
const PAMIEC_PX = 3_000_000; // ok. 12 MB na każdy Web Worker
let pamiecPx = 0;
function zapamietaj(klucz: string, b: ReturnType<typeof budynek>) {
  const px = b.obraz.w * b.obraz.h;
  if (px > PAMIEC_PX / 2) return;
  pamiec.set(klucz, b);
  pamiecPx += px;
  for (const [k, v] of pamiec) {
    if (pamiecPx <= PAMIEC_PX) break;
    pamiec.delete(k);
    pamiecPx -= v.obraz.w * v.obraz.h;
  }
}

/** Budynki i pnie drzew: cienie na ziemi, potem wszystko od północy na południe (dach kopertowy z kalenicami, ściany, okna; pień). */
function malujBudynki(o: Obraz, X0: number, Y0: number, budynki: Budynek09[], drzewa: Drzewo09[], noc: boolean, sciete: Set<string>, miasto: WielkoscMiasta, wyrzuty: ZrodloPary[], okna: Okno[], hideArchitecture = false, zima = false, slonce = { dl: 1, sila: 1 }, osobnePnie=false) {
  // Cienie od słońca: dłuższe przy niskim słońcu, krótsze w południe, słabsze o zmierzchu i pod chmurami, w nocy żadne.
  if (slonce.sila > 0) {
    const cien = new Uint8Array(o.w * o.h);
    if (!hideArchitecture) for (const b of budynki) cienBudynku(b.r, b.h * slonce.dl, cien, o.w, o.h, X0, Y0);
    // Zimą gołe liściaste rzucają rzadki, ażurowy cień gałęzi (co trzeci piksel), nie pełną plamę korony.
    for (const t of drzewa) if (!sciete.has(idDrzewa(t))) cienDrzewa(t, cien, o.w, o.h, X0, Y0, zima && !!GATUNKI[t.g]?.lisciaste, slonce.dl);
    if (slonce.sila >= 1) { for (let k = 0; k < cien.length; k++) if (cien[k] && o.px[k]) o.px[k] = ciemniej(o.px[k]); }
    else for (let k = 0; k < cien.length; k++) if (cien[k] && o.px[k]) { const c = o.px[k]; o.px[k] = ((c & 0xff000000) | (mieszaj(c, ciemniej(c), slonce.sila) & 0xffffff)) >>> 0; }
  }
  const lista: [number, Budynek09 | Drzewo09][] = [
    ...budynki.map((b) => [dolBudynku(b), b] as [number, Budynek09]),
    ...drzewa.map((t) => [t.y, t] as [number, Drzewo09]),
  ];
  lista.sort((a, b) => a[0] - b[0]);
  for (const [, rzecz] of lista) {
    if ('osobno' in rzecz && (rzecz.osobno || rzecz.zabytek)) continue;
    if ('g' in rzecz) {
      if(osobnePnie && !sciete.has(idDrzewa(rzecz)))continue;
      const d = drzewoZ(rzecz.g, rzecz.w);
      const pien = sciete.has(idDrzewa(rzecz)) ? d.pieniek : rzecz.c && d.pienZacios ? d.pienZacios : d.pien;
      naloz(o, pien, rzecz.x - d.kotwica[0] - X0, rzecz.y - d.kotwica[1] - Y0);
      continue;
    }
    if (!hideArchitecture) malujBudynek(o, X0, Y0, rzecz, noc, miasto, wyrzuty, okna);
  }
}

function dolBudynku(b: Budynek09) {
  let m = -Infinity;
  for (let i = 1; i < b.r.length; i += 2) m = Math.max(m, b.r[i]);
  return m;
}

/** Cień korony: owal przesunięty w prawo-w dół od pnia (słońce z lewej-góry). */
function cienDrzewa(t: Drzewo09, cien: Uint8Array, w: number, h: number, X0: number, Y0: number, azur = false, dl = 1) {
  // Dłuższy cień (niskie słońce) = owal rozciągnięty w kierunku cienia, krótszy = mniejszy i bliżej pnia.
  const r0 = promienCienia(t.g, t.w), rx = r0 * (0.55 + 0.45 * dl), ry = r0 * 0.45 * Math.min(1, 0.7 + 0.3 * dl), cx = t.x + r0 * 0.45 * dl - X0, cy = t.y - ry * 0.3 + r0 * 0.12 * (dl - 1) - Y0;
  for (let j = Math.floor(cy - ry); j <= cy + ry; j++) {
    if (j < 0 || j >= h) continue;
    for (let i = Math.floor(cx - rx); i <= cx + rx; i++) {
      if (i < 0 || i >= w) continue;
      const u = (i - cx) / rx, v = (j - cy) / ry;
      if (u * u + v * v <= 1 && (!azur || (i + j + X0 + Y0) % 3 === 0)) cien[j * w + i] = 1;
    }
  }
}

/** Nakłada obraz (pomijając przezroczyste piksele, półprzezroczyste mieszając). */
function naloz(o: Obraz, src: Obraz, x: number, y: number) {
  for (let j = 0; j < src.h; j++) {
    const yy = y + j;
    if (yy < 0 || yy >= o.h) continue;
    for (let i = 0; i < src.w; i++) {
      const c = src.px[j * src.w + i];
      const a = c >>> 24;
      if (!a) continue;
      const xx = x + i;
      if (xx < 0 || xx >= o.w) continue;
      if (a === 255) { o.px[yy * o.w + xx] = c; continue; }
      // Gładki brzeg obwódki budynku: mieszamy z tym, co pod spodem.
      const d = o.px[yy * o.w + xx], t = a / 255;
      const r = (d & 255) + ((c & 255) - (d & 255)) * t, g = ((d >>> 8) & 255) + (((c >>> 8) & 255) - ((d >>> 8) & 255)) * t, b = ((d >>> 16) & 255) + (((c >>> 16) & 255) - ((d >>> 16) & 255)) * t;
      o.px[yy * o.w + xx] = ((Math.max(d >>> 24, a) << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
    }
  }
}

function malujBudynek(o: Obraz, X0: number, Y0: number, b: Budynek09, noc: boolean, miasto: WielkoscMiasta, wyrzuty: ZrodloPary[], okna: Okno[]) {
  const { obraz, x0, y0, para, okna: szyby } = obrazBudynku(b, noc, miasto);
  for (const q of szyby) if (q.x >= X0 && q.y >= Y0 && q.x < X0 + o.w && q.y < Y0 + o.h) okna.push(q);
  naloz(o, obraz, x0 - X0, y0 - Y0);
  // Para z tego budynku: tylko wyloty w tym kawałku (budynek na kilku kawałkach nie da jej dwa razy).
  for (const z of para) if (z.okres && z.x >= X0 && z.y >= Y0 && z.x < X0 + o.w && z.y < Y0 + o.h) wyrzuty.push(z);
}

/** Obraz jednego budynku (z pamięci, jeśli już był liczony): też dla wysokich budynków stawianych przez grę osobno. */
export function obrazBudynku(b: Budynek09, noc: boolean, miasto: WielkoscMiasta) {
  const q=b.widok || 0;
  if(!q)return fasada(b,noc,miasto);
  // Build from the rotated footprint, then put the painted pixels and light sources
  // back in map space. The regular camera will turn them upright at display time.
  const g=fasada({...b,r:ring(b.r,q),dziury:b.dziury.map(a=>ring(a,q)),
    wieze:b.wieze?.map(t => ({ ...t, ...rotate(t.x,t.y,q) })),
    drzwi:b.drzwi?ring(b.drzwi,q) as [number,number]:undefined},noc,miasto);
  const a=rotate(g.x0,g.y0,-q),d=rotate(g.x0+g.obraz.w,g.y0+g.obraz.h,-q);
  const x0=Math.min(a.x,d.x), y0=Math.min(a.y,d.y);
  const obraz=nowy(Math.abs(d.x-a.x),Math.abs(d.y-a.y));
  const {w,h,px}=g.obraz;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=q===1?(w-1-x)*h+y:q===2?(h-1-y)*w+w-1-x:x*h+h-1-y;
    obraz.px[k]=px[y*w+x];
  }
  // Szkło przechowuje lewy górny róg piksela. Obróć jego środek
  // tak jak przy kopiowaniu px powyżej, a nie sam wierzchołek.
  const pol=rotate(.5,.5,-q);
  const okna=g.okna.map(o=>{
    const p=rotate(o.x,o.y,-q), szklo=ring(o.szklo,-q);
    for(let i=0;i<szklo.length;i+=2){
      szklo[i]+=pol.x-.5;
      szklo[i+1]+=pol.y-.5;
    }
    return {...o,x:p.x+pol.x-.5,y:p.y+pol.y-.5,szklo};
  });
  const para=g.para.map(o=>({...o,...rotate(o.x,o.y,-q)}));
  return {obraz,x0,y0,okna,para};
}

function materialy(b:Budynek09) {
  const u = hash(b.seed, 3, 91), v = hash(b.seed, 5, 17);
  // Dach i ściana z listy regionu (Polska, północ, Śródziemnomorze, kraje suche, Azja, Afryka, Ameryka Łacińska).
  const R = stylPoId(b.region);
  const dach = b.hl ? materialZKoloru(b.hl[0], 'dachowka') : losuj(R.dachy, u);
  const sciana = b.hl ? materialZKoloru(b.hl[1], 'gladki') : losuj(R.sciany, v);
  const plaski = !b.hl && hash(b.seed, 11, 7) < R.plaskie ? true : undefined;
  return {R,dach,sciana,plaski};
}

export function barwyBryly(b:Budynek09) {
  const {R,dach,sciana,plaski}=materialy(b);
  const css=(c:number)=>`rgb(${c&255},${c>>8&255},${c>>16&255})`;
  const flat=plaski || Math.round(b.h/Math.max(10,b.poziom??b.h))>=3;
  const roof=flat ? (plaski&&R.dachPlaski ? css(MATERIALY[R.dachPlaski].tony[2]) : ['#8f8c90','#46464c','#4c6e3c','#727c88'][b.seed&3]) : css(MATERIALY[dach].tony[2]);
  return {roof,wall:css(MATERIALY[sciana].tony[2]),shade:css(MATERIALY[sciana].tony[1])};
}

function fasada(b: Budynek09, noc: boolean, miasto: WielkoscMiasta) {
  const {R,dach,sciana,plaski}=materialy(b);
  // Steampunk wg wielkości miasta i budynku (właściciel 5.10.2026, GENERATOR_SWIATA 0.10): rury, kotły, lunety, para.
  const steampunk = poziomSteampunku(miasto, poleM2(b.r), b.seed);
  const Z = b.przejety;
  const wallH = b.h + (b.podniesienie ?? 0);
  const klucz = `${b.wieze?.map(t => [t.x,t.y,t.r]) ?? ''}|${wallH}|${b.widok??0}|${b.swiatynia ?? ''}${b.forma ?? ''}|${Z?.frakcja ?? ''}|${R.id}|${plaski ? 1 : 0}|${b.seed}|${b.h}|${b.poziom ?? ''}|${dach}|${sciana}|${noc ? 1 : 0}|${b.snieg ?? 0}|${b.szron ?? 0}|${steampunk}|${b.drzwi ?? ''}|${b.r.length}|${b.r[0]},${b.r[1]}`;
  let gotowy = pamiec.get(klucz);
  if (gotowy) { pamiec.delete(klucz); pamiec.set(klucz, gotowy); }
  else {
    // Change only screen Y. Keep the horizontal projection identical at every level.
    const op = { wysokosc: wallH, wysokoscBazowa: b.h, skos: wallH === b.h ? SKOS : SKOS * b.h / wallH,
      poziom: b.poziom, dach, sciana, seed: b.seed, noc, snieg: b.snieg, szron: b.szron, drzwi: b.drzwi, dziury: b.dziury, komin: !plaski && !R.drewnianeLaczniki && hash(b.seed, 7, 3) < 0.4, plaski, dachPlaski: plaski ? R.dachPlaski : undefined, okap: plaski ? 0 : R.okap, azja: !plaski && !!R.drewnianeLaczniki, rura: hash(b.seed, 9, 5) < 0.25, steampunk,
      // Ivy on old walls (owner, 20 Nov 2026: „może bluszcz”): some houses in temperate regions, most libraries/town halls.
      ...(Z ? { przejety: Z, steampunk: 0 as const, rura: false } : {}),
      bluszcz: Z ? 0.4 : (b.forma === 'biblioteka' || b.forma === 'ratusz' || b.forma === 'obserwatorium') ? 0.55 : (R.id === 'umiarkowany' || R.id === 'polnoc' || R.id === 'balkany') && hash(b.seed, 21, 5) < 0.13 ? 0.45 : 0 };
    const obrot = b.forma && OBROTOWE.has(b.forma) ? b.forma as FormaObrotowa : undefined;
    const ksztalt = b.forma && !obrot ? b.forma as FormaKsztaltu : undefined;
    // An irregular or big building keeps its ordinary roof; the form stands only on its most regular part.
    // Belfries and little turrets always stand on a part of an ordinary roof.
    const naCzesci = obrot === 'dzwonnica' || obrot === 'wiezyczka';
    const czesc = !b.wieze && obrot && obrot !== 'antena' && (naCzesci || prostokatnosc(b.r) < 0.85 || (b.dziury?.length ?? 0) > 0 || wymiaryDachu(b.r, obrot).rKolo >= rMaksFormy(obrot) * 1.25)
      ? czescRegularna(b.r, rMaksFormy(obrot)) : null;
    if (naCzesci && !czesc) b = { ...b, forma: undefined };
    gotowy = budynek(b.r, b.swiatynia ? opcjeSwiatyni(op, b.swiatynia) : czesc ? { ...op, komin: false, steampunk: 0 } : obrot ? opcjeObrotowe(op, obrot) : ksztalt ? opcjeKsztaltu(op, ksztalt) : op);
    const przedDachem = gotowy;
    if (!b.swiatynia && b.wieze) {
      // Only a roof ornament. Preserve the building, the door and the visibility mask below.
      for (const {x, y, r} of [...b.wieze].sort((a,b) => a.y-b.y)) {
        const g: ReturnType<typeof budynek> = gotowy;
        const circle = Array.from({length: 16}, (_, i) => i * Math.PI / 8)
          .flatMap(a => [x - g.x0 + r*Math.cos(a), y - g.y0 + r*Math.sin(a)]);
        const t = brylaNaDachu(g.obraz, circle, 'biblioteka', b.seed, undefined, { skos: SKOS, sciana: MATERIALY[sciana]?.tony });
        const x0 = g.x0 - t.lewo, y0 = g.y0 - t.gora;
        const steam = t.para.map(([u,v,rozmiar]) => ({ x:x0+u, y:y0+v, rozmiar, okres:6, faza:hash(b.seed,x,y)*10, czas:1.2 }));
        gotowy = {...g, obraz:t.obraz, x0, y0, para:[...g.para,...steam]};
      }
    } else if (!b.swiatynia && (obrot || ksztalt)) {
      const g0 = gotowy;
      const wlasny = (czesc ?? b.r).map((v, i) => v - (i % 2 ? g0.y0 : g0.x0));
      // Towers lean like the walls (skos) and take the building's own wall colour for their drums.
      const t = obrot ? brylaNaDachu(g0.obraz, wlasny, obrot, b.seed, czesc ? MATERIALY[dach]?.tony : undefined, { skos: SKOS, sciana: MATERIALY[sciana]?.tony }) : { ...ksztaltNaDachu(g0.obraz, wlasny, ksztalt!, b.seed, op), lewo: 0 };
      // Steam from the form's vents, stacks and chimneys (always working, each on its own rhythm).
      const nowaPara = t.para.map(([x, y, r], i) => ({ x: g0.x0 - t.lewo + x, y: g0.y0 - t.gora + y, rozmiar: r, okres: 4 + hash(b.seed, i, 77) * 6, faza: hash(b.seed, i, 78) * 10, czas: 0.9 + hash(b.seed, i, 79) * 0.6 }));
      gotowy = { ...g0, obraz: t.obraz, x0: g0.x0 - t.lewo, y0: g0.y0 - t.gora, para: [...g0.para, ...nowaPara] };
    }
    if (b.swiatynia) {
      const g0 = gotowy;
      const wlasny = b.r.map((v, i) => v - (i % 2 ? g0.y0 : g0.x0));
      const t = swiatyniaNaDachu(g0.obraz, wlasny, b.swiatynia, b.seed, b.h);
      gotowy = { ...g0, obraz: t.obraz, y0: g0.y0 - t.gora };
    }
    // Mansarda, wieża lub kopuła może zasłonić okno sąsiedniego skrzydła.
    // Porównaj tylko piksele szyb, raz przy tworzeniu wpisu w pamięci.
    if (gotowy.obraz !== przedDachem.obraz) {
      const piksel = (g: typeof przedDachem, x: number, y: number) =>
        g.obraz.px[(y - g.y0) * g.obraz.w + x - g.x0];
      const koniec = gotowy;
      koniec.okna = przedDachem.okna.filter(o => {
        let n = 0, sx = 0, sy = 0;
        for (let k = 0; k < o.szklo.length; k += 2) {
          const x = o.szklo[k], y = o.szklo[k + 1];
          if (piksel(przedDachem, x, y) !== piksel(koniec, x, y)) continue;
          o.szklo[2 * n] = x;
          o.szklo[2 * n + 1] = y;
          sx += x; sy += y; n++;
        }
        if (n < 3) return false;
        o.szklo.length = 2 * n;
        o.x = sx / n; o.y = sy / n;
        return true;
      });
    }
    zapamietaj(klucz, gotowy);
  }
  // Ściany stoją na obrysie (wygląd 09 z poziomami): obraz w górę o wysokość ściany i w lewo o jej przechył,
  // więc podstawa ściany leży na krawędzi obrysu, a dach wystaje na północ (za nim można stanąć).
  const dx=przesuniecieDachu(b.h).x, dy=-wallH;
  const okna = gotowy.okna.map(q => ({ ...q, x: q.x + dx, y: q.y + dy, szklo: q.szklo.map((v, i) => v + (i % 2 ? dy : dx)) }));
  return { okna, obraz: gotowy.obraz, x0: gotowy.x0 + dx, y0: gotowy.y0 + dy, para: gotowy.para.map((z) => ({ ...z, x: z.x + dx, y: z.y + dy })) };
}

const OBROTOWE = new Set(['biblioteka', 'obserwatorium', 'ratusz', 'antena', 'dzwonnica', 'wiezyczka']);

/** Przechył ścian w generatorze (domyślny `skos` budynku, WALL_SKEW). */
const SKOS = 0.35;
export const przesuniecieDachu=(h:number)=>({x:-Math.round(h*SKOS),y:-h});

const KRAWEDZ_PERONU = [hex('#e6dfcd'), hex('#d4ccb8')], LINIA_PERONU = hex('#e2b53c');

/** Perony: płyty chodnika na całym peronie (też tam, gdzie zachodzi podsypka), jasna krawędź od toru i żółta linia. */
function malujPerony(o: Obraz, ids: Uint8Array, S: number, X0: number, Y0: number) {
  const N = o.w;
  const at = (i: number, j: number) => ids[(j + MARGINES) * S + i + MARGINES];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (at(i, j) !== PERON_ID) continue;
    // Odległość (w kratkach) do najbliższego piksela poza peronem i czy tam leży tor.
    let d = 9, przyTorze = false;
    for (let r = 1; r <= 12 && !przyTorze && (d === 9 || r <= d + 6); r++)
      for (let k = -r; k <= r; k++)
        for (const [a, b] of [[i + k, j - r], [i + k, j + r], [i - r, j + k], [i + r, j + k]]) {
          const q = at(a, b);
          if (q !== PERON_ID && d === 9) d = r;
          if (q === TORY_ID) przyTorze = true;
        }
    if (d === 9) d = 7;
    const x = X0 + i, y = Y0 + j;
    let c = kolorPodloza('chodnik', x, y);
    if (d <= 2) c = KRAWEDZ_PERONU[d - 1];
    else if (przyTorze && d === 5 && hash(x >> 1, y >> 1, 5) < 0.85) c = LINIA_PERONU;
    o.px[j * N + i] = c;
  }
}

/**
 * `ids`: mapa rodzajów S×S (indeksy RODZAJE), lewy-górny róg = (X0 − MARGINES, Y0 − MARGINES) w px generatora.
 * Zwraca piksele N×N (RGBA w kolejności bajtów ImageData).
 */
export function ziemia(z: Zlecenie): { px: Uint32Array; drzewa: Drzewo09[]; para: [number, number][]; fale: [number, number][]; zbior: DoZebrania[]; wyrzuty: ZrodloPary[]; okna: Okno[]; sprzety: Sprzet[] } {
  const { ids, S, X0, Y0, N } = z;
  // Built-up land: streets outside towns become cart roads ('trakt'), grass there grows tall (owner, 29 Nov 2026).
  const zb = z.zabudowa;
  const miasto = zb ? (x: number, y: number) => {
    const fx = Math.max(0, Math.min(zb.w - 1.001, (x - zb.x0) / zb.b)), fy = Math.max(0, Math.min(zb.h - 1.001, (y - zb.y0) / zb.b));
    const i = Math.floor(fx), j = Math.floor(fy), ax = fx - i, ay = fy - j, q = j * zb.w + i, v = zb.v;
    return ((v[q] * (1 - ax) + v[q + 1] * ax) * (1 - ay) + (v[q + zb.w] * (1 - ax) + v[q + zb.w + 1] * ax) * ay) / 255;
  } : () => 1;
  let ids2 = ids, droga: Uint8Array | null = null;
  if (zb) for (let k = 0; k < S * S; k++) {
    if (ids[k] !== BRUK_ID) continue;
    const x = X0 - MARGINES + (k % S), y = Y0 - MARGINES + ((k / S) | 0);
    // A ragged town edge: the threshold wanders with low-frequency noise.
    if (miasto(x, y) >= 0.5 + (szum(x / 40 + 3, y / 40 + 1) - 0.5) * 0.3) continue;
    if (ids2 === ids) ids2 = ids.slice();
    ids2[k] = TRAKT_ID;
  }
  ids2 = pobocza(ids2, S, X0 - MARGINES, Y0 - MARGINES, RODZAJE, !!z.snieg);
  // Distance from the road's edge (cobbles and cart roads together): sand on cobbles, ruts and grassy edges on cart roads.
  for (let k = 0; k < S * S; k++) if (ids2[k] === BRUK_ID || ids2[k] === TRAKT_ID) { droga = new Uint8Array(S * S); break; }
  if (droga) for (let k = 0; k < S * S; k++) droga[k] = ids2[k] === BRUK_ID || ids2[k] === TRAKT_ID ? 1 : 0;
  const odlD = droga ? odlegloscOdBrzegu(droga, S) : null;
  const odl = (x: number, y: number) => {
    const i = x - X0 + MARGINES, j = y - Y0 + MARGINES;
    return odlD && i >= 0 && j >= 0 && i < S && j < S ? odlD[j * S + i] : 0;
  };
  const rodzajW = (x: number, y: number): Rodzaj | null => {
    const i = x - X0 + MARGINES, j = y - Y0 + MARGINES;
    if (i < 0 || j < 0 || i >= S || j >= S) return null;
    const r = RODZAJE[ids2[j * S + i]];
    return r === 'sad' ? 'laka' : r === 'peron' ? 'chodnik' : r === 'targ' ? 'plac' : r;
  };
  const obraz = nowy(N, N);
  const profilW = florystyka(z.flora);
  const dzungla = profilW ? !!profilFlory(typeof z.flora!.ids === 'number' ? z.flora!.ids : z.flora!.ids.v[0]).dzungla : !!z.tropik && z.klimat !== 'suchy';
  const opPodloza = { klimat: z.klimat, odl, miasto, dzungla, flora: profilW && { w: profilW, mech: z.flora!.mech, gola: z.flora!.gola, barwy: z.flora!.barwy } };
  malujPodloze(obraz, X0, Y0, rodzajW, undefined, opPodloza);
  okruchy(obraz, X0, Y0, rodzajW);
  if (droga) ozdobyBruku(obraz, X0, Y0, z.klimat, (x, y) => rodzajW(x, y) === 'bruk', odl);
  const trzciny = malujWode(obraz, X0, Y0, rodzajW, profilW && ((x, y) => profilW(x, y).plaza));
  for (const k of posiejRuno(X0, Y0, N, N, rodzajW, miasto, profilW ? (x, y) => !!profilW(x, y).dzungla : dzungla, profilW && ((x, y) => profilW(x, y).runi), profilW && dodatekRegionu(profilW))) runo(obraz, k.x - X0, k.y - Y0, k.rodzaj, k.seed, 0, k.odm);
  for (const [x, y] of trzciny) runo(obraz, x - X0, y - Y0, 'trzcina', (hash(x, y, 77) * 1e6) | 0, 0);
  // Cmentarze: rzędy grobów (bez nich wyglądały jak park).
  const wejscia = z.wejscia ?? [];
  // Stojące kamienie i inne bryły odsyła jako listę (stawia je Sprzety.ts), w ziemi zostają płyty i cienie.
  const sprzety: Sprzet[] = [], postaw = (s: Sprzet) => { sprzety.push(s); };
  if (!z.tylkoZiemia) for (const g of grobyW(X0 - 20, Y0 - 20, X0 + N + 9, Y0 + N + 6, wejscia.length ? (x, y) => { const r = rodzajW(x, y); return r === 'cmentarz' && wejscia.some((w) => przyWejsciu(w, x, y, -4)) ? 'park' : r; } : rodzajW)) {
    const kat = g.kat * KROK_KATA;
    if (g.plyta) { const p: Sprzet = { x: g.x, y: g.y, typ: g.plyta, kat, seed: g.seed }; sladSprzetu(obraz, X0, Y0, p, z.slonce); polozPlyte(obraz, X0, Y0, p); }
    if (g.kamien) postaw({ x: g.x, y: g.y, typ: g.kamien, kat, seed: g.seed });
  }
  // Pora roku: trawa, łąki i runo wiosną świeże, jesienią żółkną, zimą przyschnięte (pola mają własny miesiąc).
  if (z.pora) poraNaZiemi(obraz, X0, Y0, rodzajW, z.pora);
  // Pola uprawne: całe obsiane pasami (uprawa wg pasa i miesiąca), część warzyw dojrzała do zebrania.
  const zbior: DoZebrania[] = [];
  const wycinek = { x0: X0 - 2, y0: Y0 - 2, x1: X0 + N + 2, y1: Y0 + N + 2 };
  const zebrane = new Set(z.zebrane);
  for (const p of z.pola) for (const pas of pasyPola(p.r, p.seed, p.dz)) {
    const u = uprawaPasa(pas.seed, p.dz);
    for (const q of malujPas(obraz, pas, u, z.miesiac, X0, Y0, 0, { wycinek, rysunki: RYSUNKI, zebrane, dojrzale: z.dojrzale }))
      if (q.x >= X0 && q.y >= Y0 && q.x < X0 + N && q.y < Y0 + N) zbior.push(q);
  }
  // Roadside bits by cart roads (boulders, a bit of fence, a trough, a hay feeder), over grass and fields.
  if (zb) ozdobyTraktu(X0, Y0, N, rodzajW, postaw, z.klimat);
  // Tory: podsypka, podkłady, szyny (generator), potem perony na wierzchu (płyty z jasną krawędzią i żółtą linią).
  const wodaPod = (x: number, y: number) => {
    const i = x - X0 + MARGINES, j = y - Y0 + MARGINES;
    return i >= 0 && j >= 0 && i < S && j < S && RODZAJE[ids[j * S + i]] === 'woda';
  };
  for (const sd of z.siedliska ?? []) malujSiedlisko(obraz, X0, Y0, sd, rodzajW);
  for (const w of wejscia) malujTerenWejscia(obraz, X0, Y0, w, z.slonce, rodzajW);
  for (const mz of z.mozaiki ?? []) malujMozaike(obraz, X0, Y0, N, mz);
  for (const t of z.tramwaje ?? []) koleiny(obraz, t, X0, Y0);
  for (const t of z.tory) tor(obraz, t, X0, Y0, wodaPod);
  malujPerony(obraz, ids, S, X0, Y0);
  for (const m of z.mosty ?? []) {
    // Village: no viaducts over roads (no giant interchanges there) – only a bridge where water is under it.
    if (m.wies) {
      let nadWoda = false;
      for (let i = 0; i + 3 < m.pts.length && !nadWoda; i += 2) for (let t = 0; t <= 1 && !nadWoda; t += 0.125) {
        const x = Math.round(m.pts[i] + (m.pts[i + 2] - m.pts[i]) * t), y = Math.round(m.pts[i + 1] + (m.pts[i + 3] - m.pts[i + 1]) * t);
        const o = Math.ceil(m.w / 2) + 4;
        nadWoda = wodaPod(x + o, y) || wodaPod(x - o, y) || wodaPod(x, y + o) || wodaPod(x, y - o);
      }
      if (!nadWoda) continue;
    }
    malujMost(obraz, m, X0, Y0, wodaPod);
  }
  if (!z.tylkoZiemia) stragany(obraz, X0, Y0, postaw, (x, y) => { const i = x - X0 + MARGINES, j = y - Y0 + MARGINES; return i >= 0 && j >= 0 && i < S && j < S && ids[j * S + i] === TARG_ID && !(z.mozaiki ?? []).some((m) => naMozaice(m, x, y, 30)); });
  // Zajęte budynki (właściciel 6.12.2026): błoto/popiół, gruz i śmieci dookoła (też na podwórkach), pod budynkami i drzewami.
  for (const b of z.budynki) {
    if (!b.przejety) continue;
    const pr = [b.r, ...b.dziury];
    let a = Infinity, c = Infinity, e = -Infinity, f = -Infinity;
    for (let i = 0; i < b.r.length; i += 2) { a = Math.min(a, b.r[i]); c = Math.min(c, b.r[i + 1]); e = Math.max(e, b.r[i]); f = Math.max(f, b.r[i + 1]); }
    const R = PRZEJETE.brudPx;
    if (e + R < X0 || a - R > X0 + N || f + R < Y0 || c - R > Y0 + N) continue;
    const odl = (x: number, y: number) => {
      if (wWielokacie(b.r, x + 0.5, y + 0.5) && !b.dziury.some((h) => wWielokacie(h, x + 0.5, y + 0.5))) return 0;
      let m = Infinity;
      for (const r of pr) m = Math.min(m, odlegloscOdObrysu(r, x + 0.5, y + 0.5));
      return m;
    };
    brudWokol(obraz, X0, Y0, [a, c, e, f], R, b.przejety, b.seed, odl, (x, y) => rodzajW(x, y) !== 'woda');
  }
  // Śnieg (właściciel 27.11.2026): na ziemi, torach i peronach, pod budynkami, drzewami, rurami i dekoracjami peronów.
  if (z.snieg) {
    const sn = z.snieg;
    const pokr = 'p' in sn ? () => sn.p : (x: number, y: number) => {
      const fx = Math.max(0, Math.min(sn.w - 1.001, (x - X0 + MARGINES) / sn.b)), fy = Math.max(0, Math.min(sn.w - 1.001, (y - Y0 + MARGINES) / sn.b));
      const i = Math.floor(fx), j = Math.floor(fy), ax = fx - i, ay = fy - j, q = j * sn.w + i, g = sn.g;
      return (g[q] * (1 - ax) + g[q + 1] * ax) * (1 - ay) + (g[q + sn.w] * (1 - ax) + g[q + sn.w + 1] * ax) * ay;
    };
    osniezPodloze(obraz, X0, Y0, rodzajW, pokr);
  }
  if (z.szron) oszronPodloze(obraz, X0, Y0, rodzajW, z.szron);
  // Light the snow too. On steep faces snow stays on shelves and in cracks.
  if (z.profil) skarpy(z.profil, obraz.px, N, X0, Y0, rodzajW, dzungla || !!profilW, z.flora?.barwy.j);
  const para: [number, number][] = [];
  if (z.tylkoZiemia) return { px: obraz.px, drzewa: [], para, fale: [], zbior, wyrzuty: [], okna: [], sprzety: [] };
  for (const r of z.rury ?? []) {
    const steam = rurociagWzdluz(obraz, r.pts, X0, Y0, r.seed, 'ziemia', 'ziemia', true, r.matowa);
    for (const k of r.kotly ?? []) steam.push(malujKociol(obraz, X0, Y0, k, postaw));
    for (const q of steam)
      if (q[0]>=X0 && q[1]>=Y0 && q[0]<X0+N && q[1]<Y0+N) para.push(q);
  }
  for (const p of z.perony) for (const q of wyposazPeron(obraz, X0, Y0, p, postaw)) if (q[0] >= X0 && q[1] >= Y0 && q[0] < X0 + N && q[1] < Y0 + N) para.push(q);
  for (const s of sprzety) sladSprzetu(obraz, X0, Y0, s, z.slonce);
  // Drzewa: pnie z okolicy kawałka (korona wysoka, więc też z pasa poniżej), w kawałku tylko te, których podstawa jest w nim.
  const ramki = z.budynki.map((b) => {
    let a = Infinity, c = Infinity, e = -Infinity, f = -Infinity;
    for (let i = 0; i < b.r.length; i += 2) { a = Math.min(a, b.r[i]); c = Math.min(c, b.r[i + 1]); e = Math.max(e, b.r[i]); f = Math.max(f, b.r[i + 1]); }
    return [a, c, e, f];
  });
  // Drzewa nie w budynkach ani na ich podwórkach i nie tuż przy ścianie (korona nie wchodzi na dach).
  const wObrysie = (x: number, y: number) => z.budynki.some((b, i) => {
    const r = ramki[i];
    return x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3] && wPierscieniu(b.r, x + 0.5, y + 0.5);
  });
  const OD_SCIAN = 12;
  // Above the treeline (strefy) no tree or bush grows.
  const st = z.strefy;
  const nadLasem = (x: number, y: number) => {
    if (!st) return false;
    const fx = Math.max(0, Math.min(st.w - 1.001, (x - X0 + MARGINES) / st.b)), fy = Math.max(0, Math.min(st.w - 1.001, (y - Y0 + MARGINES) / st.b));
    const i = Math.floor(fx), j = Math.floor(fy), ax = fx - i, ay = fy - j, q = j * st.w + i;
    return (st.h[q] * (1 - ax) + st.h[q + 1] * ax) * (1 - ay) + (st.h[q + st.w] * (1 - ax) + st.h[q + st.w + 1] * ax) * ay >= st.las;
  };
  const przySzlaku = pasySzlakow(z.szlaki, X0, Y0, N);
  const LESNE = new Set<Rodzaj>(['las_lisciasty', 'las_iglasty', 'zarosla', 'mokradlo']);
  const rodzajDrzew = st || przySzlaku ? (x: number, y: number) => {
    if (st && nadLasem(x, y)) return null;
    const r = rodzajW(x, y);
    // Along mountain trails: forest trees cleared from the path, thinned a bit further out (parks keep their alleys).
    if (przySzlaku && r && LESNE.has(r)) {
      const v = przySzlaku(x, y);
      if (v === 2 || (v === 1 && hash(x, y, 931) >= z.szlaki!.zostaje)) return null;
    }
    return r;
  } : rodzajW;
  // Siedliska: żadnego drzewa w obrysie ani tuż za palisadą (konstrukcje stoją na wykarczowanym terenie).
  const sdl = (z.siedliska ?? []).filter((q) => q.ramka.x1 > X0 - 60 && q.ramka.x0 < X0 + N + 60 && q.ramka.y1 > Y0 - 20 && q.ramka.y0 < Y0 + N + 110);
  // Wielkie obozy (placki): w środku zostaje co trzecie drzewo między wydeptanymi plackami (klepisko i tak go nie ma).
  const wSiedlisku = (x: number, y: number) => sdl.some((q) => x > q.ramka.x0 - 20 && x < q.ramka.x1 + 20 && y > q.ramka.y0 - 20 && y < q.ramka.y1 + 20 &&
    (odlegloscOdObrysu(q.obrys, x, y) < 16 || (wWielokacie(q.obrys, x, y) && hash(x >> 3, y >> 3, 4417) >= (q.placki ? 0.33 : q.drzewa ?? 0))));
  // Tropiki mają własne gatunki (drzewa09.ts), poza pustynią i półpustynią.
  const klimatDrzew = !dzungla ? z.klimat ?? 'umiarkowany' : z.klimat === 'afryka' ? 'tropik-afryka' : 'tropik';
  const wszystkieDrzewa = rozstawDrzewa(X0 - 48, Y0 - 8, N + 96, N + 96, rodzajDrzew, klimatDrzew, (x, y) =>
    !wObrysie(x, y) && !(wejscia.length && wejscia.some((w) => przyWejsciu(w, x, y))) && !z.polany?.some((p) => wPolanie(p, x, y)) && !(sdl.length && wSiedlisku(x, y)) && ![[OD_SCIAN, 0], [-OD_SCIAN, 0], [0, OD_SCIAN], [0, -OD_SCIAN], [0, -2 * OD_SCIAN], [OD_SCIAN, -OD_SCIAN], [-OD_SCIAN, -OD_SCIAN]].some(([dx, dy]) => wObrysie(x + dx, y + dy)),
    (x, y) => ids2[(y - Y0 + MARGINES) * S + x - X0 + MARGINES] === SAD_ID, z.sektory, profilW);
  const profile=z.profil;
  const drzewa=profile ? wszystkieDrzewa.filter(t=>t.c || t.o==='sad' || zachowajDrzewo(profile,t.x-X0,t.y-Y0,...(t.z??[t.x,t.y] as const),dzungla?0.45:1)) : wszystkieDrzewa;
  const sciete = new Set(z.sciete);
  const wyrzuty: ZrodloPary[] = [], okna: Okno[] = [];
  if (z.budynki.length || drzewa.length) malujBudynki(obraz, X0, Y0, z.budynki, drzewa, z.noc, sciete, z.miasto ?? 'srednie', wyrzuty, okna, z.hideArchitecture, z.pora === 'zima', z.slonce, z.osobnePnie);
  const swoje = drzewa.filter((t) => t.x >= X0 && t.y >= Y0 && t.x < X0 + N && t.y < Y0 + N && !sciete.has(idDrzewa(t)));
  // Zmarszczki na wodzie (gra je animuje): kratka 14 px, z dala od brzegu, co trzecia–czwarta.
  const fale: [number, number][] = [];
  const K = 14;
  for (let y = Math.ceil(Y0 / K) * K; y < Y0 + N; y += K) for (let x = Math.ceil(X0 / K) * K; x < X0 + N; x += K) {
    const fx = x + Math.floor(hash(x, y, 901) * K), fy = y + Math.floor(hash(x, y, 902) * K);
    if (hash(x, y, 903) > 0.32 || fx >= X0 + N || fy >= Y0 + N) continue;
    if ([[0, 0], [7, 0], [-7, 0], [0, 6], [0, -6]].every(([dx, dy]) => rodzajW(fx + dx, fy + dy) === 'woda')) fale.push([fx, fy]);
  }
  return { px: obraz.px, drzewa: swoje, para, fale, zbior, wyrzuty, okna, sprzety: sprzety.filter((s) => s.x >= X0 && s.y >= Y0 && s.x < X0 + N && s.y < Y0 + N) };
}

/** Profil flory w px generatora: jeden na kawałek albo siatka z rozsypaną granicą regionów. */
export function florystyka(f?: FloraZlecenia): ((x: number, y: number) => ProfilFlory) | undefined {
  if (!f) return undefined;
  if (typeof f.ids === 'number') { const p = profilFlory(f.ids); return () => p; }
  const { x0, y0, b, w, h, v } = f.ids;
  return (x, y) => {
    const i = Math.max(0, Math.min(w - 1, Math.floor((x - x0) / b + hash(x, y, 41) * 1.6 - 0.3))), j = Math.max(0, Math.min(h - 1, Math.floor((y - y0) / b + hash(x, y, 42) * 1.6 - 0.3)));
    return profilFlory(v[j * w + i]);
  };
}
/** Rośliny, których nie daje zwykły siew: rozety wysokich gór, kępki na lawie, suche krzaczki na gołej ziemi, gęste paprocie. */
export const dodatekRegionu = (profilW: (x: number, y: number) => ProfilFlory) => (x: number, y: number, k: string, los: number): Runo | null => {
  if (k !== 'gola' && k !== 'trawa' && k !== 'las_lisciasty' && k !== 'las_iglasty') return null;
  const f = profilW(x, y);
  if (k === 'trawa') return f.id === 'paramo' && los > 0.991 ? 'rozeta' : null;
  if (k === 'gola') {
    if (f.gola === 'sol') return null;
    if (f.id === 'islandia' || f.id === 'arktyka') return los > 0.9965 ? 'trawa_niska' : los > 0.995 ? 'kamyk' : los > 0.9942 ? 'kwiaty' : null;
    return f.gola === 'piasek' ? (los > 0.9993 ? 'chrust' : null) : los > 0.997 ? 'chrust' : los > 0.995 ? 'kamyk' : los > 0.9935 ? 'trawa_niska' : null;
  }
  // Las: im więcej mchu, tym więcej paproci; na sucho kępki trawy i chrust.
  if (f.sciolka === 'sucha') return los > 0.985 ? 'trawa_niska' : los > 0.981 ? 'chrust' : null;
  return !f.dzungla && los > 1 - f.wLesie * 0.05 ? 'paproc' : null;
};

/**
 * The bands along mountain trails (owner, 11 Oct 2026: in the forest you couldn't see where to go): a coarse grid over
 * the chunk and the tree margin, 2 = no trees (within `wolne` of the path's edge), 1 = thinner (within `rzadziej`).
 * Returns a lookup by generator px, or null when the chunk has no such trails.
 */
function pasySzlakow(sz: Zlecenie['szlaki'], X0: number, Y0: number, N: number) {
  if (!sz || !sz.linie.length) return null;
  const C = 4;
  const ox = X0 - 64, oy = Y0 - 24, W = Math.ceil((N + 128) / C), H = Math.ceil((N + 136) / C);
  const g = new Uint8Array(W * H);
  let any = false;
  for (const { p, pol } of sz.linie) {
    const r1 = pol + sz.wolne, r2 = pol + sz.rzadziej;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3];
      const minX = Math.floor((Math.min(ax, bx) - r2 - ox) / C), maxX = Math.ceil((Math.max(ax, bx) + r2 - ox) / C);
      const minY = Math.floor((Math.min(ay, by) - r2 - oy) / C), maxY = Math.ceil((Math.max(ay, by) + r2 - oy) / C);
      if (maxX < 0 || maxY < 0 || minX >= W || minY >= H) continue;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      for (let gy = Math.max(0, minY); gy <= Math.min(H - 1, maxY); gy++)
        for (let gx = Math.max(0, minX); gx <= Math.min(W - 1, maxX); gx++) {
          const cx = ox + (gx + 0.5) * C, cy = oy + (gy + 0.5) * C;
          const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / L));
          const d = Math.hypot(cx - (ax + dx * t), cy - (ay + dy * t));
          const v = d <= r1 ? 2 : d <= r2 ? 1 : 0;
          const k = gy * W + gx;
          if (v > g[k]) { g[k] = v; any = true; }
        }
    }
  }
  if (!any) return null;
  return (x: number, y: number) => {
    const gx = Math.floor((x - ox) / C), gy = Math.floor((y - oy) / C);
    return gx < 0 || gy < 0 || gx >= W || gy >= H ? 0 : g[gy * W + gx];
  };
}

/** Bryła wejścia do jaskini/katakumb na gotowej ziemi z tego miejsca (`podloze` = zlecenie `tylkoZiemia`). */
/** Sam obrazek nagrobka albo sprzętu (kąt, ćwiartka kamery, śnieg). */
export interface ZlecenieSprzetu { nr: number; sprzet: Pick<Sprzet, 'typ' | 'kat' | 'seed' | 'skala'>; cwierc: number; snieg: number }
export const brylaSprzetu = (z: Omit<ZlecenieSprzetu, 'nr'>) => rysujSprzet(z.sprzet, z.cwierc, z.snieg);

export interface ZlecenieWejscia { nr: number; wejscie: WejscieMapy; podloze: Zlecenie; cwierc: number; snieg: number }
export function brylaWejscia(z: Omit<ZlecenieWejscia, 'nr'>): RysunekWejscia {
  const { px } = ziemia(z.podloze), N = z.podloze.N;
  return rysujWejscie(z.wejscie, { x0: z.podloze.X0, y0: z.podloze.Y0, w: N, h: N, px }, z.cwierc, z.snieg);
}
