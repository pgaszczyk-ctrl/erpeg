// Nagrobki, ławki, kotły i inne drobne bryły jako osobne obrazki sortowane z postaciami (modele: src/dekoracje/sprzety.ts).
// Na cmentarzu są ich setki, więc obrazek ma tylko to, co widać (pula), a wszystkie rysunki leżą na jednej wspólnej
// teksturze i liczą się w tle raz na rodzaj, kąt i ćwiartkę kamery. Stoją na pełnych pikselach świata, więc nie pływają.
import * as Phaser from 'phaser';
import { GEN_DOTS } from './ziemia09';
import { ziemiaWTle, type ObrazWejscia } from './Podloze09';
import { PLASKIE } from '../dekoracje/sprzety';
import type { Sprzet } from './sprzetyZiemia';

const BOK = 1024, ZAPAS_WIDOKU = 34;
interface Klatka { nazwa: string; ox: number; oy: number }
interface Rzecz { s: Sprzet; klucz: string }

export class Sprzety {
  private readonly tekstura: string;
  private tex: Phaser.Textures.CanvasTexture;
  private klatki = new Map<string, Klatka | null>();
  private gotowe: { klucz: string; o: ObrazWejscia }[] = [];
  private uzyte = new Map<Rzecz, Phaser.GameObjects.Image>();
  private wolne: Phaser.GameObjects.Image[] = [];
  private kawalki = new Map<string, Rzecz[]>();
  private wx = NaN; private wy = NaN; private wz = 0; private cw = -1; private sn = -1; private zmiana = true; private rozdanie = 0;
  private px = 1; private py = 1; private rzad = 0; private nr = 0; private zywy = true;
  private static ile = 0;

  constructor(private scene: Phaser.Scene, private snieg: (x: number, y: number) => number) {
    this.tekstura = `stojacy-bryly-${Sprzety.ile++}`;
    this.tex = scene.textures.createCanvas(this.tekstura, BOK, BOK)!;
    this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    scene.events.once('shutdown', () => { this.zywy = false; for (const im of [...this.uzyte.values(), ...this.wolne]) im.destroy(); this.uzyte.clear(); this.wolne = []; scene.textures.remove(this.tekstura); });
  }

  ustaw(kawalek: string, lista: Sprzet[] | undefined) {
    this.usun(kawalek);
    if (lista?.length) this.kawalki.set(kawalek, lista.map((s) => ({ s, klucz: `${s.typ}|${Math.round(s.kat * 200)}|${s.seed}|${s.skala ?? 1}` })));
    this.zmiana = true;
  }
  usun(kawalek: string) {
    const l = this.kawalki.get(kawalek);
    if (!l) return;
    this.kawalki.delete(kawalek);
    for (const r of l) this.schowaj(r);
  }
  /** Do testów i podglądu: co stoi w pobliżu (px mapy). */
  lista() { return [...this.kawalki.values()].flat().map((r) => r.s); }
  stan() { return { widoczne: [...this.uzyte.values()].filter((i) => i.visible).length, klatki: this.klatki.size, wolne: this.wolne.length }; }

  private schowaj(r: Rzecz) {
    const im = this.uzyte.get(r);
    if (!im) return;
    this.uzyte.delete(r);
    im.setVisible(false).removeFromDisplayList();
    this.wolne.push(im);
  }

  /** Rysunek trafia na wspólną teksturę półkami; gdy się zapełni, zaczyna od nowa. */
  private wklej(klucz: string, o: ObrazWejscia) {
    const w = o.obraz.width, h = o.obraz.height;
    if (this.px + w + 1 > BOK) { this.px = 1; this.py += this.rzad + 1; this.rzad = 0; }
    if (this.py + h + 1 > BOK) {
      this.tex.getContext().clearRect(0, 0, BOK, BOK);
      for (const k of this.klatki.values()) if (k) this.tex.remove(k.nazwa);
      this.klatki.clear();
      for (const r of [...this.uzyte.keys()]) this.schowaj(r);
      this.px = this.py = 1; this.rzad = 0; this.zmiana = true;
    }
    this.tex.getContext().drawImage(o.obraz, this.px, this.py);
    const nazwa = `b${++this.nr}`;
    this.tex.add(nazwa, 0, this.px, this.py, w, h);
    this.klatki.set(klucz, { nazwa, ox: o.ox, oy: o.oy });
    this.px += w + 1; this.rzad = Math.max(this.rzad, h);
  }

  private klatka(r: Rzecz) {
    const klucz = `${r.klucz}|${this.cw}|${this.sn}`, k = this.klatki.get(klucz);
    if (k !== undefined) return k;
    this.klatki.set(klucz, null);
    ziemiaWTle().sprzet(r.s, this.cw, this.sn / 3).then((o) => { if (this.zywy) this.gotowe.push({ klucz, o }); }).catch(() => { this.klatki.delete(klucz); });
    return null;
  }

  update(v: Phaser.Geom.Rectangle, cwierc: number, now: number) {
    if (this.gotowe.length) {
      for (const g of this.gotowe.splice(0)) if (this.klatki.has(g.klucz)) this.wklej(g.klucz, g.o);
      this.tex.refresh();
      this.zmiana = true;
    }
    const cx = v.centerX, cy = v.centerY, q = cwierc & 3, sn = Math.round(Math.max(0, Math.min(1, this.snieg(cx, cy))) * 3);
    if (q !== this.cw || sn !== this.sn) { this.cw = q; this.sn = sn; this.zmiana = true; for (const r of [...this.uzyte.keys()]) this.schowaj(r); }
    if (!this.zmiana && Math.abs(cx - this.wx) < 8 && Math.abs(cy - this.wy) < 8 && Math.abs(v.width - this.wz) < 2 && now - this.rozdanie < 1500) return;
    this.zmiana = false; this.wx = cx; this.wy = cy; this.wz = v.width; this.rozdanie = now;
    const x0 = (v.x - ZAPAS_WIDOKU) * GEN_DOTS, y0 = (v.y - ZAPAS_WIDOKU) * GEN_DOTS, x1 = (v.right + ZAPAS_WIDOKU) * GEN_DOTS, y1 = (v.bottom + ZAPAS_WIDOKU) * GEN_DOTS;
    for (const l of this.kawalki.values()) for (const r of l) {
      const s = r.s, widac = s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1;
      if (!widac) { this.schowaj(r); continue; }
      if (this.uzyte.has(r)) continue;
      const k = this.klatka(r);
      if (!k) continue;
      const im = this.wolne.pop() ?? this.scene.add.image(0, 0, this.tekstura);
      im.addToDisplayList();
      im.setTexture(this.tekstura, k.nazwa).setScale(1 / GEN_DOTS).setDisplayOrigin(k.ox, k.oy).setPosition(s.x / GEN_DOTS, s.y / GEN_DOTS)
        .setDepth(PLASKIE.has(s.typ) ? -1e7 + 0.3 : s.y / GEN_DOTS).setAlpha(1).setName(`sprzet:${s.typ}`).setVisible(true);
      this.uzyte.set(r, im);
    }
  }
}
