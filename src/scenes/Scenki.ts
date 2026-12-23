import { stan } from '../balans/pamiec';
import { klucz } from '../balans/rozliczenie';
// ============================================================================
//  SCENKI w grze (atlas łowisk, etap 1): trop przy drodze → mała grupa obecnych
//  stworów + elitka przy rekwizycie → finał AKCJĄ przy rekwizycie.
//  Plan: src/scenki/plan.ts (czysty), liczby i teksty: src/content/scenki.ts.
//  Rekwizyty i ślady rysowane kodem w pikselach świata (½ px mapy), bez obwódek
//  na ziemi poza tuszem samego przedmiotu – jak reszta świata 09.
//  Stan (przepędzona grupa, odebrana nagroda) żyje do następnego logowania
//  (cykl miejsca = logowanie, decyzja właściciela 13.12.2026).
// ============================================================================

import Phaser from 'phaser';
import { PamiecMiejsc, PierwszaGrupa, miejscePrzyRekwizycie, type OpcjeMiejsca } from '../balans/miejsca';
import type { Miejsce } from '../balans/posilki';
import { czyGatunekGrupy } from '../balans/grupy/index';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { OPISY_SCENEK, SCENKI, type Rekwizyt, type Slad } from '../content/scenki';
import { PlanerScenek, type Scenka } from '../scenki/plan';
import type { RodzajWroga } from '../content/fabula';
import type { InteractionTarget } from '../interaction';
import { tr, tx } from '../i18n';
import { kratki, mapaZKlucza } from '../map/sektory';

const M = PX_PER_M;
const DEKAL = -1e7 + 0.6;

/** Stan scenek w tym logowaniu (przeżywa restart sceny, np. wyjście z lochu). */
const STAN = { nonce: -1 as number | string, czyste: new Set<string>(), odebrane: new Set<string>(), podpowiedziane: new Set<string>() };
function stanLogowania(nonce: number | string) {
  if (STAN.nonce !== nonce) { STAN.nonce = nonce; STAN.czyste.clear(); STAN.odebrane.clear(); STAN.podpowiedziane.clear(); }
  return STAN;
}

type PamiecScenki = { sc: Scenka; grupa: PierwszaGrupa };
const logowania = new PamiecMiejsc<PamiecScenki>();

export interface ScenkiHost extends OpcjeMiejsca {
  nonce: number | string;
  spawn(kind: RodzajWroga, x: number, y: number, home: { x: number; y: number; r: number }, elita: boolean, id: string): unknown;
  /** true = usunięty (nie walczy). */
  despawn(e: unknown): boolean;
  toast(t: string, ms?: number): void;
  nagroda(sc: Scenka): boolean;
  /** Punkty do omijania przy planowaniu. */
  omijaj(x: number, y: number): boolean;
  przyNpc?(x: number, y: number): boolean;
}

interface Aktywna {
  sc: Scenka;
  rekwizyt: Phaser.GameObjects.Image;
  slady: Phaser.GameObjects.Image[];
  czlonkowie: Map<number, unknown>;
  zywi: Set<number> | null;
  grupa?: PierwszaGrupa;
}

// ---------------------------------------------------------------- rysunki ---
type Paleta = Record<string, string>;
/** Mały malarz pikseli: wiersze znaków → kolory z palety, potem tusz wokół. */
function maluj(scene: Phaser.Scene, klucz: string, wiersze: string[], pal: Paleta, obrys = true) {
  if (scene.textures.exists(klucz)) return;
  const h = wiersze.length, w = Math.max(...wiersze.map((r) => r.length));
  const c = document.createElement('canvas');
  c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d')!;
  const pelne = (i: number, j: number) => j >= 0 && j < h && i >= 0 && i < w && wiersze[j][i] !== undefined && wiersze[j][i] !== '.' && wiersze[j][i] !== ' ';
  if (obrys) {
    g.fillStyle = '#1e1a24';
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      if (pelne(i, j)) continue;
      if (pelne(i - 1, j) || pelne(i + 1, j) || pelne(i, j - 1) || pelne(i, j + 1)) g.fillRect(i + 1, j + 1, 1, 1);
    }
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const ch = wiersze[j][i];
    if (!pelne(i, j)) continue;
    g.fillStyle = pal[ch] ?? '#ff00ff';
    g.fillRect(i + 1, j + 1, 1, 1);
  }
  scene.textures.addCanvas(klucz, c);
  scene.textures.get(klucz).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

