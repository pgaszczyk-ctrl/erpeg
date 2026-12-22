import { hashLochu } from '../loch/plan';
import { miejsca, stan, migawka } from './pamiec';
import { punkt } from './rozliczenie';
import { GRANICA_M, PRZERWA_MS, SesjaFal, type MiejsceFal, type NumerFali, type Ocalaly, type PunktFal,
  type SpotkanieFal, type ZdarzenieFali } from './fale/index';
import { planGrupy } from './grupy/index';
import type { GatunekGrupy } from './grupy/dane';

export type Plan = ReturnType<typeof planGrupy>;
export type RolaFali = Plan['czlonkowie'][number];
export type Miejsce = MiejsceFal & PunktFal & { gatunek: GatunekGrupy; podZiemia?: boolean };
export const seedKanalu = (m:MiejsceFal) => hashLochu(`kanal|${punkt(m)}`);
export type Udzial = { miejsce: Miejsce; plan: Plan; czlonek: RolaFali };
export type Przydzial = { punkt: PunktFal; czlonek: RolaFali };
export interface ObslugaFal<T extends { hp: number }> {
  /** All positions must be valid together. Returning null defers the whole wave. */
  ustaw(m: Miejsce, plan: Plan, zywi: readonly RolaFali[]): Przydzial[] | null;
  maxHp(m: Miejsce, c: RolaFali): number;
  stworz(u: Udzial, p: PunktFal, zycie: Ocalaly): T;
  usun(e: T): void;
  sygnal(m: Miejsce, plan: Plan, zd: ZdarzenieFali): void;
  nagroda(m: Miejsce, plan: Plan): boolean;
}

