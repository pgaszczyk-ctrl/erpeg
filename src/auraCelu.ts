import Phaser from 'phaser';

// „You are there” without a word (owner, 23 Dec 2026): the place the arrow led to gives off a soft golden glow that
// grows to twice its size, blinks, and folds up into the middle of its door.

export const AURA_CELU = {
  rosnieMs: 420, mrugaMs: 560, zwijaMs: 620,
  /** A house up to this big (half its longer side, map px) glows in its own shape; in a larger block only the entrance. */
  maksDom: 46,
  /** The entrance's (or a bare spot's) glow before it grows, map px. */
  promien: 17,
  /** How far the walls stand up the screen: the glow surrounds the whole house, not just its footprint. */
  sciana: { x: -4, y: -13 },
  kolor: '255,205,80', jasny: '255,246,205', glebokosc: 1_045_000,
};

type P = { x: number; y: number };

function otoczka(p: P[]): P[] {
  const s = [...p].sort((a, b) => a.x - b.x || a.y - b.y);
  const pol = (l: P[]) => {
    const o: P[] = [];
    for (const q of l) {
      while (o.length > 1 && (o[o.length - 1].x - o[o.length - 2].x) * (q.y - o[o.length - 2].y) - (o[o.length - 1].y - o[o.length - 2].y) * (q.x - o[o.length - 2].x) <= 0) o.pop();
      o.push(q);
    }
    return o.slice(0, -1);
  };
  return [...pol(s), ...pol(s.reverse())];
}

export function auraCelu(scene: Phaser.Scene, drzwi: P, obrys: number[] | null) {
  const A = AURA_CELU;
  let pts: P[] = [];
  if (obrys) for (let i = 0; i < obrys.length; i += 2) pts.push({ x: obrys[i], y: obrys[i + 1] }, { x: obrys[i] + A.sciana.x, y: obrys[i + 1] + A.sciana.y });
  const srodek = () => {
    const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2 };
  };
  if (!pts.length || Math.max(srodek().w, srodek().h) > A.maksDom) {
    const y = drzwi.y - (obrys ? A.promien * 0.45 : 0);
    pts = Array.from({ length: 24 }, (_, i) => ({ x: drzwi.x + Math.cos((i * Math.PI) / 12) * A.promien, y: y + Math.sin((i * Math.PI) / 12) * A.promien }));
  } else pts = otoczka(pts);
  const s = srodek();

  // The glow once, drawn at its full (double) size: a soft body, brighter towards the rim, melting away outside.
  const rozlew = 17, W = Math.ceil(s.w * 4 + rozlew * 2), H = Math.ceil(s.h * 4 + rozlew * 2);
  const klucz = `aura-celu-${Date.now()}`;
  const tex = scene.textures.createCanvas(klucz, W, H);
  if (!tex) return;
  const g = tex.getContext();
  const sciezka = (f: number) => {
    const n = pts.length, p = pts.map((q) => ({ x: W / 2 + (q.x - s.x) * f, y: H / 2 + (q.y - s.y) * f }));
    g.beginPath();
    // Rounded corners: through the middles of the sides.
    for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], m = [(a.x + b.x) / 2, (a.y + b.y) / 2] as const; if (i) g.quadraticCurveTo(a.x, a.y, ...m); else g.moveTo(...m); }
    g.closePath();
  };
  g.lineJoin = 'round';
  sciezka(2);
  g.fillStyle = `rgba(${A.kolor},.16)`;
  g.fill();
  for (let i = 10; i >= 1; i--) { sciezka(2); g.lineWidth = i * 2.9; g.strokeStyle = `rgba(${A.kolor},${0.085 - i * 0.004})`; g.stroke(); }
  sciezka(2);
  g.lineWidth = 1.6;
  g.strokeStyle = `rgba(${A.jasny},.75)`;
  g.stroke();
  tex.refresh();

  const obraz = scene.add.image(s.x, s.y, klucz).setDepth(A.glebokosc).setName('aura-celu').setAlpha(0);
  obraz.once('destroy', () => scene.textures.remove(klucz));
  const razem = A.rosnieMs + A.mrugaMs + A.zwijaMs, E = Phaser.Math.Easing;
  // Reduced motion: it only shines and fades, nothing grows or folds.
  const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const licz = { t: 0 };
  scene.tweens.add({
    targets: licz, t: razem, duration: razem,
    onUpdate: () => {
      const t = licz.t;
      if (spokojnie) { obraz.setAlpha(Math.sin((Math.PI * t) / razem)); return; }
      if (t < A.rosnieMs) { const u = t / A.rosnieMs; obraz.setScale(0.5 + 0.5 * E.Back.Out(u)).setAlpha(Math.min(1, u * 2)); return; }
      if (t < A.rosnieMs + A.mrugaMs) { obraz.setScale(1).setAlpha(0.6 + 0.4 * Math.cos(((t - A.rosnieMs) / A.mrugaMs) * Math.PI * 4)); return; } // two blinks
      const u = E.Cubic.In((t - A.rosnieMs - A.mrugaMs) / A.zwijaMs);
      obraz.setAlpha(1).setScale(Math.max(0.02, 1 - u)).setPosition(s.x + (drzwi.x - s.x) * u, s.y + (drzwi.y - s.y) * u);
    },
    onComplete: () => obraz.destroy(),
  });
}
