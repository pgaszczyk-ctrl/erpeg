import { hashLochu } from '../loch/plan';
import { miejsca, stan, migawka } from './pamiec';
import { punkt } from './rozliczenie';
import { GRANICA_M, PRZERWA_MS, SesjaFal, type MiejsceFal, type NumerFali, type Ocalaly, type PunktFal,
  type SpotkanieFal, type ZdarzenieFali } from './fale/index';
import { planGrupy } from './grupy/index';
import type { GatunekGrupy } from './grupy/dane';
import { rng } from '../rng';
import { WEJSCIA } from './wejscia';
import { przenies, tenSamSwiat } from '../map/sektory';

export type Plan = ReturnType<typeof planGrupy>;
export type RolaFali = Plan['czlonkowie'][number];
export type Miejsce = MiejsceFal & PunktFal & { gatunek: GatunekGrupy; podZiemia?: boolean };
export const seedKanalu = (m:MiejsceFal) => hashLochu(`kanal|${punkt(m)}`);
/** Pod wejściem powierzchniowa walka kończy się na tej fali. */
export const FAL_NA_ULICY = 2;
export type Udzial = { miejsce: Miejsce; plan: Plan; czlonek: RolaFali };
export type Przydzial = { punkt: PunktFal; czlonek: RolaFali };
export interface ObslugaFal<T extends { hp: number }> {
  /** All positions must be valid together. Returning null defers the whole wave. */
  ustaw(m: Miejsce, plan: Plan, zywi: readonly RolaFali[]): Przydzial[] | null;
  maxHp(m: Miejsce, c: RolaFali): number;
  /** `nowa` = fala właśnie nadeszła (wychodzą jeden po drugim), inaczej wracają na swoje miejsca. */
  stworz(u: Udzial, p: PunktFal, zycie: Ocalaly, nowa: boolean): T;
  /** Bohater podszedł do wejścia? */
  przyWejsciu(m: Miejsce): boolean;
  usun(e: T): void;
  sygnal(m: Miejsce, plan: Plan, zd: ZdarzenieFali): void;
  nagroda(m: Miejsce, plan: Plan): boolean;
}

interface Wpis {
  /** Współrzędne na mapie bieżącej sceny. */
  m: Miejsce;
  /** Współrzędne na mapie właściciela (`m.mapa`): tylko te trafiają do zapisu, więc nie zależą od tego, skąd się przyszło. */
  kan: PunktFal;
  seria: SpotkanieFal;
  ziarno: string;
  plan?: Plan;
  czekaj: number;
  zakonczono: boolean;
  oblicz: boolean;
  pamietaj?: boolean;
  wezwana?: NumerFali;
  /** Ile jeszcze ciszy, zanim podejście obudzi falę II (ms). */
  oddech?: number;
}
type Rejestr = { sesja: SesjaFal; nonce: number; miejsca: Map<string, Wpis> };
let rejestr: Rejestr | undefined;
const klucz = (m: MiejsceFal) => JSON.stringify([m.mapa,m.zrodlo,m.id]);
function sklad(w: Wpis, fala: NumerFali, ranga = fala): Plan {
  if (w.plan?.fala === fala && w.plan.ranga === ranga) return w.plan;
  return w.plan = planGrupy({ ziarno: w.ziarno, gatunek: w.m.gatunek, fala, ranga, ile: fala === 2 ? ileWyjdzie(w) : undefined });
}
/** Fala II: 3–6 sztuk z ziarna miejsca. Zaczęta fala (także ze starszego zapisu) zachowuje swój skład. */
function ileWyjdzie(w: Wpis) {
  const s = w.seria.stan;
  if (s.fala === 2) return s.ocalali.length + s.polegli.filter(id => id.startsWith('2/')).length;
  const [a, b] = WEJSCIA.ile;
  return a + Math.floor(rng(hashLochu('ile|' + w.ziarno))() * (b - a + 1));
}

/**
 * The two map systems own the original group and the prop reward. The shared
 * system takes over at its last death. Stored entries contain no Phaser objects.
 * A new scene only replaces the views, a new login also replaces the registry.
 */
