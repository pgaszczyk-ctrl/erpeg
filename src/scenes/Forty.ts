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
import { rysujWoz, rysujMaszyne, rysujDrezyne, rysujSzopeLodzi, rysujWozownie, rysujSchody, rysujProporzec, rysujWrota, type Rysunek } from '../forty/rysunki';
import { wymiaryMuru, wsunWartownikow } from '../siedliska/muryRegionow';
import { pracowniaChibi, CHIBI } from '../chibi/LudzikChibi';
import { strojKsiegi } from '../chibi/StworyChibi';
import { ENEMY_KINDS } from '../objects/Slime';
import type { RodzajWroga } from '../content/fabula';
import type { DialogRequest } from './GameScene';
import { dodajSiedlisko } from '../siedliska/rejestr';
import { wWielokacie, odlegloscOdObrysu, odlOdcinka } from '../siedliska/kolizje';
import { doCanvas } from '../gen/wspolne';
import { GEN_DOTS } from '../map/ziemia09';
import { session } from '../quests';
import { tr, tx } from '../i18n';
import type { Lowiska, Pakiet } from './Lowiska';
import type { InteractionTarget } from '../interaction';
import type { LochyWejscia } from './Lochy';
import { hashLochu } from '../loch/plan';
import { TEST } from '../version';

// TEST: `?fortPilot=lat,lon` – fort zawsze w kratce tego punktu (bieżąca mapa, załoga regionu), żeby obejrzeć załogę
// tam, gdzie próbka mapy jest za mała na zwykły fort.
const PILOT_TESTOWY = (() => {
  if (!TEST || typeof location === 'undefined') return null;
  const m = /^(-?[\d.]+),(-?[\d.]+)$/.exec(new URLSearchParams(location.search).get('fortPilot') ?? '');
  return m ? { id: 'test', lat: +m[1], lon: +m[2] } : null;
})();

const M = PX_PER_M, G = GEN_DOTS;
const WIDOK_M = 420;

export interface HostFortu {
  dom(): { x: number; y: number } | null;
  toast(t: string, ms?: number): void;
  nagroda(zloto: number, exp: number, x: number, y: number): void;
  lochy(): LochyWejscia | null;
  naMur(f: Fort): void;
  wyklucz(b: Building): boolean;
  /** Okno rozmowy (GameScene.dialog). */
  rozmowa(req: DialogRequest): void;
}

/** Stwór fortu, jak go widzi ten plik (Lowiska trzyma go jako unknown). */
type Straznik = { x: number; y: number; active: boolean; isDead: boolean; peaceful?: boolean; lastProvokedAt: number; chasing: boolean; size: number; kindId: string };
type StanBramy = 'zamknieta' | 'otwarta' | 'rozbita';

/** Forty, które w tym logowaniu ruszyły na bohatera (zaatakowana warta albo rozbita brama) – cały fort wrogi. */
const WROGIE = new Map<number, Set<string>>();
/** Stan wrót w tym logowaniu: klucz `${fort}:${nr bramy}`. */
const BRAMY = new Map<number, Map<string, { stan: StanBramy; ciosy: number }>>();

/** Stan fortów tej sesji gry (przeżywa restart sceny – zejście do domu rady czy wejście na mur): pokonane warty. */
const POKONANE = new Map<number, Set<string>>();

interface Wartownik { img: Phaser.GameObjects.Image; od: number; do: number; s: number; kier: number; kind: RodzajWroga }
interface Postawione {
  obrazy: Phaser.GameObjects.Image[]; maszyna: Phaser.GameObjects.Image | null; klatka: number; dym: number;
  /** Wrota każdej bramy (obraz + stan, z którym go narysowano) i wartownicy chodzący po murze. */
  wrota: { img: Phaser.GameObjects.Image | null; stan: StanBramy | null; klucz: string }[];
  wartownicy: Wartownik[];
  /** Droga po koronie muru / ganku: łamana zamknięta (px mapy) i długości narastająco. */
  sciezka: number[]; dl: number[];
}

