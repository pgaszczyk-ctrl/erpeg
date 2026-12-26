// Konstrukcje siedlisk jako obiekty świata (jak korony drzew i zabytki): każdy odcinek palisady, namiot, wieża,
// rekwizyt i ognisko to osobny obraz z głębią = podstawa, więc bohater chowa się za nimi i wychodzi przed nie.
// Obrazy liczy kod (rysunki.ts) w pikselach generatora, NEAREST, skala 1/GEN_DOTS. Tworzone, gdy bohater jest
// blisko (WIDOK_M), sprzątane daleko. Podłoże (klepisko, ścieżki, cienie, palenisko) maluje generator kawałków.
import Phaser from 'phaser';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { GEN_DOTS } from '../map/ziemia09';
import { doCanvas } from '../gen/wspolne';
import { postawBryle, pokazBryle, wczytajBryle } from '../map/obrazBryly';
import { rysujOdcinek, rysujNamiot, rysujOgien, rysujMartwe, type Rysunek } from './rysunki';
import { rysujMurStylu, type StylMuru } from './muryRegionow';
import type { Pal, Siedlisko } from './typy';
import { wWielokacie } from './kolizje';

const WIDOK_M = 320, ZNIKA_M = 480;
const G = GEN_DOTS;

interface Postawione { obrazy: Phaser.GameObjects.Image[]; tekstury: string[]; ognie: Phaser.GameObjects.Image[]; nad: (Phaser.GameObjects.Image | null)[]; rodzajNad: ('gar' | 'rozen' | null)[] }

export class WidokSiedlisk {
  private postawione = new Map<string, Postawione>();
  private klatka = 0;
  private nastepnaKlatka = 0;

  constructor(private scene: Phaser.Scene, private city: CityMap) {
    scene.events.once('shutdown', () => this.destroy());
  }