export class Posilki<T extends { hp: number }> {
  private dane: Rejestr;
  private aktorzy = new Map<Wpis,Map<string,T>>();
  private zywe = new Set<Wpis>();
  private odlozone = new Set<Wpis>();
  private kontrola = 0;
  constructor(nonce: number, private mapa: string, private skala: number, private h: ObslugaFal<T>, private kanal?: {seed:number; poziom:number}) {
    if (!rejestr || rejestr.nonce !== nonce) {
      const wpisy=miejsca().flatMap(([,s])=>s.fale?[s.fale]:[]);
      const sesja=new SesjaFal(String(nonce),{wersja:1,sesja:String(nonce),miejsca:wpisy.map(w=>w.zapis)});
      rejestr = { nonce, sesja, miejsca: new Map() };
      for (const {m,ziarno,zapis} of wpisy) {
        const s=zapis.stan;
        rejestr.miejsca.set(klucz(m),{m,kan:{x:m.x,y:m.y},ziarno,seria:sesja.otworz(s.klucz,s.srodek),
          czekaj:0,zakonczono:s.blokada && !s.ocalali.length,oblicz:true,pamietaj:true});
      }
    }
    this.dane = rejestr;
    migawka(()=>this.utrwal());
    for (const w of this.dane.miejsca.values()) {
      if (w.zakonczono) continue;
      if (kanal) {
        if (seedKanalu(w.m) !== kanal.seed) continue;
        const s = w.seria.stan;
        if ((s.oczekuje ?? s.fala) !== kanal.poziom || kanal.poziom < 3) continue;
        w.m.podZiemia = true;
        this.zywe.add(w);
        w.oblicz = true;
        if (s.oczekuje) w.wezwana = s.oczekuje;
        continue;
      }
      if (w.m.podZiemia) continue;
      this.ustawNaMapie(w);
      if (!this.tu(w.m)) {
        this.krokMiejsca(w, 0, Infinity, false);
        continue;
      }
      this.zywe.add(w);
      w.oblicz = true;
    }
  }

  /** Miejsce leży na tej mapie (mapy świata to jeden ląd, src/map/sektory.ts). */
  private tu(m: MiejsceFal) { return tenSamSwiat(m.mapa, this.mapa); }
  private ustawNaMapie(w: Wpis) {
    const p = przenies(w.m.mapa, this.mapa, w.kan);
    if (p) Object.assign(w.m, p);
  }
  private odlegloscM(w: Wpis, gracz: PunktFal) {
    return w.seria.odlegloscM(przenies(this.mapa, w.m.mapa, gracz) ?? gracz, this.skala);
  }

  private utrwal() {
    for(const w of this.dane.miejsca.values()) {
      const s=stan(punkt(w.m));
      if(!s) continue;
      this.zapiszHp(w);
      s.fale={m:{...w.m,...w.kan},ziarno:w.ziarno,zapis:w.seria.zapisz()};
    }
  }

  private porzadki=0;
  private odnow() {
    for(const [id,w] of this.dane.miejsca) {
      if(!w.pamietaj || stan(punkt(w.m))) continue;
      this.schowaj(w);
      this.zywe.delete(w);
      this.odlozone.delete(w);
      this.dane.sesja.usun(w.m);
      this.dane.miejsca.delete(id);
    }
  }
  stan(k: MiejsceFal) { return this.dane.miejsca.get(klucz(k))?.seria.stan; }
  /** Wejścia, z których coś jeszcze wyjdzie albo do których trzeba zejść (numer = następna fala). */
  wlazy() {
    const wynik:{m:Miejsce; numer:NumerFali; alarm:boolean}[]=[];
    for (const w of this.dane.miejsca.values()) {
      if(w.zakonczono || !this.tu(w.m)) continue;
      const n=w.seria.oczekuje ?? (w.m.podZiemia ? w.seria.stan.fala : 0);
      if(n) wynik.push({m:w.m,numer:n,alarm:!!w.wezwana});
    }
    return wynik;
  }
  get pozostalo() {
    for(const w of this.zywe) {
      const s=w.seria.stan;
      if (s.oczekuje && s.oczekuje===this.kanal?.poziom) return sklad(w,s.oczekuje).czlonkowie.length;
      return s.ocalali.length;
    }
    return 0;
  }
  get moznaNizej() {
    for(const w of this.zywe) if(this.kanal && w.seria.oczekuje===this.kanal.poziom+1) return true;
    return false;
  }
  /** Wydarzenie nieskończone: czerwona mgiełka zostaje, mieszkańcy omijają miejsce. */
  trwa(k: MiejsceFal) {
    const w = this.dane.miejsca.get(klucz(k));
    return !!w && !w.zakonczono;
  }
  skonczone(k: MiejsceFal) { return !!this.dane.miejsca.get(klucz(k))?.zakonczono; }
  rozbite(k: MiejsceFal) { return this.dane.miejsca.has(klucz(k)); }