export class Forty {
  readonly lista: Fort[] = [];
  private decyzje = new Map<string, Fort | null>();
  private zadane = new Map<string, number>();
  private ponowione = new Map<string, number>();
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

  /** Fort wrogi w tym logowaniu (warta zaatakowana albo brama rozbita). */
  wrogi(f: Fort) { return WROGIE.get(session.nonce)?.has(f.id) ?? false; }

  /** Quest może wpuścić bohatera (flaga `fortWstep:<id fortu>` albo `fortWstep:<załoga>` w session.flagi). */
  pozwolenie(f: Fort) { return !!(session.flagi[`fortWstep:${f.id}`] || session.flagi[`fortWstep:${f.fort.zaloga}`]); }

  private bramaStan(f: Fort, i: number) {
    let m = BRAMY.get(session.nonce);
    if (!m) { m = new Map(); BRAMY.set(session.nonce, m); }
    const k = `${f.id}:${i}`;
    let b = m.get(k);
    if (!b) { b = { stan: 'zamknieta', ciosy: 0 }; m.set(k, b); }
    return b;
  }

  /** Jak wrota wyglądają teraz (wolny fort: otwarte, o ile nie rozbite). */
  private wrotaTeraz(f: Fort, i: number): StanBramy {
    const b = this.bramaStan(f, i);
    return b.stan === 'rozbita' ? 'rozbita' : this.wyzwolony(f) ? 'otwarta' : b.stan;
  }

  private straznicy(f: Fort): Straznik[] {
    const out: Straznik[] = [];
    for (const g of f.fort.grupy) {
      const p = this.grupy.get(g.id);
      if (p) for (const m of p.members.values()) { const e = m as Straznik; if (e?.active && !e.isDead) out.push(e); }
    }
    return out;
  }

  /** Cały fort rusza na bohatera: warta przestaje być pokojowa, zamknięte bramy się otwierają (wypad). */
  private rozgniewaj(f: Fort, now: number) {
    if (this.wrogi(f) || this.wyzwolony(f)) return;
    let s = WROGIE.get(session.nonce);
    if (!s) { s = new Set(); WROGIE.set(session.nonce, s); }
    s.add(f.id);
    f.bramy.forEach((_, i) => { const b = this.bramaStan(f, i); if (b.stan === 'zamknieta') b.stan = 'otwarta'; });
    for (const e of this.straznicy(f)) { e.peaceful = false; e.lastProvokedAt = now; }
    this.host.toast(tr(FORT_TEKSTY.alarm(tr(ZALOGI[f.fort.zaloga].nazwa))), 3600);
  }

  /** Cios bohatera (stopy w (px, py), cel ciosu (hx, hy)): w zamknięte wrota? Liczy ciosy, trzeci rozbija. true = cios poszedł w bramę. */
  cios(px: number, py: number, hx: number, hy: number, now: number) {
    for (const f of this.lista) {
      if (this.wyzwolony(f) || Math.abs(f.x - px) > 300 * M || Math.abs(f.y - py) > 300 * M) continue;
      for (const [i, b] of f.bramy.entries()) {
        const st = this.bramaStan(f, i);
        if (st.stan !== 'zamknieta') continue;
        const tx = -b.ny, ty = b.nx, h = b.szer / 2;
        const ax = b.x - tx * h, ay = b.y - ty * h, bx = b.x + tx * h, by = b.y + ty * h;
        if (odlOdcinka(px, py, ax, ay, bx, by) > 4 * M || odlOdcinka(hx, hy, ax, ay, bx, by) > 3 * M) continue;
        st.ciosy++;
        this.scene.cameras.main.shake(90, 0.003);
        for (let k = 0; k < 3; k++) this.klab(b.x + tx * (Math.random() - 0.5) * h, b.y + ty * (Math.random() - 0.5) * h - 6, 0x9a7048);
        if (st.ciosy >= FORT.ciosowBramy) {
          st.stan = 'rozbita';
          this.host.toast(tr(FORT_TEKSTY.bramaRozbita), 2200);
          this.rozgniewaj(f, now);
        } else this.host.toast(tr(FORT_TEKSTY.bramaTrzeszczy(st.ciosy, FORT.ciosowBramy)), 1400);
        return true;
      }
    }
    return false;
  }