const DREWNO: Paleta = { a: '#5a3a22', b: '#7d5530', c: '#a0703e', d: '#c49056', k: '#3a3a40', m: '#8c8c96' };
const REKWIZYTY: Record<Rekwizyt, [string[], Paleta]> = {
  skrzynie: [[
    '.......ccccccccc....',
    '.......cdddddddc....',
    '.......cbbbbbbbc....',
    '.......cdddddddc....',
    '.......abbbbbbba....',
    'cccccccccccc.aa.....',
    'cddddddddddc........',
    'cbkbbbbbbkbc........',
    'cddddddddddc.cccccc.',
    'cbbbbbbbbbbc.cddddc.',
    'cddddddddddc.cbbbbc.',
    'cbkbbbbbbkbc.cddddc.',
    'aaaaaaaaaaaa.aaaaaa.',
  ], DREWNO],
  krata: [[
    '..eeee..........',
    '.ekkkke....yyy..',
    'ekmkmkme..yyoyy.',
    'emkmkmkme.yoyoy.',
    'ekmkmkme...yyy..',
    '.ekkkke.........',
    '..eeee..........',
  ], { e: '#5c5c66', k: '#1e1a24', m: '#8c8c96', y: '#c8a858', o: '#8a6a30' }],
  wyrwa: [[
    'rrsrrsrrsrrsrr..',
    'srrsrrsrrsrrsr..',
    'rrsrkkkkksrrsr..',
    'srrkkkkkkkrsrr..',
    'rrkkkkkkkkksrr..',
    'oooooooooooo.cc.',
    '.oogoogooggo.cd.',
    '..oooooooo...aa.',
  ], { r: '#9a4a3a', s: '#6e3a30', k: '#1e1a24', o: '#6b4a30', g: '#4a3420', c: '#a0703e', d: '#c49056', a: '#5a3a22' }],
  pakunek: [[
    '..pppppppp..',
    '.pqqqsqqqqp.',
    'pqqqqsqqqqqp',
    'psssssssssss',
    'pqqqqsqqqqqp',
    'pqqqqsqqqqqp',
    '.pppppppppp.',
  ], { p: '#8a6a40', q: '#c8a878', s: '#6a3a28' }],
  zagroda: [[
    'c........c........c...',
    'cbbbbbbbbcbbb..bbbbc..',
    'c........c.d....d..c..',
    'cbbbbbbbbcbbb..bbbbc..',
    'c........c.d....d..c..',
    'a........a.........a..',
  ], DREWNO],
  kosz: [[
    '...rRrRr....',
    '..rRrRrRr...',
    '.wwwwwwwwww.',
    '.wvwvwvwvww.',
    '..wvwvwvww..',
    '..wwwwwwww..',
  ], { r: '#c8343a', R: '#e8564a', w: '#a07040', v: '#704a24' }],
  snopek: [[
    '.......yyy.......',
    '..yyyyyyYyyyyy...',
    'yyYyyYyysyyYyyYy.',
    '.yyyyyyysyyyyyy..',
    '...yyYyyyyyyY....',
  ], { y: '#c8a050', Y: '#e8c870', s: '#8a6a30' }],
  nora: [[
    '....oooooooooo....',
    '..oooggoooogooo...',
    '.oogookkkkkooogo..',
    'ooookkkkkkkkoooo..',
    'oogokkkkkkkkogoo.w',
    '.ooooooooooooo..ww',
  ], { o: '#7a5a3a', g: '#5a4028', k: '#1e1a24', w: '#e8e0c8' }],
};
const SLADY: Record<Slad, [string[], Paleta]> = {
  buty: [['dd...', 'dd.dd', '...dd'], { d: 'rgba(40,30,24,0.55)' }],
  drobne: [['d.d..', '.d..d', 'd..d.'], { d: 'rgba(40,30,24,0.5)' }],
  lapy: [['d.d.d', '.ddd.', '.ddd.'], { d: 'rgba(40,30,24,0.55)' }],
  owoce: [['.r.', 'rRr', '.r.'], { r: '#b02c30', R: '#e8564a' }],
};

export function teksturyScenek(scene: Phaser.Scene) {
  for (const [k, [w, p]] of Object.entries(REKWIZYTY)) maluj(scene, `scenka-${k}`, w, p);
  for (const [k, [w, p]] of Object.entries(SLADY)) maluj(scene, `slad-${k}`, w, p, false);
}

// ------------------------------------------------------------------ logika ---
export class Scenki {
  readonly planer: PlanerScenek;
  private aktywne = new Map<string, Aktywna>();
  private dalej = 0;
  private stan;
  private pamiec?: Map<string,PamiecScenki>;

  constructor(private scene: Phaser.Scene, private city: CityMap, private host: ScenkiHost) {
    if (host.poPierwszej) {
      this.pamiec = logowania.mapa(host.nonce,city.id);
      scene.events.once('shutdown', () => this.odloz());
    }
    this.planer = new PlanerScenek(city, (x, y) => host.omijaj(x, y), id => this.pamiec?.get(id)?.sc);
    this.stan = stanLogowania(host.nonce);
    teksturyScenek(scene);
  }

