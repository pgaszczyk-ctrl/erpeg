// Runo: kępki trawy, wysoka trawa, trzciny, paprocie, kwiaty, kamienie, grzyby.
// Rysowane od podstawy (x, y = punkt, z którego roślina wyrasta). `wiatr` = przesunięcie wierzchołka w px
// (program liczy je z pogody i odległości od postaci; 0 = bez ruchu). Port `genTufts` z makiety.
import { TRAWY, type OdmianaTrawy } from './ziemie';
import { Obraz, hex, hash, szum, ustaw, mieszaj, OBRYS } from './wspolne';

export type Runo = 'trawa_niska' | 'trawa_wysoka' | 'trzcina' | 'paproc' | 'wrzos' | 'kwiaty' | 'kamyk' | 'glaz' | 'grzyb' | 'lisc' | 'storczyk'
  /** Świat: okrągła poduszka spinifeksu, wysoka kępa (tussock), pióropusz ostnicy, suchy krzaczek, rozeta wysokogórska, wełnianka. */
  | 'poduszka' | 'kepa' | 'ostnica' | 'chrust' | 'rozeta' | 'welnianka';

const C = {
  trzcina: ['#4a6530', '#5c7a38', '#7a9a48', '#5a3a24', '#7a5232'].map(hex),
  paproc: ['#2f5a2a', '#3f6a32', '#5a8a40', '#77a552'].map(hex),
  lisc: ['#143a24', '#1f5a32', '#2f7c40', '#58ac52'].map(hex),
  storczyk: ['#c84a8a', '#f0a0c8', '#f0c84a', '#e8623a'].map(hex),
  wrzos: ['#5a4a6a', '#8a5a9a', '#b07ac0'].map(hex),
  kamien: ['#4e4a50', '#6c676c', '#8a8488', '#a8a2a2'].map(hex),
  grzyb: ['#e9dcc0', '#7a4a2a', '#c8402a', '#f2f2f2'].map(hex),
};

function zdzblo(o: Obraz, bx: number, by: number, h: number, lean: number, wiatr: number, kol: number[], tip: number) {
  for (let j = 0; j < h; j++) {
    const t = j / Math.max(1, h - 1);
    const x = bx + Math.round(lean * t + wiatr * t * t);
    ustaw(o, x, by - j, j === h - 1 ? tip : j === 0 ? kol[0] : kol[Math.min(kol.length - 1, 1 + Math.floor(t * (kol.length - 1)))]);
  }
}

