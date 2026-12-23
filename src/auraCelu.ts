import Phaser from 'phaser';

// „You are there” without a word (owner, 23 Dec 2026): the entrance the arrow led to gives off a blurred golden glow,
// at most half as big again as itself; it pulses twice and folds up into the middle of the door. Always the same size:
// the building behind the door doesn't matter.

export const AURA_CELU = {
  rosnieMs: 350, pulsMs: 480, zwijaMs: 600,
  /** Where the visible glow ends, times the entrance's size (the blur's reach counted in). */
  najwiecej: 1.5, zasiegRozmycia: 3,
  /** Blur of the body and of the rim, map px (owner: neither a laser line nor a haze). */
  rozmycie: 7, rozmycieBrzegu: 3, brzeg: 2.5,
  /** The entrance (or a bare spot): half its width and height, and how far its middle stands above the doorstep, map px. */
  wejscie: { w: 11, h: 13, nadProgiem: 7 },
  kolor: '255,205,80', jasny: '255,232,160', glebokosc: 1_045_000,
};

type P = { x: number; y: number };

export function auraCelu(scene: Phaser.Scene, drzwi: P) {
  const A = AURA_CELU;
  const s = { x: drzwi.x, y: drzwi.y - A.wejscie.nadProgiem, w: A.wejscie.w, h: A.wejscie.h };
  const pts: P[] = Array.from({ length: 24 }, (_, i) => ({ x: s.x + Math.cos((i * Math.PI) / 12) * s.w, y: s.y + Math.sin((i * Math.PI) / 12) * s.h }));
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
      const maly = 1 / rozmiar; // the entrance's own size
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
