// Wygląd podziemi z ulicy: kanał z wodą i ceglaną cembrowiną, ziemne nory i tunele. Rysowane na płótnie lochu
// (LochWnetrze.maluj, 2 px płótna na px mapy). Kryjówka bandytów korzysta z rysunku domów.
import type { Podziemie } from '../balans/wejscia';
import type { PlanLochu } from './plan';

type C = CanvasRenderingContext2D;
interface Kolory { plyta: string[]; spoina: string; wierzch: string; lico: string; licoCien: string; akcent: string }

export const KOLORY_PODZIEMI: Partial<Record<Podziemie, Kolory>> = {
  kanal: { plyta: ['#565c58', '#505653', '#5c625c', '#4b524f'], spoina: '#2a2f2c', wierzch: '#23292b', lico: '#7d6352', licoCien: '#47342e', akcent: '#4f7a58' },
  norka: { plyta: ['#7a5a3a', '#725336', '#83623f', '#6b4d31'], spoina: '#3c2a1c', wierzch: '#3a281b', lico: '#94693f', licoCien: '#5e4027', akcent: '#7f9a4a' },
  tunel: { plyta: ['#8a6a44', '#80613d', '#93724a', '#775937'], spoina: '#4a351f', wierzch: '#403020', lico: '#a87f4e', licoCien: '#6e5032', akcent: '#c09a5a' },
  jama: { plyta: ['#5c5548', '#544d42', '#645c4e', '#4e483c'], spoina: '#29251f', wierzch: '#26231f', lico: '#7a7160', licoCien: '#4e483c', akcent: '#667048' },
};

const TUSZ = '#1e1a24';
const h2 = (x: number, y: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

/** Rynna z wodą środkiem korytarzy: kamienny krawężnik, ciemna woda, smugi nurtu, gdzieniegdzie kładka. */
export function malujWode(x: C, p: PlanLochu, t: number) {
  const w = (a: number, b: number) => a >= 0 && b >= 0 && a < p.w && b < p.h && p.woda![b * p.w + a] === 1 && p.siatka[b * p.w + a] === 1
    && !(Math.abs(a - p.schody.x) <= 1 && Math.abs(b - p.schody.y) <= 2) && !(p.zejscie && Math.abs(a - p.zejscie.x) <= 1 && Math.abs(b - p.zejscie.y) <= 1);
  for (let b = 0; b < p.h; b++) for (let a = 0; a < p.w; a++) {
    if (!w(a, b)) continue;
    const X = a * t, Y = b * t, g = w(a, b - 1), d = w(a, b + 1), l = w(a - 1, b), pr = w(a + 1, b);
    for (let yy = 0; yy < t; yy++) for (let xx = 0; xx < t; xx++) {
      const kr = Math.min(l ? 99 : xx, pr ? 99 : t - 1 - xx, g ? 99 : yy, d ? 99 : t - 1 - yy);
      // Narożniki od środka zakrętu.
      const rog = Math.min(l && g && !w(a - 1, b - 1) ? Math.max(xx, yy) : 99, pr && g && !w(a + 1, b - 1) ? Math.max(t - 1 - xx, yy) : 99,
        l && d && !w(a - 1, b + 1) ? Math.max(xx, t - 1 - yy) : 99, pr && d && !w(a + 1, b + 1) ? Math.max(t - 1 - xx, t - 1 - yy) : 99);
      const m = Math.min(kr, rog), U = X + xx, V = Y + yy;
      if (m < 2) x.fillStyle = (Math.floor(U / 7) + Math.floor(V / 7)) % 3 ? '#7d827b' : '#6a706b';
      else if (m < 3) x.fillStyle = TUSZ;
      else {
        const pion = (g || d) && !(l && pr), fala = Math.sin((pion ? V : U) * .19 + Math.sin((pion ? U : V) * .8) * 2.2);
        x.fillStyle = m < 5 ? '#173a3e' : fala > .86 ? '#6fb0a4' : fala > .45 ? '#2f6a68' : '#235457';
      }
      x.fillRect(U, V, 1, 1);
    }
    // Kładka z desek w poprzek nurtu.
    if (h2(a + p.seed % 97, b) < .07 && ((g && d && !l && !pr) || (l && pr && !g && !d))) {
      for (let i = 0; i < 3; i++) {
        const q = 1 + i * 5;
        x.fillStyle = TUSZ; if (g) x.fillRect(X - 3, Y + q - 1, t + 6, 6); else x.fillRect(X + q - 1, Y - 3, 6, t + 6);
        x.fillStyle = i % 2 ? '#8a6238' : '#9d7343'; if (g) x.fillRect(X - 2, Y + q, t + 4, 4); else x.fillRect(X + q, Y - 2, 4, t + 4);
        x.fillStyle = '#c09258'; if (g) x.fillRect(X - 2, Y + q, t + 4, 1); else x.fillRect(X + q, Y - 2, 1, t + 4);
      }
    }
  }
}

/** Co kilka kratek w ścianie kanału okrągły wylot ze strużką. */
export function wylotKanalu(x: C, X: number, t: number, Y: number, tx: number, ty: number, seed: number) {
  if (h2(tx + seed % 89, ty) > .16 || tx % 2) return;
  const cx = X + t / 2, cy = Y + t - 9;
  for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
    const d = Math.hypot(dx + .5, dy + .5);
    if (d > 7) continue;
    x.fillStyle = d > 6 ? TUSZ : d > 4.4 ? (dx + dy < 0 ? '#9a9f98' : '#5d625e') : '#0b0d10';
    x.fillRect(cx + dx, cy + dy, 1, 1);
  }
  x.fillStyle = '#4f9a90'; x.fillRect(cx - 1, cy + 3, 3, 9);
  x.fillStyle = '#a8dccf'; x.fillRect(cx, cy + 4, 1, 7);
  x.fillStyle = '#235457'; x.fillRect(cx - 5, Y + t + 2, 11, 3);
}

