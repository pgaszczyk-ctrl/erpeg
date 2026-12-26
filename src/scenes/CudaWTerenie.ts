// Cuda świata stojące w samym świecie gry (content/cudaWTerenie.ts): bryły na prawdziwych obrysach z OSM, w rzucie gry.
// Rysunek dzieli się na pasy głębokości, więc bohater przechodzi między nogami wieży Eiffla czy kolumnami, a to, co wisi mu nad
// głową, zasłania go i dostaje dookoła niego prześwit – jak wysokie budynki. Budynki z mapy pod spodem znikają.
import Phaser from 'phaser';
import { PRZESWIT_BUDYNKU, POZIOMY } from '../content/budynki';
import { TEREN_MIEJSCA, wWielokacieP } from '../content/cudaWTerenie';
import { PAS, czytajCud, type CudNaMapie } from '../gen/cudBin';
import { hash } from '../gen/wspolne';
import { PX_PER_M, type Building, type CityMap } from '../map/CityMap';
import type { MapRenderer } from '../map/MapRenderer';
import { GEN_DOTS } from '../map/ziemia09';
import { dodajSiedlisko } from '../siedliska/rejestr';
import { odlOdcinka } from '../siedliska/kolizje';
import { SKALA_POSTACI } from '../skala';

const ZASIEG_M = 330;
const K = (56 * 0.36 * SKALA_POSTACI * GEN_DOTS) / POZIOMY.wzorBohatera, RO = PRZESWIT_BUDYNKU.promien * K, BR = PRZESWIT_BUDYNKU.brzeg * K, ROZ = PRZESWIT_BUDYNKU.rozciag;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Raz odczytane rysunki: powrót w to samo miejsce nie czyta ich od nowa (najwyżej osiem ostatnich). */
const ODCZYTANE = new Map<string, CudNaMapie>();
interface Pas { im: Phaser.GameObjects.Image; tex: Phaser.Textures.CanvasTexture; px: Uint32Array; w: number; h: number; /** Róg na mapie w px rysunku od środka. */ x: number; y: number; dziura?: [number, number, number, number] }
interface Stoi { id: string; cud: string; x: number; y: number; r: [number, number, number, number]; strefa: number[][]; pasy: Pas[]; cien?: Phaser.GameObjects.Image; chmury: Phaser.GameObjects.Image[]; wys: number; znak: string; gotowy: boolean; /** Róg i rozmiar całego rysunku (px mapy). */ kadr?: [number, number, number, number]; chmura?: [number, number, number] }

export class CudaWTerenie {
  private stoja = new Map<string, Stoi>();
  private szukajOd = 0;
  private zniszczone = false;

  constructor(private scene: Phaser.Scene, private city: CityMap, view: MapRenderer) {
    view.cudCovers = (b) => this.zakrywa(b);
    scene.events.once('shutdown', () => this.destroy());
    // Pomiary wysokości widzą same piramidy jako góry: pod budowlami teren jest wygładzony.
    const t = city.terrain, ll = city.toLatLon(0, 0);
    if (t && Number.isFinite(ll.lat + ll.lon)) {
      const W = new Map<string, [number, number, number, number]>(), D = 110;
      for (const [id, q] of Object.entries(TEREN_MIEJSCA)) {
        if (!q.strefa.length || q.linia || Math.abs(q.ll[0] - ll.lat) > 1.5 || Math.abs(q.ll[1] - ll.lon) > 1.5) continue;
        // Kilka brył jednego cudu (Giza) to jeden płaskowyż.
        const p = city.fromLatLon(q.ll[0], q.ll[1]), k = q.cud ?? id, r = [p.x + q.r[0] - D, p.y + q.r[1] - D, p.x + q.r[2] + D, p.y + q.r[3] + D] as [number, number, number, number], w = W.get(k);
        W.set(k, w ? [Math.min(w[0], r[0]), Math.min(w[1], r[1]), Math.max(w[2], r[2]), Math.max(w[3], r[3])] : r);
      }
      t.plaskie = [...W.values()];
    }
  }

