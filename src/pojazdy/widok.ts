// Wypożyczalnie na ekranie: cień, tylna i przednia warstwa wiaty, słup z zegarem, obsługa i dym z kominka.
// Rower i hulajnogę między warstwami stawia GameScene (pojazdy/obrazy.ts). Rysunek: wiata.ts, miejsca: stacje.ts.
import Phaser from 'phaser';
import { ensureHd, fitHd, hdFolkLooks, hdOn, personOf } from '../sprites';
import { TEX } from '../art';
import { SKALA_POSTACI } from '../skala';
import { rotate as obrotOsi } from '../map/obrot';
import { hash } from '../gen/wspolne';
import { MIESZKANCY } from '../content/mieszkancy';
import { imieLokalne } from '../content/imionaLokalne';
import { krajWPunkcie } from '../kraj';
import { weather } from '../weather';
import type { CityMap } from '../map/CityMap';
import { cienWiaty, KLATEK_SLUPA, KOMIN_SLUPA, obrazPodjazdu, obrazSlupa, MIEJSCA_WIATY, obrazyWiaty, POL_OBROTU_MS, wysokoscKomina, PLOTNO, SLUP, type WarstwaObrazu } from './wiata';
import { miejsceWiaty, naMapie, type Stacja } from './stacje';
import type { Punkt } from './wynajem';

/** Stopy pod środkiem obrazka postaci (px mapy): głębię całej wiaty liczymy tak jak u ludzi. */
const STOPY = 8 * SKALA_POSTACI;
/** Od tej temperatury (°C) w dół w kominku się pali. */
const PALI_OD = 12;
const DYMKOW = 5, DYM_MS = 3600;

type Widok = {
  podjazd: Phaser.GameObjects.Image; cien: Phaser.GameObjects.Image; tyl: Phaser.GameObjects.Image; przod: Phaser.GameObjects.Image; slup: Phaser.GameObjects.Image;
  obsluga: Phaser.GameObjects.Sprite; dym: Phaser.GameObjects.Image[]; para: Phaser.GameObjects.Image[]; klucz: string;
  s: Stacja; dach?: ImageData;
};

export class WidokWypozyczalni {
  private widoki = new Map<string, Widok>();
  private imiona = new Map<string, { imie: string; tex: string | null }>();
  /** Klatki słupów (wspólne dla takich samych wiat): liczone, gdy są potrzebne, od nowa co minutę zegara. */
  private slupy = new Map<string, { minuta: number; klatka: number; obrazy: (ImageData | undefined)[] }>();
  private bezRuchu = matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(private scena: Phaser.Scene, private city: CityMap, private sniegW: (x: number, y: number) => number) {
    scena.events.once('shutdown', () => this.widoki.clear());
  }

  /** Kto obsługuje tę wypożyczalnię: zawsze ta sama osoba, z imieniem pasującym do kraju i wyglądu. */
  kto(s: Stacja) {
    let k = this.imiona.get(s.id);
    if (!k) {
      const looks = hdOn ? hdFolkLooks().filter((t) => personOf(t)?.wiek !== 'dziecko') : [];
      const los = (n: number) => hash(s.z[0], s.z[1], n);
      const tex = looks.length ? looks[Math.floor(los(997) * looks.length)] : null;
      const o = tex ? personOf(tex) : undefined, plec = o?.plec ?? 'm', wiek = o?.wiek ?? 'dorosly';
      const ll = this.city.toLatLon(s.x, s.y), lista = MIESZKANCY.imionaWg[plec][wiek];
      k = { tex, imie: imieLokalne(krajWPunkcie(ll.lat, ll.lon), plec, wiek, los(998)) ?? lista[Math.floor(los(998) * lista.length)] };
      this.imiona.set(s.id, k);
    }
    return k;
  }
  private q = 0;
  /** Punkt rozmowy: obsługa za ladą (środek obrazka; stopy na podłodze także po obrocie kamery). */
  obsluga(s: Stacja): Punkt { return this.nadStopami(miejsceWiaty(s, 'obsluga')); }
  nadStopami(p: Punkt): Punkt { const o = obrotOsi(0, -STOPY, -this.q); return { x: p.x + o.x, y: p.y + o.y }; }

  /** Światła pod dachem na noc: lada, a w mróz także żar kominka. */
  swiatla() {
    const out: { x: number; y: number; r: number }[] = [];
    for (const w of this.widoki.values()) if (w.tyl.visible) {
      out.push({ ...naMapie(w.s, -4, 4), r: 24 });
      if (w.s.wariant.dodatek === 'kominek') out.push({ ...miejsceWiaty(w.s, 'dodatek'), r: 13 });
    }
    return out;
  }
  /** Dach wiaty zakrywa ten punkt mapy (świecące okno domu za nią)? Głębia wiaty na ekranie albo undefined. */
  zaslania(x: number, y: number, q: number) {
    for (const w of this.widoki.values()) if (w.dach && w.tyl.visible) {
      const o = obrotOsi(x - w.s.x, y - w.s.y, q), i = Math.floor(o.x * 2 + PLOTNO.ox), j = Math.floor(o.y * 2 + PLOTNO.oy);
      if (i >= 0 && j >= 0 && i < PLOTNO.w && j < PLOTNO.h && w.dach.data[(j * PLOTNO.w + i) * 4 + 3]) return obrotOsi(w.s.x, w.s.y, q).y;
    }
    return undefined;
  }

