// Cuda świata stojące w samym świecie gry (content/cudaWTerenie.ts): jeden duży rysunek sortowany z postaciami po podstawie,
// jak zabytki i wielkie wodospady. Budowla z mapy znika pod nim (rysunek ją zastępuje), a blokuje tylko sama podstawa.
// Bohater za rysunkiem = rysunek prześwituje.
import Phaser from 'phaser';
import { TEREN_MIEJSCA, glebokoscWTerenie } from '../content/cudaWTerenie';
import { czytajRysunek } from '../gen/rysunekBin';
import { doCanvas } from '../gen/wspolne';
import { PX_PER_M, type Building, type CityMap } from '../map/CityMap';
import type { MapRenderer } from '../map/MapRenderer';
import { GEN_DOTS } from '../map/ziemia09';
import { dodajSiedlisko } from '../siedliska/rejestr';

const ZASIEG_M = 420;
/** Raz odczytane rysunki (tekstury żyją dłużej niż scena). */
const RYSUNKI = new Map<string, ReturnType<typeof czytajRysunek>>();
interface Stoi { id: string; x: number; y: number; szer: number; gl: number; /** Zabudowa zastąpiona rysunkiem: głębokość i szerokość. */ bud?: [number, number]; im?: Phaser.GameObjects.Image; cien?: Phaser.GameObjects.Image; wys: number }

/** Duże cuda na tej mapie bliżej niż r px od punktu. */
export function cudaWTereniePrzy(city: CityMap, x: number, y: number, r: number): { id: string; x: number; y: number }[] {
  if (city.loch) return [];
  const ll = city.toLatLon(x, y), out: { id: string; x: number; y: number }[] = [];
  if (!Number.isFinite(ll.lat + ll.lon)) return out;
  for (const id in TEREN_MIEJSCA) {
    const [la, lo] = TEREN_MIEJSCA[id];
    if (Math.abs(la - ll.lat) > 0.1 || Math.abs(lo - ll.lon) > 0.25) continue;
    const p = city.fromLatLon(la, lo);
    if (Math.hypot(p.x - x, p.y - y) < r) out.push({ id, x: Math.round(p.x), y: Math.round(p.y) });
  }
  return out;
}

export class CudaWTerenie {
  private stoja = new Map<string, Stoi>();
  private szukajOd = 0;
  private zniszczone = false;

  constructor(private scene: Phaser.Scene, private city: CityMap, view: MapRenderer) {
    view.cudCovers = (b) => this.zakrywa(b);
    scene.events.once('shutdown', () => this.destroy());
  }

  private zakrywa(b: Building) {
    const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2;
    for (const s of this.przy(x, y, 700)) if (s.bud && Math.abs(x - s.x) < s.bud[1] / 2 + 3 && y < s.y + 3 && y > s.y - s.bud[0] - 3) return true;
    return false;
  }

  private przy(x: number, y: number, r: number): Stoi[] {
    return cudaWTereniePrzy(this.city, x, y, r).map((q) => { const [, , szer, a, b] = TEREN_MIEJSCA[q.id]; return { ...q, szer, bud: a && b ? [a, b] : undefined, gl: glebokoscWTerenie(q.id, szer), wys: 0 }; });
  }

  /** Podstawa blokuje, a mapa pod nią maluje się bez drzew – jak plac bez konstrukcji. Podstawę wyznacza sam rysunek:
   * w każdym słupku od najniższego punktu w górę, najwyżej na głębokość `gl` – między baobabami można przejść. */
  private teren(s: Stoi, o: { w: number; h: number; px: Uint32Array }) {
    const { x, y, gl } = s, a = s.szer * 0.46, id = `cud:${s.id}:${x}:${y}`, bloki: number[] = [], KR = 8;
    for (let i = 0; i < o.w; i += KR) {
      const c = Math.min(o.w - 1, i + (KR >> 1)); let d = o.h - 1; while (d >= 0 && !(o.px[d * o.w + c] >>> 24)) d--;
      if (d < o.h - gl * GEN_DOTS * 1.4 - 4) continue;
      let g = d; while (g > 0 && d - g < gl * GEN_DOTS && o.px[(g - 1) * o.w + c] >>> 24) g--;
      const X = x + (i - o.w / 2) / GEN_DOTS, Y = y - (o.h - d) / GEN_DOTS, wys = Math.min((d - g) / GEN_DOTS, gl), y0 = Y - Math.max(4, wys - 2), n = bloki.length;
      // Sąsiednie słupki o prawie tej samej podstawie to jeden prostokąt.
      if (n && bloki[n - 2] === X && Math.abs(bloki[n - 1] - (Y - 2)) < 1.5 && Math.abs(bloki[n - 3] - y0) < 3) bloki[n - 2] = X + KR / GEN_DOTS;
      else bloki.push(X, y0, X + KR / GEN_DOTS, Y - 2);
    }
    if (s.bud) for (const b of this.city.buildingsIn({ x0: x - s.bud[1], y0: y - s.bud[0] - 60, x1: x + s.bud[1], y1: y + 10 })) if (this.zakrywa(b)) b.open = true;
    dodajSiedlisko(this.city, {
      id, typ: 'oboz', wersja: 1, seed: 1, rozmiar: 'czujka', x, y, obrys: [x - a - 8, y - gl - 8, x + a + 8, y - gl - 8, x + a + 8, y + 26, x - a - 8, y + 26], podstawa: 'brak', drzewa: 0, oczka: [],
      ramka: { x0: x - a - 20, y0: y - gl - 20, x1: x + a + 20, y1: y + 40 },
      bramy: [], pale: [], sciany: [], bloki, namioty: [], ognisko: { x, y }, ogniska: [], wieze: [], rekwizyty: [], sciezki: [], spawny: [],
      stwory: { czlonkowie: [], berserk: [], moc: 1, szef: 'wilk', obstawa: 'wilk', ileObstawy: 0 }, jaskinia: null, trudnosc: 0,
    });
  }

