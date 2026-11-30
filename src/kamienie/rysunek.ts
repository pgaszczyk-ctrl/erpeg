// Rysunek kamienia milowego w zbliżeniu – całość kodem (właściciel, 29.11.2026, wzór: trzy kamienie – słupek
// z mosiężnymi obręczami, nieregularny głaz, płyta z mosiężną tabliczką; zębatka na górze, strzałki i wyryte napisy).
// Kształt, faktura, pęknięcia, mech, mosiądz, zębatka, litery i strzałki liczone piksel po pikselu z ziarna kamienia,
// więc ten sam kamień wygląda zawsze tak samo, a każdy inny inaczej. Litery: własna czcionka 5×7 (wielkie litery,
// cyfry, polskie znaki; inne akcenty dorysowywane nad literą), wyryte – ciemny rowek, jasna krawędź od dołu/prawej.
import { hash, hex, mieszaj, szum } from '../gen/wspolne';
import { naLacinke } from '../transliteracja';

export type TypKamienia = 'slupek' | 'glaz' | 'plyta';
export interface WierszKamienia { tekst: string; kier: number }

const INK = hex('#1e1a24');

/** Odcienie skały wg klimatu (od jasnego do ciemnego) i mech. */
const SKALY: Record<string, { k: string[]; mech: string[] }> = {
  umiarkowany: { k: ['#d9d6cf', '#bdb8b0', '#9f9a93', '#7f7a74', '#615d58'], mech: ['#8fae4a', '#6f9038', '#52702b'] },
  polnoc: { k: ['#d3d7d9', '#b4b9bd', '#959ba0', '#767c81', '#585e63'], mech: ['#7fa24a', '#5f8238', '#43612b'] },
  srodziemnomorski: { k: ['#ece2cc', '#d8cab0', '#bfae90', '#a08f71', '#7e6f55'], mech: ['#9aa54e', '#7b863c', '#5d672d'] },
  balkany: { k: ['#d7d1c7', '#bbb3a7', '#9d9589', '#7f776c', '#625b52'], mech: ['#8fae4a', '#6f9038', '#52702b'] },
  suchy: { k: ['#ecd3a3', '#d6b885', '#bb9a68', '#9a7b4f', '#7a5f3b'], mech: ['#a8a058', '#8a8244', '#6c6534'] },
  azja: { k: ['#cfd0cb', '#b1b3ad', '#93958f', '#767872', '#5a5c57'], mech: ['#7faa4a', '#5f8a38', '#43692b'] },
  afryka: { k: ['#d9a988', '#c18c6a', '#a5704f', '#86563a', '#673f28'], mech: ['#9aa54e', '#7b863c', '#5d672d'] },
  ameryka_lacinska: { k: ['#cfc8bb', '#b3aa9b', '#958c7d', '#787061', '#5c5548'], mech: ['#7fae4a', '#5f9038', '#43702b'] },
};
const MOSIADZ = ['#f6dc90', '#e0b65a', '#c4923a', '#94682a', '#5e3f18'].map(hex);

// ---------------------------------------------------------------- czcionka 5×7
const G: Record<string, string> = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.', D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####', F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.####', H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '###|.#.|.#.|.#.|.#.|.#.|###', J: '..###|...#.|...#.|...#.|#..#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.', V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  Ł: '.#...|.#...|.#.#.|.##..|##...|.#...|.####',
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', 1: '.#.|##.|.#.|.#.|.#.|.#.|###',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####', 3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', 5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '.###.|#....|#....|####.|#...#|#...#|.###.', 7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|....#|.###.',
  '-': '...|...|...|###|...|...|...', '.': '.|.|.|.|.|.|#', "'": '#|#|.|.|.|.|.', ' ': '...|...|...|...|...|...|...',
  '(': '.#|#.|#.|#.|#.|#.|.#', ')': '#.|.#|.#|.#|.#|.#|#.', '/': '....#|...#.|...#.|..#..|.#...|.#...|#....',
};
/** Znaki nad literą (2 wiersze nad wersalikiem) i pod nią (ogonek, cedylla). */
const NAD: Record<string, string> = { '́': '..#|.#.', '̇': '.#.|...', '̈': '#.#|...', '̃': '.##|##.', '̊': '.#.|#.#', '̌': '#.#|.#.', '̂': '.#.|#.#', '̀': '#..|.#.' };
const POD: Record<string, string> = { '̨': '..#|.#.', '̧': '.#.|##.' };
const WYS = 7, NADW = 2;

