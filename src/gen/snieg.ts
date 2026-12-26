// Generator świata Exp-lore – śnieg (właściciel 27.11.2026: „w Zakopanem jest mnóstwo śniegu, odwzorowujemy to?”).
// Pokrycie 0..1 liczone z grubości śniegu (cm), plamy z szumu we współrzędnych świata (ciągłe między kawałkami),
// kolor śniegu z jasności tego, co pod spodem: faktura (rzędy dachówek, cienie, kępy) zostaje, tylko w bieli.

import { hash, hex, skladowe, szum, type Obraz } from './wspolne';
import type { Rodzaj } from './podloze';

/** Pięć tonów śniegu od cienia (chłodny błękit) do pełnego światła. */
export const SNIEG = ['#7f91ae', '#a8b8d0', '#cbd7e6', '#e6edf6', '#f9fbff'].map(hex);

/** Ile śniegu (0..1 pokrycia) daje grubość w cm: 1 cm – pierwsze plamy, 5 cm – większość, 15+ cm – wszystko. */
export const pokrycieZCm = (cm: number) => (cm <= 0.3 ? 0 : Math.min(1, 1 - Math.exp(-(cm - 0.3) / 4.5)));

/** Ile śniegu zostaje na danym podłożu (drogi odśnieżone i rozjeżdżone, woda bez śniegu). */
const NA_PODLOZU: Partial<Record<Rodzaj, number>> = {
  droga: 0.49, trakt: 0.54, bruk: 0.55, chodnik: 0.65, plac: 0.75, parking: 0.7, tory: 0.6, klepisko: 0.65,
  bloto: 0.45, woda: 0, plycizna: 0, skala: 0.8, las_lisciasty: 0.85, las_iglasty: 0.75,
};

const UBITY = new Set<Rodzaj>(['droga', 'bruk', 'trakt', 'parking', 'plac']);

const jasnosc = (c: number) => { const [r, g, b] = skladowe(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

/** Szum plam śniegu 0..1 (duże plamy + drobna ziarnistość), ten sam dla ziemi i dachów. */
export function szumSniegu(x: number, y: number) {
  return szum(x / 26, y / 26) * 0.58 + szum(x / 7, y / 7 + 31) * 0.3 + hash(x >> 1, y >> 1, 4243) * 0.12;
}

/**
 * Pokrywa ziemię kawałka śniegiem. `pokrycie(x, y)` = 0..1 w danym punkcie (w górach rośnie z wysokością).
 * Wywoływać po podłożu, wodzie, runie, polach i torach, przed budynkami i drzewami.
 */
export function osniezPodloze(o: Obraz, x0: number, y0: number, rodzajW: (x: number, y: number) => Rodzaj | null, pokrycie: (x: number, y: number) => number) {
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const k = j * o.w + i, c = o.px[k];
    if (!(c >>> 24)) continue;
    const x = x0 + i, y = y0 + j;
    const r = rodzajW(x, y);
    const m = r ? NA_PODLOZU[r] ?? 1 : 1;
    if (!m) continue;
    // Packed centre, banks that spill over the trail in uneven tongues.
    const sciezka = r === 'droga' || r === 'chodnik' || r === 'trakt';
    const brzeg = sciezka && (rodzajW(x-4,y)!==r || rodzajW(x+4,y)!==r ||
      rodzajW(x,y-4)!==r || rodzajW(x,y+4)!==r);
    const p = pokrycie(x, y) * (brzeg ? Math.min(1,m + .36*szum(x/12,y/12)) : m);
    if (p <= 0) continue;
    const prog = p * 1.12, n = szumSniegu(x, y);
    if (n >= prog) continue;
    // ton z jasności podłoża (ciemne – cień w śniegu), brzeg plamy o ton ciemniejszy
    const L = jasnosc(c);
    let t = L < 0.16 ? 1 : L < 0.28 ? 2 : L < 0.5 ? 3 : 4;
    if (prog - n < 0.035 && p < 0.95) t = Math.max(0, t - 1);
    // Ubity, rozjeżdżony śnieg na jezdniach i placach: szarawy, w smugach (koleiny) zamiast białego puchu.
    if (brzeg && prog - n > .11) t = n < .46 ? 4 : 3;
    else if (r && UBITY.has(r)) t = hash(x >> 2, y, 4249) < 0.35 ? 1 : 2;
    o.px[k] = SNIEG[t];
  }
}

/**
 * Śnieg na dachu budynku (piksele `kind === 1`). Ton z jasności dachu względem najjaśniejszego/najciemniejszego
 * piksela tego dachu, więc połać w cieniu jest szaroniebieska, kalenice i kosze zostają widoczne.
 */
export function osniezDach(o: Obraz, kind: Uint8Array, x0: number, y0: number, pokrycie: number) {
  if (pokrycie <= 0) return;
  let lo = 1, hi = 0;
  for (let k = 0; k < kind.length; k++) if (kind[k] === 1 && o.px[k] >>> 24) { const L = jasnosc(o.px[k]); if (L < lo) lo = L; if (L > hi) hi = L; }
  if (hi < lo) return;
  const zakres = Math.max(0.05, hi - lo), prog = pokrycie * 1.15;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const k = j * o.w + i, c = o.px[k];
    if (kind[k] !== 1 || !(c >>> 24)) continue;
    const x = x0 + i, y = y0 + j;
    if (szum(x / 9 + 17, y / 9) * 0.75 + hash(x, y, 4251) * 0.25 >= prog) continue;
    const u = (jasnosc(c) - lo) / zakres;
    o.px[k] = SNIEG[Math.min(4, Math.max(0, Math.round(u * 3.4 + 0.6)))];
  }
}