  /** The source calls this once, after its normal award / prop unlock. */
  poPierwszej(m: Miejsce, gracz: PunktFal) {
    if (this.rozbite(m) || !this.tu(m)) return false;
    const { mapa, zrodlo, id, x, y, gatunek } = m;
    const kan = przenies(this.mapa, mapa, m) ?? { x, y };
    m = { mapa, zrodlo, id, x, y, gatunek };
    const seria = this.dane.sesja.otworz({mapa,zrodlo,id},kan);
    const w: Wpis = { m: {...m}, kan, seria, ziarno: this.dane.nonce+'|'+klucz(m), czekaj:0, zakonczono:false, oblicz:false, oddech:WEJSCIA.oddechMs };
    w.pamietaj=!!stan(punkt(m));
    this.dane.miejsca.set(klucz(m),w);
    this.zywe.add(w);
    const odlegloscM = this.odlegloscM(w,gracz);
    // One completion token for the existing group, no synthetic monster or loot.
    seria.krok({ nr:0,dtMs:0,odlegloscM,przygotuj:()=>[{ id:'pierwsza',maxHp:1 }] });
    seria.zabity('pierwsza');
    this.krokMiejsca(w,0,odlegloscM,false);
    return true;
  }

  /** Drużyna pokonała wspólną falę II. Dalszą część w podziemiu każdy przechodzi u siebie, więc
   * lokalny rejestr zaczyna od trzeciej. Wołać dopiero, gdy dziennik ma komplet nagród za obie. */
  przejmij(m: Miejsce) {
    if (this.rozbite(m) || !this.tu(m) || this.kanal) return false;
    const kan = przenies(this.mapa, m.mapa, m) ?? { x:m.x, y:m.y };
    const seria = this.dane.sesja.otworz({mapa:m.mapa,zrodlo:m.zrodlo,id:m.id},kan);
    for (const id of ['pierwsza','druga']) {
      seria.krok({ nr:seria.ostatniaKlatka+1,dtMs:PRZERWA_MS,odlegloscM:0,przygotuj:()=>[{ id,maxHp:1 }] });
      seria.zabity(id);
      seria.krok({ nr:seria.ostatniaKlatka+1,dtMs:0,odlegloscM:0 }); // zwycięstwo, czeka następna
    }
    seria.odbierz(1); seria.odbierz(2);
    const w: Wpis = { m:{...m}, kan, seria, ziarno:this.dane.nonce+'|'+klucz(m), czekaj:0, zakonczono:false, oblicz:false, pamietaj:true };
    this.dane.miejsca.set(klucz(m),w);
    this.zywe.add(w);
    return true;
  }

  zabity(u: Udzial, e: T) {
    const w = this.dane.miejsca.get(klucz(u.miejsce));
    if (!w || this.aktorzy.get(w)?.get(u.czlonek.id) !== e || !w.seria.zabity(u.czlonek.id)) return false;
    this.aktorzy.get(w)!.delete(u.czlonek.id);
    return true;
  }

  krok(gracz: PunktFal, dtMs: number, porazka = false) {
    if ((this.porzadki-=dtMs)<=0) { this.porzadki=500; this.odnow(); }
    if (!porazka && this.odlozone.size && (this.kontrola -= dtMs) <= 0) {
      this.kontrola = 400;
      for (const w of this.odlozone) if (this.odlegloscM(w,gracz) < 85) {
        this.odlozone.delete(w);
        this.zywe.add(w);
        w.oblicz = true;
      }
    }
    if (!this.kanal && !porazka) for (const w of this.zywe) {
      if (w.wezwana || w.seria.oczekuje !== FAL_NA_ULICY) continue;
      if ((w.oddech = (w.oddech ?? 0) - dtMs) > 0 || !this.h.przyWejsciu(w.m)) continue;
      w.wezwana = FAL_NA_ULICY;
      this.h.sygnal(w.m,sklad(w,FAL_NA_ULICY),{typ:'zapowiedz',fala:FAL_NA_ULICY,ranga:FAL_NA_ULICY});
    }
    for (const w of this.zywe) this.krokMiejsca(w, dtMs, this.kanal ? 0 : this.odlegloscM(w,gracz), porazka);
  }

  private schowaj(w: Wpis) {
    for (const e of this.aktorzy.get(w)?.values() ?? []) this.h.usun(e);
    this.aktorzy.delete(w);
  }