/** Zapasy, gniazda, kopce i korzenie. false = zwykła ozdoba lochu. */
export function ozdobaPodziemia(x: C, co: string, X: number, Y: number, los: number): boolean {
  const px = (k: string, a: number, b: number, w = 1, h = 1) => { x.fillStyle = k; x.fillRect(X + a, Y + b, w, h); };
  switch (co) {
    case 'jablka':
      px('rgba(0,0,0,.3)', 1, 13, 17, 3);
      for (const [a, b] of [[1, 9], [6, 10], [11, 9], [3, 5], [8, 5], [6, 1]]) { px(TUSZ, a - 1, b - 1, 7, 7); px(los < .7 ? '#c8343a' : '#c9a02e', a, b, 5, 5); px('#ff9a78', a + 1, b, 2, 1); px('#5a7a34', a + 2, b - 2, 2, 2); }
      return true;
    case 'gniazdo':
      for (let i = 0; i < 90; i++) { const a = i * 2.4, d = Math.sqrt(i / 90) * 13; px(['#c8a45a', '#a8843e', '#e0c27a', '#7d6030'][i % 4], 8 + Math.cos(a) * d - 2, 8 + Math.sin(a) * d * .62, 4, 1); }
      px('#6e5328', 3, 6, 10, 4); px('#4f3b1e', 4, 7, 8, 2);
      return true;
    case 'kopiec':
      for (let b = 0; b < 12; b++) { const w = 4 + b * 1.5; px(b < 3 ? '#b08a58' : b < 8 ? '#8a6844' : '#64492f', 8 - w / 2 - 1, 3 + b, w + 2, 1); }
      for (const [a, b] of [[0, 14], [14, 13], [5, 5], [10, 9]]) { px(TUSZ, a, b, 4, 3); px('#a07a4c', a, b, 3, 2); }
      return true;
    case 'korzen':
      for (let k = 0; k < 3; k++) { let a = 3 + k * 5; for (let b = -8; b < 8 + k * 2; b++) { px(TUSZ, a + 2, b); px('#7a5838', a, b, 2, 1); if ((b * 7 + k * 3) % 5 === 0) a += k % 2 ? 1 : -1; } }
      return true;
  }
  return false;
}