/**
 * Czapa śniegu na koronie drzewa: piksele, nad którymi jest pusto (górne krawędzie liści i gałęzi), plus
 * część jaśniejszych pikseli od światła. Obraz zmieniany w miejscu.
 */
export function osniezKorone(kor: Obraz, pokrycie: number, ziarno = 0, gole = false) {
  if (pokrycie <= 0) return;
  if (gole) return osniezGalezie(kor, pokrycie, ziarno);
  const { w, h, px } = kor, src = px.slice();
  const pelny = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && (src[j * w + i] >>> 24) > 0;
  const grubosc = pokrycie > 0.7 ? 2 : 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, c = src[k];
    if (!(c >>> 24)) continue;
    let gora = false;
    for (let d = 1; d <= grubosc; d++) if (!pelny(i, j - d)) gora = true;
    const L = jasnosc(c);
    const los = hash(i, j, 911 + ziarno);
    if (gora && los < 0.35 + pokrycie * 0.65) px[k] = SNIEG[L > 0.3 ? 4 : 3];
    else if (L > 0.32 && los < pokrycie * 0.45) px[k] = SNIEG[L > 0.45 ? 3 : 2];
    else if (pokrycie > 0.6 && los < (pokrycie - 0.6) * 0.5) px[k] = SNIEG[1];
  }
}


/**
 * Śnieg na gołych gałęziach (zima): tylko na górze poziomych i ukośnych gałęzi (piksel z sąsiadem z boku i pustką
 * nad sobą), co drugi–trzeci; pionowe pojedyncze witki zostają ciemne, żeby drzewo nie zniknęło na białej ziemi.
 */
function osniezGalezie(kor: Obraz, pokrycie: number, ziarno: number) {
  const { w, h, px } = kor, src = px.slice();
  const pelny = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && (src[j * w + i] >>> 24) > 0;
  for (let j = 1; j < h; j++) for (let i = 0; i < w; i++) {
    if (!pelny(i, j) || pelny(i, j - 1) || !(pelny(i - 1, j) || pelny(i + 1, j))) continue;
    if (hash(i, j, 913 + ziarno) >= 0.25 + pokrycie * 0.4) continue;
    px[(j - 1) * w + i] = SNIEG[4];
    if (pokrycie > 0.6) px[j * w + i] = SNIEG[3];
  }
}

// ---------------------------------------------------------------- szron (hoarfrost)
// Owner, 7 Dec 2026: „szron na dachach i trawie, błocie, w różnych miejscach chodnika czy na piasku; w godzinach
// wieczornych, nocnych i porannych (21–7), nawet jeśli nie ma śniegu, ale jest 0 lub mniej”. A thin rime, not a
// cover: pixels are mixed towards a pale frost blue in crystalline speckles and patches, the texture stays.
const SZRON = ['#b9c8d8', '#d3dfea', '#ecf3f9'].map(hex);
/** How readily frost settles on each ground (grass most, wet mud and sand some, swept streets little, water none). */
const SZRON_NA: Partial<Record<Rodzaj, number>> = {
  trawa: 0.9, laka: 0.9, park: 0.85, cmentarz: 0.8, zarosla: 0.75, mokradlo: 0.7,
  pole_orka: 0.6, pole_zboze: 0.65, bloto: 0.6, piasek: 0.5, gola: 0.5, klepisko: 0.5, skala: 0.5,
  chodnik: 0.45, plac: 0.4, parking: 0.4, tory: 0.4, trakt: 0.4, droga: 0.25, bruk: 0.3,
  las_lisciasty: 0.35, las_iglasty: 0.3, woda: 0, plycizna: 0,
};

function mieszajSzron(c: number, t: number, ton: number) {
  const [r, g, b] = skladowe(c), [R, G, B] = skladowe(SZRON[ton]);
  return ((c >>> 24) << 24) | (Math.round(b + (B - b) * t) << 16) | (Math.round(g + (G - g) * t) << 8) | Math.round(r + (R - r) * t);
}

/** Hoarfrost on a chunk's ground, `sila` 0..1 (how cold). After the ground and its undergrowth, before buildings. */
export function oszronPodloze(o: Obraz, x0: number, y0: number, rodzajW: (x: number, y: number) => Rodzaj | null, sila: number) {
  if (sila <= 0) return;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const k = j * o.w + i, c = o.px[k];
    if (!(c >>> 24)) continue;
    const x = x0 + i, y = y0 + j;
    const r = rodzajW(x, y);
    const a = (r ? SZRON_NA[r] ?? 0.5 : 0.5) * sila * 0.62;
    if (a <= 0) continue;
    // Patches (where the cold air lies) times fine crystals; on paving the patches matter more.
    const n = szum(x / 14 + 5, y / 14 + 3) * 0.5 + hash(x, y, 5003) * 0.5;
    if (n >= a) continue;
    const L = jasnosc(c);
    o.px[k] = mieszajSzron(c, 0.22 + 0.33 * Math.min(1, (a - n) * 3), L < 0.25 ? 0 : L < 0.45 ? 1 : 2);
  }
}

/** Hoarfrost on a building's roof pixels (`kind === 1`): lit faces whiter, the roof's own texture kept. */
export function oszronDach(o: Obraz, kind: Uint8Array, x0: number, y0: number, sila: number) {
  if (sila <= 0) return;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const k = j * o.w + i, c = o.px[k];
    if (kind[k] !== 1 || !(c >>> 24)) continue;
    const x = x0 + i, y = y0 + j;
    const n = szum(x / 11 + 9, y / 11 + 21) * 0.4 + hash(x, y, 5011) * 0.6;
    if (n >= sila * 0.6) continue;
    const L = jasnosc(c);
    o.px[k] = mieszajSzron(c, 0.25 + 0.25 * L, L < 0.3 ? 0 : L < 0.5 ? 1 : 2);
  }
}
