// Fala II wychodzi z wejścia jeden po drugim, rozstawia się dookoła i dopiero wtedy atakuje
// (właściciel, 23.12.2026). Tu ruch i kurz; kto i dokąd: src/balans/wejscia.ts.
import Phaser from 'phaser';
import type { Slime } from '../objects/Slime';
import { WEJSCIA, type TypWejscia, type Wejscie } from '../balans/wejscia';
import type { Wlaz } from '../balans/kanaly';
import { pukanie } from '../sfx';
import { wallHeight } from '../map/MapRenderer';
import { teksturaWejscia } from './wejsciaObraz';
import { jestNora } from '../loch/wejscieBryla';
import type { MapRenderer } from '../map/MapRenderer';

type Punkt = { x: number; y: number };
interface Wpis { e: Slime; w: Wejscie; cel: Punkt; od: number; bieg: number; kopie: boolean; faza: 0 | 1 | 2 | 3; kret: number; grupa: string }

const KURZ: Record<TypWejscia, number[]> = {
  krata: [0x9fb8b0, 0x6f8f8c, 0xc8d8d0], norka: [0x8a6844, 0x5e432d, 0xa88458], tunel: [0xa07a4c, 0x694b2e, 0xc09a68],
  jama: [0x76705f, 0x4a463c, 0x9a9484], drzwi: [0xd8c39a, 0xa89878, 0xffc15a], klapa: [0xd8c39a, 0xa89878, 0x8a8478],
};
/** Wysokość skoku (px mapy) i prędkość (px/s). */
const RUCH: Record<TypWejscia, { skok: number; v: number; wspina: number }> = {
  krata: { skok: 7, v: 46, wspina: 300 }, norka: { skok: 6, v: 48, wspina: 240 }, tunel: { skok: 3, v: 40, wspina: 260 },
  jama: { skok: 5, v: 62, wspina: 180 }, drzwi: { skok: 0, v: 38, wspina: 120 }, klapa: { skok: 1.5, v: 36, wspina: 300 },
};

export class Wychodzenie {
  private wpisy: Wpis[] = [];
  private kretowisko?: Phaser.GameObjects.Graphics;
  private slady: { x: number; y: number; t: number; r: number }[] = [];
  constructor(private s: Phaser.Scene, private cisza: () => boolean) {}

  dodaj(e: Slime, w: Wejscie, cel: Punkt, i: number, grupa: string, kopie: boolean) {
    const d = Math.hypot(cel.x - w.x, cel.y - w.y);
    e.wychodzi = true;
    e.podZiemia = true;
    e.setAlpha(0).setPosition(w.x, w.y);
    e.home.set(cel.x, cel.y);
    this.wpisy.push({ e, w, cel, grupa, kopie, faza: 0, kret: 0, od: this.s.time.now + 350 + i * WEJSCIA.coMs, bieg: kopie ? 700 : Math.max(320, d / RUCH[w.typ].v * 1000) });
  }

  trwa(grupa?: string) { return grupa ? this.wpisy.some(q => q.grupa === grupa) : this.wpisy.length > 0; }

  kurz(x: number, y: number, typ: TypWejscia, ile: number, moc = 1) {
    if (!this.s.cameras.main.worldView.contains(x, y)) return;
    for (let i = 0; i < ile; i++) {
      const r = Math.random() < .35 ? 1 : .5 + Math.random();
      const p = this.s.add.rectangle(x + (Math.random() - .5) * 8, y + (Math.random() - .5) * 3, r * 2, r * 2, KURZ[typ][i % 3]).setDepth(y + 3);
      const tx = p.x + (Math.random() - .5) * 20 * moc;
      this.s.tweens.add({ targets: p, x: tx, duration: 360 + Math.random() * 260, onComplete: () => p.destroy() });
      this.s.tweens.add({ targets: p, y: { from: p.y, to: p.y - 5 - Math.random() * 8 * moc }, duration: 170, yoyo: true, ease: 'Quad.Out' });
      this.s.tweens.add({ targets: p, alpha: 0, delay: 260, duration: 260 });
    }
  }

  private rysujKretowisko(now: number) {
    this.slady = this.slady.filter(q => now - q.t < 1500);
    if (!this.slady.length) { this.kretowisko?.clear(); return; }
    const g = (this.kretowisko ??= this.s.add.graphics().setDepth(-1e7 + .9)).clear();
    for (const q of this.slady) {
      const a = Math.min(1, (1500 - (now - q.t)) / 500), swiezy = now - q.t < 180 ? 1 : 0;
      g.fillStyle(0x4d3623, a).fillEllipse(q.x + .7, q.y + .8, q.r * 2 + 1.5, q.r * 1.3 + 1);
      g.fillStyle(0x84623c, a).fillEllipse(q.x, q.y - swiezy, q.r * 2, q.r * 1.25);
      g.fillStyle(0xa07a4c, a).fillRect(q.x - q.r * .6, q.y - q.r * .5 - swiezy, q.r * .8, .7);
    }
  }

