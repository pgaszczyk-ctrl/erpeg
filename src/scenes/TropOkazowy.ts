// ============================================================================
//  TROP OKAZOWY (atlas łowisk, etap 3b; liczby i teksty: content/bestiariusz.ts OKAZ / OKAZ_TEKSTY).
//  Przy części łowisk na skraju leżą wielkie świeże ślady. AKCJA przy nich = wybór: zwykłe łowisko albo trop
//  okazowy. Trop to kilka znaków (odciski łap i złamane gałązki) łukiem wokół łowiska – nie przez rdzeń – do
//  miejsca dalej niż zwykłe grupy, gdzie czeka okaz: największa sztuka tutejszego gatunku (większa, mocniejsza,
//  nagroda razy trzy, dodatkowe trofea). Pokonany okaz zapisuje się po kluczu miejsca na dziś (session.daily),
//  więc trop wraca jutro. Ślady rysowane kodem w pikselach świata, bez znaków na ziemi poza samymi śladami.
// ============================================================================

import Phaser from 'phaser';
import { PX_PER_M, type CityMap } from '../map/CityMap';
import { OKAZ, OKAZ_TEKSTY } from '../content/bestiariusz';
import { ENEMY_KINDS } from '../objects/Slime';
import type { RodzajWroga } from '../content/fabula';
import type { InteractionTarget } from '../interaction';
import { session } from '../quests';
import { today } from './Npcs';

const M = PX_PER_M;
const DEKAL = -1e7 + 0.6;

type Pt = { x: number; y: number };
interface LowiskoTropu { id: string; x: number; y: number; r: number; park?: boolean }

export interface TropHost {
  lowiska(): LowiskoTropu[];
  okazDla(l: LowiskoTropu): RodzajWroga;
  spawn(kind: RodzajWroga, x: number, y: number, home: { x: number; y: number; r: number }): unknown;
  despawn(e: unknown): boolean;
  toast(t: string, ms?: number): void;
  dialog(title: string, text: string, buttons: string[], wybor: (i: number) => void): void;
  prowadz(cel: (Pt & { nazwa: string }) | null): void;
}

interface Trop {
  id: string;
  l: LowiskoTropu;
  kind: RodzajWroga;
  start: Pt;
  slady: Pt[];
  final: Pt;
  stan: 'czeka' | 'idzie' | 'okaz' | 'po';
  krok: number;
  obrazy: Phaser.GameObjects.Image[];
  okaz: unknown;
  podpowiedziany: boolean;
}

