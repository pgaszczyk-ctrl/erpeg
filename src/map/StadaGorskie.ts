import type Phaser from 'phaser';
import { CityMap, PX_PER_M as m } from './CityMap';
import { kluczKratki, kratki } from './sektory';
import { cell, generate, simulate, type Herd } from './stada';

type Group = { herd: Herd; images: Phaser.GameObjects.Image[]; age: number; elapsed: number };
const memory = new WeakMap<CityMap, Map<string, Herd | null>>();

/** Scenery only. No physics bodies, character AI, attacks or loot targets. */
export class StadaGorskie {
  private scene: Phaser.Scene;
  private city: CityMap;
  private active = new Map<string, Group>();
  private cache: Map<string, Herd | null>;
  private next = 0;
  private slow = 0;
  private revision = -1;
  constructor(scene: Phaser.Scene, city: CityMap) {
    this.scene = scene;
    this.city = city;
    this.cache = memory.get(city) ?? new Map();
    memory.set(city, this.cache);
    scene.events.once('shutdown', () => {
      this.active.clear();
    });
  }
  private search(x: number, y: number, view: number) {
    const city = this.city;
    const area = (Math.ceil(view / cell) + 1) * cell;
    let planned = false;
    for (const q of kratki(city, cell, x - area, y - area, x + area, y + area)) {
        const { cx: i, cy: j } = q;
        const key = kluczKratki(city, q);
        if (this.active.has(key)) continue;
        const cx = (i + 0.5) * cell,
          cy = (j + 0.5) * cell;
        if (Math.hypot(x - cx, y - cy) > view + cell * 0.55) continue;
        let herd = this.cache.get(key);
        if (herd === undefined) {
          const r = cell * 0.65;
          if (
            planned ||
            !city.ready({ x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r }) ||
            !Number.isFinite(city.terrain!.heightAt(cx, cy))
          )
            continue;
          planned = true;
          herd = generate(city, i, j);
          this.cache.set(key, herd);
          if (this.cache.size > 96)
            for (const id of this.cache.keys())
              if (!this.active.has(id)) {
                this.cache.delete(id);
                break;
              }
        }
        if (!herd || Math.hypot(herd.x - x, herd.y - y) > view) continue;
        this.active.set(key, { herd, images: [], age: 0, elapsed: 0 });
      }
  }
  update(x: number, y: number, now: number, delta: number, q: number) {
    const tr = this.city.terrain;
    if (!tr) return;
    if (tr.revision !== this.revision) {
      // Missing heights must not permanently turn a prospective cell into an empty one.
      for (const [key, h] of this.cache) if (!h) this.cache.delete(key);
      this.revision = tr.revision;
    }
    this.slow += (Math.min(70, delta) - this.slow) * 0.06;
    const low = this.slow > 29;
    const v = this.scene.cameras.main.worldView,
      view = Math.min(560 * m, Math.hypot(v.width, v.height) * 0.5 + 70 * m);
    if (now >= this.next) {
      this.search(x, y, view);
      this.next = now + (low ? 160 : 65);
    }
    const dt = Math.min(0.1, delta / 1000);
    for (const [key, g] of this.active) {
      const h = g.herd,
        d = Math.hypot(x - h.x, y - h.y);
      if (d > view + 30 * m) {
        for (const img of g.images) img?.destroy();
        this.active.delete(key);
        continue;
      }
      g.age += dt;
      if (d > view) continue;
      g.elapsed += dt;
      const near = d < 65 * m,
        rate = near ? (low ? 0.05 : 0) : low ? 0.32 : 0.16;
      if (g.elapsed < rate) continue;
      simulate(h, Math.min(0.36, g.elapsed), x, y);
      g.elapsed = 0;
      const alpha = Math.min(1, g.age / 0.9, (view - d) / (25 * m));
      for (let i = 0; i < h.members.length; i++) {
        const a = h.members[i];
        let image = g.images[i];
        if (a.x < v.x - 12 || a.x > v.right + 12 || a.y < v.y - 12 || a.y > v.bottom + 22) {
          image?.setVisible(false);
          continue;
        }
        if (!image) {
          image = g.images[i] = this.scene.add
            .image(a.x, a.y, 'stada', 0)
            .setScale(0.48 + 0.014 * a.phase)
            .setOrigin(0.5, 34 / 48);
          image.setData('chibiObraz', true).setData('chibiStopa', 0);
        }
        const phase = (h.time + a.phase) % 7;
        const pose = a.running
          ? 4 + (Math.floor(a.stride * 8) % 8)
          : phase < 0.6 || phase > 2.65
            ? phase > 3.9
              ? 0
              : 3
            : phase < 1.1 || phase > 2.25
              ? 1
              : 2;
        const dir = (Math.round((a.heading * 4) / Math.PI) - 2 * q + 16) % 8;
        const frame = ((h.goat ? 8 : 0) + dir) * 12 + pose;
        if (image.frame.name !== String(frame)) image.setFrame(frame);
        const jump = 4 * Math.sin((Math.PI * a.jump) / 0.44);
        image
          .setPosition(a.x - [0, 1, 0, -1][q] * jump, a.y - [1, 0, -1, 0][q] * jump)
          .setDepth(a.y)
          .setAlpha(alpha)
          .setVisible(true);
      }
    }
  }
}
