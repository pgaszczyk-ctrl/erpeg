// Q02 • Dwa smoki i jeden piec. Pure state transitions. No map, UI or server dependency.
import type { Story } from '../../quests';
import type { Proba } from '../../content/probyMaga';
import type { CityMap } from '../../map/CityMap';

export const ETAPY = [
  '1A','1B','1C','1D', '2A','2B','2C','2D', '3A','3B','3C','3D', '4A','4B','4C',
  '5A','5B','5C','5D','5E', '6A','6B','6C','6D','6E','6F', '7A','7B','7C','7D', '8A','8B','8C','8D','8E',
] as const;
export type Etap = typeof ETAPY[number];
type Trop = '5B'|'5C'|'5D';
type Metoda = '2A'|'2B'|'2C';
type Decyzja = 'piec'|'pompa'|'klan';
type Droga = 'walka'|'obejscie';
export interface Miejsce {
  lat: number;
  lon: number;
  warstwa: number;
  wariant: string;
}
interface Poczatek {
  numer: string; // unique per character; assigned only once on first offer
  nabor: NonNullable<Story['nabor']>['status']|'brak';
  sluzba: 'straz'|'pierwsza'|'cywil';
  tytul?: string;
  proby: Proba[];
  lukMarcina: boolean;
  cien: boolean;
  luska: boolean;
}
interface Zapis {
  wersja: 1;
  poczatek: Poczatek;
  historia: string[]; // canonical stage/choice codes, no translated text
  zmiany: number; // dropped previews and clue switches count toward the revision
  miejsca: Partial<Record<Etap,Miejsce>>;
}
export interface StanKampanii extends Poczatek, Zapis {
  etap: Etap;
  podetap: number;
  status: 'oferta'|'aktywna'|'koniec';
  rewizja: number;
  odlozona: boolean;
  bezpieczny: Etap;
  wiedza: {arkion:boolean; kometa:boolean};
  pytania: string[];
  dowody: string[];
  naprawy: Etap[];
  nagrody: Etap[];
  kopia: boolean;
  podpis: boolean;
  trop?: Metoda;
  kotlownia?: Droga;
  tropy: Trop[];
  powiernik?: 'julka'|'marcin'|'piekarka';
  pomocUzyta: boolean;
  transport?: 'pieszo'|'woz';
  powrotOplacony: boolean;
  final?: Droga;
  zwyciestwoIII: boolean;
  propozycja?: Decyzja;
  zakonczenie?: Decyzja;
}
export interface Zdarzenie { etap: Etap; rewizja: number; wybor?: string }
export interface Wynik {
  ok: boolean;
  stan: StanKampanii;
  exp: number;
  // Unique effect key for the host's character transaction. Never a separate wave payout.
  klucz?: string;
  wytworzenie?: 'mroz'|'stroiki'|'mocowania';
}

const EXP: Partial<Record<Etap,number>> = {
  '1D':120, '2D':240, '3D':300, '4C':450, '5E':650, '6F':900, '7D':550, '8E':600,
};
const PYTANIA: Partial<Record<Etap,readonly string[]>> = {
  '2D':['mroz','grot'], '3B':['mana','wegiel'], '4A':['jablka','droga'], '5E':['luk'],
  '6C':['para','prowiant'], '6F':['okres','smok','odbior'], '7C':['drewno','podpis','umowa'], '8E':['owoc'],
};
const PROBY: Proba[] = ['gang','lekcja','krag','mikstura'];

function start(poczatek: Poczatek): StanKampanii {
  return {
    ...poczatek, wersja:1, poczatek, historia:[], zmiany:0, miejsca:{}, etap:'1A', podetap:0,
    status:'oferta', rewizja:0, odlozona:false, bezpieczny:'1A', kopia:false, podpis:false,
    wiedza:{arkion:false,kometa:false}, pytania:[], dowody:[], naprawy:[], nagrody:[],
    tropy:[], pomocUzyta:false, powrotOplacony:false, zwyciestwoIII:false,
  };
}