  /** Cios wymierzony w pokojowego strażnika (w (hx, hy)): fort wrogi, a cios trafia jak w każdego wroga. */
  prowokacja(hx: number, hy: number, now: number) {
    for (const f of this.lista) {
      if (this.wrogi(f) || this.wyzwolony(f) || Math.abs(f.x - hx) > 300 * M || Math.abs(f.y - hy) > 300 * M) continue;
      if (this.straznicy(f).some((e) => Math.hypot(e.x - hx, e.y - hy) < 14 + e.size)) this.rozgniewaj(f, now);
    }
  }

  /** Rozmowa z wartą: ich ziemia, wstęp wzbroniony – chyba że quest pozwala; można też zaatakować. */
  private rozmowaZWarta(f: Fort) {
    const Z = ZALOGI[f.fort.zaloga], z = tr(Z.nazwa);
    if (this.pozwolenie(f)) {
      this.host.rozmowa({ title: tr(Z.teksty.wartaTytul), text: tr(Z.teksty.wartaWpuszcza), buttons: [tr(FORT_TEKSTY.wartaDzieki)], kto: null, onChoose: () => {} });
      return;
    }
    this.host.rozmowa({
      title: tr(Z.teksty.wartaTytul), text: tr(Z.teksty.wartaZakaz(z)), buttons: [tr(FORT_TEKSTY.wartaOdchodze), tr(FORT_TEKSTY.wartaAtak)], zamknij: 0, kto: null,
      onChoose: (i) => { if (i === 1) this.rozgniewaj(f, this.scene.time.now); },
    });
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
      // Prośba o kafle okolicy; ponawiana co 15 s, póki nie wszystkie są (pierwsza mogła się nie udać).
      const t = performance.now();
      if (!this.zadane.has(k)) this.zadane.set(k, t);
      if (t - (this.ponowione.get(k) ?? -Infinity) > 15000) {
        this.ponowione.set(k, t);
        void this.city.ensure((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, Math.hypot(box.x1 - box.x0, box.y1 - box.y0) / 2).catch(() => {});
      }
      return;
    }
    // Pilotaż: w kratce pilota zawsze jego fort (każdego pilota tej kratki – oba Miłocińskie leżą w jednej), od
    // wskazanego domu; zwykły fort tej kratki nie powstaje.
    const dom = this.host.dom();
    const piloci: { id: string; mapa: string; lat: number; lon: number; zaloga?: (typeof FORT_PILOTAZ)[number]['zaloga'] }[] =
      PILOT_TESTOWY ? [...FORT_PILOTAZ, { ...PILOT_TESTOWY, mapa: this.city.id }] : FORT_PILOTAZ;
    const wKratce = piloci.filter((p) => {
      if (p.mapa !== this.city.id) return false;
      const q = this.city.fromLatLon(p.lat, p.lon);
      return Math.floor(q.x / this.K) === cx && Math.floor(q.y / this.K) === cy;
    });
    const forty: Fort[] = [];
    for (const p of wKratce) {
      const q = this.city.fromLatLon(p.lat, p.lon);
      const f = planujFort(this.city.id, cx, cy, this.teren, M, dom, { x: q.x, y: q.y, id: p.id, zaloga: p.zaloga });
      // Dwa piloty nie mogą zająć tych samych domów (obrysy się nie nakładają).
      if (f && !forty.some((g) => g.fort.domy.some((d) => f.fort.domy.includes(d)))) forty.push(f);
    }
    if (!wKratce.length) { const f = planujFort(this.city.id, cx, cy, this.teren, M, dom); if (f) forty.push(f); }
    this.decyzje.set(k, forty[0] ?? null);
    for (const f of forty) this.dodaj(f);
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
        dom: { frakcja: ZALOGI[f.fort.zaloga].frakcja, pieter: Math.min(3, Math.max(2, b.levels || 1)), piwnica: true, klasa: 3, rings: b.rings, drzwi, adres: b.addresses[0] },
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
    const skarb = ZALOGI[F.zaloga].skarb;
    if (skarb === 'wozownia' || skarb === 'szopa') obrazy.push(this.obraz(`fort-${skarb}`, skarb === 'szopa' ? rysujSzopeLodzi() : rysujWozownie(), F.maszyna.x, F.maszyna.y));
    else {
      // Ciepła maszyna albo drezyna parowa: 4 klatki pracy i jedna wygaszona.
      const rys = skarb === 'drezyna' ? rysujDrezyne : rysujMaszyne;
      for (let k = 0; k < 4; k++) this.tekstura(`fort-${skarb}${k}`, rys(k, false));
      this.tekstura(`fort-${skarb}-stoi`, rys(0, true));
      maszyna = this.obraz(`fort-${skarb}0`, rys(0, false), F.maszyna.x, F.maszyna.y);
      obrazy.push(maszyna);
    }
    if (F.schody) obrazy.push(this.obraz('fort-schody', rysujSchody(), F.schody.x, F.schody.y + 2));
    const kol = ZALOGI[F.zaloga].proporzec;
    for (let k = 0; k < 3; k++) this.tekstura(`fort-proporzec-${F.zaloga}-${k}`, rysujProporzec(kol, k));
    for (const w of f.wieze) obrazy.push(this.obraz(`fort-proporzec-${F.zaloga}-0`, rysujProporzec(kol, 0), w.x + 3, w.y - 20).setDepth(w.y + 40));
    for (const b of f.bramy.slice(0, 2)) obrazy.push(this.obraz(`fort-proporzec-${F.zaloga}-0`, rysujProporzec(kol, 0), b.x - b.ny * (b.szer / 2 + 1.5), b.y + b.nx * (b.szer / 2 + 1.5) - 14).setDepth(b.y + 30));
    // Droga wartowników: korona muru (kamień – bliżej wewnętrznej krawędzi, za blankami) albo ganek za palisadą.
    const wsun = wsunWartownikow(F.mur ?? ZALOGI[F.zaloga].mur) / G;
    const sciezka: number[] = [], dl: number[] = [0];
    for (let i = 0; i < f.obrys.length; i += 2) {
      const vx = f.obrys[i], vy = f.obrys[i + 1], dx = f.x - vx, dy = f.y - vy, L = Math.hypot(dx, dy) || 1;
      sciezka.push(vx + (dx / L) * wsun, vy + (dy / L) * wsun);
    }
    for (let i = 2; i <= sciezka.length; i += 2) dl.push(dl[dl.length - 1] + Math.hypot(sciezka[i % sciezka.length] - sciezka[i - 2], sciezka[(i + 1) % sciezka.length] - sciezka[i - 1]));
    const wartownicy: Wartownik[] = [];
    const N = FORT.naMurze, Z = ZALOGI[F.zaloga];
    for (let k = 0; k < N.ile; k++) {
      const od = (dl[dl.length - 1] * (k + (f.seed % 97) / 97)) / N.ile;
      wartownicy.push({ img: this.scene.add.image(0, 0, '__DEFAULT').setVisible(false), od, do: od + N.odcinekM * M, s: od, kier: 1, kind: k === 1 ? Z.strzelec : Z.warta[0] });
    }
    return { obrazy, maszyna, klatka: 0, dym: 0, wrota: f.bramy.map((_, i) => ({ img: null, stan: null, klucz: `fort-wrota:${f.id}:${i}` })), wartownicy, sciezka, dl };
  }