function ziarno(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Stan tropów w tym logowaniu (przeżywa restart sceny, np. wyjście z lochu). */
const STAN = { nonce: -1 as number | string, kroki: new Map<string, { stan: Trop['stan']; krok: number }>() };

export function teksturyTropu(scene: Phaser.Scene) {
  if (scene.textures.exists('okaz-lapa')) return;
  // Wielki odcisk: poduszka + cztery palce z pazurami, ciemna wilgotna ziemia.
  const c = document.createElement('canvas'); c.width = 9; c.height = 9;
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, w: number, h: number, k: string) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  px(2, 4, 5, 4, '#2a1e14'); px(3, 8, 3, 1, '#2a1e14'); px(3, 5, 3, 2, '#3a2a1c');
  for (const [x, y] of [[0, 2], [2, 0], [5, 0], [7, 2]]) { px(x, y, 2, 2, '#2a1e14'); px(x + (x < 4 ? 0 : 1), y - 1, 1, 1, '#1e1a24'); }
  scene.textures.addCanvas('okaz-lapa', c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
  // Złamana gałązka ze świeżym jasnym przełomem.
  const d = document.createElement('canvas'); d.width = 12; d.height = 6;
  const h = d.getContext('2d')!;
  const q = (x: number, y: number, w: number, hh: number, k: string) => { h.fillStyle = k; h.fillRect(x, y, w, hh); };
  q(0, 3, 6, 2, '#1e1a24'); q(1, 3, 5, 1, '#6e4e30'); q(6, 1, 6, 2, '#1e1a24'); q(6, 1, 5, 1, '#6e4e30'); q(5, 2, 2, 2, '#e8d8b0');
  scene.textures.addCanvas('okaz-galaz', d)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export class TropOkazowy {
  private tropy = new Map<string, Trop>();
  private next = 0;

  constructor(private scene: Phaser.Scene, private city: CityMap, private host: TropHost) {
    teksturyTropu(scene);
    if (STAN.nonce !== session.nonce) { STAN.nonce = session.nonce; STAN.kroki.clear(); }
  }

  private kluczDnia(t: { id: string }) { return 'okaz:' + t.id; }
  private dzisPokonany(t: { id: string }) { return session.daily[this.kluczDnia(t)]?.d === today(); }

  /** Plan tropu jednego łowiska (stałe ziarno) albo null. */
  private planuj(l: LowiskoTropu): Trop | null {
    if (l.park) return null;
    let s = ziarno('okaz:' + l.id);
    const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)), (s >>> 0) / 4294967296);
    if (r() > OKAZ.szansa) return null;
    const a0 = r() * Math.PI * 2, kier = r() < 0.5 ? 1 : -1;
    const wolne = (a: number, rr: number): Pt | null => {
      for (const dr of [0, 0.06, -0.06, 0.12, -0.12, 0.18]) {
        const x = l.x + Math.cos(a) * l.r * (rr + dr), y = l.y + Math.sin(a) * l.r * (rr + dr);
        if (this.city.isFree(x, y, 5, 5) && !this.city.isBlocked(x, y)) return { x, y };
      }
      return null;
    };
    const start = wolne(a0, OKAZ.startR);
    if (!start) return null;
    const slady: Pt[] = [];
    for (let i = 0; i < OKAZ.sladKat.length; i++) { const p = wolne(a0 + kier * OKAZ.sladKat[i], OKAZ.sladR[i]); if (p) slady.push(p); }
    const final = wolne(a0 + kier * Math.PI, OKAZ.finalR);
    if (!final || slady.length < 2) return null;
    const kind = this.host.okazDla(l);
    const zap = STAN.kroki.get(l.id);
    return { id: l.id, l, kind, start, slady, final, stan: zap?.stan === 'okaz' ? 'idzie' : zap?.stan ?? 'czeka', krok: zap?.krok ?? 0, obrazy: [], okaz: null, podpowiedziany: false };
  }

  private zapisz(t: Trop) { STAN.kroki.set(t.id, { stan: t.stan, krok: t.krok }); }

  /** Odciski łap od `a` do `b` co ok. 6 m, naprzemiennie (rysunek, nie znak na ziemi). */
  private odciski(t: Trop, a: Pt, b: Pt, galaz: boolean) {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.round(d / (6 * M)));
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (let i = 0; i <= n; i++) {
      const u = i / n, side = i % 2 ? 1 : -1;
      const x = a.x + (b.x - a.x) * u - Math.sin(ang) * side * 0.9 * M, y = a.y + (b.y - a.y) * u + Math.cos(ang) * side * 0.9 * M;
      t.obrazy.push(this.scene.add.image(x, y, 'okaz-lapa').setScale(0.5).setRotation(ang + Math.PI / 2).setAlpha(0.75).setDepth(DEKAL));
    }
    if (galaz) t.obrazy.push(this.scene.add.image(b.x + 2 * M, b.y - 1 * M, 'okaz-galaz').setScale(0.5).setDepth(b.y));
  }

  private pokaz(t: Trop) {
    if (t.obrazy.length) return;
    // Na starcie zawsze widać kilka odcisków; dalszą drogę – po wyborze tropu.
    const pierwszy = t.slady[0];
    this.odciski(t, t.start, { x: t.start.x + (pierwszy.x - t.start.x) * 0.25, y: t.start.y + (pierwszy.y - t.start.y) * 0.25 }, true);
    if (t.stan !== 'czeka') this.pokazDroge(t);
  }

  private pokazDroge(t: Trop) {
    let a = t.start;
    for (const p of [...t.slady, t.final]) { this.odciski(t, a, p, true); a = p; }
  }

  private schowaj(t: Trop) {
    for (const o of t.obrazy) o.destroy();
    t.obrazy = [];
  }

  update(px: number, py: number, now: number) {
    if (now < this.next) return;
    this.next = now + 400;
    for (const l of this.host.lowiska()) {
      const d = Math.hypot(l.x - px, l.y - py);
      if (d > l.r * 1.5 + 400 * M) continue;
      if (!this.tropy.has(l.id)) {
        if (!this.city.ready({ x0: l.x - l.r * 1.5, y0: l.y - l.r * 1.5, x1: l.x + l.r * 1.5, y1: l.y + l.r * 1.5 })) continue;
        const t = this.planuj(l);
        this.tropy.set(l.id, t ?? ({ id: l.id, stan: 'po' } as Trop));
      }
    }
    for (const t of this.tropy.values()) {
      if (!t.l) continue;
      if (this.dzisPokonany(t) && t.stan !== 'okaz') { if (t.stan !== 'po') { t.stan = 'po'; this.zapisz(t); } this.schowaj(t); continue; }
      const dStart = Math.hypot(t.start.x - px, t.start.y - py);
      const widac = dStart < OKAZ.widacM * M || (t.stan !== 'czeka' && Math.hypot(t.l.x - px, t.l.y - py) < t.l.r * 1.6);
      if (widac) this.pokaz(t); else this.schowaj(t);
      if (t.stan === 'czeka' && !t.podpowiedziany && dStart < 45 * M) { t.podpowiedziany = true; this.host.toast(OKAZ_TEKSTY.podpowiedz, 4200); }
      if (t.stan === 'idzie') {
        const cel = t.krok < t.slady.length ? t.slady[t.krok] : t.final;
        if (Math.hypot(cel.x - px, cel.y - py) < OKAZ.dojscieM * M) {
          t.krok++;
          if (t.krok <= t.slady.length) {
            this.host.toast(t.krok === t.slady.length ? OKAZ_TEKSTY.blisko : OKAZ_TEKSTY.dalej, 2600);
            const nast = t.krok < t.slady.length ? t.slady[t.krok] : t.final;
            this.host.prowadz({ ...nast, nazwa: OKAZ_TEKSTY.cel });
          }
          this.zapisz(t);
        }
        // Okaz czeka w miejscu finału – pojawia się, gdy bohater jest już na ostatnim odcinku.
        if (t.krok >= t.slady.length && !t.okaz && Math.hypot(t.final.x - px, t.final.y - py) < 60 * M) this.wypusc(t);
      }
      if (t.stan === 'okaz' && t.okaz && Math.hypot(t.final.x - px, t.final.y - py) > OKAZ.okazZnikaM * M && this.host.despawn(t.okaz)) {
        t.okaz = null; t.stan = 'idzie'; this.zapisz(t);
      }
    }
  }

  private wypusc(t: Trop) {
    const e = this.host.spawn(t.kind, t.final.x, t.final.y, { x: t.final.x, y: t.final.y, r: 30 * M }) as { okaz?: boolean; hp: number; power?: number; setData(k: string, v: unknown): unknown } | null;
    if (!e) return;
    e.okaz = true;
    e.hp = Math.round(e.hp * OKAZ.hp);
    e.power = (e.power ?? 1) * OKAZ.sila;
    e.setData('nagroda', OKAZ.nagroda);
    e.setData('okazTrop', t.id);
    t.okaz = e;
    t.stan = 'okaz';
    this.zapisz(t);
    this.host.prowadz(null);
  }

  /** Okaz padł: zapis po kluczu miejsca na dziś. */
  zabity(e: unknown) {
    for (const t of this.tropy.values()) {
      if (!t.l || t.okaz !== e) continue;
      t.okaz = null;
      t.stan = 'po';
      this.zapisz(t);
      session.daily[this.kluczDnia(t)] = { d: today(), n: 1, a: 0 };
      this.host.toast(OKAZ_TEKSTY.pokonany, 4200);
      this.scene.time.delayedCall(4000, () => this.schowaj(t));
      return true;
    }
    return false;
  }

  /** Start tropu w zasięgu AKCJI. */
  cele(px: number, py: number): InteractionTarget[] {
    const out: InteractionTarget[] = [];
    for (const t of this.tropy.values()) {
      if (!t.l || t.stan !== 'czeka' || !t.obrazy.length) continue;
      if (Math.hypot(t.start.x - px, t.start.y - py) > 40) continue;
      out.push({ id: 'okaz:' + t.id, x: t.start.x, y: t.start.y, kind: 'use', label: OKAZ_TEKSTY.nazwa, krotko: OKAZ_TEKSTY.akcja, range: 28, run: () => this.wybor(t) });
    }
    return out;
  }

  private wybor(t: Trop) {
    if (this.dzisPokonany(t)) { this.host.toast(OKAZ_TEKSTY.dzisJuz, 3000); return; }
    const nazwa = (ENEMY_KINDS[t.kind]?.name ?? t.kind).toLowerCase();
    this.host.dialog(OKAZ_TEKSTY.tytul, OKAZ_TEKSTY.pytanie(nazwa), [OKAZ_TEKSTY.idz, OKAZ_TEKSTY.zostan], (i) => {
      if (i !== 0) return;
      t.stan = 'idzie';
      t.krok = 0;
      this.zapisz(t);
      this.pokazDroge(t);
      this.host.prowadz({ ...t.slady[0], nazwa: OKAZ_TEKSTY.cel });
    });
  }

  /** Dla testów: wszystkie zaplanowane tropy. */
  get lista() { return [...this.tropy.values()].filter((t) => t.l); }

  destroy() {
    for (const t of this.tropy.values()) if (t.l) this.schowaj(t);
    this.tropy.clear();
  }
}