function glif(ch: string): { w: number; rows: string[]; nad?: string[]; pod?: string[] } {
  if (G[ch]) { const r = G[ch].split('|'); return { w: r[0].length, rows: r }; }
  const rozb = ch.normalize('NFD');
  const baza = rozb[0], znaki = rozb.slice(1);
  if (G[baza]) {
    const r = G[baza].split('|');
    const nad = [...znaki].map((z) => NAD[z]).find(Boolean)?.split('|');
    const pod = [...znaki].map((z) => POD[z]).find(Boolean)?.split('|');
    return { w: r[0].length, rows: r, nad, pod };
  }
  return { w: 3, rows: G[' '].split('|') };
}

/** Maska napisu: 1 = rowek. Zwraca szerokość i maskę (wysokość NADW + 7 + 2). */
export function maskaNapisu(tekst: string) {
  let t = tekst.toLocaleUpperCase('pl');
  if (/[^\u0000-ɏ]/.test(t)) t = (naLacinke(t) ?? t).toLocaleUpperCase('pl');
  const gl = [...t].map(glif);
  const w = gl.reduce((s, g) => s + g.w + 1, 0) - 1;
  const H = NADW + WYS + 2;
  const m = new Uint8Array(Math.max(1, w) * H);
  let x = 0;
  for (const g of gl) {
    g.rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') m[(y + NADW) * w + x + i] = 1; });
    const ox = x + Math.floor((g.w - 3) / 2);
    g.nad?.forEach((r, y) => { for (let i = 0; i < 3; i++) if (r[i] === '#') m[y * w + ox + i] = 1; });
    g.pod?.forEach((r, y) => { for (let i = 0; i < 3; i++) if (r[i] === '#') m[(NADW + WYS + y) * w + Math.min(w - 3, ox + 1) + i] = 1; });
    x += g.w + 1;
  }
  return { w: Math.max(1, w), h: H, m };
}

/** Strzałka 7×7 w jednym z 8 kierunków (0 = wschód, zgodnie z zegarem, oś y w dół). */
function maskaStrzalki(kier: number) {
  const W = ['...#...', '..###..', '.#.#.#.', '...#...', '...#...', '...#...', '...#...'];
  const NW = ['####...', '##.....', '#.#....', '#..#...', '....#..', '.....#.', '......#'];
  // N=6 → W 0 obrotów, E=0 → 1, S=2 → 2, W=4 → 3; NW=5 → NW 0, NE=7 → 1, SE=1 → 2, SW=3 → 3.
  const obr = { 6: 0, 0: 1, 2: 2, 4: 3, 5: 0, 7: 1, 1: 2, 3: 3 }[kier] ?? 0;
  let a = (kier % 2 === 0 ? W : NW).map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));
  for (let n = 0; n < obr; n++) a = a[0].map((_, i) => a.map((row) => row[i]).reverse());
  return a;
}

// ---------------------------------------------------------------- malowanie
class Plotno {
  px: Uint32Array;
  constructor(public w: number, public h: number) { this.px = new Uint32Array(w * h); }
  set(x: number, y: number, c: number) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : 0; }
}

/** Wyrycie maski w kamieniu (rowek ciemny, jasna krawędź od dołu/prawej, cień od góry/lewej) albo w mosiądzu. */
function wyryj(p: Plotno, ox: number, oy: number, mw: number, mh: number, m: (i: number, j: number) => boolean, ton: (x: number, y: number) => number, mosiadz = false) {
  for (let j = -1; j <= mh; j++) for (let i = -1; i <= mw; i++) {
    const w = i >= 0 && j >= 0 && i < mw && j < mh && m(i, j);
    const x = ox + i, y = oy + j;
    if (w) { p.set(x, y, mosiadz ? MOSIADZ[4] : mieszaj(ton(x, y), INK, 0.88)); continue; }
    const zLewejGory = i > 0 && j > 0 && i - 1 < mw && j - 1 < mh && m(i - 1, j - 1);
    const zGory = j > 0 && i >= 0 && i < mw && j - 1 < mh && m(i, j - 1);
    const zLewej = i > 0 && j >= 0 && j < mh && i - 1 < mw && m(i - 1, j);
    if (zGory || zLewej || zLewejGory) p.set(x, y, mosiadz ? MOSIADZ[0] : mieszaj(ton(x, y), hex('#ffffff'), 0.5));
  }
}

