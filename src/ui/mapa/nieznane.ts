import type { Paleta } from './paleta';

// The unknown on the map screen (owner, 23 Dec 2026: „szarość z jakimiś kreskami, goglami, fragmentami starych map –
// filler w klimacie, ale nic nieznaczący”): a grey sheet with faint ink drawings, the same tile over and over, fixed to
// the map. What the hero knows shows through a hole of its own shape with a smooth inked edge.

const KAFEL = 620; // CSS px

/** Repeatable „random” numbers, so the drawing is the same every time. */
const los = (ziarno: number) => () => {
  ziarno = (ziarno + 0x6d2b79f5) | 0;
  let t = Math.imul(ziarno ^ (ziarno >>> 15), 1 | ziarno);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type G = CanvasRenderingContext2D;
const kolo = (g: G, x: number, y: number, r: number) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); };
const lamana = (g: G, p: number[]) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };

const RYSUNKI: Record<string, (g: G, r: () => number) => void> = {
  gogle(g) {
    for (const s of [-1, 1]) {
      kolo(g, s * 27, 0, 22); kolo(g, s * 27, 0, 17);
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2; kolo(g, s * 27 + Math.cos(a) * 19.5, Math.sin(a) * 19.5, 0.8); }
      lamana(g, [s * 27 - 9, 3, s * 27 + 2, -10]);
      lamana(g, [s * 27 - 3, 6, s * 27 + 8, -7]);
      g.moveTo(s * 48, -8); g.quadraticCurveTo(s * 66, -14, s * 80, -4);
      g.moveTo(s * 48, 8); g.quadraticCurveTo(s * 66, 4, s * 78, 10);
    }
    g.moveTo(-6, -4); g.quadraticCurveTo(0, -10, 6, -4);
    g.moveTo(-6, 3); g.quadraticCurveTo(0, -3, 6, 3);
  },
  zebatka(g) {
    const n = 12, a = Math.PI / n;
    for (let i = 0; i <= n * 2; i++) {
      const r = i % 2 ? 26 : 33, k = i * a;
      if (i) g.lineTo(Math.cos(k - a * 0.3) * r, Math.sin(k - a * 0.3) * r); else g.moveTo(Math.cos(-a * 0.3) * r, Math.sin(-a * 0.3) * r);
      if (i < n * 2) g.lineTo(Math.cos(k + a * 0.3) * r, Math.sin(k + a * 0.3) * r);
    }
    kolo(g, 0, 0, 18); kolo(g, 0, 0, 6);
    for (let i = 0; i < 5; i++) { const k = (i * Math.PI * 2) / 5; lamana(g, [Math.cos(k) * 6, Math.sin(k) * 6, Math.cos(k) * 18, Math.sin(k) * 18]); }
  },
  roza(g) {
    kolo(g, 0, 0, 34); kolo(g, 0, 0, 30);
    for (let i = 0; i < 8; i++) {
      const k = (i * Math.PI) / 4, d = i % 2 ? 24 : 46, b = 7;
      lamana(g, [Math.cos(k - Math.PI / 8) * b, Math.sin(k - Math.PI / 8) * b, Math.cos(k) * d, Math.sin(k) * d, Math.cos(k + Math.PI / 8) * b, Math.sin(k + Math.PI / 8) * b]);
      lamana(g, [0, 0, Math.cos(k) * d, Math.sin(k) * d]);
    }
  },
  /** A torn scrap of an old map: a grid, a coast with its hachures, a river. */
  skrawek(g, r) {
    const b: number[] = [];
    for (let i = 0; i < 28; i++) { const k = (i * Math.PI) / 14, c = Math.cos(k), s = Math.sin(k), d = 1 / Math.max(Math.abs(c) / 66, Math.abs(s) / 46); b.push(c * (d - 5 * r()), s * (d - 5 * r())); }
    lamana(g, [...b, b[0], b[1]]);
    for (const x of [-40, -14, 12, 38]) lamana(g, [x, -39, x + 2, 39]);
    for (const y of [-24, 0, 24]) lamana(g, [-58, y, 58, y + 2]);
    g.moveTo(-58, 14); g.bezierCurveTo(-34, -4, -28, 30, -6, 16); g.bezierCurveTo(14, 4, 20, 34, 58, 18);
    for (let x = -50; x < 56; x += 7) lamana(g, [x, 23 + 5 * Math.sin(x / 11), x + 5, 29 + 5 * Math.sin(x / 11)]);
    g.moveTo(-20, -38); g.bezierCurveTo(-8, -20, 10, -22, 4, 12);
  },
  gory(g) {
    for (const [x, h] of [[-44, 24], [-18, 38], [14, 30], [42, 20]]) {
      lamana(g, [x - h * 0.7, 14, x, 14 - h, x + h * 0.7, 14]);
      for (let i = 1; i < 5; i++) lamana(g, [x + h * 0.14 * i, 14 - h + h * 0.2 * i, x + h * 0.14 * i - 3, 14 - h * 0.12]);
    }
  },
  warstwice(g, r) {
    const f = [r() * 6, r() * 6];
    for (let q = 14; q <= 62; q += 12) {
      for (let i = 0; i <= 40; i++) { const k = (i * Math.PI) / 20, d = q * (1 + 0.16 * Math.sin(2 * k + f[0]) + 0.1 * Math.sin(3 * k + f[1])); g[i ? 'lineTo' : 'moveTo'](Math.cos(k) * d * 1.3, Math.sin(k) * d * 0.8); }
    }
  },
  sterowiec(g) {
    g.moveTo(-52, 0); g.bezierCurveTo(-40, -28, 30, -28, 50, 0); g.bezierCurveTo(30, 26, -40, 26, -52, 0);
    g.moveTo(-50, 0); g.quadraticCurveTo(0, -12, 50, 0); g.moveTo(-50, 0); g.quadraticCurveTo(0, 12, 50, 0);
    lamana(g, [-44, -8, -62, -20, -60, 0, -62, 20, -44, 8]);
    lamana(g, [-18, 19, -14, 32, 16, 32, 20, 18]); lamana(g, [-12, 26, 18, 26]);
  },
  fale(g) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 26 - 52 + (j % 2) * 13, y = j * 13 - 20; g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 7, x + 11, y); g.quadraticCurveTo(x + 15, y + 5, x + 20, y); }
  },
  miarka(g) {
    g.rect(-60, -5, 120, 10);
    for (let i = -5; i <= 5; i++) lamana(g, [i * 11, -5, i * 11, i % 5 ? 0 : 9]);
  },
  kreski(g, r) { for (let i = 0; i < 16; i++) { const x = i * 7 - 56, d = 14 + r() * 18; lamana(g, [x, d / 2, x + d * 0.7, -d / 2]); } },
};
/** What, where (CSS px), how much turned, how big: scattered by hand so that nothing touches. */
const UKLAD: [string, number, number, number, number][] = [
  ['skrawek', 95, 85, -0.18, 1.15], ['gogle', 300, 66, 0.12, 1], ['kreski', 445, 42, 0, 1], ['roza', 545, 105, 0.2, 1.05],
  ['zebatka', 215, 160, 0, 0.8], ['warstwice', 385, 185, 0.4, 1.05], ['fale', 80, 235, 0.05, 1], ['sterowiec', 235, 285, -0.12, 1],
  ['skrawek', 520, 285, 0.22, 1], ['zebatka', 385, 330, 0, 1.1], ['zebatka', 430, 372, 0.13, 0.62], ['gory', 85, 365, 0, 1.1], ['roza', 225, 425, -0.35, 0.8],
  ['miarka', 340, 455, -0.3, 0.9], ['gogle', 530, 440, -0.25, 0.85], ['kreski', 85, 465, 0.2, 1], ['warstwice', 125, 555, -0.2, 0.85], ['gory', 300, 555, 0, 0.9], ['fale', 440, 550, -0.1, 0.9], ['zebatka', 558, 560, 0, 0.85],
];