export function runo(o: Obraz, x: number, y: number, rodzaj: Runo, seed: number, wiatr = 0, odm: OdmianaTrawy = 'zwykla') {
  const r = (k: number) => hash(seed, k, 77), T = TRAWY[odm];
  switch (rodzaj) {
    case 'trawa_niska': {
      const n = 3 + Math.floor(r(0) * 3);
      for (let b = 0; b < n; b++) zdzblo(o, x - 2 + b + Math.floor(r(b + 1) * 2), y, 3 + Math.floor(r(b + 5) * 4), (r(b + 9) - 0.5) * 3, wiatr * 0.6, T.niska.slice(0, 3), T.niska[3]);
      break;
    }
    case 'trawa_wysoka': {
      const n = 4 + Math.floor(r(0) * 4);
      for (let b = 0; b < n; b++) zdzblo(o, x - 3 + b + Math.floor(r(b + 1) * 2), y, 8 + Math.floor(r(b + 5) * 8), (r(b + 9) - 0.5) * 4, wiatr, T.wysoka.slice(0, 3), r(b + 13) < 0.35 ? T.wysoka[4] : T.wysoka[3]);
      break;
    }
    case 'trzcina': {
      const n = 3 + Math.floor(r(0) * 3);
      for (let b = 0; b < n; b++) {
        const h = 14 + Math.floor(r(b + 5) * 9), lean = (r(b + 9) - 0.5) * 3, bx = x - 2 + b * 2;
        zdzblo(o, bx, y, h, lean, wiatr * 1.2, C.trzcina.slice(0, 3), C.trzcina[2]);
        if (r(b + 20) < 0.6) { const tx = bx + Math.round(lean + wiatr * 1.2); for (let k = 0; k < 4; k++) ustaw(o, tx, y - h + 1 + k, k === 0 ? C.trzcina[4] : C.trzcina[3]); }
      }
      break;
    }
    case 'paproc': {
      for (let b = -3; b <= 3; b++) zdzblo(o, x + b, y, 4 + (3 - Math.abs(b)), b * 1.4, wiatr * 0.4, C.paproc.slice(0, 3), C.paproc[3]);
      break;
    }
    case 'lisc': {
      // Dżungla: rozeta szerokich liści (monstera, kolokazja) – środkowy nerw jasny, brzeg ciemny.
      const n = 3 + Math.floor(r(0) * 3);
      for (let b = 0; b < n; b++) {
        const a = (b / Math.max(1, n - 1) - 0.5) * 2.5, dl = 5 + Math.floor(r(b + 1) * 5);
        for (let j = 1; j <= dl; j++) {
          const t = j / dl, cx = x + Math.sin(a) * j, cy = y - Math.cos(a) * j * 0.85 + t * t * 2, pol = Math.round(Math.sin(t * Math.PI) * 1.8);
          for (let q = -pol; q <= pol; q++) ustaw(o, Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), q === 0 ? C.lisc[3] : Math.abs(q) === pol && q > 0 ? C.lisc[0] : C.lisc[q < 0 ? 2 : 1]);
        }
      }
      break;
    }
    case 'storczyk': {
      const k = Math.floor(r(0) * 4);
      for (let b = -2; b <= 2; b++) zdzblo(o, x + b, y, 3, b * 1.2, 0, C.lisc.slice(0, 2), C.lisc[2]);
      zdzblo(o, x, y, 7, (r(1) - 0.5) * 4, wiatr * 0.5, [C.lisc[1], C.lisc[2]], C.storczyk[k]);
      const tx = x + Math.round((r(1) - 0.5) * 4);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) ustaw(o, tx + dx, y - 6 + dy, C.storczyk[k]);
      ustaw(o, tx, y - 6, C.storczyk[k === 2 ? 1 : 2]);
      break;
    }
    case 'wrzos': {
      for (let b = -2; b <= 2; b++) zdzblo(o, x + b, y, 3 + (b & 1), b * 0.6, wiatr * 0.3, [C.paproc[0], C.paproc[1]], C.wrzos[1 + (b & 1)]);
      break;
    }
    case 'kwiaty': {
      const k = T.kwiaty[Math.floor(r(0) * T.kwiaty.length)];
      for (let b = 0; b < 3; b++) {
        const bx = x - 2 + b * 2, h = 3 + Math.floor(r(b + 1) * 3);
        zdzblo(o, bx, y, h, (r(b + 4) - 0.5) * 2, wiatr * 0.6, [T.niska[0], T.niska[1]], k);
        ustaw(o, bx + Math.round((r(b + 4) - 0.5) * 2 + wiatr * 0.6) + 1, y - h + 1, mieszaj(k, hex('#ffffff'), 0.3));
      }
      break;
    }
    case 'kamyk': case 'glaz': {
      const w = rodzaj === 'kamyk' ? 2 + Math.floor(r(0) * 3) : 8 + Math.floor(r(0) * 8), h = Math.max(2, Math.round(w * 0.65));
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dx = (i + 0.5 - w / 2) / (w / 2), dy = (j + 0.5 - h / 2) / (h / 2);
        // A chipped wedge, with a lit upper facet and a broken edge at the base.
        const side = r(1)<.5 ? dx : -dx;
        const cut = Math.max(-dy-.34*side,dy+.13*side,1.35*side-.66*dy-.32,-side+.62*dy-.23);
        if(cut>1)continue;
        const edge = rodzaj==='glaz' && (cut>.83 || j===h-1);
        const tone = dy<-.25+.30*side ? 3 : dx+.32*dy<-.26 ? 2 : dy>.53 || side>.53 ? 0 : 1;
        ustaw(o, x - (w >> 1) + i, y - h + 1 + j, edge ? OBRYS : C.kamien[tone]);
      }
      break;
    }
    case 'poduszka': { // kula sztywnych igieł, jasna z góry-lewej
      const R = 5 + Math.floor(r(0) * 5);
      for (let j = 0; j <= R * 1.3; j++) for (let i = -R; i <= R; i++) {
        const u = i / R, v = (j - R * 0.55) / (R * 0.75);
        if (u * u + v * v > 1 + (hash(x + i, y - j, 78) - 0.5) * 0.5) continue;
        const sw = -u * 0.5 + v * 0.6 + (hash(x + i, y - j, 79) - 0.5) * 0.7;
        ustaw(o, x + i, y - j, T.wysoka[sw > 0.55 ? 4 : sw > 0.15 ? 3 : sw > -0.3 ? 1 : 0]);
      }
      for (let b = 0; b < 5; b++) zdzblo(o, x - 3 + b + Math.floor(r(b + 1) * 2), y - R, 4 + Math.floor(r(b + 5) * 4), (r(b + 9) - 0.5) * 5, wiatr * 0.5, [T.wysoka[2]], T.wysoka[4]);
      break;
    }
    case 'kepa': { // tussock: gęsty snop, który się rozkłada na boki
      const n = 11 + Math.floor(r(0) * 6), H = 8 + r(1) * 7;
      for (let b = 0; b < n; b++) { const u = (b + 0.5) / n * 2 - 1; zdzblo(o, x + Math.round(u * 3), y - Math.round((1 - Math.abs(u)) * 1.5), Math.round(H * (1 - Math.abs(u) * 0.4) * (0.8 + r(b + 5) * 0.35)), u * 7.5 + (r(b + 30) - 0.5) * 2, wiatr * 0.8, [T.wysoka[0], T.wysoka[u < 0 ? 2 : 1]], T.wysoka[u < 0.2 ? 4 : 3]); }
      break;
    }
    case 'ostnica': { // cienkie źdźbła ze srebrnym piórem
      for (let b = 0; b < 5; b++) {
        const h = 9 + Math.floor(r(b + 5) * 7), lean = 2 + (r(b + 9) - 0.3) * 5, bx = x - 3 + b + Math.floor(r(b + 1) * 2);
        zdzblo(o, bx, y, h, lean, wiatr * 1.4, T.wysoka.slice(0, 3), T.wysoka[4]);
        for (let q = 0; q < 4; q++) ustaw(o, bx + Math.round((lean + wiatr * 1.4) * (1 - q / h)) + 1, y - h + 1 + q, T.wysoka[q % 2 ? 3 : 4]);
      }
      break;
    }
    case 'chrust': { // suchy, kolczasty krzaczek półpustyni
      const K = ['#4a3a2a', '#6b563c', '#8d7753', T.wysoka[1]].map((c) => (typeof c === 'string' ? hex(c) : c));
      for (let b = 0; b < 8; b++) { const u = b / 7 * 2 - 1, h = 5 + Math.floor((1 - Math.abs(u)) * 4 + r(b + 1) * 3); zdzblo(o, x + Math.round(u), y, h, u * 6, wiatr * 0.2, [K[0], K[1]], K[r(b + 9) < 0.55 ? 3 : 2]); if (h > 6) ustaw(o, x + Math.round(u * 4), y - h + 3, K[3]); }
      break;
    }
    case 'rozeta': { // srebrzysta rozeta wysokich gór (espeletia, starzec), czasem z żółtym kwiatostanem
      const K = ['#4c5a44', '#74836a', '#a3b097', '#cfd7c2'].map(hex);
      for (let b = 0; b < 11; b++) { const a = (b / 10 - 0.5) * 3.3, d = 6 + r(b) * 2; for (let j = 1; j <= d; j++) ustaw(o, x + Math.round(Math.sin(a) * j), y - 2 - Math.round(Math.cos(a) * j * 0.8), K[j === Math.floor(d) ? 1 : a < 0 ? 3 : 2]); }
      if (r(20) < 0.4) for (let j = 0; j < 7; j++) ustaw(o, x + (j > 4 ? j - 5 : 0), y - 6 - j, j > 3 ? hex('#e8c84a') : K[1]);
      ustaw(o, x, y, K[0]); ustaw(o, x, y - 1, K[0]);
      break;
    }
    case 'welnianka': { // tundra i torfowisko: białe puchate główki
      for (let b = 0; b < 3; b++) { const h = 5 + Math.floor(r(b + 1) * 4), l = (r(b + 4) - 0.5) * 3, bx = x - 2 + b * 2; zdzblo(o, bx, y, h, l, wiatr * 0.8, T.niska.slice(0, 2), hex('#f4f4ee')); const tx = bx + Math.round(l + wiatr * 0.8); ustaw(o, tx + 1, y - h + 1, hex('#ffffff')); ustaw(o, tx, y - h, hex('#ffffff')); ustaw(o, tx + 1, y - h + 2, hex('#cfd0c6')); }
      break;
    }
    case 'grzyb': {
      const czerw = r(0) < 0.3;
      ustaw(o, x, y, C.grzyb[0]); ustaw(o, x, y - 1, C.grzyb[0]);
      for (let i = -2; i <= 2; i++) ustaw(o, x + i, y - 2, czerw ? C.grzyb[2] : C.grzyb[1]);
      for (let i = -1; i <= 1; i++) ustaw(o, x + i, y - 3, czerw ? C.grzyb[2] : C.grzyb[1]);
      if (czerw) { ustaw(o, x - 1, y - 2, C.grzyb[3]); ustaw(o, x + 1, y - 3, C.grzyb[3]); }
      break;
    }
  }
}

