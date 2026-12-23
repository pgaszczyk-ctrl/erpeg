import { imieWDialogu } from '../content/imiona';
import { inneExp } from '../balans/pamiec';
import { live } from '../walka/live';
import { skroty } from '../skroty';
// „Nabór do straży” – the start tutorial v2 for new characters (design docs/EXP-LORE_samouczek.md, commit 585580a;
// owner 6 Dec 2026, TEST first). One class owns the whole story: places (src/nabor/miejsca.ts), the people standing
// there, the training square (dummy, trainer, recruits), the post's decision and the bow path. Numbers in
// content/nabor.ts, state in session.story.nabor (src/nabor/stan.ts). The old first duty (PrologRekruta) stays
// switched off; an older character may start this one at any police door.
import Phaser from 'phaser';
import type { InteractionTarget } from '../interaction';
import { session } from '../quests';
import { gear, item, addItem, takeItem, meleeDamage, skillLevel, cooldown, addPotion, zablokujPrzedmioty } from '../inventory';
import { MAKS_POZIOM } from '../content/przedmioty';
import { STRZALY } from '../content/zuzycie';
import { STWORY_AI } from '../content/lowiska';
import { NABOR } from '../content/nabor';
import { PX_PER_M, type CityMap, type Place } from '../map/CityMap';
import { loadingMapVisible } from '../ui/loadingMap';
import { tx } from '../i18n';
import { TEX, artScale } from '../art';
import { serverNow } from '../journey';
import { surfaceBindingMatches } from '../map/worldRules';
import { przerwijNabor, doWznowienia, wznowNabor, NABOR_ID, naborWlaczony, nowyNabor, przejdz, razem, dokumentGotowy, lukCwiczenieZaliczone, mozeZaczac, type NaborState, type EtapNaboru, type MiejsceNaboru } from '../nabor/stan';
import { planNaboru, planPosterunku, planPlacu, prosto, wolne } from '../nabor/miejsca';
import { PROLOG_ID } from '../prolog/state';
import type { DialogRequest, QuestInfo } from './GameScene';
import { PLAYER, type Player } from '../objects/Player';
import type { Slime, Trafienie } from '../objects/Slime';
import type { LochyWejscia } from './Lochy';
import { piszWTekscie, ZNAK_ZADANIA } from '../ui/pisanie';
import { dodajSiedlisko } from '../siedliska/rejestr';
import type { Siedlisko } from '../siedliska/typy';

const M = PX_PER_M;
/** The mission id the C dungeon's chest is recorded under (GameScene's mission-dungeon path). */
export const NABOR_KRYPTA = 'nabor.c';

type Pt = { x: number; y: number };
type Aktor = Slime & { cwiczebny?: boolean; peaceful?: boolean; kukla?: boolean };

export interface NaborHost {
  scene: Phaser.Scene;
  city: CityMap;
  player: Player;
  mapName: string;
  lochy: () => LochyWejscia | undefined;
  dialog: (d: DialogRequest) => void;
  toast: (s: string, ms?: number) => void;
  hud: () => void;
  refresh: () => void;
  ready: () => boolean;
  save: () => Promise<unknown>;
  spawn: (x: number, y: number) => Slime;
  usun: (s: Slime) => void;
  shotRange: () => number;
  /** A real blow on the hero (a normal enemy blow × `mnoznik`, armour and difficulty applied); true = it landed. */
  zran: (od: { x: number; y: number }, mnoznik: number) => boolean;
  /** The C dungeon's chest was opened (GameScene's mission dungeon path records it). */
  kryptaOtwarta: () => boolean;
}

// ------------------------------------------------------------------------------------------------ looks

/** Guard uniforms for the code-drawn chibis (chibi/LudzieChibi + StworyChibi honour sprite data `chibiLudz`/`chibiStwor`). */
const MUNDUR = { mundur: '#34466a', spodnie: '#26262e' };
const STROJE: Record<string, Record<string, unknown>> = {
  dowodca: { styl: 'A', kolory: { skora: '#e2ad85', wlosy: '#5a4636', ...MUNDUR, czapka: '#26304a', plaszcz: '#7a2a22' }, fryz: 'krotkie', plaszcz: 1, naramiennik: 1, eq: { helm: { typ: 'helm', ksztalt: 'kaszkiet', kolor: '#26304a', zdobienie: '#d0a548' } } },
  urzednik: { styl: 'A', kolory: { skora: '#e8b48e', wlosy: '#c8c4bc', ...MUNDUR }, fryz: 'krotkie', mankiet: 1 },
  trener: { styl: 'A', kolory: { skora: '#c68b62', wlosy: '#2a2020', ...MUNDUR }, fryz: 'jez', podwiniete: 1, pas: 1, bron: 'miecz', tarcza: 1 },
  rekrut_m: { styl: 'A', kolory: { skora: '#e8b48e', wlosy: '#7a4a2a', ...MUNDUR }, fryz: 'krotkie', podwiniete: 1, pas: 1, bron: 'miecz' },
  kamil: { styl: 'A', kolory: { skora: '#c5885c', wlosy: '#28212a', ...MUNDUR }, fryz: 'jez', naramiennik: 1, bron: 'miecz' },
  rafal: { styl: 'A', kolory: { skora: '#f1bf97', wlosy: '#e1ab52', ...MUNDUR }, fryz: 'krotkie', mankiet: 1, bron: 'miecz' },
  rekrut_k: { styl: 'A', plec: 'k', kolory: { skora: '#f1c7a5', wlosy: '#2a2226', ...MUNDUR }, fryz: 'kucyk', podwiniete: 1, pas: 1, bron: 'miecz' },
};
const H_DOROSLY = 24;

/** A code-drawn training dummy (fallback picture; the training stations' artist dummy when it is loaded). */
function teksturaKukly(scene: Phaser.Scene) {
  if (scene.textures.exists(TEX.dummy)) return TEX.dummy;
  const key = 'nabor-kukla';
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x1e1a24, 1).fillRect(6, 3, 6, 19).fillRect(2, 7, 14, 4);
  g.fillStyle(0xc89a5a, 1).fillRect(7, 4, 4, 17).fillRect(3, 8, 12, 2);
  g.fillStyle(0xe8d0a0, 1).fillCircle(9, 4, 3);
  g.generateTexture(key, 18, 24);
  g.destroy();
  return key;
}

// ------------------------------------------------------------------------------------------------ sparring partner

type Tryb = 'sparing' | 'tarcza' | 'obrona';
/** One partner on the square: its own brain (telegraphed swing / dodging with a shield / walking at the hero). */
class Partner {
  stan: 'idzie' | 'zapowiedz' | 'odpoczynek' | 'koniec' = 'idzie';
  private until = 0;
  private kat = 0;
  private gfx: Phaser.GameObjects.Graphics;
  trafienia = 0;
  odpadl = false;
  pauzaDo = 0;
  readonly maxHp: number;
  private pas?: { c: Pt; n: Pt; r?: number; faza: number; skok: number; kier: number; t0: number };
  constructor(private n: NaborStrazy, readonly s: Aktor, readonly tryb: Tryb, private o: { hp: number; prog?: number; cios: number; odstepMs: number; predkosc: number; zasieg: number; pas?: { c: Pt; n: Pt; r?: number } }, onProg?: () => void) {
    this.maxHp = o.hp;
    s.hp = o.hp;
    if (o.prog !== undefined) s.prog = { hp: o.prog, fn: () => { this.stan = 'koniec'; s.vel.set(0, 0); this.gfx.clear(); n.h.scene.time.delayedCall(0, () => onProg?.()); } };
    if (o.pas) this.pas = { ...o.pas, faza: Math.atan2(s.y - o.pas.c.y, s.x - o.pas.c.x), skok: 0, kier: 1, t0: 0 };
    s.brain = (now) => this.mysl(now);
    this.gfx = n.h.scene.add.graphics().setDepth(1_000_000);
  }
  destroy() { this.gfx.destroy(); }
  private idz(x: number, y: number, v = this.o.predkosc) {
    const d = new Phaser.Math.Vector2(x - this.s.x, y - this.s.y);
    if (d.lengthSq() < 1) return void this.s.vel.set(0, 0);
    d.normalize().scale(v);
    this.s.vel.set(d.x, d.y);
  }
  private mysl(now: number) {
    const s = this.s, p = this.n.h.player;
    if (this.stan === 'koniec' || this.odpadl || now < this.pauzaDo) { s.vel.set(0, 0); this.gfx.clear(); return; }
    if (this.tryb === 'tarcza') {
      // Runs round the square (owner, 7 Dec 2026: „trener musi biegać dookoła areny”), now and then turning back.
      const P = this.pas!, R = P.r ?? 6 * M;
      const dt = P.t0 ? Math.min(0.1, (now - P.t0) / 1000) : 0;
      P.t0 = now;
      if (now > P.skok) { if (P.skok && Math.random() < 0.45) P.kier = -P.kier; P.skok = now + 1800 + Math.random() * 2200; }
      P.faza += (P.kier * this.o.predkosc * dt) / R;
      this.idz(P.c.x + Math.cos(P.faza) * R, P.c.y + Math.sin(P.faza) * R, this.o.predkosc * 1.6);
      this.gfx.clear();
      this.gfx.lineStyle(1, 0xf4d27a, 0.35);
      this.gfx.strokeEllipse(P.c.x, P.c.y + 6, R * 2, R * 2);
      return;
    }
    if (this.tryb === 'obrona') { this.idz(p.x, p.y); return; }
    const dist = Math.hypot(p.x - s.x, p.y - s.y);
    switch (this.stan) {
      case 'idzie':
        if (dist > this.o.zasieg * 0.8 + s.size) return this.idz(p.x, p.y);
        this.stan = 'zapowiedz';
        this.kat = Math.atan2(p.y - s.y, p.x - s.x);
        this.until = now + 800;
        s.vel.set(0, 0);
        return;
      case 'zapowiedz': {
        s.vel.set(0, 0);
        // No red cone any more (owner, 7 Dec 2026: „usuń czerwony widok ataku”) – the pause before the blow stays.
        const dl = this.o.zasieg + s.size;
        if (now < this.until) return;
        const d = Math.hypot(p.x - s.x, p.y - s.y), ka = Math.atan2(p.y - s.y, p.x - s.x);
        if (d <= dl + 4 && (d < s.size + 3 || Math.abs(Phaser.Math.Angle.Wrap(ka - this.kat)) <= 0.92)) this.n.ranaCwiczebna(this.o.cios, s);
        this.stan = 'odpoczynek';
        this.until = now + this.o.odstepMs;
        return;
      }
      case 'odpoczynek':
        // Steps a little aside while resting, so the hero can practise moving off the line of attack.
        if (dist < this.o.zasieg * 0.6 + s.size) this.idz(s.x * 2 - p.x, s.y * 2 - p.y, this.o.predkosc * 0.5);
        else s.vel.set(0, 0);
        if (now >= this.until) this.stan = 'idzie';
    }
  }
}

// ------------------------------------------------------------------------------------------------ the story

export class NaborStrazy {
  private obiekty: Phaser.GameObjects.GameObject[] = [];
  private podpisy: Phaser.GameObjects.Text[] = [];
  private narysowane = '';
  private planuje = false;
  private planNieudany = false;
  private zniszczony = false;
  zajety = false;
  private kukla?: Aktor;
  private partnerzy: Partner[] = [];
  private runda: null | { tryb: 'sparing' | 'dwojka' | 'tarcza' | 'obrona'; pula: number } = null;
  private odliczanie = 0;
  private katObrony = 0;
  get trening() {
    return !!this.runda || (this.s?.status === 'aktywny' && this.tutaj &&
      (this.s.etap === 'kukla' || this.s.etap.startsWith('luk_')) && this.blisko(this.plac, NABOR.placWyjscieM * M));
  }
  private licznik?: HTMLDivElement;
  private wskazowkaMocny = false;
  private ostatniEtap = '';
  private powitany = false;
  private sluchacz = (t: Trafienie) => this.trafienie(t);
  private para?: { c: Pt; a: { sp: Phaser.GameObjects.Sprite; t: Phaser.GameObjects.Text }; b: { sp: Phaser.GameObjects.Sprite; t: Phaser.GameObjects.Text }; kat: number; kier: number; dist: number; wymiana: number; nast: number; kto: number; iskra?: boolean };
  private ostatniCzas = 0;
  constructor(readonly h: NaborHost) {
    h.scene.events.on('trafienie', this.sluchacz);
  }