export interface RysunekKamienia { canvas: HTMLCanvasElement; wiersze: { x: number; y: number; w: number; h: number }[] }

/** Zbliżenie kamienia (px sztuki): kształt `typ`, odcienie klimatu, dwa (albo jeden) wiersze z kierunkami. */
export function rysujKamien(typ: TypKamienia, klimat: string | undefined, seed: number, wiersze: WierszKamienia[], zdobiony = true): RysunekKamienia {
  const S = SKALY[klimat ?? ''] ?? SKALY.umiarkowany;
  const K = S.k.map(hex), M = S.mech.map(hex);
  const maski = wiersze.map((w) => maskaNapisu(w.tekst));
  const wierszW = Math.max(40, ...maski.map((m) => m.w + 11));
  const wierszH = NADW + WYS + 2 + 3;
  const plytaMosiezna = typ === 'plyta' && zdobiony;
  const W = Math.min(220, Math.max(64, wierszW + (typ === 'slupek' ? 20 : typ === 'glaz' ? 34 : plytaMosiezna ? 32 : 38)));
  const tresc = Math.max(1, wiersze.length) * wierszH + (wiersze.length > 1 ? 3 : 0);
  const gora = typ === 'slupek' ? Math.round(W * 0.12) + (zdobiony ? 13 : 6) : typ === 'glaz' ? (zdobiony ? 24 : 16) : zdobiony ? 18 : 14;
  // Niskie i krępe (właściciel, 30.11.2026: „mogą być niższe – ten wygląda jak nagrobek, a nie jak kamień”).
  const proporcja = (typ === 'slupek' ? 0.72 : typ === 'glaz' ? 0.8 : 0.55) + (hash(seed, 99, 4471) - 0.5) * 0.16;
  const H = Math.max(gora + tresc + (typ === 'plyta' ? 20 : 20), Math.round(W * proporcja));
  const p = new Plotno(W, H);
  const r = (k: number) => hash(seed, k, 4471);

  // Sylwetka kamienia (maska) i miejsca na treść.
  const wnetrze = new Uint8Array(W * H);
  const podst = H - 7; // linia ziemi
  let tx0 = 0, tx1 = W, ty0 = gora;
  if (typ === 'slupek') {
    const x0 = 6, x1 = W - 7, luk = Math.round(W * 0.12), y0 = 4;
    for (let y = y0; y < podst - 3; y++) for (let x = x0; x <= x1; x++) {
      const t = (x - (x0 + x1) / 2) / ((x1 - x0) / 2);
      const szczyt = y0 + luk * (1 - Math.sqrt(Math.max(0, 1 - t * t))) * 0.9;
      if (y >= szczyt) wnetrze[y * W + x] = 1;
    }
    // Cokół szerszy o 3 px.
    for (let y = podst - 3; y < podst; y++) for (let x = x0 - 3; x <= x1 + 3; x++) wnetrze[y * W + x] = 2;
    tx0 = x0 + 5; tx1 = x1 - 5;
  } else if (typ === 'glaz') {
    // Wysoki, nieregularny: promień w zależności od kąta (szum) wokół środka, przechylony czubek.
    const cx = W / 2, rx = W / 2 - 5, ry = (podst - 4) / 2, cy = podst - ry;
    const pochyl = (r(1) - 0.5) * 0.5;
    for (let y = 2; y < podst; y++) for (let x = 0; x < W; x++) {
      const dy = (y - cy) / ry;
      const dx = (x - cx - pochyl * (cy - y)) / rx;
      const kat = Math.atan2(dy, dx);
      const fala = 1 + (szum(kat * 2 + r(2) * 40, r(3) * 40) - 0.5) * 0.18 + (szum(kat * 7 + r(4) * 40, 3) - 0.5) * 0.06;
      // Górna część węższa, dół płaski na ziemi.
      const zwez = dy < 0 ? 1 - 0.18 * -dy : 1;
      if (dx * dx / (zwez * zwez) + dy * dy <= fala * fala || (y > cy && Math.abs(dx) <= fala * zwez * 0.98)) wnetrze[y * W + x] = 1;
    }
    tx0 = 8; tx1 = W - 8;
  } else {
    // Płyta: trapez (góra węższa) na dwustopniowym cokole.
    const x0 = 8, x1 = W - 9, y0 = 5, sk = 4;
    for (let y = y0; y < podst - 6; y++) {
      const t = (y - y0) / (podst - 6 - y0);
      const a = Math.round(x0 + sk * (1 - t)), b = Math.round(x1 - sk * (1 - t));
      for (let x = a; x <= b; x++) wnetrze[y * W + x] = 1;
    }
    for (let y = podst - 6; y < podst - 3; y++) for (let x = x0 - 2; x <= x1 + 2; x++) wnetrze[y * W + x] = 2;
    for (let y = podst - 3; y < podst; y++) for (let x = x0 - 5; x <= x1 + 5; x++) wnetrze[y * W + x] = 2;
    tx0 = x0 + 6; tx1 = x1 - 6;
  }
  const w = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && wnetrze[y * W + x] > 0;
  // Treść na środku lica (między górnymi ozdobami a cokołem/mchem).
  ty0 = gora + Math.max(0, Math.floor((podst - (typ === 'plyta' ? 9 : 12) - gora - tresc) / 2));

  // Cień na ziemi (SE) i ziemia pod kamieniem.
  for (let y = podst - 2; y < podst + 4; y++) for (let x = 2; x < W - 1; x++) {
    const d = ((x - W / 2 - 3) / (W / 2)) ** 2 + ((y - podst - 0.5) / 3.2) ** 2;
    if (d < 1 && !w(x, y)) p.set(x, y, mieszaj(hex('#6f8a4a'), INK, 0.35 + (1 - d) * 0.25));
  }

  // Faktura skały: plamy (szum), światło z NW (fazki), drobne kropki.
  const ton = (x: number, y: number) => {
    const n = szum(x / 9 + r(5) * 50, y / 9) * 0.55 + szum(x / 3 + 7, y / 3 + r(6) * 50) * 0.3 + hash(x, y, seed) * 0.15;
    return K[Math.max(1, Math.min(3, Math.floor(n * 3.4 + 0.3)))];
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!w(x, y)) continue;
    let c = ton(x, y);
    if (!w(x - 1, y) || !w(x, y - 1)) c = K[0];
    else if (!w(x - 2, y) || !w(x, y - 2)) c = mieszaj(c, K[0], 0.5);
    if (!w(x + 1, y) || !w(x, y + 1)) c = K[4];
    else if (!w(x + 2, y) || !w(x, y + 2)) c = mieszaj(c, K[4], 0.5);
    if (wnetrze[y * W + x] === 2 && w(x, y - 1) && wnetrze[(y - 1) * W + x] === 1) c = K[4]; // cień pod bryłą na cokole
    if (hash(x, y, seed + 9) > 0.965) c = K[4];
    p.set(x, y, c);
  }
  // Pęknięcia: krótkie zygzaki od krawędzi.
  const ilePek = 2 + Math.floor(r(7) * 3);
  for (let n = 0; n < ilePek; n++) {
    let x = Math.floor(r(10 + n) * W), y = Math.floor(gora * 0.4 + r(20 + n) * (podst - gora * 0.4));
    // Start na krawędzi: idź w lewo/prawo do brzegu.
    const kier = r(30 + n) < 0.5 ? -1 : 1;
    while (w(x + kier, y) && x > 0 && x < W) x += kier;
    for (let k = 0; k < 6 + Math.floor(r(40 + n) * 8); k++) {
      if (!w(x, y)) { x -= kier; continue; }
      p.set(x, y, K[4]); if (w(x, y + 1)) p.set(x, y + 1, mieszaj(p.get(x, y + 1), K[0], 0.4));
      x -= kier; if (hash(n, k, seed) < 0.5) y += hash(k, n, seed) < 0.5 ? 1 : -1;
    }
  }

  // Treść: mosiężna płyta (plyta) albo rycie w skale; obręcze słupka.
  const tonPlyty = (x: number, y: number) => MOSIADZ[(x + y) % 9 === 0 ? 1 : 2];
  const rzedy: { x: number; y: number; w: number; h: number }[] = [];
  let yy = ty0 + 2;
  if (typ === 'slupek' && zdobiony) {
    const obrecz = (y: number) => {
      for (let x = 0; x < W; x++) {
        if (!w(x, y) && !w(x - 1, y) && !w(x + 1, y)) continue;
        if (!w(x, y + 1) && !w(x, y)) continue;
        for (let j = 0; j < 4; j++) p.set(x, y + j, MOSIADZ[[0, 1, 2, 3][j]]);
      }
      let a = 0; while (a < W && !w(a, y + 1)) a++;
      let b = W - 1; while (b > 0 && !w(b, y + 1)) b--;
      for (let x = a + 3; x < b - 1; x += 7) { p.set(x, y + 1, MOSIADZ[0]); p.set(x, y + 2, MOSIADZ[4]); }
      for (let j = 0; j < 4; j++) { p.set(a - 1, y + j, INK); p.set(b + 1, y + j, INK); }
      for (let x = a - 1; x <= b + 1; x++) { p.set(x, y - 1, INK); p.set(x, y + 4, INK); }
    };
    obrecz(ty0 - 8);
    yy = ty0 + 1;
    obrecz(ty0 + tresc + 3);
  }
  if (plytaMosiezna) {
    const a = tx0 - 4, b = tx1 + 4, y0 = ty0 - 3, y1 = ty0 + tresc + 2;
    for (let y = y0; y <= y1; y++) for (let x = a; x <= b; x++) {
      const brzeg = x === a || x === b || y === y0 || y === y1;
      const faz = x === a + 1 || y === y0 + 1 ? MOSIADZ[0] : x === b - 1 || y === y1 - 1 ? MOSIADZ[3] : tonPlyty(x, y);
      p.set(x, y, brzeg ? INK : faz);
    }
    for (const [x, y] of [[a + 3, y0 + 3], [b - 3, y0 + 3], [a + 3, y1 - 3], [b - 3, y1 - 3]]) { p.set(x, y, MOSIADZ[0]); p.set(x + 1, y + 1, MOSIADZ[4]); }
    yy = ty0 + 1;
  }
  wiersze.forEach((wr, n) => {
    const m = maski[n];
    const strzW = 7, odstep = 4;
    const calosc = m.w + odstep + strzW;
    // Środek wiersza = środek kamienia na tej wysokości (głaz jest krzywy, płyta zwęża się ku górze).
    let a = 0, b = W - 1;
    const yw = yy + NADW + 3;
    while (a < W && !w(a, yw)) a++;
    while (b > 0 && !w(b, yw)) b--;
    const srodekW = typ === 'slupek' || plytaMosiezna ? (tx0 + tx1) / 2 : (a + b) / 2;
    const x0 = Math.round(srodekW - calosc / 2);
    // Strzałka po stronie, w którą wskazuje (zachód z lewej), pionowe: pierwsza z lewej, druga z prawej.
    const zachod = wr.kier === 3 || wr.kier === 4 || wr.kier === 5;
    const wschod = wr.kier === 7 || wr.kier === 0 || wr.kier === 1;
    const lewa = zachod || (!wschod && n === 0);
    const sx = lewa ? x0 : x0 + m.w + odstep, tx = lewa ? x0 + strzW + odstep : x0;
    const plyta = plytaMosiezna;
    const tonT = plyta ? tonPlyty : ton;
    wyryj(p, tx, yy, m.w, m.h, (i, j) => m.m[j * m.w + i] === 1, tonT, plyta);
    const s = maskaStrzalki(wr.kier);
    wyryj(p, sx, yy + NADW, 7, 7, (i, j) => s[j][i] === 1, tonT, plyta);
    rzedy.push({ x: x0 - 3, y: yy - 2, w: calosc + 6, h: wierszH });
    yy += wierszH;
    if (n === 0 && wiersze.length > 1) {
      // Rowek między wierszami (jak w słupku), w płycie – ciemna linia.
      for (let x = tx0; x <= tx1; x++) if (w(x, yy - 1) || plyta) { p.set(x, yy - 1, plyta ? MOSIADZ[3] : mieszaj(ton(x, yy - 1), INK, 0.45)); p.set(x, yy, plyta ? MOSIADZ[1] : mieszaj(ton(x, yy), hex('#ffffff'), 0.3)); }
      yy += 3;
    }
  });

  // Obwódka atramentem wokół sylwetki.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (!w(x, y) && (w(x - 1, y) || w(x + 1, y) || w(x, y - 1) || w(x, y + 1))) p.set(x, y, INK);

  // Zębatka na górze (głaz: z rurkami na boki) – tylko na kamieniach z ozdobami.
  if (zdobiony) {
    let cy = 0; const cx = Math.round(W / 2 + (typ === 'glaz' ? (r(8) - 0.5) * 6 : 0));
    while (cy < H && !w(cx, cy)) cy++;
    cy += typ === 'slupek' ? 4 : typ === 'glaz' ? 9 : 5;
    if (typ === 'glaz') for (let x = cx - 14; x <= cx + 14; x++) if (w(x, cy) && Math.abs(x - cx) > 4) { p.set(x, cy - 1, MOSIADZ[1]); p.set(x, cy, MOSIADZ[2]); p.set(x, cy + 1, MOSIADZ[3]); if (Math.abs(x - cx) === 13 || Math.abs(x - cx) === 14) { p.set(x, cy - 2, MOSIADZ[2]); p.set(x, cy + 2, MOSIADZ[3]); } }
    if (typ === 'plyta') for (let y = cy + 4; y < ty0 - 4; y++) { p.set(cx - 1, y, MOSIADZ[1]); p.set(cx, y, MOSIADZ[2]); p.set(cx + 1, y, MOSIADZ[3]); }
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
      const d = Math.hypot(i, j), a = Math.atan2(j, i);
      const zab = Math.cos(a * 8) > 0.35 ? 5.6 : 4.3;
      if (d > zab + 0.5) continue;
      let c: number;
      if (d > zab - 0.6) c = INK;
      else if (d < 1.6) c = MOSIADZ[4];
      else if (d < 2.4) c = INK;
      else c = MOSIADZ[i + j < -2 ? 0 : i + j < 2 ? 1 : i + j < 5 ? 2 : 3];
      p.set(cx + i, cy + j, c);
    }
  }

  // Mech: plamy przy ziemi i na górnej krawędzi głazu, kępki trawy u stóp, kamyki.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!w(x, y)) continue;
    const przyZiemi = y > podst - 6 - szum(x / 4, 1) * 3;
    const naGorze = typ === 'glaz' && !w(x, y - 3) && szum(x / 5 + 9, y / 5) > 0.55;
    if ((przyZiemi && szum(x / 6 + r(9) * 30, y / 4) > 0.6) || naGorze) {
      if (p.get(x, y) === INK) continue;
      p.set(x, y, M[hash(x, y, seed + 3) < 0.3 ? 0 : hash(x, y, seed + 4) < 0.6 ? 1 : 2]);
    }
  }
  for (let n = 0; n < 7; n++) {
    const x = Math.floor(r(50 + n) * (W - 6)) + 3, y = podst + Math.floor(r(60 + n) * 3) - 1;
    if (w(x, y - 1) && n % 2 === 0) continue;
    if (n < 4) for (let k = 0; k < 4; k++) { p.set(x - 1 + k, y - (k % 2 ? 2 : 1), M[k % 3]); p.set(x - 1 + k, y, M[1]); }
    else { p.set(x, y, K[2]); p.set(x + 1, y, K[3]); p.set(x, y - 1, K[1]); p.set(x + 2, y, INK); }
  }

  // Głębia: widać wierzch i prawy bok bryły, lekko z góry (właściciel: „jakąś głębię, a nie płaski placek”).
  const D = Math.max(4, Math.min(8, Math.round(Math.min(W, H) * 0.08)));
  const g = glebia(p, wnetrze, K, M, D, seed, typ === 'glaz', podst - 8);
  const canvas = document.createElement('canvas');
  canvas.width = g.p.w; canvas.height = g.p.h;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(g.p.px.buffer as ArrayBuffer), g.p.w, g.p.h), 0, 0);
  return { canvas, wiersze: rzedy.map((q) => ({ ...q, y: q.y + g.dy })) };
}

