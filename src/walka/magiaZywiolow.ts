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
  /** 0 (bright day) … 1 (night, a dungeon): effect light shows only in the dark. */
  ciemno?(): number;
  /** The hero's pictures (they also cut a hole in the light). */
  bohaterowie?(): readonly Phaser.GameObjects.Sprite[];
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
  private onEfekt = (e: { cel: Slime; zywiol: Zywiol; mocny: boolean; ile: number; sila?: number; now: number }) => this.efekt(e.cel, e.zywiol, e.mocny, e.ile, e.now, e.sila);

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
    this.gZiemia?.destroy();
    this.warstwa?.destroy();
    for (const l of [...this.pedzle, ...this.wycinki]) l.destroy();
    for (const n of this.nakladki.values()) { n.lod?.destroy(); n.brzeg?.destroy(); n.blask?.destroy(); }
    this.nakladki.clear();
    this.plomienie.clear();
    this.skoki = [];
  }

  pali(s: Slime) { return this.plomienie.has(s) || this.scene.time.now < (this.obce.get(s) ?? 0); }

  /** Lit by a friend in the party: only the picture, the server counts his flame. */
  private obce = new WeakMap<Slime, number>();
  obcyPlomien(s: Slime, do_: number) { if (!NIEPALNE.includes(s.kindId)) this.obce.set(s, do_); }

  private zwolnij(s: Slime, now: number, ms: number, mnoz: number) {
    s.ruchMnoz = now < s.ruchDo ? Math.min(s.ruchMnoz, mnoz) : mnoz;
    s.ruchDo = Math.max(s.ruchDo, now + ms);
  }

  /** `sila` below 1 (a weapon's small added element): only a gentler slow, never a freeze or a stun. */
  efekt(s: Slime, z: Zywiol, mocny: boolean, ile: number, now: number, sila = 1) {
    if (s.isDead || !s.active) return;
    // In a party the server slows, holds and stuns (surface.ts skutki); only the fire is lit here, its ticks go to the server.
    if (s.skutkiSerwera && z !== 'ogien') return;
    if (sila < 1) mocny = false;
    const slabiej = (mnoz: number) => 1 - (1 - mnoz) * sila;
    const chroniony = now < s.ochronaDo;
    if (z === 'mroz') {
      if (mocny && !chroniony) {
        s.unieruchomionyDo = Math.max(s.unieruchomionyDo, now + M.lod.unieruchomienieMs);
        s.ochronaDo = now + M.lod.unieruchomienieMs + M.ochronaMs;
        this.wybuchSzronu(s);
      } else this.zwolnij(s, now, M.lod.zwolnienieMs, slabiej(M.lod.zwolnienieRuch));
    } else if (z === 'piorun') {
      if (mocny && !chroniony && !s.heavy && s.kindId !== 'smok') {
        s.daze(now, M.prad.ogluszenieMs, '⚡'); // przerywa zapowiedź ataku (StworAI)
        s.ochronaDo = now + M.prad.ogluszenieMs + M.ochronaMs;
        this.pradDo.set(s, now + M.prad.ogluszenieMs);
        this.wyladowanie(s);
      } else {
        this.zwolnij(s, now, M.prad.zwolnienieMs, slabiej(M.prad.zwolnienieRuch));
        s.atakMnoz = slabiej(M.prad.zwolnienieAtaku);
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

  /** A strong frost or lightning effect the party's server has just reported. */
  blysk(s: Slime, co: 'mroz' | 'piorun') {
    if (co === 'mroz') { this.wybuchSzronu(s); return; }
    this.pradDo.set(s, this.scene.time.now + M.prad.ogluszenieMs);
    this.wyladowanie(s);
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
  // Everything hugs the creature's own silhouette (tinted copies of its current frame), never a ring round it.
  // Light is shown only when it's dark (night, a dungeon, heavy clouds), as a soft, uneven, flickering patch.
  private nakladki = new Map<Slime, { lod?: Phaser.GameObjects.Image; brzeg?: Phaser.GameObjects.Image; blask?: Phaser.GameObjects.Image }>();
  private gZiemia?: Phaser.GameObjects.Graphics;

  /** Where the drawn body is: feet, visible width and height (the artist's frames leave empty space round it). */
  private cialo(s: Slime) {
    const o = obrysKlatki(s.frame);
    if (!o) {
      const feet = s.y + (s.frame.height * 0.97 - s.displayOriginY) * s.scaleY;
      return { x: s.x, feet, w: Math.max(4, s.displayWidth * 0.5), h: Math.max(6, s.displayHeight * 0.8) };
    }
    const lx = (v: number) => (s.flipX ? s.frame.width - v : v) - s.displayOriginX;
    const x0 = s.x + lx(o.x0) * s.scaleX, x1 = s.x + lx(o.x1) * s.scaleX;
    const top = s.y + (o.y0 - s.displayOriginY) * s.scaleY, feet = s.y + (o.y1 - s.displayOriginY) * s.scaleY;
    return { x: (x0 + x1) / 2, feet, w: Math.max(3, Math.abs(x1 - x0) * 0.8), h: Math.max(4, feet - top) };
  }

  /** A copy of the creature's current frame (k = slightly bigger round its feet), optionally only below `odDolu` of its body. */
  private kopia(s: Slime, img: Phaser.GameObjects.Image | undefined, k: number, glebia: number, kolor: number, alfa: number, add: boolean, dolnaCzesc?: number) {
    const c = this.cialo(s);
    if (!img) img = this.scene.add.image(s.x, s.y, s.texture.key, s.frame.name).setTintMode(Phaser.TintModes.FILL);
    img.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX)
      .setScale(s.scaleX * k, s.scaleY * k).setPosition(s.x, s.y - (k - 1) * (c.feet - s.y))
      .setDepth(s.depth + glebia).setTint(kolor).setAlpha(alfa).setVisible(s.visible)
      .setBlendMode(add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    img.setScale(s.scaleX * k, s.scaleY * k);
    if (dolnaCzesc != null) {
      // Phaser 4 ignores setCrop here: cut a frame of only the lower part instead (cached on the texture).
      const f = s.frame, fh = f.height, fy = s.originY * fh + (c.feet - s.y) / s.scaleY;
      const od = Math.round(Math.max(0, Math.min(fh - 2, fy - (c.h * dolnaCzesc) / s.scaleY)));
      const nazwa = `${f.name}|dol${od}`, tex = s.texture;
      if (!tex.has(nazwa)) tex.add(nazwa, f.sourceIndex, f.cutX, f.cutY + od, f.cutWidth, f.cutHeight - od);
      img.setFrame(nazwa);
      img.setDisplayOrigin(s.displayOriginX, s.displayOriginY - od);
    }
    return img;
  }

  private zdejmij(s: Slime, co: 'lod' | 'brzeg' | 'blask') {
    const n = this.nakladki.get(s);
    if (!n?.[co]) return;
    n[co]!.destroy();
    n[co] = undefined;
  }

  /** Light where it's dark: several soft blobs of one texture at jittered spots and sizes – an uneven patch. */
  private swiatlo(x: number, y: number, r: number, kolor: number, moc: number, now: number, seed: number) {
    if (moc <= 0.01) return;
    for (let i = 0; i < 4; i++) {
      const f = seed * 3.7 + i * 2.1, mig = 0.75 + 0.25 * Math.sin(now / (90 + i * 37) + f) * Math.sin(now / 53 + f * 1.3);
      const ox = Math.sin(now / 410 + f) * r * 0.35 + (i - 1.5) * r * 0.22, oy = Math.cos(now / 370 + f * 1.7) * r * 0.25;
      const rr = r * (0.6 + 0.35 * ((i * 0.37 + 0.2) % 1)) * (0.92 + 0.08 * mig);
      this.plamy.push({ x: x + ox, y: y + oy, w: rr * 2, h: rr * 1.5, kolor, alfa: moc * 0.32 * mig });
    }
  }

  // Light layer: blobs drawn into one texture over the view, then every figure's silhouette is erased from it –
  // fully inside, half at its outline – so the light falls round the figures and only touches their edges.
  private plamy: { x: number; y: number; w: number; h: number; kolor: number; alfa: number }[] = [];
  private warstwa?: Phaser.GameObjects.RenderTexture;
  private pedzle: Phaser.GameObjects.Image[] = [];
  private pedzel(i: number) {
    if (!this.scene.textures.exists('magia-swiatlo')) {
      const t = this.scene.textures.createCanvas('magia-swiatlo', 64, 64)!, c = t.getContext();
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 64); t.refresh();
    }
    return (this.pedzle[i] ??= new Phaser.GameObjects.Image(this.scene, 0, 0, 'magia-swiatlo'));
  }
  private wycinki: Phaser.GameObjects.Image[] = [];
  private wycinek(i: number) { return (this.wycinki[i] ??= new Phaser.GameObjects.Image(this.scene, 0, 0, '__WHITE')); }

  private rysujSwiatlo(figury: readonly Phaser.GameObjects.Sprite[]) {
    if (!this.plamy.length) { this.warstwa?.setVisible(false); return; }
    const v = this.scene.cameras.main.worldView, vx = Math.floor(v.x) - 2, vy = Math.floor(v.y) - 2;
    const w = Math.ceil(v.width) + 4, h = Math.ceil(v.height) + 4;
    if (!this.warstwa) this.warstwa = this.scene.add.renderTexture(0, 0, w, h).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(GLEBIA - 1);
    const rt = this.warstwa;
    if (rt.width !== w || rt.height !== h) rt.resize(w, h);
    rt.setPosition(vx, vy).setVisible(true);
    rt.clear();
    this.plamy.forEach((p, i) => rt.draw(this.pedzel(i).setDisplaySize(p.w, p.h).setTint(p.kolor).setAlpha(p.alfa), p.x - vx, p.y - vy));
    let n = 0;
    for (const f of figury) {
      if (!f.visible || !f.active || f.alpha < 0.05) continue;
      const fr = f.frame, sx = f.scaleX, sy = f.scaleY;
      const cx = f.x + ((fr.width / 2 - f.displayOriginX) * sx) * (f.flipX ? -1 : 1), cy = f.y + (fr.height / 2 - f.displayOriginY) * sy;
      if (cx < vx - 40 || cy < vy - 40 || cx > vx + w + 40 || cy > vy + h + 40) continue;
      for (const [k, a] of [[1.08, 0.35], [1, 0.6], [0.88, 1]] as const) {
        const img = this.wycinek(n++).setTexture(f.texture.key, fr.name).setOrigin(0.5).setFlipX(f.flipX).setScale(sx * k, sy * k).setAlpha(a);
        rt.erase(img, cx - vx, cy - vy);
      }
    }
    rt.render();
  }

  private rysuj(now: number) {
    const g = this.g, a = this.gAdd;
    g.clear(); a.clear();
    const z = (this.gZiemia ??= this.scene.add.graphics().setDepth(-1e7 + 2));
    z.clear();
    this.plamy.length = 0;
    const ciemno = Math.max(0, Math.min(1, this.host.ciemno?.() ?? 0));
    const zywe = new Set<Slime>();
    for (const s of this.host.wrogowie()) {
      if (s.isDead || !s.active || !s.visible) continue;
      const c = this.cialo(s), seed = (s.x * 0.37 + s.y * 0.61) | 0;
      const lodNa = now < s.unieruchomionyDo, szronNa = !lodNa && now < s.ruchDo && s.ruchMnoz <= M.lod.zwolnienieRuch + 0.01 && !(now < s.atakDo);
      const pali = this.pali(s), stun = now < (this.pradDo.get(s) ?? 0), iskrzy = now < s.atakDo || stun;
      if (lodNa || szronNa || pali || iskrzy) zywe.add(s);
      const n = this.nakladki.get(s) ?? {};
      this.nakladki.set(s, n);
      if (lodNa) {
        n.brzeg = this.kopia(s, n.brzeg, 1.1, -0.02, 0xe6fbff, 0.9, false, 0.5);
        n.lod = this.kopia(s, n.lod, 1, 0.01, 0x8fd8f6, 0.6, false, 0.5);
        this.szronNaZiemi(z, c, 1, seed);
        this.lodowyBlok(g, c, now, seed);
      } else {
        this.zdejmij(s, 'lod'); this.zdejmij(s, 'brzeg');
        if (szronNa) { this.szron(g, c, now, seed); this.szronNaZiemi(z, c, 0.45, seed); }
      }
      if (pali) {
        n.blask = this.kopia(s, n.blask, 1.07, -0.01, 0xff8a2e, 0.18 + 0.08 * Math.sin(now / 70 + seed), true); // warm rim just round its outline
        const p = this.plomienie.get(s) ?? { do: this.obce.get(s)!, czas: M.ogien.paliMs };
        this.plomienNaCiele(g, c, now, Math.min(1, (p.do - now) / p.czas), seed, s.flipX);
        this.swiatlo(c.x, c.feet - c.h * 0.3, 26, 0xff9a40, ciemno, now, seed);
      } else this.zdejmij(s, 'blask');
      if (iskrzy) {
        this.iskry(a, c, now, stun);
        if (Math.sin(now / 37 + seed) > (stun ? -0.2 : 0.4)) this.swiatlo(c.x, c.feet - c.h * 0.5, stun ? 22 : 15, 0xd8ecff, ciemno * (stun ? 1 : 0.6), now, seed + 5);
      }
    }
    for (const [s, n] of this.nakladki) if (!zywe.has(s)) { n.lod?.destroy(); n.brzeg?.destroy(); n.blask?.destroy(); this.nakladki.delete(s); }
    for (const k of this.skoki) this.lecacyPlomien(a, k, now, ciemno);
    for (const d of this.dymy) this.dym(g, d, now);
    this.rysujSwiatlo([...this.host.wrogowie(), ...(this.host.bohaterowie?.() ?? [])]);
  }

  /** Slowed by frost: a few icy glints on the legs, inside the body. */
  private szron(g: Phaser.GameObjects.Graphics, c: { x: number; feet: number; w: number; h: number }, now: number, seed: number) {
    for (let i = 0; i < 6; i++) {
      const x = c.x + (((i * 0.618 + seed * 0.1) % 1) - 0.5) * c.w * 0.9, y = c.feet - ((i * 0.37) % 1) * c.h * 0.45 - PX;
      g.fillStyle(Math.sin(now / 160 + i) > 0.5 ? 0xffffff : 0xbfefff, 0.95);
      kw(g, x, y);
    }
  }

  /** The ground under a frozen one turns frosty: a ragged patch of pale blue and white world pixels (no glow, no rim). */
  private szronNaZiemi(z: Phaser.GameObjects.Graphics, c: { x: number; feet: number; w: number }, sila: number, seed: number) {
    const rx = c.w * (1.1 + 0.5 * sila), ry = rx * 0.5, krok = PX;
    for (let y = -ry; y <= ry; y += krok) for (let x = -rx; x <= rx; x += krok) {
      const wx = Math.round((c.x + x) / PX), wy = Math.round((c.feet + y) / PX);
      const d = (x / rx) ** 2 + (y / ry) ** 2;
      const h = Math.abs(Math.sin(wx * 12.9898 + wy * 78.233 + seed) * 43758.5453) % 1;
      const plama = Math.sin(wx * 0.9 + seed) * Math.cos(wy * 1.3 - seed) * 0.25;
      if (d > 0.55 + plama + h * 0.35) continue;
      z.fillStyle(h > 0.82 ? 0xffffff : h > 0.4 ? 0xcfeeff : 0x9fd4ef, (0.35 + 0.35 * (1 - d)) * sila);
      z.fillRect(wx * PX, wy * PX, PX, PX);
    }
  }

  /** Held in ice: shards and glints on the lower half of the body (the tinted copies do the rest). */
  private lodowyBlok(g: Phaser.GameObjects.Graphics, c: { x: number; feet: number; w: number; h: number }, now: number, seed: number) {
    const gora = c.feet - c.h * 0.5;
    for (let i = 0; i < 4; i++) {
      const x = c.x + (i / 3 - 0.5) * c.w * 0.95, hh = PX * (2 + ((i + seed) % 3));
      g.fillStyle(INK, 0.7).fillRect(Math.round(x / PX) * PX - PX, Math.round((gora - hh) / PX) * PX - PX, PX * 3, hh + PX);
      g.fillStyle(0xe6fbff, 0.95).fillRect(Math.round(x / PX) * PX, Math.round((gora - hh) / PX) * PX, PX, hh + PX);
    }
    const t = (now / 110 + seed) % 10;
    g.fillStyle(0xffffff, 1);
    kw(g, c.x - c.w * 0.3 + (t / 10) * c.w * 0.6, gora + c.h * 0.18);
    kw(g, c.x + c.w * 0.25, c.feet - c.h * 0.12);
  }

  /** Lightning: short zigzags crawling over the body, poking just past its edge. */
  private iskry(a: Phaser.GameObjects.Graphics, c: { x: number; feet: number; w: number; h: number }, now: number, mocno: boolean) {
    const n = mocno ? 4 : 2, faza = Math.floor(now / 60);
    for (let k = 0; k < n; k++) {
      let h = (faza * 31 + k * 97) >>> 0;
      const los = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
      let x = c.x + (los() - 0.5) * c.w * 1.1, y = c.feet - los() * c.h;
      const kat = los() * Math.PI * 2;
      for (let i = 0; i < 4; i++) {
        a.fillStyle(i === 0 ? 0xffffff : 0xfff3a0, 1);
        kw(a, x, y);
        x += Math.cos(kat + (i % 2 ? 0.9 : -0.9)) * PX * 1.6;
        y += Math.sin(kat + (i % 2 ? 0.9 : -0.9)) * PX * 1.6;
      }
    }
  }

  /** Burning: one or two pixel-art flames on the body itself – an arm, a leg, the clothes – teardrop shape with a
   *  yellow-white core, orange body, dark red rim and a flicking tip (like a classic pixel fire). */
  private plomienNaCiele(g: Phaser.GameObjects.Graphics, c: { x: number; feet: number; w: number; h: number }, now: number, zostalo: number, seed: number, flip: boolean) {
    const sila = 0.65 + 0.35 * Math.max(0, Math.min(1, zostalo));
    const miejsca = [
      { x: -0.5, y: 0.52 }, // ręka
      { x: 0.5, y: 0.5 },   // druga ręka
      { x: -0.18, y: 0.14 }, // noga
      { x: 0.08, y: 0.36 },  // ubranie na brzuchu
    ];
    const a = Math.abs(seed) % 4, b = (a + 1 + (Math.abs(seed >> 2) % 3)) % 4;
    const ile = Math.max(1, Math.min(2, Math.round(c.h / 6)));
    [a, b].slice(0, ile).forEach((m, i) => {
      const q = miejsca[m];
      const H = Math.max(5, c.h * 0.58 * sila * (i ? 0.8 : 1));
      this.plomyk(g, c.x + q.x * c.w * (flip ? -1 : 1), c.feet - q.y * c.h + H * 0.3, H, now, seed + i * 17);
    });
  }

  /** One pixel flame standing on (x, y), H world px tall. */
  private plomyk(g: Phaser.GameObjects.Graphics, x: number, y: number, H: number, now: number, seed: number) {
    const rows = Math.max(10, Math.round(H / PX)), cols = Math.max(3, Math.round(rows * 0.27));
    const klatka = Math.floor(now / 110 + seed);
    const sway = Math.sin(klatka * 1.3 + seed) * 0.35, jez = (klatka % 3) - 1;
    const r = (v: number) => (v < 0.3 ? Math.sqrt(1 - ((0.3 - v) / 0.3) ** 2) : 1) * (1 - v) ** 0.85;
    const w = (px: number, py: number) => {
      const v = py / rows, u = px / cols - sway * v * v;
      if (Math.abs(u) <= r(v) + 0.08) return true;
      // a side tongue and the flicking tip
      if (v > 0.45 && v < 0.75 && Math.abs(u - 0.62 * jez) < 0.18 * (0.75 - v) / 0.3) return true;
      return false;
    };
    const x0 = Math.round(x / PX) * PX, y0 = Math.round(y / PX) * PX;
    for (let py = 0; py < rows; py++) for (let px = -cols; px <= cols; px++) {
      if (!w(px, py)) continue;
      const brzeg = !w(px - 1, py) || !w(px + 1, py) || !w(px, py + 1) || (py > 0 && !w(px, py - 1));
      const v = py / rows, u = Math.abs(px / cols - sway * v * v) / Math.max(0.05, r(v));
      const kolor = brzeg ? 0xb5261b : v < 0.38 && u < 0.45 ? (v < 0.2 && u < 0.25 ? 0xfff6c8 : 0xffd23a) : v < 0.7 ? 0xff8a1e : 0xe8501c;
      g.fillStyle(kolor, 1).fillRect(x0 + px * PX, y0 - py * PX, PX, PX);
    }
  }

  /** A small fire clot hopping to the next enemy along a low arc. */
  private lecacyPlomien(a: Phaser.GameObjects.Graphics, k: Skok, now: number, ciemno: number) {
    const u = Math.min(1, (now - k.od) / k.ms);
    const tx = k.cel.x, ty = k.cel.y - 4;
    const pos = (v: number) => ({ x: k.zx + (tx - k.zx) * v, y: k.zy + (ty - k.zy) * v - Math.sin(Math.PI * v) * 6 });
    for (let i = 5; i >= 0; i--) {
      const v = Math.max(0, u - i * 0.05), p = pos(v);
      a.fillStyle(i === 0 ? 0xfff4b8 : i < 3 ? 0xffb43a : 0xff6a1e, 1 - i / 6);
      kw(a, p.x, p.y, i < 2 ? 2 : 1);
    }
    const p = pos(u);
    this.swiatlo(p.x, p.y, 14, 0xff9a40, ciemno, now, 7);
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

  /** Strong frost: ice shards burst off the legs. */
  private wybuchSzronu(s: Slime) {
    const g = this.scene.add.graphics().setDepth(GLEBIA + 2), c = this.cialo(s);
    const t = { u: 0 };
    this.scene.tweens.add({ targets: t, u: 1, duration: 280, onUpdate: () => {
      g.clear();
      for (let i = 0; i < 6; i++) {
        const sx = (i / 5 - 0.5) * c.w, d = 1 + t.u * 2;
        g.fillStyle(i % 2 ? 0xffffff : 0xbfefff, 1 - t.u);
        kw(g, c.x + sx * d * 0.7, c.feet - c.h * 0.25 - t.u * 3 * ((i % 3) + 1) * PX);
      }
    }, onComplete: () => g.destroy() });
  }

  /** Strong lightning: a bolt drops onto the creature. */
  private wyladowanie(s: Slime) {
    const g = this.scene.add.graphics().setDepth(GLEBIA + 2).setBlendMode(Phaser.BlendModes.ADD), c = this.cialo(s);
    const t = { u: 0 };
    this.scene.tweens.add({ targets: t, u: 1, duration: 240, onUpdate: () => {
      g.clear();
      let x = c.x, y = c.feet - c.h - 12;
      for (let i = 0; i < 9; i++) {
        g.fillStyle(i % 3 ? 0xfff3a0 : 0xffffff, 1 - t.u);
        kw(g, x, y);
        x += (i % 2 ? 1 : -1) * PX * 2; y += PX * 3;
      }
    }, onComplete: () => g.destroy() });
  }
}

/** The opaque box of a frame (lowest row = the feet), read once per texture frame. */
const OBRYSY = new Map<string, { x0: number; x1: number; y0: number; y1: number } | null>();
let skan: CanvasRenderingContext2D | null = null;
function obrysKlatki(f: Phaser.Textures.Frame) {
  const klucz = `${f.texture.key}|${f.name}`;
  if (OBRYSY.has(klucz)) return OBRYSY.get(klucz)!;
  let wynik: { x0: number; x1: number; y0: number; y1: number } | null = null;
  try {
    const img = f.source.image as CanvasImageSource, w = f.cutWidth, h = f.cutHeight;
    if (w > 0 && h > 0 && w <= 1024 && h <= 1024) {
      const c = (skan ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
      if (c) {
        c.canvas.width = w; c.canvas.height = h;
        c.clearRect(0, 0, w, h);
        c.drawImage(img, f.cutX, f.cutY, w, h, 0, 0, w, h);
        const d = c.getImageData(0, 0, w, h).data;
        let x0 = w, x1 = -1, y0 = h, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y;
        }
        if (x1 >= 0) wynik = { x0, x1: x1 + 1, y0, y1: y1 + 1 };
      }
    }
  } catch { wynik = null; }
  OBRYSY.set(klucz, wynik);
  return wynik;
}
