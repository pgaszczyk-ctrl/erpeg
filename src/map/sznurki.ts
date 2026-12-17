import type Phaser from 'phaser';
import type { Podworko } from './podworka';
import { rotate } from './obrot';
import { stopa } from './oznaczenia';

const tusz = '#302332';
const stroje = [
  ['..##..##..', '.###oo###.', '##oooooo##', '##oooooo##', '..oooooo..', '..oooooo..', '..oooooo..', '..######..'],
  ['########', 'ooooooo#', 'ooooooo#', 'ooo##oo#', 'ooo..oo#', 'ooo..oo#', 'ooo..oo#', '###..###'],
  ['#######', 'oooooo#', 'oooooo#', 'oooooo#', 'oooooo#', 'oooooo#', '#######'],
  ['####', 'ooo#', 'ooo#', 'ooo#', 'ooo###', 'ooooo#', '#####'],
];

/** Shared pixel atlas. Only the free ends of the cloth move, never the pegs or supports. */
function atlas(scene: Phaser.Scene, p: Podworko, q: number, snow: boolean) {
  const d = rotate(p.dx, p.dy, q);
  const x = Math.abs(d.x) * 2,
    y = Math.sign(d.x) * d.y * 2;
  const variant = p.plot ? 'plot' : (d.x < 0 ? 'r' : 'f') + (p.seed % 3);
  const key = 'podworko-' + [variant, x, y, +snow].join('-');
  if (scene.textures.exists(key)) return key;
  const frames = p.plot ? 1 : 3;
  const tex = scene.textures.createCanvas(key, 96 * frames, 128)!;
  const c = tex.getContext();
  const r = (u: number, v: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(u), Math.round(v), w, h);
  };
  const pal = [
    ['#efe3bb', '#bc957f'],
    ['#be6151', '#823b42'],
    ['#64a4aa', '#356177'],
    ['#dbab53', '#905632'],
    ['#8294bb', '#4c4a71'],
  ];
  for (let f = 0; f < frames; f++) {
    tex.add('f' + f, 0, f * 96, 0, 96, 128);
    c.setTransform(1, 0, 0, 1, 48 + f * 96, 83);
    const h = p.plot ? 15 : 40;
    const post = (t: number) => {
      const u = x * t,
        v = y * t;
      r(u - 2, v - 1, 10, 4, '#3524384a');
      r(u - 2, v - h - 3, 5, h + 2, tusz);
      r(u - 1, v - h - 2, 3, h, '#794230');
      r(u - 1, v - h - 2, 1, h, '#dc9d58');
      r(u - 3, v - h - 4, 7, 5, tusz);
      r(u - 2, v - h - 3, 5, 2, snow ? '#eff4ff' : '#efa958');
      r(u - 2, v - h, 4, 1, '#b57639');
      stopa(c, u, v, snow ? 'snieg' : 'murawa');
    };
    post(y > 0 ? -1 : 1);
    const sag = (t: number) => 6 * (1 - t * t);
    for (let u = -x; u <= x; u++) {
      const t = u / x,
        v = y * t - h;
      if (p.plot) {
        for (const z of [1, 8]) {
          r(u, v + z, 1, 6, tusz);
          r(u, v + z + 1, 1, 3, '#98573a');
          r(u, v + z + 1, 1, 1, snow ? '#ecf5ff' : '#e2ab6a');
        }
      } else {
        r(u, v + sag(t), 1, 4, tusz);
        r(u, v + sag(t) + 1, 1, 1, '#c79a69');
      }
    }
    if (p.plot) post(0);
    else
      for (let j = 0; j < 4; j++) {
        const t = Math.sign(d.x) * (j - 1.5) * 0.45;
        const shape = stroje[(j + (p.seed % 3)) % 4],
          color = pal[(j + (p.seed % 3)) % pal.length];
        const width = x === 36 ? 1.5 : 0.85;
        const u = x * t,
          v = y * t - h + sag(t) + 2;
        // Foreshorten each garment at a steep angle, leaving the hem hanging vertically.
        for (const shade of [true, false])
          for (let b = 0; b < shape.length; b++) {
            const row = shape[b],
              wind = Math.round(((f - 1) * b * b) / 28);
            for (let a = 0; a < row.length; a++) {
              if (row[a] === '.') continue;
              const z = (a - row.length / 2) * width;
              const top = v + ((z * y) / x) * 0.76 + 2 * b;
              if (shade) r(u + z + wind - 1, top - 1, 4, 4, tusz);
              else r(u + z + wind, top, 2, 2, row[a] === '#' || a % 5 === 1 ? color[1] : color[0]);
            }
          }
        for (const z of [-2, 2]) {
          const a = u + z * width;
          r(a, (y * a) / x - h + sag(a / x) - 1, 2, 5, '#875232');
          r(a, (y * a) / x - h + sag(a / x) - 1, 1, 3, '#ffe392');
        }
      }
    post(y > 0 ? 1 : -1);
  }
  tex.refresh();
  return key;
}

export type Ozdoba = { p: Podworko; img: Phaser.GameObjects.Image; q: number; snow: boolean; frame: number };
export function postaw(scene: Phaser.Scene, p: Podworko, q: number, snow: boolean): Ozdoba {
  // Draw under actors and signs even when walking between the supports.
  const img = scene.add
    .image(p.x, p.y, atlas(scene, p, q, snow), 'f0')
    .setOrigin(0.5, 83 / 128)
    .setScale(0.5)
    .setDepth(-900000);
  return { p, img, q, snow, frame: 0 };
}

export function wiatr(o: Ozdoba, now: number, q: number, cam: Phaser.Geom.Rectangle, wind: number) {
  const { p, img } = o;
  const near = p.x > cam.left - 28 && p.x < cam.right + 28 && p.y > cam.top - 28 && p.y < cam.bottom + 45;
  if (img.visible !== near) img.setVisible(near);
  if (!near) return;
  if (o.q !== q) {
    o.q = q;
    img.setTexture(atlas(img.scene, p, q, o.snow), 'f' + o.frame);
  }
  if (p.plot) return;
  const k = Math.floor(now / Math.max(145, 380 - wind * 17) + p.seed) % 4;
  const frame = wind < 0.5 ? 1 : k === 3 ? 1 : k;
  if (frame !== o.frame) {
    img.setFrame('f' + frame);
    o.frame = frame;
  }
}