/** Wyciąga lico kamienia w głąb (w prawo-do góry): wierzch jasny, prawy bok ciemny, nowa obwódka wokół całości.
 *  Lico wkleja się o `D` niżej; zwraca nowe płótno i to przesunięcie. */
function glebia(src: Plotno, maska: Uint8Array, K: number[], M: number[], D: number, seed: number, mech: boolean, ozdobyDo = 0) {
  const dx = (t: number) => Math.round(t * 0.6);
  const W = src.w + dx(D), H = src.h + D;
  const p = new Plotno(W, H);
  const lico = (x: number, y: number) => x >= 0 && y >= 0 && x < src.w && y < src.h && maska[y * src.w + x] > 0;
  const bryla = new Uint8Array(W * H); // 1 lico, 2 wierzch, 3 bok
  const zrodlo = new Int32Array(W * H);
  // Normalna sylwetki lica (gradient maski w oknie 7×7) – kierunek, w który patrzy dany kawałek brzegu.
  const normalna = (i: number): [number, number] => {
    const x0 = i % src.w, y0 = (i / src.w) | 0;
    let gx = 0, gy = 0;
    for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) if (!lico(x0 + k, y0 + j)) { gx += k; gy += j; }
    const d = Math.hypot(gx, gy) || 1;
    return [gx / d, gy / d];
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x, sy = y - D;
    if (lico(sx, sy)) { bryla[y * W + x] = 1; continue; }
    for (let t = 1; t <= D; t++) {
      const fx = sx - dx(t), fy = sy + t;
      if (!lico(fx, fy)) continue;
      bryla[y * W + x] = lico(fx, fy - 1) ? 3 : 2;
      zrodlo[y * W + x] = fy * src.w + fx;
      break;
    }
  }
  const b = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H ? bryla[y * W + x] : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = bryla[y * W + x];
    if (k < 2) continue;
    // Światło z normalnej krawędzi lica, z której ta ściana wyrasta (gładko, bez prążków na łukach).
    const [nx, ny] = normalna(zrodlo[y * W + x]);
    const jasnosc = -ny * 0.85 - nx * 0.35 + (szum(x / 5 + seed % 97, y / 4) - 0.5) * 0.35 + (hash(x, y, seed + 21) - 0.5) * 0.15;
    let c = jasnosc > 0.55 ? K[0] : jasnosc > 0.2 ? K[1] : jasnosc > -0.15 ? K[2] : jasnosc > -0.5 ? K[3] : K[4];
    if (k === 2 && mech && szum(x / 4 + 13, y / 3) > 0.6) c = M[hash(x, y, seed + 5) < 0.5 ? 1 : 2];
    p.set(x, y, c);
  }
  // Lico na wierzch; na ścianach bryły zostają tylko ozdoby wystające nad lico (zębatka), nie trawa/cień ani stara obwódka.
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const c = src.get(x, y);
    if (!c) continue;
    const k = bryla[(y + D) * W + x];
    if (k >= 2 && (y >= ozdobyDo || c === INK)) { if (!(k === 3 && c === INK)) continue; }
    p.set(x, y + D, c);
  }
  // Krawędź między licem a wierzchem/bokiem: lico ma tam już obwódkę (stary INK) – zostaje jako linia załamania,
  // tylko rozjaśniona przy wierzchu, żeby nie dzieliła bryły na dwa kamienie.
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    if (!lico(x, y)) continue;
    if (!lico(x, y - 1) && b(x, y - 1 + D) === 2) p.set(x, y - 1 + D, mieszaj(K[4], INK, 0.35));
  }
  // Nowa obwódka wokół całej bryły.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (!bryla[y * W + x] && (b(x - 1, y) || b(x + 1, y) || b(x, y - 1) || b(x, y + 1)) && y < H - 1 - Math.floor(D / 2)) p.set(x, y, INK);
  return { p, dy: D };
}

