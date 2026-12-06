// Element magic in a live fight (worek na później, punkt 7; numbers in content/magiaZywiolow.ts).
//   Lód:  zwykły – spowalnia ruch; mocny – unieruchamia (wróg dalej bije, co ma w zasięgu).
//   Prąd: zwykły – spowalnia ruch i tempo ataków; mocny – przerywa zapowiedź ataku i ogłusza.
//   Ogień: podpala; po chwili płomień przeskakuje na najbliższego podatnego wroga (łańcuch: 2 cele zwykłym, 3 mocnym),
//          każdy kolejny pali się krócej; gdy w promieniu nikogo nie ma – łańcuch gaśnie.
//   Po mocnym lodzie/prądzie krótka ochrona przed kolejnym mocnym efektem obu żywiołów.
// Slime.hit emits 'efekt-zywiolu' for the hero's frost/lightning/fire hits; this class applies the effects, burns
// and draws everything by code in whole world pixels (like walka/efektySpecjalne.ts).
import Phaser from 'phaser';
import type { Slime } from '../objects/Slime';
import type { Zywiol } from '../content/zywioly';
import { MAGIA_ZYWIOLOW as M, NIEPALNE, DREWNIANE } from '../content/magiaZywiolow';
import { W } from '../skala';

const PX = 0.5;
const GLEBIA = 1_050_000;
const INK = 0x1e1a24;
const kw = (g: Phaser.GameObjects.Graphics, x: number, y: number, s = 1) =>
  g.fillRect(Math.round(x / PX) * PX, Math.round(y / PX) * PX, PX * s, PX * s);

export interface MagiaHost {
  wrogowie(): readonly Slime[];
  zabity(s: Slime): void;
}

interface Lancuch { objete: Set<Slime>; pozostalo: number }
interface Plomien { cel: Slime; do: number; nastTik: number; tik: number; czas: number; lancuch: Lancuch; przeskokOd: number; szukal: boolean }
interface Skok { zx: number; zy: number; cel: Slime; od: number; ms: number; czas: number; tik: number; lancuch: Lancuch }
interface Dym { x: number; y: number; od: number }

export class MagiaZywiolow {
  private plomienie = new Map<Slime, Plomien>();
  private skoki: Skok[] = [];
  private dymy: Dym[] = [];
  private g: Phaser.GameObjects.Graphics;
  private gAdd: Phaser.GameObjects.Graphics;
  /** For tests: how many targets each started chain lit in the end. */
  readonly historia: { start: Slime; cele: Slime[]; lancuch: Lancuch }[] = [];
  private pradDo = new WeakMap<Slime, number>();
  private onEfekt = (e: { cel: Slime; zywiol: Zywiol; mocny: boolean; ile: number; now: number }) => this.efekt(e.cel, e.zywiol, e.mocny, e.ile, e.now);

  constructor(private scene: Phaser.Scene, private host: MagiaHost) {
    this.g = scene.add.graphics().setDepth(GLEBIA);
    this.gAdd = scene.add.graphics().setDepth(GLEBIA + 1).setBlendMode(Phaser.BlendModes.ADD);
    scene.events.on('efekt-zywiolu', this.onEfekt);
    scene.events.once('shutdown', () => this.destroy());
  }

  destroy() {
    this.scene.events.off('efekt-zywiolu', this.onEfekt);
    this.g.destroy();
    this.gAdd.destroy();
    this.plomienie.clear();
    this.skoki = [];
  }

  pali(s: Slime) { return this.plomienie.has(s); }

  private zwolnij(s: Slime, now: number, ms: number, mnoz: number) {
    s.ruchMnoz = now < s.ruchDo ? Math.min(s.ruchMnoz, mnoz) : mnoz;
    s.ruchDo = Math.max(s.ruchDo, now + ms);
  }