/** Deep-grass threshold of the patch noise for built-up share m (0 = open country, 1 = town). */
export const progWysokiej = (m: number) => 0.439 + (0.592 - 0.439) * m;

export interface Kepka { x: number; y: number; rodzaj: Runo; seed: number; odm?: OdmianaTrawy }

/** Co rośnie w trawie danej odmiany na otwartym terenie: [próg losu rosnąco, roślina]; w płatach głębokiej trawy szanse × 2. */
const RUNO_ODMIAN: Partial<Record<OdmianaTrawy, [number, Runo][]>> = {
  islandzka: [[0.045, 'trawa_niska'], [0.062, 'kwiaty'], [0.0645, 'welnianka'], [0.069, 'kamyk']],
  tundra: [[0.05, 'trawa_niska'], [0.063, 'wrzos'], [0.067, 'welnianka'], [0.076, 'kwiaty'], [0.084, 'kamyk']],
  srodziemna: [[0.06, 'trawa_niska'], [0.09, 'trawa_wysoka'], [0.1, 'kwiaty'], [0.108, 'chrust'], [0.114, 'kamyk']],
  step: [[0.05, 'ostnica'], [0.1, 'trawa_wysoka'], [0.125, 'trawa_niska'], [0.13, 'kwiaty'], [0.133, 'kamyk']],
  preria: [[0.17, 'trawa_wysoka'], [0.2, 'trawa_niska'], [0.212, 'kwiaty']],
  sawanna: [[0.12, 'trawa_wysoka'], [0.15, 'kepa'], [0.18, 'trawa_niska'], [0.183, 'chrust']],
  spinifex: [[0.017, 'poduszka'], [0.026, 'trawa_niska'], [0.029, 'chrust'], [0.032, 'kamyk']],
  kepowa: [[0.045, 'kepa'], [0.07, 'trawa_niska'], [0.073, 'kwiaty'], [0.078, 'kamyk']],
  alpejska: [[0.08, 'trawa_niska'], [0.1, 'kwiaty'], [0.108, 'kamyk']],
  polpustynna: [[0.012, 'chrust'], [0.03, 'trawa_niska'], [0.034, 'kamyk']],
};