/** Typ kamienia z jego miejsca (słupek 40 %, głaz 30 %, płyta 30 %). */
export function typKamienia(x: number, y: number): TypKamienia {
  const u = hash(Math.round(x), Math.round(y), 4473);
  return u < 0.4 ? 'slupek' : u < 0.7 ? 'glaz' : 'plyta';
}

/** Mały kamień na mapie (px świata, ½ px mapy): ten sam typ i skała co w zbliżeniu, bez napisów. */
export function obrazKamieniaNaMapie(typ: TypKamienia, klimat: string | undefined, seed: number) {
  const S = SKALY[klimat ?? ''] ?? SKALY.umiarkowany;
  const K = S.k.map(hex), M = S.mech.map(hex);
  const W = 14, H = 14, podst = H - 2;
  const p = new Plotno(W, H);
  const w = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let jest = false;
    if (typ === 'slupek') { const t = (x - 6.5) / 4.5; jest = x >= 2 && x <= 11 && y < podst && y >= 2 + (Math.abs(t) > 0.55 ? 2 * (Math.abs(t) - 0.55) / 0.45 : 0); if (y >= podst - 2 && x >= 1 && x <= 12 && y < podst) jest = true; }
    else if (typ === 'glaz') { const dx = (x - 7 - (podst - y) * 0.06) / 5, dy = (y - 7) / 5.5; jest = y < podst && dx * dx + dy * dy * (dy < 0 ? 1.15 : 0.7) <= 1 + (hash(x, y, seed) - 0.5) * 0.15; }
    else { const t = (y - 4) / (podst - 4); jest = y >= 4 && y < podst && x >= Math.round(3 + 2 * (1 - t)) && x <= Math.round(10 - 2 * (1 - t)); if (y >= podst - 2 && y < podst && x >= 1 && x <= 12) jest = true; }
    if (jest) w[y * W + x] = 1;
  }
  const in_ = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && w[y * W + x] === 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (in_(x, y)) {
      let c = K[hash(x, y, seed) > 0.85 ? 3 : 2];
      if (!in_(x - 1, y) || !in_(x, y - 1)) c = K[0];
      else if (!in_(x + 1, y) || !in_(x, y + 1)) c = K[4];
      else if (x < 7) c = K[1];
      p.set(x, y, c);
    } else if (in_(x - 1, y) || in_(x + 1, y) || in_(x, y - 1) || in_(x, y + 1)) p.set(x, y, INK);
  }
  // Mosiądz: obręcz (słupek), płytka (płyta), zębatka-kropka (głaz).
  if (typ === 'slupek') for (let x = 2; x <= 11; x++) { p.set(x, 4, MOSIADZ[1]); p.set(x, 5, MOSIADZ[3]); }
  if (typ === 'plyta') for (let y = 6; y <= 9; y++) for (let x = 4; x <= 9; x++) p.set(x, y, y === 6 ? MOSIADZ[0] : y === 9 || x === 9 ? MOSIADZ[3] : MOSIADZ[2]);
  if (typ === 'glaz') { p.set(7, 3, MOSIADZ[1]); p.set(6, 3, MOSIADZ[2]); p.set(7, 4, MOSIADZ[3]); p.set(8, 3, MOSIADZ[2]); }
  // Wyryte kreski w miejscu napisu.
  for (const yy of typ === 'plyta' ? [7, 8] : [7, 9]) for (let x = 5; x <= 8; x++) if (x !== 7 || yy % 2) p.set(x, yy, typ === 'plyta' ? MOSIADZ[4] : K[4]);
  for (const x of [1, 3, 10, 12]) p.set(x, podst, M[1]);
  p.set(2, podst - 1, M[0]); p.set(11, podst - 1, M[0]);
  const g = glebia(p, w, K, M, 2, seed, typ === 'glaz', podst - 4).p;
  const c = document.createElement('canvas');
  c.width = g.w; c.height = g.h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(g.px.buffer as ArrayBuffer), g.w, g.h), 0, 0);
  return c;
}

// Previews/tests (scripts/tests/kamienie-plansza.mjs).
if (typeof window !== 'undefined') (window as unknown as { __rysujKamien?: typeof rysujKamien }).__rysujKamien = rysujKamien;
