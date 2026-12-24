// The hero sinks into tall grass (owner, 7 Dec 2026: „umieść ludzika w głębi trawy, teraz nad nią lewituje”).
// Tall grass is painted into the ground chunks (gen/runo.ts posiejRuno), so the hero always stood on top of it.
// Here the very same tufts whose base lies just south of the hero's feet (in front of him) are painted again, with the
// same generator, season tint and snow, into a small picture drawn over the hero: their pixels match the ground's
// exactly, so the grass in front simply covers his boots and shins. Redrawn only when the hero moves a world pixel.
import { profilW, maFlore } from './map/flora';
import { profilFlory } from './content/flora';
import { dodatekRegionu } from './map/ziemia09';
import { stylRegionu } from './content/styleRegionow';
import Phaser from 'phaser';
import type { CityMap } from './map/CityMap';
import { GEN_DOTS } from './map/ziemia09';
import { posiejRuno, runo, nowy, poraNaZiemi, osniezPodloze, oszronPodloze, type Rodzaj, type Obraz } from './gen';
import type { PoraZiemi } from './gen/pory';
import { SKALA_POSTACI } from './skala';

/** Tufts whose base is this many world px in front of the feet can reach the hero; blades are ≤ 16 px tall. */
const PRZOD = 14, BOK = 14, WYS = 18;
/** Grass over the hero reaches only this many world px above his soles (legs; the body and weapon stay readable). */
const DO_KOLAN = 9;
const W = BOK * 2 + 10, H = PRZOD + WYS + 2;

export interface TrawaHost {
  pora(x: number, y: number): PoraZiemi | undefined;
  snieg(x: number, y: number): number;
  szron(): number;
}

export class TrawaPrzod {
  private img: Phaser.GameObjects.Image;
  private tex: Phaser.Textures.CanvasTexture;
  private obraz: Obraz = nowy(W, H);
  private klucz = '';
  private rodzaje = new Map<number, Rodzaj | null>();
  private zniszczony = false;

  constructor(scene: Phaser.Scene, private city: CityMap, private host: TrawaHost) {
    const k = 'trawa-przod';
    if (scene.textures.exists(k)) scene.textures.remove(k);
    this.tex = scene.textures.createCanvas(k, W, H)!;
    this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.img = scene.add.image(0, 0, k).setOrigin(0, 0).setScale(1 / GEN_DOTS).setVisible(false);
    scene.events.once('shutdown', () => this.destroy());
  }

  /** Ground kind at a generator pixel as the painter sees it (only what grows tall matters). */
  private rodzajW = (gx: number, gy: number): Rodzaj | null => {
    const mx = Math.floor(gx / GEN_DOTS), my = Math.floor(gy / GEN_DOTS);
    const key = mx * 1_000_003 + my;
    let r = this.rodzaje.get(key);
    if (r !== undefined) return r;
    const s = this.city.surfaceAt(mx + 0.5, my + 0.5);
    const k = s === 'trawa' || s === 'las' || s === 'pole' ? this.city.areaKindsAt(mx + 0.5, my + 0.5) : [];
    if (s === 'trawa') r = k.includes('wetland') ? 'mokradlo' : k.includes('park') ? 'park' : k.includes('cemetery') ? 'cmentarz' : 'trawa';
    else if (s === 'las') r = k.includes('scrub') ? 'zarosla' : null;
    else if (s === 'pole') r = k.includes('allotments') ? 'laka' : null;
    else r = null;
    if (this.rodzaje.size > 20000) this.rodzaje.clear();
    this.rodzaje.set(key, r);
    return r;
  };

  /** Call every frame after the hero has moved. */
  update(hx: number, hy: number, heroDepth: number, widac: boolean) {
    if (this.zniszczony) return;
    // Portal paving is drawn over the ground chunks. Do not repaint the buried tufts over the hero.
    if (!widac || this.city.loch || this.city.crossings?.tunnelPaving(hx, hy + 8 * SKALA_POSTACI)) {
      this.img.setVisible(false);
      this.klucz = '';
      return;
    }
    const fx = Math.round(hx * GEN_DOTS), fy = Math.round((hy + 8 * SKALA_POSTACI) * GEN_DOTS);
    const pora = this.host.pora(hx, hy), sn = Math.round(this.host.snieg(hx, hy) * 20), szron = this.host.szron();
    const klucz = `${fx},${fy},${pora},${sn},${szron}`;
    this.img.setDepth(heroDepth + 0.05);
    if (klucz === this.klucz) return;
    this.klucz = klucz;
    const x0 = fx - BOK - 5, y0 = fy - WYS;
    const o = this.obraz;
    o.px.fill(0);
    let ile = 0;
    const miasto = (x: number, y: number) => this.city.zabudowa(x / GEN_DOTS, y / GEN_DOTS);
    const ll = this.city.toLatLon(hx, hy), nr = maFlore(this.city) ? profilW(ll.lat, ll.lon) : null, fl = nr === null ? undefined : profilFlory(nr);
    const dzungla = fl ? !!fl.dzungla : Math.abs(ll.lat) < 23.5 && stylRegionu(ll.lat, ll.lon).id !== 'suchy';
    // Seed over a box only in front of the feet: same grid and hashes as the chunk painter.
    for (const k of posiejRuno(fx - BOK, fy + 1, BOK * 2 + 1, PRZOD, this.rodzajW, miasto, dzungla, fl && (() => fl.runi), fl && dodatekRegionu(() => fl))) {
      if (k.rodzaj !== 'trawa_wysoka' && k.rodzaj !== 'trzcina' && k.rodzaj !== 'paproc' && k.rodzaj !== 'kepa' && k.rodzaj !== 'ostnica' && k.rodzaj !== 'poduszka') continue;
      runo(o, k.x - x0, k.y - y0, k.rodzaj, k.seed, 0, k.odm);
      ile++;
    }
    // Only up to the hero's knees/hips: tall blades above that would hide his whole body.
    o.px.fill(0, 0, Math.max(0, WYS - DO_KOLAN) * W);
    if (!ile) { this.img.setVisible(false); return; }
    if (pora) poraNaZiemi(o, x0, y0, this.rodzajW, pora);
    if (sn > 0) osniezPodloze(o, x0, y0, this.rodzajW, (x, y) => this.host.snieg(x / GEN_DOTS, y / GEN_DOTS));
    if (szron) oszronPodloze(o, x0, y0, this.rodzajW, szron);
    const ctx = this.tex.getContext();
    const id = ctx.createImageData(W, H);
    new Uint32Array(id.data.buffer).set(o.px);
    ctx.putImageData(id, 0, 0);
    this.tex.refresh();
    this.img.setPosition(x0 / GEN_DOTS, y0 / GEN_DOTS).setVisible(true);
  }

  destroy() {
    if (this.zniszczony) return;
    this.zniszczony = true;
    this.img.destroy();
    this.rodzaje.clear();
  }
}
