// Wygląd podziemi z ulicy: kanał z wodą i ceglaną cembrowiną, ziemne nory i tunele. Rysowane na płótnie lochu
// (LochWnetrze.maluj, 2 px płótna na px mapy). Kryjówka bandytów korzysta z rysunku domów.
import type { Podziemie } from '../balans/wejscia';
import type { PlanLochu } from './plan';

type C = CanvasRenderingContext2D;
interface Kolory { plyta: string[]; spoina: string; wierzch: string; lico: string; licoCien: string; akcent: string }

export const KOLORY_PODZIEMI: Partial<Record<Podziemie, Kolory>> = {
  kanal: { plyta: ['#565c58', '#505653', '#5c625c', '#4b524f'], spoina: '#2c3331', wierzch: '#1b2022', lico: '#6b5546', licoCien: '#45362e', akcent: '#4f7a58' },
  norka: { plyta: ['#7a5a3a', '#725336', '#83623f', '#6b4d31'], spoina: '#3c2a1c', wierzch: '#2b1d14', lico: '#8a6442', licoCien: '#553a26', akcent: '#7f9a4a' },
  tunel: { plyta: ['#8a6a44', '#80613d', '#93724a', '#775937'], spoina: '#4a351f', wierzch: '#33241a', lico: '#a07a4c', licoCien: '#634629', akcent: '#c09a5a' },
  jama: { plyta: ['#544d42', '#4c463c', '#5b5447', '#474136'], spoina: '#29251f', wierzch: '#1d1a18', lico: '#6b6354', licoCien: '#3e392f', akcent: '#667048' },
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

/** Lico kanału: ceglany wzór już jest; tu mosiężna rura, a co kilka kratek okrągły wylot ze strużką. */
export function scianaKanalu(x: C, X: number, yL: number, t: number, hL: number, Y: number, tx: number, ty: number, seed: number) {
  if (hL < t) return;
  x.fillStyle = TUSZ; x.fillRect(X, yL + 2, t, 5);
  x.fillStyle = '#a8762e'; x.fillRect(X, yL + 3, t, 3);
  x.fillStyle = '#e4b860'; x.fillRect(X, yL + 3, t, 1);
  if (tx % 5 === 0) { x.fillStyle = TUSZ; x.fillRect(X + 5, yL + 1, 5, 7); x.fillStyle = '#c8923e'; x.fillRect(X + 6, yL + 2, 3, 5); }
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
    case 'lup':
      px(TUSZ, 0, 3, 17, 13); px('#9b6a38', 1, 4, 15, 11); px('#c8924e', 1, 4, 15, 2); px('#5a3a22', 1, 9, 15, 1);
      px('#e0b050', 7, 8, 3, 4); px('#fff0b0', 7, 8, 1, 1); px('#d8d8dc', 3, 1, 5, 3); px('#e0b050', 10, 1, 4, 3);
      return true;
  }
  return false;
}
