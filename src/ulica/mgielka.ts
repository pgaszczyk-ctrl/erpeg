import type Phaser from 'phaser';
import { RUCH_ULICY } from '../content/ruchUlicy';

/** One step of coming out of / going into the mist, 0…1. */
export const zmglij = (alfa: number, widac: boolean, dt: number) =>
  Math.max(0, Math.min(1, alfa + (widac ? 1 : -1) * dt / RUCH_ULICY.mgla.wzrokS));

/** How much of a person shows right now (written by LudzieChibi, read for what they carry: umbrella, sign). */
export const alfaLudzi = new WeakMap<object, number>();

/** Sprites that fade when they come into sight or leave it. Not for people swapped in place (duels, sparring). */
export const zMgla = <T extends Phaser.GameObjects.GameObject>(s: T) => { s.setData('mgla', 1); return s; };

const KLUCZ = 'mgielka';
/** Someone goes into a house: a small soft cloud swells and thins out over a second while the person fades. */
export function rozplyn(scene: Phaser.Scene, s: Phaser.GameObjects.Sprite) {
  if (!scene.textures.exists(KLUCZ)) {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d')!;
    for (const [x, y, r] of [[16, 19, 12], [9, 21, 8], [23, 21, 8], [15, 11, 8]]) {
      const w = g.createRadialGradient(x, y, 0, x, y, r);
      w.addColorStop(0, 'rgba(232,228,214,.5)');
      w.addColorStop(1, 'rgba(232,228,214,0)');
      g.fillStyle = w;
      g.fillRect(0, 0, 32, 32);
    }
    scene.textures.addCanvas(KLUCZ, c);
  }
  const ms = RUCH_ULICY.mgla.domS * 1000;
  scene.tweens.add({ targets: s, alpha: 0, duration: ms, onComplete: () => s.setVisible(false) });
  const m = scene.add.image(s.x, s.y - 5, KLUCZ).setDepth(s.depth + 0.5).setAlpha(0).setScale(0.6);
  scene.tweens.add({ targets: m, scale: 1.1, duration: ms, onComplete: () => m.destroy() });
  scene.tweens.add({ targets: m, alpha: 0.9, duration: ms / 2, yoyo: true });
}
