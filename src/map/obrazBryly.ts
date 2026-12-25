// Bryła z silnika (src/dekoracje/sprzety.ts) jako zwykły obrazek w świecie: obozy, forty. Rysunek liczy się w tle,
// do tego czasu obrazek jest przezroczysty. Skala 1/2, kotwica = punkt na ziemi, pełne piksele świata.
import * as Phaser from 'phaser';
import { ziemiaWTle, type ObrazWejscia } from './Podloze09';
import { GEN_DOTS } from './ziemia09';
import type { Sprzet } from './sprzetyZiemia';

type Bryla = Pick<Sprzet, 'typ' | 'kat' | 'seed' | 'skala'>;
const gotowe = new Map<string, ObrazWejscia>(), trwa = new Map<string, Promise<ObrazWejscia>>();
const kluczBryly = (b: Bryla) => `sprz:${b.typ}:${b.seed}:${b.kat.toFixed(2)}:${b.skala ?? 1}`;

/** Rysunek w tle (raz na stronę gry). */
export function wczytajBryle(b: Bryla) {
  const k = kluczBryly(b);
  let p = trwa.get(k);
  if (!p) { trwa.set(k, p = ziemiaWTle().sprzet(b, 0, 0).then((o) => { gotowe.set(k, o); return o; })); p.catch(() => trwa.delete(k)); }
  return p;
}
/** Pokazuje bryłę na obrazku, jeśli jest gotowa (klatki animacji). */
export function pokazBryle(im: Phaser.GameObjects.Image, b: Bryla) {
  const k = kluczBryly(b), o = gotowe.get(k), tx = im.scene?.textures;
  if (!o || !tx) return false;
  if (!tx.exists(k)) tx.addCanvas(k, o.obraz)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  if (im.texture.key !== k) im.setTexture(k).setDisplayOrigin(o.ox, o.oy);
  if (!im.alpha) im.setAlpha(1);
  return true;
}
export function postawBryle(scene: Phaser.Scene, b: Bryla, x: number, y: number, glebia: number) {
  const im = scene.add.image(Math.round(x * GEN_DOTS) / GEN_DOTS, Math.round(y * GEN_DOTS) / GEN_DOTS, '__DEFAULT').setScale(1 / GEN_DOTS).setDepth(glebia).setAlpha(0).setName(`sprzet:${b.typ}`);
  if (!pokazBryle(im, b)) void wczytajBryle(b).then(() => { if (im.scene) pokazBryle(im, b); }).catch(() => undefined);
  return im;
}