function tekst(v:unknown, max=128): v is string {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= max;
}
function punkt(p:Miejsce) {
  return p && Number.isFinite(p.lat) && Math.abs(p.lat)<=90 && Number.isFinite(p.lon) && Math.abs(p.lon)<=180
    && Number.isSafeInteger(p.warstwa) && tekst(p.wariant);
}

/** Store world coordinates, not sector pixels. Only repair the stage actually found invalid. */
export function ustawMiejsce(s:StanKampanii, id:Etap, p:Miejsce, napraw=false): StanKampanii {
  if (!ETAPY.includes(id) || !punkt(p) || (s.miejsca[id] && !napraw)) return s;
  const {lat,lon,warstwa,wariant}=p;
  return {...s,miejsca:{...s.miejsca,[id]:{lat,lon,warstwa,wariant}}};
}

export function nowaKampania(story:Partial<Story> & {kampania?:unknown}, numer:string):StanKampanii|null {
  // A damaged/future save must not silently turn into a fresh quest and a second payout.
  if (story.kampania !== undefined) return wczytajKampanie(story.kampania);
  const {nabor:n,prolog:p}=story;
  if (!tekst(numer) || n?.status==='aktywny' || p?.status==='active') return null;
  const sluzba=n?.status==='ukonczony' ? 'straz' : !n && p?.status==='completed' ? 'pierwsza' : 'cywil';
  const proby=Array.isArray(story.proby?.done) ? PROBY.filter(k=>story.proby!.done.includes(k)) : [];
  const luska=!!story.luska?.done || proby.includes('krag');
  let s=start({
    numer,nabor:n?.status??'brak',sluzba,tytul:story.title,proby,lukMarcina:n?.luk==='luk_marcina',
    cien:luska || !!story.luska || !!story.title || (!!story.st && story.st!=='start'),luska,
  });
  const a=n?.miejsca?.posterunek ?? p?.anchors?.outpost;
  if (a) s=ustawMiejsce(s,'1A',{lat:a.lat,lon:a.lon,warstwa:0,wariant:'zapis'});
  return s;
}

function trop(v:string):v is Trop {return v==='5B'||v==='5C'||v==='5D';}
function metoda(v:string):v is Metoda {return v==='2A'||v==='2B'||v==='2C';}
function decyzja(v:string):v is Decyzja {return v==='piec'||v==='pompa'||v==='klan';}

/**
 * Each input acknowledges a completed interaction at a particular revision.
 * Its caller verifies gameplay (kill, materials, location). Changing dialogue,
 * closing the UI and losing a fight need no acknowledgement.
 */
