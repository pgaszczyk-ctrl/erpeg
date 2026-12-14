// Forty osadnicze w grze (atlas, etap 6). Planer (src/forty/plan.ts) wyznacza fort z mapy; tu: kratki wokół bohatera
// (pilotaż w Miłocinie), rejestr siedlisk (palisada, kolizje, cienie – jak obozy), warta jako grupy łowisk (spawn,
// despawn, smycz), rekwizyty rysowane kodem (wóz w składzie, ciepła maszyna albo wozownia, schody na mur, proporce),
// cele AKCJI (skład, maszyna, schody na mur), wejście do domu rady (wnętrze jak zajęty dom, src/loch/dom.ts) i
// wyzwolenie: pokonany szef z obstawą = fort wolny do następnego logowania (session.daily, klucz z numerem logowania).
import Phaser from 'phaser';
import { PX_PER_M, type Building, type CityMap } from '../map/CityMap';
import { FORT, FORT_PILOTAZ, FORT_TEKSTY, ZALOGI } from '../content/forty';
import { planujFort, type Fort, type GrupaFortu } from '../forty/plan';
import { terenFortu } from '../forty/teren';
import { rysujWoz, rysujMaszyne, rysujWozownie, rysujSchody, rysujProporzec, type Rysunek } from '../forty/rysunki';
import { dodajSiedlisko } from '../siedliska/rejestr';
import { wWielokacie, odlegloscOdObrysu } from '../siedliska/kolizje';
import { doCanvas } from '../gen/wspolne';
import { GEN_DOTS } from '../map/ziemia09';
import { session } from '../quests';
import { tr, tx } from '../i18n';
import type { Lowiska, Pakiet } from './Lowiska';
import type { InteractionTarget } from '../interaction';
import type { LochyWejscia } from './Lochy';
import { hashLochu } from '../loch/plan';

const M = PX_PER_M, G = GEN_DOTS;
const WIDOK_M = 420;

export interface HostFortu {
  dom(): { x: number; y: number } | null;
  toast(t: string, ms?: number): void;
  nagroda(zloto: number, exp: number, x: number, y: number): void;
  lochy(): LochyWejscia | null;
  naMur(f: Fort): void;
  wyklucz(b: Building): boolean;
}

/** Stan fortów tej sesji gry (przeżywa restart sceny – zejście do domu rady czy wejście na mur): pokonane warty. */
const POKONANE = new Map<number, Set<string>>();

interface Postawione { obrazy: Phaser.GameObjects.Image[]; maszyna: Phaser.GameObjects.Image | null; klatka: number; dym: number }

export class Forty {
  readonly lista: Fort[] = [];
  private decyzje = new Map<string, Fort | null>();
  private zadane = new Map<string, number>();
  private teren;
  private K = FORT.kratkaM * M;
  private nast = 0;
  private postawione = new Map<string, Postawione>();
  private grupy = new Map<string, Pakiet>();
  private ogloszone = new Set<string>();
  private wSrodku: string | null = null;

  constructor(private scene: Phaser.Scene, private city: CityMap, private lowiska: Lowiska, private host: HostFortu) {
    this.teren = terenFortu(city, (b) => host.wyklucz(b));
    scene.events.once('shutdown', () => this.destroy());
  }

  private pokonane() {
    let s = POKONANE.get(session.nonce);
    if (!s) { s = new Set(); POKONANE.set(session.nonce, s); }
    return s;
  }

  /** Fort wyzwolony w tym logowaniu. */
  wyzwolony(f: Fort) { return session.daily[`fort:${f.id}`]?.d === String(session.nonce); }

  private kluczKratki(cx: number, cy: number) { return `${cx},${cy}`; }

  /** Kratka fortu dla punktu rozstrzygnięta (albo nie da się jej teraz rozstrzygnąć – nie blokujemy łowisk na zawsze). */
  gotowe(x: number, y: number) {
    const k = this.kluczKratki(Math.floor(x / this.K), Math.floor(y / this.K));
    if (this.decyzje.has(k)) return true;
    const t = this.zadane.get(k);
    return t !== undefined && performance.now() - t > 20000;
  }

  /** Czy punkt leży w forcie albo bliżej niż m metrów od niego. */
  blisko(x: number, y: number, m: number) {
    const d = m * M;
    return this.lista.some((f) => x > f.ramka.x0 - d && x < f.ramka.x1 + d && y > f.ramka.y0 - d && y < f.ramka.y1 + d);
  }

  /** Fort, w którego obwodzie stoi punkt. */
  fortW(x: number, y: number) {
    return this.lista.find((f) => x > f.ramka.x0 && x < f.ramka.x1 && y > f.ramka.y0 && y < f.ramka.y1 && wWielokacie(f.obrys, x, y)) ?? null;
  }