/**
 * Bryła w rzucie budynków (pochylona słabiej niż ściany, bo małe rzeczy wyglądałyby na przewrócone): przód (południe), ciemniejszy bok (wschód) i wierzch. (X, Y) = lewy dolny róg przodu,
 * w × gl × h px płótna. `kol` daje kolor punktu: sciana p/b/g, u = od lewej (bok: w głąb), z = wysokość.
 */
function bryla(x: C, X: number, Y: number, w: number, gl: number, h: number, kol: (sciana: 'p' | 'b' | 'g', u: number, z: number) => string) {
  for (const tusz of [true, false]) for (let d = gl; d >= 0; d--) for (let z = 0; z <= h; z++) {
    const xx = X - Math.round(.15 * z), yy = Y - d - z;
    if (tusz) { x.fillStyle = TUSZ; x.fillRect(xx - 1, yy - 1, w + 2, 3); continue; }
    if (z === h) for (let u = 0; u < w; u++) { x.fillStyle = kol('g', u, d); x.fillRect(xx + u, yy, 1, 1); }
    else if (d === 0) for (let u = 0; u < w; u++) { x.fillStyle = kol('p', u, z); x.fillRect(xx + u, yy, 1, 1); }
    else { x.fillStyle = kol('b', d, z); x.fillRect(xx + w - 1, yy, 1, 1); }
  }
}
const cienPod = (x: C, X: number, Y: number, w: number, gl: number) => { x.fillStyle = 'rgba(10,8,14,.34)'; for (let i = 1; i <= 5; i++) x.fillRect(X + i, Y - gl + Math.ceil(i / 2), w + 1, gl + 1); };

