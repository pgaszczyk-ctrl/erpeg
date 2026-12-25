// Obrazki dekoracji terenu wokół bohatera (rozmieszczenie: plan.ts, malowanie: src/loch/wejscieBryla.ts).
import Phaser from 'phaser';
import type { CityMap } from '../map/CityMap';
import type { MapRenderer } from '../map/MapRenderer';
import { GEN_DOTS as G } from '../map/ziemia09';
import { WidokWejscia } from '../loch/wejscia';
import { dekoracjeW } from './plan';

const BAJKOWE: Partial<Record<string, number>> = { grzyby: 0xa8ffd0, krysztaly: 0x9be7ff, krag: 0x9bffe6, domek: 0xffe08a, galaz: 0xffe08a,
  luk: 0xffe08a, oczko: 0x9bffe6, tiara: 0xccb6ff, kociol: 0xa8ffd0, jajo: 0xffb48a, drzwi: 0xffe9a8, ksiezyc: 0xfff2b8, lewitujacy: 0x9bffe6 };
/** Z czego leci para albo dym. */
const PARUJE = new Set(['kociolek', 'samowar', 'traktor', 'kret', 'slimak', 'organy', 'batyskaf']);

export class Dekoracje {
  readonly widoki = new Map<string, WidokWejscia>();
  private nastepne = 0;

  private iskry: Phaser.GameObjects.Graphics;
  private para = 0;

  constructor(private scene: Phaser.Scene, private city: CityMap, private mapa: MapRenderer) {
    this.iskry = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
  }

  update(hx: number, hy: number, now: number, ciemno = 0) {
    if (now >= this.nastepne) {
      this.nastepne = now + 500;
      const v = this.scene.cameras.main.worldView, mx = 90;
      const chce = new Set<string>();
      for (const w of dekoracjeW(this.city, { x0: Math.min(v.x, hx - 80) - mx, y0: Math.min(v.y, hy - 80) - mx, x1: Math.max(v.right, hx + 80) + mx, y1: Math.max(v.bottom, hy + 80) + mx })) {
        chce.add(w.id);
        if (!this.widoki.has(w.id)) this.widoki.set(w.id, new WidokWejscia(this.scene, w, this.mapa, () => (this.scene.cameras.main as Phaser.Cameras.Scene2D.Camera & { quarter?: number }).quarter ?? 0));
      }
      for (const [id, q] of this.widoki) if (!chce.has(id)) { q.destroy(); this.widoki.delete(id); }
    }
    for (const q of this.widoki.values()) q.update(hx, hy, now, ciemno);
    this.zycie(now, ciemno);
  }

  /** Świetliki przy bajkowych miejscach (nocą wyraźne, w dzień ledwo widać) i para z porzuconego kotła. */
  private zycie(now: number, ciemno: number) {
    const g = this.iskry.clear(), widok = this.scene.cameras.main.worldView;
    let gleb = -1e7;
    for (const { w, img } of this.widoki.values()) {
      const x = w.x / G, y = w.y / G;
      if (!img.visible || x < widok.x - 20 || x > widok.right + 20 || y < widok.y - 20 || y > widok.bottom + 30) continue;
      const barwa = BAJKOWE[w.typ];
      if (barwa !== undefined) {
        gleb = Math.max(gleb, img.depth);
        for (let i = 0; i < 6; i++) {
          const t = now / (2600 + i * 410) + i * 2.3 + w.seed, mig = Math.max(0, Math.sin(now / (520 + i * 70) + i * 1.9));
          const px = Math.round((x - 2 + Math.cos(t) * (6 + i * 1.7)) * G) / G, py = Math.round((y - 7 + Math.sin(t * 1.4 + i) * 5 - (i % 3) * 2) * G) / G;
          g.fillStyle(barwa, mig * (0.3 + 0.7 * ciemno)).fillRect(px, py, 1 / G, 1 / G);
          g.fillStyle(barwa, mig * (0.06 + 0.22 * ciemno)).fillRect(px - 1 / G, py, 3 / G, 1 / G).fillRect(px, py - 1 / G, 1 / G, 3 / G);
        }
      } else if (PARUJE.has(w.typ) && now > this.para && this.scene.textures.exists('loch-kurz')) {
        this.para = now + 900 + Math.random() * 1700;
        const c = this.scene.add.image(img.x - img.displayOriginX / G + img.width / G * 0.55, img.y - img.displayOriginY / G, 'loch-kurz', 0).setScale(1 / G).setDepth(img.depth + 0.3).setAlpha(0);
        this.scene.tweens.add({ targets: c, y: c.y - 11, x: c.x + 4, alpha: { from: 0.75, to: 0 }, duration: 1500, onUpdate: (tw) => { if (tw.progress > 0.45) c.setFrame(1); }, onComplete: () => c.destroy() });
      }
    }
    // Nocą nad warstwą ciemności, żeby było je widać z daleka.
    this.iskry.setDepth(ciemno > 0.2 ? 999_950 : gleb + 0.4);
  }

  /** Najbliższa dekoracja danego rodzaju (px mapy), dla odgłosów; `magia` i `para` = cała grupa. */
  najblizsza(typ: string, x: number, y: number) {
    const pasuje = (t: string) => typ === 'magia' ? t in BAJKOWE : typ === 'para' ? PARUJE.has(t) : t === typ;
    let best: { d: number; dx: number } | null = null;
    for (const { w } of this.widoki.values()) if (pasuje(w.typ)) { const dx = w.x / G - x, d = Math.hypot(dx, w.y / G - y); if (!best || d < best.d) best = { d, dx }; }
    return best;
  }

  swiatla() { return [...this.widoki.values()].flatMap((v) => v.zrodlo() ?? []); }

  destroy() { this.iskry.destroy(); for (const q of this.widoki.values()) q.destroy(); this.widoki.clear(); }
}