let kafel: { klucz: string; c: HTMLCanvasElement } | null = null;
function tlo(p: Paleta, dpr: number) {
  const klucz = `${p.mgla}|${dpr}`;
  if (kafel?.klucz === klucz) return kafel.c;
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = Math.round(KAFEL * dpr);
  g.fillStyle = p.mgla;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = p.mglaKreska;
  g.lineJoin = g.lineCap = 'round';
  UKLAD.forEach(([co, x, y, obrot, skala], i) => {
    g.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
    g.rotate(obrot);
    g.scale(skala, skala);
    g.lineWidth = 1.5 / skala;
    g.beginPath();
    RYSUNKI[co](g, los(i + 1));
    g.stroke();
  });
  kafel = { klucz, c };
  return c;
}

const plotna = [0, 1, 2].map(() => null as HTMLCanvasElement | null);
function plotno(i: number, w: number, h: number) {
  const c = (plotna[i] ??= document.createElement('canvas'));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return c;
}

/** Three box blurs of one row or column at a time ≈ a soft round brush. */
function rozmyj(v: Float32Array, n: number, m: number, r: number) {
  const linia = new Float32Array(Math.max(n, m));
  const przejdz = (start: number, krok: number, ile: number) => {
    let suma = 0;
    for (let i = -r; i <= r; i++) suma += v[start + Math.max(0, Math.min(ile - 1, i)) * krok];
    for (let i = 0; i < ile; i++) {
      linia[i] = suma / (2 * r + 1);
      suma += v[start + Math.min(ile - 1, i + r + 1) * krok] - v[start + Math.max(0, i - r) * krok];
    }
    for (let i = 0; i < ile; i++) v[start + i * krok] = linia[i];
  };
  for (let k = 0; k < 2; k++) {
    for (let j = 0; j < m; j++) przejdz(j * n, 1, n);
    for (let i = 0; i < n; i++) przejdz(i, n, m);
  }
}

