// Wielkie wodospady (content/wielkieWodospady.ts): skalna ściana ze spadającą wodą jako jeden obiekt świata, sortowany
// z postaciami po swojej podstawie jak zabytki; u stóp jeziorko (oczko siedliska: rysuje je generator, blokuje CityMap)
// i polana bez drzew, żeby było widać całość. Gdy bohater jest za ścianą, obraz robi się przejrzysty. Kamera przy
// wodospadzie podnosi się, żeby pokazać jak najwięcej wysokości (`podnies`).
import Phaser from 'phaser';
import { WIELKIE_WODOSPADY, opisRysunku, stopaWodospadu, wymiaryWodospadu } from '../content/wielkieWodospady';
import { KLATEK_WODY } from '../gen/wodospad';
import { doCanvas } from '../gen/wspolne';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { ziemiaWTle } from '../map/Podloze09';
import { GEN_DOTS } from '../map/ziemia09';
import { dodajSiedlisko } from '../siedliska/rejestr';
import type { Siedlisko } from '../siedliska/typy';

const M = PX_PER_M, ZASIEG_M = 420, KLATKA_MS = 105;

interface Stoi {
  id: string; x: number; y: number; w: ReturnType<typeof wymiaryWodospadu>;
  sciana?: Phaser.GameObjects.Image; woda?: Phaser.GameObjects.Image; mgla: Phaser.GameObjects.Image[];
  liczy?: boolean;
}

/** Wodospady na tej mapie, bliżej niż r px od punktu (też dla obozów i łowisk: nie stają u stóp ściany). */
export function wodospadyPrzy(city: CityMap, x: number, y: number, r: number): { id: string; x: number; y: number }[] {
  if (city.loch) return [];
  const ll = city.toLatLon(x, y), out: { id: string; x: number; y: number }[] = [];
  if (!Number.isFinite(ll.lat + ll.lon)) return out;
  for (const id in WIELKIE_WODOSPADY) {
    const s = stopaWodospadu(id);
    if (!s || Math.abs(s[0] - ll.lat) > 0.1 || Math.abs(s[1] - ll.lon) > 0.2) continue;
    const p = city.fromLatLon(s[0], s[1]);
    if (Math.hypot(p.x - x, p.y - y) < r) out.push({ id, x: Math.round(p.x), y: Math.round(p.y) });
  }
  return out;
}

export class WielkieWodospady {
  private stoja = new Map<string, Stoi>();
  private szukajOd = 0;
  /** O ile px mapy podnieść kamerę (GameScene → ruch.ts). */
  podnies = 0;
  /** Bohater stoi przed tym wodospadem: kadr oddalony, żeby zmieściła się ściana tej wysokości (GameScene.panorama). */
  panorama: { id: string; wys: number; x: number; y: number } | null = null;
  private stoiOd = 0;
  private px = NaN;
  private py = NaN;
  private zniszczone = false;

  constructor(private scene: Phaser.Scene, private city: CityMap) {
    scene.events.once('shutdown', () => this.destroy());
  }

