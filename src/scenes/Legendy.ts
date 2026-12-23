import { stan, oznacz, wyplata } from '../balans/pamiec';
import { klucz } from '../balans/rozliczenie';
// ============================================================================
//  LEGENDY POLSKIE (atlas łowisk i bestiariusza, etap 4; liczby i teksty: content/legendy.ts).
//  Przy części łowisk w Polsce (krajWPunkcie) czeka rzadkie spotkanie: Borowy w dużym lesie, Baba Wodna przy
//  brzegu, Południca na polu w upalne południe, Licho nocą w zaroślach i przy wsi. Wspólny przebieg:
//   1) ślad na skraju łowiska, widoczny z trasy (podpowiedź przy 45 m); AKCJA „Zbadaj” = wskazówka i wybór;
//   2) „próba znaków” – przy rozwidleniu trzy znaki rysowane kodem, jeden pasuje do wskazówki (AKCJA przy znaku);
//   3) finał dalej niż zwykłe grupy (nigdy przy trakcie ani w strefie zakazanej): dobry znak = legenda czeka
//      spokojnie i można się z nią rozmówić (nagroda bez walki albo walka z wyboru), zły znak = legenda atakuje.
//  Pościg tylko w obrębie małego koła wokół finału – odwrót na trakt zawsze wolny. Nagroda raz dziennie na miejsce
//  (session.daily['legenda:<łowisko>']). Klątwa (udar/pech) to sztuczka walki – patrz StworAI i GameScene.
// ============================================================================

import Phaser from 'phaser';
import { PX_PER_M, distToPolyline, type CityMap } from '../map/CityMap';
import { LEGENDY, LEGENDY_TEKSTY, OPISY_LEGEND, PYTANIA_POLUDNICY, type Legenda } from '../content/legendy';
import { krajWPunkcie } from '../kraj';
import { doTraktu, profilMiejsca, wZakazanym } from '../miejsca/profil';
import { daylight } from '../map/Fog';
import { weather } from '../weather';
import type { InteractionTarget } from '../interaction';
import { session } from '../quests';
import { mapaZKlucza } from '../map/sektory';
import { today } from './Npcs';
import { teksturyTropu } from './TropOkazowy';

const M = PX_PER_M;
/** Linie, przy których legenda nie stoi (drogi kołowe i chodniki; ścieżki leśne i polne są w porządku). */
const DROGI = new Set(['major', 'medium', 'minor', 'service', 'pedestrian', 'rail', 'tram']);
const DEKAL = -1e7 + 0.6;
type Pt = { x: number; y: number };

interface LowiskoLegendy { id: string; x: number; y: number; r: number; park?: boolean }
export interface BiomLegendy { las: boolean; pole: boolean; woda: boolean }

type Aktor = { x: number; y: number; active: boolean; isDead?: boolean; peaceful?: boolean; lastProvokedAt?: number; daze?(now: number, ms: number, mark?: string): void; setData(k: string, v: unknown): unknown; setAlpha(a: number): unknown };

export interface LegendyHost {
  lowiska(): LowiskoLegendy[];
  biom(p: Pt): BiomLegendy;
  spawn(kind: Legenda, x: number, y: number, home: { x: number; y: number; r: number }): Aktor | null;
  despawn(e: Aktor, sila?: boolean): boolean;
  toast(t: string, ms?: number): void;
  dialog(title: string, text: string, buttons: string[], wybor: (i: number) => void, kto?: Aktor): void;
  prowadz(cel: (Pt & { nazwa: string }) | null): void;
  nagroda(exp: number, zloto: number, trofeum: string): void;
  czynnosc(id: string, x: number, y: number, ms: number, koniec: () => void): void;
  monety(): number;
  zaplac(n: number): boolean;
  klatwa(typ: 'udar' | 'pech', ms: number, sila: number): void;
}

type Stan = 'czeka' | 'proba' | 'droga' | 'gniew' | 'po';

interface Miejsce {
  id: string;
  l: LowiskoLegendy;
  legenda: Legenda;
  start: Pt;
  fork: Pt;
  znaki: { p: Pt; dobry: boolean; nr: number }[];
  final: Pt;
  stan: Stan;
  obrazy: Phaser.GameObjects.Image[];
  znakiObr: Phaser.GameObjects.Image[];
  aktor: Aktor | null;
  podpowiedziany: boolean;
  /** Bohater był już przy rozwidleniu (podpowiedź o znakach). */
  przyRozwidleniu: boolean;
}

