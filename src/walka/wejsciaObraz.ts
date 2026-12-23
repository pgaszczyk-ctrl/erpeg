// Wejścia do podziemi rysowane kodem w pikselach świata (½ px mapy): krata kanału, chochlicza norka, wyrwa kopaczy,
// wilcza jama, drzwi kryjówki w ścianie budynku i klapa piwnicy. Światło z północnego zachodu, obrys tuszem.
import type Phaser from 'phaser';
import { rng } from '../rng';
import type { TypWejscia } from '../balans/wejscia';

const TUSZ = '#1e1a24';
type C = CanvasRenderingContext2D;
const px = (c: C, k: string, x: number, y: number, w = 1, h = 1) => { c.fillStyle = k; c.fillRect(Math.round(x), Math.round(y), w, h); };
const mix = (a: string, b: string, u: number) => {
  const f = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map(i => Math.round(f(a, i) + (f(b, i) - f(a, i)) * Math.max(0, Math.min(1, u))).toString(16).padStart(2, '0')).join('');
};

/** Elipsa piksel po pikselu; `f(u, x, y)` daje kolor (u = 0 w środku … 1 na brzegu), null = pusto. */
function elipsa(c: C, cx: number, cy: number, rx: number, ry: number, f: (u: number, x: number, y: number) => string | null, brzeg: (a: number) => number = () => 1) {
  for (let y = Math.floor(cy - ry * 1.3); y <= cy + ry * 1.3; y++) for (let x = Math.floor(cx - rx * 1.3); x <= cx + rx * 1.3; x++) {
    const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, u = Math.hypot(dx, dy) / brzeg(Math.atan2(dy, dx));
    if (u > 1) continue;
    const k = f(u, x, y);
    if (k) px(c, k, x, y);
  }
}
/** Obrys 1 px dookoła wszystkiego, co narysowane. */
function obrys(c: C, w: number, h: number) {
  const im = c.getImageData(0, 0, w, h), a = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && im.data[(y * w + x) * 4 + 3] > 120;
  const out: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) out.push([x, y]);
  for (const [x, y] of out) px(c, TUSZ, x, y);
}
const falisty = (r: () => number, sila: number) => { const a = r() * 6, b = r() * 6; return (t: number) => 1 + Math.sin(t * 3 + a) * sila + Math.sin(t * 7 + b) * sila * .6; };

const ZIEMIA = ['#8a6844', '#75563a', '#5e432d', '#483322'];
function grudki(c: C, r: () => number, cx: number, cy: number, rx: number, ry: number, ile: number, pal = ZIEMIA) {
  for (let i = 0; i < ile; i++) {
    const a = r() * 6.28, d = .8 + r() * .45, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, w = 2 + Math.floor(r() * 3);
    px(c, TUSZ, x, y + 1, w + 1, 2); px(c, pal[1 + Math.floor(r() * 3)], x, y, w, 2); px(c, pal[0], x, y, w - 1, 1);
  }
}