  get s(): NaborState | undefined { return session.story.nabor; }
  private get tutaj() { const s = this.s; return !!s?.mapa && !this.h.city.loch && surfaceBindingMatches(s.mapa, this.h.city.id, Object.values(s.miejsca)); }
  private punkt(k: MiejsceNaboru): Pt | null { const a = this.s?.miejsca[k]; return a ? this.h.city.fromLatLon(a.lat, a.lon) : null; }
  private get plac() { return this.punkt('plac'); }
  private blisko(p: Pt | null, r = 14 * M) { return !!p && Math.hypot(p.x - this.h.player.x, p.y - this.h.player.y) < r; }
  private get dotyk() { return matchMedia('(pointer: coarse)').matches; }
  /** Bow training uses practice arrows (no ammo spent) and no Salwa: every recruit needs two clean shots. */
  get cwiczebne() { const s = this.s; return !!s && s.status === 'aktywny' && s.etap.startsWith('luk_') && this.tutaj && this.blisko(this.plac, NABOR.placWyjscieM * M); }
  /** Something of ours runs now (the start tutorial and quiet saves wait). */
  get trwa() { return !!this.s && (this.s.status === 'oferta' || this.s.status === 'aktywny'); }

  // Where everyone stands on the square (relative to its middle).
  private miejsceNa(dx: number, dy: number): Pt {
    const c = this.plac!;
    const p = { x: c.x + dx * M, y: c.y + dy * M };
    if (wolne(this.h.city, p.x, p.y) && prosto(this.h.city, c, p)) return p;
    for (const f of [0.75, 0.5, 0.3]) {
      const q = { x: c.x + dx * M * f, y: c.y + dy * M * f };
      if (wolne(this.h.city, q.x, q.y) && prosto(this.h.city, c, q)) return q;
    }
    return c;
  }
  /** The trainer waits outside the fence, beside the way in (owner, 7 Dec 2026: „wysuń trenera poza arenę”). */
  private get trenerMiejsce(): Pt {
    const c = this.plac!, u = this.urzednikMiejsce;
    const wejscie = u ? Math.atan2(u.y - c.y, u.x - c.x) : Math.PI / 2;
    for (const r of [NABOR.placOgrodzenieM + 3, NABOR.placOgrodzenieM + 5, NABOR.placOgrodzenieM + 1.5])
      for (const da of [0.5, -0.5, 0.8, -0.8, 0.25, -0.25, 1.2, -1.2]) {
        const p = { x: c.x + Math.cos(wejscie + da) * r * M, y: c.y + Math.sin(wejscie + da) * r * M };
        if (wolne(this.h.city, p.x, p.y)) return p;
      }
    return this.miejsceNa(-7, 3);
  }
  /** Where the trainer fights the hero (inside the ring). */
  private get trenerArena() { return this.miejsceNa(-7, 3); }
  private get kuklaMiejsce() { return this.plac!; }
  private get urzednikMiejsce() { return this.punkt('posterunek'); }
  private get dowodcaMiejsce() { return this.punkt('nabor'); }

  // ---------------------------------------------------------------- saving

  /** Pause, change, save; a failed save waits for a retry (the change stays in memory, never given twice). */
  private async zmien(f: () => void, potem?: () => void) {
    if (this.zajety || this.zniszczony) return;
    this.zajety = true;
    f();
    zablokujPrzedmioty(this.s?.status === 'aktywny' ? this.s.pozyczone : []);
    this.h.refresh(); this.h.hud();
    this.narysowane = '';
    const zapisz = async () => {
      try {
        await this.h.save();
        if (this.zniszczony) return;
        this.zajety = false;
        potem?.();
      } catch {
        if (this.zniszczony) return;
        this.dlg({ title: tx('Zapis', 'Save'), text: tx('Nie udało się potwierdzić zapisu. Postęp i przedmioty czekają tutaj. Spróbuj ponownie.', 'The save could not be confirmed. Your progress and items are held here. Please retry.'),
          buttons: [tx('Ponów zapis', 'Retry save')], onChoose: () => void zapisz() });
      }
    };
    await zapisz();
  }
  private cichoZapisz() { void this.h.save().catch(() => {}); }

  /** Gives an item; a full backpack keeps it waiting (picked up at the next talk with a guard). */
  private daj(id: string, pozyczony = false) {
    const s = this.s!;
    if (pozyczony) s.pozyczone.push(id);
    if (addItem(id) === false) s.oczekujace.push(id);
  }
  private odbierzZalegle(): boolean {
    const s = this.s!;
    if (!s.oczekujace.length) return false;
    const zostaje: string[] = [];
    for (const id of s.oczekujace) if (addItem(id) === false) zostaje.push(id);
    const ile = s.oczekujace.length - zostaje.length;
    s.oczekujace = zostaje;
    if (ile) this.h.toast(tx(`🎒 Odebrano ${ile} przedmiot(y) czekające na ciebie.`, `🎒 Picked up ${ile} item(s) kept for you.`), 4000);
    if (zostaje.length) this.h.toast(tx('Plecak pełny – reszta zaczeka u straży.', 'Backpack full – the rest will wait with the guard.'), 4000);
    return true;
  }

  // ---------------------------------------------------------------- planning

  private async planuj() {
    const s = this.s;
    if (!s || this.planuje || this.zniszczony) return;
    this.planuje = true;
    this.planNieudany = false;
    const sc = this.h.scene;
    sc.scene.pause();
    try {
      const hero = { x: this.h.player.x, y: this.h.player.y };
      const R = 1900 * M;
      await this.h.city.ensure(hero.x, hero.y, R);
      for (let i = 0; i < 60 && !this.h.city.ready({ x0: hero.x - 600 * M, y0: hero.y - 600 * M, x1: hero.x + 600 * M, y1: hero.y + 600 * M }); i++) await new Promise((r) => setTimeout(r, 250));
      if (this.zniszczony) return;
      const ll = (p: Pt) => this.h.city.toLatLon(p.x, p.y);
      const t0 = performance.now();
      const n = planNaboru(this.h.city, hero);
      const t1 = performance.now();
      const post = planPosterunku(this.h.city, n.p);
      const t2 = performance.now();
      const plac = planPlacu(this.h.city, post.urzednik);
      (window as unknown as { __naborCzasy?: number[] }).__naborCzasy = [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round);
      await this.zmien(() => {
        s.mapa = this.h.city.id;
        s.miasto = this.h.mapName;
        s.miejsca.nabor = { ...ll(n.p), nazwa: tx('Punkt naboru', 'Recruitment point'), zastepczy: n.zastepczy };
        s.miejsca.posterunek = { ...ll(post.urzednik), nazwa: post.place?.name ?? tx('Posterunek polowy', 'Field post'), zastepczy: post.zastepczy, placeId: post.place?.id };
        s.miejsca.plac = { ...ll(plac.p), nazwa: tx('Plac ćwiczeń', 'Training square'), zastepczy: plac.zastepczy };
        session.missions[NABOR_ID] = 'active';
      });
      sc.scene.resume();
    } catch (e) {
      console.warn('Nabór: plan', e);
      this.planNieudany = true;
      sc.scene.resume();
      this.dlg({ title: tx('Nabór do straży', 'Guard recruitment'), text: tx('Nie udało się przygotować miejsc naboru. Spróbuj ponownie, gdy mapa się doczyta.', 'The recruitment places could not be prepared. Retry once the map has loaded.'),
        buttons: [tx('Spróbuj ponownie', 'Retry')], onChoose: () => { this.planNieudany = false; } });
    } finally { this.planuje = false; }
  }

  /** An older character joins at a police door: that post is the post, the square is planned from it. */
  private async zacznijNaPosterunku(p: Place) {
    const s = this.s ?? (session.story.nabor = nowyNabor());
    const u = p.door;
    await this.h.city.ensure(u.x, u.y, 700 * M);
    const plac = planPlacu(this.h.city, u);
    const ll = (q: Pt) => this.h.city.toLatLon(q.x, q.y);
    await this.zmien(() => {
      s.status = 'aktywny';
      s.zPosterunku = true;
      s.mapa = this.h.city.id;
      s.miasto = this.h.mapName;
      s.miejsca.posterunek = { ...ll(u), nazwa: p.name, zastepczy: false, placeId: p.id };
      s.miejsca.plac = { ...ll(plac.p), nazwa: tx('Plac ćwiczeń', 'Training square'), zastepczy: plac.zastepczy };
      session.missions[NABOR_ID] = 'active';
      this.wydajZestaw();
      s.etap = 'trener';
    }, () => this.pokazZestaw());
  }

  // ---------------------------------------------------------------- frame

  resetAttack() {
    for (const p of this.partnerzy) if (p.stan === 'zapowiedz') p.stan = 'idzie';
  }

  update(now: number, protectedStart = false) {
    const s = this.s;
    if (!s || this.zniszczony) return;
    zablokujPrzedmioty(s.status === 'aktywny' ? s.pozyczone : []);
    if (this.zajety) return;
    if (s.status !== 'oferta' && s.status !== 'odmowa' && s.status !== 'rezygnacja' && s.status !== 'aktywny') { if (this.narysowane !== s.status) { this.wyczysc(); this.narysowane = s.status; } return; }
    if (!s.mapa) {
      if (!this.planuje && !this.planNieudany && this.h.ready() && !loadingMapVisible() && !this.h.city.loch) void this.planuj();
      return;
    }
    if (s.etap === 'c_krypta' && this.h.kryptaOtwarta()) { this.lukZeSkrzyni(); }
    if (!this.tutaj) { if (this.narysowane) this.wyczysc(); this.narysowane = ''; this.pokazLicznik(null); return; }
    const klucz = `${s.status}:${s.etap}:${!!this.runda}:${s.oczekujace.length}`;
    if (klucz !== this.narysowane) { this.wyczysc(); this.narysowane = klucz; this.rysuj(); }
    if (s.etap === 'c_krypta') this.wejscieKrypty();
    { const dt = Math.min(0.1, Math.max(0, (now - (this.ostatniCzas || now)) / 1000)); this.ostatniCzas = now; this.animujPare(now, dt); }
    if (!this.powitany && s.status === 'oferta' && this.h.ready() && !loadingMapVisible()) {
      this.powitany = true;
      this.h.scene.time.delayedCall(1800, () => {
        if (this.s?.status === 'oferta' && !this.zniszczony) this.h.toast(tx('👋 Ktoś cię woła! Podejdź do dowódcy naboru (złota strzałka) i porozmawiaj.', '👋 Someone is calling you! Walk to the recruitment commander (gold arrow) and talk.'), 6500);
      });
    }
    if (s.etap !== this.ostatniEtap) {
      const bylo = this.ostatniEtap;
      this.ostatniEtap = s.etap;
      const g = bylo ? this.goal() : null;
      if (g && s.status === 'aktywny') this.h.toast(`📜 ${tx('Nowy cel', 'New goal')}: ${g.text}`, 6000);
    }
    // The bow equipment step passes as soon as the kit is on (whoever put it on, however).
    if (s.etap === 'luk_sprzet' && this.lukZalozony()) void this.zmien(() => przejdz(s, 'luk_sprzet', 'luk_kukla'), () => this.h.toast(this.wskazowkaLuku(), 6500));
    if (s.etap === 'luk_cwicz' && lukCwiczenieZaliczone(s.lukBaza, skillLevel('luk'), MAKS_POZIOM, s.tarczaExtra, NABOR.tarczaZaPoziom) && !s.nagrody.includes('luk_cwicz_gotowe')) {
      s.nagrody.push('luk_cwicz_gotowe');
      this.h.toast(tx('🏹 Łuk idzie ci coraz lepiej. Wróć do trenera.', '🏹 Your bow is getting better. Go back to the trainer.'), 5000);
      this.cichoZapisz();
    }
    if (this.runda && !protectedStart) this.krokRundy(now);
    this.pokazLicznik(this.tekstLicznika());
  }

