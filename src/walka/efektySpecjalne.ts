import { petlaLiny, type RzutLiny } from '../chibi/choreografia';
import type { NaPostaci } from '../content/naPostaci';

// Own pictures of the special attacks (owner, 30 Nov 2026: „animacje są dosłownie 3, musimy to dopracować”).
// Everything is code-drawn in whole world pixels (½ map px), like the rest of the combat effects (walka/oprawa.ts):
// one Graphics per effect, redrawn by a tween, destroyed at its end. Gameplay never waits for these.
import Phaser from 'phaser';
import { rotate } from '../map/obrot';

const PX = 0.5; // one world pixel in map px
const GLEBIA = 1_050_000;
const INK = 0x1e1a24;

/** Whole-pixel square at (x, y). */
const kw = (g: Phaser.GameObjects.Graphics, x: number, y: number, s = 1) =>
  g.fillRect(Math.round(x / PX) * PX, Math.round(y / PX) * PX, PX * s, PX * s);

/** A stepped pixel ring (radius r, ellipse squashed like the ground). */
function pierscien(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, gest = 1, od = 0, do_ = Math.PI * 2) {
  const n = Math.max(12, Math.ceil(((do_ - od) * r) / (PX * gest)));
  for (let i = 0; i <= n; i++) {
    const a = od + ((do_ - od) * i) / n;
    kw(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.72);
  }
}

function animuj(scene: Phaser.Scene, ms: number, rysuj: (g: Phaser.GameObjects.Graphics, u: number) => void, add = true) {
  const g = scene.add.graphics().setDepth(GLEBIA);
  if (add) g.setBlendMode(Phaser.BlendModes.ADD);
  const t = { u: 0 };
  rysuj(g, 0);
  scene.tweens.add({ targets: t, u: 1, duration: ms, onUpdate: () => { g.clear(); rysuj(g, t.u); }, onComplete: () => g.destroy() });
}

/** A seeded pseudo-random for the effect's own shapes (same picture every frame of one effect). */
function los(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Krąg mocy: a violet-cyan ring of arcane light grows out of the hero, runes fly out along it. */
export function falaMagii(scene: Phaser.Scene, x: number, y: number, reach: number) {
  const r = los(x * 31 + y * 17), runy = Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2 + r() * 0.3, d: 0.7 + r() * 0.4 }));
  animuj(scene, 520, (g, u) => {
    const e = 1 - (1 - u) ** 3, a = 1 - u;
    const rr = 3 + (reach - 3) * e;
    g.fillStyle(0x6a4cff, 0.12 * a).fillEllipse(x, y, rr * 2, rr * 1.44);
    g.fillStyle(0x9b7bff, 0.9 * a); pierscien(g, x, y, rr);
    g.fillStyle(0x9be7ff, a); pierscien(g, x, y, rr - 1, 1.6);
    g.fillStyle(0xffffff, 0.8 * a); pierscien(g, x, y, rr * 0.55, 3);
    for (const q of runy) {
      const d = rr * q.d, ang = q.a + u * 1.2, cx = x + Math.cos(ang) * d, cy = y + Math.sin(ang) * d * 0.72;
      g.fillStyle(0xd8c8ff, a);
      kw(g, cx, cy - PX); kw(g, cx - PX, cy); kw(g, cx + PX, cy); kw(g, cx, cy + PX); // a small rune cross
    }
  });
}

/** Uderzenie tarczą: brass shock arcs push out in the cone and kick up dust at their front. */
export function falaTarczy(scene: Phaser.Scene, x: number, y: number, aim: number, arc: number, reach: number) {
  const r = los(x * 7 + y * 13), pyl = Array.from({ length: 14 }, () => ({ a: aim + (r() - 0.5) * arc, d: 0.75 + r() * 0.35, h: r() }));
  animuj(scene, 380, (g, u) => {
    const e = 1 - (1 - u) ** 2, a = 1 - u;
    for (let k = 0; k < 3; k++) {
      const rr = Math.max(2, reach * (e - k * 0.18));
      g.fillStyle(k === 0 ? 0xfff2c0 : 0xd8a84a, a * (1 - k * 0.3));
      pierscien(g, x, y, rr, 1, aim - arc / 2, aim + arc / 2);
    }
  });
  animuj(scene, 560, (g, u) => {
    const a = 1 - u;
    g.fillStyle(0xc8b49a, 0.85 * a);
    for (const q of pyl) {
      const d = reach * q.d * (0.6 + 0.6 * u), h = Math.sin(u * Math.PI) * (2 + q.h * 3);
      kw(g, x + Math.cos(q.a) * d, y + Math.sin(q.a) * d * 0.72 - h, q.h > 0.6 ? 2 : 1);
    }
  }, false);
}

