// Zamiast schodów w jaskiniach, norach, tunelach i kanałach (właściciel, 23.12.2026: „kopiec, dziura, cień po dziurze
// z góry – żeby było wiadomo, że tędy się wychodzi”). W górę: osypany kopiec pod dziurą w stropie, plama światła w jej
// kształcie i zwisająca lina. W dół: postrzępiona dziura z ziemnym wałem. Kanał: światło przez kratę i klamry, a w dół właz.
// Czysty rachunek na pikselach (2 px płótna = 1 px mapy), punkt oparcia (ox, oy) = środek na podłodze.
import { rgb, szumW, type KoloryRzutu } from './rzut';

export interface Obraz { w: number; h: number; ox: number; oy: number; px: Uint8ClampedArray<ArrayBuffer> }
const TUSZ = [30, 26, 36];

export function obrazOtworu(co: 'gora' | 'dol', kanal: boolean, K: KoloryRzutu, seed: number): Obraz {
  const w = 84, h = co === 'gora' ? 116 : 64, ox = 42, oy = co === 'gora' ? 84 : 32, px = new Uint8ClampedArray(w * h * 4);
  const L = rgb(K.lico), C = rgb(K.licoCien), P = rgb(K.plyta[2] ?? K.plyta[0]), S = seed % 977;
  const daj = (x: number, y: number, c: ArrayLike<number>, m = 1, a = 1) => {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return;
    const i = (y * w + x) * 4, A = px[i + 3] / 255, n = a + A * (1 - a);
    for (let k = 0; k < 3; k++) px[i + k] = (Math.min(255, c[k] * m) * a + px[i + k] * A * (1 - a)) / n;
    px[i + 3] = n * 255;
  };
  /** Postrzępiona elipsa: 0 w środku … 1 na brzegu. */
  const el = (x: number, y: number, rx: number, ry: number, post = .16) => {
    const a = Math.atan2(y / ry, x / rx), q = 1 + (szumW(Math.cos(a) * 9 + S + 40, Math.sin(a) * 9 + 40, 4) - .5) * 2 * post;
    return Math.hypot(x / rx, y / ry) / q;
  };
  const kamien = (x: number, y: number, r: number) => {
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const d = Math.hypot(a, b * 1.25); if (d > r) continue;
      daj(x + a, y + b, d > r - 1 ? TUSZ : L, d > r - 1 ? 1 : a + b < -r * .3 ? 1.22 : a + b > r * .5 ? .66 : .95);
    }
  };
  if (co === 'dol') {
    const RX = kanal ? 19 : 26, RY = kanal ? 14 : 17;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x - ox, Y = y - oy, d = kanal ? Math.hypot(X / RX, Y / RY) : el(X, Y, RX, RY);
      if (d < 1) {
        // Widać północną ścianę dziury (bliższą górze ekranu), niżej ciemność.
        const gl = (Y + RY * Math.sqrt(Math.max(0, 1 - (X / RX) ** 2))) / RY;
        const m = Math.max(0, 1 - gl * 1.05), wz = kanal ? (Math.floor(gl * 5) + Math.floor((X + 60) / 7)) % 2 ? .9 : 1.05 : .8 + .4 * szumW(X + S, Y * 2, 5);
        daj(x, y, d > .95 ? TUSZ : m > 0 ? [C[0] * m * wz + 8, C[1] * m * wz + 7, C[2] * m * wz + 10] : [6, 5, 9]);
      } else if (kanal ? d < 1.24 : el(X, Y, RX + 9, RY + 8, .24) < 1) {
        // Wał z wykopanej ziemi albo kamienna cembrowina: jaśniejszy od północnego zachodu.
        const sw = 1 + (-X * .6 - Y) / 55, r = kanal ? (Math.floor((Math.atan2(Y / RY, X / RX) + 4) * 3.2) % 2 ? .92 : 1.08) : .84 + .34 * szumW(x + S, y, 4);
        daj(x, y, kanal ? [134, 139, 131] : L, sw * r * (d < 1.08 ? .72 : 1));
      } else if (!kanal && el(X, Y, RX + 11, RY + 10, .24) < 1) daj(x, y, TUSZ, 1, .55);
      else if (kanal && d < 1.3) daj(x, y, TUSZ);
    }
    if (kanal) {
      for (const X of [-5, 4]) for (let y = -13; y < 4; y++) { daj(ox + X, oy + y, [150, 152, 150], 1 - (y + 13) / 22); daj(ox + X + 1, oy + y, TUSZ); }
      for (let y = -11; y < 3; y += 5) for (let x = -4; x < 4; x++) daj(ox + x, oy + y, [170, 172, 168], 1 - (y + 13) / 22);
      // Odsunięta żeliwna pokrywa.
      for (let y = -9; y <= 9; y++) for (let x = -13; x <= 13; x++) { const d = Math.hypot(x / 13, y / 9); if (d <= 1) daj(ox + 28 + x, oy + 17 + y, d > .9 ? TUSZ : [84, 88, 92], d > .72 ? 1.2 : (x + 30) % 5 === 0 || (y + 30) % 4 === 0 ? .7 : 1); }
    } else for (const [x, y, r] of [[-31, 8, 4], [29, -11, 3], [33, 5, 5], [-19, 21, 3], [12, 23, 4], [-27, -14, 3]]) kamien(ox + x, oy + y, r);
    return { w, h, ox, oy, px };
  }
  // --- W górę: plama dnia w kształcie dziury w stropie.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x - ox, Y = y - oy, d = kanal ? Math.hypot(X / 27, Y / 19) : el(X, Y, 34, 22, .2);
    if (d >= 1.08) continue;
    const raster = ((x + y) & 1) === 0, pret = kanal && d < .97 && ((x + 60) % 9 < 3 || (y + 60) % 13 < 2);
    if (pret) continue;
    if (d < 1 || raster) daj(x, y, [255, 244, 206], 1, d < .8 ? .4 : d < 1 ? .27 : .14);
  }
  if (!kanal) {
    // Kopiec: ziemia i kamienie, które spadły ze stropu. Jasny od północnego zachodu, z ciemnym brzegiem.
    const WY = 17, wys = (X: number, Y: number) => { const d = el(X, Y, 23, 13, .2); return d >= 1 ? 0 : WY * (1 - d * d) * (.82 + .36 * szumW(X + 90 + S, Y + 90, 7)); };
    for (let y = oy + 14; y > oy - 40; y--) for (let x = 0; x < w; x++) {
      // Najbliższy widzowi punkt kopca, który rzutuje się na ten piksel.
      for (let z = WY + 3; z > 0; z--) {
        const X = x - ox + .35 * z, Y = y - oy + z, q = wys(X, Y);
        if (q < z || q > z + 2.2) continue;
        const sw = .92 + (wys(X + 2, Y) - wys(X - 2, Y)) * .1 + (wys(X, Y - 2) < wys(X, Y + 2) ? .16 : -.05) + (z / WY) * .24;
        daj(x, y, z > WY * .55 ? P : L, sw * (.88 + .24 * szumW(X + 60, Y * 2 + 60 + S, 3)));
        break;
      }
    }
    const kopia = px.slice();
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4; if (kopia[i + 3] < 250 && [i - 4, i + 4, i - w * 4, i + w * 4].some(j => kopia[j + 3] === 255)) daj(x, y, TUSZ); }
    for (const [x, y, r] of [[-24, 9, 4], [20, 12, 5], [27, 3, 3], [-13, 14, 3], [-28, -3, 3], [8, 3, 3]]) kamien(ox + x, oy + y, r);
    // Lina z węzłami, z dziury w stropie na szczyt kopca (u góry niknie w świetle).
    for (let y = 0; y < oy - 14; y++) {
      const a = Math.min(1, y / 26), x = ox - 6 + Math.sin(y * .07) * 1.6 - (oy - y) * .06, wez = (oy - y) % 17 < 4;
      for (let k = wez ? -2 : -1; k <= (wez ? 3 : 2); k++) daj(x + k, y, k === (wez ? -2 : -1) || k === (wez ? 3 : 2) ? TUSZ : [206, 170, 112], k <= 0 ? 1.1 : (y + k) % 4 < 2 ? .72 : .95, a);
    }
  } else {
    // Żelazne klamry prowadzące do kraty.
    for (let y = 0; y < oy + 3; y++) {
      const a = Math.min(1, y / 26), s = -(oy - y) * .05;
      for (const X of [-9, 7]) { daj(ox + X - 1 + s, y, TUSZ, 1, a); daj(ox + X + s, y, [158, 162, 160], 1.1, a); daj(ox + X + 1 + s, y, [120, 124, 124], 1, a); daj(ox + X + 2 + s, y, TUSZ, 1, a); }
      if ((oy - y + 22) % 11 < 4) for (let x = -7; x < 7; x++) daj(ox + x + s, y, [TUSZ, [190, 194, 190], [128, 132, 132], TUSZ][(oy - y + 22) % 11], 1, a);
    }
  }
  return { w, h, ox, oy, px };
}

/** Snop dnia z dziury w stropie: skośny słup, u góry najjaśniejszy, z miękkim brzegiem (do trybu ADD). */
export function snopSwiatla(): Obraz {
  const w = 96, h = 150, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const u = y / h, sr = 40 + 14 * u, pol = 13 + 19 * u;
    for (let x = 0; x < w; x++) {
      const d = Math.abs(x + .5 - sr) / pol, dol = Math.min(1, (h - y) / 26 + (1 - d) * .5), gora = Math.min(1, y / 40);
      const a = Math.max(0, 1 - d * d) * dol * gora * (.5 + .16 * Math.sin((x - sr) / pol * 9));
      const i = (y * w + x) * 4; px[i] = 255; px[i + 1] = 243; px[i + 2] = 212; px[i + 3] = Math.floor(Math.max(0, a) * 14 + ((x + y) & 1) * .5) / 14 * 200;
    }
  }
  return { w, h, ox: 54, oy: h - 14, px };
}