function ziarno(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Stan legend w tym logowaniu (przeżywa restart sceny). */
const STAN = { nonce: -1 as number | string, stany: new Map<string, Stan>() };

/** Rysunki legend: ślady startu i znaki przy rozwidleniu (piksele świata ×2, NEAREST). */
function tekstury(scene: Phaser.Scene) {
  teksturyTropu(scene);
  if (scene.textures.exists('leg-borowy-0')) return;
  const rys = (klucz: string, w: number, h: number, f: (p: (x: number, y: number, ww: number, hh: number, k: string) => void) => void) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    f((x, y, ww, hh, k) => { g.fillStyle = k; g.fillRect(x, y, ww, hh); });
    scene.textures.addCanvas(klucz, c)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
  };
  const ink = '#1e1a24';
  // ---- Borowy ----
  rys('leg-borowy-slad', 14, 8, (p) => { for (let i = 0; i < 4; i++) { p(i * 3, 2 + (i % 2) * 2, 4, 2, ink); p(i * 3 + 1, 2 + (i % 2) * 2, 3, 1, '#7a5a34'); p(i * 3 + 3, 2 + (i % 2) * 2, 1, 1, '#e8d8b0'); } });
  rys('leg-borowy-0', 10, 12, (p) => { p(4, 0, 2, 12, ink); p(4, 0, 1, 12, '#6e4e30'); p(2, 4, 6, 3, ink); p(3, 4, 4, 2, '#c8b080'); p(2, 7, 1, 3, '#c8b080'); p(7, 7, 1, 2, '#c8b080'); });
  rys('leg-borowy-1', 12, 6, (p) => { p(0, 3, 6, 2, ink); p(1, 3, 5, 1, '#6e4e30'); p(6, 1, 6, 2, ink); p(6, 1, 5, 1, '#6e4e30'); p(5, 2, 2, 2, '#e8d8b0'); });
  rys('leg-borowy-2', 10, 8, (p) => { p(1, 4, 8, 4, ink); p(2, 5, 6, 2, '#8a8a90'); p(2, 2, 6, 3, ink); p(3, 2, 4, 2, '#a8a8b0'); p(3, 0, 4, 3, ink); p(4, 0, 2, 2, '#c0c0c8'); });
  // ---- Baba Wodna ----
  rys('leg-baba_wodna-slad', 6, 8, (p) => { p(1, 3, 4, 5, '#2e4a5a'); p(2, 4, 2, 3, '#4e7a8a'); for (let i = 0; i < 4; i++) p(i + 1, 0 + (i % 2), 1, 2, '#2e4a5a'); });
  rys('leg-baba_wodna-0', 12, 14, (p) => { p(5, 0, 1, 14, ink); p(7, 2, 1, 12, ink); p(1, 3, 10, 7, ink); p(2, 3, 8, 6, '#e8ecdc'); p(3, 5, 6, 1, '#8ab0c0'); p(2, 8, 2, 2, '#8ab0c0'); });
  rys('leg-baba_wodna-1', 10, 8, (p) => { p(2, 0, 3, 5, ink); p(3, 0, 1, 2, '#e83a2a'); p(3, 2, 1, 2, '#f0f0f0'); p(5, 4, 5, 1, '#c8c0a0'); p(6, 6, 4, 1, '#c8c0a0'); });
  rys('leg-baba_wodna-2', 6, 10, (p) => { p(0, 0, 6, 10, ink); p(1, 1, 4, 8, '#5a4636'); for (let y = 2; y < 9; y += 2) { p(1, y, 1, 1, '#c8c8d0'); p(4, y, 1, 1, '#c8c8d0'); } });
  // ---- Południca ----
  rys('leg-poludnica-slad', 14, 10, (p) => { for (let a = 0; a < 20; a++) { const x = 7 + Math.round(Math.cos(a / 20 * 6.28) * 6), y = 5 + Math.round(Math.sin(a / 20 * 6.28) * 4); p(x, y, 1, 1, '#a88a3a'); } p(5, 4, 4, 2, '#c8a858'); });
  rys('leg-poludnica-0', 12, 8, (p) => { for (let a = 0; a < 12; a++) { const x = 6 + Math.round(Math.cos(a / 12 * 6.28) * 4.5), y = 4 + Math.round(Math.sin(a / 12 * 6.28) * 3); p(x - 1, y - 1, 2, 2, a % 3 ? '#e02a2a' : '#4a8a2a'); } });
  rys('leg-poludnica-1', 10, 12, (p) => { p(4, 4, 2, 8, ink); p(4, 4, 1, 8, '#8a6a3a'); p(1, 0, 8, 2, ink); p(1, 0, 7, 1, '#d8d8d0'); p(0, 1, 2, 3, ink); p(1, 1, 1, 2, '#d8d8d0'); });
  rys('leg-poludnica-2', 12, 6, (p) => { p(1, 3, 10, 3, ink); p(2, 3, 8, 2, '#e0c870'); p(3, 0, 6, 4, ink); p(4, 0, 4, 3, '#e8d488'); p(3, 3, 6, 1, '#a83a2a'); });
  // ---- Licho ----
  rys('leg-licho-slad', 12, 6, (p) => { for (let i = 0; i < 14; i++) p((i * 7) % 12, (i * 5) % 6, 1, 1, '#f4f4f8'); });
  rys('leg-licho-0', 8, 12, (p) => { p(3, 4, 1, 8, ink); p(2, 0, 4, 9, ink); p(3, 0, 2, 8, '#2a2630'); p(3, 1, 1, 6, '#4a4458'); });
  rys('leg-licho-1', 10, 10, (p) => { for (let i = 0; i < 10; i++) { p(i, i, 2, 2, ink); p(9 - i, i, 2, 2, ink); } for (let i = 1; i < 9; i++) { p(i, i, 1, 1, '#7a5a34'); p(9 - i, i, 1, 1, '#7a5a34'); } });
  rys('leg-licho-2', 10, 9, (p) => { for (let a = 0; a < 14; a++) { const t = Math.PI * (a / 13), x = 5 + Math.round(Math.cos(t) * 4), y = 8 - Math.round(Math.sin(t) * 7); p(x - 1, y, 2, 1, ink); p(x, y, 1, 1, '#9aa0a8'); } });
}

