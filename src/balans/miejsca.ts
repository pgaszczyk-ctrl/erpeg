import { stan, oznacz, zaplacono } from './pamiec';
import { punkt } from './rozliczenie';
import { PX_PER_M as M, type CityMap } from '../map/CityMap';
import { przyDuzymCudzie } from '../content/cudaWTerenie';
import { punktPamieci } from '../content/miejscaPamieci';
import { wZakazanym } from '../miejsca/profil';
import { tenSamSwiat } from '../map/sektory';
import type { PunktFal } from './fale/index';
import type { Miejsce, Plan, Przydzial, RolaFali } from './posilki';

/** Integrator dostarcza te opcje tylko dla sesji z włączonymi falami. */
export interface OpcjeMiejsca {
  poPierwszej?(m: Miejsce): void;
  rozbite?(m: Miejsce): boolean;
  trwa?(m: Miejsce): boolean;
  stanowisko?(x: number, y: number): boolean;
}

interface Aktor {
  hp: number;
  stanZycia?(): { hp: number };
  odtworzZycie?(stan: { hp: number }): void;
}

/** W rejestrze nie ma odniesień do sceny, aktorów ani timerów. */
export class PierwszaGrupa {
  private rany = new Map<number, { hp: number }>();
  readonly ile:number;
  pamietana=false;
  constructor(readonly miejsce: Miejsce, readonly zywi: Set<number>) {
    const s=stan(punkt(miejsce));
    this.pamietana=!!s;
    this.ile=s?.liczby[1]??zywi.size;
    for(const i of zywi) if(i>=this.ile || zaplacono(this.cel(i))) zywi.delete(i);
  }
  private cel(i:number) { return {k:punkt(this.miejsce),i,ile:this.ile}; }
  odnowic() { return this.pamietana && !stan(punkt(this.miejsce)); }

  schowaj(i: number, obiekt: unknown) {
    const e = obiekt as Aktor;
    if (this.zywi.has(i) && e.hp > 0) this.rany.set(i, e.stanZycia?.() ?? { hp: e.hp });
  }
  przywroc(i: number, obiekt: unknown) {
    oznacz(obiekt,this.cel(i));
    (obiekt as {setData?:(k:string,n:number)=>void}).setData?.('gwiazdyGrupy',1);
    const stan = this.rany.get(i);
    if (!stan) return;
    const e = obiekt as Aktor;
    if (e.odtworzZycie) e.odtworzZycie(stan);
    else e.hp = stan.hp;
  }
  zabity(i: number) {
    this.pamietana=!!stan(punkt(this.miejsce));
    this.rany.delete(i);
    this.zywi.delete(i);
  }
}

/** Przywracamy również miejsce, w którym walka już się rozpoczęła, mimo zmian otoczenia. */
export class PamiecMiejsc<T> {
  private nonce?: number | string;
  private mapy = new Map<string, Map<string,T>>();
  mapa(nonce: number | string, mapa: string) {
    if (nonce !== this.nonce) { this.mapy.clear(); this.nonce = nonce; }
    let znane = this.mapy.get(mapa);
    if (!znane) this.mapy.set(mapa, znane = new Map());
    return znane;
  }
}

export interface Otoczenie {
  city: CityMap;
  gracz: PunktFal;
  /** Jak omijajPrzyTworzeniu w GameScene, z buforem 18 m od NPC. */
  przyNpc(x: number, y: number): boolean;
  /** Dodatkowe kolizje sceny (drzewa, trening, zabytki). */
  wolne(x: number, y: number): boolean;
  zajete(x: number, y: number): boolean;
}

function przechodnie(city: CityMap, x: number, y: number, wolne?: Otoczenie['wolne']) {
  const c = city.crossings;
  return !city.isBlocked(x,y) && !city.waterDepth(x,y,0,true) &&
    !(c && (c.at(1,x,y) || c.at(-1,x,y) || c.tunnelPaving(x,y))) &&
    (!wolne || wolne(x,y));
}

export function stanowisko(city: CityMap, x: number, y: number, wolne?: Otoczenie['wolne']) {
  return city.ready({ x0:x-4, y0:y-4, x1:x+4, y1:y+4 }) &&
    city.isFree(x,y,4,4) && przechodnie(city,x,y,wolne) &&
    !wZakazanym(city,x,y) && !punktPamieci(city,x,y) && !przyDuzymCudzie(city,x,y) &&
    !city.places.some(p => Math.abs(p.door.x-x)<5*M && Math.hypot(p.door.x-x,p.door.y-y)<5*M);
}

/** Idziemy po odcinku do środka. Nie przenosimy przez rzekę, mur ani portal. */
function dojscie(city: CityMap, wolne: Otoczenie['wolne'] | undefined, m: PunktFal, x: number, y: number) {
  const dx = x-m.x, dy = y-m.y, n = Math.ceil(Math.hypot(dx,dy)/2);
  for (let i=1; i<n; i++) {
    const px = m.x + dx*i/n, py = m.y + dy*i/n;
    if (!przechodnie(city,px,py,wolne)) return false;
  }
  return true;
}

// Wpis Posilki żyje przez całą sesję. Powrót z krypty ani obniżenie rangi
// nie mogą odwrócić kierunku wcześniej pokazanego w HUD.
const kierunki = new WeakMap<Miejsce,{ fala:number; kat:number }>();

