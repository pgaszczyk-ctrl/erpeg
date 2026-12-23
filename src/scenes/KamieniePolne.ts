// Stones on ploughed fields (owner, 7 Dec 2026: „kamienie leżą na ziemi, bez obwódki, ale żeby można było na nich zrobić
// akcję; to nie ma być powszechna wiedza, tylko jak ktoś wie, to zrobi i podniesie; podnoszenie trwa 0,67 s”).
// Nothing is stored: per world cell of KAMIENIE_POLNE.komorkaPx on a farmland area, with a fixed hash, a small lump
// lies on the soil – drawn by code in whole world pixels, NW light, a soft shadow, no ink outline, so it reads as part
// of the ground. ACT (GameScene, hidden target: no frame, no label) picks it up into the backpack as a „nieznany
// kamień”. What a stone really is (granite, pebble, arkion, a geode…) is decided by analysis – another session.
// Picked stones stay gone until the next login (like felled trees).
import Phaser from 'phaser';
import type { CityMap } from '../map/CityMap';
import { hash } from '../gen/wspolne';
import { kluczKratki, kratki, type Kratka } from '../map/sektory';

export const KAMIENIE_POLNE = {
  /** World cell (map px) holding at most one stone, and the chance it does. */
  komorkaPx: 14,
  szansa: 0.07,
  /** Stones are kept within this distance of the hero (map px); planned again when he moves a block. */
  promienPx: 320,
  blokPx: 48,
  /** Picking one up (ms) – owner's 0.67 s. */
  podniesMs: 670,
  /** ACT reach (map px): close, you bend down for it. */
  zasiegPx: 13,
};

/** Rock looks: base tones dark → light, speckle colour (granite), how round. */
const WYGLADY: { tony: string[]; plamki?: string; okragly: number }[] = [
  { tony: ['#4f4c50', '#6e6a6c', '#8b8686', '#a9a3a0'], plamki: '#2f2c30', okragly: 0.6 }, // grey granite
  { tony: ['#6b6258', '#8c8274', '#aaa08e', '#c6bca8'], okragly: 0.95 },                    // river pebble
  { tony: ['#5e4a44', '#7c625a', '#987a6e', '#b49484'], plamki: '#3e2e2a', okragly: 0.7 },   // reddish granite
  { tony: ['#6e5a3a', '#8e7650', '#aa9266', '#c2ac7e'], okragly: 0.75 },                     // ochre sandstone
  { tony: ['#3a3a40', '#4c4c54', '#62626a', '#7a7a82'], okragly: 0.8 },                      // dark basalt
  { tony: ['#7a7a74', '#96968e', '#b2b2a8', '#cfcfc4'], plamki: '#5e5e58', okragly: 0.85 },  // pale limestone
];

/** A stone picture: `szer` world px wide, base at the bottom middle; returns the canvas. */
export function obrazKamieniaPolnego(wyglad: number, szer: number, seed: number): HTMLCanvasElement {
  const W = WYGLADY[wyglad % WYGLADY.length];
  const w = szer, h = Math.max(2, Math.round(szer * (0.55 + 0.15 * hash(seed, 1, 3))));
  const c = document.createElement('canvas');
  c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d')!;
  const tony = W.tony;
  const nier = 1 - W.okragly;
  const wnetrze = (i: number, j: number) => {
    const dx = (i + 0.5 - w / 2) / (w / 2), dy = (j + 0.5 - h / 2) / (h / 2);
    const kat = Math.atan2(dy, dx);
    const r = 1 + nier * 0.45 * (Math.sin(kat * 3 + seed) * 0.6 + Math.sin(kat * 5 + seed * 1.7) * 0.4);
    return { d: (dx * dx + dy * dy) / (r * r), dx, dy };
  };
  // Shadow first: the same shape one px right and down, dark and half see-through (it sits on the soil).
  g.fillStyle = 'rgba(30, 22, 16, 0.45)';
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (wnetrze(i, j).d <= 1) g.fillRect(i + 1, j + 1, 1, 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const { d, dx, dy } = wnetrze(i, j);
    if (d > 1) continue;
    // NW light, a little noise; the lower edge darkest (it sinks into the soil).
    let v = -(dx * 0.65 + dy * 0.85) + (hash(i, j, seed) - 0.5) * 0.35;
    if (dy > 0.55 && d > 0.55) v -= 0.6;
    const k = v > 0.45 ? 3 : v > 0 ? 2 : v > -0.45 ? 1 : 0;
    g.fillStyle = W.plamki && hash(i, j, seed + 9) < 0.14 ? W.plamki : tony[k];
    g.fillRect(i, j, 1, 1);
  }
  return c;
}

interface Kamien { id: string; x: number; y: number; img: Phaser.GameObjects.Image }

/** Stones picked during this page's login – they come back next time. */
const PODNIESIONE = new Set<string>();

