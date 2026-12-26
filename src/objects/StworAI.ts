// ============================================================================
//  STWÓR AI — walka „nowej walki” (walka/live.ts; właściciel 26.10.2026: „walka jest kiepska – wciąż po prostu
//  podchodzą jak stare chochliki; zmień to na podobną walkę jak wilki w exp-lore… ten podbieg z pokazywaniem
//  zakresu jest super”). Każdy stworek w trybie live walczy CZYTELNIE, bez ukrytych obrażeń od dotyku:
//
//    patrol → podejście → (czeka / krąży, gdy limit atakujących zajęty) → ZAPOWIEDŹ (czerwony obszar, kierunek
//    zablokowany – czas na reakcję) → atak (trafia najwyżej raz) → odpoczynek → kolejna decyzja.
//
//  Trzy rodzaje (formy ataków z pakietu bestiariusza ChatGPT, exp-lore docs/bestiary/data/actions.json):
//   - 'doskok'  – wilk (wolf_lunge: klin + doskok), warg (warg_bite: klin z bliska; warg_pounce: daleki skok
//                 z długą zapowiedzią), reszta stworków wręcz (doskok jak wilk, obrażenia z ENEMY_KINDS);
//   - 'dystans' – chochlik leśny rzucający żołędziami (acorn: pocisk po linii, zatrzymuje się na ścianie),
//                 trzyma odstęp, ucieka, gdy bohater podejdzie;
//   - 'boss'    – Mosiężny Kozioł (zastępczy boss QA): taran (szarża po zapowiedzianym pasie), tupnięcie
//                 (koło wokół niego, spowalnia ×0,5 na 2 s – jak roots) i rogi (klin z bliska – jak peat_slam).
//                 Nie odskakuje po ciosach (heavy).
//  Wspólny limit wokół bohatera (brief rozdz. 3): 2 sekwencje wręcz + 1 dystansowa; rezerwacja od zapowiedzi do
//  końca odpoczynku. Pozostali krążą i zachowują odstępy. Ruch: tylko `slime.vel` – ściany i kolizje robi
//  GameScene.moveActor (doskok i szarża respektują ściany), pociski sprawdzają ściany same (host.sciana).
//  Wszystkie liczby: content/lowiska.ts STWORY_AI – WARTOŚCI DO TESTU.
// ============================================================================

import Phaser from 'phaser';
import type { Slime } from './Slime';
import { PX_PER_M } from '../map/CityMap';
import type { ProfilStwora } from '../content/lowiska';
import type { CombatAudio } from '../audio/CombatAudio';
import { enemyMeleeSound } from '../audio/combatCatalog';
import { SZTUCZKI_TEKSTY } from '../content/bestiariusz';
import { PowrotFali, profilFali, skrzydlo, type TaktykaFali } from '../balans/koordynacja/index';

export interface StworHost {
  /** Tylko przydrożne posiłki. Inne starcia zachowują własny limit i profile. */
  fala?: TaktykaFali;
  scene: Phaser.Scene;
  player: { x: number; y: number };
  /** Obrażenia (połówki serca) na bohatera. */
  hurt: (from: Phaser.Math.Vector2, obrazenie: number, fizyczne?: boolean) => void;
  /** Spowolnienie bohatera (mnożnik prędkości, ms) – nie kumuluje się. */
  spowolnij: (mnoznik: number, ms: number) => void;
  /** Wspólny limit sekwencji ataku; `zawsze` = boss (zajmuje miejsce, ale nie czeka). */
  rezerwuj: (typ: 'wrecz' | 'dystans', zawsze?: boolean) => boolean;
  zwolnij: (typ: 'wrecz' | 'dystans') => void;
  /** Ściana / budynek (pocisk tu znika). */
  sciana: (x: number, y: number) => boolean;
  /** Pozycje innych żywych stworków walczących wokół bohatera (odstępy). */
  inni: (s: Slime) => { x: number; y: number }[];
  /** Optional GLB emitter, sampled at the actual combat event. */
  origin?: (s: Slime, node: string, now: number) => { x: number; y: number } | undefined;
  sounds?: CombatAudio;
  attackMarker?: (s: Slime) => number | undefined;
  /** Draw the ground telegraph of a coming blow (difficulty `zasiegAtaku`); false = only the wind-up pose. */
  zasiegAtaku?: () => boolean;
  /** Punkt pośredni, gdy prosta droga przecina ścianę siedliska (palisada): brama (src/siedliska/kolizje.ts obejscie). */
  przejscie?: (ax: number, ay: number, bx: number, by: number) => { x: number; y: number } | null;
  // ---- atlas bestiariusza, etap 2a: sztuczki (wszystkie opcjonalne – bez nich sztuczka się nie odpala) ----
  /** Kierunek, w który patrzy bohater (zasadzka zachodzi z boku). */
  kierunek?: () => { x: number; y: number };
  /** Sieć trafiła: bohater stoi `ms` albo do `ciosow` cięć; false = przepalona (broń ognia). */
  unieruchom?: (ms: number, ciosow: number) => boolean;
  /** Żywioł broni bohatera teraz (ogień/lód osuszają kałużę). */
  niesieZywiol?: (z: 'ogien' | 'mroz' | 'piorun') => boolean;
  /** Łup leżący na ziemi w promieniu (Kradzież – nigdy z plecaka). */
  lupy?: (x: number, y: number, r: number) => Phaser.GameObjects.Image[];
  zabierz?: (item: Phaser.GameObjects.Image) => void;
  oddaj?: (item: Phaser.GameObjects.Image, x: number, y: number, premia: number) => void;
  zostawWNorze?: (item: Phaser.GameObjects.Image, x: number, y: number) => void;
  /** Wolne miejsce na nogi (nora). */
  wolne?: (x: number, y: number) => boolean;
  /** Podział: oderwany mniejszy stwór obok. */
  oderwij?: (s: Slime, rodzaj: string) => void;
  toast?: (t: string, ms?: number) => void;
  /** „Bez pająków”: sieć rysowana jako włóczka. */
  wloczka?: () => boolean;
  /** Etap 2b: bohater stoi w rdzy – jego ciosy tępią broń szybciej (tryby ze zużyciem). */
  rdza?: (ms: number) => void;
  /** Etap 2b: bohater w chmurze Zasłony – ekran ciemnieje wokół niego. */
  zaslona?: (kolor: 'sadza' | 'para' | 'kurz', ms: number) => void;
  /** Tryb Rodzinny (dachowce tylko syczą i uciekają). */
  rodzinny?: () => boolean;
  /** Etap 3a: Odrzut – bohater odlatuje od `from` o `metry` (krótkie ogłuszenie `ms`). */
  odrzuc?: (from: { x: number; y: number }, metry: number, ms: number) => void;
  /** Etap 4: Klątwa legendy – stan bohatera z ikoną przy portrecie (nie kumuluje się, odnawia czas). */
  klatwa?: (typ: 'udar' | 'pech', ms: number, sila: number) => void;
}

/** Atak wybrany przez serwer (walka drużyny, docs/sql/party_wrogowie.sql). Czasy w zegarze sceny, punkty na mapie. */
export interface AktSerwera {
  seq: number; a: string; od: number; cios: number;
  x: number; y: number; cel: { x: number; y: number };
  /** Dokąd dobiegnie (ściana po drodze już policzona). */
  meta?: { x: number; y: number };
  przerwany?: boolean;
}

type Stan = 'patrol' | 'podejscie' | 'czeka' | 'zapowiedz' | 'atak' | 'odpoczynek' | 'powrot' | 'podziemia' | 'kradnie' | 'ucieka';
type Atak = 'doskok' | 'klin' | 'skok' | 'rzut' | 'taran' | 'tupniecie' | 'rogi' | 'szarza' | 'ugryz' | 'kopanie' | 'wynurz' | 'siec' | 'budzenie' | 'zamach' | 'zaslona' | 'pancerz' | 'wezwanie';
/** Sztuczki zapowiadane NA stworze (poza, energia, czerwona mgiełka), nigdy znakiem na ziemi (decyzja właściciela 13.12.2026). */
const NA_STWORZE: Atak[] = ['siec', 'kopanie', 'budzenie', 'zaslona', 'pancerz', 'wezwanie'];

interface Strefa { ogien?: boolean; tik?: number; obr?: number; szron?: boolean; korzenie?: boolean; typ: 'siec' | 'kaluza' | 'zaslona'; x: number; y: number; r: number; od: number; do: number; trzymala?: boolean; spowolnienie: number; rdza?: boolean; kolor?: 'sadza' | 'para' | 'kurz' }

interface Pocisk {
  x: number; y: number; vx: number; vy: number; zostalo: number; obrazenie: number; r: number;
  /** Kłąb sieci: leci do punktu i tam staje się siecią (nie rani). */
  siec?: { x: number; y: number };
  /** Laska dynamitu (rabusie, etap 6): leci do punktu, tam wybucha i zostawia płonącą plamę. */
  wybuch?: { x: number; y: number };
}

const M = PX_PER_M;
/** Attacks whose direction follows the hero in the first part of the wind-up. */
const SLEDZACE = new Set<string>(['doskok', 'skok', 'klin', 'ugryz', 'zamach', 'rogi', 'rzut', 'taran', 'szarza']);
// Telegraphs (owner, 20 Nov 2026: red areas looked technical): an ordinary creature's blow is a dark shadow on the
// ground with a dusty edge that darkens as it comes and flashes a warm rim just before it lands; a boss's special
// is cracked ground glowing amber. Same shapes and timing as before – they still show where the blow will land.
const CIEN = 0x1e1a24;
const PYL = 0xd8c39a;
const BLYSK = 0xffe2a0;
const BURSZTYN = 0xffa53a;
const ZAR = 0x7a2e0a;

export class StworAI {
  private stan: Stan = 'patrol';
  private until = 0;
  private atak: Atak = 'doskok';
  private cel = new Phaser.Math.Vector2();
  private kat = 0;
  private trafil = false;
  private rezerwacja: 'wrecz' | 'dystans' | null = null;
  private gfx: Phaser.GameObjects.Graphics;
  private gfxPociski: Phaser.GameObjects.Graphics;
  private ostatnio = { x: 0, y: 0, od: 0 };
  private pociski: Pocisk[] = [];
  private skokGotowyOd = 0;
  private taranGotowyOd = 0;
  private seenProvocation = -Infinity;
  private patrolSign = 1;
  private krazenie = Math.random() < 0.5 ? 1 : -1;
  private readonly P: ProfilStwora;
  private readonly taktyka?: TaktykaFali;
  private readonly powrotFali?: PowrotFali;
  private gfxStrefy: Phaser.GameObjects.Graphics;
  /** Chmury Zasłony – nad stworami (zasłaniają je do cienia). */
  private gfxChmury: Phaser.GameObjects.Graphics;
  private rdzaGotowaOd = 0;
  private szadzPowiedziana = false;
  private syczal = false;
  private strefy: Strefa[] = [];
  private ogienPowiedziany = false;
  private gotoweOd: Partial<Record<Atak, number>> = {};
  /** Wezwanie: ile razy już wołał; od kiedy walczy (nie woła w pierwszej chwili). */
  private wezwano = 0;
  private widzialOd = 0;
  private niesie?: Phaser.GameObjects.Image;
  private lup?: Phaser.GameObjects.Image;
  private nora?: { x: number; y: number };
  private ostatniCios = -Infinity;
  private progPodzialu = 0;
  private podDo = 0;
  /** Cel pod ziemią zwykłego kopacza: miejsce bohatera w chwili zakopania (sunie prosto, nie skręca). */
  private celPod?: { x: number; y: number };
  /** Mnożnik ciosów (słabszy na 1. poziomie wroga – profil slabszyNaPoziomie1); ustalany przy pierwszym update. */
  private oslab = 1;
  private oslabUstalone = false;
  private rana(from: Phaser.Math.Vector2, obrazenie: number, fizyczne?: boolean) {
    if (this.taktyka && !this.taktyka.koordynacja.pierwszyCios(this.h.scene.time.now)) return;
    this.h.hurt(from, obrazenie * this.oslab, fizyczne);
  }
  private naFlance = false;
  private hp0: number;
  private szalOgloszony = false;
  private kradziezOdpoczynek = 0;
  private soundStops: (() => void)[] = [];
  private silence() { for (const stop of this.soundStops) stop(); this.soundStops = []; }
  private audible = () => this.s.active && !this.s.isDead && this.s.visible && !this.s.isDazed(this.h.scene.time.now)
    && Math.hypot(this.s.x - this.h.player.x, this.s.y - this.h.player.y) < 180;