export function krok(s:StanKampanii, zdarzenie:Zdarzenie):Wynik {
  const brak:Wynik={ok:false,stan:s,exp:0};
  const e=s.etap, w=zdarzenie.wybor??'dalej';
  if(s.status==='koniec'||zdarzenie.etap!==e||zdarzenie.rewizja!==s.rewizja||!tekst(w,32)) return brak;
  const n:StanKampanii={...s,rewizja:s.rewizja+1,historia:[...s.historia,e+'/'+w]};
  const wynik:Wynik={ok:true,stan:n,exp:0};
  function przejdz(doEtapu:Etap) {
    n.etap=doEtapu;
    n.podetap=0;
    n.bezpieczny=e;
    if(EXP[e] && !s.nagrody.includes(e)){
      n.nagrody=[...s.nagrody,e];
      wynik.exp=EXP[e]!;
    }
    wynik.klucz='Q00/'+s.numer+'/'+e;
  }
  function dowod(id:string) {
    if(!n.dowody.includes(id)) n.dowody=[...n.dowody,id];
  }
  if(PYTANIA[e]?.includes(w)) {
    if(s.pytania.includes(w) || (w==='luk'&&!s.lukMarcina) ||
       (e==='6C' && s.pytania.some(a=>a==='para'||a==='prowiant'))) return brak;
    n.pytania=[...s.pytania,w];
    return wynik;
  }
  if(w==='pomoc') {
    if(s.pomocUzyta || !s.powiernik || !['7C','7D','8A','8B'].includes(e)) return brak;
    n.pomocUzyta=true;
    wynik.klucz='Q00/'+s.numer+'/pomoc';
    return wynik;
  }
  switch(e) {
    case '1A':
      if(w==='pozniej'&&!s.odlozona){ n.odlozona=true; return wynik; }
      if(w!=='kopia'&&w!=='piec'&&w!=='dalej') return brak;
      n.status='aktywna'; n.odlozona=false; n.kopia=w==='kopia'; n.podpis=w!=='piec';
      if(n.kopia) dowod('kopia');
      przejdz('1B');
      break;
    case '1C':
      if(w!=='dalej') return brak;
      n.podpis=true;
      n.cien=true; // old shadow events are represented by the entry flags, never respawned
      dowod('formularz');
      przejdz('1D');
      break;
    case '1D':
      if(!metoda(w)) return brak;
      n.luska=true; n.trop=w; dowod('luska');
      przejdz(w);
      break;
    case '2A': case '2B': case '2C':
      if(metoda(w) && w!==e) {
        // Retargeting can happen arbitrarily often. Keep just the chosen clue
        // in history while the monotonically increasing revision rejects late taps.
        n.zmiany++; n.historia=[...s.historia.slice(0,-1),'1D/'+w];
        n.trop=w; n.etap=w; break;
      }
      if(w!=='dalej') return brak;
      dowod('zawor');
      przejdz('2D');
      break;
    case '2D':
      if(w!=='dalej' && w!=='flakon') return brak;
      if(w!=='flakon' && !s.proby.includes('mikstura')) wynik.wytworzenie='mroz';
      przejdz('3A');
      break;
    case '3B': case '6E': case '8B':
      if(w!=='dalej') return brak;
      if(s.podetap<2){ n.podetap++; break; }
      if(e==='6E'){ n.wiedza={...s.wiedza,kometa:true}; dowod('obserwacje'); }
      przejdz(e==='3B'?'3C':e==='6E'?'6F':'8C');
      break;
    case '3C':
      if(w!=='walka'&&w!=='obejscie') return brak;
      n.kotlownia=w; przejdz('3D'); break;
    case '5A': case '5B': case '5C': case '5D':
      if(e!=='5A'){n.tropy=[...s.tropy,e]; dowod(e);}
      if(n.tropy.length===2){
        if(w!=='dalej') return brak;
        przejdz('5E');
      }else{
        if(!trop(w)||n.tropy.includes(w)) return brak;
        przejdz(w);
      }
      break;
    case '5E':
      if(w!=='julka' && w!=='marcin' && w!=='piekarka') return brak;
      n.powiernik=w;
      for(const id of ['5B','5C','5D']) dowod(id);
      przejdz('6A'); break;
    case '6A':
      if(w!=='pieszo' && w!=='woz') return brak;
      n.transport=w; n.powrotOplacony=true; przejdz('6B'); break;
    case '8A':
      if(w==='obejscie'){n.final='obejscie'; przejdz('8B');}
      else if(w==='walka' && !s.final){n.final='walka'; n.podetap=1;}
      else if(w==='zwyciestwo' && s.final==='walka'){n.zwyciestwoIII=true; przejdz('8C');}
      else return brak;
      break;
    case '8D':
      if(decyzja(w) && s.propozycja!==w){
        if(s.propozycja){ n.zmiany++; n.historia=[...s.historia.slice(0,-1),'8D/'+w]; }
        n.propozycja=w; break;
      }
      if(w!=='potwierdz'||!s.propozycja) return brak;
      n.zakonczenie=s.propozycja; przejdz('8E'); break;
    default:
      if(w!=='dalej') return brak;
      if(e==='3D') dowod('klamra');
      if(e==='4A') dowod('jablko');
      if(e==='4B'||e==='7C'){
        n.naprawy=[...s.naprawy,e];
        wynik.wytworzenie=e==='4B'?'stroiki':'mocowania';
      }
      if(e==='4C'){n.wiedza={...s.wiedza,arkion:true}; dowod('probka');}
      if(e==='6D') dowod('pieczec');
      if(e==='6F') n.powrotOplacony=false;
      if(e==='8C') dowod('kociol');
      if(e==='8E'){n.status='koniec'; przejdz('8E');}
      else przejdz(ETAPY[ETAPY.indexOf(e)+1]);
  }
  return wynik;
}