  update(now: number) {
    for (const q of this.wpisy) {
      const { e, w, cel } = q, R = RUCH[w.typ], t = now - q.od;
      if (!e.active || e.isDead) { q.faza = 3; continue; }
      if (q.faza === 3) { e.vel.set(0, 0); continue; }
      const kat = Math.atan2(cel.y - w.y, cel.x - w.x), dx = Math.cos(kat), dy = Math.sin(kat);
      if (t < 0) { e.setAlpha(0); continue; }
      // Z drzwi wychodzą przed ścianę budynku, nie za nią.
      const przod = (y: number, u: number) => w.budynek && u < .6 ? Math.max(y, w.budynek.y1 + .2) : y;
      const H = Math.max(9, e.wysokoscChibi * .5 || 11);
      const wspina = (u: number, x: number, y: number) => {
        e.setAlpha(1).setPosition(x, y);
        e.zanurz = H * (1 - u) ** 1.6;
        e.unies = u > .7 ? (u - .7) * 5 : 0;
        e.vel.set(dx * 12, dy * 12);
      };
      if (q.kopie) {
        // Kopacz jedzie pod ziemią garbem i wyskakuje dopiero na miejscu.
        if (t < q.bieg) {
          const u = t / q.bieg, x = w.x + (cel.x - w.x) * u + Math.sin(u * 14) * 1.6, y = w.y + (cel.y - w.y) * u;
          e.setAlpha(0).setPosition(x, y);
          if (now - q.kret > 55) { q.kret = now; this.slady.push({ x, y: y + 3, t: now, r: 3.2 + Math.random() * 1.2 }); if (Math.random() < .5) this.kurz(x, y + 3, 'tunel', 1, .5); }
          continue;
        }
        if (q.faza < 2) { q.faza = 2; this.kurz(cel.x, cel.y + 3, 'tunel', 14, 1.5); if (!this.cisza()) pukanie(.25); }
        const u = (t - q.bieg) / 300;
        if (u < 1) { wspina(u, cel.x, cel.y); e.unies = Math.sin(Math.min(1, u) * Math.PI) * 5; e.setDepth(e.y); continue; }
      } else {
        if (q.faza === 0) { q.faza = 1; this.kurz(w.x, w.y + 2, w.typ, w.typ === 'drzwi' ? 4 : 9); if (!this.cisza()) pukanie(.2); }
        if (t < R.wspina) {
          if (w.typ === 'drzwi') { e.setAlpha(Math.min(1, t / 90)).setPosition(w.x, w.y); e.vel.set(dx * R.v, dy * R.v); }
          else wspina(t / R.wspina, w.x, w.y);
          e.setDepth(przod(e.y + 1, 0));
          continue;
        }
        const u = (t - R.wspina) / q.bieg;
        if (u < 1) {
          e.setAlpha(1).setPosition(w.x + (cel.x - w.x) * u, w.y + (cel.y - w.y) * u);
          e.setDepth(przod(e.y + 1, u)).zanurz = 0;
          // Pierwszy długi skok z dziury, potem dobiegnięcie. Bandyci po prostu wychodzą.
          e.unies = R.skok * (u < .6 ? Math.sin(u / .6 * Math.PI) : Math.abs(Math.sin((u - .6) / .4 * Math.PI)) * .35);
          e.vel.set(dx * R.v, dy * R.v);
          continue;
        }
      }
      q.faza = 3;
      e.setPosition(cel.x, cel.y).setAlpha(1).setDepth(cel.y);
      e.unies = e.zanurz = 0;
      e.vel.set(0, 0);
      e.podZiemia = false;
      if (!q.kopie) this.kurz(cel.x, cel.y + 4, w.typ, 4, .7);
      q.od = now;
    }
    this.rysujKretowisko(now);
    // Ruszają razem, dopiero gdy wyszli wszyscy.
    for (const g of new Set(this.wpisy.map(q => q.grupa))) {
      const lista = this.wpisy.filter(q => q.grupa === g);
      if (lista.some(q => q.faza !== 3) || now - Math.max(...lista.map(q => q.od)) < WEJSCIA.potemMs) continue;
      for (const { e } of lista) e.wychodzi = false;
      this.wpisy = this.wpisy.filter(q => q.grupa !== g);
    }
  }
}

interface Obraz { img: Phaser.GameObjects.Image; blask: Phaser.GameObjects.Image; stan: string; w: Wejscie; alarm: boolean; numer: number; x: number; y: number }