  private async postaw(s: Stoi) {
    const k = `cud-teren:${s.id}`;
    if (!this.scene.textures.exists(k)) {
      const r = await fetch(`widoki/teren/${s.id}.bin`).catch(() => null), b = r?.ok ? new Uint8Array(await r.arrayBuffer()) : null;
      if (!b || b[0] !== 0x78 || this.zniszczone) return;
      const o = czytajRysunek(b);
      RYSUNKI.set(s.id, o);
      if (!this.scene.textures.exists(k)) this.scene.textures.addCanvas(k, doCanvas(o))!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    if (this.zniszczone || !this.stoja.has(s.id)) return;
    this.teren(s, RYSUNKI.get(s.id)!);
    const h = this.scene.textures.get(k).source[0].height;
    s.wys = h / GEN_DOTS;
    // Cień na ziemi jak u budynków: ten sam kształt położony na prawo w dół.
    // Rozstawione szeroko (Stonehenge) cienia pod sobą nie mają: wyszedłby jeden wspólny, oderwany pas.
    if (s.bud || s.gl < s.szer * 0.4) s.cien = this.scene.add.image(s.x + s.szer * 0.04, s.y - 1, k).setOrigin(0.5, 1).setScale(1 / GEN_DOTS, 0.3 / GEN_DOTS).setTint(0x1e1a24).setTintMode(Phaser.TintModes.FILL).setAlpha(0.34).setFlipY(true).setOrigin(0.5, 0).setDepth(-1e7 + 1);
    s.im = this.scene.add.image(s.x, s.y, k).setOrigin(0.5, 1).setScale(1 / GEN_DOTS).setDepth(s.y - 3);
  }

  private zdejmij(s: Stoi) { s.im?.destroy(); s.cien?.destroy(); this.stoja.delete(s.id); }

  update(px: number, py: number, now: number, widok: Phaser.Geom.Rectangle) {
    if (now >= this.szukajOd) {
      this.szukajOd = now + 700;
      for (const s of this.przy(px, py, ZASIEG_M * PX_PER_M + 200)) {
        if (this.stoja.has(s.id) || !this.city.ready({ x0: s.x - s.szer / 2, y0: s.y - 200, x1: s.x + s.szer / 2, y1: s.y + 30 })) continue;
        this.stoja.set(s.id, s);
        void this.postaw(s);
      }
      for (const s of [...this.stoja.values()]) if (Math.hypot(s.x - px, s.y - py) > ZASIEG_M * PX_PER_M * 1.4 + 400) this.zdejmij(s);
    }
    for (const s of this.stoja.values()) {
      if (!s.im) continue;
      const widac = widok.x < s.x + s.szer && widok.right > s.x - s.szer && widok.y < s.y + s.wys * 0.4 && widok.bottom > s.y - s.wys;
      const za = py < s.y - s.gl && py > s.y - s.wys * 0.97 && Math.abs(px - s.x) < s.szer / 2;
      s.im.setVisible(widac).setAlpha(s.im.alpha + ((za ? 0.34 : 1) - s.im.alpha) * 0.14);
      s.cien?.setVisible(widac);
    }
  }

  /** Dla testów. */
  stan() { return [...this.stoja.values()].map(({ id, x, y, szer, gl, wys, im }) => ({ id, x, y, szer, gl, wys, gotowy: !!im })); }

  destroy() { if (this.zniszczone) return; this.zniszczone = true; for (const s of [...this.stoja.values()]) this.zdejmij(s); }
}
