import { miejsca, stan, migawka } from './pamiec';
import { punkt } from './rozliczenie';
import { GRANICA_M, SesjaFal, type MiejsceFal, type NumerFali, type Ocalaly, type PunktFal,
  type SpotkanieFal, type ZdarzenieFali } from './fale/index';
import { planGrupy } from './grupy/index';
import type { GatunekGrupy } from './grupy/dane';

export type Plan = ReturnType<typeof planGrupy>;
export type RolaFali = Plan['czlonkowie'][number];
export type Miejsce = MiejsceFal & PunktFal & { gatunek: GatunekGrupy };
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
  constructor(nonce: number, private mapa: string, private skala: number, private h: ObslugaFal<T>) {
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
      if (w.m.mapa !== mapa) {
        this.krokMiejsca(w, 0, Infinity, false);
        continue;
      }
      this.zywe.add(w);
      w.oblicz = true;
      const s = w.seria.stan;
      if (s.oczekuje && s.oczekuje > 1)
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
  trwa(k: MiejsceFal) {
    const w = this.dane.miejsca.get(klucz(k));
    return !!w && !w.zakonczono && this.zywe.has(w);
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
    for (const w of this.zywe) this.krokMiejsca(w, dtMs, w.seria.odlegloscM(gracz,this.skala), porazka);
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
      nr:seria.ostatniaKlatka+1, dtMs, odlegloscM, porazka,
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