  private lukZalozony() {
    const b = item(gear.equip.bron);
    return b?.rodzaj === 'luk' && !!gear.equip.dystans?.startsWith('kolczan');
  }

  // ---------------------------------------------------------------- people and things

  /** Tadeusz and Julka sparring each other on the square (pure show: no collision, no damage). */
  private paraSparingowa() {
    const c = this.miejsceNa(10, -8);
    const a = this.osoba({ x: c.x - 2 * M, y: c.y }, 'Tadeusz', 'rekrut_m');
    const b = this.osoba({ x: c.x + 2 * M, y: c.y }, 'Julka', 'rekrut_k');
    this.para = { c, a, b, kat: 0, kier: 1, dist: 4 * M, wymiana: 0, nast: this.h.scene.time.now + 1200, kto: 0 };
  }
  private animujPare(now: number, dt: number) {
    const P = this.para;
    if (!P || !P.a.sp.active || !P.b.sp.active) return;
    // They circle a little, mostly side by side, so their name plates don't stack.
    if (Math.random() < dt * 0.15 || Math.abs(P.kat) > 0.6) P.kier = -Math.sign(P.kat || P.kier) || 1;
    P.kat += P.kier * dt * 0.35;
    // An exchange: wind up, lunge, strike, step back.
    let wypad = 0;
    if (!P.wymiana && now >= P.nast) { P.wymiana = now; P.kto = Math.random() < 0.5 ? 0 : 1; }
    const atak = P.kto ? P.b : P.a, obr = P.kto ? P.a : P.b;
    if (P.wymiana) {
      const t = now - P.wymiana;
      if (t < 260) atak.sp.setData('chibiPoza', { typ: 'zamach', a: -0.9 });
      else if (t < 520) { atak.sp.setData('chibiPoza', { typ: 'zamach', a: 1.5 }); wypad = Math.sin(((t - 260) / 260) * Math.PI) * 1.3 * M; }
      else { atak.sp.setData('chibiPoza', undefined); }
      if (t >= 380 && !P.iskra) { P.iskra = true; this.iskraPary(atak.sp, obr.sp); }
      if (t > 700) { P.wymiana = 0; P.iskra = false; P.nast = now + 1300 + Math.random() * 1700; }
    }
    const zbliz = 0.6 * M * Math.sin(now / 900);
    const r = (P.dist - zbliz) / 2, ux = Math.cos(P.kat), uy = Math.sin(P.kat) * 0.8;
    const ra = P.kto ? r + (P.wymiana ? 0.3 * wypad : 0) : r - wypad, rb = P.kto ? r - wypad : r + (P.wymiana ? 0.3 * wypad : 0);
    const ustaw = (o: { sp: Phaser.GameObjects.Sprite; t: Phaser.GameObjects.Text }, x: number, y: number, cel: Phaser.GameObjects.Sprite) => {
      o.sp.setPosition(x, y).setDepth(y);
      o.sp.setData('chibiPatrz', { x: cel.x, y: cel.y });
      o.t.setPosition(x, y - (o === P.b ? 24 : 17)).setDepth(y + 100);
    };
    ustaw(P.a, P.c.x - ux * ra, P.c.y - uy * ra, P.b.sp);
    ustaw(P.b, P.c.x + ux * rb, P.c.y + uy * rb, P.a.sp);
  }
  private iskraPary(a: Phaser.GameObjects.Sprite, b: Phaser.GameObjects.Sprite) {
    const sc = this.h.scene, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 - 7;
    const g = sc.add.graphics().setDepth(Math.max(a.y, b.y) + 1);
    g.fillStyle(0xfff2c0, 1);
    for (let i = 0; i < 5; i++) { const k = Math.random() * Math.PI * 2, d = 1 + Math.random() * 2.5; g.fillRect(x + Math.cos(k) * d, y + Math.sin(k) * d, 1, 1); }
    g.fillStyle(0xffffff, 1); g.fillRect(x - 0.5, y - 0.5, 1.5, 1.5);
    sc.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
  }