  private ramkaKratki(cx: number, cy: number) {
    const K = this.K, z = 220 * M;
    return { x0: cx * K - z, y0: cy * K - z, x1: (cx + 1) * K + z, y1: (cy + 1) * K + z };
  }

  private rozstrzygnij(cx: number, cy: number) {
    const k = this.kluczKratki(cx, cy);
    if (this.decyzje.has(k)) return;
    const box = this.ramkaKratki(cx, cy);
    if (!this.city.ready(box)) {
      if (!this.zadane.has(k)) {
        this.zadane.set(k, performance.now());
        void this.city.ensure((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, Math.hypot(box.x1 - box.x0, box.y1 - box.y0) / 2).catch(() => {});
      }
      return;
    }
    // Pilotaż: fort w kratce pilota zawsze, od wskazanego domu (zwykły fort tej kratki nie powstaje).
    let f: Fort | null = null;
    const dom = this.host.dom();
    for (const p of FORT_PILOTAZ) {
      if (p.mapa !== this.city.id) continue;
      const q = this.city.fromLatLon(p.lat, p.lon);
      if (Math.floor(q.x / this.K) !== cx || Math.floor(q.y / this.K) !== cy) continue;
      f = planujFort(this.city.id, cx, cy, this.teren, M, dom, { x: q.x, y: q.y, id: p.id, zaloga: p.zaloga });
      break;
    }
    if (!f && !FORT_PILOTAZ.some((p) => { if (p.mapa !== this.city.id) return false; const q = this.city.fromLatLon(p.lat, p.lon); return Math.floor(q.x / this.K) === cx && Math.floor(q.y / this.K) === cy; }))
      f = planujFort(this.city.id, cx, cy, this.teren, M, dom);
    this.decyzje.set(k, f);
    if (f) this.dodaj(f);
  }

  private dodaj(f: Fort) {
    this.lista.push(f);
    dodajSiedlisko(this.city, f);
    const pok = this.pokonane();
    for (const g of f.fort.grupy) {
      const R = (g.rola === 'patrol' ? 30 : FORT.zasiegWartyM) * M;
      const p: Pakiet = {
        id: g.id, x: g.x, y: g.y, r: R, warstwa: g.rola === 'rada' ? 'rdzen' : g.rola === 'brama' ? 'obrzeze' : 'glebia', gen: 0, spots: null,
        alive: new Set(), members: new Map(), clearedAtS: null,
        stale: g.sklad.map((s) => ({ x: s.x, y: s.y, kind: s.kind, moc: g.moc })),
        odnowienieS: 1e9,
        wylaczony: () => this.wyzwolony(f) || pok.has(g.id),
      };
      this.grupy.set(g.id, p);
      this.lowiska.dodajPakiet(p);
    }
    // Dom rady: wejście jak do zajętego domu (wnętrze z obrysu, klasa fortu, krasnoludy albo bandyci).
    const lochy = this.host.lochy();
    const b = this.city.buildings.find((q) => q.id === f.fort.rada.budynek);
    if (lochy && b) {
      const drzwi = this.city.entranceOf(b);
      const seed = hashLochu(`${f.id}:rada`);
      lochy.dodajSiedliskowe({
        id: `${f.id}:rada`, rodzaj: 'dom', x: drzwi.x, y: drzwi.y, seed, nazwa: tr(FORT_TEKSTY.nazwaRady(tr(ZALOGI[f.fort.zaloga].nazwa))),
        dom: { frakcja: f.fort.zaloga === 'tryby' ? 'krasnoludy' : 'bandyci', pieter: Math.min(3, Math.max(2, b.levels || 1)), piwnica: true, klasa: 3, rings: b.rings, drzwi, adres: b.addresses[0] },
      });
    }
  }

  private grupaPokonana(g: GrupaFortu, f: Fort) {
    if (this.wyzwolony(f)) return true;
    const p = this.grupy.get(g.id);
    return !!p && (p.clearedAtS !== null || this.pokonane().has(g.id));
  }

  private tekstura(klucz: string, r: Rysunek) {
    if (!this.scene.textures.exists(klucz)) this.scene.textures.addCanvas(klucz, doCanvas(r.o))!.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  private obraz(klucz: string, r: Rysunek, x: number, y: number) {
    this.tekstura(klucz, r);
    return this.scene.add.image(x, y, klucz).setOrigin(r.kx / r.o.w, r.ky / r.o.h).setScale(1 / G).setDepth(y);
  }

  private postaw(f: Fort): Postawione {
    const F = f.fort, obrazy: Phaser.GameObjects.Image[] = [];
    obrazy.push(this.obraz('fort-woz', rysujWoz(), F.sklad.x, F.sklad.y));
    let maszyna: Phaser.GameObjects.Image | null = null;
    if (F.zaloga === 'tryby') {
      for (let k = 0; k < 4; k++) this.tekstura(`fort-maszyna${k}`, rysujMaszyne(k, false));
      this.tekstura('fort-maszyna-stoi', rysujMaszyne(0, true));
      const r = rysujMaszyne(0, false);
      maszyna = this.obraz('fort-maszyna0', r, F.maszyna.x, F.maszyna.y);
      obrazy.push(maszyna);
    } else obrazy.push(this.obraz('fort-wozownia', rysujWozownie(), F.maszyna.x, F.maszyna.y));
    if (F.schody) obrazy.push(this.obraz('fort-schody', rysujSchody(), F.schody.x, F.schody.y + 2));
    const kol = ZALOGI[F.zaloga].proporzec;
    for (let k = 0; k < 3; k++) this.tekstura(`fort-proporzec-${F.zaloga}-${k}`, rysujProporzec(kol, k));
    for (const w of f.wieze) obrazy.push(this.obraz(`fort-proporzec-${F.zaloga}-0`, rysujProporzec(kol, 0), w.x + 3, w.y - 20).setDepth(w.y + 40));
    for (const b of f.bramy.slice(0, 2)) obrazy.push(this.obraz(`fort-proporzec-${F.zaloga}-0`, rysujProporzec(kol, 0), b.x - b.ny * (b.szer / 2 + 1.5), b.y + b.nx * (b.szer / 2 + 1.5) - 14).setDepth(b.y + 30));
    return { obrazy, maszyna, klatka: 0, dym: 0 };
  }

  private zdejmij(id: string) {
    const p = this.postawione.get(id);
    if (!p) return;
    for (const o of p.obrazy) o.destroy();
    this.postawione.delete(id);
  }

  update(px: number, py: number, now: number) {
    if (now >= this.nast) {
      this.nast = now + 700;
      const cx = Math.floor(px / this.K), cy = Math.floor(py / this.K);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const box = this.ramkaKratki(cx + dx, cy + dy);
        // Tylko kratki w zasięgu ~2,5 km od bohatera (dalsze nie zdążyłyby się wczytać, a forty stoją w ich środku).
        const nx = Math.max(box.x0, Math.min(px, box.x1)), ny = Math.max(box.y0, Math.min(py, box.y1));
        if (Math.hypot(nx - px, ny - py) < 2500 * M) this.rozstrzygnij(cx + dx, cy + dy);
      }
      // Pokonane warty zapamiętane na całe logowanie (scena restartuje się przy zejściu do domu rady i na mur).
      for (const f of this.lista) for (const g of f.fort.grupy) {
        const p = this.grupy.get(g.id);
        if (p && p.clearedAtS !== null) this.pokonane().add(g.id);
        if (g.rola === 'rada' && !this.wyzwolony(f) && this.pokonane().has(g.id)) this.wyzwol(f);
      }
    }
    for (const f of this.lista) {
      const d = Math.hypot(f.x - px, f.y - py);
      if (d < WIDOK_M * M && !this.postawione.has(f.id)) this.postawione.set(f.id, this.postaw(f));
      else if (d > WIDOK_M * 1.4 * M && this.postawione.has(f.id)) this.zdejmij(f.id);
      // Ostrzeżenie przy podejściu do bramy i przy wejściu za mur (raz na fort w tym logowaniu).
      const z = tr(ZALOGI[f.fort.zaloga].nazwa);
      if (!this.ogloszone.has(f.id) && !this.wyzwolony(f) && odlegloscOdObrysu(f.obrys, px, py) < 60 * M && !wWielokacie(f.obrys, px, py)) {
        this.ogloszone.add(f.id);
        this.host.toast(tr(FORT_TEKSTY.znak(z)), 3400);
      }
    }
    const tu = this.fortW(px, py);
    if ((tu?.id ?? null) !== this.wSrodku) {
      if (tu) this.host.toast(this.wyzwolony(tu) ? tr(FORT_TEKSTY.wyzwolonyZnak) : tr(FORT_TEKSTY.wejscie(tr(ZALOGI[tu.fort.zaloga].nazwa))), 3200);
      this.wSrodku = tu?.id ?? null;
    }
    // Maszyna pracuje (tryb się kręci, z komina dym), dopóki jej nie zatrzymasz albo fort nie zostanie wyzwolony.
    for (const [id, p] of this.postawione) {
      if (!p.maszyna) continue;
      const f = this.lista.find((q) => q.id === id)!;
      const stoi = this.wyzwolony(f) || session.daily[`fortMaszyna:${f.id}`]?.d === String(session.nonce);
      if (stoi) { p.maszyna.setTexture('fort-maszyna-stoi'); continue; }
      const k = Math.floor(now / 220) % 4;
      if (k !== p.klatka) { p.klatka = k; p.maszyna.setTexture(`fort-maszyna${k}`); }
      if (now > p.dym) { p.dym = now + 700 + Math.random() * 600; this.klab(p.maszyna.x + 2, p.maszyna.y - 22); }
    }
  }

  private klab(x: number, y: number) {
    if (!this.scene.textures.exists('fort-klab')) {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(2, 1, 4, 6); g.fillRect(1, 2, 6, 4);
      this.scene.textures.addCanvas('fort-klab', c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const k = this.scene.add.image(x, y, 'fort-klab').setTint(0x8a8580).setAlpha(0.5).setScale(0.35).setDepth(y + 40);
    this.scene.tweens.add({ targets: k, y: y - 16, x: x + 4, alpha: 0, scale: 0.9, duration: 1800, onComplete: () => k.destroy() });
  }

  private wyzwol(f: Fort) {
    session.daily[`fort:${f.id}`] = { d: String(session.nonce), n: Math.floor(Date.now() / 60000), a: 0 };
    const N = FORT.nagroda.wyzwolenie;
    this.host.nagroda(N.zloto, N.exp, f.fort.rada.x, f.fort.rada.y);
    this.host.toast(tr(FORT_TEKSTY.wyzwolony(tr(ZALOGI[f.fort.zaloga].nazwa))), 4200);
    session.stats.forty = (session.stats.forty ?? 0) + 1;
  }

  /** Cele AKCJI w zasięgu: wóz w składzie, maszyna/wozownia, schody na mur. */
  cele(px: number, py: number): InteractionTarget[] {
    const out: InteractionTarget[] = [];
    const R = 40 * M;
    for (const f of this.lista) {
      if (Math.abs(f.x - px) > 400 * M || Math.abs(f.y - py) > 400 * M) continue;
      const F = f.fort;
      const grupa = (rola: GrupaFortu['rola']) => F.grupy.find((g) => g.rola === rola);
      if (Math.hypot(F.sklad.x - px, F.sklad.y - py) < R) out.push({
        id: `fort:${f.id}:sklad`, x: F.sklad.x, y: F.sklad.y, kind: 'use', label: tr(FORT_TEKSTY.sklad), krotko: tx('Uwolnij wóz', 'Free the cart'), range: 30,
        run: () => this.wezNagrode(f, 'fortSklad', grupa('sklad'), FORT.nagroda.sklad, tr(FORT_TEKSTY.skladOk), tr(FORT_TEKSTY.skladPusty)),
      });
      const tryby = F.zaloga === 'tryby';
      if (Math.hypot(F.maszyna.x - px, F.maszyna.y - py) < R) out.push({
        id: `fort:${f.id}:maszyna`, x: F.maszyna.x, y: F.maszyna.y, kind: 'use', label: tr(tryby ? FORT_TEKSTY.maszyna : FORT_TEKSTY.wozownia), krotko: tryby ? tx('Zatrzymaj', 'Stop it') : tx('Odzyskaj', 'Recover'), range: 30,
        run: () => this.wezNagrode(f, 'fortMaszyna', grupa('maszyna'), FORT.nagroda.maszyna, tr(tryby ? FORT_TEKSTY.maszynaOk : FORT_TEKSTY.wozowniaOk), tr(FORT_TEKSTY.maszynaStraz)),
      });
      const sch = F.schody;
      if (sch && Math.hypot(sch.x - px, sch.y - py) < R) out.push({
        id: `fort:${f.id}:schody`, x: sch.x, y: sch.y, kind: 'enter', label: tr(FORT_TEKSTY.schody), krotko: tx('Na mur', 'Up the wall'), range: 30,
        run: () => this.host.naMur(f),
      });
    }
    return out;
  }

  private wezNagrode(f: Fort, klucz: string, g: GrupaFortu | undefined, n: { zloto: number; exp: number }, ok: string, straz: string) {
    if (g && !this.grupaPokonana(g, f)) { this.host.toast(straz, 2400); return; }
    const k = `${klucz}:${f.id}`;
    if (session.daily[k]?.d === String(session.nonce)) { this.host.toast(tx('Tu już nic nie ma.', 'Nothing left here.'), 1800); return; }
    session.daily[k] = { d: String(session.nonce), n: 1, a: 0 };
    this.host.toast(ok, 3000);
    const at = klucz === 'fortSklad' ? f.fort.sklad : f.fort.maszyna;
    this.host.nagroda(n.zloto, n.exp, at.x, at.y);
  }

  destroy() {
    for (const id of [...this.postawione.keys()]) this.zdejmij(id);
  }
}