  /** Cuda, których podstawa jest bliżej niż r px od punktu. */
  private przy(x: number, y: number, r: number) {
    const out: Stoi[] = []; if (this.city.loch) return out;
    const ll = this.city.toLatLon(x, y); if (!Number.isFinite(ll.lat + ll.lon)) return out;
    for (const id in TEREN_MIEJSCA) {
      const q = TEREN_MIEJSCA[id]; if (Math.abs(q.ll[0] - ll.lat) > 0.05 || Math.abs(q.ll[1] - ll.lon) > 0.12) continue;
      const p = this.city.fromLatLon(q.ll[0], q.ll[1]), X = Math.round(p.x), Y = Math.round(p.y), dx = Math.max(X + q.r[0] - x, x - X - q.r[2], 0), dy = Math.max(Y + q.r[1] - y, y - Y - q.r[3], 0);
      if (Math.hypot(dx, dy) < r) out.push({ id, cud: q.cud ?? id, x: X, y: Y, r: q.r, strefa: q.strefa, pasy: [], chmury: [], wys: 0, znak: '', gotowy: false });
    }
    return out;
  }

  /** Czy budynek z mapy leży (w większości) pod bryłą: punkty samego obrysu, nie jego prostokąta (podstawa wieży Eiffla to krzyż). */
  private wynik = new WeakMap<Building, boolean>();
  private zakrywa(b: Building) {
    const zn = this.wynik.get(b); if (zn !== undefined) return zn;
    const L = this.przy((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 140); let w = 0, n = 0;
    if (L.length && b.rings?.[0]) for (let j = 1; j < 10; j++) for (let i = 1; i < 10; i++) {
      const x = b.x0 + (b.x1 - b.x0) * i / 10, y = b.y0 + (b.y1 - b.y0) * j / 10; if (!wWielokacieP(b.rings[0] as unknown as number[], x, y)) continue;
      n++; if (L.some((s) => s.strefa.some((P) => wWielokacieP(P, x - s.x, y - s.y)))) w++;
    }
    const t = w * 2 > n; if (b.rings?.[0]) this.wynik.set(b, t); return t;
  }

  /** Blokuje tylko to, co naprawdę stoi na ziemi; na całej otoczce mapa maluje się bez drzew. */
  private teren(s: Stoi, c: CudNaMapie) {
    const { x, y } = s, O = c.opis.otoczka, X = O.filter((_, i) => !(i & 1)), Y = O.filter((_, i) => i & 1);
    for (const b of this.city.buildingsIn({ x0: x + s.r[0] - 20, y0: y + s.r[1] - 20, x1: x + s.r[2] + 20, y1: y + s.r[3] + 20 })) if (this.zakrywa(b)) b.open = true;
    dodajSiedlisko(this.city, {
      id: `cud:${s.id}:${x}:${y}`, typ: 'oboz', wersja: 1, seed: 1, rozmiar: 'czujka', x, y, obrys: O.map((v, i) => v + (i & 1 ? y : x)), podstawa: 'brak', drzewa: 0, oczka: [],
      ramka: { x0: x + Math.min(...X) - 12, y0: y + Math.min(...Y) - 12, x1: x + Math.max(...X) + 12, y1: y + Math.max(...Y) + 12 },
      bramy: [], pale: [], sciany: [], bloki: c.opis.bloki.map((v, i) => v + (i & 1 ? y : x)), namioty: [], ognisko: { x, y }, ogniska: [], wieze: [], rekwizyty: [], sciezki: [], spawny: [],
      kladki: c.opis.kladki?.map((k) => k.map((v, i) => (i ? v + (i & 1 ? x : y) : v))),
      stwory: { czlonkowie: [], berserk: [], moc: 1, szef: 'wilk', obstawa: 'wilk', ileObstawy: 0 }, jaskinia: null, trudnosc: 0,
    });
  }

  private plotno(k: string, w: number, h: number, px: Uint32Array) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer as ArrayBuffer, px.byteOffset, px.byteLength), w, h), 0, 0);
    if (this.scene.textures.exists(k)) this.scene.textures.remove(k);
    const t = this.scene.textures.addCanvas(k, c)!; t.setFilter(Phaser.Textures.FilterMode.NEAREST); return t;
  }

  private async postaw(s: Stoi) {
    let c = ODCZYTANE.get(s.id);
    if (!c) {
      const r = await fetch(`widoki/teren/${s.id}.bin`).catch(() => null), q = r?.ok ? czytajCud(new Uint8Array(await r.arrayBuffer())) : null;
      if (!q) return;
      ODCZYTANE.set(s.id, c = q); if (ODCZYTANE.size > 8) ODCZYTANE.delete(ODCZYTANE.keys().next().value!);
    }
    if (this.zniszczone || this.stoja.get(s.id) !== s) return;
    this.teren(s, c);
    const { opis: d, o } = c, n = 256, B = Array.from({ length: n }, () => [1e9, 1e9, -1, -1]);
    for (let j = 0; j < o.h; j++) for (let i = 0, q = j * o.w; i < o.w; i++, q++) { const p = c.pasy[q]; if (!p) continue; const b = B[p]; if (i < b[0]) b[0] = i; if (i > b[2]) b[2] = i; if (j < b[1]) b[1] = j; if (j > b[3]) b[3] = j; }
    for (let p = 1; p < n; p++) {
      const b = B[p];
      if (p === 255 && c.podloga) {
        const f = c.podloga, tex = this.plotno(`cud-teren:${s.id}:255`, f.w, f.h, f.px), x = Math.round(d.x0 * GEN_DOTS), y = Math.round(d.y0 * GEN_DOTS);
        s.pasy.push({ im: this.scene.add.image(s.x + x / GEN_DOTS, s.y + y / GEN_DOTS, tex.key).setOrigin(0).setScale(1 / GEN_DOTS).setDepth(-1e7 + 2), tex, px: f.px, w: f.w, h: f.h, x, y }); continue;
      }
      if (b[2] < 0) continue;
      const w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, px = new Uint32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0, q = (j + b[1]) * o.w + b[0]; i < w; i++, q++) if (c.pasy[q] === p) px[j * w + i] = o.px[q];
      const k = `cud-teren:${s.id}:${p}`, tex = this.plotno(k, w, h, px), x = Math.round(d.x0 * GEN_DOTS) + b[0], y = Math.round(d.y0 * GEN_DOTS) + b[1];
      const im = this.scene.add.image(s.x + x / GEN_DOTS, s.y + y / GEN_DOTS, k).setOrigin(0).setScale(1 / GEN_DOTS).setDepth(s.y + (d.pas0 + p - 1) * PAS + PAS * 0.6);
      s.pasy.push({ im, tex, px, w, h, x, y });
    }
    const cp = new Uint32Array(d.cw * d.ch); for (let i = 0; i < cp.length; i++) if (c.cien[i]) cp[i] = 0xff241a1e;
    this.plotno(`cud-teren:${s.id}:cien`, d.cw, d.ch, cp);
    s.cien = this.scene.add.image(s.x + d.cx0, s.y + d.cy0, `cud-teren:${s.id}:cien`).setOrigin(0).setAlpha(0.32).setDepth(-1e7 + 1);
    s.wys = d.wys; s.kadr = [s.x + d.x0, s.y + d.y0, o.w / GEN_DOTS, o.h / GEN_DOTS]; s.chmura = d.chmura;
    if (d.chmura) this.chmury(s, d.chmura);
    s.gotowy = true;
  }

  /** Szczyt ginie w chmurach: kilka kłębów w pikselach mapy, sunących powoli z wiatrem. */
  private chmury(s: Stoi, [cx, cy, sz]: [number, number, number]) {
    for (let v = 0; v < 3; v++) {
      const k = `cud-chmura:${v}`; if (this.scene.textures.exists(k)) continue;
      const w = 176 + v * 24, h = 84, px = new Uint32Array(w * h), L = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [20 + t * (w - 40), 52 - Math.sin(t * Math.PI) * (14 + hash(i, v, 5) * 12), 13 + Math.sin(t * Math.PI) * 13 + hash(i, v, 9) * 5]; });
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        let g = -9, gora = 1e9; for (const [a, b, r] of L) { const e = r - Math.hypot(i - a, (j - b) * 1.15); if (e > g) g = e; if (e > 0) gora = Math.min(gora, b - Math.sqrt(Math.max(0, r * r - (i - a) ** 2)) / 1.15); }
        if (g <= 0 && !(g > -4 && BAYER[((j & 3) << 2) | (i & 3)] < (g + 4) / 6)) continue;
        const t = (j - gora) / 34 + (BAYER[((j & 3) << 2) | (i & 3)] - 0.5) * 0.22, q = g <= 0 ? 1 : t < 0.42 ? 0 : t < 0.8 ? 1 : 2, C = [0xfff9ffff, 0xfff2f0e6, 0xffdfd4c6][q];
        px[j * w + i] = C >>> 0;
      }
      this.plotno(k, w, h, px);
    }
    for (let i = 0; i < 8; i++) {
      const im = this.scene.add.image(s.x + cx, s.y + cy, `cud-chmura:${i % 3}`).setScale((1 / GEN_DOTS) * (sz > 60 ? 1.5 : 1)).setDepth(990000 + i).setAlpha(0.94).setFlipX(!!(i & 1));
      im.setData('q', [cx + (hash(i, 1, 3) - 0.5) * (sz * 1.1 + 30), cy - 10 - (i % 4) * 11 + hash(i, 2, 3) * 8, hash(i, 3, 3) * 6.28]); s.chmury.push(im);
    }
  }

  private zdejmij(s: Stoi) {
    for (const p of s.pasy) { const k = p.im.texture.key; p.im.destroy(); this.scene.textures.remove(k); }
    if (s.cien) { s.cien.destroy(); this.scene.textures.remove(`cud-teren:${s.id}:cien`); }
    for (const c of s.chmury) c.destroy();
    this.stoja.delete(s.id);
  }

  /** Dziura dookoła bohatera we wszystkim, co stoi albo wisi przed nim. */
  private przeswit(s: Stoi, px: number, py: number) {
    const cx = (px - s.x) * GEN_DOTS, cy = (py - 4 - s.y) * GEN_DOTS, znak = `${Math.round(cx / 2)}|${Math.round(cy / 2)}`;
    if (znak === s.znak) return; s.znak = znak;
    const przed = s.pasy.filter((p) => p.im.depth > py);
    const zakryty = przed.some((p) => { let n = 0; for (const [a, b] of [[0, 0], [0, -14], [0, 12], [-9, 0], [9, 0]]) { const i = Math.round(cx + a) - p.x, j = Math.round(cy + b) - p.y; if (i >= 0 && j >= 0 && i < p.w && j < p.h && p.px[j * p.w + i] >>> 24) n++; } return n > 0; });
    const rx = (RO + BR) * ROZ, ry = RO + BR;
    for (const p of s.pasy) {
      const nowa: [number, number, number, number] | undefined = zakryty && p.im.depth > py ? [Math.max(0, Math.floor(cx - rx) - p.x), Math.max(0, Math.floor(cy - ry) - p.y), Math.min(p.w, Math.ceil(cx + rx) - p.x), Math.min(p.h, Math.ceil(cy + ry) - p.y)] : undefined;
      const jest = nowa && nowa[2] > nowa[0] && nowa[3] > nowa[1] ? nowa : undefined; if (!p.dziura && !jest) continue;
      if (p.dziura) this.wstaw(p, p.dziura);
      if (jest) this.wstaw(p, jest, cx - p.x, cy - p.y);
      p.dziura = jest; p.tex.refresh();
    }
  }
  private wstaw(p: Pas, [a, b, c, d]: [number, number, number, number], lx?: number, ly = 0) {
    const w = c - a, h = d - b, q = new Uint32Array(w * h);
    for (let j = 0; j < h; j++) q.set(p.px.subarray((b + j) * p.w + a, (b + j) * p.w + c), j * w);
    if (lx !== undefined) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const v = q[j * w + i]; if (!(v >>> 24)) continue;
      const e = Math.hypot((i + a - lx) / ROZ, j + b - ly); if (e < RO || (e < RO + BR && BAYER[((j + b + p.y & 3) << 2) | (i + a + p.x & 3)] < (RO + BR - e) / BR)) q[j * w + i] = (v & 0xffffff | 0x24000000) >>> 0;
    }
    p.tex.getContext().putImageData(new ImageData(new Uint8ClampedArray(q.buffer), w, h), a, b);
  }

  update(px: number, py: number, now: number, widok: Phaser.Geom.Rectangle) {
    if (now >= this.szukajOd) {
      this.szukajOd = now + 700;
      for (const s of this.przy(px, py, ZASIEG_M * PX_PER_M)) {
        if (this.stoja.has(s.id) || !this.city.ready({ x0: s.x + s.r[0], y0: s.y + s.r[1], x1: s.x + s.r[2], y1: s.y + s.r[3] })) continue;
        this.stoja.set(s.id, s); void this.postaw(s);
      }
      for (const s of [...this.stoja.values()]) { const dx = Math.max(s.x + s.r[0] - px, px - s.x - s.r[2], 0), dy = Math.max(s.y + s.r[1] - py, py - s.y - s.r[3], 0); if (Math.hypot(dx, dy) > ZASIEG_M * PX_PER_M * 1.5) this.zdejmij(s); }
    }
    for (const s of this.stoja.values()) {
      if (!s.gotowy) continue;
      for (const p of s.pasy) p.im.setVisible(p.im.x < widok.right && p.im.x + p.w / GEN_DOTS > widok.x && p.im.y < widok.bottom && p.im.y + p.h / GEN_DOTS > widok.y);
      const k = s.kadr!; if (px > k[0] - 40 && px < k[0] + k[2] + 40 && py > k[1] - 40 && py < k[1] + k[3] + 40) this.przeswit(s, px, py); else if (s.znak) { for (const p of s.pasy) if (p.dziura) { this.wstaw(p, p.dziura); p.dziura = undefined; p.tex.refresh(); } s.znak = ''; }
      for (const c of s.chmury) { const [a, b, f] = c.getData('q') as number[]; c.setPosition(Math.round((s.x + a + Math.sin(now / 9000 + f) * 14) * GEN_DOTS) / GEN_DOTS, Math.round((s.y + b + Math.sin(now / 5000 + f * 2) * 2) * GEN_DOTS) / GEN_DOTS); }
    }
  }

  /** Czy bryła tego cudu jest tuż obok, ale jeszcze się wczytuje. */
  wczytuje(px: number, py: number, cud: string) { return this.przy(px, py, 170).some((q) => q.cud === cud && !q.id.startsWith('mastaby') && !this.stoja.get(q.id)?.gotowy); }

  /** Cud, przy którym stoi bohater: środek jego brył i wspólny kadr [x, y, w, h] (px mapy); piramidy to kilka brył, liczy się najbliższa. */
  przyBohaterze(px: number, py: number, cud: string) {
    let naj: { x: number; y: number; kadr: [number, number, number, number] } | null = null, od = 170;
    for (const s of this.stoja.values()) {
      if (s.cud !== cud || !s.gotowy || s.id.startsWith('mastaby')) continue;
      const d = Math.hypot(Math.max(s.x + s.r[0] - px, px - s.x - s.r[2], 0), Math.max(s.y + s.r[1] - py, py - s.y - s.r[3], 0));
      if (d < od) { od = d; naj = { x: s.x + (s.r[0] + s.r[2]) / 2, y: s.y + (s.r[1] + s.r[3]) / 2, kadr: s.kadr! }; }
    }
    return naj;
  }

  /** Drzwi miejsca z mapy, które wypadają na murze albo na jego ścianie, przechodzą na ziemię obok (na południe od niej). */
  odsun(p: { x: number; y: number }) {
    for (const id in TEREN_MIEJSCA) {
      const q = TEREN_MIEJSCA[id]; if (!q.linia) continue;
      const s = this.city.fromLatLon(q.ll[0], q.ll[1]); if (Math.abs(p.x - s.x) > 4500 || Math.abs(p.y - s.y) > 4500) continue;
      const L = q.linia, d = (x: number, y: number) => { let m = Infinity; for (let i = 0; i + 3 < L.length; i += 2) m = Math.min(m, odlOdcinka(x - s.x, y - s.y, L[i], L[i + 1], L[i + 2], L[i + 3])); return m; };
      // Ściana spada na ekranie o 25 px w dół i 9 w prawo.
      const zly = (x: number, y: number) => [0, 9, 18, 26].some((h) => d(x - h * 0.35, y - h) < 20);
      for (let i = 0; i < 24 && zly(p.x, p.y); i++) { p.x += 1.4; p.y += 4; }
    }
  }

  /** Jak daleko (px mapy) od budowli ciągnącej się kilometrami stoi bohater; undefined = to nie taka budowla. */
  doLinii(px: number, py: number, cud: string): number | undefined {
    let jest = false, d = Infinity;
    for (const id in TEREN_MIEJSCA) {
      const q = TEREN_MIEJSCA[id]; if (!q.linia || (q.cud ?? id) !== cud) continue; jest = true;
      const p = this.city.fromLatLon(q.ll[0], q.ll[1]), L = q.linia;
      for (let i = 0; i + 3 < L.length; i += 2) d = Math.min(d, odlOdcinka(px - p.x, py - p.y, L[i], L[i + 1], L[i + 2], L[i + 3]));
    }
    return jest ? d : undefined;
  }

  /** Dla testów. */
  stan() { return [...this.stoja.values()].map(({ id, x, y, r, wys, gotowy, pasy, kadr }) => ({ id, x, y, r, wys, gotowy, pasow: pasy.length, kadr })); }

  destroy() { if (this.zniszczone) return; this.zniszczone = true; for (const s of [...this.stoja.values()]) this.zdejmij(s); }
}