  efekt(s: Slime, z: Zywiol, mocny: boolean, ile: number, now: number) {
    if (s.isDead || !s.active) return;
    const chroniony = now < s.ochronaDo;
    if (z === 'mroz') {
      if (mocny && !chroniony) {
        s.unieruchomionyDo = Math.max(s.unieruchomionyDo, now + M.lod.unieruchomienieMs);
        s.ochronaDo = now + M.lod.unieruchomienieMs + M.ochronaMs;
        this.wybuchSzronu(s);
      } else this.zwolnij(s, now, M.lod.zwolnienieMs, M.lod.zwolnienieRuch);
    } else if (z === 'piorun') {
      if (mocny && !chroniony && !s.heavy && s.kindId !== 'smok') {
        s.daze(now, M.prad.ogluszenieMs, '⚡'); // przerywa zapowiedź ataku (StworAI)
        s.ochronaDo = now + M.prad.ogluszenieMs + M.ochronaMs;
        this.pradDo.set(s, now + M.prad.ogluszenieMs);
        this.wyladowanie(s);
      } else {
        this.zwolnij(s, now, M.prad.zwolnienieMs, M.prad.zwolnienieRuch);
        s.atakMnoz = M.prad.zwolnienieAtaku;
        s.atakDo = Math.max(s.atakDo, now + M.prad.zwolnienieMs);
      }
    } else if (z === 'ogien') {
      if (NIEPALNE.includes(s.kindId)) { this.dymy.push({ x: s.x, y: s.y - 4, od: now }); return; }
      const czas = mocny ? M.ogien.paliMocnyMs : M.ogien.paliMs;
      const lancuch: Lancuch = { objete: new Set([s]), pozostalo: (mocny ? M.ogien.celowMocny : M.ogien.celowZwykly) - 1 };
      this.historia.push({ start: s, cele: [s], lancuch });
      this.podpal(s, now, czas, Math.max(0.05, ile * M.ogien.tikCzesc), lancuch);
    }
  }

  /** Lights `s` (a direct hit refreshes its burn with a fresh chain; a passed flame never reaches a burning one). */
  private podpal(s: Slime, now: number, czas: number, tik: number, lancuch: Lancuch) {
    const stary = this.plomienie.get(s);
    this.plomienie.set(s, {
      cel: s, do: Math.max(stary?.do ?? 0, now + czas), nastTik: stary?.nastTik ?? now + M.ogien.tikMs, tik: Math.max(tik, stary?.tik ?? 0),
      czas, lancuch, przeskokOd: now + M.ogien.przeskokPoMs, szukal: lancuch.pozostalo <= 0,
    });
  }

  private podatny(q: Slime, l: Lancuch) {
    return !q.isDead && q.active && q.visible && !q.inAir && !(q as Slime & { peaceful?: boolean }).peaceful && !l.objete.has(q) && !NIEPALNE.includes(q.kindId) && !this.plomienie.has(q);
  }

  /** Each frame, after the enemies moved. */
  update(now: number) {
    for (const p of [...this.plomienie.values()]) {
      const s = p.cel;
      if (s.isDead || !s.active) { this.plomienie.delete(s); continue; }
      if (now >= p.nastTik) {
        p.nastTik += M.ogien.tikMs;
        const dmg = p.tik * (DREWNIANE.includes(s.kindId) ? M.ogien.drewnianeMnoznik : 1);
        if (s.hit(new Phaser.Math.Vector2(s.x, s.y), now, dmg, { rodzaj: 'inne', zywiol: 'ogien', podpalenie: true })) {
          this.plomienie.delete(s);
          this.host.zabity(s);
          continue;
        }
      }
      if (!p.szukal && now >= p.przeskokOd) {
        p.szukal = true;
        const R = M.ogien.przeskokPromienW * W;
        let best: Slime | null = null, bd = Infinity;
        for (const q of this.host.wrogowie()) {
          if (q === s || !this.podatny(q, p.lancuch)) continue;
          const d = Math.hypot(q.x - s.x, q.y - s.y);
          if (d <= R + q.size && d < bd) { bd = d; best = q; }
        }
        if (best) {
          p.lancuch.pozostalo--;
          p.lancuch.objete.add(best);
          this.historia.find((h) => h.lancuch === p.lancuch)?.cele.push(best);
          this.skoki.push({ zx: s.x, zy: s.y - 6, cel: best, od: now, ms: 260, czas: p.czas * M.ogien.krocejNastepny, tik: p.tik, lancuch: p.lancuch });
        } else this.dymy.push({ x: s.x, y: s.y - 8, od: now }); // nikogo w zasięgu: łańcuch gaśnie
      }
      if (now >= p.do) { this.plomienie.delete(s); this.dymy.push({ x: s.x, y: s.y - 6, od: now }); }
    }
    this.skoki = this.skoki.filter((k) => {
      if (now < k.od + k.ms) return true;
      if (!k.cel.isDead && k.cel.active && !this.plomienie.has(k.cel)) this.podpal(k.cel, now, k.czas, k.tik, k.lancuch);
      return false;
    });
    this.dymy = this.dymy.filter((d) => now - d.od < 600);
    this.rysuj(now);
  }

