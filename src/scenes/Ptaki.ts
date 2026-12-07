// Birds (owner, 7 Dec 2026: „zrób kruki, podobnie też na rynku niech siadają czasem gołębie; jak się je przegoni, to
// odfruwają, ale po kilku sekundach wracają”). Crows walk and peck on fields, pigeons on squares. Nothing is stored:
// per world cell of PTAKI.komorkaPx with a fixed hash a flock has its home spot; birds are made near the hero and
// dropped when he is far. Walking up to them (or fighting nearby) scares the flock: every bird takes off away from the
// hero, flies off screen-high and comes back to land a few seconds later. Drawn by code in world pixels (½ map px).
import Phaser from 'phaser';
import type { CityMap } from '../map/CityMap';
import { hash } from '../gen/wspolne';

export const PTAKI = {
  komorkaPx: 80,
  promienPx: 300,
  blokPx: 48,
  wrony: { szansa: 0.22, ile: [3, 7], strachPx: 34, kolo: 14 },
  golebie: { szansa: 0.3, ile: [4, 10], strachPx: 20, kolo: 12 },
  /** Flight away (map px/s), how long they stay away (ms). */
  lotPx: 70,
  nieMa: [3500, 7000] as [number, number],
  /** Height of the flight above the ground at its top (map px). */
  wysokosc: 40,
};

type Gatunek = 'wrony' | 'golebie';

// 10×8 frames, facing left: stand, peck, wings up, wings down. K body, L light, H head, N neck sheen, e eye, b beak, l legs.
const KLATKI = [
  ['..........', '..HH......', '.HeHK.....', 'bHHNKKK...', '..KKLKKKK.', '...KKKKKKK', '....KKK...', '....l.l...'],
  ['..........', '..........', '....KKK...', '...KKLKKK.', '.HNKKKKKKK', 'bHeHKKK...', '....l.l...', '..........'],
  ['..L....L..', '..KL..LK..', '...KKKK...', 'bHHNKKKKK.', '.HeHKKKKKK', '....KK....', '..........', '..........'],
  ['..........', '..........', '...KKKK...', 'bHHNKKKKK.', '.HeHKKKKKK', '..KL..LK..', '..L....L..', '..........'],
];
const BARWY: Record<Gatunek, Record<string, string>> = {
  wrony: { K: '#26242c', L: '#4a4c60', H: '#1c1a20', N: '#2e3040', e: '#8a8a90', b: '#3c3a40', l: '#2a282c' },
  golebie: { K: '#7d8496', L: '#b4bac6', H: '#5e6476', N: '#5fa08a', e: '#e0703a', b: '#d8c8b0', l: '#c8685a' },
};