  private tekstura(klucz: string, r: Rysunek) {
    if (!this.scene.textures.exists(klucz)) {
      const t = this.scene.textures.addCanvas(klucz, doCanvas(r.o))!;
      t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }

  /** Obraz w świecie: kotwica rysunku (px generatora) w punkcie mapy (x, y), głębia = podstawa. */
  private obraz(klucz: string, r: Rysunek, x: number, y: number, glebia: number) {
    this.tekstura(klucz, r);
    return this.scene.add.image(x, y, klucz).setOrigin(r.kx / r.o.w, r.ky / r.o.h).setScale(1 / G).setDepth(glebia);
  }

  private postaw(s: Siedlisko): Postawione {
    const obrazy: Phaser.GameObjects.Image[] = [];
    const tekstury: string[] = [];
    const wlasna = (klucz: string, r: Rysunek, x: number, y: number, glebia: number) => {
      tekstury.push(klucz);
      obrazy.push(this.obraz(klucz, r, x, y, glebia));
    };
    // Fort: ciągły gruby mur (rysujMurStylu: kamień, bale albo mur obszaru świata) kawałkami ~5 m wzdłuż ścian kolizji;
    // same słupy bram jak w obozach.
    const fort = s.typ === 'fort';
    const daneFortu = (s as { fort?: { zaloga: string; mur?: StylMuru } }).fort;
    const styl: StylMuru = daneFortu?.mur ?? (daneFortu?.zaloga === 'tryby' ? 'kamien' : 'bale');
    if (fort) {
      const w = s.sciany;
      let kaw: { ax: number; ay: number; bx: number; by: number; s0: number; zew: number }[] = [], dl = 0, sCal = 0, nr = 0;
      const zamknij = () => {
        if (!kaw.length) return;
        const r = rysujMurStylu(kaw, styl);
        const glebia = Math.max(...kaw.flatMap((q) => [q.ay, q.by])) / G;
        wlasna(`siedl:${s.id}:m${nr++}`, { ...r, kx: 0, ky: 0 }, -r.kx / G, -r.ky / G, glebia);
        kaw = []; dl = 0;
      };
      for (let i = 0; i < w.length; i += 4) {
        const L = Math.hypot(w[i + 2] - w[i], w[i + 3] - w[i + 1]);
        // Przerwa (brama) albo pełny kawałek: nowy obraz.
        if (kaw.length && (Math.hypot(w[i] - kaw[kaw.length - 1].bx / G, w[i + 1] - kaw[kaw.length - 1].by / G) > 0.01 || dl > 5 * PX_PER_M)) zamknij();
        // Która strona odcinka jest na zewnątrz fortu (normalna (−dy, dx) albo przeciwna).
        const ddx = (w[i + 2] - w[i]) / (L || 1), ddy = (w[i + 3] - w[i + 1]) / (L || 1);
        const mx = (w[i] + w[i + 2]) / 2, my = (w[i + 1] + w[i + 3]) / 2;
        const zew = wWielokacie(s.obrys, mx - ddy * 2, my + ddx * 2) ? -1 : 1;
        kaw.push({ ax: w[i] * G, ay: w[i + 1] * G, bx: w[i + 2] * G, by: w[i + 3] * G, s0: sCal * G, zew });
        dl += L; sCal += L;
      }
      zamknij();
    }
    // Palisada odcinkami (do 4 pali): obraz z pali w px generatora, kotwica = lewy-górny róg w świecie.
    const odc = new Map<number, Pal[]>();
    for (const p of s.pale) {
      if (fort && !p.brama) continue;
      const l = odc.get(p.odc) ?? [];
      l.push({ ...p, x: p.x * G, y: p.y * G });
      odc.set(p.odc, l);
    }
    for (const [n, l] of odc) {
      const r = rysujOdcinek(l, s.typ === 'driady', fort && styl === 'kamien');
      const glebia = Math.max(...l.map((p) => p.y)) / G;
      // r.kx/r.ky = minus lewy-górny róg obrazu w px generatora świata: obraz stawiamy lewym-górnym rogiem.
      wlasna(`siedl:${s.id}:p${n}`, { ...r, kx: 0, ky: 0 }, -r.kx / G, -r.ky / G, glebia);
    }
    for (const [i, n] of s.namioty.entries()) {
      const r = rysujNamiot({ ...n, x: 0, y: 0, w: n.w * G, d: n.d * G });
      wlasna(`siedl:${s.id}:n${i}`, r, n.x, n.y, n.y + n.d / 2);
    }
    // Strażnice i sprzęty to bryły pod różnymi kątami (src/dekoracje/sprzety.ts).
    for (const w of s.wieze) obrazy.push(postawBryle(this.scene, { typ: 'o_wieza', kat: -0.3, seed: 0 }, w.x, w.y, w.y + 1.9 * PX_PER_M));
    for (const q of s.rekwizyty) {
      const n = Math.abs(q.seed) % 5;
      obrazy.push(postawBryle(this.scene, { typ: `o_${q.rodzaj}`, kat: -0.75 + n * 0.25, seed: n % 2 }, q.x, q.y, q.y));
    }
    // Rumowisko: głazy (każdy swój rysunek – różne bryły); bagno: martwe drzewa.
    for (const [i, g] of (s.glazy ?? []).entries()) obrazy.push(postawBryle(this.scene, { typ: 'o_glaz', kat: ((i * 7) % 6) * 0.2 - 0.6, seed: Math.abs(g.seed) % 6, skala: Math.max(0.5, Math.round(g.r * G / 6 * 4) / 4) }, g.x, g.y, g.y + g.r * 0.5));
    for (const m of s.martwe ?? []) {
      const k = `siedl:martwe:${m.seed % 5}`;
      obrazy.push(this.obraz(k, rysujMartwe(m.seed % 5), m.x, m.y, m.y));
    }
    for (let f = 0; f < 3; f++) this.tekstura(`siedl:ogien${f}`, rysujOgien(f));
    const rg = rysujOgien(0);
    const ognie = (s.typ === 'driady' ? [] : s.ogniska).map((o) => this.obraz('siedl:ogien0', rg, o.x, o.y, o.y + 1));
    obrazy.push(...ognie);
    // Gar albo rożen nad ogniem (3 klatki: bulgotanie / obracanie pieczeni).
    const rodzajNad = s.nadOgniem ?? s.ogniska.map(() => null);
    const nad = (s.typ === 'driady' ? [] : s.ogniska).map((o, i) => {
      const w = rodzajNad[i];
      if (!w) return null;
      for (let f = 0; f < 3; f++) void wczytajBryle({ typ: `o_${w}`, kat: -0.3, seed: f }).catch(() => undefined);
      const im = postawBryle(this.scene, { typ: `o_${w}`, kat: -0.3, seed: 0 }, o.x, o.y, o.y + 2);
      obrazy.push(im);
      return im;
    });
    return { obrazy, tekstury, ognie, nad, rodzajNad };
  }

  private zdejmij(id: string) {
    const p = this.postawione.get(id);
    if (!p) return;
    for (const o of p.obrazy) o.destroy();
    for (const k of p.tekstury) if (this.scene.textures.exists(k)) this.scene.textures.remove(k);
    this.postawione.delete(id);
  }

  /** Co klatkę: stawia/sprząta siedliska wg odległości, animuje ogień, ukrywa obiekty poza ekranem. */
  update(px: number, py: number, now: number, widok: Phaser.Geom.Rectangle) {
    const blisko = WIDOK_M * PX_PER_M, daleko = ZNIKA_M * PX_PER_M;
    for (const s of this.city.siedliska) {
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < blisko && !this.postawione.has(s.id)) this.postawione.set(s.id, this.postaw(s));
      else if (d > daleko && this.postawione.has(s.id)) this.zdejmij(s.id);
    }
    if (now >= this.nastepnaKlatka) {
      this.klatka = (this.klatka + 1) % 3;
      this.nastepnaKlatka = now + 140 + Math.random() * 60;
    }
    for (const p of this.postawione.values()) {
      for (const o of p.obrazy) {
        const b = o.getBounds();
        o.setVisible(b.right > widok.x && b.x < widok.right && b.bottom > widok.y && b.y < widok.bottom);
      }
      for (const [i, o] of p.ognie.entries()) {
        if (!o.visible) continue;
        o.setTexture(`siedl:ogien${(this.klatka + i) % 3}`);
        const n = p.nad[i];
        if (n && p.rodzajNad[i]) pokazBryle(n, { typ: `o_${p.rodzajNad[i]!}`, kat: -0.3, seed: (this.klatka + i) % 3 });
        // Dym z ogniska, a znad garu biała para – rzadkie kłębki unoszące się i znikające.
        if (Math.random() < 0.06) this.klab(o.x + (Math.random() - 0.5) * 3, o.y - (n ? 14 : 8), p.rodzajNad[i] === 'gar' ? 0xf2f0e8 : 0x8a8580);
      }
    }
  }

  private klab(x: number, y: number, kolor: number) {
    if (!this.scene.textures.exists('siedl:klab')) {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(2, 1, 4, 6); g.fillRect(1, 2, 6, 4);
      this.scene.textures.addCanvas('siedl:klab', c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const k = this.scene.add.image(x, y, 'siedl:klab').setTint(kolor).setAlpha(0.55).setScale(0.35).setDepth(y + 30);
    this.scene.tweens.add({ targets: k, y: y - 14, x: x + 3 + Math.random() * 3, alpha: 0, scale: 0.8, duration: 1600 + Math.random() * 600, onComplete: () => k.destroy() });
  }

  destroy() {
    for (const id of [...this.postawione.keys()]) this.zdejmij(id);
  }
}