  /** Punkt drogi wartowników w odległości s (zawija się) i kierunek marszu. */
  private naSciezce(p: Postawione, s: number) {
    const C = p.dl[p.dl.length - 1], t = ((s % C) + C) % C, n = p.sciezka.length / 2;
    let i = 0;
    while (i < n - 1 && p.dl[i + 1] < t) i++;
    const ax = p.sciezka[i * 2], ay = p.sciezka[i * 2 + 1], bx = p.sciezka[((i + 1) % n) * 2], by = p.sciezka[((i + 1) % n) * 2 + 1];
    const L = Math.hypot(bx - ax, by - ay) || 1, u = (t - p.dl[i]) / L;
    return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, dx: (bx - ax) / L, dy: (by - ay) / L };
  }

  /** Wrota: obraz w stanie, w jakim są teraz (przerysowane tylko przy zmianie). */
  private rysujWrotaFortu(f: Fort, p: Postawione) {
    for (const [i, w] of p.wrota.entries()) {
      const stan = this.wrotaTeraz(f, i);
      if (stan === w.stan) continue;
      w.img?.destroy();
      if (this.scene.textures.exists(w.klucz)) this.scene.textures.remove(w.klucz);
      const b = f.bramy[i], tx = -b.ny, ty = b.nx, h = b.szer / 2 + 0.3 * M;
      const r = rysujWrota((b.x - tx * h) * G, (b.y - ty * h) * G, (b.x + tx * h) * G, (b.y + ty * h) * G, b.nx, b.ny, stan, (f.seed + i * 131) >>> 0);
      this.tekstura(w.klucz, r);
      const glebia = stan === 'otwarta' ? Math.max(b.y - ty * h, b.y + ty * h) - b.ny * h : Math.max(b.y - ty * h, b.y + ty * h) + 0.5;
      w.img = this.scene.add.image(-r.kx / G, -r.ky / G, w.klucz).setOrigin(0, 0).setScale(1 / G).setDepth(glebia);
      w.stan = stan;
    }
  }

  /** Wartownicy chodzą tam i z powrotem po swoim odcinku muru (rysunek chibi w marszu, jak stwory). */
  private ruszWartownikow(f: Fort, p: Postawione, dt: number, now: number) {
    const wolny = this.wyzwolony(f);
    const pr = pracowniaChibi(this.scene.textures), N = FORT.naMurze;
    const hz = wymiaryMuru(f.fort.mur ?? ZALOGI[f.fort.zaloga].mur).chodnik / G;
    const view = this.scene.cameras.main.worldView;
    for (const w of p.wartownicy) {
      if (wolny) { w.img.setVisible(false); continue; }
      w.s += w.kier * N.predkosc * dt;
      if (w.s > w.do) { w.s = w.do; w.kier = -1; } else if (w.s < w.od) { w.s = w.od; w.kier = 1; }
      const q = this.naSciezce(p, w.s);
      const x = q.x + hz * 0.35, y = q.y - hz;
      if (x < view.x - 40 || x > view.right + 40 || y < view.y - 60 || y > view.bottom + 40) { w.img.setVisible(false); continue; }
      const st = strojKsiegi(w.kind);
      if (!st) continue;
      const H = Math.min(64, Math.round(20 * st.wys * Math.pow(ENEMY_KINDS[w.kind]?.scale || 1, 0.85)));
      const yaw = Math.atan2(q.dx * w.kier, q.dy * w.kier), krok = CHIBI.katy / 8;
      const k = ((Math.round((yaw / (Math.PI * 2)) * 8) % 8) + 8) % 8 * krok;
      const faza = Math.floor(((now / 1000) * 2.2) % 1 * 4) / 4;
      const kl = pr.klatka(Object.assign({}, st.o, { chod: 1 }), k, faza, 3, H, 'S') ?? pr.ma(st.o, k, 0, H, 'S');
      if (!kl) continue;
      if (w.img.texture.key !== kl.klucz) w.img.setTexture(kl.klucz);
      w.img.setScale(0.5).setOrigin(kl.ox / kl.w, kl.oy / kl.h).setPosition(x, y).setDepth(q.y + 14).setVisible(true);
    }
  }

  private zdejmij(id: string) {
    const p = this.postawione.get(id);
    if (!p) return;
    for (const o of p.obrazy) o.destroy();
    for (const w of p.wrota) { w.img?.destroy(); if (this.scene.textures.exists(w.klucz)) this.scene.textures.remove(w.klucz); }
    for (const w of p.wartownicy) w.img.destroy();
    this.postawione.delete(id);
  }

  private ostatnio = 0;
  update(px: number, py: number, now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - (this.ostatnio || now)) / 1000));
    this.ostatnio = now;
    // Co klatkę: zamknięte wrota blokują, warta pokojowa (dopóki fort nie jest wrogi), wrota i wartownicy na murze.
    for (const f of this.lista) {
      f.bramy.forEach((b, i) => { b.zamknieta = this.wrotaTeraz(f, i) === 'zamknieta'; });
      if (!this.wyzwolony(f)) { const spokoj = !this.wrogi(f); for (const e of this.straznicy(f)) e.peaceful = spokoj; }
      const p = this.postawione.get(f.id);
      if (p) { this.rysujWrotaFortu(f, p); this.ruszWartownikow(f, p, dt, now); }
    }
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
      const skarb = ZALOGI[f.fort.zaloga].skarb, drezyna = skarb === 'drezyna';
      if (stoi) { p.maszyna.setTexture(`fort-${skarb}-stoi`); continue; }
      const k = Math.floor(now / 220) % 4;
      if (k !== p.klatka) { p.klatka = k; p.maszyna.setTexture(`fort-${skarb}${k}`); }
      if (now > p.dym) { p.dym = now + 700 + Math.random() * 600; this.klab(p.maszyna.x + (drezyna ? -15 : 2), p.maszyna.y - (drezyna ? 20 : 22)); }
    }
  }

  private klab(x: number, y: number, kolor = 0x8a8580) {
    if (!this.scene.textures.exists('fort-klab')) {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(2, 1, 4, 6); g.fillRect(1, 2, 6, 4);
      this.scene.textures.addCanvas('fort-klab', c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const k = this.scene.add.image(x, y, 'fort-klab').setTint(kolor).setAlpha(0.5).setScale(0.35).setDepth(y + 40);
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
      const ZT = ZALOGI[F.zaloga].teksty;
      if (Math.hypot(F.maszyna.x - px, F.maszyna.y - py) < R) out.push({
        id: `fort:${f.id}:maszyna`, x: F.maszyna.x, y: F.maszyna.y, kind: 'use', label: tr(ZT.skarb), krotko: tr(ZT.skarbKrotko), range: 30,
        run: () => this.wezNagrode(f, 'fortMaszyna', grupa('maszyna'), FORT.nagroda.maszyna, tr(ZT.skarbOk), tr(ZT.skarbStraz)),
      });
      // Warta pokojowa: rozmowa z najbliższym strażnikiem; zamknięte wrota: AKCJA (otwórz z pozwoleniem, inaczej warta mówi „nie”).
      if (!this.wyzwolony(f) && !this.wrogi(f)) {
        let best: Straznik | null = null, bd = 22 * M;
        for (const e of this.straznicy(f)) { const d = Math.hypot(e.x - px, e.y - py); if (d < bd) { bd = d; best = e; } }
        if (best) out.push({ id: `fort:${f.id}:warta`, x: best.x, y: best.y, kind: 'talk', label: tr(ZT.wartaTytul), krotko: tx('Porozmawiaj', 'Talk'), range: 44, run: () => this.rozmowaZWarta(f) });
        for (const [i, b] of f.bramy.entries()) {
          const st = this.bramaStan(f, i);
          if (st.stan === 'rozbita' || Math.hypot(b.x - px, b.y - py) > 12 * M) continue;
          const moze = this.pozwolenie(f);
          out.push({
            id: `fort:${f.id}:brama${i}`, x: b.x, y: b.y, kind: 'use', label: tr(FORT_TEKSTY.brama), range: 26,
            krotko: moze ? tr(st.stan === 'zamknieta' ? FORT_TEKSTY.bramaOtworz : FORT_TEKSTY.bramaZamknij) : tr(FORT_TEKSTY.bramaZapukaj),
            run: () => { if (moze) st.stan = st.stan === 'zamknieta' ? 'otwarta' : 'zamknieta'; else this.rozmowaZWarta(f); },
          });
        }
      }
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
