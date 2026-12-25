import Phaser from 'phaser';
import { rotate } from '../map/obrot';
import { tx } from '../i18n';

// Bounded, short-lived world effects. Screen size stays readable at every map zoom.
// 'hit' = damage the hero deals (a small quiet number, golden for a strong blow; the comic star only for a critical);
// 'miss' = the grey PUDŁO bubble; 'rana' = damage the hero takes (plain red numbers sinking from him, no star),
// so the two can never be mistaken for each other (owner, 20 Nov 2026).
const bursts = new WeakMap<Phaser.Scene, Phaser.GameObjects.Container[]>();
export interface BurstOpcje {
  nad?: number;
  mocny?: boolean; krytyk?: boolean;
  /** A small word under the number (content/zywioly.ts: SŁABOŚĆ! / odporny / ODPORNY) in the element's colour. */
  dopisek?: string | null; kolorDopisku?: number; slaby?: boolean;
}
const MAKS = 12;

function liczba(n: number) {
  if (n >= 10 || Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
  return (Math.round(n * 10) / 10).toLocaleString('pl-PL');
}

export function comicBurst(scene: Phaser.Scene, x: number, y: number, kind: 'hit' | 'miss' | 'rana', damage = 0, o: BurstOpcje = {}) {
  if (kind !== 'miss' && (!Number.isFinite(damage) || damage <= 0)) return;
  let list = bursts.get(scene);
  if (!list) { list = []; bursts.set(scene, list); }
  if (list.length >= MAKS) { const old = list.shift()!; scene.tweens.killTweensOf(old); old.destroy(); }
  const krytyk = kind === 'hit' && !!o.krytyk, mocny = kind === 'hit' && !krytyk && !!o.mocny;
  // Only a critical keeps the comic star (owner, 25 Dec 2026: other damage „może być, ale mniej widoczne”): an ordinary
  // blow is a small half-transparent number, a strong one a little bigger and golden, a miss a small grey word.
  const chybienie = kind === 'miss' && !o.dopisek;
  const cichy = (kind === 'hit' && !krytyk) || chybienie;
  const size = krytyk ? 1.7 : mocny ? 0.85 : kind === 'hit' ? (o.dopisek ? 0.85 : 0.62) : kind === 'rana' ? 0.95 : chybienie ? 0.8 : 1;
  const zoom = Math.max(1, scene.cameras.main.zoom);
  const rounded = Math.round(damage);
  const plain = cichy || kind === 'rana';
  const text = kind === 'miss' ? (o.dopisek ?? tx('PUDŁO', 'MISS')) : kind === 'rana' ? `-${liczba(damage)}` : `${rounded}${plain ? '' : '!'}`;
  const kolor = chybienie ? '#d9dbe2' : kind === 'miss' ? '#373a45' : mocny ? '#ffd76a' : kind === 'rana' ? '#ff4a3d' : krytyk ? '#7a1d0e' : plain ? '#fff1c9' : '#a4291f';
  const label = scene.add.text(0, 0, text, {
    fontFamily: '"Comic Neue", "Trebuchet MS", sans-serif', fontStyle: 'bold',
    fontSize: kind === 'miss' ? '16px' : kind === 'rana' ? '19px' : '23px', color: kolor,
    stroke: plain ? (kind === 'rana' ? '#1e0a0a' : '#291b12') : undefined, strokeThickness: plain ? 3 : 0, resolution: 2,
  }).setOrigin(.5);
  const w = plain ? label.width : Math.max(44, label.width + 20), h = plain ? label.height : kind === 'miss' ? 31 : 42;
  const g = scene.add.graphics();
  if (!plain) {
    const points: Phaser.Math.Vector2[] = [];
    const ramion = krytyk ? 12 : 10;
    for (let i = 0; i < ramion * 2; i++) {
      const angle = i * Math.PI / ramion, r = i % 2 ? (krytyk ? .62 : .74) : 1;
      points.push(new Phaser.Math.Vector2(Math.cos(angle) * w / 2 * r, Math.sin(angle) * h / 2 * r));
    }
    g.fillStyle(0x19171b).fillPoints(points.map(p => new Phaser.Math.Vector2(p.x + 2, p.y + 3)), true);
    g.fillStyle(kind === 'miss' ? 0xe9edf1 : krytyk ? 0xff9a2e : 0xffdf77).fillPoints(points, true);
    if (krytyk) g.fillStyle(0xffe27a).fillPoints(points.map(p => new Phaser.Math.Vector2(p.x * .62, p.y * .62)), true);
    g.lineStyle(2.5, 0x19171b).strokePoints(points, true);
  }
  // Keep adjacent hits/misses legible instead of painting one number over another: try above, then to the sides.
  // The anchor is in world coordinates. Offsets and animation live in screen axes,
  // so even a turn during a critical hit preserves its wobble and upward motion.
  const q = (scene.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?:number}).quarter ?? 0;
  let top = -(o.nad ?? 0), left = 0;
  const zajete = (bx: number, by: number) => list!.some(anchor => {
    const p = rotate(anchor.x - x, anchor.y - y, q);
    const b = anchor.first as Phaser.GameObjects.Container;
    return Math.abs((p.x + b.x - bx) * zoom) < (b.getData('comicWidth') + w * size) / 2 + 4
      && Math.abs((p.y + b.y - by) * zoom) < (b.getData('comicHeight') + h * size) / 2 + 4;
  });
  for (let i = 0; i < 6 && zajete(left, top); i++) {
    if (i % 2 === 0) top -= (h * size + 6) / zoom;
    else left = (i % 4 === 1 ? 1 : -1) * (w * size * .6) / zoom;
  }
  const parts: Phaser.GameObjects.GameObject[] = [g, label];
  if (o.dopisek && kind === 'hit') {
    const kolor = '#' + (o.kolorDopisku ?? 0xffffff).toString(16).padStart(6, '0');
    parts.push(scene.add.text(0, h / 2 + 2, o.dopisek, {
      fontFamily: '"Comic Neue", "Trebuchet MS", sans-serif', fontStyle: 'bold', fontSize: o.slaby ? '15px' : '12px',
      color: o.slaby ? kolor : '#c9c4ba', stroke: '#19171b', strokeThickness: 3, resolution: 2,
    }).setOrigin(.5, 0));
  }
  const b = scene.add.container(left, top, parts).setScale(.82 * size / zoom);
  const anchor = scene.add.container(x, y, [b]).setDepth(1_060_000 + (krytyk ? 2 : mocny ? 1 : 0)).setData('dymek', true);
  // „SŁABOŚĆ!” / „ODPORNY” must stay readable.
  if (cichy) b.setAlpha(mocny || o.dopisek ? .85 : .6);
  b.setData({ comicWidth: w * size, comicHeight: h * size });
  anchor.setName(`comic-${kind}:${text}`); list.push(anchor);
  anchor.once('destroy', () => { scene.tweens.killTweensOf(b); const i = list!.indexOf(anchor); if (i >= 0) list!.splice(i, 1); });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) b.setScale(size / zoom);
  else if (krytyk || mocny) {
    // A punch: overshoot, settle, a short wobble.
    b.setScale(.5 * size / zoom);
    scene.tweens.add({ targets: b, scale: size * 1.18 / zoom, duration: 90, ease: 'Back.Out',
      onComplete: () => { if (b.active) scene.tweens.add({ targets: b, scale: size / zoom, duration: 120, ease: 'Sine.Out' }); } });
    if (krytyk) scene.tweens.add({ targets: b, angle: { from: -9, to: 0 }, duration: 260, ease: 'Elastic.Out' });
  } else scene.tweens.add({ targets: b, scale: size / zoom, duration: 105, ease: 'Back.Out' });
  // The hero's wounds sink and drift aside; the hero's blows rise.
  const dy = reduced ? 0 : (kind === 'rana' ? 16 : -(krytyk ? 32 : cichy ? 15 : 25)) / zoom;
  const dx = reduced || kind !== 'rana' ? 0 : 6 / zoom;
  scene.tweens.add({ targets: b, y: b.y + dy, x: b.x + dx, alpha: 0, delay: krytyk ? 420 : mocny ? 260 : cichy ? 160 : 280, duration: cichy ? 340 : 460, ease: 'Sine.In', onComplete: () => anchor.destroy() });
}