export class Legendy {
  private miejsca = new Map<string, Miejsce | null>();
  private next = 0;
  /** Testy (TEST): wymuszenie warunków Południcy i Licha. */
  wymus: { upal?: boolean; noc?: boolean } = {};

  constructor(private scene: Phaser.Scene, private city: CityMap, private host: LegendyHost) {
    tekstury(scene);
    if (STAN.nonce !== session.nonce) { STAN.nonce = session.nonce; STAN.stany.clear(); }
  }

  private kluczDnia(m: { id: string }) { return 'legenda:' + m.id; }
  private miejsce(m:{id:string}) {return klucz('legenda',mapaZKlucza(this.city,m.id),m.id);}
  private dzisBylo(m: { id: string }) { return !!stan(this.miejsce(m)) || session.daily[this.kluczDnia(m)]?.d === today(); }

  /** Czy legenda może się teraz pokazać (Południca w upał w południe, Licho nocą). */
  private aktywna(m: Miejsce) {
    if (m.legenda === 'poludnica') {
      if (this.wymus.upal) return true;
      const h = new Date().getHours(), P = LEGENDY.poludnica;
      return (weather.temp ?? -99) > P.tempOd && h >= P.godzinyOd && h < P.godzinyDo;
    }
    if (m.legenda === 'licho') {
      if (this.wymus.noc) return true;
      const ll = this.city.toLatLon(m.final.x, m.final.y);
      return !!ll && Number.isFinite(ll.lat) && daylight(ll.lat, ll.lon) <= 0;
    }
    return true;
  }