  constructor(
    private h: StworHost,
    private s: Slime,
    /** Środek i promień terytorium (px) – za nim przerywa i wraca. */
    private home: { x: number; y: number; r: number; krazy?: number; patrol?: {x:number;y:number} },
    profil: ProfilStwora,
    /** Decyzje podejmuje serwer drużyny: tu tylko zapowiedź, ruch ataku, pociski, strefy i sprawdzenie, czy trafił TEGO bohatera. */
    private zdalny?: { oslab: number },
  ) {
    if (h.fala && h.fala.udzial.plan.fala > 1) {
      this.taktyka = h.fala;
      this.powrotFali = new PowrotFali();
      // Rejestr B03 przywraca już przeskalowane HP, także po zmianie roli kopacza.
      this.oslabUstalone = true;
      if (profil.rodzaj === 'wynurzenie' && s.poziomWroga <= 1) this.oslab = profil.slabszyNaPoziomie1 ?? 1;
      profil = profilFali(profil, h.fala);
      if (profil.rodzaj === 'dystans') h.fala.koordynacja.strzelec(h.fala.udzial, s);
    }
    this.P = profil;
    this.gfx = h.scene.add.graphics().setDepth(1_000_000);
    this.gfxPociski = h.scene.add.graphics().setDepth(1_000_001);
    // Sieć i kałuża leżą na ziemi, pod stworami (jak ślady scenek).
    this.gfxStrefy = h.scene.add.graphics().setDepth(-1e7 + 0.8);
    this.gfxChmury = h.scene.add.graphics().setDepth(999_500);
    this.hp0 = s.hp;
    if (zdalny) { this.oslab = zdalny.oslab; this.oslabUstalone = true; }
    if (profil.rodzaj === 'boss') s.heavy = true;
    if (profil.sztuczki?.mimikra && !zdalny) s.mimikra = true;
    if (profil.rodzaj === 'zasadzka') s.setAlpha(profil.ukrycieAlfa);
  }

  /** Szał (elita): poniżej progu życia szybszy i krócej odpoczywa. */
  private get szal() {
    const z = this.P.sztuczki?.szal;
    return !!z && this.s.hp > 0 && this.s.hp / Math.max(this.hp0, this.s.hp) < z.progHp;
  }

  /** Prędkość chodu m/s z szałem. */
  private get v() {
    return this.P.predkosc * (this.szal ? this.P.sztuczki!.szal!.predkosc : 1);
  }

  /** Chasing / attacking counts as a fight; retreating home does not. */
  get inCombat() {
    return this.s.active && !this.s.isDead && this.stan !== 'patrol' && this.stan !== 'powrot';
  }

  get rodzaj() {
    return this.P.rodzaj;
  }

  // Keep the announced origin and trajectory intact until contact is over.
  get zajetyAtakiem() {
    return this.stan === 'zapowiedz' || this.stan === 'atak' || this.stan === 'podziemia';
  }

  get returning() { return this.stan === 'powrot'; }

  get stanFali() {
    if (!this.taktyka) return undefined;
    return { stan: this.stan, atak: this.atak, rezerwacja: this.rezerwacja,
      doMs: this.until, rola: this.taktyka.udzial.czlonek.rola };
  }

  destroy() {
    this.silence();
    // Zabity ze zdobyczą: oddaje łup z premią; zniknął (poza zasięgiem): łup zostaje tam, gdzie był.
    if (this.niesie) {
      if (this.s.isDead) this.h.oddaj?.(this.niesie, this.s.x, this.s.y, this.P.sztuczki?.kradziez?.premiaZlota ?? 0);
      else this.h.zostawWNorze?.(this.niesie, this.s.x, this.s.y);
      this.niesie = undefined;
    }
    if (this.s.podZiemia) { this.s.podZiemia = false; this.s.setAlpha(1); }
    this.gfx.destroy();
    this.gfxPociski.destroy();
    this.gfxStrefy.destroy();
    this.gfxChmury.destroy();
    this.s.pancerzDo = 0;
    this.strefy = [];
    this.pociski = [];
    this.zwolnijRezerwacje();
    this.taktyka?.koordynacja.usun(this.taktyka.udzial);
  }

  // -------------------------------------------------------------- walka drużyny: decyzje serwera, pokaz i trafienia kodem solo

  private akt?: AktSerwera;
  private bylAkt = false;
  /** Po biegu wróg czeka na końcu linii, aż dojdzie wiadomość, że serwer też go tam ma. */
  private poBieguDo = 0;
  /** Bohater, w którego celuje atak: solo zawsze ten na ekranie, w drużynie punkt podany przez serwer. */
  private punktCelu(): { x: number; y: number } { return this.zdalny && this.akt ? this.akt.cel : this.h.player; }

  /** Nowy stan z serwera. `walczy` = goni albo atakuje; `pod` = jest pod ziemią. */
  serwer(a: AktSerwera | null, st: { walczy: boolean; pod: boolean; kopiec: boolean; pancerzDo: number; pancerzKat: number; hpMax: number }) {
    const s = this.s, now = this.h.scene.time.now;
    this.hp0 = st.hpMax;
    s.mimikra = st.kopiec;
    s.pancerzDo = st.pancerzDo; s.pancerzKat = st.pancerzKat; s.pancerzKolce = this.P.sztuczki?.pancerz?.kolce ?? 0;
    if (this.stan === 'patrol' || this.stan === 'podejscie') this.stan = st.walczy ? 'podejscie' : 'patrol';
    if (a && a.seq !== this.akt?.seq) {
      const przedtem = this.akt;
      this.akt = a;
      // Spóźniony (dołączenie w połowie walki, długa cisza w sieci): ten atak już się skończył.
      if (!a.przerwany && a.cios > now - 400) {
        if (s.podZiemia && a.a !== 'wynurz') this.wynurzTu();
        if (przedtem && this.stan === 'zapowiedz') this.gfx.clear();
        this.bylAkt = true;
        this.zacznij(a.od, a.a as Atak);
        this.until = a.cios;
        if (s.modelAttack) { s.modelAttack.end += a.cios - s.modelAttack.contact; s.modelAttack.contact = a.cios; }
      }
    } else if (a) {
      this.akt = a;
      if (a.przerwany && (this.stan === 'zapowiedz' || this.stan === 'atak')) {
        this.silence(); this.gfx.clear(); s.modelAttack = undefined;
        this.stan = 'odpoczynek';
      } else if (this.stan === 'zapowiedz') {
        // Kierunek śledzi cel, dopóki serwer go nie zablokuje; piorun mógł wydłużyć zamach.
        this.cel.set(a.cel.x, a.cel.y);
        this.kat = Math.atan2(a.cel.y - a.y, a.cel.x - a.x);
        this.until = a.cios;
        if (s.modelAttack) { s.modelAttack.end += a.cios - s.modelAttack.contact; s.modelAttack.contact = a.cios; s.modelAttack.aim = this.kat; }
      }
    }
    // Zgubiona wiadomość nie może zostawić nikogo na zawsze pod ziemią ani na wierzchu.
    const kopie = this.stan === 'zapowiedz' && (this.atak === 'kopanie' || this.atak === 'wynurz') || this.stan === 'podziemia' && !!this.akt && now < this.akt.cios + 1200;
    const pod = st.pod && this.akt?.a !== 'wynurz';
    if (!kopie && s.podZiemia !== pod) {
      if (pod) { s.podZiemia = true; s.setAlpha(0); this.stan = 'podziemia'; } else { this.wynurzTu(); if (this.stan === 'podziemia') this.stan = 'odpoczynek'; }
    }
  }

  get biegnie() { return this.stan === 'atak'; }

  /** Miejsce wroga w trakcie ataku (bieg po zapowiedzianej linii); poza nim prowadzi go pozycja z serwera. */
  miejsceAtaku(now: number): { x: number; y: number } | null {
    const a = this.akt;
    if (!a) return null;
    if (this.stan === 'zapowiedz') return now > this.until - 120 || this.atak === 'wynurz' ? a : null;
    if (this.stan !== 'atak') return now < this.poBieguDo && !a.przerwany && this.stan !== 'podziemia' ? a.meta ?? a : null;
    const m = a.meta ?? a, f = Phaser.Math.Clamp((now - a.cios) / Math.max(1, this.until - a.cios), 0, 1);
    return { x: a.x + (m.x - a.x) * f, y: a.y + (m.y - a.y) * f };
  }