/**
 * Rozsiewa runo w prostokącie świata – deterministycznie (ten sam wynik na każdym telefonie i w każdym kawałku).
 * Gęstości jak w makiecie: trawa „żyje” – gęste niskie kępki, plamy wysokiej trawy (szum), kwiatki, kamyki;
 * łąka gęsta i wysoka; las: paprocie i grzyby. Trzciny przy wodzie dodaje malujWode().
 * Zwraca listę od góry do dołu (gra rysuje je jako małe sprite'y z wiatrem albo maluje w kawałek).
 */
export function posiejRuno(x0: number, y0: number, w: number, h: number, rodzajW: (x: number, y: number) => string | null, miasto?: (x: number, y: number) => number, dzungla: boolean | ((x: number, y: number) => boolean) = false, odmW?: (x: number, y: number) => OdmianaTrawy, dodatek?: (x: number, y: number, k: string, los: number) => Runo | null): Kepka[] {
  const out: Kepka[] = [];
  const krok = 3, sx = Math.ceil(x0 / krok) * krok, sy = Math.ceil(y0 / krok) * krok;
  for (let y = sy; y < y0 + h; y += krok) for (let x = sx; x < x0 + w; x += krok) {
    const k = rodzajW(x, y); if (!k) continue;
    const hh = hash(x, y, 9), seed = (x * 7919 + y * 104729) | 0;
    const wys = szum(x / 60 + 2, y / 60 + 7); // plamy wysokiej trawy
    let r: Runo | null = null;
    const odm = odmW?.(x, y) ?? 'zwykla', RO = k === 'trawa' && (!miasto || miasto(x, y) < 0.7) ? RUNO_ODMIAN[odm] : undefined;
    // Poszycie dżungli: szerokie liście i paprocie w gęstych płatach, między nimi prześwity; storczyki.
    if ((typeof dzungla === 'function' ? dzungla(x, y) : dzungla) && (k === 'las_lisciasty' || k === 'las_iglasty' || k === 'zarosla')) {
      const g = szum(x / 34 + 11, y / 34 + 5) > 0.46 ? 1 : 0.35;
      r = hh < 0.055 * g ? 'lisc' : hh < 0.13 * g ? 'paproc' : hh < 0.18 * g ? 'trawa_niska' : hh > 0.9965 ? 'storczyk' : hh > 0.995 ? 'grzyb' : null;
    } else if (RO) {
      const m = wys > 0.55 ? hh / 1.9 : hh;
      for (const [p, q] of RO) if (m < p) { r = q; break; }
    } else if (k === 'trawa' || k === 'park') {
      // Outside towns (meadows, verges) about 60 % of the grass is deep (owner, 7 Dec 2026: „rób taką częściej, jest
      // bardzo ładna”; was 40 % since 29 Nov), town lawns about 35 % (was a quarter). szum > 0.439 covers 60 % of the
      // land, > 0.592 about 35 %. Must stay identical to trawaWysoka() below (the hero sinks into it, trawaPrzod.ts).
      const m = k === 'trawa' && miasto ? miasto(x, y) : 1;
      if (wys > progWysokiej(m) && k === 'trawa') r = hh < 0.16 + 0.2 * (1 - m) ? 'trawa_wysoka' : hh < 0.2 + 0.2 * (1 - m) ? 'trawa_niska' : null;
      else r = hh < 0.075 ? 'trawa_niska' : hh < 0.075 + 0.004 * TRAWY[odm].kwitnie ? 'kwiaty' : hh < 0.077 + 0.004 * TRAWY[odm].kwitnie ? 'kamyk' : null;
    } else if (k === 'laka') r = hh < 0.2 ? 'trawa_wysoka' : hh < 0.27 ? 'trawa_niska' : hh < 0.295 ? 'kwiaty' : null;
    else if (k === 'zarosla' || k === 'mokradlo') r = hh < 0.14 ? (k === 'mokradlo' && hh < 0.06 ? 'trzcina' : 'trawa_wysoka') : null;
    else if (k === 'las_lisciasty') r = hh < 0.02 ? 'paproc' : hh < 0.024 ? 'grzyb' : hh < 0.03 ? 'trawa_niska' : null;
    else if (k === 'las_iglasty') r = hh < 0.012 ? 'paproc' : hh < 0.018 ? 'wrzos' : hh < 0.021 ? 'grzyb' : null;
    else if (k === 'cmentarz') r = hh < 0.04 ? 'trawa_niska' : null;
    if (!r && dodatek) r = dodatek(x, y, k, hh);
    if (r) out.push(odm === 'zwykla' ? { x: x + Math.floor(hash(x, y, 10) * krok), y, rodzaj: r, seed } : { x: x + Math.floor(hash(x, y, 10) * krok), y, rodzaj: r, seed, odm });
  }
  return out;
}