  // ---------- pictures ----------
  private rysuj(now: number) {
    const g = this.g, a = this.gAdd;
    g.clear(); a.clear();
    for (const s of this.host.wrogowie()) {
      if (s.isDead || !s.visible) continue;
      const r = Math.max(3, s.size), cx = s.x, cy = s.y - r * 0.6;
      if (now < s.unieruchomionyDo) this.lodowyBlok(g, cx, s.y + s.displayHeight * 0.18, Math.min(s.displayWidth * 0.42, 7), Math.min(s.displayHeight * 0.45, 9), now);
      else if (now < s.ruchDo && s.ruchMnoz <= M.lod.zwolnienieRuch + 0.01 && !(now < s.atakDo)) this.szron(g, cx, cy, r, now, s);
      const stun = now < (this.pradDo.get(s) ?? 0);
      if (now < s.atakDo || stun) this.iskry(a, cx, cy, r, now, stun);
    }
    for (const p of this.plomienie.values()) if (p.cel.visible) this.plomien(a, p.cel.x, p.cel.y + Math.max(3, p.cel.size) * 0.5, Math.max(3, p.cel.size), now, (p.do - now) / p.czas);
    for (const k of this.skoki) this.lecacyPlomien(a, k, now);
    for (const d of this.dymy) this.dym(g, d, now);
  }