function krata(c: C, otwarta: boolean) {
  const cx = 24, cy = 30, R = 14;
  // Kamienny pierścień w bruku.
  elipsa(c, cx, cy, R + 3, R + 2, (u, x, y) => u < .8 ? null : mix('#8d8a84', '#55534f', (x - cx + y - cy) / 40 + .5));
  for (let i = 0; i < 10; i++) { const a = i * .628; px(c, '#3c3a3c', cx + Math.cos(a) * (R + 1), cy + Math.sin(a) * (R + 1), 2, 2); }
  const pokrywa = (ox: number, oy: number, k: number) => {
    elipsa(c, ox, oy, R - 1, (R - 1) * k, (u, x, y) => {
      if (u > .84) return x - ox + y - oy < 0 ? '#d0a052' : '#8a6528';
      const pret = Math.abs(((x - ox + 40) % 5) - 2) < 1.2, belka = Math.abs(y - oy) < 1.4;
      return belka || pret ? (x - ox + y - oy < 0 ? '#7b828a' : '#565c64') : otwarta ? '#2a2c33' : '#14131a';
    });
  };
  if (!otwarta) { pokrywa(cx, cy, 1); for (const [x, y] of [[cx - 9, cy - 9], [cx + 8, cy - 9], [cx - 9, cy + 8], [cx + 8, cy + 8]]) px(c, '#ffe0a0', x, y, 2, 2); return; }
  // Studnia: ceglana cembrowina, drabinka, na dnie odblask wody.
  elipsa(c, cx, cy, R - 1, R - 1, (u, x, y) => {
    if (y - cy < -3 && u > .5) return (Math.floor(y / 3) + Math.floor((x + (Math.floor(y / 3) % 2) * 3) / 6)) % 2 ? '#6b4636' : '#54362b';
    return u > .8 ? '#241f2a' : y - cy > 4 && (x + y) % 7 === 0 ? '#2f6a68' : '#0d0c12';
  });
  for (const x of [cx - 4, cx + 3]) px(c, '#8d97a0', x, cy - R + 2, 1, R + 4);
  for (let y = cy - R + 4; y < cy + 6; y += 4) px(c, '#8d97a0', cx - 4, y, 8, 1);
  // Pokrywa odsunięta na bok.
  px(c, 'rgba(20,16,24,.45)', cx + 7, cy - 17, 22, 5);
  pokrywa(cx + 17, cy - 18, .72);
}

function kopiecZDziura(c: C, r: () => number, o: { cx: number; dol: number; rx: number; h: number; dx: number; dh: number; pal: string[]; trawa: boolean }) {
  const { cx, dol, rx, h } = o, f = falisty(r, .05);
  elipsa(c, cx, dol - h * .42, rx, h * .62, (u, x, y) => {
    const s = (x - cx) / rx * .6 + (y - dol + h * .5) / h * .8 + (r() - .5) * .3;
    return o.pal[s < -.35 ? 0 : s < .1 ? 1 : s < .5 ? 2 : 3];
  }, f);
  if (o.trawa) for (let i = 0; i < rx * 1.5; i++) { const x = cx + (r() * 2 - 1) * rx * .8, y = dol - h * (.92 - ((x - cx) / rx) ** 2 * .55) + r() * 5; px(c, r() < .5 ? '#6f8f45' : '#4f6e36', x, y, 1, 2 + r() * 3); }
  // Otwór: łuk zwrócony do patrzącego, ciemność schodzi w głąb.
  elipsa(c, cx, dol - o.dh * .42, o.dx, o.dh * .62, (u, _x, y) => y > dol + 1 ? null : u > .86 ? '#2e2018' : u > .62 ? '#1a1218' : '#0b090e');
}

function norka(c: C) {
  const r = rng(11);
  kopiecZDziura(c, r, { cx: 26, dol: 40, rx: 23, h: 32, dx: 11, dh: 21, pal: ZIEMIA, trawa: true });
  // Krzywa framuga z desek i mosiężny dzwonek – chochliki mieszkają tu na stałe.
  px(c, TUSZ, 13, 20, 4, 21); px(c, '#9b6a38', 14, 20, 2, 20); px(c, TUSZ, 36, 21, 4, 20); px(c, '#7a5030', 37, 21, 2, 19);
  px(c, TUSZ, 11, 16, 31, 5); px(c, '#b07c44', 12, 17, 29, 2); px(c, '#7a5030', 12, 19, 29, 1);
  px(c, TUSZ, 24, 20, 5, 5); px(c, '#e0b050', 25, 20, 3, 4); px(c, '#fff0b0', 25, 20, 1, 2);
  // Ogryzki i jabłka przy progu.
  for (const [x, y] of [[8, 40], [43, 41], [39, 44]]) { px(c, TUSZ, x - 1, y - 1, 6, 6); px(c, '#c8343a', x, y, 4, 4); px(c, '#ff8a6a', x, y, 2, 1); px(c, '#5a3a22', x + 2, y - 2, 1, 2); }
  grudki(c, r, 26, 41, 19, 4, 9);
}