  /** Scenki obecnie pokazane (też dla testów). */
  lista() { return [...this.aktywne.values()].map((a) => a.sc); }
  /** Miejsca walk z posiłkami, także zanim grupa podejdzie (mgiełka i wejście widać od razu). */
  miejsca(): Miejsce[] {
    if (!this.pamiec) return [];
    return [...this.aktywne.values()].flatMap(({ sc, grupa }) => {
      if (grupa) return [grupa.miejsce];
      const gatunek = OPISY_SCENEK[sc.typ].grupa.kind;
      return czyGatunekGrupy(gatunek) ? [{ mapa: mapaZKlucza(this.city, sc.id), zrodlo: 'scenka' as const, id: sc.id, x: sc.x, y: sc.y, gatunek }] : [];
    });
  }
  czysta(id: string) { return this.stan.czyste.has(id); }
  odebrana(id: string) { return this.stan.odebrane.has(id); }

  private pokaz(sc: Scenka): Aktywna {
    const o = OPISY_SCENEK[sc.typ];
    const rekwizyt = this.scene.add.image(sc.x, sc.y, `scenka-${o.rekwizyt}`).setOrigin(0.5, 0.9).setScale(0.5).setDepth(sc.y);
    const slady = sc.slady.map((s) => this.scene.add.image(s.x, s.y, `slad-${o.slad}`).setScale(0.5).setRotation(s.a + Math.PI / 2).setDepth(DEKAL));
    const zapis=stan(klucz('scenka',mapaZKlucza(this.city,sc.id),sc.id));
    if (zapis && 'final' in zapis.wyplaty) this.stan.odebrane.add(sc.id);
    const grupa = this.pamiec?.get(sc.id)?.grupa;
    if (grupa && (!grupa.zywi.size || this.host.rozbite?.(grupa.miejsce))) this.stan.czyste.add(sc.id);
    if (this.pamiec && this.odebrana(sc.id)) rekwizyt.setAlpha(.75);
    // Kratę i wyrwę rysuje samo wejście (src/walka/wejsciaObraz.ts).
    if (this.pamiec && (o.rekwizyt === 'krata' || o.rekwizyt === 'wyrwa')) rekwizyt.setVisible(false);
    return { sc, rekwizyt, slady, czlonkowie: new Map(), zywi: grupa?.zywi ?? null, grupa };
  }

  odloz() {
    for (const a of this.aktywne.values()) for (const [i,m] of a.czlonkowie) a.grupa?.schowaj(i,m);
  }

  private schowajModele(a: Aktywna) {
    for (const [i,m] of a.czlonkowie) {
      a.grupa?.schowaj(i,m);
      if (this.host.despawn(m)) a.czlonkowie.delete(i);
    }
  }

  private schowaj(a: Aktywna, koniec = false) {
    this.schowajModele(a);
    // Aktor wciąż walczący musi zachować do kogo należy, także po zmianie kratki.
    if (!koniec && a.grupa && a.czlonkowie.size) return false;
    a.rekwizyt.destroy();
    for (const s of a.slady) s.destroy();
    return true;
  }

  private spawnGrupy(a: Aktywna) {
    const sc = a.sc;
    if (!a.zywi) a.zywi = new Set([0, ...sc.czlonkowie.map((_, i) => i + 1)]);
    if (this.pamiec && !a.grupa) {
      const gatunek = OPISY_SCENEK[sc.typ].grupa.kind;
      if (czyGatunekGrupy(gatunek)) {
        const { id,x,y } = sc;
        a.grupa = new PierwszaGrupa({ mapa:mapaZKlucza(this.city,id), zrodlo:'scenka', id,x,y,gatunek },a.zywi);
        this.pamiec.set(id,{sc,grupa:a.grupa});
        if (!a.zywi.size || this.host.rozbite?.(a.grupa.miejsce)) {
          a.zywi.clear();
          this.stan.czyste.add(id);
          return;
        }
      }
    }
    const home = { x: sc.x, y: sc.y, r: SCENKI.terenM * M };
    for (const i of a.zywi) {
      if (a.czlonkowie.has(i)) continue;
      const q = i === 0 ? sc.elita : sc.czlonkowie[i - 1];
      if (this.host.przyNpc?.(q.x, q.y)) continue;
      if (a.grupa) {
        const p = miejscePrzyRekwizycie(this.city,sc,q,[sc.elita,...sc.czlonkowie],this.host.stanowisko,this.host.przyNpc);
        if (!p) continue;
        if (p !== q) Object.assign(q,p);
      }
      const e = this.host.spawn(q.kind, q.x, q.y, home, i === 0, sc.id);
      a.grupa?.przywroc(i,e);
      a.czlonkowie.set(i,e);
    }
  }