/** Strzał przebijający: a golden streak along the whole flight, left behind the arrow. */
export function smugaPrzebicia(scene: Phaser.Scene, x0: number, y0: number, x1: number, y1: number) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 2) return;
  const n = Math.ceil(d / PX);
  animuj(scene, 420, (g, u) => {
    const a = 1 - u;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      // Fades from the start towards the arrow: the tail goes first.
      const w = Math.max(0, a * (0.35 + 0.65 * t) - (1 - t) * u);
      if (w <= 0.02) continue;
      g.fillStyle(0xffd84a, w); kw(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
      if (i % 2 === 0) { g.fillStyle(0xffffff, w * 0.9); kw(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - PX); }
    }
  });
}

/** Where a piercing arrow passes through an enemy: a gold star burst. */
export function iskraPrzebicia(scene: Phaser.Scene, x: number, y: number) {
  animuj(scene, 260, (g, u) => {
    const a = 1 - u, d = 1 + u * 5;
    g.fillStyle(0xffe27a, a);
    for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2; kw(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d); }
    g.fillStyle(0xffffff, a); kw(g, x - PX, y - PX, 2);
  });
}

/** Mocny czar landing: an arcane burst – a violet ring and four rays. */
export function wybuchArkanu(scene: Phaser.Scene, x: number, y: number) {
  animuj(scene, 340, (g, u) => {
    const a = 1 - u, rr = 2 + u * 9;
    g.fillStyle(0xb48cff, a); pierscien(g, x, y, rr);
    g.fillStyle(0xffffff, a); pierscien(g, x, y, rr * 0.5, 2);
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (i * Math.PI) / 2;
      for (let k = 2; k < rr * 1.2; k += 1) { g.fillStyle(0xe2d4ff, a * (1 - k / (rr * 1.2))); kw(g, x + Math.cos(ang) * k, y + Math.sin(ang) * k); }
    }
  });
}

/** Strzał parowy: a brass muzzle flash and a cone of white steam puffs that grow and drift. */
export function paraWystrzal(scene: Phaser.Scene, x: number, y: number, aim: number, arc: number, reach: number) {
  const r = los(x * 3 + y * 5), puchy = Array.from({ length: 22 }, () => ({ a: aim + (r() - 0.5) * arc, d: 0.25 + r() * 0.8, s: 1.2 + r() * 2, v: 0.7 + r() * 0.5 }));
  animuj(scene, 160, (g, u) => {
    const a = 1 - u, mx = x + Math.cos(aim) * 5, my = y - 6 + Math.sin(aim) * 3;
    g.fillStyle(0xffe08a, a); g.fillCircle(mx, my, 3 * (1 - u * 0.5));
    g.fillStyle(0xffffff, a); kw(g, mx - PX, my - PX, 2);
  });
  animuj(scene, 750, (g, u) => {
    const e = 1 - (1 - u) ** 2, a = (1 - u) ** 1.3;
    for (const q of puchy) {
      const d = reach * q.d * e * q.v, cx = x + Math.cos(q.a) * d, cy = y - 5 + Math.sin(q.a) * d * 0.72 - u * 4;
      const s = q.s * (0.6 + u * 1.4);
      g.fillStyle(0xd8dde2, 0.55 * a).fillCircle(Math.round(cx / PX) * PX, Math.round(cy / PX) * PX, s);
      g.fillStyle(0xffffff, 0.7 * a).fillCircle(Math.round(cx / PX) * PX - PX, Math.round(cy / PX) * PX - PX, s * 0.55);
    }
  }, false);
}