  private tekstura(klucz: string, obraz: () => WarstwaObrazu) {
    if (this.scena.textures.exists(klucz)) return;
    const { img } = obraz(), t = this.scena.textures.createCanvas(klucz, img.width, img.height)!;
    t.context.putImageData(img, 0, 0);
    t.refresh();
    t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  /** Słup z prawdziwą godziną gracza i znakiem w tej chwili obrotu; zwraca klucz tekstury. */
  private slup(s: Stacja, os: number, q: number, sn: number, now: number) {
    const klucz = `wyp-slup-${s.wariant.id}-${os}-${q}-${s.slup}-${sn > 0 ? 1 : 0}`, tx = this.scena.textures;
    const d = new Date(), minuta = d.getHours() * 60 + d.getMinutes();
    const klatka = this.bezRuchu ? 0 : Math.floor((now % POL_OBROTU_MS) / POL_OBROTU_MS * KLATEK_SLUPA);
    let k = this.slupy.get(klucz);
    if (!k || k.minuta !== minuta) this.slupy.set(klucz, k = { minuta, klatka: -1, obrazy: [] });
    if (k.klatka === klatka) return klucz;
    k.klatka = klatka;
    const img = (k.obrazy[klatka] ??= obrazSlupa(s.wariant, s.os + (q * Math.PI) / 2, klatka / KLATEK_SLUPA, d.getHours(), d.getMinutes(), s.slup, sn).img);
    const nowa = !tx.exists(klucz), t = (nowa ? tx.createCanvas(klucz, SLUP.w, SLUP.h) : tx.get(klucz)) as Phaser.Textures.CanvasTexture;
    t.context.putImageData(img, 0, 0);
    t.refresh();
    if (nowa) t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return klucz;
  }

  private zrob(s: Stacja): Widok {
    const im = (k: string) => this.scena.add.image(s.x, s.y, k).setScale(0.5);
    if (!this.scena.textures.exists('wyp-dym')) {
      const t = this.scena.textures.createCanvas('wyp-dym', 7, 7)!;
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const d = Math.hypot(x - 3, y - 3); if (d < 3.5) { t.context.fillStyle = d > 2.3 && x + y > 5 ? '#9a96a0' : '#cfcbd0'; t.context.fillRect(x, y, 1, 1); } }
      t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const p = this.obsluga(s), { tex } = this.kto(s), hd = tex ? ensureHd(this.scena, tex) : null;
    const ob = hd && this.scena.textures.exists(hd) ? fitHd(this.scena.add.sprite(p.x, p.y, hd, 'down-1'))
      : this.scena.add.sprite(p.x, p.y, TEX.hero, 'down-0').setTint(0xc9d8ff).setScale(SKALA_POSTACI);
    ob.setDepth(p.y).setData('chibiPatrz', naMapie(s, 15, 200));
    const sl = miejsceWiaty(s, 'slup');
    return {
      podjazd: im('__DEFAULT').setDepth(-1e7 + 0.4),
      cien: im('__DEFAULT').setDepth(-1e7 + 1).setAlpha(0.38), tyl: im('__DEFAULT'), przod: im('__DEFAULT'),
      slup: im('__DEFAULT').setPosition(sl.x, sl.y).setOrigin((SLUP.ox + 0.5) / SLUP.w, SLUP.oy / SLUP.h).setDepth(sl.y - STOPY),
      obsluga: ob, dym: [], para: [], klucz: '', s,
    };
  }

  /** Co klatkę: `widac` = czy bohater widzi to miejsce, q = obrót kamery w ćwiartkach. */
  update(lista: readonly Stacja[], p: Punkt, now: number, q: number, widac: (x: number, y: number) => boolean) {
    this.q = q;
    const blisko = lista.filter((s) => Math.abs(s.x - p.x) < 520 && Math.abs(s.y - p.y) < 520);
    for (const s of blisko) {
      let w = this.widoki.get(s.id);
      if (!w) this.widoki.set(s.id, w = this.zrob(s));
      const vis = widac(s.x, s.y) || widac(naMapie(s, 0, 26).x, naMapie(s, 0, 26).y);
      for (const o of [w.podjazd, w.cien, w.tyl, w.przod, w.slup, w.obsluga]) o.setVisible(vis);
      const pali = vis && s.wariant.dodatek === 'kominek' && (weather.temp === null || weather.temp <= PALI_OD);
      if (!vis) { for (const d of [...w.dym, ...w.para]) d.setVisible(false); continue; }
      const sn = Math.round(Math.min(1, this.sniegW(s.x, s.y)) * 2) / 2, os = Math.round((s.os * 180) / Math.PI);
      const baza = `wyp-${s.wariant.id}-${os}-${q}`, klucz = `${baza}-${sn}`;
      if (w.klucz !== klucz) {
        w.klucz = klucz;
        const kat = s.os + (q * Math.PI) / 2;
        let g: ReturnType<typeof obrazyWiaty> | undefined;
        const obrazy = () => (g ??= obrazyWiaty(s.wariant, kat, sn));
        this.tekstura(`${klucz}-t`, () => obrazy().tyl);
        this.tekstura(`${klucz}-p`, () => obrazy().przod);
        this.tekstura(`${baza}-c`, () => cienWiaty(s.wariant, kat));
        const { w: pw, h: ph, ox, oy } = PLOTNO;
        w.dach = (this.scena.textures.get(`${klucz}-p`) as Phaser.Textures.CanvasTexture).context.getImageData(0, 0, pw, ph);
        for (const [im, k] of [[w.tyl, `${klucz}-t`], [w.przod, `${klucz}-p`], [w.cien, `${baza}-c`]] as const) im.setTexture(k).setOrigin(ox / pw, oy / ph);
        // Między warstwami mieszczą się pojazdy i obsługa, a bohater przed wiatą i za nią wypada poza nimi.
        const ob = this.obsluga(s);
        w.obsluga.setPosition(ob.x, ob.y).setDepth(ob.y);
        const ys = (['rower', 'hulajnoga', 'obsluga'] as const).map((c) => { const m = miejsceWiaty(s, c); return obrotOsi(m.x - s.x, m.y - s.y, q).y - STOPY; });
        w.tyl.setDepth(s.y + Math.min(...ys) - 0.6);
        w.przod.setDepth(s.y + Math.max(...ys) + 0.9);
        // Podjazd jest inny przy każdej wiacie (odległość i kąt jezdni).
        const pj = `wyp-podjazd-${s.id}`;
        if (this.scena.textures.exists(pj)) this.scena.textures.remove(pj);
        this.tekstura(pj, () => obrazPodjazdu(s.wariant, kat, s.jezdnia, sn));
        w.podjazd.setTexture(pj).setOrigin(ox / pw, oy / ph);
        // Słup przy końcu wiaty: rysowany przed dachem, gdy stoi na ekranie niżej niż jej środek.
        const sl = miejsceWiaty(s, 'slup'), sy = obrotOsi(sl.x - s.x, sl.y - s.y, q).y;
        w.slup.setDepth(s.y + (sy >= 0 ? Math.max(sy - STOPY, Math.max(...ys) + 1) : Math.min(sy - STOPY, Math.min(...ys) - 0.7)));
      }
      w.slup.setTexture(this.slup(s, os, q, sn, now));
      this.dym(w.dym, s, pali, now, q, miejsceWiaty(s, 'dodatek'), wysokoscKomina(s.wariant) / 2, 1);
      // Para z kociołka, który obraca znak: częste małe obłoczki.
      const [ku, kv, kh] = KOMIN_SLUPA;
      this.dym(w.para, s, s.wariant.naped === 'para' && !this.bezRuchu, now * 1.5, q, naMapie(s, (MIEJSCA_WIATY.slup[0] + ku) * s.slup, MIEJSCA_WIATY.slup[1] + kv), kh / 2, 0.6);
    }
    for (const [id, w] of this.widoki) if (!blisko.some((s) => s.id === id)) {
      for (const o of [w.podjazd, w.cien, w.tyl, w.przod, w.slup, w.obsluga, ...w.dym, ...w.para]) o.destroy();
      if (this.scena.textures.exists(`wyp-podjazd-${id}`)) this.scena.textures.remove(`wyp-podjazd-${id}`);
      this.widoki.delete(id);
    }
  }

  /** Obłoczki znad punktu `m` na wysokości `z` (px mapy); `sk` = wielkość. */
  private dym(lista: Phaser.GameObjects.Image[], s: Stacja, pali: boolean, now: number, q: number, m: Punkt, z: number, sk: number) {
    if (!pali) { for (const d of lista) d.setVisible(false); return; }
    const wiatr = Math.max(-1, Math.min(1, weather.wind / 6)) || 0.2;
    while (lista.length < DYMKOW) lista.push(this.scena.add.image(s.x, s.y, 'wyp-dym').setOrigin(0.5, 0.501));
    lista.forEach((d, i) => {
      const f = ((now + (i * DYM_MS) / DYMKOW) % DYM_MS) / DYM_MS;
      // Przesunięcia na ekranie (komin w górę, dym z wiatrem) przeliczone na osie mapy.
      const o = obrotOsi(-0.35 * z + sk * (f * (3 + 9 * wiatr) + Math.sin(f * 7 + i) * 0.8), -z - f * 17 * sk, -q);
      d.setPosition(m.x + o.x, m.y + o.y).setScale(sk * (0.35 + 0.5 * f)).setAlpha(0.62 * (1 - f) * Math.min(1, f * 8)).setDepth(s.y + (d.y - s.y) + 60).setVisible(true);
    });
  }
}
