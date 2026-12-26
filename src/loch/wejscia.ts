// Wejścia do jaskiń, kopalni i katakumb osadzone w terenie (właściciel, 25.12.2026: „zagnieżdżone na mapie, żeby nie
// pływały”). Ziemia pod wejściem jest częścią kawałka mapy, a bryła stoi na pełnym pikselu tej samej siatki świata.
// Malowanie: src/loch/wejscieBryla.ts, tutaj miejsce na mapie, kolizje i obrazek w scenie.
import Phaser from 'phaser';
import type { CityMap } from '../map/CityMap';
import type { MapRenderer } from '../map/MapRenderer';
import type { ObrazWejscia } from '../map/Podloze09';
import { GEN_DOTS as G } from '../map/ziemia09';
import { rotate } from '../map/obrot';
import { jestWejsciem, kolizjaWejscia, zasiegWejscia, type TypBryly, type WejscieMapy } from './wejscieBryla';

type Osadzone = { w: WejscieMapy; blokuje: (x: number, y: number) => boolean };
const osadzone = new WeakMap<CityMap, Map<string, Osadzone>>();

const kawalki = (city: CityMap, w: WejscieMapy) => {
  const r = zasiegWejscia(w) / G + 80, x = w.x / G, y = w.y / G;
  for (const f of city.wejsciaSluchacze) f({ ramka: { x0: x - r, y0: y - r, x1: x + r, y1: y + r } });
};
const odswiez = (city: CityMap) => {
  const lista = [...(osadzone.get(city)?.values() ?? [])];
  city.wejscia = lista.map((q) => q.w);
  city.przeszkodaWejsc = lista.length ? (x, y) => lista.some((q) => q.blokuje(x, y)) : null;
};

/** Kąty, pod jakimi wejście może patrzeć: otwór ma być widoczny, więc najwyżej ok. 26° od południa. */
const KATY = [0, 0.25, -0.25, 0.45, -0.45];
export const katFrontu = (nx: number, ny: number) => Math.max(-0.45, Math.min(0.45, Math.atan2(-nx, ny)));

/** Dobiera kierunek i wielkość, przy których skały nie wchodzą na drogę, wodę ani budynek. */
export function dopasujWejscie(city: CityMap, typ: TypBryly, id: string, x: number, y: number, seed: number, skala: number, kat?: number): WejscieMapy {
  const baza = { id, typ, seed: seed >>> 0, x: Math.round(x * G), y: Math.round(y * G) };
  const wolne = (w: WejscieMapy) => {
    const blokuje = kolizjaWejscia(w, G), R = zasiegWejscia(w) / G;
    for (let dy = -R; dy <= R * 0.6; dy += 3) for (let dx = -R; dx <= R; dx += 3) {
      const px = w.x / G + dx, py = w.y / G + dy;
      if (blokuje(px, py) && (city.isBlocked(px, py) || city.roadAt(px, py))) return false;
    }
    return true;
  };
  const katy = kat !== undefined ? [kat, 0] : KATY.map((_, i) => KATY[(i + (seed >>> 3)) % KATY.length]);
  for (const s of [skala, skala * 0.88]) for (const k of katy) { const w = { ...baza, kat: k, skala: s }; if (wolne(w)) return w; }
  return { ...baza, kat: katy[0], skala: skala * 0.88 };
}

export function osadzWejscie(city: CityMap, w: WejscieMapy) {
  let m = osadzone.get(city);
  if (!m) osadzone.set(city, m = new Map());
  if (m.has(w.id)) return;
  m.set(w.id, { w, blokuje: kolizjaWejscia(w, G) });
  odswiez(city);
  city.zapomnijPodloze();
  kawalki(city, w);
}
export function usunWejscie(city: CityMap, id: string) {
  const q = osadzone.get(city)?.get(id);
  if (!q) return;
  osadzone.get(city)!.delete(id);
  odswiez(city);
  city.zapomnijPodloze();
  kawalki(city, q.w);
}
export function usunWejscia(city: CityMap) {
  osadzone.delete(city);
  odswiez(city);
  city.zapomnijPodloze();
}
/** Szukanie miejsca nie widzi skał innych wejść, żeby wynik nie zależał od kolejności. */
export function bezWejsc<T>(city: CityMap, f: () => T): T {
  const p = city.przeszkodaWejsc, d = city.przeszkodaDekoracji;
  city.przeszkodaWejsc = city.przeszkodaDekoracji = null;
  try { return f(); } finally { city.przeszkodaWejsc = p; city.przeszkodaDekoracji = d; }
}

/** Te dekoracje świecą chłodno, reszta jak latarnia. */
const CHLODNE = new Set(['krysztaly', 'krag', 'grzyby', 'oczko', 'lewitujacy', 'kociol']);
const gotowe = new Map<string, Promise<ObrazWejscia>>();
let nrTekstury = 0;