/** Bełt ogłuszający: a white shock ring where the bolt struck. */
export function udarBeltu(scene: Phaser.Scene, x: number, y: number) {
  animuj(scene, 300, (g, u) => {
    const a = 1 - u;
    g.fillStyle(0xffffff, a); pierscien(g, x, y, 2 + u * 8);
    g.fillStyle(0xcfd6dc, a * 0.8); pierscien(g, x, y, 1 + u * 5, 2);
  });
}

/** Lodowa fala: ice spikes rise from the hero outwards across the cone, frost mist, then they shatter. */
export function lodowaFala(scene: Phaser.Scene, x: number, y: number, aim: number, arc: number, reach: number) {
  const r = los(x * 11 + y * 19);
  const kolce = Array.from({ length: 26 }, () => ({ a: aim + (r() - 0.5) * arc, d: 0.2 + r() * 0.8, h: 2 + r() * 4 }))
    .sort((p, q) => p.d - q.d);
  animuj(scene, 800, (g, u) => {
    const front = Math.min(1, u * 2.4), znik = Math.max(0, (u - 0.6) / 0.4);
    g.fillStyle(0xbfe8ff, 0.12 * (1 - znik));
    g.slice(x, y, reach * front, aim - arc / 2, aim + arc / 2); g.fillPath();
    for (const k of kolce) {
      if (k.d > front) continue;
      const cx = x + Math.cos(k.a) * reach * k.d, cy = y + Math.sin(k.a) * reach * k.d * 0.72;
      const wzrost = Math.min(1, (front - k.d) * 6), h = k.h * wzrost * (1 - znik);
      if (h < PX) continue;
      // A spike: a 3-px base narrowing to a white tip, ink rim on the left.
      g.fillStyle(INK, 0.8 * (1 - znik)); kw(g, cx - PX * 2, cy - PX);
      g.fillStyle(0x7cc8f0, 1 - znik); kw(g, cx - PX, cy - PX, 2);
      for (let s = 0; s < h; s += PX) {
        const w = 1 - s / h;
        g.fillStyle(s > h * 0.6 ? 0xffffff : 0xbfe8ff, 1 - znik);
        kw(g, cx - (w > 0.5 ? PX : 0), cy - PX - s, w > 0.5 ? 2 : 1);
      }
      if (znik > 0) { // shards fly off
        g.fillStyle(0xe8f8ff, 1 - znik);
        kw(g, cx - znik * 4, cy - h - znik * 3); kw(g, cx + znik * 4, cy - h - znik * 2);
      }
    }
  }, false);
}

/** Uderzenie w ziemię: jagged cracks run out all round, a dust ring and hopping pebbles. */
export function pekniecia(scene: Phaser.Scene, x: number, y: number, reach: number) {
  const r = los(x * 13 + y * 29);
  const rysy = Array.from({ length: 8 }, (_, i) => {
    const a0 = (i / 8) * Math.PI * 2 + (r() - 0.5) * 0.4, pts: [number, number][] = [[0, 0]];
    let a = a0, d = 0;
    while (d < reach) { d += 1.5 + r() * 2; a += (r() - 0.5) * 0.7; pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.72]); }
    return pts;
  });
  const kamyki = Array.from({ length: 12 }, () => ({ a: r() * Math.PI * 2, d: 0.3 + r() * 0.7, h: 3 + r() * 5 }));
  animuj(scene, 900, (g, u) => {
    const front = Math.min(1, u * 3.5), a = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
    for (const pts of rysy) {
      const ile = Math.max(1, Math.floor(pts.length * front));
      for (let i = 1; i < ile; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / PX);
        for (let k = 0; k <= n; k++) {
          const t = k / n, px = x + ax + (bx - ax) * t, py = y + ay + (by - ay) * t;
          g.fillStyle(INK, 0.85 * a); kw(g, px, py);
          g.fillStyle(0x8a7454, 0.6 * a); kw(g, px + PX, py + PX);
        }
      }
    }
    g.fillStyle(0xc8b49a, 0.7 * (1 - u)); pierscien(g, x, y, 2 + reach * Math.min(1, u * 1.6), 1.4);
    g.fillStyle(0x9a8462, 1 - u);
    for (const k of kamyki) {
      const d = reach * k.d * Math.min(1, u * 2), h = Math.sin(Math.min(1, u * 1.8) * Math.PI) * k.h;
      kw(g, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d * 0.72 - h);
    }
  }, false);
}