function tunel(c: C) {
  const r = rng(23), cx = 30, cy = 27, pal = ['#a07a4c', '#84623c', '#694b2e', '#4d3623'];
  elipsa(c, cx, cy, 25, 18, (u, x, y) => u < .55 ? null : pal[Math.max(0, Math.min(3, Math.floor(1.7 + (x - cx) / 26 + (y - cy) / 18 + (r() - .5) * 1.4)))], falisty(r, .08));
  elipsa(c, cx, cy + 1, 16, 11, (u, _x, y) => u > .85 ? '#3a281c' : y < cy - 3 && u > .55 ? '#573d28' : u > .6 ? '#1c1318' : '#09080c', falisty(r, .06));
  // Ślady pazurów na brzegu i podparta deska.
  for (const [x, y] of [[13, 17], [42, 16], [45, 35]]) for (let i = 0; i < 3; i++) px(c, '#2e2018', x + i * 3, y + i % 2, 1, 5);
  for (let i = 0; i < 20; i++) { px(c, TUSZ, 16 + i, 37 - i * .5, 2, 4); px(c, i % 6 ? '#a8763e' : '#7a5030', 16 + i, 38 - i * .5, 1, 2); }
  grudki(c, r, cx, cy, 24, 18, 26, pal);
}

function jama(c: C) {
  const r = rng(37);
  kopiecZDziura(c, r, { cx: 32, dol: 43, rx: 28, h: 34, dx: 15, dh: 21, pal: ['#76705f', '#5f5a4c', '#4a463c', '#38352f'], trawa: true });
  // Głazy nad wejściem i korzenie zwisające do środka.
  for (const [x, y, w, h] of [[8, 20, 13, 11], [21, 12, 17, 9], [40, 17, 14, 12]]) {
    px(c, TUSZ, x - 1, y - 1, w + 2, h + 2); px(c, '#8f8d86', x, y, w, h); px(c, '#b5b2a8', x, y, w - 3, 2); px(c, '#63615c', x + 2, y + h - 3, w - 2, 3); px(c, '#6f8250', x + 2, y, 4, 2);
  }
  for (let i = 0; i < 5; i++) { let x = 21 + i * 5; for (let y = 22; y < 28 + r() * 7; y++) { px(c, '#7a5838', x, y); if (r() < .3) x += r() < .5 ? 1 : -1; } }
  // Kości przy progu.
  for (const [x, y] of [[8, 43], [44, 45], [50, 41]]) { px(c, TUSZ, x - 1, y - 1, 10, 4); px(c, '#e6dfca', x, y, 8, 2); px(c, '#e6dfca', x - 1, y - 1, 2, 1); px(c, '#e6dfca', x + 7, y + 1, 2, 2); }
  grudki(c, r, 32, 44, 24, 4, 8, ['#76705f', '#5f5a4c', '#4a463c', '#38352f']);
}

function klapa(c: C, otwarta: boolean) {
  px(c, '#8d8a84', 6, 10, 44, 30); px(c, '#b3afa6', 6, 10, 44, 2); px(c, '#5d5b57', 6, 37, 44, 3); px(c, '#5d5b57', 47, 10, 3, 30);
  const deski = (x: number, w: number) => { px(c, TUSZ, x, 13, w, 23); for (let i = 1; i < w - 1; i++) px(c, i % 5 === 0 ? '#5a3a22' : '#93653a', x + i, 14, 1, 21); px(c, '#4a4e56', x + 1, 17, w - 2, 2); px(c, '#4a4e56', x + 1, 30, w - 2, 2); px(c, '#d0a052', x + 2, 17, 2, 2); };
  if (!otwarta) { deski(9, 19); deski(28, 19); px(c, '#d0a052', 26, 23, 5, 3); return; }
  px(c, TUSZ, 12, 13, 32, 23);
  for (let i = 0; i < 6; i++) { px(c, mix('#a09a90', '#2a262c', i / 5), 13, 32 - i * 3, 30, 2); }
  px(c, 'rgba(255,190,90,.35)', 13, 14, 30, 5);
  deski(1, 11); deski(44, 11);
}