  /** Frost: icy specks creeping up the body. */
  private szron(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, now: number, s: Slime) {
    const seed = (s.x * 13 + s.y * 7) | 0;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39 + seed, d = r * (0.4 + ((i * 37) % 10) / 16);
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9 + r * 0.3;
      const blysk = Math.sin(now / 160 + i) > 0.6;
      g.fillStyle(blysk ? 0xffffff : 0x9be7ff, 0.95);
      kw(g, x, y);
      if (i % 3 === 0) { g.fillStyle(0xd8f6ff, 0.9); kw(g, x - PX, y); kw(g, x + PX, y); kw(g, x, y - PX); kw(g, x, y + PX); }
    }
  }

  /** Held in ice: a pale ice block round the legs, ink edge, white glints. */
  private lodowyBlok(g: Phaser.GameObjects.Graphics, cx: number, stopy: number, pol: number, h: number, now: number) {
    const w = pol * 2, x0 = cx - w / 2, y0 = stopy - h;
    const sx = Math.round(x0 / PX) * PX, sy = Math.round(y0 / PX) * PX, sw = Math.round(w / PX) * PX, sh = Math.round(h / PX) * PX;
    g.lineStyle(PX, INK, 0.9).strokeRect(sx - PX / 2, sy - PX / 2, sw + PX, sh + PX);
    g.fillStyle(0x7fcff0, 0.42).fillRect(sx, sy, sw, sh);
    g.fillStyle(0xbff0ff, 0.7).fillRect(sx, sy, sw, PX * 2);
    g.fillStyle(0x4a9ccc, 0.6).fillRect(sx, sy + sh - PX, sw, PX);
    // jagged top: a few ice spikes
    for (let i = 0; i < 4; i++) {
      const x = sx + (sw * (i + 0.5)) / 4, hh = PX * (2 + (i % 2) * 2);
      g.fillStyle(INK, 0.9).fillRect(x - PX, sy - hh - PX, PX * 3, hh + PX);
      g.fillStyle(0xbff0ff, 0.85).fillRect(x, sy - hh, PX, hh);
    }
    const t = (now / 90) % 12;
    g.fillStyle(0xffffff, 0.95);
    kw(g, sx + PX * 2, sy + PX * 2); kw(g, sx + PX * 3, sy + PX * 3);
    kw(g, sx + (t / 12) * sw, sy + sh * 0.45);
  }

  /** Lightning on the body: little yellow zigzags flicking round it (bigger while stunned). */
  private iskry(a: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, now: number, mocno: boolean) {
    const n = mocno ? 5 : 3, faza = Math.floor(now / 70);
    for (let k = 0; k < n; k++) {
      let h = (faza * 31 + k * 97) >>> 0;
      const los = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
      let x = cx + (los() - 0.5) * r * 2, y = cy + (los() - 0.5) * r * 1.6;
      const kat = los() * Math.PI * 2, krok = mocno ? 5 : 4;
      for (let i = 0; i < krok; i++) {
        a.fillStyle(i === 0 ? 0xffffff : 0xfff06a, 1);
        kw(a, x, y, 2);
        x += Math.cos(kat + (i % 2 ? 0.9 : -0.9)) * PX * 2;
        y += Math.sin(kat + (i % 2 ? 0.9 : -0.9)) * PX * 2;
      }
    }
    a.fillStyle(0xfff06a, mocno ? 0.22 : 0.1).fillEllipse(cx, cy, r * 2.6, r * 2.2);
  }

  /** Burning: pixel flame tongues rising from the body. `zostalo` 1 → 0 makes them smaller towards the end. */
  private plomien(a: Phaser.GameObjects.Graphics, cx: number, stopy: number, r: number, now: number, zostalo: number) {
    const sila = 0.55 + 0.45 * Math.max(0, Math.min(1, zostalo));
    a.fillStyle(0xff7a2e, 0.12).fillEllipse(cx, stopy - r * 0.9, r * 2.2, r * 2);
    for (let i = 0; i < 4; i++) {
      const x = cx + (i - 1.5) * r * 0.45;
      const h = r * (1.3 + 0.5 * Math.sin(now / 85 + i * 1.9) + (i % 2 ? 0 : 0.5)) * sila;
      const n = Math.max(3, Math.round(h / PX));
      for (let j = 0; j < n; j++) {
        const u = j / n, y = stopy - j * PX, dx = Math.sin(now / 65 + i * 2 + j * 0.45) * PX * u * 2.5;
        const szer = u < 0.5 ? 3 : u < 0.8 ? 2 : 1;
        a.fillStyle(u < 0.3 ? 0xfff1a0 : u < 0.6 ? 0xffa62e : 0xe0461c, 1 - u * 0.4);
        a.fillRect(Math.round((x + dx - (szer * PX) / 2) / PX) * PX, Math.round(y / PX) * PX, szer * PX, PX);
      }
    }
    // embers drifting up
    for (let k = 0; k < 3; k++) {
      const t = ((now / 700 + k / 3) % 1);
      a.fillStyle(0xffd34a, 1 - t);
      kw(a, cx + Math.sin(k * 2.3 + now / 300) * r * 0.6, stopy - r * 1.5 - t * r * 1.5);
    }
  }

  /** A fireball hopping from one enemy to the next along a low arc, sparks trailing. */
  private lecacyPlomien(a: Phaser.GameObjects.Graphics, k: Skok, now: number) {
    const u = Math.min(1, (now - k.od) / k.ms);
    const tx = k.cel.x, ty = k.cel.y - 6;
    const pos = (v: number) => ({ x: k.zx + (tx - k.zx) * v, y: k.zy + (ty - k.zy) * v - Math.sin(Math.PI * v) * 8 });
    for (let i = 6; i >= 0; i--) {
      const v = Math.max(0, u - i * 0.06), p = pos(v);
      a.fillStyle(i === 0 ? 0xffffff : i < 3 ? 0xffd34a : 0xff6a1e, 1 - i / 7);
      kw(a, p.x, p.y, i === 0 ? 2 : 1);
    }
    const p = pos(u);
    a.fillStyle(0xff9a2e, 0.35).fillCircle(p.x, p.y, 2.2);
  }

  /** A grey puff where a flame went out (or hissed on bare bones). */
  private dym(g: Phaser.GameObjects.Graphics, d: Dym, now: number) {
    const u = (now - d.od) / 600;
    for (let i = 0; i < 5; i++) {
      const x = d.x + Math.sin(i * 2.1) * 2 * (0.5 + u), y = d.y - u * 6 - i * PX;
      g.fillStyle(0x8a8592, 0.7 * (1 - u));
      kw(g, x, y, 2);
    }
  }

  private wybuchSzronu(s: Slime) {
    const g = this.scene.add.graphics().setDepth(GLEBIA + 2);
    const t = { u: 0 }, cx = s.x, cy = s.y - s.size * 0.4;
    this.scene.tweens.add({ targets: t, u: 1, duration: 320, onUpdate: () => {
      g.clear();
      const rr = 2 + t.u * s.size * 2, al = 1 - t.u;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        g.fillStyle(i % 2 ? 0xffffff : 0x9be7ff, al);
        kw(g, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.72, 2);
      }
    }, onComplete: () => g.destroy() });
  }

  private wyladowanie(s: Slime) {
    const g = this.scene.add.graphics().setDepth(GLEBIA + 2).setBlendMode(Phaser.BlendModes.ADD);
    const t = { u: 0 }, cx = s.x, cy = s.y - s.size * 0.5;
    this.scene.tweens.add({ targets: t, u: 1, duration: 260, onUpdate: () => {
      g.clear();
      g.fillStyle(0xfff06a, 0.4 * (1 - t.u)).fillCircle(cx, cy, s.size * (1 + t.u));
      let x = cx, y = cy - 14;
      for (let i = 0; i < 7; i++) {
        g.fillStyle(0xffffff, 1 - t.u);
        kw(g, x, y, 2);
        x += (i % 2 ? 1 : -1) * 1.5; y += 2;
      }
    }, onComplete: () => g.destroy() });
  }
}