/** Skrzynie, beczki, stoły, regały, trumny i wózki jako bryły. false = coś innego. */
export function meblePodziemia(x: C, co: string, X: number, Y: number, los: number): boolean {
  switch (co) {
    case 'skrzynka': case 'lup': {
      const lup = co === 'lup';
      cienPod(x, X + 2, Y + 13, 13, 8);
      bryla(x, X + 2, Y + 13, 13, 8, 9, (s, u, z) => s === 'g' ? (lup && (u === 6 || z === 4) ? '#e0b050' : z % 3 === 0 ? '#a87238' : '#c8924e')
        : s === 'b' ? (z === 0 || z === 8 ? '#4a2e18' : '#6b4522')
          : lup && u > 4 && u < 8 && z > 3 ? (z === 5 && u === 6 ? '#1e1a24' : '#e0b050') : u === 0 || u === 12 || z === 0 || z === 8 ? '#7d5228' : z === 4 ? '#6b4522' : '#9b6a38');
      return true;
    }
    case 'beczka': {
      // Walec z klepek: brzuch szerszy w środku, żelazne obręcze, okrągłe wieko.
      const cx = X + 8, by = Y + 11, h = 14;
      cienPod(x, X + 3, Y + 13, 9, 5);
      for (const tusz of [true, false]) for (let z = 0; z <= h; z++) {
        const R = 5 + (z > 2 && z < h - 2 ? 1 : 0), sx = cx - Math.round(.1 * z);
        for (let u = -R; u <= R; u++) {
          const luk = Math.round(Math.sqrt(1 - (u / (R + .5)) ** 2) * 3), yy = by - z + luk;
          if (tusz) { x.fillStyle = TUSZ; x.fillRect(sx + u - 1, yy - 1, 3, 3); continue; }
          x.fillStyle = z === 3 || z === h - 3 ? (u < -1 ? '#a0a0aa' : u > 3 ? '#4a4a54' : '#74747e') : u > 3 ? '#5e3c1c' : u < -3 ? '#8a5a2e' : u < 0 ? '#bb8244' : u % 3 === 0 ? '#80542a' : '#9a6836';
          x.fillRect(sx + u, yy, 1, 1);
        }
        if (z === h) for (let v = -3; v <= 3; v++) for (let u = -5; u <= 5; u++) {
          const d = Math.hypot(u / 5.5, v / 3.5); if (d > 1) continue;
          x.fillStyle = tusz ? TUSZ : d > .8 ? '#c08a4a' : u % 3 === 0 ? '#6b4522' : '#8a5a2e'; x.fillRect(sx + u, by - z + v - (tusz ? 1 : 0), 1, 1);
        }
      }
      return true;
    }
    case 'stol':
      cienPod(x, X, Y + 13, 16, 9);
      bryla(x, X, Y + 13, 16, 9, 7, (s, u, z) => s === 'g' ? (los < .4 && u > 3 && u < 7 && z > 3 && z < 6 ? '#e2dac8' : los < .4 && u > 9 && u < 12 && z > 4 && z < 7 ? '#c8923e' : z % 3 === 0 ? '#8a6440' : '#a88058')
        : z > 4 ? (s === 'b' ? '#5a3f28' : '#8a6440') : s === 'p' && (u < 3 || u > 12) ? '#7a5636' : s === 'b' && u < 3 ? '#4a3220' : '#17121a');
      return true;
    case 'regal':
      cienPod(x, X, Y + 9, 16, 4);
      bryla(x, X, Y + 9, 16, 4, 22, (s, u, z) => {
        if (s === 'g') return '#a07a50';
        if (s === 'b') return '#4a3220';
        if (u === 0 || u === 15 || z % 7 === 0) return z % 7 === 0 ? '#9a7048' : '#7a5636';
        const p = Math.floor(z / 7), w = z % 7, k = Math.floor((u - 1) / 4), q = h2(k + p * 5, Math.floor(los * 999));
        return q > .25 && (u - 1) % 4 < 3 && w <= 2 + q * 3 ? ['#9fc0c8', '#b8862e', '#a05a30', '#7f9a5a', '#c8c0b0'][Math.floor(q * 97) % 5] : '#241813';
      });
      return true;
    case 'trumna':
      cienPod(x, X + 2, Y + 13, 28, 8);
      bryla(x, X + 2, Y + 13, 28, 8, 6, (s, u, z) => s === 'g' ? ((z === 4 && u > 6 && u < 22) || (u === 17 && z > 1 && z < 7) ? '#b9b5a8' : z === 0 || z === 8 || u === 0 || u === 27 ? '#5e3a20' : '#7e5230')
        : s === 'b' ? '#3e2614' : z === 5 ? '#74492a' : u % 9 === 4 && z === 3 ? '#d4af37' : '#5e3a20');
      return true;
    case 'wozek':
      // Wózek kopalniany na kawałku szyn, z rudą albo węglem.
      x.fillStyle = '#5a3a20'; for (let i = 0; i < 5; i++) x.fillRect(X - 3 + i * 6, Y + 6, 2, 10);
      x.fillStyle = '#8a8178'; x.fillRect(X - 5, Y + 7, 30, 1); x.fillRect(X - 5, Y + 14, 30, 1);
      bryla(x, X + 2, Y + 11, 16, 8, 9, (s, u, z) => s === 'g' ? (u < 1 || u > 14 || z < 1 || z > 7 ? '#8a8e96' : h2(u >> 1, z >> 1) < .4 ? (los < .5 ? '#e09a5a' : '#6a6a7c') : los < .5 ? '#a85c32' : '#2c2a30')
        : s === 'b' ? '#3a3d44' : z === 5 ? '#474a52' : z === 8 ? '#8a8e96' : u % 5 === 2 && z === 2 ? '#a8acb4' : '#62666e');
      for (const a of [3, 13]) { x.fillStyle = TUSZ; x.fillRect(X + a, Y + 10, 5, 5); x.fillStyle = '#9aa0a8'; x.fillRect(X + a + 1, Y + 11, 3, 3); x.fillStyle = TUSZ; x.fillRect(X + a + 2, Y + 12, 1, 1); }
      return true;
  }
  return false;
}