/** Bryła wejścia w scenie: liczona w tle, obraca się z kamerą, blednie, gdy bohater jest za nią. */
export class WidokWejscia {
  readonly img: Phaser.GameObjects.Image;
  private o?: ObrazWejscia;
  private klucz = '';
  private zywy = true;
  private swiatlo?: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene, readonly w: WejscieMapy, private mapa: Pick<MapRenderer, 'wejscie' | 'wygladWejscia'>, private cwierc: () => number) {
    this.img = scene.add.image(w.x / G, w.y / G, '__DEFAULT').setVisible(false).setName(`wejscie:${w.typ}`);
    this.odswiez();
  }

  private odswiez() {
    // Dekoracje tego samego rodzaju i kształtu dzielą rysunek, wejście ma własny (trawa na kopcu z jego miejsca).
    const q = this.cwierc() & 3, kto = jestWejsciem(this.w.typ) ? `${this.w.id}|${this.w.x}|${this.w.y}` : `${this.w.typ}|${this.w.seed}`;
    const klucz = `${kto}|${this.w.kat}|${this.w.skala}|${q}|${this.mapa.wygladWejscia(this.w)}`;
    if (klucz === this.klucz) return;
    this.klucz = klucz;
    let p = gotowe.get(klucz);
    if (!p) {
      gotowe.set(klucz, p = this.mapa.wejscie(this.w, q));
      p.catch(() => gotowe.delete(klucz));
      if (gotowe.size > 120) gotowe.delete(gotowe.keys().next().value!);
    }
    void p.then((o) => { if (this.zywy && this.klucz === klucz) this.pokaz(o, q); }).catch(() => undefined);
  }

  private pokaz(o: ObrazWejscia, q: number) {
    const stary = this.img.texture.key, key = `bryla-${++nrTekstury}`;
    this.scene.textures.addCanvas(key, o.obraz)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.o = o;
    // Próg na pełnym pikselu świata i skala 1/2: ta sama siatka co kawałki mapy, więc nic się względem ziemi nie przesuwa.
    this.img.setTexture(key).setScale(1 / G).setDisplayOrigin(o.ox, o.oy).setDepth(this.w.y / G + o.dol / G).setVisible(true);
    if (stary.startsWith('bryla-')) this.scene.textures.remove(stary);
    if (o.lampa && this.scene.textures.exists('loch-swiatlo')) {
      const d = rotate(o.lampa[0] / G, o.lampa[1] / G, -q);
      this.swiatlo ??= this.scene.add.image(0, 0, 'loch-swiatlo').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(30, 24);
      const zimne = CHLODNE.has(this.w.typ);
      if (zimne) this.swiatlo.setTint(0x7fe8ff).setDisplaySize(38, 28);
      this.swiatlo.setPosition(this.w.x / G + d.x, this.w.y / G + d.y).setDepth(this.img.depth + 0.2);
    }
  }

  /** Skąd świeci (px mapy) i czy chłodno, dla warstwy nocy. */
  zrodlo() { return this.swiatlo && this.img.visible ? { x: this.swiatlo.x, y: this.swiatlo.y, zimne: CHLODNE.has(this.w.typ) } : null; }

  /** Punkt w ciemności otworu (kurz pukania), px mapy. */
  otwor() { const d = rotate(-1, -5, -(this.cwierc() & 3)); return { x: this.w.x / G + d.x, y: this.w.y / G + d.y }; }

  update(hx: number, hy: number, now: number, noc: number) {
    this.odswiez();
    const o = this.o;
    if (!o) return;
    const d = rotate(hx - this.w.x / G, hy - this.w.y / G, this.cwierc() & 3);
    const za = o.h > 34 && d.y < o.dol / G - 5 && d.y > -o.oy / G + 4 && d.x > -o.ox / G + 4 && d.x < (o.w - o.ox) / G - 4;
    const cel = za ? 0.45 : 1;
    if (this.img.alpha !== cel) this.img.setAlpha(Math.abs(this.img.alpha - cel) < 0.04 ? cel : this.img.alpha + (cel - this.img.alpha) * 0.18);
    this.swiatlo?.setAlpha(((0.1 + 0.3 * noc) * (0.9 + 0.1 * Math.sin(now / 170 + this.w.x)) + 0.03 * Math.sin(now / 61)) * this.img.alpha);
  }

  destroy() {
    this.zywy = false;
    const key = this.img.texture?.key;
    this.img.destroy();
    this.swiatlo?.destroy();
    if (key?.startsWith('bryla-')) this.scene.textures.remove(key);
  }
}