  private zapiszHp(w: Wpis) {
    for (const [id,e] of this.aktorzy.get(w) ?? []) w.seria.ustawHp(id,e.hp);
  }

  private krokMiejsca(w: Wpis, dtMs: number, dystans: number, porazka: boolean) {
    const { m, seria } = w;
    // Bez zegara: falę II budzi podejście, następne czekają w podziemiu.
    if(seria.oczekuje && !w.wezwana) return;
    const odlegloscM = Number.isFinite(dystans) ? dystans : Number.MAX_SAFE_INTEGER;
    this.zapiszHp(w);
    w.czekaj -= dtMs;
    let miejsca: Przydzial[] | null = null;
    const ustaw = (plan: Plan, zywi: readonly RolaFali[]) => {
      if (w.czekaj > 0) return null;
      const p = this.h.ustaw(m,plan,zywi);
      if (!p || p.length !== zywi.length) { w.czekaj = 350; return null; }
      return p;
    };
    const zdarzenia = seria.krok({
      nr:seria.ostatniaKlatka+1, dtMs:!w.wezwana ? dtMs : this.kanal ? PRZERWA_MS : dtMs*4, odlegloscM, porazka,
      przygotuj: fala => {
        const plan = sklad(w,fala);
        miejsca = ustaw(plan,plan.czlonkowie);
        return miejsca?.map(({czlonek:c})=>({id:c.id,maxHp:this.h.maxHp(m,c)})) ?? null;
      },
      maxPoOdwrocie: (id,ranga) => {
        const plan = sklad(w, (ranga+1) as NumerFali,ranga);
        return this.h.maxHp(m,plan.czlonkowie.find(c=>c.id===id)!);
      },
    });
    for (const zd of zdarzenia) {
      if (zd.typ === 'zgon') continue;
      if (zd.typ === 'nadejscie') w.wezwana=undefined;
      if (zd.typ === 'zapowiedz') continue;
      if (zd.typ === 'zwyciestwo' && zd.fala === 1) { seria.odbierz(1); continue; }
      const plan = sklad(w,zd.fala,zd.ranga);
      if (zd.typ === 'zwyciestwo') {
        this.aktorzy.delete(w);
        seria.odbierz(zd.fala, () => zd.ranga !== zd.fala || this.h.nagroda(m,plan));
        if (seria.stan.blokada) { w.zakonczono = true; this.zywe.delete(w); }
      }
      if (zd.typ === 'nadejscie') w.oblicz = true;
      if (zd.typ === 'koniec') {
        this.schowaj(w);
        this.zywe.delete(w);
        w.zakonczono = !seria.stan.ocalali.length;
        if (!w.zakonczono && this.tu(m)) this.odlozone.add(w);
      }
      this.h.sygnal(m,plan,zd);
    }
    // A group recalled after retreat is already locked. It will never emit a
    // second "koniec", but must leave the active scene again on departure or defeat.
    if ((porazka || odlegloscM > GRANICA_M) && this.zywe.has(w) && seria.stan.blokada) {
      this.schowaj(w);
      this.zywe.delete(w);
      if (!w.zakonczono && this.tu(m)) this.odlozone.add(w);
      return;
    }
    if (!w.oblicz || !this.zywe.has(w) || w.czekaj > 0) return;
    const s = seria.stan;
    if (!s.ocalali.length || !s.fala || !s.ranga) { w.oblicz = false; return; }
    if (s.blokada && odlegloscM >= 85) {
      this.odlozone.add(w); this.zywe.delete(w); return;
    }
    const plan = sklad(w,s.fala,s.ranga);
    const punkty = miejsca ?? ustaw(plan,plan.czlonkowie.filter(c=>s.ocalali.some(o=>o.id===c.id)));
    if (!punkty) return;
    const mapa = new Map<string,T>();
    this.aktorzy.set(w,mapa);
    for (const {czlonek,punkt} of punkty) {
      const o = s.ocalali.find(a=>a.id===czlonek.id)!;
      mapa.set(czlonek.id,this.h.stworz({miejsce:m,plan,czlonek},punkt,o,!!miejsca && !this.kanal));
    }
    w.oblicz = false;
  }

  /** Save before shutdown. Phaser itself destroys the remaining actors. */
  odloz() {
    for (const w of this.zywe) this.zapiszHp(w);
    this.utrwal();
    this.aktorzy.clear();
    migawka();
  }
}