  /** Jeziorko, polana i nieprzechodnia podstawa ściany – jak plac bez konstrukcji, żeby mapa przemalowała się pod nią. */
  private teren(s: Stoi) {
    const { x, y } = s, { szer, rx, ry, przodem, woda } = s.w, id = `wodospad:${s.id}:${x}:${y}`;
    const wWodzie = this.city.waterDepth(x, y + ry, 0, true) > 0, oczka: number[] = [];
    // Szeroka kurtyna wody: kilka zachodzących na siebie plam zamiast jednej ogromnej elipsy.
    const n = Math.max(1, Math.round(woda / (rx * 1.5)));
    if (!wWodzie) for (let i = 0; i < n; i++) oczka.push(x + (i - (n - 1) / 2) * rx * 1.4, y + ry * 0.75, rx, ry);
    // Boki ściany wychodzą ku patrzącemu, więc polana i kolizja idą po tym samym łuku co rysunek.
    const a = szer / 2 - 6, kr = s.w.kraw, brzeg = kr(a * 0.8), dol = Math.max(przodem, brzeg + 34);
    const obrys = [x - a, y - 14, x + a, y - 14, x + a, y + brzeg + 24, x + a * 0.55, y + dol, x - a * 0.55, y + dol, x - a, y + brzeg + 24], sciany: number[] = [];
    for (let i = 0, n = Math.max(8, Math.ceil((2 * a) / 9)); i < n; i++) { const p = -a + (2 * a * i) / n, q = -a + (2 * a * (i + 1)) / n; sciany.push(x + p, y - 1 + kr(Math.abs(p)), x + q, y - 1 + kr(Math.abs(q))); }
    const sd: Siedlisko = {
      id, typ: 'oboz', wersja: 1, seed: 1, rozmiar: 'czujka', x, y, obrys, podstawa: WIELKIE_WODOSPADY[s.id].zielen === 'brak' ? 'brak' : WIELKIE_WODOSPADY[s.id].zielen === 'trawa' ? 'trawa' : 'laka', drzewa: 0, oczka,
      ramka: { x0: x - a - 20, y0: y - 40, x1: x + a + 20, y1: y + dol + 20 },
      bramy: [], pale: [], sciany, namioty: [], ognisko: { x, y }, ogniska: [], wieze: [], rekwizyty: [], sciezki: [], spawny: [],
      stwory: { czlonkowie: [], berserk: [], moc: 1, szef: 'wilk', obstawa: 'wilk', ileObstawy: 0 }, jaskinia: null, trudnosc: 0,
    };
    dodajSiedlisko(this.city, sd);
  }

  private tekstura(k: string, zrob: () => HTMLCanvasElement) {
    if (this.scene.textures.exists(k)) return k;
    this.scene.textures.addCanvas(k, zrob())!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return k;
  }

