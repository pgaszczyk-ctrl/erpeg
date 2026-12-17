import type Phaser from 'phaser';
import type { Player } from '../objects/Player';
import { SKALA_POSTACI } from '../skala';
import { CityMap } from './CityMap';
import { rotate } from './obrot';

type Current = { x: number; y: number; vx: number; vy: number; phase: number };
const water = new Set(['water']);

/** Short strokes follow mapped river axes. For polygons without an axis use
 * the tangent of the bank. Samples remain anchored when the camera moves. */
export class Brod {
  private flow: Current[] = [];
  private steps: Current[] = [];
  private stamp = '';
  private last = -Infinity;
  private px = NaN;
  private py = NaN;
  private ground: Phaser.GameObjects.Graphics;
  private foam: Phaser.GameObjects.Graphics;
  private map: CityMap;
  constructor(scene: Phaser.Scene, map: CityMap) {
    this.map = map;
    this.ground = scene.add.graphics().setDepth(-90000000);
    this.foam = scene.add.graphics();
  }
  private sample(x: number, y: number) {
    const map = this.map,
      cx = Math.floor(x / 64) * 64,
      cy = Math.floor(y / 64) * 64;
    const stamp = [cx, cy, map.lines.length, map.areas.length].join('/');
    if (this.stamp === stamp) return;
    this.stamp = stamp;
    this.flow = [];
    const box = { x0: cx - 160, y0: cy - 160, x1: cx + 224, y1: cy + 224 };
    const data = map.query(box);
    const lines = data.lines.filter((l) => l.kind === 'river' || l.kind === 'stream');
    if (!lines.length && !data.areas.some((a) => a.kind === 'water')) return;
    const points: Current[] = [];
    for (let i = box.x0; i < box.x1; i += 8)
      for (let j = box.y0; j < box.y1; j += 8) {
        const h = (Math.imul(i, 38417) ^ Math.imul(j, 71339)) >>> 0;
        const a = i + ((h >> 4) & 7),
          b = j + ((h >> 9) & 7);
        if (!map.waterDepth(a, b, 0, true)) continue;
        let vx = 0,
          vy = 1,
          best = Infinity;
        for (const l of lines) {
          const p = l.pts;
          for (let k = 2; k < p.length; k += 2) {
            const dx = p[k] - p[k - 2],
              dy = p[k + 1] - p[k - 1],
              len = Math.hypot(dx, dy);
            if (!len) continue;
            const t = Math.max(0, Math.min(1, ((a - p[k - 2]) * dx + (b - p[k - 1]) * dy) / (len * len)));
            const d = (p[k - 2] + t * dx - a) ** 2 + (p[k - 1] + t * dy - b) ** 2;
            if (d < best) {
              best = d;
              vx = dx / len;
              vy = dy / len;
            }
          }
        }
        if (best > 32 ** 2 && map.areaOfKindAt(a, b, water)) {
          const dx = map.waterDepth(a, b + 2) - map.waterDepth(a, b - 2),
            dy = map.waterDepth(a - 2, b) - map.waterDepth(a + 2, b);
          const len = Math.hypot(dx, dy);
          if (len > 0.1) {
            const sign = dy < 0 || (!dy && dx < 0) ? -1 : 1;
            vx = (dx / len) * sign;
            vy = (dy / len) * sign;
          }
        }
        if (map.waterDepth(a - 6 * vx, b - 6 * vy, 0, true) && map.waterDepth(a + 7 * vx, b + 7 * vy, 0, true))
          points.push({ x: a, y: b, vx, vy, phase: (h % 997) / 997 });
      }
    const d = (p: Current) => (p.x - cx - 32) ** 2 + (p.y - cy - 32) ** 2;
    this.flow = points.sort((a, b) => d(a) - d(b)).slice(0, 190);
  }
  update(p: Player, fy: number, now: number, q: number) {
    const g = this.ground.clear(),
      f = this.foam.clear(),
      t = now / 1000;
    this.sample(p.x, fy);
    let vx = 0,
      vy = 1,
      best = Infinity;
    for (const c of this.flow) {
      const a = (t * (0.68 + c.phase * 0.38) + c.phase * 13) % 1,
        k = a * 9 - 5;
      const x = c.x + c.vx * k,
        y = c.y + c.vy * k,
        d = (p.x - c.x) ** 2 + (fy - c.y) ** 2;
      if (d < best) {
        best = d;
        vx = c.vx;
        vy = c.vy;
      }
      const len = 2 + 3 * c.phase;
      g.lineStyle(
        c.phase > 0.76 ? 1 : 0.55,
        c.phase < 0.24 ? 0x145985 : 0xc2ffff,
        0.72 * Math.sin(a * Math.PI),
      ).lineBetween(x, y, x + c.vx * len, y + c.vy * len);
    }
    const depth = this.map.waterDepth(p.x, fy, p.level);
    const h = (p.immersion = depth ? Math.min(3.2, 0.55 + 0.33 * depth) : 0);
    const foot = rotate(0, 8 * SKALA_POSTACI - h, -q);
    f.setPosition(p.x, p.y)
      .setDepth(p.depth + 0.02)
      .setRotation((-q * Math.PI) / 2);
    if (h) {
      const y = 8 * SKALA_POSTACI - h;
      f.fillStyle(0x74c9cf, 0.65).fillEllipse(0, y + 0.6, 14, 2.4, 16);
      f.lineStyle(0.7, 0xe5ffff, 0.78).lineBetween(-5, y, 5, y);
      if (t - this.last >= 0.37 && (p.x !== this.px || p.y !== this.py)) {
        this.steps.push({ x: p.x + foot.x, y: p.y + foot.y, vx, vy, phase: t });
        this.last = t;
      }
    }
    this.px = p.x;
    this.py = p.y;
    while (this.steps.length && t - this.steps[0].phase > 1.45) this.steps.shift();
    for (const s of this.steps) {
      const age = t - s.phase,
        alpha = 1 - age / 1.45,
        r = 3 + 7 * age;
      const off = rotate(s.x + s.vx * age * 3 - p.x, s.y + s.vy * age * 3 - p.y, q);
      f.lineStyle(0.48, 0xcfffff, 0.72 * alpha).strokeEllipse(off.x, off.y, 2 * r, r, 22);
      if (age < 0.32)
        for (const side of [-1, 1])
          for (const k of [0.6, 1]) {
            f.fillStyle(k === 1 ? 0xf9ffff : 0x84f5f2, alpha).fillRect(
              off.x + side * (4 + 16 * age * k),
              off.y - 1 - 6 * k * Math.sin(age * 10),
              1,
              1.5,
            );
          }
    }
  }
}