/** Drzwi w ścianie: `s` = o ile px opada ściana na każdy px w prawo; ściany lekko pochylone jak w generatorze. */
function drzwi(c: C, otwarte: boolean, s: number, H: number) {
  const ox = 26, dol = 48, W = Math.round(H * .56), G = H - 8;
  for (let x = -2; x < W + 2; x++) for (let h = 0; h < H + 3; h++) {
    const X = ox - W / 2 + x - Math.round(h * .35), Y = dol + Math.round((x - W / 2) * s) - h;
    const rama = x < 0 || x >= W || h >= H;
    let k = rama ? (x < 0 || h > H ? '#a8763e' : '#6b4424') : '#120e14';
    if (!rama && otwarte) k = h < 3 ? '#e8a850' : x > W - 4 ? '#9a5a28' : mix('#c47a34', '#2a1a18', h / H + Math.abs(x - W / 2) / 30);
    if (!rama && !otwarte) k = h === 4 || h === G ? '#43474f' : x % 5 === 0 ? '#4a2f1c' : '#7b5030';
    if (!otwarte && x === W - 4 && h > H * .42 && h < H * .42 + 4) k = '#e0b050';
    if (!rama && h > G + 1 && !otwarte && x > W * .3 && x < W * .7) k = '#ffc15a';
    px(c, k, X, Y);
  }
  // Otwarte skrzydło wystaje przed ścianę.
  if (otwarte) for (let x = 0; x < 7; x++) for (let h = 0; h < H; h++) px(c, h === 4 || h === G ? '#565b64' : x % 4 === 0 ? '#5a3a22' : '#93653a', ox - W / 2 - x * .8 - h * .35, dol + Math.round(-W / 2 * s + x * .75) - h);
}

/** Rozmiar płótna i punkt, w którym obraz stoi na wejściu. */
const RAMA: Record<TypWejscia, { w: number; h: number; ox: number; oy: number; naZiemi: boolean }> = {
  krata: { w: 58, h: 48, ox: 24, oy: 30, naZiemi: true }, norka: { w: 54, h: 48, ox: 26, oy: 40, naZiemi: false },
  tunel: { w: 62, h: 50, ox: 30, oy: 27, naZiemi: true }, jama: { w: 66, h: 50, ox: 32, oy: 43, naZiemi: false },
  klapa: { w: 56, h: 42, ox: 28, oy: 25, naZiemi: true }, drzwi: { w: 46, h: 66, ox: 26, oy: 48, naZiemi: false },
};

export function teksturaWejscia(scena: Phaser.Scene, typ: TypWejscia, otwarte: boolean, spadek = 0, wys = 24) {
  const s = Math.round(Math.max(-1, Math.min(1, spadek)) * 8) / 8, R = RAMA[typ];
  const stan = typ === 'krata' || typ === 'klapa' || typ === 'drzwi' ? (otwarte ? 'o' : 'z') : 'o';
  const klucz = `wejscie-${typ}-${stan}${typ === 'drzwi' ? s + '|' + wys : ''}`;
  if (!scena.textures.exists(klucz)) {
    const el = document.createElement('canvas');
    el.width = R.w; el.height = R.h;
    const c = el.getContext('2d', { willReadFrequently: true })!;
    if (typ === 'krata') krata(c, otwarte); else if (typ === 'norka') norka(c); else if (typ === 'tunel') tunel(c);
    else if (typ === 'jama') jama(c); else if (typ === 'klapa') klapa(c, otwarte); else drzwi(c, otwarte, s, wys);
    obrys(c, R.w, R.h);
    scena.textures.addCanvas(klucz, el)?.setFilter(1 /* NEAREST */);
  }
  return { klucz, ox: R.ox / R.w, oy: R.oy / R.h, naZiemi: R.naZiemi };
}