function obroc(plan: Plan, kat: number): Plan {
  const d = kat-plan.kierunekRad, cos = Math.cos(d), sin = Math.sin(d);
  return { ...plan, kierunekRad:kat, czlonkowie:plan.czlonkowie.map(c => {
    if (!c.wejscie) return c;
    const {dxM,dyM} = c.wejscie;
    return { ...c, wejscie: { dxM:cos*dxM-sin*dyM, dyM:sin*dxM+cos*dyM } };
  }) };
}

/** Przed sygnałem można obrócić cały szyk, np. gdy za rekwizytem jest ściana.
 * Zmiana dotyczy tylko kierunku i przesunięć w planie konkretnego spotkania. */
export function przygotujKierunek(h: Otoczenie, m: Miejsce, plan: Plan) {
  const znany = kierunki.get(m);
  if (znany?.fala === plan.fala) {
    if (znany.kat !== plan.kierunekRad) Object.assign(plan,obroc(plan,znany.kat));
    return;
  }
  if (!h.przyNpc(m.x,m.y) && !rozstaw(h,m,plan,plan.czlonkowie)) {
    for (const i of [1,-1,2,-2,3,-3,4]) {
      const inny = obroc(plan,plan.kierunekRad + i*Math.PI/4);
      if (rozstaw(h,m,inny,inny.czlonkowie)) { Object.assign(plan,inny); break; }
    }
  }
  kierunki.set(m,{ fala:plan.fala, kat:plan.kierunekRad });
}

export function ustawPosilki(h: Otoczenie, m: Miejsce, plan: Plan, zywi: readonly RolaFali[]): Przydzial[] | null {
  const znany = kierunki.get(m);
  if (znany?.fala === plan.fala && znany.kat !== plan.kierunekRad) {
    Object.assign(plan,obroc(plan,znany.kat));
    zywi = plan.czlonkowie.filter(c => zywi.some(o => o.id === c.id));
  }
  return rozstaw(h,m,plan,zywi);
}

/** Najpierw pozycja B04. Zastępcze punkty pozostają po zapowiedzianej stronie.
 * Cała fala wchodzi jednocześnie, null oznacza ponowienie przez Posilki. */
function rozstaw(h: Otoczenie, m: Miejsce, plan: Plan, zywi: readonly RolaFali[]): Przydzial[] | null {
  const { city, gracz } = h;
  if (!tenSamSwiat(city.id, m.mapa) || city.loch || !zywi.length) return null;
  const r = 24*M;
  if (!city.ready({ x0:m.x-r,y0:m.y-r,x1:m.x+r,y1:m.y+r }) ||
      !przechodnie(city,m.x,m.y) || h.przyNpc(m.x,m.y)) return null;
  const przydzial: Przydzial[] = [];
  for (const czlonek of zywi) {
    if (!czlonek.wejscie) return null;
    const { dxM,dyM } = czlonek.wejscie;
    const kat = Math.atan2(dyM,dxM);
    let punkt: PunktFal | undefined;
    // Stopniowo rozszerzaj poszukiwanie, zachowując stronę drogi ucieczki.
    for (let i=0; i<=12 && !punkt; i++) {
      const a = kat + (i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/10;
      if (Math.cos(a-plan.kierunekRad)<0) continue;
      for (const delta of [0,-4,4,-8]) {
        const d = Math.hypot(dxM,dyM)+delta;
        if (d<5 || d>21) continue;
        const x = m.x + Math.cos(a)*d*M, y = m.y + Math.sin(a)*d*M;
        if (Math.hypot(x-gracz.x,y-gracz.y)<5*M ||
            przydzial.some(p => Math.hypot(p.punkt.x-x,p.punkt.y-y)<3*M) ||
            h.przyNpc(x,y) || h.zajete(x,y) || !stanowisko(city,x,y,h.wolne) ||
            !dojscie(city,h.wolne,m,x,y)) continue;
        punkt = {x,y};
        break;
      }
    }
    if (!punkt) return null;
    przydzial.push({ punkt,czlonek });
  }
  return przydzial;
}

/** Pojedyncze stanowisko I może po doczytaniu dekoracji wypaść w drzewie.
 * Szukamy obok, bez zmiany indeksu członka ani środka scenki. */
export function miejscePrzyRekwizycie(city: CityMap, sc: PunktFal, q: PunktFal, grupa: readonly PunktFal[],
  wolne?: Otoczenie['wolne'], przyNpc?: Otoczenie['przyNpc']) {
  if (stanowisko(city,q.x,q.y,wolne)) return q;
  if (!city.ready({ x0:q.x-6*M,y0:q.y-6*M,x1:q.x+6*M,y1:q.y+6*M })) return;
  const kat = Math.atan2(q.y-sc.y,q.x-sc.x);
  for (const d of [2,4,6]) for (let i=0; i<10; i++) {
    const x = q.x+Math.cos(kat+i*Math.PI/5)*d*M, y = q.y+Math.sin(kat+i*Math.PI/5)*d*M;
    if (Math.hypot(x-sc.x,y-sc.y)<2*M || grupa.some(p=>p!==q && Math.hypot(x-p.x,y-p.y)<3*M)
        || przyNpc?.(x,y) || !stanowisko(city,x,y,wolne)) continue;
    if (dojscie(city,wolne,sc,x,y)) return {x,y};
  }
}