/** Save only the discriminants. Knowledge, completed clues and the reward ledger
 * are derived by replay without calling any host or adding XP on load. */
export function zapiszKampanie(s:StanKampanii): Zapis & {rewizja:number} {
  const {wersja,poczatek,historia,miejsca,rewizja,zmiany}=s;
  return structuredClone({wersja,poczatek,historia,miejsca,rewizja,zmiany});
}

/** Reject unsupported versions and out-of-order choices. Caller retains the original
 * bytes when this returns null, never treating a failed load as a fresh character. */
export function wczytajKampanie(raw:unknown):StanKampanii|null {
  if(!raw||typeof raw!=='object') return null;
  const {wersja,poczatek:p,historia,miejsca,rewizja,zmiany}=raw as ReturnType<typeof zapiszKampanie>;
  if(wersja!==1 || !p || !tekst(p.numer) || !Array.isArray(historia) || historia.length>128 ||
     !Number.isSafeInteger(zmiany) || zmiany<0 || !Number.isSafeInteger(rewizja) || rewizja!==historia.length+zmiany || !miejsca || typeof miejsca!=='object' ||
     Array.isArray(miejsca) || !['oferta','odmowa','ukonczony','rezygnacja','brak'].includes(p.nabor) ||
     !['straz','cywil','pierwsza'].includes(p.sluzba) || (p.nabor==='ukonczony')!==(p.sluzba==='straz') ||
     (p.tytul!==undefined && typeof p.tytul!=='string') || !Array.isArray(p.proby) || p.proby.length>4 ||
     !p.proby.every(k=>PROBY.includes(k)) || [p.lukMarcina,p.cien,p.luska].some(v=>typeof v!=='boolean') ||
     (p.luska&&!p.cien)) return null;
  const {numer,nabor,sluzba,tytul,proby,lukMarcina,cien,luska}=p;
  let stan=start({numer,nabor,sluzba,tytul,proby:[...proby],lukMarcina,cien,luska});
  for(const [id,punktZapisu] of Object.entries(miejsca)){
    const nastepny=ustawMiejsce(stan,id as Etap,punktZapisu);
    if(nastepny===stan) return null;
    stan=nastepny;
  }
  for(const zapis of historia){
    if(!tekst(zapis,35)||!zapis.startsWith(stan.etap+'/')) return null;
    const r=krok(stan,{etap:stan.etap,rewizja:stan.rewizja,wybor:zapis.slice(3)});
    if(!r.ok) return null;
    stan=r.stan;
  }
  if (stan.zmiany || (zmiany && !stan.trop)) return null;
  return {...stan,rewizja,zmiany};
}

/** A collected (even sold) scale needs no second pickup. The player chooses
 * the next lead at the scene they're already in. The old shadow retains its
 * original coordinates until taken over by the surface adapter. */
export function celKampanii(s:StanKampanii, city:Pick<CityMap,'fromLatLon'>){
  if (s.status==='koniec'||s.odlozona) return null;
  const id=s.etap==='1D' && s.luska ? '1C' : s.etap;
  const p=s.miejsca[id];
  if (!p) return null;
  const {x,y}=city.fromLatLon(p.lat,p.lon);
  return {id,x,y,warstwa:p.warstwa,wariant:p.wariant};
}

/** Stage the complete character change before writing one save. The host checks
 * gameplay first and persists the returned copy only on success. A stale input
 * cannot consume a second batch. The separate wave system owns its own loot. */
export function rozliczKrok<T extends {kampania:StanKampanii; exp:number}>(
  postac:T,
  zdarzenie:Zdarzenie,
  wykonaj:(kopia:T, operacja:Readonly<Wynik>)=>boolean,
):T|null {
  const r=krok(postac.kampania,zdarzenie);
  if(!r.ok) return null;
  const kopia=structuredClone(postac);
  kopia.kampania=structuredClone(r.stan);
  kopia.exp+=r.exp;
  return wykonaj(kopia,structuredClone(r)) ? kopia : null;
}