  private zdalnie(now: number, dt: number) {
    const s = this.s, p = this.h.player, P = this.P;
    this.lotPociskow(dt);
    this.strefyTick(now);
    if (this.szal) {
      if (!this.szalOgloszony) { this.szalOgloszony = true; this.h.toast?.(`${s.kind.name} ${SZTUCZKI_TEKSTY.szal}`, 1800); }
      if (Math.floor(now / 160) % 2 === 0) s.setTint(0xff7a6a); else s.clearTint();
    }
    const dist = Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y);
    switch (this.stan) {
      case 'patrol':
      case 'podejscie':
        if (P.rodzaj === 'zasadzka' && !s.podZiemia) { s.setAlpha(this.bylAkt || now - s.modelHitAt < 4000 ? 0.85 : P.ukrycieAlfa); if (!s.mimikra) this.szelest(now); }
        return;
      case 'zapowiedz':
        // Gra stała (okno, wychodzenie z nory): cios sprzed chwili już nie spada na bohatera.
        if (now > this.until + 500) { this.gfx.clear(); this.stan = 'odpoczynek'; if (this.atak === 'wynurz') this.wynurzTu(); return; }
        this.rysujZapowiedz(now);
        if (now >= this.until) this.uderz(this.until);
        return;
      case 'atak':
        this.trwaAtak(now, dist);
        return;
      case 'podziemia': {
        const g = this.gfx;
        g.clear();
        g.fillStyle(this.koloryTerenu()[2], 0.85);
        for (let i = 0; i < 3; i++) g.fillCircle(s.x + Math.sin(now / 60 + i) * 1.2 * (i + 1), s.y, 2.2 - i * 0.5);
        return;
      }
      default:
        this.stan = 'podejscie';
    }
  }

  private zwolnijRezerwacje() {
    if (!this.rezerwacja) return;
    if (this.taktyka) this.taktyka.koordynacja.zwolnij(this.taktyka.udzial);
    else this.h.zwolnij(this.rezerwacja);
    this.rezerwacja = null;
  }

  /** Stan pościgu dotyczy tylko żywego aktora. Powrót do bezpiecznego punktu
   * wejścia nie zmienia rangi ani HP i nie zamyka serii w rejestrze B03. */
  private pilnujMiejsca(now: number, dist: number, f: TaktykaFali) {
    const s = this.s, p = this.h.player, { miejsce, czlonek } = f.udzial;
    const wZasiegu = Math.hypot(p.x - miejsce.x, p.y - miejsce.y) <= czlonek.poscigM * M;
    const przyWejsciu = Math.hypot(p.x - s.home.x, p.y - s.home.y) <= 10 * M;
    const widzi = dist <= (this.inCombat ? this.P.gubiM : this.P.wzrokM) * M;
    if ((wZasiegu || przyWejsciu) && widzi) {
      if (this.stan === 'powrot') this.stan = 'patrol';
      return false;
    }
    if (this.inCombat) {
      this.silence();
      this.zwolnijRezerwacje();
      if (s.podZiemia) this.wynurzTu();
      this.gfx.clear();
      s.modelAttack = undefined;
    }
    s.chasing = false;
    if (Math.hypot(s.x - s.home.x, s.y - s.home.y) < M) {
      this.powrotFali?.wyczysc();
      this.stan = 'patrol';
      s.vel.set(0, 0);
    } else {
      this.stan = 'powrot';
      if (s.ogluszony(now) || s.isDazed(now)) s.vel.set(0, 0);
      else {
        const cel = this.h.przejscie?.(s.x, s.y, s.home.x, s.home.y) ?? this.powrotFali?.cel(s, s.home, M) ?? s.home;
        this.idz(cel.x, cel.y, this.v);
      }
    }
    return true;
  }

  /** Pociski lecą dalej także po śmierci rzucającego? Nie – znikają z nim (destroy). */
  update(now: number, dt: number) {
    if (this.zdalny) return this.zdalnie(now, dt);
    const s = this.s, p = this.h.player, P = this.P;
    if (!this.oslabUstalone) {
      this.oslabUstalone = true;
      if (P.rodzaj === 'wynurzenie' && (P.slabszyNaPoziomie1 || P.zyciePoSkalowaniu)) {
        this.oslab = s.poziomWroga <= 1 ? P.slabszyNaPoziomie1 ?? 1 : 1;
        s.ustalZycie(this.oslab * (P.zyciePoSkalowaniu ?? 1));
        this.hp0 = s.hp;
      }
    }
    this.lotPociskow(dt);
    this.strefyTick(now);
    const dist = Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y);
    if (this.sztuczkiTick(now, dist)) return;
    const odDomu = Phaser.Math.Distance.Between(s.x, s.y, this.home.x, this.home.y);
    if (s.lastProvokedAt > this.seenProvocation) {
      this.seenProvocation = s.lastProvokedAt;
      // Enough time to cover the whole shot distance, also at the rare level 20.
      s.pursuitUntil = Math.max(s.pursuitUntil, now + dist / Math.max(1, P.predkosc * M) * 1000 + 15000);
    }
    const provoked = now < s.pursuitUntil;
    // Gracz, który tylko przechodzi obok, może odejść. Bezpośrednio trafiony
    // wróg nadal odpowiada na ostrzał spoza zasięgu wzroku. B03 przerywa przy odwrocie.
    if (this.taktyka) {
      if (!provoked && this.pilnujMiejsca(now, dist, this.taktyka)) return;
      this.powrotFali?.zanotuj(s, M);
      if (provoked && !this.inCombat) this.widzialOd = now;
    }
    // In a fight (attacking, about to strike, close and coming): its name and life bar show (report #13).
    if (this.stan === 'zapowiedz' || this.stan === 'atak' || (this.stan === 'podejscie' && dist < 60 * M)) s.walkaDo = Math.max(s.walkaDo, this.h.scene.time.now + 4000);
    if (provoked && (this.stan === 'patrol' || this.stan === 'powrot')) this.stan = 'podejscie';
    s.chasing = this.inCombat;
    if (this.stan === 'patrol' || this.stan === 'powrot') this.widzialOd = now;

    // Ogłuszony ciosem bohatera / esencją: przerywa wszystko (odrzut prowadzi Slime).
    if (s.ogluszony(now) || s.isDazed(now)) {
      if (this.stan === 'zapowiedz' || this.stan === 'atak' || this.stan === 'podziemia') {
        if (s.podZiemia) this.wynurzTu();
        this.silence();
        s.modelAttack = undefined;
        this.gfx.clear();
        this.zwolnijRezerwacje();
        this.stan = 'odpoczynek';
        this.until = now + 400;
      }
      if (s.isDazed(now)) s.vel.set(0, 0);
      return;
    }

    // Lightning (walka/magiaZywiolow.ts): a slowed attack pace stretches the wind-up and the rest.
    const tempo = s.tempoAtaku(now);
    if (tempo < 1 && (this.stan === 'zapowiedz' || this.stan === 'odpoczynek')) {
      const dalej = dt * 1000 * (1 - tempo);
      this.until += dalej;
      if (this.stan === 'zapowiedz' && s.modelAttack) { s.modelAttack.contact += dalej; s.modelAttack.end += dalej; }
    }

    if (!this.taktyka && !provoked && this.stan !== 'patrol' && this.stan !== 'powrot' && this.stan !== 'kradnie' && this.stan !== 'ucieka' && odDomu > this.home.r * 1.3) {
      this.silence();
      s.modelAttack = undefined;
      this.zwolnijRezerwacje();
      this.gfx.clear();
      this.stan = 'powrot';
    }

    switch (this.stan) {
      case 'patrol':
        s.vel.set(0, 0);
        // Running round something they guard (Elzet 10's cog by the Lidl): a slow circle about home.
        if (this.home.patrol) {
          const p = this.home.patrol;
          const tx = this.home.x + p.x * this.patrolSign, ty = this.home.y + p.y * this.patrolSign;
          if (Math.hypot(s.x-tx, s.y-ty) < 2) this.patrolSign *= -1;
          else this.idz(tx, ty, P.predkosc * 0.56);
        } else if (this.home.krazy) {
          const dx = s.x - this.home.x, dy = s.y - this.home.y, d = Math.hypot(dx, dy) || 1;
          const v = P.predkosc * M * 0.55, radial = Phaser.Math.Clamp((this.home.krazy - d) / (3 * M), -1, 1);
          s.vel.set((-dy / d + (dx / d) * radial) * v, (dx / d + (dy / d) * radial) * v);
        }
        if (P.rodzaj === 'zasadzka') this.szelest(now);
        if (!s.ignoresTraveller && dist < P.wzrokM * M) this.stan = 'podejscie';
        return;

      case 'podziemia':
        this.podZiemiaTick(now, dist);
        return;

      case 'kradnie':
      case 'ucieka':
        this.kradziezTick(now);
        return;

      case 'powrot': {
        if (odDomu < 8 * M) {
          s.vel.set(0, 0);
          this.stan = 'patrol';
          return;
        }
        const wb = this.h.przejscie?.(s.x, s.y, this.home.x, this.home.y);
        this.idz(wb ? wb.x : this.home.x, wb ? wb.y : this.home.y, this.v);
        if (odDomu < this.home.r * 0.9 && dist < P.wzrokM * M * 0.8) this.stan = 'podejscie';
        return;
      }

      case 'podejscie':
      case 'czeka': {
        if (!provoked && dist > P.gubiM * M) {
          s.vel.set(0, 0);
          this.stan = 'patrol';
          return;
        }
        // Za palisadą: najpierw do bramy, bez doskoku w ścianę.
        const obejdz = this.h.przejscie?.(s.x, s.y, this.h.player.x, this.h.player.y);
        if (obejdz) {
          this.stan = 'podejscie';
          this.idz(obejdz.x, obejdz.y, this.v);
          return;
        }
        const f = this.taktyka;
        const atak = f && !this.gotowyWFali(f, now, dist) ? null : this.wybierzAtak(now, dist);
        if (atak) {
          const typ = atak === 'rzut' || atak === 'siec' || (atak === 'zaslona' && !P.sztuczki?.zaslona?.naSobie) ? 'dystans' : atak === 'pancerz' || atak === 'wezwanie' ? null : 'wrecz';
          if (!typ) { this.zacznij(now, atak); return; }
          if (f ? f.koordynacja.rezerwuj(f.udzial, typ, now, !!this.h.rodzinny?.())
            : this.h.rezerwuj(typ, P.rodzaj === 'boss')) {
            this.rezerwacja = typ;
            this.zacznij(now, atak);
            return;
          }
          this.stan = 'czeka';
        } else if (this.stan === 'czeka') this.stan = 'podejscie';
        this.ustaw(now, dist);
        return;
      }

      case 'zapowiedz':
        s.vel.set(0, 0);
        // Cel śledzony przez pierwsze 60% zapowiedzi, potem kierunek zablokowany: biegnący w kółko nie jest już
        // bezpieczny, unik w porę nadal działa (właściciel, 22.12.2026). Rodzinny: jak dawniej, od startu.
        if (SLEDZACE.has(this.atak) && !this.h.rodzinny?.() && this.until - now > this.zapowiedzMs() * 0.4) {
          this.cel.set(this.h.player.x, this.h.player.y);
          this.kat = Math.atan2(this.h.player.y - s.y, this.h.player.x - s.x);
          if (s.modelAttack) s.modelAttack.aim = this.kat;
        }
        this.rysujZapowiedz(now);
        if (now >= this.until) this.uderz(now);
        return;

      case 'atak':
        this.trwaAtak(now, dist);
        return;

      case 'odpoczynek':
        s.vel.set(0, 0);
        if (P.rodzaj === 'zasadzka' && now >= this.until - 300) s.setAlpha(0.85);
        if (now >= this.until) {
          this.zwolnijRezerwacje();
          this.stan = provoked || dist < P.gubiM * M ? 'podejscie' : 'patrol';
        }
        return;
    }
  }

  // -------------------------------------------------------------- decyzje

  private gotowe(a: Atak, now: number) { return now >= (this.gotoweOd[a] ?? 0); }

  private gotowyWFali(f: TaktykaFali, now: number, dist: number) {
    const u = f.udzial, czas = now - this.widzialOd;
    if (czas < u.czlonek.pierwszyAtakPoMs) return false;
    // Skrzydłowy nie próbuje obchodzić nieprzekraczalnej przeszkody w nieskończoność.
    if (!skrzydlo(u) || dist < 3 * M || czas > 2200) return true;
    const cel = f.koordynacja.cel(u, this.h.player, dist, M);
    return Math.hypot(this.s.x - cel.x, this.s.y - cel.y) < dist * 0.6;
  }

  private wybierzAtak(now: number, dist: number): Atak | null {
    const P = this.P, d = dist / M;
    // Wezwanie (elity): woła pomocników, najwyżej `maks` razy, gdy bohater jest blisko.
    const wz = P.sztuczki?.wezwanie;
    if (wz && d <= wz.odM && this.wezwano < wz.maks && this.gotowe('wezwanie', now) && now - this.widzialOd > 1500) return 'wezwanie';
    // Sieć (sztuczka): z dystansu, po czystej linii, co `coMs`.
    const sc = P.sztuczki?.siec;
    if (sc && d >= sc.odM && d <= sc.zasiegM && this.gotowe('siec', now) && this.czystaLinia()) return 'siec';
    // Pancerz: gdy bohater blisko i niedawno trafił (albo czasem bez tego).
    const pz = P.sztuczki?.pancerz;
    if (pz && d <= pz.odM && this.gotowe('pancerz', now) && (now - this.s.modelHitAt < 1500 || Math.random() < 0.01)) return 'pancerz';
    // Zasłona: chmura w miejsce bohatera (po czystej linii) albo wokół siebie.
    const zs = P.sztuczki?.zaslona;
    if (zs && d >= zs.odM && d <= zs.zasiegM && this.gotowe('zaslona', now) && (zs.naSobie || this.czystaLinia())) return 'zaslona';
    if (P.rodzaj === 'taran') return d <= P.zamach.zasiegM ? 'zamach' : null;
    if (P.rodzaj === 'szarza') {
      if (d <= P.ugryz.zasiegM) return 'ugryz';
      if (d >= P.szarza.odM && d <= P.szarza.zasiegM && this.gotowe('szarza', now) && this.czystaLinia()) return 'szarza';
      return null;
    }
    if (P.rodzaj === 'wynurzenie') {
      if (d <= P.klin.zasiegM) return 'klin';
      if (d >= P.kopanie.odM && this.gotowe('kopanie', now)) return 'kopanie';
      return null;
    }
    if (P.rodzaj === 'zasadzka') {
      if (d <= P.doskok.zasiegM && (this.naFlance || d < 3)) return 'doskok';
      return null;
    }
    if (P.rodzaj === 'dystans') {
      if (d > P.rzut.zasiegM || d < P.uciekaOdM * 0.6) return null;
      return this.czystaLinia() ? 'rzut' : null;
    }
    if (P.rodzaj === 'boss') {
      if (d <= P.rogi.zasiegM) return Math.random() < 0.5 ? 'rogi' : 'tupniecie';
      if (d <= P.tupniecie.promienM * 0.8) return 'tupniecie';
      if (d <= P.taran.zasiegM && now >= this.taranGotowyOd) return 'taran';
      return null;
    }
    if (P.rodzaj !== 'doskok') return null;
    if (P.klin && d <= P.klin.zasiegM) return 'klin';
    if (P.skok && d >= P.skok.odM && d <= P.skok.zasiegM && now >= this.skokGotowyOd) return 'skok';
    if (d <= P.doskok.zasiegM) return 'doskok';
    return null;
  }

  /** Bez zgody na atak: podchodzi, krąży wokół bohatera w odstępach albo (dystans) trzyma dystans. */
  private ustaw(now: number, dist: number) {
    const s = this.s, p = this.h.player, P = this.P;
    let chce: number;
    if (P.rodzaj === 'zasadzka') { this.flanka(); return; }
    if (P.rodzaj === 'dystans') chce = ((P.trzymaM[0] + P.trzymaM[1]) / 2) * M;
    else if (P.rodzaj === 'boss') chce = P.rogi.zasiegM * 0.7 * M;
    else if (P.rodzaj === 'szarza') chce = (this.gotowe('szarza', now) ? P.szarza.odM + 4 : P.ugryz.zasiegM * 0.8) * M;
    else if (P.rodzaj === 'wynurzenie') chce = P.klin.zasiegM * 0.8 * M;
    else if (P.rodzaj === 'taran') chce = P.zamach.zasiegM * 0.75 * M;
    else chce = (this.stan === 'czeka' ? P.doskok.zasiegM * 1.25 : P.doskok.zasiegM * 0.8) * M;
    // Rój: krąży ciaśniej i nerwowo (częste zmiany kierunku).
    if (P.roj && Math.random() < 0.03) this.krazenie = -this.krazenie;
    const dx = s.x - p.x, dy = s.y - p.y, len = Math.hypot(dx, dy) || 1;
    const nx = dx / len, ny = dy / len;
    // Promieniowo: do pożądanej odległości; stycznie: powolne krążenie (gdy już blisko).
    const radial = Phaser.Math.Clamp((chce - dist) / (6 * M), -1, 1);
    const blisko = Math.abs(dist - chce) < 6 * M || this.stan === 'czeka';
    const tang = blisko ? 0.45 : 0;
    if (!this.taktyka && Math.random() < 0.004) this.krazenie = -this.krazenie;
    let vx = nx * radial + -ny * tang * this.krazenie;
    let vy = ny * radial + nx * tang * this.krazenie;
    if (this.taktyka) {
      const { udzial, koordynacja } = this.taktyka;
      const cel = koordynacja.cel(udzial, p, chce, M);
      if (this.h.wolne && !this.h.wolne(cel.x, cel.y)) {
        // Zachowaj dystans także przy ścianie.
        vx = nx * radial;
        vy = ny * radial;
      } else {
        vx = (cel.x - s.x) / (3 * M);
        vy = (cel.y - s.y) / (3 * M);
      }
    }
    // Odstępy od innych.
    for (const o of this.h.inni(s)) {
      const ox = s.x - o.x, oy = s.y - o.y, od = Math.hypot(ox, oy);
      if (od > 0.1 && od < 5 * M) {
        vx += (ox / od) * (1 - od / (5 * M)) * 1.2;
        vy += (oy / od) * (1 - od / (5 * M)) * 1.2;
      }
    }
    const vl = Math.hypot(vx, vy);
    if (vl < 0.08) {
      s.vel.set(0, 0);
      return;
    }
    const v = this.v * M * Math.min(1, vl);
    s.vel.set((vx / vl) * v, (vy / vl) * v);
    void now;
  }

  /** Zasadzka: zachodzi bohatera z boku (prostopadle do tego, gdzie patrzy), dopiero stamtąd skacze. */
  private flanka() {
    const s = this.s, p = this.h.player, P = this.P;
    if (P.rodzaj !== 'zasadzka') return;
    const k = this.h.kierunek?.() ?? { x: 0, y: 1 };
    const kl = Math.hypot(k.x, k.y) || 1;
    // Bok bliższy pająkowi (lewy lub prawy względem spojrzenia), trochę z tyłu.
    const bx = -k.y / kl, by = k.x / kl;
    const strona = (s.x - p.x) * bx + (s.y - p.y) * by >= 0 ? 1 : -1;
    const tx = p.x + (bx * strona * 0.95 - (k.x / kl) * 0.3) * P.flankaM * M;
    const ty = p.y + (by * strona * 0.95 - (k.y / kl) * 0.3) * P.flankaM * M;
    this.naFlance = Math.hypot(s.x - tx, s.y - ty) < 2.5 * M;
    if (this.naFlance) { s.vel.set(0, 0); return; }
    // Krok wokół bohatera (nie przez niego): gdy blisko, najpierw odsuń się na promień flanki.
    const odB = Math.hypot(s.x - p.x, s.y - p.y);
    if (odB < P.flankaM * 0.7 * M) return this.idz(s.x + (s.x - p.x), s.y + (s.y - p.y), this.v);
    this.idz(tx, ty, this.v * 1.1);
  }

  private idz(x: number, y: number, predkoscMs: number) {
    const d = new Phaser.Math.Vector2(x - this.s.x, y - this.s.y);
    if (d.lengthSq() < 1) return this.s.vel.set(0, 0);
    d.normalize().scale(predkoscMs * M);
    this.s.vel.set(d.x, d.y);
  }

  private czystaLinia() {
    const s = this.s, p = this.h.player;
    const n = Math.ceil(Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y) / 4);
    for (let i = 1; i < n; i++) if (this.h.sciana(s.x + ((p.x - s.x) * i) / n, s.y + ((p.y - s.y) * i) / n)) return false;
    return true;
  }

  private zacznij(now: number, atak: Atak) {
    this.silence();
    const s = this.s, p = this.punktCelu(), P = this.P;
    this.atak = atak;
    this.stan = 'zapowiedz';
    this.cel.set(p.x, p.y);
    this.kat = Math.atan2(p.y - s.y, p.x - s.x);
    s.vel.set(0, 0);
    this.until = now + this.zapowiedzMs();
    if (P.rodzaj === 'zasadzka') s.setAlpha(1);
    if (atak === 'budzenie') { s.mimikra = false; this.h.toast?.(s.kindId === 'skrzyniak' ? SZTUCZKI_TEKSTY.skrzynia : s.kindId === 'kamiennik' ? SZTUCZKI_TEKSTY.glaz : SZTUCZKI_TEKSTY.kopiec, 1600); }
    if (atak === 'wynurz') this.kat = 0;
    const clip = atak === 'rzut' ? 'throw' : atak === 'taran' || atak === 'szarza' ? 'charge' : atak === 'tupniecie' ? 'stomp'
      : atak === 'rogi' ? 'horns' : atak === 'skok' ? (s.skokBandytow ? 'attack' : 'pounce') : atak === 'klin' ? 'bite'
      : atak === 'doskok' && (s.kindId === 'wilk' || s.kindId === 'warg') ? 'lunge'
      : s.kindId === 'wodnik' || s.kindId === 'driada' ? 'cast' : 'attack';
    const motionMs = atak === 'szarza' && P.rodzaj === 'szarza' ? P.szarza.dlugoscM / P.szarza.predkosc * 1000
      : atak === 'taran' && P.rodzaj === 'boss' ? P.taran.dlugoscM / P.taran.predkosc * 1000
      : atak === 'skok' && P.rodzaj === 'doskok' && P.skok ? P.skok.ms
      : atak === 'doskok' && P.rodzaj === 'doskok' ? P.doskok.ms : 350;
    s.modelAttack = { clip, start: now, contact: this.until, end: this.until + motionMs, aim: this.kat };
    if (s.kindId === 'wilk' || s.kindId === 'warg') {
      const stop = this.h.sounds?.at('wolf-growl', 0, this.audible);
      if (stop) this.soundStops.push(stop);
    }
    if (atak === 'skok' && P.rodzaj === 'doskok' && P.skok) this.skokGotowyOd = now + P.skok.coMs;
    if (atak === 'taran' && P.rodzaj === 'boss') this.taranGotowyOd = now + P.taran.coMs;
    if (atak === 'szarza' && P.rodzaj === 'szarza') this.gotoweOd.szarza = now + P.szarza.coMs;
    if (atak === 'kopanie' && P.rodzaj === 'wynurzenie') this.gotoweOd.kopanie = now + P.kopanie.coMs;
    if (atak === 'siec' && P.sztuczki?.siec) this.gotoweOd.siec = now + P.sztuczki.siec.coMs;
    if (atak === 'zaslona' && P.sztuczki?.zaslona) this.gotoweOd.zaslona = now + P.sztuczki.zaslona.coMs;
    if (atak === 'pancerz' && P.sztuczki?.pancerz) this.gotoweOd.pancerz = now + P.sztuczki.pancerz.coMs;
    if (atak === 'wezwanie' && P.sztuczki?.wezwanie) this.gotoweOd.wezwanie = now + P.sztuczki.wezwanie.coMs;
  }

  private zapowiedzMs() {
    const ms = this.bazowaZapowiedzMs();
    return this.taktyka?.koordynacja.zapowiedzMs(ms, !!this.h.rodzinny?.()) ?? ms;
  }

  private bazowaZapowiedzMs() {
    const P = this.P;
    switch (this.atak) {
      case 'szarza': return P.rodzaj === 'szarza' ? P.szarza.zapowiedzMs : 1000;
      case 'ugryz': return P.rodzaj === 'szarza' ? P.ugryz.zapowiedzMs : 800;
      case 'kopanie': return P.rodzaj === 'wynurzenie' ? P.kopanie.zakopMs : 450;
      case 'wynurz': return P.rodzaj === 'wynurzenie' ? P.kopanie.grudkiMs : 900;
      case 'siec': return P.sztuczki?.siec?.zapowiedzMs ?? 1000;
      case 'budzenie': return P.sztuczki?.mimikra?.zapowiedzMs ?? 400;
      case 'zamach': return P.rodzaj === 'taran' ? P.zamach.zapowiedzMs : 1200;
      case 'zaslona': return P.sztuczki?.zaslona?.zapowiedzMs ?? 1100;
      case 'pancerz': return P.sztuczki?.pancerz?.zapowiedzMs ?? 500;
      case 'wezwanie': return P.sztuczki?.wezwanie?.zapowiedzMs ?? 1200;
      case 'doskok': return P.rodzaj === 'doskok' || P.rodzaj === 'zasadzka' ? P.doskok.zapowiedzMs : 600;
      case 'klin': return P.rodzaj === 'doskok' && P.klin ? P.klin.zapowiedzMs : P.rodzaj === 'wynurzenie' ? P.klin.zapowiedzMs : 800;
      case 'skok': return P.rodzaj === 'doskok' && P.skok ? P.skok.zapowiedzMs : 1300;
      case 'rzut': return P.rodzaj === 'dystans' ? P.rzut.zapowiedzMs : 850;
      case 'taran': return P.rodzaj === 'boss' ? P.taran.zapowiedzMs : 1200;
      case 'tupniecie': return P.rodzaj === 'boss' ? P.tupniecie.zapowiedzMs : 1400;
      case 'rogi': return P.rodzaj === 'boss' ? P.rogi.zapowiedzMs : 1000;
    }
  }

  // -------------------------------------------------------------- zapowiedzi (czerwone obszary = prawdziwe trafienie)

  private rysujZapowiedz(now: number) {
    const s = this.s, g = this.gfx, P = this.P;
    g.clear();
    const caly = this.zapowiedzMs();
    const u = Phaser.Math.Clamp(1 - (this.until - now) / caly, 0, 1); // 0 → 1 w trakcie zapowiedzi
    // Sztuczki: zapowiedź na samym stworze – czerwona mgiełka i zbierająca się energia (nie na ziemi).
    if (NA_STWORZE.includes(this.atak)) return this.aura(now, u);
    // Wynurzenie: grudki ziemi w miejscu wyjścia to sama rola (widać je na każdym poziomie trudności).
    if (this.atak === 'wynurz') return this.grudki(now, u);
    if (!(s.skokBandytow && this.atak === 'skok') && this.h.zasiegAtaku && !this.h.zasiegAtaku()) return;
    const puls = 0.55 + 0.35 * Math.sin(now / 90);
    const boss = P.rodzaj === 'boss';
    // Tuż przed uderzeniem krawędź się rozjaśnia (zwykłe) – albo żarzy mocniej (boss).
    const tuz = Phaser.Math.Clamp((u - 0.78) / 0.22, 0, 1);
    const krawedz = boss ? BURSZTYN : tuz > 0 ? BLYSK : PYL;
    const krawedzA = boss ? 0.5 + 0.35 * puls : 0.28 + 0.5 * tuz;
    const tlo = (a: number) => g.fillStyle(CIEN, (boss ? 0.14 : 0.1) * a);
    const postep = () => g.fillStyle(boss ? ZAR : CIEN, boss ? 0.3 : 0.12 + 0.14 * u);
    const a = this.kat;
    // Pęknięcia ziemi bossa: poszarpane linie od stworka, rosnące z zapowiedzią (stałe dla danego ataku).
    const pekniecia = (dl: number, od: number, doK: number) => {
      if (!boss) return;
      const n = 7;
      g.lineStyle(1.2, BURSZTYN, 0.45 + 0.35 * puls);
      for (let i = 0; i < n; i++) {
        const k0 = od + ((doK - od) * (i + 0.5)) / n;
        let x = s.x, y = s.y, k = k0;
        const kroki = 5, L = dl * (0.55 + 0.4 * ((i * 37) % 10) / 10) * u;
        g.beginPath(); g.moveTo(x, y);
        for (let j = 1; j <= kroki; j++) {
          k = k0 + Math.sin(i * 3.1 + j * 1.7) * 0.22;
          x = s.x + Math.cos(k) * L * j / kroki; y = s.y + Math.sin(k) * L * j / kroki;
          g.lineTo(x, y);
        }
        g.strokePath();
      }
    };
    const klin = (dl: number, pol: number) => {
      tlo(1);
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.arc(s.x, s.y, dl, a - pol, a + pol, false);
      g.closePath();
      g.fillPath();
      g.lineStyle(1, krawedz, krawedzA);
      g.strokePath();
      // Wypełnianie od środka – widać, kiedy uderzy.
      postep();
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.arc(s.x, s.y, dl * u, a - pol, a + pol, false);
      g.closePath();
      g.fillPath();
      pekniecia(dl, a - pol, a + pol);
    };
    const pas = (dl: number, szer: number) => {
      const cx = Math.cos(a), cy = Math.sin(a), nx = -cy * szer, ny = cx * szer;
      const pts = [s.x + nx, s.y + ny, s.x + cx * dl + nx, s.y + cy * dl + ny, s.x + cx * dl - nx, s.y + cy * dl - ny, s.x - nx, s.y - ny];
      tlo(1);
      g.fillPoints([0, 2, 4, 6].map((i) => new Phaser.Math.Vector2(pts[i], pts[i + 1])), true);
      g.lineStyle(1, krawedz, krawedzA);
      g.strokePoints([0, 2, 4, 6].map((i) => new Phaser.Math.Vector2(pts[i], pts[i + 1])), true);
      const dl2 = dl * u;
      postep();
      g.fillPoints([[s.x + nx, s.y + ny], [s.x + cx * dl2 + nx, s.y + cy * dl2 + ny], [s.x + cx * dl2 - nx, s.y + cy * dl2 - ny], [s.x - nx, s.y - ny]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
      if (boss) pekniecia(dl, a - 0.12, a + 0.12);
    };
    switch (this.atak) {
      case 'doskok':
        if (P.rodzaj === 'doskok' || P.rodzaj === 'zasadzka') pas((P.doskok.zasiegM + P.doskok.trafienieM) * M + 4, P.doskok.trafienieM * M + 3);
        break;
      case 'klin':
        if (P.rodzaj === 'doskok' && P.klin) klin(P.klin.zasiegM * M, P.klin.polKata);
        if (P.rodzaj === 'wynurzenie') klin(P.klin.zasiegM * M, P.klin.polKata);
        break;
      case 'szarza':
        if (P.rodzaj === 'szarza') pas(P.szarza.dlugoscM * M, P.szarza.szerM * M);
        break;
      case 'ugryz':
        if (P.rodzaj === 'szarza') klin(P.ugryz.zasiegM * M, P.ugryz.polKata);
        break;
      case 'skok':
        if (P.rodzaj === 'doskok' && P.skok) pas(Math.min(P.skok.zasiegM, Phaser.Math.Distance.Between(s.x, s.y, this.cel.x, this.cel.y) / M + 3) * M, 1.2 * M + 3);
        break;
      case 'rzut':
        if (P.rodzaj === 'dystans') {
          // Rzut: przerywana smuga pyłu po ziemi tam, gdzie poleci pocisk.
          const dl = P.rzut.zasiegM * M, r = P.rzut.promienM * M + 3;
          g.lineStyle(2 * r, CIEN, 0.07 + 0.05 * puls);
          g.lineBetween(s.x, s.y, s.x + Math.cos(a) * dl, s.y + Math.sin(a) * dl);
          g.fillStyle(krawedz, krawedzA);
          for (let d = 4; d < dl * u; d += 5) g.fillCircle(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 0.8);
        }
        break;
      case 'taran':
        if (P.rodzaj === 'boss') pas(P.taran.dlugoscM * M, P.taran.szerM * M);
        break;
      case 'tupniecie':
        if (P.rodzaj === 'boss') {
          const R = P.tupniecie.promienM * M;
          tlo(1);
          g.fillCircle(s.x, s.y, R);
          g.lineStyle(1.5, krawedz, krawedzA);
          g.strokeCircle(s.x, s.y, R);
          postep();
          g.fillCircle(s.x, s.y, R * u);
          pekniecia(R, 0, Math.PI * 2);
        }
        break;
      case 'zamach':
        if (P.rodzaj === 'taran') klin(P.zamach.zasiegM * M, P.zamach.polKata);
        break;
      case 'rogi':
        if (P.rodzaj === 'boss') klin(P.rogi.zasiegM * M, P.rogi.polKata);
        break;
    }
  }

  // -------------------------------------------------------------- atak

  private uderz(now: number) {
    const s = this.s, p = this.h.player, cel = this.punktCelu(), P = this.P;
    this.gfx.clear();
    this.trafil = false;
    const wolf = s.kindId === 'wilk' || s.kindId === 'warg';
    const melee = enemyMeleeSound(s.kindId);
    if (wolf) {
      if (this.atak === 'klin') {
        const stop = this.h.sounds?.at('wolf-bite', 0, this.audible); if (stop) this.soundStops.push(stop);
      } else {
        const stop = this.h.sounds?.at('wolf-leap', 0, this.audible); if (stop) this.soundStops.push(stop);
        const sequence = s.modelAttack;
        const jawAt = this.h.attackMarker?.(s) ?? now + ((sequence?.end ?? now + 300) - now) * .27;
        const bite = this.h.sounds?.at('wolf-bite', Math.max(0, jawAt - now),
          () => this.audible() && this.stan === 'atak' && s.modelAttack === sequence);
        if (bite) this.soundStops.push(bite);
      }
    } else if (melee) {
      const stop = this.h.sounds?.at(melee, 0, this.audible); if (stop) this.soundStops.push(stop);
    } else if (this.atak === 'rzut' && (s.kindId === 'glut' || s.kindId === 'wielki_glut')) {
      this.h.sounds?.at('chestnut-throw', 0, this.audible);
    }
    const dir = new Phaser.Math.Vector2(Math.cos(this.kat), Math.sin(this.kat));
    switch (this.atak) {
      case 'doskok':
        if (P.rodzaj !== 'doskok' && P.rodzaj !== 'zasadzka') break;
        this.stan = 'atak';
        this.ostatnio.od = 0;
        this.until = now + P.doskok.ms;
        s.vel.set(dir.x * P.doskok.predkosc * M, dir.y * P.doskok.predkosc * M);
        return;
      case 'skok':
        if (P.rodzaj !== 'doskok' || !P.skok) break;
        this.stan = 'atak';
        this.ostatnio.od = 0;
        this.until = now + P.skok.ms;
        s.vel.set(dir.x * P.skok.predkosc * M, dir.y * P.skok.predkosc * M);
        return;
      case 'taran':
        if (P.rodzaj !== 'boss') break;
        this.stan = 'atak';
        this.ostatnio.od = 0;
        this.until = now + (P.taran.dlugoscM / P.taran.predkosc) * 1000;
        s.vel.set(dir.x * P.taran.predkosc * M, dir.y * P.taran.predkosc * M);
        return;
      case 'klin':
        if (P.rodzaj === 'doskok' && P.klin && this.wKlinie(P.klin.zasiegM * M, P.klin.polKata)) { this.rana(new Phaser.Math.Vector2(s.x, s.y), P.klin.obrazenie); this.poTrafieniu(false); }
        if (P.rodzaj === 'wynurzenie' && this.wKlinie(P.klin.zasiegM * M, P.klin.polKata)) { this.rana(new Phaser.Math.Vector2(s.x, s.y), P.klin.obrazenie); this.odrzuc(); }
        this.blysk(0xffc0a0);
        break;
      case 'ugryz':
        if (P.rodzaj === 'szarza' && this.wKlinie(P.ugryz.zasiegM * M, P.ugryz.polKata)) { this.rana(new Phaser.Math.Vector2(s.x, s.y), P.ugryz.obrazenie); this.poTrafieniu(false); }
        this.blysk(0xffc0a0);
        break;
      case 'szarza':
        if (P.rodzaj !== 'szarza') break;
        this.stan = 'atak';
        this.ostatnio.od = 0;
        this.until = now + (P.szarza.dlugoscM / P.szarza.predkosc) * 1000;
        s.vel.set(dir.x * P.szarza.predkosc * M, dir.y * P.szarza.predkosc * M);
        return;
      case 'kopanie':
        if (P.rodzaj !== 'wynurzenie') break;
        // Pod ziemię: znika (nie do trafienia), sunie do bohatera; grudki pokażą wyjście.
        s.podZiemia = true;
        s.setAlpha(0);
        this.pyl(s.x, s.y, this.koloryTerenu()[1]);
        this.stan = 'podziemia';
        this.podDo = now + P.kopanie.maksPodMs;
        this.celPod = P.kopanie.naprowadzany ? undefined : { x: cel.x, y: cel.y };
        return;
      case 'wynurz':
        if (P.rodzaj !== 'wynurzenie') break;
        this.wynurzTu();
        if (Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y) <= P.kopanie.promienM * M + 3) this.rana(new Phaser.Math.Vector2(s.x, s.y + 6), P.kopanie.obrazenie);
        this.fala(P.kopanie.promienM * M);
        this.pyl(s.x, s.y, this.koloryTerenu()[1]);
        { const k = P.sztuczki?.kaluza;
          if (k) this.strefy.push({ typ: 'kaluza', x: s.x, y: s.y + 2, r: k.promienM * M, od: now, do: now + k.trwaMs, spowolnienie: k.spowolnienie }); }
        break;
      case 'siec': {
        const sc = P.sztuczki?.siec;
        if (!sc) break;
        // Kłąb leci w miejsce, gdzie bohater stoi TERAZ (koniec zapowiedzi) – wystarczy zejść z linii.
        const tx = cel.x, ty = cel.y, d = Math.max(1, Math.hypot(tx - s.x, ty - s.y)), v = sc.predkosc * M;
        this.pociski.push({ x: s.x, y: s.y - 4, vx: ((tx - s.x) / d) * v, vy: ((ty - s.y) / d) * v, zostalo: d, obrazenie: 0, r: 3, siec: { x: tx, y: ty } });
        break;
      }
      case 'budzenie': {
        const mm = P.sztuczki?.mimikra;
        if (mm && Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y) <= (mm.budziM + 1) * M + s.size) this.rana(new Phaser.Math.Vector2(s.x, s.y), mm.obrazenie);
        this.pyl(s.x, s.y, 0x6a4e36);
        this.fala(2.5 * M);
        break;
      }
      case 'zamach':
        if (P.rodzaj === 'taran' && this.wKlinie(P.zamach.zasiegM * M, P.zamach.polKata)) { this.rana(new Phaser.Math.Vector2(s.x, s.y), P.zamach.obrazenie); this.odrzuc(); }
        this.blysk(0xffc0a0);
        this.fala(P.rodzaj === 'taran' ? P.zamach.zasiegM * M * 0.8 : 2 * M);
        break;
      case 'wezwanie': {
        const wz = P.sztuczki?.wezwanie;
        if (!wz) break;
        this.wezwano++;
        for (let i = 0; i < wz.ile; i++) this.h.oderwij?.(s, wz.rodzaj);
        this.fala(3 * M);
        this.pyl(s.x, s.y, 0x6a8a3a);
        this.h.toast?.(`${s.kind.name} ${SZTUCZKI_TEKSTY.wola}`, 1800);
        break;
      }
      case 'zaslona': {
        const zs = P.sztuczki?.zaslona;
        if (!zs) break;
        const x = zs.naSobie ? s.x : cel.x, y = zs.naSobie ? s.y : cel.y;
        this.strefy.push({ typ: 'zaslona', x, y, r: zs.promienM * M, od: now, do: now + zs.trwaMs, spowolnienie: 1, kolor: zs.kolor });
        this.pyl(x, y, zs.kolor === 'sadza' ? 0x2a262e : zs.kolor === 'para' ? 0xe8eef2 : 0x8a7a62);
        break;
      }
      case 'pancerz': {
        const pz = P.sztuczki?.pancerz;
        if (!pz || this.zdalny) break; // w drużynie pancerz podaje serwer
        s.pancerzDo = now + pz.trwaMs;
        s.pancerzKat = this.kat;
        s.pancerzKolce = pz.kolce;
        this.s.vel.set(0, 0);
        this.stan = 'odpoczynek';
        this.until = s.pancerzDo;
        return;
      }
      case 'rogi':
        if (P.rodzaj === 'boss' && this.wKlinie(P.rogi.zasiegM * M, P.rogi.polKata)) this.rana(new Phaser.Math.Vector2(s.x, s.y), P.rogi.obrazenie);
        this.blysk(0xffc0a0);
        break;
      case 'tupniecie':
        if (P.rodzaj === 'boss') {
          if (Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y) <= P.tupniecie.promienM * M + 3) {
            this.rana(new Phaser.Math.Vector2(s.x, s.y), P.tupniecie.obrazenie);
            this.h.spowolnij(P.tupniecie.spowolnienie, P.tupniecie.spowolnienieMs);
          }
          this.fala(P.tupniecie.promienM * M);
        }
        break;
      case 'rzut':
        if (P.rodzaj === 'dystans') {
          const v = P.rzut.predkosc * M;
          if (this.belty) this.h.sounds?.at('bow-quick', 0, this.audible, 0.6);
          const origin = this.h.origin?.(s, 'ThrowOrigin', now) ?? { x: s.x + dir.x * 4, y: s.y + dir.y * 4 };
          if (P.sztuczki?.kaluza?.typ === 'ogien') {
            // Dynamit: leci łukiem w miejsce, gdzie bohater stoi teraz (koniec zapowiedzi) – wystarczy odejść.
            const tx = cel.x, ty = cel.y, d = Math.min(P.rzut.zasiegM * M, Math.max(1, Math.hypot(tx - origin.x, ty - origin.y)));
            const ux = (tx - origin.x) / Math.max(1, Math.hypot(tx - origin.x, ty - origin.y)), uy = (ty - origin.y) / Math.max(1, Math.hypot(tx - origin.x, ty - origin.y));
            this.pociski.push({ x: origin.x, y: origin.y, vx: ux * v, vy: uy * v, zostalo: d, obrazenie: P.rzut.obrazenie, r: P.rzut.promienM * M + 3, wybuch: { x: origin.x + ux * d, y: origin.y + uy * d } });
          } else this.pociski.push({ x: origin.x, y: origin.y, vx: dir.x * v, vy: dir.y * v, zostalo: P.rzut.zasiegM * M, obrazenie: P.rzut.obrazenie, r: P.rzut.promienM * M + 3 });
        }
        break;
    }
    this.odpocznij(now);
  }

  private odpocznij(now: number) {
    // Po wystrzale, wyjściu z ziemi lub końcu ruchu inny członek fali może już
    // zapowiedzieć atak. Poza falami rezerwacja trwa do końca odpoczynku.
    if (this.taktyka) this.zwolnijRezerwacje();
    const P = this.P;
    this.s.vel.set(0, 0);
    this.stan = 'odpoczynek';
    this.until = now + P.odpoczynekMs * (this.szal ? P.sztuczki!.szal!.odpoczynek : 1);
    // SZ: chybiona szarża odsłania bok – dłuższy odpoczynek, oszołomienie i ciosy ×1,5 (Slime.hit).
    if (P.rodzaj === 'szarza' && this.atak === 'szarza' && !this.trafil && !this.zdalny) {
      this.until = now + P.odslonietyMs;
      this.s.odslonietyDo = now + P.odslonietyMs;
      this.s.daze(now, P.odslonietyMs, '💫');
    }
    const k0 = P.sztuczki?.kaluza;
    // TA: po zamachu długie okno na kontrę – ciosy ×1,5.
    if (P.rodzaj === 'taran' && this.atak === 'zamach' && !this.zdalny) { this.s.odslonietyDo = now + P.odslonietyMs; this.until = Math.max(this.until, now + P.odslonietyMs); }
    // Szadź (fala C): po stożku szronu zostaje przed stworem spowalniająca szadź; broń ognia ją topi.
    if (k0?.typ === 'szron' && this.atak === 'zamach' && P.rodzaj === 'taran') {
      const d = P.zamach.zasiegM * M * 0.55;
      this.strefy.push({ typ: 'kaluza', szron: true, x: this.s.x + Math.cos(this.kat) * d, y: this.s.y + Math.sin(this.kat) * d + 2, r: k0.promienM * M, od: now, do: now + k0.trwaMs, spowolnienie: k0.spowolnienie });
    }
    // Rdza: po doskoku rdzawca zostaje plama rdzy (co `coMs`).
    const k = P.sztuczki?.kaluza;
    if (k?.typ === 'rdza' && this.atak === 'doskok' && now >= this.rdzaGotowaOd) {
      this.rdzaGotowaOd = now + (k.coMs ?? 5000);
      this.strefy.push({ typ: 'kaluza', rdza: true, x: this.s.x, y: this.s.y + 2, r: k.promienM * M, od: now, do: now + k.trwaMs, spowolnienie: k.spowolnienie });
    }
  }

  private trwaAtak(now: number, dist: number) {
    const s = this.s, P = this.P;
    const ob = P.rodzaj === 'doskok' ? (this.atak === 'skok' && P.skok ? P.skok.obrazenie : P.doskok.obrazenie) : P.rodzaj === 'boss' ? P.taran.obrazenie
      : P.rodzaj === 'zasadzka' ? P.doskok.obrazenie : P.rodzaj === 'szarza' ? P.szarza.obrazenie : 0;
    const tr = P.rodzaj === 'doskok' || P.rodzaj === 'zasadzka' ? P.doskok.trafienieM * M : P.rodzaj === 'boss' ? P.taran.szerM * M : P.rodzaj === 'szarza' ? P.szarza.szerM * M : 0;
    if (!this.trafil && dist <= tr + s.size + 2) {
      this.trafil = true;
      this.rana(new Phaser.Math.Vector2(s.x, s.y), ob);
      this.poTrafieniu(false);
    }
    if (this.zdalny) { if (now >= this.until) { this.poBieguDo = now + 600; this.odpocznij(now); } return; }
    // Uderzył w ścianę (moveActor go zatrzymał): koniec szarży.
    const o = this.ostatnio;
    const stoi = now - o.od > 90 && Math.hypot(s.x - o.x, s.y - o.y) < 0.2;
    if (now - o.od > 90 || o.od === 0) {
      o.x = s.x;
      o.y = s.y;
      o.od = now;
    }
    if (now >= this.until || stoi) this.odpocznij(now);
  }

  private wKlinie(dl: number, pol: number) {
    const s = this.s, p = this.h.player;
    const d = Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y);
    if (d > dl + 4) return false;
    if (d < s.size + 3) return true;
    const a = Math.atan2(p.y - s.y, p.x - s.x);
    return Math.abs(Phaser.Math.Angle.Wrap(a - this.kat)) <= pol + 0.12;
  }

  private blysk(kolor: number) {
    this.s.setTint(kolor);
    this.h.scene.time.delayedCall(120, () => {
      if (!this.s.active) return;
      this.s.clearTint();
      if (this.s.kind.tint) this.s.setTint(this.s.kind.tint);
    });
  }

  private fala(R: number) {
    const sc = this.h.scene;
    const g = sc.add.graphics().setDepth(1_000_000);
    const x = this.s.x, y = this.s.y;
    const t = { u: 0 };
    sc.tweens.add({
      targets: t, u: 1, duration: 380,
      onUpdate: () => {
        g.clear();
        g.lineStyle(3 * (1 - t.u) + 1, 0xffe0b0, 0.8 * (1 - t.u));
        g.strokeCircle(x, y, R * (0.4 + 0.6 * t.u));
      },
      onComplete: () => g.destroy(),
    });
  }

  // -------------------------------------------------------------- sztuczki atlasu bestiariusza (etap 2a)

  /**
   * Co klatkę przed resztą: mimikra (stoi jako kopiec, budzi się przy bohaterze), podział (progi życia), szał,
   * kradzież łupu z ziemi, oddanie łupu po trafieniu, wyjście spod ziemi, gdy coś przerwało kopanie.
   * true = ta klatka jest już obsłużona.
   */
  private sztuczkiTick(now: number, dist: number): boolean {
    const s = this.s, P = this.P, T = P.sztuczki;
    // Dachowiec w trybie Rodzinnym: tylko syczy i ucieka – nigdy nie atakuje ani nie kradnie.
    if (P.rodzinnyUcieka && this.h.rodzinny?.()) {
      if (s.alpha < 1) s.setAlpha(1);
      if (dist < 12 * M) {
        if (!this.syczal) { this.syczal = true; this.h.toast?.(SZTUCZKI_TEKSTY.syk, 1800); }
        this.idz(s.x + (s.x - this.h.player.x), s.y + (s.y - this.h.player.y), this.v * 1.2);
      } else { s.vel.set(0, 0); if (dist > 30 * M) this.syczal = false; }
      this.stan = 'patrol';
      return true;
    }
    if (s.podZiemia && this.stan !== 'podziemia' && !(this.stan === 'zapowiedz' && this.atak === 'wynurz')) this.wynurzTu();
    // Trafiony stwór ze zdobyczą upuszcza ją od razu (z premią) – kontra na Kradzież.
    if (s.modelHitAt > this.ostatniCios) {
      this.ostatniCios = s.modelHitAt;
      if (this.niesie) {
        this.h.oddaj?.(this.niesie, s.x, s.y, T?.kradziez?.premiaZlota ?? 0);
        this.niesie = undefined;
        this.h.toast?.(SZTUCZKI_TEKSTY.oddal, 1800);
        this.stan = 'podejscie';
      }
      if (P.rodzaj === 'zasadzka') s.setAlpha(1);
    }
    // Podział: przy progach życia odrywa się mniejszy stwór; zamrożony (lód) się nie dzieli.
    const pd = T?.podzial;
    if (pd && s.pokolenie < 2 && this.progPodzialu < pd.progi.length && s.hp > 0 && s.hp / Math.max(this.hp0, s.hp) <= pd.progi[this.progPodzialu]) {
      this.progPodzialu++;
      if (s.mnoznikRuchu(now) >= 1) {
        this.h.oderwij?.(s, pd.rodzaj);
        this.h.toast?.(SZTUCZKI_TEKSTY.oderwal, 1600);
        this.pyl(s.x, s.y, 0x8a807a);
        s.strojChibi = { o: { styl: 'A', stwor: 'krol', ile: Math.max(2, 4 - this.progPodzialu) }, wys: 0.55, czworonog: true };
      }
    }
    // Szał: ogłoszony raz, czerwone pulsowanie stwora (oczy/para – na samym stworze).
    if (this.szal) {
      if (!this.szalOgloszony) { this.szalOgloszony = true; this.h.toast?.(`${s.kind.name} ${SZTUCZKI_TEKSTY.szal}`, 1800); }
      if (Math.floor(now / 160) % 2 === 0) s.setTint(0xff7a6a); else s.clearTint();
    }
    // Mimikra: kopiec stoi, dopóki bohater nie podejdzie bardzo blisko (albo nie uderzy pierwszy – Slime.hit).
    const mm = T?.mimikra;
    if (mm && s.mimikra) {
      s.vel.set(0, 0);
      if (dist < (mm.budziM * M + s.size) && this.stan !== 'zapowiedz') {
        if (this.h.rezerwuj('wrecz', true)) this.rezerwacja = 'wrecz';
        this.zacznij(now, 'budzenie');
      }
      if (this.stan !== 'zapowiedz') return true;
    }
    // Kradzież: łup na ziemi w pobliżu, a stwór nie jest w środku ataku.
    const kr = T?.kradziez;
    if (kr && !this.niesie && !this.rezerwacja && now >= this.kradziezOdpoczynek && (this.stan === 'patrol' || this.stan === 'podejscie' || this.stan === 'czeka')) {
      const lupy = this.h.lupy?.(s.x, s.y, kr.zasiegM * M) ?? [];
      if (lupy.length) {
        lupy.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
        this.lup = lupy[0];
        this.stan = 'kradnie';
      }
    }
    return false;
  }

  /** Kradzież: skradanie bokiem do łupu, porwanie, ucieczka do nory; łup błyska w pysku. */
  private kradziezTick(now: number) {
    const s = this.s, kr = this.P.sztuczki?.kradziez;
    if (!kr) { this.stan = 'podejscie'; return; }
    this.gfx.clear();
    if (this.stan === 'kradnie') {
      const l = this.lup;
      if (!l || !l.active || l.getData('ukradziony')) { this.lup = undefined; this.stan = 'podejscie'; this.kradziezOdpoczynek = now + 1500; return; }
      const d = Math.hypot(l.x - s.x, l.y - s.y);
      if (d < 4) {
        this.h.zabierz?.(l);
        this.niesie = l;
        this.lup = undefined;
        this.nora = this.wybierzNore(kr.noraM);
        this.h.toast?.(SZTUCZKI_TEKSTY.ukradl, 2200);
        this.stan = 'ucieka';
        return;
      }
      // Bokiem, zygzakiem (zapowiedź: skradanie się).
      const zyg = Math.sin(now / 140) * 0.6;
      const nx = (l.x - s.x) / d, ny = (l.y - s.y) / d;
      const v = kr.predkosc * M * 0.8;
      s.vel.set((nx - ny * zyg) * v, (ny + nx * zyg) * v);
      return;
    }
    // ucieka
    const n = this.nora;
    if (!this.niesie || !n) { this.stan = 'podejscie'; return; }
    const d = Math.hypot(n.x - s.x, n.y - s.y);
    // Błysk zdobyczy w pysku.
    const g = this.gfx;
    g.fillStyle(0xfff2a0, 0.5 + 0.5 * Math.sin(now / 70));
    g.fillCircle(s.x, s.y - 6, 1.6);
    g.fillStyle(0x1e1a24, 1);
    if (d < 4) {
      this.h.zostawWNorze?.(this.niesie, n.x, n.y);
      this.niesie = undefined;
      this.h.toast?.(SZTUCZKI_TEKSTY.wNorze, 2400);
      this.kradziezOdpoczynek = now + 8000;
      this.stan = 'patrol';
      s.vel.set(0, 0);
      return;
    }
    this.idz(n.x, n.y, kr.predkosc);
  }

  /** Nora: w stronę od bohatera, wolne miejsce w odległości z zakresu. */
  private wybierzNore([od, doM]: [number, number]) {
    const s = this.s, p = this.h.player;
    const baza = Math.atan2(s.y - p.y, s.x - p.x);
    for (let i = 0; i < 12; i++) {
      const a = baza + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35;
      const r = (od + Math.random() * (doM - od)) * M;
      const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
      if (!this.h.wolne || this.h.wolne(x, y)) return { x, y };
    }
    return { x: s.x, y: s.y };
  }

  /** Pod ziemią: sunie do bohatera (bruzda ziemi za nim), potem zatrzymuje się i pokazuje grudki. */
  private podZiemiaTick(now: number, dist: number) {
    const s = this.s, P = this.P, p = this.h.player;
    if (P.rodzaj !== 'wynurzenie') { this.wynurzTu(); this.stan = 'podejscie'; return; }
    // Przywódca skręca za bohaterem; zwykły kopacz sunie prosto do miejsca, gdzie bohater stał przy zakopaniu.
    const cel = this.celPod ?? p;
    const doCelu = this.celPod ? Phaser.Math.Distance.Between(s.x, s.y, cel.x, cel.y) : dist;
    if (doCelu < 1.6 * M || now >= this.podDo) {
      // Miejsce wyjścia zablokowane w chwili, gdy grudki się pojawiają – czas, żeby zejść z koła.
      const cx = doCelu < 3 * M ? cel.x : s.x, cy = doCelu < 3 * M ? cel.y : s.y;
      this.celPod = undefined;
      if (!this.h.sciana(cx, cy)) s.setPosition(cx, cy);
      s.vel.set(0, 0);
      this.atak = 'wynurz';
      this.stan = 'zapowiedz';
      this.until = now + this.zapowiedzMs();
      s.modelAttack = { clip: 'attack', start: now, contact: this.until, end: this.until + 300, aim: 0 };
      return;
    }
    this.idz(cel.x, cel.y, P.kopanie.predkoscPod);
    // Bruzda: przesuwający się garbek ziemi (widać, że coś pod spodem idzie).
    const g = this.gfx;
    g.clear();
    g.fillStyle(this.koloryTerenu()[2], 0.85);
    for (let i = 0; i < 3; i++) g.fillCircle(s.x - s.vel.x * 0.02 * i + Math.sin(now / 60 + i) * 1.2, s.y - s.vel.y * 0.02 * i, 2.2 - i * 0.5);
  }

  /** Odrzut (etap 3a): trafiony zamach/klin odrzuca bohatera. */
  private odrzuc() {
    const o = this.P.sztuczki?.odrzut;
    if (o) this.h.odrzuc?.(this.s, o.mocM, o.ms);
    this.poTrafieniu(false);
  }

  /** Po trafieniu bohatera (etap 4): Klątwa – stan z ikoną przy portrecie (udar: wolniej; pech: rzadziej trafiasz). */
  private poTrafieniu(_odrzut: boolean) {
    const k = this.P.sztuczki?.klatwa;
    if (k) this.h.klatwa?.(k.typ, k.ms, k.sila);
    return true;
  }

  /** Kolory roli WY wg terenu: ziemia (grudki), woda (bąble), piasek. [ciemny, jasny, garb] */
  private koloryTerenu(): [number, number, number] {
    const t = this.P.rodzaj === 'wynurzenie' ? this.P.teren : undefined;
    return t === 'woda' ? [0x2e5a6a, 0xbfe6f0, 0x5a8a9a] : t === 'piasek' ? [0x9a7a4a, 0xe0c890, 0xb8945a] : [0x4e3826, 0x7a5a3a, 0x6a4e36];
  }

  /** Wychodzi spod ziemi tam, gdzie jest. */
  private wynurzTu() {
    this.s.podZiemia = false;
    this.s.setAlpha(1);
    this.gfx.clear();
  }

  /** Grudki ziemi w miejscu wyjścia: rosnące kółko skaczących grudek i pęknięcia (zapowiedź roli WY). */
  private grudki(now: number, u: number) {
    const s = this.s, g = this.gfx, P = this.P;
    const R = (P.rodzaj === 'wynurzenie' ? P.kopanie.promienM : 2.4) * M;
    const [ciemny, jasny] = this.koloryTerenu();
    if (P.rodzaj === 'wynurzenie' && P.teren === 'woda') {
      // Bąble na płyciźnie: rosnące kółka, które pękają – tu wyskoczy bagniak.
      g.fillStyle(ciemny, 0.2 + 0.2 * u);
      g.fillEllipse(s.x, s.y, R * 2 * (0.5 + 0.5 * u), R * 1.4 * (0.5 + 0.5 * u));
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + i * 0.41, rr = R * (0.2 + 0.7 * ((i * 53) % 10) / 10) * (0.6 + 0.4 * u);
        const faza = ((now / 380 + i * 0.37) % 1), r0 = 0.6 + faza * 1.8 * (0.5 + u);
        g.lineStyle(1, jasny, (1 - faza) * (0.5 + 0.5 * u));
        g.strokeCircle(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr * 0.7, r0);
      }
      return;
    }
    g.fillStyle(ciemny, 0.25 + 0.25 * u);
    g.fillEllipse(s.x, s.y, R * 2 * (0.5 + 0.5 * u), R * 1.4 * (0.5 + 0.5 * u));
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + i * 0.37;
      const rr = R * (0.35 + 0.6 * ((i * 53) % 10) / 10) * (0.6 + 0.4 * u);
      const skok = Math.abs(Math.sin(now / 90 + i * 1.7)) * 2.5 * u;
      g.fillStyle(i % 3 ? jasny : ciemny, 1);
      g.fillRect(Math.round(s.x + Math.cos(a) * rr) - 1, Math.round(s.y + Math.sin(a) * rr * 0.7 - skok) - 1, 2, 2);
    }
    if (u > 0.7) {
      g.lineStyle(1, 0x2e2018, 0.7);
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; g.lineBetween(s.x, s.y, s.x + Math.cos(a) * R * 0.7, s.y + Math.sin(a) * R * 0.5); }
    }
  }

  /** Zapowiedź sztuczki NA stworze: lekka czerwona mgiełka wokół ciała i drobinki energii zbierające się ku niemu. */
  private aura(now: number, u: number) {
    const s = this.s, g = this.gfx;
    const R = s.size + 7 + 3 * Math.sin(now / 110);
    const cy = s.y - s.size * 0.8;
    g.fillStyle(0xff3a2a, 0.06 + 0.12 * u);
    g.fillCircle(s.x, cy, R * 1.25);
    g.fillStyle(0xff5a3a, 0.05 + 0.1 * u);
    g.fillCircle(s.x, cy, R * 0.8);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + now / 260;
      const r = R * (1.4 - u * 0.9) + Math.sin(now / 80 + i) * 1.5;
      g.fillStyle(i % 2 ? 0xffd0a0 : 0xff6a4a, 0.5 + 0.5 * u);
      g.fillRect(Math.round(s.x + Math.cos(a) * r) - 0.5, Math.round(cy + Math.sin(a) * r * 0.8) - 0.5, 1.5, 1.5);
    }
  }

  /** Zasadzka przyczajona: co jakiś czas szelest (drobne listki/pył obok), zdradza miejsce. */
  private szelest(now: number) {
    const s = this.s, g = this.gfx;
    g.clear();
    if (Math.floor(now / 1700 + s.x) % 3 !== 0) return;
    g.fillStyle(0x6a8a3a, 0.8);
    for (let i = 0; i < 3; i++) g.fillRect(Math.round(s.x + Math.sin(now / 90 + i * 2) * 5), Math.round(s.y - 2 - i * 2 + Math.cos(now / 70 + i) * 1.5), 1.5, 1.5);
  }

  /** Kłąb kurzu/ziemi (wejście pod ziemię, wyjście, podział). */
  private pyl(x: number, y: number, kolor: number) {
    const sc = this.h.scene;
    for (let i = 0; i < 6; i++) {
      const g = sc.add.graphics().setDepth(y + 2);
      g.fillStyle(kolor, 0.9);
      g.fillCircle(0, 0, 1.6 + Math.random() * 1.4);
      g.setPosition(x + (Math.random() - 0.5) * 8, y + (Math.random() - 0.5) * 3);
      sc.tweens.add({ targets: g, x: g.x + (Math.random() - 0.5) * 14, y: g.y - 4 - Math.random() * 8, alpha: 0, duration: 420 + Math.random() * 300, onComplete: () => g.destroy() });
    }
  }

  /** Sieci i kałuże na ziemi: rysunek, działanie na bohatera, przepalenie/utwardzenie żywiołem broni. */
  private strefyTick(now: number) {
    const g = this.gfxStrefy;
    g.clear();
    this.gfxChmury.clear();
    if (!this.strefy.length) return;
    const p = this.h.player;
    const niesie = (z: 'ogien' | 'mroz' | 'piorun') => this.h.niesieZywiol?.(z) ?? false;
    const wloczka = this.h.wloczka?.() ?? false;
    this.strefy = this.strefy.filter((z) => {
      if (now >= z.do) return false;
      const w = Math.hypot((p.x - z.x) / z.r, (p.y - z.y) / (z.r * 0.75)) <= 1;
      const zostalo = Math.min(1, (z.do - now) / 800);
      if (z.typ === 'zaslona') {
        if (w && niesie('piorun')) { this.h.toast?.(SZTUCZKI_TEKSTY.rozproszona, 1600); return false; }
        if (w) this.h.zaslona?.(z.kolor ?? 'sadza', 250);
        this.rysujChmure(this.gfxChmury, z, now, Math.min(zostalo, (now - z.od) / 300));
        return true;
      }
      if (z.typ === 'kaluza' && z.ogien) {
        // Płonąca plama po dynamicie: parzy co chwilę i spowalnia; broń lodu ją gasi.
        if (w && niesie('mroz')) { this.h.toast?.(SZTUCZKI_TEKSTY.ogienZgaszony, 1600); return false; }
        if (w) {
          this.h.spowolnij(z.spowolnienie, 250);
          if (now >= (z.tik ?? 0)) {
            z.tik = now + 700;
            if (!this.ogienPowiedziany) { this.ogienPowiedziany = true; this.h.toast?.(SZTUCZKI_TEKSTY.ogien, 1800); }
            this.rana(new Phaser.Math.Vector2(z.x, z.y), z.obr ?? 1, false);
          }
        }
        this.rysujOgien(g, z, now, zostalo);
        return true;
      }
      if (z.typ === 'kaluza') {
        if (z.szron) {
          if (w && niesie('ogien')) { this.h.toast?.(SZTUCZKI_TEKSTY.szadzStopniala, 1600); return false; }
          if (w && !this.szadzPowiedziana) { this.szadzPowiedziana = true; this.h.toast?.(SZTUCZKI_TEKSTY.szadz, 1800); }
        } else if (w && (niesie('ogien') || niesie('mroz'))) { this.h.toast?.(z.rdza ? SZTUCZKI_TEKSTY.rdzaSucha : SZTUCZKI_TEKSTY.osuszone, 1600); return false; }
        if (w) this.h.spowolnij(z.spowolnienie, 250);
        if (w && z.rdza) this.h.rdza?.(300);
      } else if (w && z.trzymala) this.h.spowolnij(z.spowolnienie, 250);
      if (z.typ === 'kaluza' && z.szron) {
        // Szadź: jasnobłękitna plama z białymi igiełkami lodu.
        g.fillStyle(0xbfe0f0, 0.45 * zostalo);
        g.fillEllipse(z.x, z.y, z.r * 2, z.r * 1.5);
        g.fillStyle(0xeaf6fc, 0.6 * zostalo);
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4; g.fillEllipse(z.x + Math.cos(a) * z.r * 0.5, z.y + Math.sin(a) * z.r * 0.35, z.r * 0.4, z.r * 0.22); }
        g.fillStyle(0xffffff, 0.8 * zostalo);
        for (let i = 0; i < 7; i++) g.fillRect(Math.round(z.x + Math.cos(i * 2.3) * z.r * 0.7), Math.round(z.y + Math.sin(i * 2.3) * z.r * 0.5), 1, 2);
      } else if (z.typ === 'kaluza' && z.rdza) {
        g.fillStyle(0x7a3a1a, 0.5 * zostalo);
        g.fillEllipse(z.x, z.y, z.r * 2, z.r * 1.5);
        g.fillStyle(0xb8602a, 0.55 * zostalo);
        for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.3; g.fillEllipse(z.x + Math.cos(a) * z.r * 0.55, z.y + Math.sin(a) * z.r * 0.4, z.r * 0.45, z.r * 0.28); }
        g.fillStyle(0xe8a050, 0.6 * zostalo);
        for (let i = 0; i < 4; i++) g.fillRect(Math.round(z.x + Math.cos(i * 1.9) * z.r * 0.4), Math.round(z.y + Math.sin(i * 1.9) * z.r * 0.3), 1, 1);
      } else if (z.typ === 'kaluza') {
        g.fillStyle(0x4e3826, 0.55 * zostalo);
        g.fillEllipse(z.x, z.y, z.r * 2, z.r * 1.5);
        g.fillStyle(0x6a4e36, 0.6 * zostalo);
        for (let i = 0; i < 5; i++) { const a = i * 1.3; g.fillEllipse(z.x + Math.cos(a) * z.r * 0.5, z.y + Math.sin(a) * z.r * 0.35, z.r * 0.6, z.r * 0.35); }
        g.fillStyle(0xa89070, 0.5 * zostalo);
        g.fillRect(Math.round(z.x - z.r * 0.3), Math.round(z.y - z.r * 0.2), 2, 1);
      } else if (z.korzenie) this.rysujKorzenie(g, z, zostalo);
      else this.rysujSiec(g, z, zostalo, wloczka);
      return true;
    });
  }

  /** Płomienie po dynamicie: osmalona ziemia, migoczące języki ognia i iskry (całe piksele świata). */
  private rysujOgien(g: Phaser.GameObjects.Graphics, z: Strefa, now: number, a: number) {
    g.fillStyle(0x2a1e18, 0.55 * a);
    g.fillEllipse(z.x, z.y, z.r * 2, z.r * 1.5);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const k = i * 2.39 + 0.5, rr = z.r * (0.15 + 0.7 * (((i * 53) % 10) / 10));
      const x = Math.round(z.x + Math.cos(k) * rr), y = Math.round(z.y + Math.sin(k) * rr * 0.7);
      const h = 2 + Math.round(2.5 * (0.5 + 0.5 * Math.sin(now / 110 + i * 1.7)));
      g.fillStyle(0xd8401a, 0.85 * a); g.fillRect(x - 1, y - h, 3, h);
      g.fillStyle(0xf8a030, 0.9 * a); g.fillRect(x, y - h + 1, 1, h - 1);
      if ((Math.floor(now / 140) + i) % 4 === 0) { g.fillStyle(0xffe08a, a); g.fillRect(x, y - h - 2, 1, 1); }
    }
  }

  /** Chmura Zasłony: kłęby (sadza czarna, para jasnoszara, kurz brązowawy), dość gęste, żeby stwory w środku były cieniem. */
  private rysujChmure(g: Phaser.GameObjects.Graphics, z: Strefa, now: number, a: number) {
    const [c1, c2] = z.kolor === 'para' ? [0xdfe6ea, 0xf6f8fa] : z.kolor === 'kurz' ? [0x7a6a52, 0x9a8a6e] : [0x24202a, 0x3a3640];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const k = (i / n) * Math.PI * 2 + Math.sin(now / 900 + i) * 0.3;
      const rr = z.r * (0.25 + 0.6 * (((i * 37) % 10) / 10));
      const R = z.r * (0.42 + 0.12 * Math.sin(now / 400 + i * 1.7));
      g.fillStyle(i % 2 ? c1 : c2, 0.42 * a);
      g.fillCircle(z.x + Math.cos(k) * rr, z.y - 4 + Math.sin(k) * rr * 0.7, R);
    }
    g.fillStyle(c1, 0.5 * a);
    g.fillCircle(z.x, z.y - 4, z.r * 0.5);
  }

  /** Korzenie starszej driady: brązowe pędy wyrastające z ziemi spiralą, z listkami. */
  private rysujKorzenie(g: Phaser.GameObjects.Graphics, z: Strefa, a: number) {
    g.fillStyle(0x3a2a18, 0.35 * a);
    g.fillEllipse(z.x, z.y, z.r * 2, z.r * 1.5);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const k = (i / n) * Math.PI * 2 + 0.3;
      g.lineStyle(2.5, 0x5a3e24, Math.min(1, a));
      g.beginPath();
      g.moveTo(z.x + Math.cos(k) * z.r, z.y + Math.sin(k) * z.r * 0.75);
      for (let t = 1; t <= 4; t++) { const f = 1 - t * 0.22, kk = k + t * 0.35; g.lineTo(z.x + Math.cos(kk) * z.r * f, z.y + Math.sin(kk) * z.r * 0.75 * f - t * 0.8); }
      g.strokePath();
      g.fillStyle(0x6a9a3a, a);
      g.fillRect(Math.round(z.x + Math.cos(k + 0.7) * z.r * 0.6), Math.round(z.y + Math.sin(k + 0.7) * z.r * 0.45 - 2), 2, 1);
    }
  }

  private rysujSiec(g: Phaser.GameObjects.Graphics, z: Strefa, a: number, wloczka: boolean) {
    const kol = wloczka ? 0xe07a8a : 0xf0f0f6, kol2 = wloczka ? 0xb04a5a : 0xc8c8d8;
    g.lineStyle(wloczka ? 2 : 1.5, kol, Math.min(1, a));
    const n = 8;
    for (let i = 0; i < n; i++) { const k = (i / n) * Math.PI * 2; g.lineBetween(z.x, z.y, z.x + Math.cos(k) * z.r, z.y + Math.sin(k) * z.r * 0.75); }
    g.lineStyle(wloczka ? 2 : 1.5, kol2, 0.95 * a);
    for (const f of [0.35, 0.65, 0.95]) {
      g.beginPath();
      for (let i = 0; i <= n; i++) { const k = (i / n) * Math.PI * 2; const x = z.x + Math.cos(k) * z.r * f, y = z.y + Math.sin(k) * z.r * 0.75 * f; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.strokePath();
    }
  }

  /** Kusznicy i łucznicy strzelają bełtem, reszta rzuca żołędziem. */
  private get belty() { return this.s.rolaKrypty === 'lucznik' || this.s.kindId === 'krasnolud_kusznik' || this.taktyka?.udzial.czlonek.rola === 'kusznik'; }

  /**
   * Cienki bełt (właściciel, 25.12.2026: „leci wielka gruba strzała, przerysuj, żeby była cieńszym bełtem”): drzewce na
   * jeden piksel świata, stalowy grot i dwie krótkie lotki, za nim gasnąca smuga. Rysowany punktami na siatce świata
   * (½ px mapy), więc pod każdym kątem ma tę samą grubość.
   */
  private belt(g: Phaser.GameObjects.Graphics, q: Pocisk) {
    const v = Math.hypot(q.vx, q.vy) || 1, dx = q.vx / v, dy = q.vy / v, D = 0.5;
    const pkt = (t: number, w: number, kolor: number, alfa = 1) => {
      g.fillStyle(kolor, alfa).fillRect(Math.round((q.x + dx * t - dy * w) / D) * D, Math.round((q.y + dy * t + dx * w) / D) * D, D, D);
    };
    // Cień na ziemi pokazuje tor lotu, nie pogrubiając samego bełtu.
    for (let t = 0; t < 5; t += D) g.fillStyle(0x1e1a24, 0.22).fillRect(Math.round((q.x - dx * t + 1) / D) * D, Math.round((q.y - dy * t + 4) / D) * D, D, D);
    for (let t = 6; t < 15; t += D) pkt(-t, 0, 0xfff3d6, 0.34 * (1 - (t - 6) / 9));
    for (let t = 0; t <= 5; t += D) pkt(-t, 0, t < 1 ? 0xf4fafc : t < 1.6 ? 0xa9b8c2 : t > 4.2 ? 0x4a2f1c : 0xe3bd80);
    for (const w of [-0.5, 0.5]) { pkt(-4.5, w, 0xd8d2c4); pkt(-5, w, 0xb8483a); }
  }

  // -------------------------------------------------------------- pociski (żołędzie)

  private lotPociskow(dt: number) {
    const g = this.gfxPociski;
    g.clear();
    if (!this.pociski.length) return;
    const p = this.h.player;
    this.pociski = this.pociski.filter((q) => {
      const krok = Math.hypot(q.vx, q.vy) * dt;
      const n = Math.max(1, Math.ceil(krok / 3));
      if (q.wybuch) {
        // Laska dynamitu: leci do punktu (nad przeszkodami), tam wybucha – rani w promieniu i zostawia ogień.
        q.x += q.vx * dt; q.y += q.vy * dt; q.zostalo -= krok;
        if (q.zostalo <= 0) {
          const now = this.h.scene.time.now, k = this.P.sztuczki?.kaluza;
          if (Math.hypot(p.x - q.wybuch.x, p.y - q.wybuch.y) <= q.r) { this.rana(new Phaser.Math.Vector2(q.wybuch.x, q.wybuch.y), q.obrazenie, false); this.poTrafieniu(false); }
          this.h.sounds?.at('chestnut-hit', 0, this.audible);
          this.pyl(q.wybuch.x, q.wybuch.y, 0xf0a040);
          if (k) this.strefy.push({ typ: 'kaluza', ogien: true, x: q.wybuch.x, y: q.wybuch.y + 1, r: k.promienM * M, od: now, do: now + k.trwaMs, spowolnienie: k.spowolnienie, tik: now + 500, obr: 1 });
          return false;
        }
        const t = this.h.scene.time.now;
        g.fillStyle(0x1e1a24, 1); g.fillRect(Math.round(q.x) - 2, Math.round(q.y - 5) - 1, 5, 3);
        g.fillStyle(0xc0302a, 1); g.fillRect(Math.round(q.x) - 1, Math.round(q.y - 5), 3, 1);
        g.fillStyle(t % 200 < 100 ? 0xffe08a : 0xf8a030, 1); g.fillRect(Math.round(q.x) + 2, Math.round(q.y - 7), 1, 1);
        return true;
      }
      if (q.siec) {
        // Kłąb sieci: leci łukiem nad przeszkodami do punktu i tam rozpina się w sieć.
        q.x += q.vx * dt; q.y += q.vy * dt; q.zostalo -= krok;
        const sc = this.P.sztuczki?.siec;
        if (q.zostalo <= 0 && sc) {
          const z: Strefa = { typ: 'siec', x: q.siec.x, y: q.siec.y, r: sc.promienM * M, od: this.h.scene.time.now, do: this.h.scene.time.now + sc.trwaMs, spowolnienie: sc.spowolnienie, korzenie: sc.wyglad === 'korzenie' };
          if (Math.hypot((p.x - z.x) / z.r, (p.y - z.y) / (z.r * 0.75)) <= 1) {
            const lagodnie = this.h.zasiegAtaku?.() ?? false;
            const zlapal = this.h.unieruchom?.(lagodnie ? sc.trzymaLagodnieMs : sc.trzymaMs, sc.ciosow) ?? false;
            if (zlapal) this.h.toast?.(z.korzenie ? SZTUCZKI_TEKSTY.wKorzeniach : SZTUCZKI_TEKSTY.wSieci, 2000);
            else { this.h.toast?.(z.korzenie ? SZTUCZKI_TEKSTY.korzenieSplonely : SZTUCZKI_TEKSTY.splonela, 1800); return false; }
          }
          z.trzymala = true;
          this.strefy.push(z);
          return false;
        }
        const wl = this.h.wloczka?.() ?? false, kz = sc?.wyglad === 'korzenie';
        g.fillStyle(kz ? 0x6a8a3a : wl ? 0xe07a8a : 0xf6f6fa, 1);
        g.fillCircle(q.x, q.y - 3, 2.4);
        g.lineStyle(1, kz ? 0x4a3420 : wl ? 0xb04a5a : 0xb8b8c8, 0.8);
        g.lineBetween(q.x, q.y - 3, q.x - q.vx * 0.06, q.y - 3 - q.vy * 0.06);
        return true;
      }
      for (let i = 0; i < n; i++) {
        q.x += (q.vx * dt) / n;
        q.y += (q.vy * dt) / n;
        if (this.h.sciana(q.x, q.y)) {
          if (this.s.kindId === 'glut' || this.s.kindId === 'wielki_glut') this.h.sounds?.at('chestnut-hit', 0, this.audible);
          return false;
        }
        if (Phaser.Math.Distance.Between(q.x, q.y, p.x, p.y - 4) <= q.r + 3) {
          if (this.s.kindId === 'glut' || this.s.kindId === 'wielki_glut') this.h.sounds?.at('chestnut-hit', 0, this.audible);
          if (this.belty) this.h.sounds?.at('hit-arrow', 0, this.audible, 0.8);
          this.rana(new Phaser.Math.Vector2(q.x - q.vx * 0.05, q.y - q.vy * 0.05), q.obrazenie, this.s.kindId !== 'wodnik');
          if (q.obrazenie > 0) this.poTrafieniu(false);
          return false; // trafia najwyżej raz
        }
      }
      q.zostalo -= krok;
      if (q.zostalo <= 0) return false;
      if (this.belty) { this.belt(g, q); return true; }
      g.fillStyle(0x1e1a24, 1);
      g.fillCircle(q.x, q.y, 2.2);
      g.fillStyle(0x9a6a32, 1);
      g.fillCircle(q.x, q.y, 1.5);
      g.fillStyle(0x5a3a1a, 1);
      g.fillRect(q.x - 1.2, q.y - 2, 2.4, 0.9);
      return true;
    });
  }
}