function teksturaPtakow(scene: Phaser.Scene, g: Gatunek) {
  const key = `ptak-${g}`;
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas');
  c.width = 40; c.height = 8;
  const ctx = c.getContext('2d')!;
  KLATKI.forEach((k, f) => k.forEach((row, y) => [...row].forEach((ch, x) => {
    const col = BARWY[g][ch];
    if (!col) return;
    ctx.fillStyle = col;
    ctx.fillRect(f * 10 + x, y, 1, 1);
  })));
  const t = scene.textures.addCanvas(key, c)!;
  for (let f = 0; f < 4; f++) t.add(f, 0, f * 10, 0, 10, 8);
  t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

interface Ptak {
  img: Phaser.GameObjects.Image;
  /** Its spot on the ground (moves a little while it walks). */
  x: number; y: number;
  stan: 'ziemia' | 'odlot' | 'nieMa' | 'powrot';
  od: number; do: number;
  /** Flight: from, to (ground points), direction of escape. */
  ax: number; ay: number; bx: number; by: number;
  zmianaAt: number; klatka: number;
}
interface Stado { id: string; g: Gatunek; x: number; y: number; ptaki: Ptak[]; strach: number }

export class Ptaki {
  private stada = new Map<string, Stado>();
  private komorki = new Map<string, { g: Gatunek; x: number; y: number } | null>();
  private cienie: Phaser.GameObjects.Graphics;
  private blok = '';
  /** Some cells were skipped (map not loaded yet): plan again on the next frame. */
  private niegotowe = false;
  private zniszczony = false;

  constructor(private scene: Phaser.Scene, private city: CityMap, private dzien: () => boolean) {
    this.cienie = scene.add.graphics().setDepth(-1e7 + 1);
    scene.events.once('shutdown', () => this.destroy());
  }

  private gatunekW(x: number, y: number): Gatunek | null {
    const s = this.city.surfaceAt(x, y);
    if (s === 'pole') return 'wrony'; // fields and allotments
    if (s === 'asfalt') { const k = this.city.areaKindsAt(x, y); if (k.includes('plaza') || k.includes('parking')) return 'golebie'; }
    return null;
  }

  private komorka(cx: number, cy: number) {
    const k = `${cx},${cy}`;
    if (this.komorki.has(k)) return this.komorki.get(k)!;
    const K = PTAKI.komorkaPx;
    // Not cached until the map there is loaded (else an unloaded tile would say „no field” for good).
    if (!this.city.ready({ x0: cx * K, y0: cy * K, x1: (cx + 1) * K, y1: (cy + 1) * K })) { this.niegotowe = true; return null; }
    let v: { g: Gatunek; x: number; y: number } | null = null;
    // A few tries per cell, so small squares get their pigeons too.
    for (let i = 0; i < 6 && !v; i++) {
      const x = (cx + 0.15 + 0.7 * hash(cx, cy, 31 + i * 7)) * K, y = (cy + 0.15 + 0.7 * hash(cx, cy, 32 + i * 7)) * K;
      const g = this.gatunekW(x, y);
      if (g) v = hash(cx, cy, 33) < PTAKI[g].szansa ? { g, x, y } : null;
      if (g) break;
    }
    if (this.komorki.size > 20000) this.komorki.clear();
    this.komorki.set(k, v);
    return v;
  }

  private zrobStado(id: string, cx: number, cy: number, v: { g: Gatunek; x: number; y: number }, now: number): Stado {
    const P = PTAKI[v.g], key = teksturaPtakow(this.scene, v.g);
    const n = P.ile[0] + Math.floor(hash(cx, cy, 34) * (P.ile[1] - P.ile[0] + 1));
    const ptaki: Ptak[] = [];
    for (let i = 0; i < n * 3 && ptaki.length < n; i++) {
      const a = hash(cx, cy, 40 + i) * Math.PI * 2, r = P.kolo * Math.sqrt(hash(cx, cy, 80 + i));
      const x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r * 0.7;
      if (this.gatunekW(x, y) !== v.g) continue;
      const img = this.scene.add.image(x, y, key, 0).setOrigin(0.5, 1).setScale(0.5).setDepth(y).setFlipX(hash(cx, cy, 120 + i) < 0.5);
      ptaki.push({ img, x, y, stan: 'ziemia', od: now, do: 0, ax: x, ay: y, bx: x, by: y, zmianaAt: now + Math.random() * 1500, klatka: 0 });
    }
    return { id, g: v.g, x: v.x, y: v.y, ptaki, strach: 0 };
  }

  /** Scare every flock within `r` of (x, y) – e.g. a fight nearby. */
  sploszWokol(x: number, y: number, r: number) {
    for (const s of this.stada.values()) if (Math.hypot(s.x - x, s.y - y) < r) this.splosz(s, x, y, this.scene.time.now);
  }

  private splosz(s: Stado, hx: number, hy: number, now: number) {
    for (const p of s.ptaki) {
      if (p.stan !== 'ziemia') continue;
      // Away from the hero with some spread; each bird a moment later than the one before.
      const a = Math.atan2(p.y - hy, p.x - hx) + (Math.random() - 0.5) * 1.1;
      const d = 140 + Math.random() * 60;
      p.stan = 'odlot'; p.ax = p.x; p.ay = p.y; p.bx = p.x + Math.cos(a) * d; p.by = p.y + Math.sin(a) * d * 0.8;
      p.od = now + Math.random() * 260; p.do = p.od + (d / PTAKI.lotPx) * 1000;
      p.img.setFlipX(Math.cos(a) > 0);
    }
  }

  update(hx: number, hy: number, now: number) {
    if (this.zniszczony) return;
    if (this.city.loch || !this.dzien()) { if (this.stada.size) this.wyczysc(); return; }
    const B = PTAKI.blokPx, blok = `${Math.floor(hx / B)},${Math.floor(hy / B)}`;
    if (blok !== this.blok || this.niegotowe) {
      this.blok = blok;
      this.niegotowe = false;
      const K = PTAKI.komorkaPx, R = PTAKI.promienPx, chce = new Set<string>();
      for (let cy = Math.floor((hy - R) / K); cy <= Math.floor((hy + R) / K); cy++)
        for (let cx = Math.floor((hx - R) / K); cx <= Math.floor((hx + R) / K); cx++) {
          const v = this.komorka(cx, cy);
          if (!v) continue;
          const id = `${this.city.id}:${cx},${cy}`;
          chce.add(id);
          if (!this.stada.has(id)) this.stada.set(id, this.zrobStado(id, cx, cy, v, now));
        }
      for (const [id, s] of this.stada) if (!chce.has(id)) { for (const p of s.ptaki) p.img.destroy(); this.stada.delete(id); }
    }
    const g = this.cienie;
    g.clear();
    for (const s of this.stada.values()) {
      const P = PTAKI[s.g];
      if (Math.hypot(s.x - hx, s.y - hy) < P.strachPx + P.kolo) {
        // Only birds actually near the hero count (a big flock's far edge stays a moment longer).
        if (s.ptaki.some((p) => p.stan === 'ziemia' && Math.hypot(p.x - hx, p.y - hy) < P.strachPx)) this.splosz(s, hx, hy, now);
      }
      for (const p of s.ptaki) this.krok(p, s, hx, hy, now, g);
    }
  }

  private krok(p: Ptak, s: Stado, hx: number, hy: number, now: number, g: Phaser.GameObjects.Graphics) {
    const P = PTAKI[s.g];
    if (p.stan === 'ziemia') {
      if (now >= p.zmianaAt) {
        // Peck or look up; now and then a little hop to a new spot.
        p.klatka = p.klatka === 0 && Math.random() < 0.6 ? 1 : 0;
        if (Math.random() < 0.2) {
          const nx = p.x + (Math.random() - 0.5) * 4, ny = p.y + (Math.random() - 0.5) * 3;
          if (Math.hypot(nx - s.x, ny - s.y) < P.kolo && this.gatunekW(nx, ny) === s.g) { p.img.setFlipX(nx > p.x); p.x = nx; p.y = ny; }
        }
        p.zmianaAt = now + 300 + Math.random() * 1200;
      }
      p.img.setFrame(p.klatka).setPosition(p.x, p.y).setDepth(p.y).setVisible(true).setAlpha(1);
      return;
    }
    if (p.stan === 'nieMa') {
      // Back once the hero has moved off their spot.
      if (now < p.do) return;
      if (Math.hypot(p.x - hx, p.y - hy) < P.strachPx * 1.3) { p.do = now + 1500; return; }
      p.stan = 'powrot'; p.od = now; p.do = now + (Math.hypot(p.bx - p.x, p.by - p.y) / PTAKI.lotPx) * 1000;
      p.ax = p.bx; p.ay = p.by; p.bx = p.x; p.by = p.y;
      p.img.setFlipX(p.bx > p.ax);
    }
    if (now < p.od) { p.img.setPosition(p.x, p.y); return; }
    const u = Math.min(1, (now - p.od) / Math.max(1, p.do - p.od));
    const odlot = p.stan === 'odlot';
    const gx = p.ax + (p.bx - p.ax) * u, gy = p.ay + (p.by - p.ay) * u;
    // Height: climbs fast after take-off, glides down to land on the way back.
    const h = PTAKI.wysokosc * (odlot ? Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) : Math.cos(u * Math.PI / 2));
    p.img.setFrame(2 + (Math.floor(now / 90) & 1)).setPosition(gx, gy - h).setDepth(998_000).setAlpha(odlot ? (u > 0.8 ? (1 - u) * 5 : 1) : Math.min(1, u * 5));
    g.fillStyle(0x1e1a24, 0.25 * Math.max(0, 1 - h / (PTAKI.wysokosc * 1.2))).fillEllipse(gx, gy, 3, 1.2);
    if (u < 1) return;
    if (odlot) {
      p.stan = 'nieMa'; p.img.setVisible(false);
      // p.bx/p.by keep where it fled to (it comes back from there); p.x/p.y stay its ground spot.
      p.do = now + PTAKI.nieMa[0] + Math.random() * (PTAKI.nieMa[1] - PTAKI.nieMa[0]);
    } else {
      p.stan = 'ziemia'; p.klatka = 0; p.zmianaAt = now + 600;
    }
  }

  private wyczysc() {
    for (const s of this.stada.values()) for (const p of s.ptaki) p.img.destroy();
    this.stada.clear();
    this.cienie.clear();
    this.blok = '';
  }

  destroy() {
    if (this.zniszczony) return;
    this.zniszczony = true;
    this.wyczysc();
    this.cienie.destroy();
  }
}