  update(px: number, py: number, now: number) {
    if (now < this.dalej) return;
    this.dalej = now + 400;
    const K = this.planer.komorka;
    const zasieg = 2 * K;
    const widziane = new Set<string>();
    for (const { cx: x, cy: y } of kratki(this.city, K, px - zasieg, py - zasieg, px + zasieg, py + zasieg)) {
      const m = 60 * M;
      if (!this.planer.zaplanowane(x, y) && !this.city.ready({ x0: x * K - m, y0: y * K - m, x1: (x + 1) * K + m, y1: (y + 1) * K + m })) continue;
      const sc = this.planer.kratka(x, y);
      if (!sc) continue;
      if (!this.aktywne.has(sc.id) && [sc, sc.elita, ...sc.czlonkowie].some(p => this.host.przyNpc?.(p.x, p.y))) continue;
      widziane.add(sc.id);
      if (!this.aktywne.has(sc.id)) this.aktywne.set(sc.id, this.pokaz(sc));
    }
    for (const [id, a] of [...this.aktywne]) {
      if (a.grupa?.odnowic() && !a.czlonkowie.size && Math.hypot(a.sc.x-px,a.sc.y-py)>60*M) {
        this.stan.czyste.delete(id); this.stan.odebrane.delete(id); this.pamiec?.delete(id);
        a.grupa=undefined; a.zywi=null; a.rekwizyt.setAlpha(1);
      }
      if (!widziane.has(id)) { if (this.schowaj(a)) this.aktywne.delete(id); continue; }
      const sc = a.sc, d = Math.hypot(sc.x - px, sc.y - py);
      const czysta = this.stan.czyste.has(id);
      if (!czysta && d < SCENKI.aktywacjaM * M && !this.host.przyNpc?.(sc.x, sc.y)) this.spawnGrupy(a);
      else if (d > SCENKI.despawnM * M) this.schowajModele(a);
      // Trop: podpowiedź raz na scenkę, gdy bohater mija ślad.
      if (!czysta && !this.stan.podpowiedziane.has(id)) {
        const blisko = [sc.droga, ...sc.tropy, ...sc.slady].some((s) => Math.hypot(s.x - px, s.y - py) < SCENKI.widacM * M);
        if (blisko) { this.stan.podpowiedziane.add(id); this.host.toast(tr(OPISY_SCENEK[sc.typ].trop), 4200); }
      }
    }
  }

  /** Stwór scenki zginął: true = to był stwór scenki. */
  killed(e: unknown) {
    for (const a of this.aktywne.values()) for (const [i, m] of a.czlonkowie) {
      if (m !== e) continue;
      a.czlonkowie.delete(i);
      if (a.grupa) a.grupa.zabity(i);
      else a.zywi?.delete(i);
      if (a.zywi && !a.zywi.size) {
        this.stan.czyste.add(a.sc.id);
        if (a.grupa && !this.host.rozbite?.(a.grupa.miejsce)) this.host.poPierwszej?.(a.grupa.miejsce);
        const o = OPISY_SCENEK[a.sc.typ];
        this.host.toast(tx(`✔ Teren czysty – podejdź do rekwizytu: ${tr(o.akcja).toLowerCase()}.`, `✔ All clear – go to the spot: ${tr(o.akcja).toLowerCase()}.`), 3200);
      }
      return true;
    }
    return false;
  }

  /** Rekwizyty w zasięgu AKCJI. */
  cele(px: number, py: number): InteractionTarget[] {
    const out: InteractionTarget[] = [];
    for (const a of this.aktywne.values()) {
      const sc = a.sc, o = OPISY_SCENEK[sc.typ];
      if (Math.hypot(sc.x - px, sc.y - py) > SCENKI.zasiegPx + 20) continue;
      if (this.stan.odebrane.has(sc.id)) continue;
      out.push({ id: `scenka:${sc.id}`, x: sc.x, y: sc.y, kind: 'use', label: tr(o.nazwa), krotko: tr(o.akcja), range: SCENKI.zasiegPx, run: () => this.final(a) });
    }
    return out;
  }

  private final(a: Aktywna) {
    const sc = a.sc, o = OPISY_SCENEK[sc.typ];
    if (this.aktywne.get(sc.id) !== a || this.stan.odebrane.has(sc.id)) return;
    if (!this.stan.czyste.has(sc.id)) {
      // Grupa nigdy nie podeszła (np. bohater dobiegł szybciej niż spawn) – obudź ją.
      this.spawnGrupy(a);
      this.host.toast(tr(o.zaWczesnie), 2400);
      return;
    }
    this.stan.odebrane.add(sc.id);
    if (!this.host.nagroda(sc)) {
      this.stan.odebrane.delete(sc.id); // brak suchego miejsca, można podejść z innej strony
      return;
    }
    a.rekwizyt.setAlpha(0.75);
  }

  destroy() {
    for (const a of this.aktywne.values()) this.schowaj(a,true);
    this.aktywne.clear();
  }
}