  private osoba(at: Pt, nazwa: string, stroj: string, wolanie?: string) {
    const sc = this.h.scene;
    const sp = sc.add.sprite(at.x, at.y, TEX.hero, 'down-0').setDepth(at.y).setTint(0x8899cc);
    sp.setData('chibiLudz', { o: STROJE[stroj], H: H_DOROSLY });
    this.obiekty.push(sp);
    const t = sc.add.text(at.x, at.y - 17, nazwa, { fontFamily: 'Jersey Exp, sans-serif', fontSize: '6px', resolution: 4, color: '#fff2d0', backgroundColor: '#241d29', padding: { x: 2, y: 1 } }).setOrigin(0.5, 1).setDepth(at.y + 100);
    this.obiekty.push(t);
    if (live() && !stroj.startsWith('rekrut_')) t.setVisible(false);
    else this.podpisy.push(t);
    if (wolanie) {
      const w = sc.add.text(at.x, at.y - 27, wolanie, { fontFamily: 'Jersey Exp, sans-serif', fontSize: '7px', resolution: 4, color: '#241d29', backgroundColor: '#fff2d0', padding: { x: 3, y: 2 } }).setOrigin(0.5, 1).setDepth(at.y + 101);
      piszWTekscie(w, wolanie);
      sc.tweens.add({ targets: w, y: at.y - 30, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.obiekty.push(w);
    }
    return { sp, t };
  }
  private namiot(at: Pt) {
    const sc = this.h.scene;
    if (!sc.textures.exists(TEX.tent)) return;
    const n = sc.add.image(at.x + 9, at.y - 2, TEX.tent).setOrigin(0.5, 1).setScale(0.5).setDepth(at.y - 3);
    this.obiekty.push(n);
  }
  private wyczysc() {
    this.para = undefined;
    for (const o of this.obiekty) o.destroy();
    this.obiekty = [];
    this.podpisy = [];
    if (!this.runda) this.zabierzAktorow();
  }
  private zabierzAktorow() {
    for (const p of this.partnerzy) { p.destroy(); if (p.s.active) this.h.usun(p.s); }
    this.partnerzy = [];
    if (this.kukla?.active) this.h.usun(this.kukla);
    this.kukla = undefined;
  }

  private rysuj() {
    const s = this.s!, e = s.etap;
    const naborNazwa = tx('Dowódca naboru', 'Recruitment commander');
    if ((s.status === 'oferta' || s.status === 'odmowa') && this.dowodcaMiejsce) {
      const d = this.dowodcaMiejsce;
      this.osoba(d, (s.status === 'oferta' ? '! ' : '') + naborNazwa, 'dowodca', s.status === 'oferta' ? tx('Hej, ty! Chodź no tu!', 'Hey, you! Over here!') : undefined);
      // A few steps apart, not shoulder to shoulder (owner, 7 Dec 2026).
      this.osoba(this.obok(d, 20, -9), 'Tadeusz', 'rekrut_m');
      this.osoba(this.obok(d, -18, 7), 'Julka', 'rekrut_k');
      return;
    }
    if (s.status === 'rezygnacja') {
      const u = this.wznowienie;
      if (u) this.osoba(u, tx('Wznów nabór', 'Resume training'), 'urzednik');
      return;
    }
    if (s.status !== 'aktywny') return;
    // The commander stays at his spot after the offer is taken (owner, 7 Dec 2026: he used to vanish at once).
    if (this.dowodcaMiejsce) this.osoba(this.dowodcaMiejsce, naborNazwa, 'dowodca');
    const u = this.urzednikMiejsce;
    if (u) {
      const czeka = ['dostawa', 'decyzja', 'c_luk', 'luk_dokument'].includes(e);
      this.osoba(u, (czeka ? '! ' : '') + tx('Urzędnik straży', 'Guard clerk'), 'urzednik');
      if (s.miejsca.posterunek?.zastepczy) this.namiot(u);
    }
    if (!this.plac) return;
    this.ustawPlac();
    const naPlacu = !['dostawa'].includes(e);
    if (!naPlacu) return;
    // The trainer stands by the dummy unless he is fighting (then he is a sparring partner).
    const walczy = this.runda && (this.runda.tryb === 'sparing' || this.runda.tryb === 'tarcza');
    const trenerCzeka = ['trener', 'kukla', 'sparing', 'dwojka', 'dokument', 'b_krzepa', 'luk_sprzet', 'luk_tarcza', 'luk_cwicz', 'luk_obrona'].includes(e);
    if (!walczy) this.osoba(this.trenerMiejsce, (trenerCzeka && !this.runda ? '! ' : '') + tx('Trener', 'Trainer'), 'trener');
    // Tadeusz and Julka spar each other from the start, away from the dummy (owner, 7 Dec 2026),
    // unless they are the hero's opponents right now.
    if (!this.runda || (this.runda.tryb !== 'obrona' && this.runda.tryb !== 'dwojka')) this.paraSparingowa();
    if (!this.kukla?.active && this.runda?.tryb !== 'tarcza' && this.runda?.tryb !== 'obrona') this.postawKukle();
  }
  /**
   * The training square looks like one (owner, 7 Dec 2026: „NPC w krzakach, nie widać co się dzieje… narysuj arenę
   * treningową, słupki, linki”): trampled earth with no trees or tall grass (registered like a camp's ground, so the
   * map is repainted under it) and a ring of wooden posts with sagging ropes, open towards the guard post.
   */
  private ustawPlac() {
    const c = this.plac!, sc = this.h.scene;
    const R = NABOR.placOgrodzenieM * M;
    const id = `nabor-plac:${Math.round(c.x)}:${Math.round(c.y)}`;
    if (!this.h.city.siedliska.some((q) => q.id === id)) {
      const obrys: number[] = [];
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; obrys.push(c.x + Math.cos(a) * (R + 2 * M), c.y + Math.sin(a) * (R + 2 * M)); }
      const sd: Siedlisko = {
        id, typ: 'oboz', plac: true, wersja: 1, seed: 1, rozmiar: 'czujka', x: c.x, y: c.y, obrys,
        ramka: { x0: c.x - R - 4 * M, y0: c.y - R - 4 * M, x1: c.x + R + 4 * M, y1: c.y + R + 4 * M },
        bramy: [], pale: [], sciany: [], namioty: [], ognisko: { x: c.x, y: c.y }, ogniska: [], wieze: [], rekwizyty: [], sciezki: [], spawny: [],
        stwory: { czlonkowie: [], berserk: [], moc: 1, szef: 'bandyta', obstawa: 'bandyta', ileObstawy: 0 }, jaskinia: null, trudnosc: 0,
      };
      dodajSiedlisko(this.h.city, sd);
    }
    if (!sc.textures.exists('nabor-slupek')) {
      const cv = document.createElement('canvas');
      cv.width = 6; cv.height = 16;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#1e1a24'; g.fillRect(0, 1, 6, 15);
      g.fillStyle = '#8a5a32'; g.fillRect(1, 2, 4, 13);
      g.fillStyle = '#b07a46'; g.fillRect(1, 2, 2, 13);
      g.fillStyle = '#c99a5e'; g.fillRect(1, 2, 4, 2);
      g.fillStyle = '#5e3a20'; g.fillRect(1, 7, 4, 1);
      sc.textures.addCanvas('nabor-slupek', cv)?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    // The way in faces the guard post (else south).
    const u = this.urzednikMiejsce;
    const wejscie = u ? Math.atan2(u.y - c.y, u.x - c.x) : Math.PI / 2;
    const N = 22, wys = 5.5;
    const pts: (Pt | null)[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const d = Math.abs(Math.atan2(Math.sin(a - wejscie), Math.cos(a - wejscie)));
      const p = { x: c.x + Math.cos(a) * R, y: c.y + Math.sin(a) * R * 0.92 };
      pts.push(d < 0.3 || !wolne(this.h.city, p.x, p.y) ? null : p);
    }
    for (const p of pts) {
      if (!p) continue;
      const sl = sc.add.image(p.x, p.y, 'nabor-slupek').setOrigin(0.5, 1).setScale(0.5).setDepth(p.y);
      const cien = sc.add.ellipse(p.x + 1.5, p.y, 4, 1.6, 0x1e1a24, 0.35).setDepth(-1e7 + 1);
      this.obiekty.push(sl, cien);
    }
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[(i + 1) % N];
      if (!a || !b) continue;
      const g = sc.add.graphics().setDepth(Math.max(a.y, b.y) - 0.5);
      for (const [h, kol] of [[wys, 0xd8c08a], [wys - 2.5, 0xc4a870]] as const) {
        g.lineStyle(0.6, kol, 1);
        g.beginPath();
        for (let k = 0; k <= 8; k++) {
          const t = k / 8, sag = Math.sin(t * Math.PI) * 1.2;
          const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t - h + sag;
          if (k) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.strokePath();
      }
      this.obiekty.push(g);
    }
  }
  private obok(p: Pt, dx: number, dy: number): Pt {
    for (const [fx, fy] of [[1, 1], [0.7, 0.7], [1, -1], [-1, 1], [0.5, 0.5]]) {
      const q = { x: p.x + dx * fx, y: p.y + dy * fy };
      if (wolne(this.h.city, q.x, q.y) && prosto(this.h.city, p, q)) return q;
    }
    return p;
  }

  /** The dummy: a Slime that never moves or dies, so the ordinary aim, hit and bow code treat it as a target. */
  private postawKukle() {
    const at = this.kuklaMiejsce;
    const k = this.h.spawn(at.x, at.y) as Aktor;
    k.cwiczebny = true;
    k.kukla = true;
    k.ownLook = true;
    k.heavy = true;
    k.roam = 0;
    k.hp = 1e9;
    k.anims.stop();
    const key = teksturaKukly(this.h.scene), art = this.h.scene.textures.get(key).has('0');
    k.setTexture(key, art ? '0' : undefined);
    k.setOrigin(0.5, art ? 1 : 0.92).setScale(artScale(key)).clearTint();
    k.brain = () => k.vel.set(0, 0);
    Object.defineProperty(k, 'nazwaWalki', { get: () => tx('Kukła', 'Dummy') });
    this.kukla = k;
  }

  // ---------------------------------------------------------------- hits

  private trafienie(t: Trafienie) {
    const s = this.s;
    if (!s || s.status !== 'aktywny' || !this.tutaj) return;
    const rodzaj = t.fx.rodzaj;
    const wrecz = rodzaj === 'ostrze' || rodzaj === 'tepe';
    const strzala = rodzaj === 'strzala';
    if (t.cel === this.kukla) {
      if (s.etap === 'kukla' && wrecz && s.kuklaMiecz < NABOR.kuklaMiecz) {
        s.kuklaMiecz++;
        if (s.kuklaMiecz >= NABOR.kuklaMiecz) { this.h.toast(tx('10/10! Wróć do trenera.', '10/10! Go back to the trainer.'), 4000); this.cichoZapisz(); this.narysowane = ''; }
      } else if (s.etap === 'luk_kukla' && strzala && s.kuklaLuk < NABOR.kuklaLuk) {
        s.kuklaLuk++;
        if (s.kuklaLuk >= NABOR.kuklaLuk) void this.zmien(() => przejdz(s, 'luk_kukla', 'luk_tarcza'), () => this.mowTrener(tx('Póki cel stoi w miejscu, dasz sobie radę. A jak z ruchomym? Celuj w moją tarczę – będę robił uniki.', 'While the target stands still, you can manage. What about a moving one? Aim at my shield – I will dodge.'), tx('Zaczynamy', "Let's go"), () => this.startTarcza()));
      } else if (s.etap === 'luk_cwicz' && strzala && s.lukBaza !== undefined && s.lukBaza >= MAKS_POZIOM) {
        s.tarczaExtra++;
      }
      return;
    }
    const p = this.partnerzy.find((q) => q.s === t.cel);
    if (!p || !this.runda) return;
    if (this.runda.tryb === 'tarcza' && strzala) {
      s.tarcza++;
      if (s.tarcza >= NABOR.tarczaLuk) this.h.scene.time.delayedCall(0, () => { if (this.runda?.tryb === 'tarcza') this.koniecTarczy(); });
    } else if (this.runda.tryb === 'obrona' && strzala && !p.odpadl) {
      p.trafienia++;
      p.s.segmentyTreningu = NABOR.obronaTrafien - p.trafienia;
      p.s.vel.set(0, 0);
      if (p.trafienia >= NABOR.obronaTrafien) {
        // Exclude the recruit immediately, even for the next arrow of this frame.
        // Destroy after the hit event returns to Slime.hit.
        p.odpadl = p.s.nietykalny = p.s.peaceful = true;
        p.s.setVisible(false);
      } else p.pauzaDo = this.h.scene.time.now + 500;
    } else if (this.runda.tryb === 'dwojka' && wrecz && !this.wskazowkaMocny) {
      this.wskazowkaMocny = true;
      this.h.toast(this.dotyk ? tx('⚡ Mocny atak: przycisk specjalny obok ATAKU. Zużywa siły – patrz rurkę przy portrecie.', '⚡ Strong attack: the special button next to ATTACK. It uses stamina – see the tube by the portrait.') : tx('⚡ Mocny atak: ' + skroty.moc + '. Zużywa siły – patrz rurkę przy portrecie.', '⚡ Strong attack: ' + skroty.moc + '. It uses stamina – see the tube by the portrait.'), 6500);
    }
  }

  /** A sparring blow on the hero: from the training pool only, never his real life. */
  /**
   * A partner's blow lands (owner, 7 Dec 2026: „nie zadali mi ani ryski – niech biją normalnie, ale walka ma się
   * przerwać jak HP spadnie do połowy”): real damage like any enemy, and the round stops at half the hero's life.
   */
  ranaCwiczebna(ile: number, od: Slime) {
    const r = this.runda;
    if (!r || !this.h.zran(od, ile)) return;
    if (this.h.player.hp > PLAYER.maxHp * NABOR.przerwaPrzyZyciu) return;
    // Never destroy a partner inside its own brain/hit: the end comes on the next tick.
    if (r.tryb === 'sparing') this.h.scene.time.delayedCall(0, () => { if (this.runda?.tryb === 'sparing') this.porazkaSparingu(); });
    if (r.tryb === 'dwojka') this.h.scene.time.delayedCall(0, () => { if (this.runda?.tryb === 'dwojka') this.porazkaDwojki(); });
  }
  private hpPrzedRunda?: number;
  /** A fighting round starts: the hero can't be knocked out on the square. */
  private zacznijWalke() {
    this.hpPrzedRunda = this.h.player.hp;
    this.h.player.minHp = 1;
  }
  /** Any round ends: the trainer patches the hero up to how he came in. */
  private konczWalke() {
    if (this.hpPrzedRunda === undefined) return;
    const p = this.h.player;
    p.minHp = 0;
    if (p.hp < this.hpPrzedRunda) { p.hp = Math.min(PLAYER.maxHp, this.hpPrzedRunda); this.h.toast(tx('🩹 Trener opatrzył ci siniaki.', '🩹 The trainer patched up your bruises.'), 3000); }
    this.hpPrzedRunda = undefined;
    this.h.hud();
  }

  // ---------------------------------------------------------------- rounds

  private spawnPartner(at: Pt, stroj: string, nazwa: string, tryb: Tryb, o: ConstructorParameters<typeof Partner>[3], onProg?: () => void) {
    const a = this.h.spawn(at.x, at.y) as Aktor;
    a.cwiczebny = true;
    a.roam = 0;
    a.setData('chibiStwor', { o: STROJE[stroj], wys: H_DOROSLY / 20, bron: true, npc: true });
    if (tryb === 'obrona') a.segmentyTreningu = NABOR.obronaTrafien;
    Object.defineProperty(a, 'nazwaWalki', { get: () => nazwa });
    const p = new Partner(this, a, tryb, o, onProg);
    this.partnerzy.push(p);
    return p;
  }
  private get D() { return Math.max(1, meleeDamage()); }
  private predkosc(udzial = 0.55) { return this.h.player.speed * udzial; }

  private startSparing() {
    this.runda = { tryb: 'sparing', pula: 100 };
    this.zacznijWalke();
    this.wyczysc(); this.narysowane = '';
    const hp = NABOR.trenerCiosow * this.D;
    this.spawnPartner(this.trenerArena, 'trener', tx('Trener', 'Trainer'), 'sparing', {
      hp, prog: Math.round(hp * (1 - NABOR.trenerKoniec)), cios: NABOR.trenerCios, odstepMs: 1500, predkosc: this.predkosc(0.5), zasieg: 3.2 * M,
    }, () => this.koniecSparingu());
    this.h.toast(tx('Czerwony łuk = zaraz uderzy. Zejdź z linii ataku i odpowiedz ciosem!', 'Red arc = a blow is coming. Step off the line of attack and strike back!'), 6000);
  }
  private koniecSparingu() {
    const s = this.s!;
    if (this.runda?.tryb !== 'sparing') return;
    this.runda = null;
    this.zabierzAktorow();
    this.konczWalke();
    void this.zmien(() => przejdz(s, 'sparing', 'dwojka'), () => this.mowTrener(tx('Nieźle! Tadeusz, Julka, do mnie! Spróbuj z dwójką naraz. Nikt tu nie zginie – kto straci połowę sił, odpada.', 'Not bad! Tadeusz, Julka, over here! Try two at once. Nobody dies here – whoever loses half their strength steps out.'), tx('Dawajcie', 'Bring it on'), () => this.startDwojka()));
  }

  private porazkaSparingu() {
    this.runda = null;
    this.zabierzAktorow();
    this.konczWalke();
    this.narysowane = '';
    this.mowTrener(tx('Stop! Połowa sił poszła – na ulicy już byś się zataczał. Pilnuj czerwonego łuku i schodź z linii ciosu. Jeszcze raz?', 'Stop! Half your strength is gone – on the street you would be staggering. Watch the red arc and step off the line of the blow. Again?'), tx('Jeszcze raz', 'Once more'), () => this.startSparing(), tx('Za chwilę', 'In a moment'));
  }

  private startDwojka() {
    this.runda = { tryb: 'dwojka', pula: 100 };
    this.zacznijWalke();
    this.wyczysc(); this.narysowane = '';
    const hp = NABOR.rekrutCiosow * this.D;
    const o = { hp, prog: Math.round(hp * NABOR.dwojkaOdpada), cios: NABOR.rekrutCios, odstepMs: 2300, predkosc: this.predkosc(0.45), zasieg: 3 * M };
    const odpada = (kto: string) => () => {
      const p = this.partnerzy.find((q) => q.stan === 'koniec' && !q.odpadl);
      if (p) { p.odpadl = true; this.h.usun(p.s); }
      this.h.toast(tx(`${kto} odpada!`, `${kto} steps out!`), 2500);
      if (this.partnerzy.every((q) => q.odpadl)) this.koniecDwojki();
    };
    this.spawnPartner(this.miejsceNa(-7, -6), 'rekrut_m', 'Tadeusz', 'sparing', o, odpada('Tadeusz'));
    this.spawnPartner(this.miejsceNa(7, -6), 'rekrut_k', 'Julka', 'sparing', o, odpada('Julka'));
  }
  private koniecDwojki() {
    const s = this.s!;
    this.runda = null;
    this.zabierzAktorow();
    this.konczWalke();
    this.narysowane = '';
    if (!s.nagrody.includes('dwojka_wygrana')) s.nagrody.push('dwojka_wygrana');
    this.cichoZapisz();
    this.mowTrener(tx('Brawo, oboje wycofani! Podejdź do mnie.', 'Well done, both out! Come over to me.'), tx('Idę', 'Coming'), () => this.poDwojce());
  }
  private porazkaDwojki() {
    this.runda = null;
    this.zabierzAktorow();
    this.konczWalke();
    this.narysowane = '';
    this.mowTrener(tx('Stop! Na prawdziwej ulicy już byś leżał. Ustawiamy się od nowa – spróbuj jeszcze raz.', 'Stop! On a real street you would be down by now. Back to your places – try again.'), tx('Jeszcze raz', 'Once more'), () => this.startDwojka(), tx('Za chwilę', 'In a moment'));
  }

  private startTarcza() {
    const s = this.s!;
    const c = this.plac!;
    // The trainer runs a circle round the square's middle, inside the weak bow's range from there; the dummy is
    // taken away for the round so aiming (and taps on a phone) catch only him (owner, 7 Dec 2026).
    const R = Math.min(NABOR.placPromienM * 0.75 * M, Math.max(4 * M, this.h.shotRange() * 0.55));
    this.runda = { tryb: 'tarcza', pula: 100 };
    s.tarcza = Math.min(s.tarcza, NABOR.tarczaLuk - 1);
    this.wyczysc(); this.narysowane = '';
    if (this.kukla?.active) this.h.usun(this.kukla);
    this.kukla = undefined;
    const hero = { x: this.h.player.x, y: this.h.player.y };
    const a0 = Math.atan2(hero.y - c.y, hero.x - c.x) + Math.PI;
    const start = { x: c.x + Math.cos(a0) * R, y: c.y + Math.sin(a0) * R };
    this.spawnPartner(wolne(this.h.city, start.x, start.y) ? start : this.miejsceNa(0, -6), 'trener', tx('Tarcza trenera', "Trainer's shield"), 'tarcza', { hp: 1e9, cios: 0, odstepMs: 0, predkosc: this.predkosc(0.45), zasieg: 0, pas: { c, n: { x: 0, y: 1 }, r: R } });
    this.h.toast(tx('🎯 Stań w środku placu – trener biega dookoła.', '🎯 Stand in the middle of the square – the trainer runs round it.'), 5000);
  }
  private koniecTarczy() {
    const s = this.s!;
    this.runda = null;
    this.zabierzAktorow();
    void this.zmien(() => { przejdz(s, 'luk_tarcza', 'luk_cwicz'); s.lukBaza = skillLevel('luk'); },
      () => this.mowTrener(tx('Ta tarcza musi posłużyć jeszcze innym rekrutom. Postrzelaj do kukły dla wprawy i wróć, jak łuk pójdzie ci lepiej.', 'This shield has to last for other recruits too. Shoot at the dummy for practice and come back once your bow improves.'), tx('Idę ćwiczyć', 'Off to practise'), () => {}));
  }

  private startObrona() {
    if (!this.plac || this.runda || this.s?.etap !== 'luk_obrona') return;
    this.wyczysc();
    this.narysowane = '';
    this.s.blokadaDo = undefined; // Legacy saves may still have the former five-minute lock.
    this.runda = { tryb: 'obrona', pula: 100 };
    this.h.player.setPosition(this.plac.x, this.plac.y);
    this.h.player.vel.set(0, 0);
    this.h.player.kolejnyUnik = 0;
    this.odliczanie = this.h.scene.time.now + 3000;
    this.katObrony = Math.random() * Math.PI * 2;
  }

  private dolaczRekruta() {
    const i = this.partnerzy.length;
    const [kto, stroj] = [['Tadeusz', 'rekrut_m'], ['Julka', 'rekrut_k'], ['Kamil', 'kamil'], ['Rafał', 'rafal']][i];
    const c = this.plac!, hero = this.h.player;
    const R = Phaser.Math.Clamp(this.h.shotRange() * 0.85, 10 * M, (NABOR.placOgrodzenieM - 2) * M);
    const kat = this.katObrony + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i];
    // Choose a clear entry on the ring, never directly underneath a moving hero.
    let at = c, best = -Infinity;
    for (let k = 0; k < 24; k++) {
      const a = kat + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12;
      const p = this.miejsceNa(Math.cos(a) * R / M, Math.sin(a) * R / M);
      const d = Math.hypot(p.x - hero.x, p.y - hero.y);
      const score = Math.min(d, R) - k * 0.2 - (this.partnerzy.some(q => !q.odpadl && Math.hypot(q.s.x-p.x, q.s.y-p.y) < 6*M) ? R : 0);
      if (score > best) { at = p; best = score; }
      if (score >= R - 0.01) break;
    }
    const cd = cooldown('luk') / 1000;
    const vmax = Math.min(STWORY_AI.chochlik.predkosc * M * NABOR.obronaPredkosc,
      R / (NABOR.obronaTrafien * 4 * cd * NABOR.obronaZapas));
    const predkosc = vmax * (this.s!.podejscia >= NABOR.obronaUlatwieniePo ? NABOR.obronaSpowolnienie : 1);
    const p = this.spawnPartner(at, stroj, kto, 'obrona', { hp: 1e9, cios: 0, odstepMs: 0, predkosc, zasieg: 0 });
    p.s.walkaDo = Infinity;
  }

  private krokRundy(now: number) {
    const r = this.runda!, s = this.s!, c = this.plac!;
    const hero = this.h.player;
    // Leaving the square ends the try without counting it.
    if (Math.hypot(hero.x - c.x, hero.y - c.y) > NABOR.placWyjscieM * M) {
      this.runda = null;
      this.zabierzAktorow();
      this.konczWalke();
      this.narysowane = '';
      this.h.toast(tx('Wyszedłeś z placu – próba przerwana. Wróć do trenera, gdy zechcesz.', 'You left the square – the try is off. Talk to the trainer when ready.'), 4500);
      return;
    }
    if (r.tryb !== 'obrona') return;
    if (now < this.odliczanie) return;
    for (const p of this.partnerzy) if (p.odpadl && p.s.active) this.h.usun(p.s);
    while (this.partnerzy.length < 4 && this.partnerzy.filter(p => !p.odpadl).length < 2) this.dolaczRekruta();
    const kontakt = now >= hero.odpornyDo && this.partnerzy.some(p => !p.odpadl &&
      Math.hypot(p.s.x - hero.x, p.s.y - hero.y) < p.s.size + 6);
    if (kontakt) {
      this.runda = null;
      this.zabierzAktorow();
      this.narysowane = '';
      s.podejscia++;
      this.cichoZapisz();
      const tekst = s.podejscia === NABOR.obronaUlatwieniePo
        ? tx('Spokojnie, rekrucie. Poćwiczmy dystans. Julka, chłopaki, trochę wolniej!', 'Easy, recruit. Practise keeping your distance. Julka, boys, slow down a little!')
        : tx('Złapali cię! Gdy podejdą blisko, zrób unik.', 'They caught you! Dodge when they get close.');
      this.mowTrener(tekst, tx('Jeszcze raz', 'Try again'), () => this.startObrona(), tx('Później', 'Later'));
      return;
    }
    if (this.partnerzy.every((p) => p.odpadl)) {
      this.runda = null;
      this.zabierzAktorow();
      void this.zmien(() => { przejdz(s, 'luk_obrona', 'luk_dokument'); razem(s, 'dokument_luk', () => s.papiery.push('dokument_luk')); },
        () => this.mowTrener(tx('Ani jeden się nie zbliżył! Masz tu dokument – zanieś go urzędnikowi na posterunku.', 'Not one got close! Here is your document – take it to the clerk at the post.'), tx('Biorę', 'Take it'), () => {}));
    }
  }

  private tekstLicznika(): string | null {
    const s = this.s!;
    if (!this.blisko(this.plac, NABOR.placWyjscieM * M)) return null;
    if (this.runda?.tryb === 'sparing' || this.runda?.tryb === 'dwojka') return `🛡 ${tx('Sparing – stop przy połowie życia', 'Sparring – stops at half your life')}`;
    if (this.runda?.tryb === 'tarcza') return `🎯 ${tx('Tarcza', 'Shield')} ${s.tarcza}/${NABOR.tarczaLuk} · ${tx('strzały ćwiczebne', 'practice arrows')}`;
    if (this.runda?.tryb === 'obrona') {
      const sek = Math.ceil((this.odliczanie - this.h.scene.time.now) / 1000);
      if (sek > 0) return `🏹 ${sek}`;
      return `🏹 ${tx('Podejście', 'Try')} ${s.podejscia + 1} · ${tx('wyłączeni', 'out')} ${this.partnerzy.filter((p) => p.odpadl).length}/4`;
    }
    if (s.etap === 'kukla') return `🗡 ${tx('Kukła', 'Dummy')} ${s.kuklaMiecz}/${NABOR.kuklaMiecz}`;
    if (s.etap === 'luk_kukla') return `🏹 ${tx('Kukła', 'Dummy')} ${s.kuklaLuk}/${NABOR.kuklaLuk} · ${tx('strzały ćwiczebne', 'practice arrows')}`;
    if (s.etap === 'luk_cwicz') return `🏹 ${tx('Łuk', 'Bow')}: ${tx('poziom', 'level')} ${skillLevel('luk')} / ${(s.lukBaza ?? 1) + 1}`;
    return null;
  }
  private pokazLicznik(t: string | null) {
    if (!t) { this.licznik?.remove(); this.licznik = undefined; return; }
    if (!this.licznik) {
      const d = document.createElement('div');
      d.id = 'nabor-licznik';
      d.style.cssText = 'position:fixed;left:50%;top:max(58px,env(safe-area-inset-top));transform:translateX(-50%);z-index:6;pointer-events:none;'
        + 'font:600 14px "Jersey Exp",sans-serif;color:#241d29;background:#f6e7c4;padding:4px 10px;border:2px solid #1e1a24;box-shadow:2px 2px 0 #1e1a24;white-space:nowrap';
      document.body.appendChild(d);
      this.licznik = d;
    }
    if (this.licznik.textContent !== t) this.licznik.textContent = t;
  }

  // ---------------------------------------------------------------- talking

  interactionTargets(): InteractionTarget[] {
    const s = this.s;
    if (!s || this.zajety || this.zniszczony || !this.tutaj || this.runda) return [];
    const out: InteractionTarget[] = [];
    const add = (id: string, at: Pt | null, nazwa: string, priority: boolean, run: () => void) => {
      if (at) out.push({ id: `nabor:${id}`, ...at, kind: 'talk', label: nazwa, range: 14 * M, priority, run });
    };
    if (s.status === 'oferta' || s.status === 'odmowa') add('dowodca', this.dowodcaMiejsce, tx('Dowódca naboru', 'Recruitment commander'), s.status === 'oferta', () => this.oferta());
    if (s.status === 'rezygnacja') add('urzednik', this.wznowienie, tx('Wznów nabór','Resume training'), false, () => this.powrotDoSluzby());
    if (s.status !== 'aktywny') return out;
    const e = s.etap;
    add('dowodca', this.dowodcaMiejsce, tx('Dowódca naboru', 'Recruitment commander'), false, () => {
      const g = this.goal();
      this.dlg({ title: tx('Dowódca naboru', 'Recruitment commander'), text: tx(`Do roboty, rekrucie! ${g?.text ?? ''}`, `Get to it, recruit! ${g?.text ?? ''}`), buttons: [tx('Już idę', 'On my way')], onChoose: () => {} });
    });
    add('urzednik', this.urzednikMiejsce, tx('Urzędnik straży', 'Guard clerk'), ['dostawa', 'decyzja', 'c_luk', 'luk_dokument'].includes(e), () => this.urzednik());
    if (this.plac && e !== 'dostawa') add('trener', this.trenerMiejsce, tx('Trener', 'Trainer'), e !== 'decyzja' && e !== 'c_krypta' && e !== 'c_luk' && e !== 'luk_dokument', () => this.trener());
    return out;
  }
  /** Our name tags step aside for the interaction label of the selected target (no double text). */
  updateNameplates(t: InteractionTarget | null) {
    for (const p of this.podpisy) if (p.active) p.setVisible(!t || Math.hypot(t.x - p.x, t.y - (p.y + 17)) >= 36);
  }
  interactionAt(x: number, y: number): 'talk' | null {
    return this.interactionTargets().some((t) => Math.hypot(t.x - x, t.y - y) < 16) ? 'talk' : null;
  }
  /** Talk to whoever of ours stands next to the hero (E / ACT / a click) – true when someone answered. */
  interact(at?: Pt): boolean {
    const t = this.interactionTargets().filter((q) => Math.hypot(q.x - this.h.player.x, q.y - this.h.player.y) < (q.range ?? 28) && (!at || Math.hypot(q.x - at.x, q.y - at.y) < 16));
    t.sort((a, b) => Math.hypot(a.x - this.h.player.x, a.y - this.h.player.y) - Math.hypot(b.x - this.h.player.x, b.y - this.h.player.y));
    if (!t[0]) return false;
    t[0].run();
    return true;
  }

  /**
   * A dialog with the speaker's medallion (owner, 7 Dec 2026): the people of the recruitment get their portrait
   * slot – a placeholder silhouette until public/portrety/nabor_<who>.webp arrives (docs: order 52, list of pictures).
   */
  private dlg(req: DialogRequest) {
    const kto: Record<string, string> = {
      [tx('Dowódca naboru', 'Recruitment commander')]: 'nabor_dowodca',
      [tx('Urzędnik straży', 'Guard clerk')]: 'nabor_urzednik',
      [tx('Trener', 'Trainer')]: 'nabor_trener',
      [tx('Posterunek straży', 'Guard post')]: 'nabor_urzednik',
    };
    const portret = kto[req.title];
    this.h.dialog(portret && req.kto === undefined ? { ...req, kto: { portret, imie: req.title } } : req);
  }
  private mow(title: string, text: string, przycisk: string, potem: () => void, drugi?: string) {
    this.dlg({ title, text, buttons: drugi ? [przycisk, drugi] : [przycisk], zamknij: drugi ? 1 : 0, onChoose: (i) => { if (i === 0) potem(); } });
  }
  private mowTrener(text: string, przycisk: string, potem: () => void, drugi?: string) { this.mow(tx('Trener', 'Trainer'), text, przycisk, potem, drugi); }
  /** The speech first, the goal last in copper italics (owner, 7 Dec 2026: „najpierw dialog, zadanie kursywą i miedzianą czcionką”). */
  private zadanie(story: string, goal: string) { return `${story}\n\n${ZNAK_ZADANIA}📜 ${tx('Zadanie', 'Task')}: ${goal}`; }

  /** The commander's offer (also after a „no”: he keeps offering, and so does any police door). */
  private oferta() {
    const s = this.s!;
    const title = tx('Dowódca naboru', 'Recruitment commander');
    this.dlg({ title, text: tx('Straż szuka rekrutów. Chcesz się sprawdzić?', 'The guard is looking for recruits. Want to try yourself?'),
      buttons: [tx('Tak, chcę', 'Yes, I do'), tx('Nie', 'No')], zamknij: 1, onChoose: (i) => {
        if (i === 0) return this.przyjmij();
        this.dlg({ title, text: tx('Na pewno? Nauczyłbym cię podstaw. Oooj, szybko. Zresztą co lepszego masz do roboty?', 'Are you sure? I would teach you the basics. Oh, quickly. Besides, what better have you got to do?'),
          buttons: [tx('No dobrze, wchodzę', 'All right, I am in'), tx('Nie, dziękuję', 'No, thank you')], zamknij: 1, onChoose: (j) => {
            if (j === 0) return this.przyjmij();
            void this.zmien(() => { s.status = 'odmowa'; }, () => this.dlg({ title, text: tx('Jakbyś zmienił zdanie, porozmawiaj z kimś na posterunku. Albo ze mną – stoję tu jeszcze.', 'If you change your mind, talk to someone at the guard post. Or to me – I am still standing here.'), buttons: [tx('Do zobaczenia', 'See you')], onChoose: () => {} }));
          } });
      } });
  }
  private wydajZestaw() {
    const s = this.s!;
    razem(s, 'zestaw', () => {
      this.daj('miecz_rekruta', true);
      this.daj('tarcza_drewniana', true);
      if (!gear.equip.zbroja) this.daj('skorzana_zbroja_jakosc0', true);
      s.papiery.push('zgloszenie');
    });
  }
  /**
   * The kit, told only when it is handed over and briefly (owner, 7 Dec 2026). How to change gear in the backpack
   * comes later, once, when it is first needed (`podpowiedzPlecaka`).
   */
  private pokazZestaw() {
    const s = this.s!;
    const nazwy = s.pozyczone.map((id) => item(id)?.nazwa ?? id);
    const lista = nazwy.length > 1 ? `${nazwy.slice(0, -1).join(', ')} ${tx('i', 'and')} ${nazwy[nazwy.length - 1]}` : nazwy[0] ?? '';
    this.dlg({ title: tx('🎒 Sprzęt straży', '🎒 Guard kit'), text: tx(`Dostajesz: ${lista}. To sprzęt straży, oddasz go po szkoleniu.`, `You receive: ${lista}. It is guard kit – you return it after training.`) + (s.oczekujace.length ? tx('\n\nPlecak jest pełny – resztę odbierzesz u straży.', '\n\nYour backpack is full – collect the rest from the guard.') : ''),
      buttons: [tx('Rozumiem', 'Understood')], onChoose: () => this.h.toast(this.dotyk ? tx('Chodzisz lewym joystickiem. Przy rozmówcy naciśnij AKCJA.', 'Walk with the left joystick. Near a person, press ACT.') : tx('Chodzisz WASD lub strzałkami. Przy rozmówcy naciśnij ' + skroty.akcja + ' albo go kliknij.', 'Walk with WASD or arrow keys. Near a person, press ' + skroty.akcja + ' or click them.'), 6500) });
  }
  /** Once per device, when gear first has to be changed: where the backpack is. */
  private podpowiedzPlecaka() {
    const KLUCZ = 'exp-podpowiedz-plecak';
    try { if (localStorage.getItem(KLUCZ)) return; localStorage.setItem(KLUCZ, '1'); } catch { /* show it anyway */ }
    this.h.toast(tx('🎒 Ekwipunek zmienisz w plecaku: stuknij swój portret → Plecak.', '🎒 Change your gear in the backpack: tap your portrait → Backpack.'), 7000);
  }
  private przyjmij() {
    const s = this.s!;
    void this.zmien(() => { s.status = 'aktywny'; s.etap = 'dostawa'; this.wydajZestaw(); }, () => this.dlg({
      title: tx('Dowódca naboru', 'Recruitment commander'),
      text: this.zadanie(tx('Świetnie! Złota strzałka pokaże ci drogę.', 'Great! The gold arrow will show you the way.'), tx(`zanieś zgłoszenie urzędnikowi na posterunku (${s.miejsca.posterunek?.nazwa ?? ''}).`, `take the application to the clerk at the guard post (${s.miejsca.posterunek?.nazwa ?? ''}).`)),
      buttons: [tx('Ruszam', 'On my way')], onChoose: () => this.pokazZestaw() }));
  }

  /** A police door: the clerk's story, or (older characters / after a „no”) the offer to join. */
  drzwiPosterunku(p: Place, potem: () => void): boolean {
    const s = this.s;
    if (s?.status === 'rezygnacja' && this.tutaj && s.miejsca.posterunek?.placeId === p.id) { this.powrotDoSluzby(potem); return true; }
    if (s?.status === 'aktywny' && this.tutaj && s.miejsca.posterunek?.placeId === p.id && ['dostawa', 'decyzja', 'c_luk', 'luk_dokument'].includes(s.etap)) { this.urzednik(); return true; }
    if (!naborWlaczony() || this.h.city.loch) return false;
    if (s?.status === 'aktywny' || !mozeZaczac(s, session.story.prolog, session.missions[PROLOG_ID])) return false;
    this.dlg({ title: tx('Posterunek straży', 'Guard post'), text: tx('Szukamy rekrutów. Chcesz przejść szkolenie straży?', 'We are looking for recruits. Would you like to take the guard training?'),
      buttons: [tx('Zapisuję się', 'Sign me up'), tx('Pozostałe sprawy', 'Other business')], zamknij: 1, onChoose: (i) => {
        if (i !== 0) return potem();
        if (s?.status === 'odmowa' && s.mapa) {
          // Said no to the commander: the post takes the application straight away.
          void this.zmien(() => { s.status = 'aktywny'; this.wydajZestaw(); s.papiery = s.papiery.filter((q) => q !== 'zgloszenie'); s.miejsca.posterunek = { ...this.h.city.toLatLon(p.door.x, p.door.y), nazwa: p.name, zastepczy: false, placeId: p.id }; s.etap = 'trener'; },
            () => this.pokazZestaw());
        } else void this.zacznijNaPosterunku(p);
      } });
    return true;
  }

  private urzednik() {
    const s = this.s!;
    const title = tx('Urzędnik straży', 'Guard clerk');
    this.odbierzZalegle();
    switch (s.etap) {
      case 'dostawa':
        return void this.zmien(() => { s.papiery = s.papiery.filter((q) => q !== 'zgloszenie'); przejdz(s, 'dostawa', 'trener'); },
          () => this.dlg({ title, text: this.zadanie(tx(`No to co, rekrucie ${imieWDialogu(session.name)}. Pora na pierwsze zadanie. Spokojnie, będzie łatwo.`, `Well then, recruit ${imieWDialogu(session.name)}. Time for your first task. Relax, it will be easy.`), tx('zgłoś się do trenera na placu ćwiczeń.', 'report to the trainer at the training square.')), buttons: [tx('Idę', 'Off I go')], onChoose: () => {} }));
      case 'decyzja': return this.decyzja();
      case 'c_luk':
        return void this.zmien(() => {
          przejdz(s, 'c_luk', 'luk_sprzet');
          s.luk = 'luk_marcina';
          razem(s, 'kolczan', () => { this.daj('kolczan_lowcy'); gear.ammo.strzaly = Math.min(STRZALY.kolczan, gear.ammo.strzaly + NABOR.strzaly); });
        }, () => this.dlg({ title, text: this.zadanie(tx('Oho, łuk Marcina. Nie było go w pobliżu? Może mu ukradli… Dobrze wiedzieć, wyślę patrol. A ty weź ten łuk i zanieś do trenera. Kołczan i strzały masz ode mnie.', "Oh, Marcin's bow. He wasn't around? Maybe it was stolen… Good to know, I'll send a patrol. You take the bow to the trainer. The quiver and arrows are on me."), tx('pokaż łuk trenerowi na placu.', 'show the bow to the trainer at the square.')), buttons: [tx('Dobrze', 'All right')], onChoose: () => {} }));
      case 'luk_dokument':
        return void this.zmien(() => {
          s.papiery = s.papiery.filter((q) => q !== 'dokument_luk');
          przejdz(s, 'luk_dokument', 'koniec');
          razem(s, 'koniec', () => { session.exp += inneExp(100); session.missions[NABOR_ID] = 'done'; session.flagi.samouczek = 1; s.pozyczone = []; });
        }, () => this.dlg({ title, text: tx(`Zapisane: ${imieWDialogu(session.name)}, strażnik. Szkolenie ukończone – sprzęt jest teraz twój. Przy posterunku czeka piekarka. Podobno ktoś ukradł jej smoka. Jeśli masz inne plany, zajrzyj później na tablicę albo zapytaj gazeciarza.`, `Recorded: ${imieWDialogu(session.name)}, guard. Training complete – the kit is yours now. A baker at the post says someone stole her dragon. If you have other plans, check a noticeboard or ask a newsboy later.`), buttons: [tx('Dziękuję', 'Thank you')], wazne: true, onChoose: () => {} }));
      default:
        this.dlg({ title, text: tx('Masz swoje zadanie. Strzałka i dziennik pokazują następny krok.', 'You have your task. The arrow and the journal show the next step.'), buttons: [tx('Wracam do zadania', 'Back to it')], onChoose: () => {} });
    }
  }

  /** The post's decision after the sword path (A, B, C, D). */
  private decyzja() {
    const s = this.s!;
    const title = tx('Urzędnik straży', 'Guard clerk');
    const opcje: { t: string; f: () => void }[] = [
      { t: tx('A · „Melduję, że jestem gotowy na więcej”', 'A · "Reporting ready for more"'), f: () => this.galazA() },
    ];
    if (!s.galezie.includes('B')) opcje.push({ t: tx('B · „Liczyłem na porządny trening…”', 'B · "I was hoping for proper training…"'), f: () => this.galazB() });
    if (!s.galezie.includes('C')) opcje.push({ t: tx('C · „Walkę mam we krwi, po co mi trening?”', 'C · "Fighting is in my blood, why train?"'), f: () => this.galazC() });
    opcje.push({ t: tx('D · „Potrzebuję przerwy. Wrócę później.”', 'D · "I need a break. I’ll come back later."'), f: () => this.galazD() });
    const tekst = s.galezie.length ? tx('Wróciłeś. To co teraz?', 'You are back. What now?') : tx('No proszę, szybko poszło. Podobało się?', 'Well, that was quick. Did you enjoy it?');
    this.dlg({ title, text: tekst, buttons: opcje.map((o) => o.t), odpowiedzi: true, onChoose: (i) => opcje[i]?.f() });
  }
  private galazA() {
    const s = this.s!;
    void this.zmien(() => {
      s.papiery = s.papiery.filter((q) => q !== 'dokument');
      if (!s.galezie.includes('A')) s.galezie.push('A');
      s.etap = 'luk_sprzet';
      s.luk = 'luk';
      razem(s, 'luk_A', () => { this.daj('luk'); this.daj('kolczan_lowcy'); gear.ammo.strzaly = Math.min(STRZALY.kolczan, gear.ammo.strzaly + NABOR.strzaly); });
    }, () => this.dlg({ title: tx('Urzędnik straży', 'Guard clerk'), text: this.zadanie(tx('Dobrze. Masz tu łuk, kołczan i 99 strzał. Trener na placu pokaże ci resztę.', 'Good. Here are a bow, a quiver and 99 arrows. The trainer at the square will show you the rest.'), tx('idź do trenera łuku na placu.', 'go to the bow trainer at the square.')), buttons: [tx('Idę', 'Off I go')], onChoose: () => {} }));
  }
  private galazB() {
    const s = this.s!;
    void this.zmien(() => { s.galezie.push('B'); s.etap = 'b_krzepa'; }, () => this.dlg({ title: tx('Urzędnik straży', 'Guard clerk'), text: this.zadanie(tx('Porządny trening? Proszę bardzo. Trener już na ciebie czeka.', 'Proper training? Be my guest. The trainer is waiting for you.'), tx(`wróć do trenera – chce, żebyś miał krzepę ${NABOR.bKrzepa}.`, `go back to the trainer – he wants your strength at ${NABOR.bKrzepa}.`)), buttons: [tx('Idę', 'Off I go')], onChoose: () => {} }));
  }
  private galazC() {
    const s = this.s!;
    // Four healing potions just in case, and where to buy more (owner, 7 Dec 2026).
    let dostal = 0;
    void this.zmien(() => {
      s.galezie.push('C'); s.etap = 'c_krypta'; s.miejsca.krypta = this.planKrypty();
      razem(s, 'c_mikstury', () => { for (let i = 0; i < NABOR.miksturyKrypta; i++) if (addPotion() !== false) dostal++; });
    }, () => this.dlg({ title: tx('Urzędnik straży', 'Guard clerk'), text: this.zadanie(tx('We krwi, powiadasz? Zobaczymy. W pobliskich piwnicach zalęgli się rabusie. Oczyść pierwszy poziom i przynieś, co tam znajdziesz.', "In your blood, you say? We'll see. Robbers have settled in the cellars nearby. Clear the first level and bring back what you find.")
        + (dostal ? '\n\n' + tx(`Masz tu ${dostal} ${dostal === 1 ? 'miksturę' : 'mikstury'} leczenia, na wszelki wypadek. Więcej kupisz u alchemika – ma pracownię przy każdej stacji benzynowej.`, `Here, ${dostal} healing potion${dostal === 1 ? '' : 's'}, just in case. You can buy more from an alchemist – there is a workshop at every petrol station.`) : ''), tx('zejdź do piwnic rabusiów (strzałka) i przeszukaj skrzynię.', "go down into the robbers' cellars (arrow) and search the chest.")), buttons: [tx('Idę', 'Off I go')], onChoose: () => {} }));
  }
  private get wznowienie() {
    // Leave the baker her own space at the counter, including field posts.
    const u = this.urzednikMiejsce;
    return u && this.obok(u, 12*M, 6*M);
  }
  private powrotDoSluzby(potem = () => {}) {
    const s = this.s!;
    const sek = doWznowienia(s, serverNow());
    const inne = tx('Pozostałe sprawy', 'Other business');
    this.dlg({title:tx('Urzędnik straży','Guard clerk'),
      text:sek ? tx(`Jeszcze wpisuję wyniki. Wróć za ${sek} s.`,`I’m still recording your results. Come back in ${sek} s.`)
        : tx('Próba miecza zaliczona. Wydać ci z powrotem sprzęt i wracamy do wyboru szkolenia?', 'Your sword test stands. Shall I return your kit so you can choose your next exercise?'),
      buttons:sek ? [inne] : [tx('Wznów nabór','Resume training'),inne], zamknij:sek ? 0 : 1,
      onChoose:i=>{
        if (sek || i) return potem();
        if (s.status !== 'rezygnacja' || doWznowienia(s,serverNow())) return;
        void this.zmien(()=>{
          wznowNabor(s,serverNow(),id=>this.daj(id,true));
          session.missions[NABOR_ID]='active';
        },()=>this.decyzja());
      }});
  }
  private galazD() {
    const s = this.s!;
    const title = tx('Urzędnik straży', 'Guard clerk');
    this.dlg({title, text:tx('Zostaw sprzęt u mnie. Za minutę możesz wrócić na ten posterunek. Próby miecza nie musisz powtarzać.', 'Leave your kit here. Come back to this post in a minute. You won’t have to repeat the sword test.'),
      buttons:[tx('Zostaję','I’ll stay'),tx('Robię przerwę','Take a break')],zamknij:0,onChoose:i=>{
        if (i!==1) return this.decyzja();
        void this.zmien(()=>{
          const oddane=s.pozyczone.filter(id=>!s.oczekujace.includes(id));
          if (!przerwijNabor(s,serverNow())) return;
          for (const id of oddane) takeItem(id);
          delete session.missions[NABOR_ID];
        },()=>this.dlg({title,text:tx('Schowałem twój sprzęt. Gdy zechcesz wrócić, szukaj mnie przy posterunku.', 'I’ve put your kit away. Look for me by the post when you’re ready.'),
          buttons:[tx('Do zobaczenia','See you')],onChoose:()=>{}}));
      }});
  }

  private trener() {
    const s = this.s!;
    this.odbierzZalegle();
    const e = s.etap;
    if (e === 'trener') {
      return void this.zmien(() => przejdz(s, 'trener', 'kukla'), () => this.mowTrener(this.zadanie(tx('Nowy? Dobrze. Najpierw kukła – ona nie odda.', 'New one? Good. The dummy first – it will not hit back.'), tx(`trafiaj kukłę mieczem: ${NABOR.kuklaMiecz} razy. `, `hit the dummy with your sword ${NABOR.kuklaMiecz} times. `) + (this.dotyk ? tx('Podejdź joystickiem i stukaj ATAK.', 'Walk up with the joystick and tap ATTACK.') : tx('Podejdź i naciśnij Spację albo kliknij kukłę.', 'Walk up and press Space or click the dummy.'))), tx('Do roboty', 'To work'), () => {}));
    }
    if (e === 'kukla') {
      if (s.kuklaMiecz < NABOR.kuklaMiecz) return this.mowTrener(tx(`Jeszcze ${NABOR.kuklaMiecz - s.kuklaMiecz} trafień w kukłę.`, `${NABOR.kuklaMiecz - s.kuklaMiecz} more hits on the dummy.`), tx('Wracam do kukły', 'Back to the dummy'), () => {});
      return void this.zmien(() => przejdz(s, 'kukla', 'sparing'), () => this.mowTrener(tx('Kukła nie może ci oddać. Spróbuj ze mną. Spokojnie – bijemy się na niby.', 'The dummy cannot hit back. Try me. Relax – this is only practice.'), tx('Zaczynamy', "Let's go"), () => this.startSparing(), tx('Za chwilę', 'In a moment')));
    }
    if (e === 'sparing') return this.mowTrener(tx('Gotów na sparing?', 'Ready to spar?'), tx('Zaczynamy', "Let's go"), () => this.startSparing(), tx('Za chwilę', 'In a moment'));
    if (e === 'dwojka') {
      if (this.runda) return;
      if (s.nagrody.includes('dwojka_wygrana')) return this.poDwojce();
      return this.mowTrener(tx('Tadeusz i Julka czekają. Gotów?', 'Tadeusz and Julka are waiting. Ready?'), tx('Dawajcie', 'Bring it on'), () => this.startDwojka(), tx('Za chwilę', 'In a moment'));
    }
    if (e === 'dokument') {
      if (dokumentGotowy(s.dokumentOd, serverNow(), skillLevel('miecz'), NABOR)) {
        return void this.zmien(() => { przejdz(s, 'dokument', 'decyzja'); razem(s, 'dokument_miecz', () => s.papiery.push('dokument')); },
          () => this.mowTrener(this.zadanie(tx('Proszę, dokumenty gotowe.', 'Here, your papers are ready.'), tx('zanieś dokument urzędnikowi na posterunku.', 'take the document to the clerk at the post.')), tx('Dziękuję', 'Thank you'), () => {}));
      }
      const zostalo = Math.max(0, NABOR.dokumentS - ((serverNow() - (s.dokumentOd ?? serverNow())) / 1000));
      const warunek = skillLevel('miecz') < NABOR.dokumentKrzepa
        ? tx(`Wróć, gdy będziesz mieć krzepę ${NABOR.dokumentKrzepa} (ćwicz na kukle) – albo za kilka minut tak czy siak.`, `Come back once your strength is ${NABOR.dokumentKrzepa} (practise on the dummy) – or in a few minutes anyway.`)
        : tx(`Jeszcze jakieś ${Math.ceil(zostalo)} s.`, `About ${Math.ceil(zostalo)} more seconds.`);
      return this.mowTrener(tx('Jeszcze chwilę, z mieczem w dłoni jestem jednak sprawniejszy niż z piórem. ', 'Just a moment, I am handier with a sword than with a pen. ') + warunek, tx('Dobrze', 'All right'), () => {});
    }
    if (e === 'b_krzepa') {
      if (skillLevel('miecz') >= NABOR.bKrzepa) {
        return void this.zmien(() => { razem(s, 'b_nagroda', () => { addPotion(); addPotion(); this.daj('zelazny_jakosc2'); }); s.etap = 'decyzja'; },
          () => this.mowTrener(this.zadanie(tx('Widzę, że krzepa jest. Masz tu dwie fiolki leczenia i porządniejszy miecz – na własność.', 'I can see the strength is there. Here are two healing flasks and a better sword – yours to keep.'), tx('wróć do urzędnika na posterunku.', 'go back to the clerk at the post.')), tx('Dziękuję', 'Thank you'), () => {}));
      }
      return this.mowTrener(tx(`Krzepa ${NABOR.bKrzepa}, nie mniej. Masz ${skillLevel('miecz')}. Kukła czeka.`, `Strength ${NABOR.bKrzepa}, no less. You have ${skillLevel('miecz')}. The dummy is waiting.`), tx('Ćwiczę', 'Practising'), () => {});
    }
    if (e === 'luk_sprzet') {
      const pokaz = () => this.mowTrener(this.zadanie(tx('Łuk trzymasz tak. Naciągasz i puszczasz. Proste, nie? Zdejmij miecz i tarczę, załóż łuk i kołczan i pokaż, co potrafisz.', 'You hold the bow like this. Draw and release. Simple, right? Take off the sword and shield, put on the bow and quiver and show me what you can do.'), tx('załóż łuk i kołczan.', 'equip the bow and quiver.')), tx('Zakładam', 'Putting it on'), () => this.podpowiedzPlecaka());
      if (s.nagrody.includes('luk_wstep')) return pokaz();
      // Owner, 8 Dec 2026: the trainer first explains arrows and aiming, one short window each.
      s.nagrody.push('luk_wstep');
      return this.mowTrener(tx('Z łukiem jest inaczej niż z mieczem.\n\nPo pierwsze – strzały. Musisz mieć strzały. Kupisz, zrobisz czy dostaniesz – twoja sprawa.', 'A bow is different from a sword.\n\nFirst – arrows. You need arrows. Buy them, make them or get them – your business.'), tx('Dalej', 'Next'),
        () => this.mowTrener(tx('Po drugie – celowanie. Przeciągnij przycisk ATAK lub przytrzymaj mysz. Gdy stożek zmieni kolor na złoty, puść.', 'Second – aiming. Drag ATTACK or hold the mouse button. Release when the cone turns gold.'), tx('Dalej', 'Next'),
          () => this.mowTrener(tx('Stuknij ATAK, żeby szybko strzelić. Strzała doleci tylko na 8 metrów i łatwiej wtedy spudłować.\n\nNo, do dzieła, trenujemy.', 'Tap ATTACK for a quick shot. It only travels 8 metres and is less accurate.\n\nRight, to work – we train.'), tx('Trenujemy', "Let's train"), pokaz)));
    }
    if (e === 'luk_kukla') return this.mowTrener(this.wskazowkaLuku(), tx('Dobrze', 'All right'), () => {});
    if (e === 'luk_tarcza') return this.mowTrener(tx('Celuj w moją tarczę – będę robił uniki.', 'Aim at my shield – I will dodge.'), tx('Zaczynamy', "Let's go"), () => this.startTarcza(), tx('Za chwilę', 'In a moment'));
    if (e === 'luk_cwicz') {
      if (!lukCwiczenieZaliczone(s.lukBaza, skillLevel('luk'), MAKS_POZIOM, s.tarczaExtra, NABOR.tarczaZaPoziom)) return this.mowTrener(tx('Jeszcze trochę postrzelaj do kukły.', 'Shoot at the dummy a bit more.'), tx('Dobrze', 'All right'), () => {});
      return void this.zmien(() => przejdz(s, 'luk_cwicz', 'luk_obrona'), () => this.mowObrona());
    }
    if (e === 'luk_obrona') return this.mowObrona();
    this.mowTrener(tx('Masz swoje zadanie. Strzałka i dziennik pokazują następny krok.', 'You have your task. The arrow and the journal show the next step.'), tx('Dobrze', 'All right'), () => {});
  }
  private poDwojce() {
    const s = this.s!;
    void this.zmien(() => { przejdz(s, 'dwojka', 'dokument'); s.dokumentOd = serverNow(); },
      () => this.mowTrener(tx('Będzie z ciebie jako-taki strażnik. Potrenuj jeszcze chwilę na kukle, ja wypiszę dokumenty.', 'You will make a so-so guard. Practise on the dummy for a while, I will write up your papers.'), tx('Dobrze', 'All right'), () => {}));
  }
  private mowObrona() {
    this.mowTrener(tx('Tadeusz i Julka ruszą pierwsi. Potem Kamil i Rafał. Traf każdego dwa razy i nie daj się dotknąć. Unik (' + skroty.unik + ' lub but obok ATAKU) jest tu darmowy.',
      'Tadeusz and Julka first, then Kamil and Rafał. Hit each twice without getting touched. Dodge for free with ' + skroty.unik + ' or the boot by ATTACK.'),
      tx('Gotów', 'Ready'), () => this.startObrona(), tx('Za chwilę', 'In a moment'));
  }
  private wskazowkaLuku() {
    return this.dotyk
      ? tx('Traf kukłę pięć razy. Przeciągnij ATAK w jej stronę. Im dłużej trzymasz, tym dalej i celniej strzelisz. Puść, gdy stożek będzie złoty. Strzały są darmowe.', 'Hit the dummy five times. Drag ATTACK towards it. Hold for more range and accuracy. Release when the cone turns gold. Practice arrows are free.')
      : tx('Traf kukłę pięć razy. Przytrzymaj mysz na celu, żeby zwiększyć zasięg i celność. Puść, gdy stożek będzie złoty. Strzały są darmowe.', 'Hit the dummy five times. Hold the mouse over it to increase range and accuracy. Release when the cone turns gold. Practice arrows are free.');
  }

  // ---------------------------------------------------------------- branch C dungeon

  private planKrypty() {
    const c = this.plac ?? this.urzednikMiejsce ?? { x: this.h.player.x, y: this.h.player.y };
    const L = this.h.lochy();
    const prawdziwe = (L?.lista ?? []).filter((w) => !w.misja && Math.hypot(w.x - c.x, w.y - c.y) < 1500 * M).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    const blisko = prawdziwe[0];
    const at = (blisko && L?.wolneMiejsce(blisko.x + 10, blisko.y + 6)) ?? L?.wolneMiejsce(c.x + 18 * M, c.y) ?? this.h.city.reachableNear(c.x + 18 * M, c.y);
    return { ...this.h.city.toLatLon(at.x, at.y), nazwa: tx('Piwnice rabusiów', "Robbers' cellars"), zastepczy: !blisko };
  }
  private wejscieKrypty() {
    const L = this.h.lochy(), k = this.punkt('krypta');
    if (!L || !k || L.lista.some((w) => w.id === `misja:${NABOR_KRYPTA}:0`)) return;
    const seed = [...`${session.name}:${session.idik}:${NABOR_KRYPTA}`].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
    L.dodajMisyjne({ id: `misja:${NABOR_KRYPTA}:0`, rodzaj: 'podziemia', x: k.x, y: k.y, seed, przy: this.s!.miejsca.krypta!.nazwa,
      misja: { id: NABOR_KRYPTA, etap: 0, nazwa: tx('Piwnice rabusiów', "Robbers' cellars"), straznik: 'bandyta' } });
  }
  /** The C dungeon's chest: Łuk Strażnika Marcina (once per character; kept for the post when the bag is full). */
  lukZeSkrzyni() {
    const s = this.s;
    if (!s || s.status !== 'aktywny' || s.etap !== 'c_krypta' || this.zajety) return;
    void this.zmien(() => { razem(s, 'luk_marcina', () => this.daj('luk_marcina')); przejdz(s, 'c_krypta', 'c_luk'); },
      () => this.h.toast(tx('🏹 Łuk z podpisem na grzbiecie: „Marcin”. Zanieś go urzędnikowi.', '🏹 A bow signed on its back: "Marcin". Take it to the clerk.'), 6000));
  }

  // ---------------------------------------------------------------- journal / arrow

  goal(): QuestInfo | null {
    const s = this.s;
    if (!s || (s.status !== 'oferta' && s.status !== 'aktywny')) return null;
    const title = tx('Nabór do straży', 'Guard recruitment');
    if (!s.mapa) return { id: NABOR_ID, main: true, title, text: tx('Ktoś cię woła…', 'Someone is calling you…'), pos: null, color: '#ffd76a' };
    if (this.h.city.loch) return { id: NABOR_ID, main: true, title, text: tx('Przeszukaj piwnice i otwórz skrzynię.', 'Search the cellars and open the chest.'), pos: null, color: '#ffd76a' };
    const T: Record<EtapNaboru, [string, string, MiejsceNaboru | 'trener' | null]> = {
      oferta: ['Dowódca naboru czeka na ciebie. Porozmawiaj z nim.', 'The recruitment commander is waiting for you. Talk to him.', 'nabor'],
      dostawa: ['Zanieś zgłoszenie na posterunek.', 'Take the application to the guard post.', 'posterunek'],
      trener: ['Zgłoś się do trenera na placu ćwiczeń.', 'Report to the trainer at the training square.', 'trener'],
      kukla: [s.kuklaMiecz >= NABOR.kuklaMiecz ? 'Wróć do trenera.' : `Trafiaj kukłę mieczem (${s.kuklaMiecz}/${NABOR.kuklaMiecz}).`, s.kuklaMiecz >= NABOR.kuklaMiecz ? 'Go back to the trainer.' : `Hit the dummy with your sword (${s.kuklaMiecz}/${NABOR.kuklaMiecz}).`, s.kuklaMiecz >= NABOR.kuklaMiecz ? 'trener' : 'plac'],
      sparing: ['Sparing z trenerem.', 'Spar with the trainer.', 'trener'],
      dwojka: ['Sparing z Tadeuszem i Julką.', 'Spar with Tadeusz and Julka.', 'trener'],
      dokument: ['Poćwicz na kukle i odbierz dokument od trenera.', 'Practise on the dummy and collect the document from the trainer.', 'trener'],
      decyzja: ['Zanieś dokument urzędnikowi na posterunku.', 'Take the document to the clerk at the post.', 'posterunek'],
      b_krzepa: [`Ćwicz krzepę do ${NABOR.bKrzepa} i wróć do trenera.`, `Train strength to ${NABOR.bKrzepa} and go back to the trainer.`, 'trener'],
      c_krypta: ['Zejdź do piwnic rabusiów.', "Go down into the robbers' cellars.", 'krypta'],
      c_luk: ['Zanieś łuk Marcina urzędnikowi.', "Take Marcin's bow to the clerk.", 'posterunek'],
      luk_sprzet: ['Załóż łuk i kołczan.', 'Equip the bow and quiver.', 'trener'],
      luk_kukla: [`Trafiaj kukłę z łuku (${s.kuklaLuk}/${NABOR.kuklaLuk}).`, `Hit the dummy with the bow (${s.kuklaLuk}/${NABOR.kuklaLuk}).`, 'plac'],
      luk_tarcza: ['Trafiaj tarczę trenera.', "Hit the trainer's shield.", 'trener'],
      luk_cwicz: ['Ćwicz łuk na kukle i wróć do trenera.', 'Practise the bow on the dummy and go back to the trainer.', 'trener'],
      luk_obrona: ['Nie pozwól czwórce rekrutów się zbliżyć.', 'Do not let the four recruits get close.', 'trener'],
      luk_dokument: ['Zanieś dokument urzędnikowi.', 'Take the document to the clerk.', 'posterunek'],
      koniec: ['Szkolenie ukończone.', 'Training complete.', null],
    };
    const [pl, en, gdzie] = T[s.etap];
    let text = tx(pl, en);

    if (!this.tutaj) return { id: NABOR_ID, main: true, title, text: `${text} — ${tx('kontynuuj w', 'continue in')} ${s.miasto}`, pos: null, color: '#ffd76a' };
    // Over the training field the arrow hides (the counter at the top tells what to do).
    const pos = this.runda ? null : gdzie === 'trener' ? (this.plac ? this.trenerMiejsce : null) : gdzie ? this.punkt(gdzie) : null;
    return { id: NABOR_ID, main: true, title, text, pos, color: '#ffd76a' };
  }
  destroy() {
    this.zniszczony = true;
    this.para = undefined;
    this.h.scene.events.off('trafienie', this.sluchacz);
    this.runda = null;
    if (this.hpPrzedRunda !== undefined) { this.h.player.minHp = 0; this.hpPrzedRunda = undefined; }
    for (const o of this.obiekty) o.destroy();
    this.obiekty = [];
    for (const p of this.partnerzy) p.destroy();
    this.partnerzy = [];
    this.pokazLicznik(null);
  }
}