  private klab() {
    return this.tekstura('wodospad-mgla', () => {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d')!, d = g.createImageData(32, 32), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
        const v = 1 - Math.hypot(i - 15.5, j - 15.5) / 15.5;
        if (v * 1.5 > (B[(j & 3) * 4 + (i & 3)] + 0.5) / 16) d.data.set([236, 250, 250, 210], (j * 32 + i) * 4);
      }
      g.putImageData(d, 0, 0);
      return c;
    });
  }

  private async postaw(s: Stoi) {
    s.liczy = true;
    const k = `wodospad:${s.id}`;
    if (!this.scene.textures.exists(k)) {
      const r = await ziemiaWTle().wodospad(opisRysunku(s.id)).catch(() => null);
      if (!r || this.zniszczone) return;
      this.tekstura(k, () => doCanvas(r.sciana));
      r.woda.forEach((o, i) => this.tekstura(`${k}:${i}`, () => doCanvas(o)));
      this.scene.registry.set(k, { kx: r.kx, ky: r.ky, wx: r.wx, wy: r.wy });
    }
    if (this.zniszczone || !this.stoja.has(s.id)) return;
    const q = this.scene.registry.get(k) as { kx: number; ky: number; wx: number; wy: number };
    const w = this.scene.textures.get(k).source[0], v = this.scene.textures.get(`${k}:0`).source[0];
    s.sciana = this.scene.add.image(s.x, s.y, k).setOrigin(q.kx / w.width, q.ky / w.height).setScale(1 / GEN_DOTS).setDepth(s.y);
    s.woda = this.scene.add.image(s.x, s.y, `${k}:0`).setOrigin((q.kx - q.wx) / v.width, (q.ky - q.wy) / v.height).setScale(1 / GEN_DOTS).setDepth(s.y + 0.01);
    const ile = Math.min(16, 6 + Math.round(s.w.woda / 14));
    for (let i = 0; i < ile; i++) s.mgla.push(this.scene.add.image(s.x, s.y, this.klab()).setDepth(s.y + 0.02 + i * 0.001));
  }

  private zdejmij(s: Stoi) {
    s.sciana?.destroy();
    s.woda?.destroy();
    for (const m of s.mgla) m.destroy();
    this.stoja.delete(s.id);
  }

  update(px: number, py: number, now: number, widok: Phaser.Geom.Rectangle) {
    if (now >= this.szukajOd) {
      this.szukajOd = now + 700;
      const blisko = wodospadyPrzy(this.city, px, py, ZASIEG_M * M + 260);
      for (const b of blisko) {
        if (this.stoja.has(b.id)) continue;
        const w = wymiaryWodospadu(b.id);
        if (!this.city.ready({ x0: b.x - w.szer / 2, y0: b.y - 40, x1: b.x + w.szer / 2, y1: b.y + w.przodem })) continue;
        const s: Stoi = { ...b, w, mgla: [] };
        this.stoja.set(b.id, s);
        this.teren(s);
        void this.postaw(s);
      }
      for (const s of [...this.stoja.values()]) if (Math.hypot(s.x - px, s.y - py) > ZASIEG_M * M * 1.4 + 400) this.zdejmij(s);
    }
    let ta: Stoi | null = null as Stoi | null, sila = 0;
    const spokoj = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const s of this.stoja.values()) {
      if (!s.sciana || !s.woda) continue;
      const { szer, wys, woda, ry } = s.w;
      const widac = widok.x < s.x + szer / 2 + 30 && widok.right > s.x - szer / 2 - 30 && widok.y < s.y + 40 && widok.bottom > s.y - wys - 30;
      // Za ścianą (na północ od podstawy, zasłonięty przez skałę): prześwituje.
      const za = py < s.y - 1 && py > s.y - wys * 0.97 && Math.abs(px - s.x) < szer / 2;
      const a = s.sciana.alpha + ((za ? 0.3 : 1) - s.sciana.alpha) * 0.14;
      s.sciana.setVisible(widac).setAlpha(a);
      s.woda.setVisible(widac).setAlpha(a);
      if (widac) s.woda.setTexture(`wodospad:${s.id}:${spokoj ? 0 : Math.floor(now / KLATKA_MS) % KLATEK_WODY}`);
      s.mgla.forEach((m, i) => {
        m.setVisible(widac);
        if (!widac) return;
        const u = spokoj ? 0.5 : (now / (3400 + (i % 4) * 500) + i * 0.618) % 1, bok = ((i * 0.618) % 1 - 0.5) * (woda * 1.15 + 16);
        m.setPosition(s.x + bok * (1 + u * 0.5), s.y + 5 - u * Math.min(46, 14 + wys * 0.12))
          .setScale(0.4 + u * (0.55 + Math.min(1.1, wys / 300))).setAlpha(a * 0.62 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)));
      });
      // Kamera: przy stopach ściany oddala się i patrzy w górę, żeby całą wysokość było widać naraz.
      const dx = Math.max(0, Math.abs(px - s.x) - szer / 2) / 70, dy = (py - s.y - ry) / (90 + wys * 0.25);
      const blisko = dy > -0.4 && dy < 1 && dx < 1 ? (1 - dx) * Math.min(1, (1 - Math.max(0, dy)) * 2.2) : 0;
      if (blisko > (this.panorama?.id === s.id ? 0.04 : 0.3)) { ta = s; sila = blisko; }
    }
    if (ta?.id !== this.panorama?.id) this.stoiOd = now;
    if (Math.hypot(px - this.px, py - this.py) > 0.4) { this.px = px; this.py = py; this.stoiOd = now; }
    this.panorama = ta ? { id: ta.id, wys: ta.w.wys, x: ta.x, y: ta.y + ta.w.ry } : null;
    if (!ta) { this.podnies = 0; return; }
    // Idzie: bohater u dołu kadru. Stoi chwilę: kamera dojeżdża do samej góry wodospadu (na małym ekranie nawet dalej, do pierwszego kroku).
    const doGory = py - (ta.y - ta.w.wys - 14) - widok.height / 2, stoi = now - this.stoiOd;
    const granica = widok.height * (stoi > 2600 ? 9 : stoi > 900 ? 0.45 : 0.36);
    this.podnies = Math.max(0, Math.min(doGory, granica)) * Math.min(1, sila * 1.5);
  }

  /** Dla testów. */
  stan() { return [...this.stoja.values()].map((s) => ({ id: s.id, x: s.x, y: s.y, ...s.w, gotowy: !!s.sciana })); }

  destroy() {
    if (this.zniszczone) return;
    this.zniszczone = true;
    for (const s of [...this.stoja.values()]) this.zdejmij(s);
  }
}