interface Wpis {
  m: Miejsce;
  seria: SpotkanieFal;
  ziarno: string;
  plan?: Plan;
  czekaj: number;
  zakonczono: boolean;
  oblicz: boolean;
  pamietaj?: boolean;
  wezwana?: NumerFali;
}
type Rejestr = { sesja: SesjaFal; nonce: number; miejsca: Map<string, Wpis> };
let rejestr: Rejestr | undefined;
const klucz = (m: MiejsceFal) => JSON.stringify([m.mapa,m.zrodlo,m.id]);
function sklad(w: Wpis, fala: NumerFali, ranga = fala): Plan {
  if (w.plan?.fala === fala && w.plan.ranga === ranga) return w.plan;
  return w.plan = planGrupy({ ziarno: w.ziarno, gatunek: w.m.gatunek, fala, ranga });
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
        rejestr.miejsca.set(klucz(m),{m,ziarno,seria:sesja.otworz(s.klucz,s.srodek),
          czekaj:0,zakonczono:s.blokada && !s.ocalali.length,oblicz:true,pamietaj:true});
      }
    }
    this.dane = rejestr;
    migawka(()=>this.utrwal());
    for (const w of this.dane.miejsca.values()) {
      if (w.zakonczono) continue;
      if (kanal) {
        if (w.m.gatunek !== 'glut' || seedKanalu(w.m) !== kanal.seed) continue;
        const s = w.seria.stan;
        if ((s.oczekuje ?? s.fala) !== kanal.poziom || kanal.poziom < 3) continue;
        w.m.podZiemia = true;
        this.zywe.add(w);
        w.oblicz = true;
        if (s.oczekuje) w.wezwana = s.oczekuje;
        continue;
      }
      if (w.m.podZiemia) continue;
      if (w.m.mapa !== mapa) {
        this.krokMiejsca(w, 0, Infinity, false);
        continue;
      }
      this.zywe.add(w);
      w.oblicz = true;
      const s = w.seria.stan;
      if (s.oczekuje && s.oczekuje > 1 && (w.m.gatunek !== 'glut' || w.wezwana))
        this.h.sygnal(w.m, sklad(w,s.oczekuje), { typ:'zapowiedz',fala:s.oczekuje,ranga:s.oczekuje });
    }
  }

  private utrwal() {
    for(const w of this.dane.miejsca.values()) {
      const s=stan(punkt(w.m));
      if(!s) continue;
      this.zapiszHp(w);
      s.fale={m:w.m,ziarno:w.ziarno,zapis:w.seria.zapisz()};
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
  // Zamknięty właz nie ma timera. Wyłącznie aktualna akcja przy tym
  // konkretnym włazie może wywołać kolejną grupę na powierzchnię.
  wezwij(m:Miejsce, numer:number, gracz:PunktFal) {
    const w=this.dane.miejsca.get(klucz(m)), n=w?.seria.oczekuje;
    if (!w || !n || n!==numer || w.wezwana || w.m.podZiemia || this.kanal ||
        !this.zywe.has(w) || w.m.gatunek!=='glut' || w.seria.odlegloscM(gracz,this.skala)>9) return false;
    w.wezwana=n;
    this.h.sygnal(w.m,sklad(w,n),{typ:'zapowiedz',fala:n,ranga:n});
    return true;
  }
  wlazy() {
    const wynik:{m:Miejsce; numer:NumerFali; alarm:boolean}[]=[];
    for (const w of this.dane.miejsca.values()) {
      if(w.zakonczono || w.m.gatunek!=='glut' || w.m.mapa!==this.mapa) continue;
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
  trwa(k: MiejsceFal) {
    const w = this.dane.miejsca.get(klucz(k));
    return !!w && !w.zakonczono && this.zywe.has(w) &&
      !(w.m.gatunek==='glut' && w.seria.oczekuje && !w.wezwana);
  }
  rozbite(k: MiejsceFal) { return this.dane.miejsca.has(klucz(k)); }

  /** The source calls this once, after its normal award / prop unlock. */
  poPierwszej(m: Miejsce, gracz: PunktFal) {
    if (this.rozbite(m) || m.mapa !== this.mapa) return false;
    const { mapa, zrodlo, id, x, y, gatunek } = m;
    m = { mapa, zrodlo, id, x, y, gatunek };
    const seria = this.dane.sesja.otworz({mapa,zrodlo,id},{x,y});
    const w: Wpis = { m: {...m}, seria, ziarno: this.dane.nonce+'|'+klucz(m), czekaj:0, zakonczono:false, oblicz:false };
    w.pamietaj=!!stan(punkt(m));
    this.dane.miejsca.set(klucz(m),w);
    this.zywe.add(w);
    const odlegloscM = seria.odlegloscM(gracz,this.skala);
    // One completion token for the existing group, no synthetic monster or loot.
    seria.krok({ nr:0,dtMs:0,odlegloscM,przygotuj:()=>[{ id:'pierwsza',maxHp:1 }] });
    seria.zabity('pierwsza');
    this.krokMiejsca(w,0,odlegloscM,false);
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
      for (const w of this.odlozone) if (w.seria.odlegloscM(gracz,this.skala) < 85) {
        this.odlozone.delete(w);
        this.zywe.add(w);
        w.oblicz = true;
      }
    }
    for (const w of this.zywe) this.krokMiejsca(w, dtMs, this.kanal ? 0 : w.seria.odlegloscM(gracz,this.skala), porazka);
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
    if(m.gatunek==='glut' && seria.oczekuje && !w.wezwana) return;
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
      nr:seria.ostatniaKlatka+1, dtMs:this.kanal && w.wezwana ? PRZERWA_MS : dtMs, odlegloscM, porazka,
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
      if (zd.typ === 'zapowiedz' && m.gatunek==='glut') continue;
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
        if (!w.zakonczono && this.mapa === m.mapa) this.odlozone.add(w);
      }
      this.h.sygnal(m,plan,zd);
    }
    // A group recalled after retreat is already locked. It will never emit a
    // second "koniec", but must leave the active scene again on departure or defeat.
    if ((porazka || odlegloscM > GRANICA_M) && this.zywe.has(w) && seria.stan.blokada) {
      this.schowaj(w);
      this.zywe.delete(w);
      if (!w.zakonczono && this.mapa === m.mapa) this.odlozone.add(w);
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
      mapa.set(czlonek.id,this.h.stworz({miejsce:m,plan,czlonek},punkt,o));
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