/** Mocny czar's own missile: a violet arcane orb with a white heart and an ink rim (9×9, shown at ½ map px). */
export function teksturaKuliArkanu(scene: Phaser.Scene, klucz: string) {
  if (scene.textures.exists(klucz)) return;
  const tex = scene.textures.createCanvas(klucz, 9, 9)!, ctx = tex.getContext();
  const kolko = (r: number, c: string) => { ctx.fillStyle = c; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (Math.hypot(x - 4, y - 4) <= r) ctx.fillRect(x, y, 1, 1); };
  kolko(4.3, '#1e1a24'); kolko(3.5, '#6a3cd8'); kolko(2.6, '#a97bff'); kolko(1.5, '#e8dcff');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(3, 3, 2, 2);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export function rysujPetle(g: Phaser.GameObjects.Graphics, dlon: { x: number; y: number },
  ruch: RzutLiny, u: number, obrot: number, barwy?: NaPostaci) {
  const punkt = (t: number) => {
    const { x, y } = petlaLiny(ruch, t);
    const v = rotate(x, y, -obrot);
    return { x: dlon.x + v.x, y: dlon.y + v.y };
  };
  rysujLine(g, dlon, punkt(u), 1, false, obrot, barwy);
  for (let i = 1; i <= 6 && u > i * .023; i++) {
    const a = punkt(u - (i - 1) * .023), b = punkt(u - i * .023);
    g.lineStyle(1.25, 0xffefb5, (7 - i) * .105).lineBetween(a.x, a.y, b.x, b.y);
  }
}

/** Rope Dart uses world coordinates. Sag points down on screen after a camera turn. */
export function rysujLine(g: Phaser.GameObjects.Graphics, dlon: { x: number; y: number },
  cel: { x: number; y: number }, odleglosc: number, powrot: boolean, obrot: number, barwy?: NaPostaci) {
  const kolorHex = (hex: string | undefined, domyslny: number) => hex ? parseInt(hex.slice(1), 16) : domyslny;
  const dx = (cel.x - dlon.x) * odleglosc, dy = (cel.y - dlon.y) * odleglosc;
  const dl = Math.hypot(dx, dy) || 1;
  const luz = rotate(0, Math.min(7, dl * .4) * (1 - odleglosc), -obrot);
  const x = dlon.x + dx, y = dlon.y + dy;
  const bok = (powrot ? -4 : 2) * Math.sin(Math.PI * odleglosc);
  g.clear();
  for (const [grubosc, kolor] of [[1.75, INK], [.85, kolorHex(barwy?.kolor2, 0xffaa52)]]) {
    g.lineStyle(grubosc, kolor).beginPath().moveTo(dlon.x, dlon.y);
    for (let i = 1; i <= 10; i++) {
      const t = i / 10, luk = 4 * t * (1 - t);
      g.lineTo(dlon.x + dx * t + (luz.x - bok * dy / dl) * luk, dlon.y + dy * t + (luz.y + bok * dx / dl) * luk);
    }
    g.strokePath();
  }
  const u = dx / dl, v = dy / dl;
  if (barwy?.kamien) {
    g.fillStyle(INK).fillCircle(x, y, 2.55);
    g.fillStyle(kolorHex(barwy.kolor, 0x90938d)).fillCircle(x, y, 1.95);
    g.fillStyle(0xdcd9c9).fillCircle(x - .55, y - .65, .75);
    g.lineStyle(.8, kolorHex(barwy.kolor2, 0xbe8a52)).lineBetween(x - v * 2, y + u * 2, x + v * 2, y - u * 2);
    return;
  }
  g.fillStyle(kolorHex(barwy?.zdobienie, 0xd53628)).fillCircle(x - u * 2, y - v * 2, 1.4);
  g.fillStyle(kolorHex(barwy?.kolor, 0xe2fbff)).fillTriangle(x + u * 3, y + v * 3, x - u - v * 1.4, y - v + u * 1.4, x - u + v * 1.4, y - v - u * 1.4);
}
