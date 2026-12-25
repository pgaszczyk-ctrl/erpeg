// Strzały, które zostają (właściciel, 25.12.2026, po filmie z łuczniczką): trafiona strzała sterczy z przeciwnika i idzie
// razem z nim, chybiona wbija się w ziemię albo ścianę i po chwili znika. To tylko obraz: łup z wbitych strzał liczy nadal
// GameScene.wbijStrzale. Do tego delikatna poświata na ziemi pod przeciwnikiem, w którego poleci następny cios.
import Phaser from 'phaser';
import type { Slime } from '../objects/Slime';
import { SKALA_POSTACI } from '../skala';
import { TEX } from '../art';

export const SLADY_STRZAL = {
  /** Najwięcej strzał w jednym przeciwniku i razem na ekranie (słabsze telefony: połowa). */
  naPrzeciwniku: 4, razem: 28,
  /** Strzała w ziemi: tyle stoi, potem gaśnie (ms). */
  stoiMs: 6000, gasnieMs: 700,
  /** Drganie tuż po wbiciu (ms, radiany). */
  drzyMs: 170, drzy: 0.22,
};
export const POSWIATA_CELU = { kolor: 0xff6a3c, moc: 0.5, oddech: 0.12, okresMs: 1500, wejscieMs: 140 };

interface Wbita { im: Phaser.GameObjects.Image; od: number; kat: number; cel?: Slime; dx: number; dy: number }

export class SladyStrzal {
  private wbite: Wbita[] = [];
  private poswiata?: Phaser.GameObjects.Image;
  private cel?: Slime;
  private celOd = 0;

  constructor(private scene: Phaser.Scene, private lekko: boolean) {
    scene.events.once('shutdown', () => this.destroy());
  }

  private dodaj(x: number, y: number, kat: number, cel?: Slime) {
    const maks = this.lekko ? SLADY_STRZAL.razem / 2 : SLADY_STRZAL.razem;
    while (this.wbite.length >= maks) this.wbite.shift()!.im.destroy();
    const im = this.scene.add.image(x, y, TEX.arrowShot).setScale(0.5).setRotation(kat);
    const w: Wbita = { im, od: this.scene.time.now, kat, cel, dx: cel ? x - cel.x : 0, dy: cel ? y - cel.y : 0 };
    this.wbite.push(w);
    return w;
  }

  /** Grot chowa się w ciele: widać lotkę i drzewce po stronie, z której przyleciała. */
  wCel(cel: Slime, kat: number) {
    const swoje = this.wbite.filter(w => w.cel === cel);
    if (swoje.length >= SLADY_STRZAL.naPrzeciwniku) {
      swoje[0].im.destroy();
      this.wbite.splice(this.wbite.indexOf(swoje[0]), 1);
    }
    const r = Math.max(2, cel.size * 0.45), n = swoje.length;
    const w = this.dodaj(cel.x - Math.cos(kat) * r + (n % 2 ? 1.5 : -0.5), cel.y - 4 * (cel.kind.scale || 1) - (n % 3) * 1.8 - Math.sin(kat) * r * 0.5, kat + (n % 3 - 1) * 0.14, cel);
    w.im.setCrop(0, 0, 6, 3);
  }

  /** W ziemi strzała stoi skosem, lotką do góry; w ścianie zostaje tak, jak leciała. */
  wTeren(x: number, y: number, kat: number, sciana: boolean) {
    const lewo = Math.cos(kat) < 0;
    const w = this.dodaj(x, y, sciana ? kat : lewo ? Math.PI - 0.95 : 0.95);
    w.im.setCrop(0, 0, 6, 3).setDepth(sciana ? 1_039_000 : y);
  }

  update(cel: Slime | undefined) {
    const now = this.scene.time.now, S = SLADY_STRZAL;
    this.wbite = this.wbite.filter(w => {
      const wiek = now - w.od;
      if (w.cel ? !w.cel.active || w.cel.isDead : wiek > S.stoiMs + S.gasnieMs) { w.im.destroy(); return false; }
      if (w.cel) {
        const c = w.cel;
        w.im.setPosition(c.x + w.dx, c.y + w.dy).setDepth(c.depth + 0.02).setAlpha(c.alpha)
          .setVisible(c.visible && !c.inAir && !c.podZiemia);
      } else w.im.setAlpha(Math.min(1, (S.stoiMs + S.gasnieMs - wiek) / S.gasnieMs));
      const d = Math.max(0, 1 - wiek / S.drzyMs);
      w.im.setRotation(w.kat + Math.sin(wiek / 11) * S.drzy * d);
      return true;
    });
    this.rysujCel(cel, now);
  }

  private rysujCel(cel: Slime | undefined, now: number) {
    if (cel !== this.cel) { this.cel = cel; this.celOd = now; }
    if (!cel) { this.poswiata?.setVisible(false); return; }
    const P = POSWIATA_CELU;
    // Pod cieniem przeciwnika, na samej ziemi: nic nie zasłania i nie udaje zapowiedzi ataku.
    const im = this.poswiata ??= this.scene.add.image(0, 0, tekstura(this.scene)).setDepth(-1e7 + 0.75).setTint(P.kolor).setName('poswiata-celu');
    const w = Math.max(17, Math.min(46, cel.size * 3.1)), stopy = cel.depthOff || (cel.model3d ? 8 * SKALA_POSTACI : 4);
    const spokojnie = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const puls = spokojnie ? 0 : Math.sin(now * 2 * Math.PI / P.okresMs) * P.oddech;
    im.setPosition(cel.x, cel.y + stopy).setDisplaySize(w, w * 0.5).setVisible(cel.visible)
      .setAlpha((P.moc + puls) * Math.min(1, (now - this.celOd) / P.wejscieMs) * cel.alpha);
  }

  destroy() {
    for (const w of this.wbite) w.im.destroy();
    this.wbite = [];
    this.poswiata?.destroy();
    this.poswiata = this.cel = undefined;
  }
}

/** Miękki krąg: jasny brzeg, prawie pusty środek, bez ostrej linii. */
function tekstura(scene: Phaser.Scene) {
  const klucz = 'poswiata-celu', N = 64;
  if (scene.textures.exists(klucz)) return klucz;
  const t = scene.textures.createCanvas(klucz, N, N)!, c = t.getContext();
  const g = c.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  for (const [a, m] of [[0, 0.42], [0.45, 0.5], [0.7, 0.95], [0.82, 0.6], [1, 0]]) g.addColorStop(a, `rgba(255,255,255,${m})`);
  c.fillStyle = g;
  c.fillRect(0, 0, N, N);
  t.refresh();
  return klucz;
}