const KROK = 2; // CSS px per sample of the shape

/**
 * Lays the grey sheet over the view. `znane` says how known each sample is (1 = known), n × m samples of KROK CSS px;
 * `fx`, `fy` = where the map's own zero lies, canvas px (the drawings move with the ground).
 */
function poloz(ctx: G, W: number, H: number, dpr: number, p: Paleta, znane: Float32Array, n: number, m: number, fx: number, fy: number) {
  rozmyj(znane, n, m, 2);
  const maska = plotno(0, n, m), rant = plotno(1, n, m), arkusz = plotno(2, W, H);
  const mc = maska.getContext('2d')!, rc = rant.getContext('2d')!;
  const a = mc.createImageData(n, m), b = rc.createImageData(n, m);
  for (let i = 0; i < n * m; i++) {
    const v = znane[i];
    a.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, (0.56 - v) / 0.12));
    // The ink along the edge, darker on the paper's side, fading into the known land like a worn sheet.
    b.data[i * 4] = 42; b.data[i * 4 + 1] = 30; b.data[i * 4 + 2] = 20;
    b.data[i * 4 + 3] = v < 0.5 ? 215 * Math.max(0, 1 - (0.5 - v) / 0.24) : v < 0.995 ? 215 * Math.max(0, 1 - (v - 0.5) / 0.14) + 26 * (1 - v) * 2 : 0;
  }
  mc.putImageData(a, 0, 0);
  rc.putImageData(b, 0, 0);
  const g = arkusz.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  const t = tlo(p, dpr), d = t.width;
  const x0 = -(((-fx % d) + d) % d), y0 = -(((-fy % d) + d) % d);
  for (let y = Math.round(y0); y < H; y += d) for (let x = Math.round(x0); x < W; x += d) g.drawImage(t, x, y);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(maska, 0, 0, n * KROK * dpr, m * KROK * dpr);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(rant, 0, 0, n * KROK * dpr, m * KROK * dpr);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(arkusz, 0, 0);
}

/** The district: `czy(x, y)` = is the ground under this canvas px explored. */
export function zakryjWedlugMgly(ctx: G, W: number, H: number, dpr: number, p: Paleta, czy: (x: number, y: number) => boolean, fx: number, fy: number) {
  const k = KROK * dpr, n = Math.ceil(W / k), m = Math.ceil(H / k), v = new Float32Array(n * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (czy((i + 0.5) * k, (j + 0.5) * k)) v[j * n + i] = 1;
  poloz(ctx, W, H, dpr, p, v, n, m, fx, fy);
}

/** The wide views: a patch of `r` canvas px round every known point, its rim a little uneven (never a drawn circle). */
export function zakryjWedlugPunktow(ctx: G, W: number, H: number, dpr: number, p: Paleta, punkty: (readonly [number, number])[], r: number, fx: number, fy: number) {
  const k = KROK * dpr, n = Math.ceil(W / k), m = Math.ceil(H / k), v = new Float32Array(n * m), q = r / k;
  for (const [px, py] of punkty) {
    if (px < -r * 1.3 || py < -r * 1.3 || px > W + r * 1.3 || py > H + r * 1.3) continue;
    const cx = px / k, cy = py / k;
    // Fixed to the ground, so the rim doesn't crawl while the map is dragged.
    const f = Math.abs(Math.sin(Math.round((px - fx) / 4) * 12.9898 + Math.round((py - fy) / 4) * 78.233)) * 6.28;
    for (let j = Math.max(0, Math.floor(cy - q * 1.3)); j <= Math.min(m - 1, cy + q * 1.3); j++)
      for (let i = Math.max(0, Math.floor(cx - q * 1.3)); i <= Math.min(n - 1, cx + q * 1.3); i++) {
        const dx = i + 0.5 - cx, dy = j + 0.5 - cy, a = Math.atan2(dy, dx);
        if (Math.hypot(dx, dy) < q * (1 + 0.13 * Math.sin(3 * a + f) + 0.09 * Math.sin(5 * a + 2 * f) + 0.05 * Math.sin(9 * a - f))) v[j * n + i] = 1;
      }
  }
  poloz(ctx, W, H, dpr, p, v, n, m, fx, fy);
}
