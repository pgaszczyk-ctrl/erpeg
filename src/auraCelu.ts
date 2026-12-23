import Phaser from 'phaser';

// „You are there” without a word (owner, 23 Dec 2026): the place the arrow led to gives off a blurred golden glow,
// at most half as big again as itself; it pulses twice and folds up into the middle of its door.

export const AURA_CELU = {
  rosnieMs: 350, pulsMs: 480, zwijaMs: 600,
  /** Where the visible glow ends, times the place's size (the blur's reach counted in). */
  najwiecej: 1.5, zasiegRozmycia: 4,
  /** Blur of the body and of the rim, map px (owner: neither a laser line nor a haze). */
  rozmycie: 8, rozmycieBrzegu: 3.5, brzeg: 3,
  /** A house up to this big (half its longer side, map px) glows in its own shape; in a larger block only the entrance. */
  maksDom: 46,
  /** The entrance's (or a bare spot's) glow before it grows, map px. */
  promien: 17,
  /** How far the walls stand up the screen: the glow surrounds the whole house, not just its footprint. */
  sciana: { x: -4, y: -13 },
  kolor: '255,205,80', jasny: '255,232,160', glebokosc: 1_045_000,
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

  const rozmiar = Math.max(1.05, A.najwiecej - A.zasiegRozmycia / Math.min(s.w, s.h));
  // The glow once, at its full size, with no line anywhere: only the blurred shadows of the shape land on the canvas.
  const rozlew = A.rozmycie * 1.6, W = Math.ceil((s.w * rozmiar + rozlew) * 2), H = Math.ceil((s.h * rozmiar + rozlew) * 2);
  const klucz = `aura-celu-${Date.now()}`;
  const tex = scene.textures.createCanvas(klucz, W, H);
  if (!tex) return;
  const g = tex.getContext();
  const POZA = W * 3; // the shape itself stays off the canvas
  const sciezka = (f: number) => {
    const n = pts.length, p = pts.map((q) => ({ x: W / 2 - POZA + (q.x - s.x) * f, y: H / 2 + (q.y - s.y) * f }));
    g.beginPath();
    // Rounded corners: through the middles of the sides.
    for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], m = [(a.x + b.x) / 2, (a.y + b.y) / 2] as const; if (i) g.quadraticCurveTo(a.x, a.y, ...m); else g.moveTo(...m); }
    g.closePath();
  };
  g.lineJoin = 'round';
  g.shadowOffsetX = POZA;
  g.shadowBlur = A.rozmycie;
  sciezka(rozmiar);
  g.shadowColor = `rgba(${A.kolor},.3)`;
  g.fill();
  g.lineWidth = A.brzeg;
  g.shadowBlur = A.rozmycieBrzegu;
  g.shadowColor = `rgba(${A.jasny},.9)`;
  g.stroke();
  tex.refresh();

  const obraz = scene.add.image(s.x, s.y, klucz).setDepth(A.glebokosc).setName('aura-celu').setAlpha(0);
  obraz.once('destroy', () => scene.textures.remove(klucz));
  const razem = A.rosnieMs + A.pulsMs * 2 + A.zwijaMs, E = Phaser.Math.Easing;
  // Reduced motion: it only shines and fades, nothing grows or folds.
  const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const licz = { t: 0 };
  scene.tweens.add({
    targets: licz, t: razem, duration: razem,
    onUpdate: () => {
      const t = licz.t;
      if (spokojnie) { obraz.setAlpha(Math.sin((Math.PI * t) / razem)); return; }
      const maly = 1 / rozmiar; // the place's own size
      if (t < A.rosnieMs) { const u = t / A.rosnieMs; obraz.setScale(maly + (1 - maly) * E.Sine.Out(u)).setAlpha(u); return; }
      const p = t - A.rosnieMs;
      if (p < A.pulsMs * 2) { // two pulses: it draws in and dims, then swells back
        const c = (1 - Math.cos((p / A.pulsMs) * Math.PI * 2)) / 2;
        obraz.setScale(1 - (1 - maly) * c).setAlpha(1 - 0.6 * c);
        return;
      }
      const u = E.Cubic.In((p - A.pulsMs * 2) / A.zwijaMs);
      obraz.setAlpha(1).setScale(Math.max(0.02, 1 - u)).setPosition(s.x + (drzwi.x - s.x) * u, s.y + (drzwi.y - s.y) * u);
    },
    onComplete: () => obraz.destroy(),
  });
}
