import type Phaser from 'phaser';
import type { CityMap } from './CityMap';
import type { MapRenderer } from './MapRenderer';

type Ctx = CanvasRenderingContext2D;
type Grunt = 'murawa' | 'bruk' | 'ziemia' | 'szron' | 'snieg';
const tusz = '#1e1a24';

export function grunt(map: CityMap, view: MapRenderer, x: number, y: number): Grunt {
  if (view.sniegW(x, y) > 0.25) return 'snieg';
  const s = map.surfaceAt(x, y);
  if (s === 'asfalt' || s === 'sciezka') return 'bruk';
  if (s !== 'trawa' && s !== 'las') return 'ziemia';
  return view.poraW(x, y) === 'zima' ? 'szron' : 'murawa';
}

function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

/** Ground plane in picture pixels, with a dark core immediately under the socket. */
export function stopa(c: Ctx, x: number, y: number, g: Grunt) {
  const r = (u: number, v: number, w: number, h: number, k: string) => rect(c, x + u, y + v, w, h, k);
  r(-5, -1, 14, 4, '#22192e47');
  r(-3, 0, 9, 3, '#20162680');
  r(-4, -4, 8, 6, tusz);
  r(-3, -3, 6, 4, '#735051');
  r(-3, -3, 5, 2, '#dba15a');
  r(-3, -1, 2, 2, '#a16c46');
  r(-2, -4, 4, 1, '#ffe19b');
  if (g === 'snieg') {
    r(-6, 0, 5, 3, '#a4b9d1');
    r(-5, -1, 4, 2, '#fafcff');
    r(2, 1, 5, 2, '#dce8f4');
  } else if (g === 'murawa' || g === 'szron') {
    const k = g === 'murawa' ? '#9eb651' : '#d8cca7';
    r(-6, -2, 1, 3, k);
    r(-5, 0, 2, 3, '#526237');
    r(-3, -1, 1, 3, k);
    r(4, 1, 2, 1, k);
  } else {
    r(-6, 1, 2, 1, g === 'bruk' ? '#a4a0a1' : '#bd9659');
    r(4, -2, 2, 2, g === 'bruk' ? '#65606b' : '#987551');
  }
}

// Read the bearing only after the tile arrives. Both faces carry the same map.
// Limit foreshortening so that a board seen along the road still has a legible note.
export function osTablicy(map: CityMap, x: number, y: number) {
  const l = map.kierunekDrogi(x, y, 48);
  const a = l ? Math.atan2(l.dy, l.dx) : 0.42;
  const seed = (Math.imul(Math.round(x),73856093) ^ Math.imul(Math.round(y),19349663)) >>> 0;
  return Math.floor((a + ((seed % 11)-5)*.02) / (Math.PI / 8)) & 3;
}

export function rzutTablicy(os: number, q: number) {
  const side = (os + 2 * q) & 3;
  const dir = side < 2 ? 1 : -1;
  const steep = side === 1 || side === 2;
  const w = steep ? 34 : 42;
  const rise = (x: number) => dir * Math.round((x - 32) * (steep ? 0.53 : 0.19));
  return { side, dir, w, rise };
}

export function grafikaTablicy(scene: Phaser.Scene, key: string, os: number, q: number, g: Grunt, note: boolean) {
  const { side, dir, w, rise } = rzutTablicy(os, q);
  const name = key + '-' + side + '-' + g;
  if (scene.textures.exists(name)) return name;
  const tex = scene.textures.createCanvas(name, 64, 72)!;
  const c = tex.getContext();
  const r = (x: number, y: number, w: number, h: number, k: string) => rect(c, x, y, w, h, k);
  const brass = '#cd8b3d',
    light = '#ffe299',
    rim = '#77402d';
  // Soft shadow cast to the lower right, separate contact shadows at the feet.
  for (let i = 0; i < w - 6; i++) {
    const x = 35 - w / 2 + i;
    r(x + 4, 57 + rise(x), 1, 5, '#27203635');
  }
  // The posts start on the same axis as the wooden face.
  for (const x of [32 - w / 2 + 6, 32 + w / 2 - 6]) {
    const y = 58 + rise(x);
    r(x - 2, y - 26, 5, 24, tusz);
    r(x - 1, y - 25, 3, 22, rim);
    r(x - 1, y - 25, 1, 22, light);
    r(x - 2, y - 10, 5, 3, tusz);
    r(x - 1, y - 9, 3, 1, brass);
    stopa(c, x, y, g);
  }
  // Extrude the case towards the back, including the underside of the copper eave.
  for (let d = 5; d >= 0; d--)
    for (let i = 0; i < w + 4; i++) {
      const x = 30 - w / 2 + i,
        y = 18 + rise(x);
      r(x + dir * d, y - d, 1, 24, d === 5 || d === 0 ? tusz : rim);
      r(
        x + dir * d,
        y - d - 2,
        1,
        3,
        d === 5 || d === 0 || i === 0 || i === w + 3 ? tusz : g === 'snieg' ? '#ebf3fa' : d > 2 ? '#cc7950' : '#eeab63',
      );
    }
  for (let i = 0; i < w; i++) {
    const x = 32 - w / 2 + i,
      y = 18 + rise(x);
    r(x, y, 1, 23, i === 0 || i === w - 1 ? tusz : brass);
    if (i < 2 || i >= w - 2) continue;
    r(x, y + 1, 1, 1, light);
    r(x, y + 3, 1, 18, '#492631');
    for (let j = 0; j < 3; j++) r(x, y + 4 + j * 6, 1, 5, j === 1 ? '#70402b' : '#865236');
    const u = i / w;
    if (u > 0.22 && u < 0.74) r(x, y + 6 + Math.round(2 * Math.cos(u * 11)), 1, 10, '#573425');
    r(x, y + 13 + Math.round(2 * Math.sin(u * 8)), 1, 1, '#e4ad62');
    if (i === w / 2 || i === w / 2 + 1) r(x, y + 4, 1, 16, '#c38b4e');
    if (i < 11) r(x, y + 17 - (i % 3 === 0 ? 1 : 0), 1, 2, '#68abc1');
    if (i === 3 || i === w - 4) for (const dy of [2, 20]) r(x, y + dy, 2, 2, light);
  }
  r(34, 26, 4, 5, tusz);
  r(35, 27, 2, 3, '#ff6345');
  // Cog crest and riveted, curled note.
  r(27, 8, 10, 9, tusz);
  r(25, 10, 14, 5, tusz);
  r(29, 6, 6, 13, tusz);
  r(28, 9, 8, 7, brass);
  r(26, 11, 12, 3, brass);
  r(30, 7, 4, 11, brass);
  r(29, 9, 5, 2, light);
  r(30, 11, 4, 4, tusz);
  r(31, 12, 2, 2, '#83402e');
  if (note) {
    const x = 33 - w / 2,
      y = 18 + rise(x + 5);
    r(x + 2, y + 2, 14, 16, '#2a192391');
    r(x, y, 14, 16, tusz);
    r(x + 1, y + 1, 12, 14, '#f9e6b6');
    r(x + 2, y + 1, 2, 3, rim);
    r(x + 2, y + 1, 2, 1, light);
    for (const dy of [6, 8, 11]) r(x + 3, y + dy, dy === 11 ? 5 : 8, 1, '#8a6852');
    r(x + 10, y + 12, 3, 3, '#bc4736');
    r(x + 1, y + 14, 6, 1, '#c4a47b');
  }
  tex.refresh();
  return name;
}
