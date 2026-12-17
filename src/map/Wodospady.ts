import type Phaser from 'phaser';
import { poraRoku } from '../content/poryRoku';
import { CityMap, PX_PER_M as m } from './CityMap';
import { localFalls } from './progi';
import { rotate } from './obrot';

export class Wodospady {
  private key = '';
  private scene: Phaser.Scene;
  private city: CityMap;
  private water?: Phaser.GameObjects.Graphics;
  constructor(scene: Phaser.Scene, city: CityMap) {
    this.scene = scene;
    this.city = city;
  }
  prepare(x: number, y: number) {
    const c = this.city;
    const key = [Math.floor(x / 384), Math.floor(y / 384), c.lines.length, c.terrain?.revision].join('/');
    if (this.key === key) return;
    this.key = key;
    c.waterfalls = localFalls(c, x, y, m);
  }
  draw(now: number, q: number) {
    this.water?.clear();
    const v = this.scene.cameras.main.worldView,
      t = now / 1000;
    let budget = 8;
    for (const f of this.city.waterfalls) {
      if (f.x < v.x - 48 || f.x > v.right + 48 || f.y < v.y - 48 || f.y > v.bottom + 48) continue;
      if (!budget--) break;
      const g = (this.water ??= this.scene.add.graphics().setDepth(-89000000));
      const winter = poraRoku(f.lat) === 'zima';
      const h = Math.min(32, 7 + Math.sqrt(f.height) * 2.65),
        w = Math.max(3, Math.min(11, f.half));
      // A short approach in map space, speeding up as it reaches the rock lip.
      for (let i = 0; i < 16; i++) {
        const a = (t * 1.35 + i * 0.618) % 1,
          d = (1 - a * a) * 22,
          side = Math.sin(i * 37) * w * 0.73;
        const x = f.x - d * f.vx + side * f.vy,
          y = f.y - d * f.vy - side * f.vx;
        if (!this.city.waterDepth(x, y, 0, true)) continue;
        g.lineStyle(0.65, i % 3 ? 0xb7f8ff : 0xffffff, 0.82 * a).lineBetween(
          x,
          y,
          x + f.vx * (1 + 4 * a),
          y + f.vy * (1 + 4 * a),
        );
      }
      // Project the vertical face in screen space, even with a rotated map.
      const p = rotate(f.x, f.y, q);
      g.save()
        .rotateCanvas((-q * Math.PI) / 2)
        .translateCanvas(p.x, p.y);
      g.fillStyle(0x163446, 0.65).fillEllipse(0, 1, w * 4 + 7, 8, 16);
      // Fractured slate, with an uneven silhouette and snow on the ledges.
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const x = side * (w + 0.7 + i * 1.6),
            y = -h * (1 - i * 0.17) + 2 * Math.sin(i + side + f.x);
          const rock = (color: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
            g.fillStyle(color).fillTriangle(x + side * ax, y + ay, x + side * bx, y + by, x + side * cx, y + cy);
          rock(0x263344, -2, -1, 4, 2, 2, -y + 2);
          rock(0x313d4b, -2, 0, -3, -y, 2, -y + 2);
          rock(i % 2 ? 0x536374 : 0x687683, -1.7, 0, 3.8, 2, 0.2, -y * 0.86);
          rock(0x414f62, 2, 2, 3.5, 2, 0.3, -y * 0.86);
          rock(winter ? 0xebfdff : 0x98a695, -2, -1, 4, 2, -1, winter ? 3 : 1);
          if (winter) rock(0x9fdaef, -1, 1, 1, 2, -0.4, 6 + i);
        }
      g.fillStyle(0x175581).fillRect(-w - 1, -h, w * 2 + 2, h);
      for (const side of [-1, 1])
        g.fillStyle(0x74d9e3, 0.84).fillTriangle(side * w * 0.7, -h, side * w * 0.5, 0, side * (w + 2.6), 0);
      for (let i = -Math.floor(w); i <= w; i++) {
        const x = i + 0.38 * Math.sin(i * 4 + t * 4),
          a = (t * 1.56 + i * 0.362 + 12) % 1;
        const y = -h + h * a * a;
        g.fillStyle([0x379bba, 0x68dfe2, 0x9beef3, 0x4090b3][(i + 12) % 4], 0.94).fillRect(x, -h, 1.35, h);
        g.fillStyle(0xf0ffff, 0.83).fillRect(x, y, 1, Math.min(2 + a * 6, 1 - y));
        g.fillStyle(0xd0ffff, 0.84).fillRect(x, -h - 0.65, 0.9, 1.5 + Math.sin(t * 7 + i));
      }
      g.fillStyle(0x4cbdca, 0.63).fillEllipse(0, 1, w * 3.6 + 3, 6, 16);
      for (let i = 0; i < 23; i++) {
        const phase = (t * 1.8 + i * 0.347) % 1,
          side = i % 2 ? 1 : -1;
        const x = Math.sin(i * 85) * w + side * phase * 4,
          y = 1 - 5 * Math.sin(phase * Math.PI);
        g.fillStyle(i % 3 ? 0xf0ffff : 0x92eef8, 1 - phase * 0.75).fillEllipse(x, y, 3.5 - phase * 2, 2.6 - phase, 8);
        if (i % 2) g.fillStyle(0xf3ffff, 0.9 - phase * 0.9).fillRect(x + side * 2, y - 2, 1, 1);
      }
      for (let i = 0; i < 6; i++) {
        const a = (t * 0.63 + i * 0.431) % 1;
        g.fillStyle(0xe4fdff, 0.34 * (1 - a)).fillEllipse(
          (i % 2 ? 1 : -1) * (2 + a * 6),
          -a * 10,
          5 + a * 9,
          4 + a * 7,
          12,
        );
      }
      g.restore();
    }
  }
}