  /** Duży połączony las wokół łowiska (Borowy). */
  private duzyLas(l: LowiskoLegendy) {
    const B = LEGENDY.borowy;
    let n = 0;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (profilMiejsca(this.city, l.x + Math.cos(a) * B.lasPromienM * M, l.y + Math.sin(a) * B.lasPromienM * M).blisko.las) n++;
    }
    return n >= B.lasNa;
  }

  /** Miejsce finału pasuje do legendy: bez drogi w pobliżu (`LEGENDY.odDrogiM`) i na właściwym gruncie. */
  private pasujeFinal(legenda: Legenda, p: Pt) {
    const R = LEGENDY.odDrogiM * M;
    for (const l of this.city.query({ x0: p.x - R, y0: p.y - R, x1: p.x + R, y1: p.y + R }).lines)
      if (DROGI.has(l.kind) && distToPolyline(l.pts, p.x, p.y) - l.width / 2 < R) return false;
    if (legenda === 'licho') return true;
    const pr = profilMiejsca(this.city, p.x, p.y);
    if (legenda === 'poludnica') return pr.grunt === 'pole' || (pr.blisko.pole && pr.grunt !== 'bruk');
    if (legenda === 'baba_wodna') return pr.blisko.woda && pr.grunt !== 'woda' && pr.grunt !== 'bruk';
    return pr.grunt === 'las' || pr.grunt === 'zarosla';
  }

  /** Plan miejsca legendy przy łowisku (stałe ziarno) albo null. */
  private planuj(l: LowiskoLegendy): Miejsce | null {
    if (l.park) return null;
    const ll = this.city.toLatLon(l.x, l.y);
    if (!ll || !Number.isFinite(ll.lat) || !LEGENDY.kraje.includes(krajWPunkcie(ll.lat, ll.lon) ?? '')) return null;
    let s = ziarno('legenda:' + l.id);
    const r = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)), (s >>> 0) / 4294967296);
    const los = r();
    const b = this.host.biom(l);
    const kandydaci: Legenda[] = [];
    if (b.woda) kandydaci.push('baba_wodna');
    if (b.pole) kandydaci.push('poludnica');
    if (b.las && this.duzyLas(l)) kandydaci.push('borowy');
    if (b.las || profilMiejsca(this.city, l.x, l.y).zabudowa === 'wies') kandydaci.push('licho');
    if (!kandydaci.length) return null;
    const legenda = kandydaci[Math.floor(r() * kandydaci.length)];
    const deszcz = weather.kind === 'deszcz' || weather.kind === 'ulewa' || weather.kind === 'burza';
    if (los > LEGENDY.szansa * (legenda === 'baba_wodna' && deszcz ? LEGENDY.deszczBaba : 1)) return null;
    const a0 = r() * Math.PI * 2, kier = r() < 0.5 ? 1 : -1;
    const wolne = (a: number, rr: number, daleko = false): Pt | null => {
      for (const dr of [0, 0.06, -0.06, 0.12, -0.12, 0.18, 0.24]) {
        const x = l.x + Math.cos(a) * l.r * (rr + dr), y = l.y + Math.sin(a) * l.r * (rr + dr);
        if (!this.city.isFree(x, y, 5, 5) || this.city.isBlocked(x, y)) continue;
        if (daleko && (doTraktu(this.city, x, y, LEGENDY.odTraktuM * M) < LEGENDY.odTraktuM * M || wZakazanym(this.city, x, y))) continue;
        return { x, y };
      }
      return null;
    };
    const start = wolne(a0, LEGENDY.startR);
    const fork = wolne(a0 + kier * LEGENDY.forkKat, LEGENDY.forkR);
    // Finał: z dala od dróg i na gruncie legendy (Południca na polu, Baba Wodna przy wodzie, Borowy w lesie).
    let final: Pt | null = null;
    for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      for (const dr of [0, 0.1, 0.2, -0.08, 0.3]) {
        const p = wolne(a0 + kier * (LEGENDY.finalKat + da), LEGENDY.finalR + dr, true);
        if (p && this.pasujeFinal(legenda, p)) { final = p; break; }
      }
      if (final) break;
    }
    if (!start || !fork || !final) return null;
    // Trzy znaki w poprzek ścieżki przy rozwidleniu; właściwy w losowym miejscu.
    const ka = a0 + kier * LEGENDY.forkKat, nx = -Math.sin(ka), ny = Math.cos(ka);
    const dobryNa = Math.floor(r() * 3), kolejnosc = [1, 2]; if (r() < 0.5) kolejnosc.reverse();
    const znaki: Miejsce['znaki'] = [];
    for (let i = 0; i < 3; i++) {
      const p = { x: fork.x + nx * (i - 1) * LEGENDY.znakiOdstepM * M, y: fork.y + ny * (i - 1) * LEGENDY.znakiOdstepM * M };
      if (this.city.isBlocked(p.x, p.y)) return null;
      znaki.push({ p, dobry: i === dobryNa, nr: i === dobryNa ? 0 : kolejnosc.shift()! });
    }
    return { id: l.id, l, legenda, start, fork, znaki, final, stan: STAN.stany.get(l.id) ?? 'czeka', obrazy: [], znakiObr: [], aktor: null, podpowiedziany: false, przyRozwidleniu: false };
  }

  private zapisz(m: Miejsce) { STAN.stany.set(m.id, m.stan); }

  private pokaz(m: Miejsce) {
    if (m.obrazy.length) return;
    const k = 'leg-' + m.legenda + '-slad';
    m.obrazy.push(this.scene.add.image(m.start.x, m.start.y, k).setScale(0.5).setAlpha(0.9).setDepth(DEKAL));
    if (m.stan === 'droga' || m.stan === 'gniew') this.droga(m);
  }

  /** Ścieżka od rozwidlenia do finału: odciski (jak w tropie okazowym), z wyraźnym łukiem. */
  private droga(m: Miejsce) {
    const a = m.fork, b = m.final;
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(3, Math.round(d / (7 * M)));
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (let i = 1; i <= n; i++) {
      const u = i / n, side = i % 2 ? 1 : -1;
      const x = a.x + (b.x - a.x) * u - Math.sin(ang) * side * 0.9 * M, y = a.y + (b.y - a.y) * u + Math.cos(ang) * side * 0.9 * M;
      m.obrazy.push(this.scene.add.image(x, y, 'okaz-lapa').setScale(0.45).setRotation(ang + Math.PI / 2).setAlpha(0.55).setDepth(DEKAL));
    }
  }

  private pokazZnaki(m: Miejsce) {
    if (m.znakiObr.length) return;
    for (const z of m.znaki) m.znakiObr.push(this.scene.add.image(z.p.x, z.p.y, `leg-${m.legenda}-${z.nr}`).setOrigin(0.5, 0.9).setScale(0.5).setDepth(z.p.y));
  }

  private schowaj(m: Miejsce) {
    for (const o of [...m.obrazy, ...m.znakiObr]) o.destroy();
    m.obrazy = []; m.znakiObr = [];
  }

  update(px: number, py: number, now: number) {
    if (now < this.next) return;
    this.next = now + 450;
    for (const l of this.host.lowiska()) {
      if (this.miejsca.has(l.id)) continue;
      if (Math.hypot(l.x - px, l.y - py) > l.r * 1.6 + 400 * M) continue;
      if (!this.city.ready({ x0: l.x - l.r * 1.6, y0: l.y - l.r * 1.6, x1: l.x + l.r * 1.6, y1: l.y + l.r * 1.6 })) continue;
      this.miejsca.set(l.id, this.planuj(l));
    }
    for (const m of this.miejsca.values()) {
      if (!m) continue;
      if (m.stan === 'po' || (this.dzisBylo(m) && !m.aktor)) { if (m.stan !== 'po') { m.stan = 'po'; this.zapisz(m); } this.schowaj(m); continue; }
      if (!this.aktywna(m) && !m.aktor) { this.schowaj(m); continue; }
      const dStart = Math.hypot(m.start.x - px, m.start.y - py);
      const wTrakcie = m.stan !== 'czeka';
      const widac = dStart < LEGENDY.widacM * M || (wTrakcie && Math.hypot(m.l.x - px, m.l.y - py) < m.l.r * 2.2);
      if (widac) { this.pokaz(m); if (m.stan === 'proba') this.pokazZnaki(m); } else this.schowaj(m);
      if (m.stan === 'czeka' && !m.podpowiedziany && dStart < LEGENDY.podpowiedzM * M) { m.podpowiedziany = true; this.host.toast(OPISY_LEGEND[m.legenda].podpowiedz(), 4500); }
      if (m.stan === 'proba' && !m.przyRozwidleniu && Math.hypot(m.fork.x - px, m.fork.y - py) < 18 * M) { m.przyRozwidleniu = true; this.host.toast(LEGENDY_TEKSTY.proba, 4200); }
      if ((m.stan === 'droga' || m.stan === 'gniew') && !m.aktor && Math.hypot(m.final.x - px, m.final.y - py) < LEGENDY.pokazM * M) this.wypusc(m, now);
      if (m.aktor && (!m.aktor.active || m.aktor.isDead)) m.aktor = null;
      if (m.aktor && Math.hypot(m.final.x - px, m.final.y - py) > LEGENDY.znikaM * M && this.host.despawn(m.aktor)) m.aktor = null;
    }
  }

  private wypusc(m: Miejsce, now: number) {
    const e = this.host.spawn(m.legenda, m.final.x, m.final.y, { x: m.final.x, y: m.final.y, r: LEGENDY.terenM * M });
    if (!e) return;
    e.setData('legenda', m.id);
    oznacz(e,{k:this.miejsce(m),i:0,ile:1});
    m.aktor = e;
    this.host.prowadz(null);
    if (m.stan === 'droga') e.peaceful = true;
    else { this.rozgniewaj(m, now); }
  }

  private rozgniewaj(m: Miejsce, now: number) {
    const e = m.aktor;
    if (!e) return;
    e.peaceful = false;
    e.lastProvokedAt = now;
    this.host.toast(OPISY_LEGEND[m.legenda].gniew(), 3600);
  }

  /** Legenda padła w walce: zapis na dziś. Zwraca legendę (GameScene zdejmuje jej klątwę). */
  zabita(e: unknown): Legenda | null {
    for (const m of this.miejsca.values()) {
      if (!m || m.aktor !== e) continue;
      m.aktor = null;
      this.zakoncz(m);
      this.host.toast(OPISY_LEGEND[m.legenda].pokonana(), 4800);
      return m.legenda;
    }
    return null;
  }

  private zakoncz(m: Miejsce) {
    m.stan = 'po';
    this.zapisz(m);
    if(!stan(this.miejsce(m))) wyplata({k:this.miejsce(m),kind:'!legenda',i:0,ile:1},session.exp,()=>0);
    session.daily[this.kluczDnia(m)] = { d: today(), n: 1, a: 0 };
    this.scene.time.delayedCall(3000, () => this.schowaj(m));
  }

  /** Nagroda pokojowa: EXP, złoto, trofeum; legenda odchodzi. */
  private nagroda(m: Miejsce) {
    const O = OPISY_LEGEND[m.legenda], N = LEGENDY.nagroda;
    if (this.dzisBylo(m)) return;
    const wynik=wyplata({k:this.miejsce(m),kind:'!pokoj',i:0,ile:1},session.exp,()=>0);
    const zloto = N.zloto[0] + Math.floor(wynik.los() * (N.zloto[1] - N.zloto[0] + 1));
    this.host.nagroda(wynik.suma, zloto, O.trofeum);
    this.host.dialog(O.tytul(), O.nagrodaTekst() + '\n\n' + LEGENDY_TEKSTY.nagroda(N.exp, zloto), ['OK'], () => {}, m.aktor ?? undefined);
    this.odejdz(m);
  }

  private odejdz(m: Miejsce) {
    const e = m.aktor;
    if (e) { this.scene.tweens.add({ targets: e, alpha: 0, duration: 900, onComplete: () => { this.host.despawn(e, true); } }); }
    m.aktor = null;
    this.zakoncz(m);
  }

  /** AKCJA: ślad (start), znaki przy rozwidleniu, rozmowa ze spokojną legendą. */
  cele(px: number, py: number): InteractionTarget[] {
    const out: InteractionTarget[] = [];
    for (const m of this.miejsca.values()) {
      if (!m || !m.obrazy.length) continue;
      const O = OPISY_LEGEND[m.legenda];
      if (m.stan === 'czeka' && Math.hypot(m.start.x - px, m.start.y - py) < 40)
        out.push({ id: 'legenda:' + m.id, x: m.start.x, y: m.start.y, kind: 'use', label: O.slad(), krotko: LEGENDY_TEKSTY.zbadaj, range: 28, run: () => this.zbadaj(m) });
      if (m.stan === 'proba') for (const z of m.znaki) if (Math.hypot(z.p.x - px, z.p.y - py) < 40)
        out.push({ id: `legenda:${m.id}:znak:${z.nr}`, x: z.p.x, y: z.p.y, kind: 'use', label: LEGENDY_TEKSTY.znakTytul, krotko: LEGENDY_TEKSTY.zbadajZnak, range: 22, run: () => this.znak(m, z) });
      const e = m.aktor;
      if (e?.peaceful && e.active && Math.hypot(e.x - px, e.y - py) < 60)
        out.push({ id: 'legenda:' + m.id + ':rozmowa', x: e.x, y: e.y, kind: 'talk', label: O.tytul(), krotko: LEGENDY_TEKSTY.porozmawiaj, range: 40, run: () => this.rozmowa(m) });
    }
    return out;
  }

  private zbadaj(m: Miejsce) {
    if (this.dzisBylo(m)) { this.host.toast(LEGENDY_TEKSTY.dzisJuz, 3000); return; }
    const O = OPISY_LEGEND[m.legenda];
    this.host.dialog(O.tytul(), O.wstep(), [LEGENDY_TEKSTY.idz, LEGENDY_TEKSTY.zostaw], (i) => {
      if (i !== 0) return;
      m.stan = 'proba';
      this.zapisz(m);
      this.pokazZnaki(m);
      this.host.prowadz({ ...m.fork, nazwa: LEGENDY_TEKSTY.rozwidlenie });
    });
  }

  private znak(m: Miejsce, z: Miejsce['znaki'][number]) {
    const O = OPISY_LEGEND[m.legenda];
    this.host.dialog(LEGENDY_TEKSTY.znakTytul, O.znaki[z.nr].opis(), [LEGENDY_TEKSTY.wybierz, LEGENDY_TEKSTY.inny], (i) => {
      if (i !== 0 || m.stan !== 'proba') return;
      m.stan = z.dobry ? 'droga' : 'gniew';
      this.zapisz(m);
      this.host.toast(z.dobry ? O.dobryZnak() : O.zlyZnak(), 4800);
      for (const o of m.znakiObr) o.destroy();
      m.znakiObr = [];
      this.droga(m);
      this.host.prowadz({ ...m.final, nazwa: LEGENDY_TEKSTY.finalCel });
    });
  }

  private rozmowa(m: Miejsce) {
    const O = OPISY_LEGEND[m.legenda], e = m.aktor;
    if (!e) return;
    const L = LEGENDY;
    this.host.dialog(O.tytul(), O.rozmowa(), [O.pokojowo(), O.walcz(), O.odejdz()], (i) => {
      if (!m.aktor) return;
      const now = this.scene.time.now;
      if (i === 1) {
        this.rozgniewaj(m, now);
        // Licho zaskoczone od właściwej strony – chwilę oszołomione.
        if (m.legenda === 'licho') e.daze?.(now, 2000, '💫');
        return;
      }
      if (i !== 0) return;
      if (m.legenda === 'borowy') this.nagroda(m);
      else if (m.legenda === 'baba_wodna') {
        this.host.toast(LEGENDY_TEKSTY.naprawiasz, 2000);
        this.host.czynnosc('legenda:' + m.id + ':linka', e.x, e.y, L.baba.naprawaMs, () => this.nagroda(m));
      } else if (m.legenda === 'poludnica') this.pytanie(m);
      else if (m.legenda === 'licho') {
        if (!this.host.zaplac(L.licho.moneta)) { this.host.toast(LEGENDY_TEKSTY.bezMonet, 2600); return; }
        this.host.toast(O.nagrodaTekst(), 4200);
        this.odejdz(m);
      }
    }, e);
  }

  /** Południca: pytanie; dobra odpowiedź – nagroda, zła – udar i walka. */
  private pytanie(m: Miejsce) {
    const q = PYTANIA_POLUDNICY[Math.floor(Math.random() * PYTANIA_POLUDNICY.length)];
    const kolej = [0, 1, 2].sort(() => Math.random() - 0.5);
    this.host.dialog(OPISY_LEGEND.poludnica.tytul(), q.pytanie(), kolej.map((k) => q.odp[k]()), (i) => {
      if (!m.aktor) return;
      if (kolej[i] === 0) { this.nagroda(m); return; }
      this.host.toast(LEGENDY_TEKSTY.blednaOdpowiedz, 3000);
      this.host.klatwa('udar', 20000, 0.3);
      this.rozgniewaj(m, this.scene.time.now);
    }, m.aktor ?? undefined);
  }

  /** Dla testów: wszystkie zaplanowane miejsca. */
  get lista() { return [...this.miejsca.values()].filter((m): m is Miejsce => !!m); }

  destroy() {
    for (const m of this.miejsca.values()) if (m) this.schowaj(m);
    this.miejsca.clear();
  }
}