/** Wejścia na mapie: zamknięte, drżące tuż przed falą, otwarte i świecące, gdy trzeba zejść. */
export class WejsciaMapy {
  private obrazy = new Map<string, Obraz>();
  private kurzPo = 0;
  constructor(private s: Phaser.Scene, private wychodzenie: Wychodzenie, private mapa?: Pick<MapRenderer, 'wejscie'>) {
    if (!s.textures.exists('wejscie-blask')) {
      const c = s.textures.createCanvas('wejscie-blask', 64, 64)!, g = c.context.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.context.fillStyle = g; c.context.fillRect(0, 0, 64, 64); c.refresh();
    }
  }
  pokaz(lista: Wlaz[]) {
    for (const [id, o] of this.obrazy) if (!lista.some(p => p.id === id)) { o.img.destroy(); o.blask.destroy(); this.obrazy.delete(id); }
    for (const p of lista) {
      const w = p.wejscie, otwarte = p.alarm || p.numer === 1 || p.numer >= 3, stan = `${w.typ}|${otwarte}|${Math.round(w.x)}|${Math.round(w.y)}`;
      let o = this.obrazy.get(p.id);
      if (o?.stan !== stan) {
        o?.img.destroy(); o?.blask.destroy();
        const spadek = w.kat === undefined ? 0 : -Math.cos(w.kat) / Math.max(.35, Math.abs(Math.sin(w.kat)));
        const t = teksturaWejscia(this.s, w.typ, otwarte, spadek, w.budynek ? Math.round(Math.max(14, Math.min(24, wallHeight(w.budynek) * 2 - 4))) : 24);
        const glebia = t.naZiemi ? -1e7 + .7 : w.typ === 'drzwi' ? Math.max(w.y, (w.budynek?.y1 ?? w.y) + .06) : w.y - 1;
        const img = this.s.add.image(w.x, w.y, t.klucz).setOrigin(t.ox, t.oy).setScale(.5).setDepth(glebia);
        const blask = this.s.add.image(w.x, w.y - (t.naZiemi ? 0 : 4), 'wejscie-blask').setBlendMode(Phaser.BlendModes.ADD).setDepth(glebia + .01).setAlpha(0);
        o = { img, blask, stan, w, alarm: false, numer: 0, x: w.x, y: w.y };
        this.obrazy.set(p.id, o);
        this.bryla(o);
      }
      o.alarm = p.alarm; o.numer = p.numer;
    }
  }
  /** Jama, norka i tunel jako bryły w kolorach ziemi z tego miejsca (jak wejścia do jaskiń), na pełnym pikselu świata. */
  private bryla(o: Obraz) {
    const typ = o.w.typ;
    if (!this.mapa || !jestNora(typ)) return;
    const X = Math.round(o.w.x * 2), Y = Math.round(o.w.y * 2);
    o.x = X / 2; o.y = Y / 2;
    o.img.setVisible(false);
    const stary = () => { if (o.img.active) o.img.setVisible(true); };
    this.mapa.wejscie({ id: 'nora', typ, x: X, y: Y, kat: 0, skala: 1.1, seed: Math.abs(X * 7 + Y) % 4 }, 0).then(r => {
      if (!o.img.active) return;
      const klucz = `bryla-nora-${X}-${Y}`;
      if (!this.s.textures.exists(klucz)) this.s.textures.addCanvas(klucz, r.obraz)?.setFilter(1 /* NEAREST */);
      o.img.setTexture(klucz).setDisplayOrigin(r.ox, r.oy).setPosition(o.x, o.y).setVisible(true);
      o.img.once('destroy', () => this.s.textures.remove(klucz));
    }).catch(stary);
  }
  krok(now: number, blisko: (p: Punkt) => boolean) {
    for (const o of this.obrazy.values()) {
      const drzy = o.alarm || (o.numer === 2 && now % 2600 < 260);
      o.img.setPosition(o.x + (drzy ? Math.round(Math.sin(now / 22)) * .5 : 0), o.y + (o.alarm ? Math.round(Math.cos(now / 31)) * .5 : 0));
      const schodz = o.numer >= 3 && !o.alarm, u = .5 + .5 * Math.sin(now / 420);
      o.blask.setTint(o.alarm ? 0xff6a3a : 0xffb84a).setDisplaySize(schodz ? 34 : 30, schodz ? 24 : 22).setAlpha(o.alarm ? .5 : schodz ? .22 + .2 * u : 0);
      if (o.alarm && now > this.kurzPo && blisko(o)) { this.kurzPo = now + 140; this.wychodzenie.kurz(o.x, o.y, o.w.typ, 2, .6); }
    }
  }
}