export class KamieniePolne {
  private kamienie = new Map<string, Kamien>();
  private komorki = new Map<string, { x: number; y: number; w: number; s: number } | null>();
  private blok = '';
  /** Some cells were skipped (map not loaded yet): plan again on the next frame. */
  private niegotowe = false;
  private zniszczony = false;

  constructor(private scene: Phaser.Scene, private city: CityMap) {
    ikonaKamienia(scene);
    scene.events.once('shutdown', () => this.destroy());
  }

  /** Is there a stone in this cell, and where (planned once, from the map). */
  private komorka(q: Kratka) {
    const { cx, cy, kx, ky } = q, k = kluczKratki(this.city, q);
    if (this.komorki.has(k)) return this.komorki.get(k)!;
    const K = KAMIENIE_POLNE.komorkaPx;
    // Not cached until the map there is loaded (else an unloaded tile would say „no field” for good).
    if (!this.city.ready({ x0: cx * K, y0: cy * K, x1: (cx + 1) * K, y1: (cy + 1) * K })) { this.niegotowe = true; return null; }
    let v: { x: number; y: number; w: number; s: number } | null = null;
    if (hash(kx, ky, 4711) < KAMIENIE_POLNE.szansa) {
      const x = (cx + 0.15 + 0.7 * hash(kx, ky, 11)) * K, y = (cy + 0.15 + 0.7 * hash(kx, ky, 12)) * K;
      if (this.city.surfaceAt(x, y) === 'pole') { // fields and allotments (bare dug soil in winter)
        const s = Math.floor(hash(kx, ky, 13) * 1e6);
        v = { x, y, w: 4 + Math.floor(hash(kx, ky, 14) * 4), s };
      }
    }
    if (this.komorki.size > 60000) this.komorki.clear();
    this.komorki.set(k, v);
    return v;
  }

  update(hx: number, hy: number) {
    if (this.zniszczony || this.city.loch) return;
    const B = KAMIENIE_POLNE.blokPx, blok = `${Math.floor(hx / B)},${Math.floor(hy / B)}`;
    if (blok === this.blok && !this.niegotowe) return;
    this.blok = blok;
    this.niegotowe = false;
    const K = KAMIENIE_POLNE.komorkaPx, R = KAMIENIE_POLNE.promienPx;
    const chce = new Set<string>();
    for (const q of kratki(this.city, K, hx - R, hy - R, hx + R, hy + R)) {
        const { kx, ky } = q, id = `kp:${q.id}:${kx},${ky}`;
        if (PODNIESIONE.has(id)) continue;
        const v = this.komorka(q);
        if (!v) continue;
        chce.add(id);
        if (this.kamienie.has(id)) continue;
        const wyglad = Math.floor(hash(kx, ky, 15) * WYGLADY.length);
        const key = `kamien-pole-${wyglad}-${v.w}-${v.s % 4}`;
        if (!this.scene.textures.exists(key)) this.scene.textures.addCanvas(key, obrazKamieniaPolnego(wyglad, v.w, v.s % 4 + wyglad * 7));
        this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        // Base at the stone's spot; half a map px per picture px (world pixels), flat on the ground.
        const img = this.scene.add.image(v.x, v.y, key).setOrigin(0.5, 1).setScale(0.5).setDepth(v.y - 10).setFlipX(hash(kx, ky, 16) < 0.5);
        this.kamienie.set(id, { id, x: v.x, y: v.y, img });
      }
    for (const [id, k] of this.kamienie) if (!chce.has(id)) { k.img.destroy(); this.kamienie.delete(id); }
  }

  /** Stones within `r` map px (ACT targets). */
  blisko(x: number, y: number, r: number): Kamien[] {
    const out: Kamien[] = [];
    for (const k of this.kamienie.values()) if (Math.abs(k.x - x) < r && Math.abs(k.y - y) < r) out.push(k);
    return out;
  }

  /** Picked up: gone from the field until the next login. */
  podnies(id: string) {
    PODNIESIONE.add(id);
    const k = this.kamienie.get(id);
    if (!k) return;
    this.scene.tweens.add({ targets: k.img, y: k.img.y - 3, alpha: 0, duration: 220, onComplete: () => k.img.destroy() });
    this.kamienie.delete(id);
  }

  destroy() {
    if (this.zniszczony) return;
    this.zniszczony = true;
    for (const k of this.kamienie.values()) k.img.destroy();
    this.kamienie.clear();
  }
}

/** The backpack/HUD icon of an unknown stone (GOODS_TEX.kamien): a grey granite lump, 8×6 + outline like other goods. */
export function ikonaKamienia(scene: Phaser.Scene) {
  if (scene.textures.exists('goods-kamien')) return;
  const src = obrazKamieniaPolnego(0, 10, 3);
  const c = document.createElement('canvas');
  c.width = 12; c.height = 12;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, Math.round((12 - src.height) / 2));
  scene.textures.addCanvas('goods-kamien', c);
  scene.textures.get('goods-kamien').setFilter(Phaser.Textures.FilterMode.NEAREST);
}
