import { BALANS_WALKI } from '../content/lochy';
import { idCelu, rozlicz, zWersja, type Dane, type Ruch, type Akcja, type Aktor } from './rozliczenie';

// Events outside persistent encounters. Pair the source with its position in
// the combat journal so the server can calculate rewards and defeat penalties.
export interface Extra {
  nr:number; po:number; inne:number;
  typ:'gang'|'scenka'|'smok'|'wrog'|'kara'|'zagadka'; kind:string; pietro:number; mnoznik:number;
  /** Wersja nagród i fala wspólnego podziemia (serwer sprawdza ją w potwierdzeniu drużyny). */ bal?:number; fala?:number;
}
export interface Swiat {
  nrExtra?:number; extra?:Extra[];
  czas:number; rew:number; dane:Dane; nr:number; ruchy:Ruch[];
  pozaWalka:number; generacja:string;
}
let dane:Dane={}, teraz=0, start=0, nr=0, pozaWalka=0, generacja='', licznik=0;
let rew=0, nrExtra=0;
let extra:Extra[]=[];
let ruchy:Ruch[]=[];
const aktorzy = new WeakMap<object,Aktor>();
export const celAktora=(e:object)=>aktorzy.get(e);
export function oznacz(e:unknown,a:Aktor) { if(e && typeof e==='object') aktorzy.set(e,a); }
export const czas=()=>teraz+Math.floor(performance.now()-start);
export function wczytajSwiat(s?:Swiat) {
  start=performance.now();
  teraz=s?.czas??Date.now();
  dane=structuredClone(s?.dane??{});
  generacja=s?.generacja??Math.random().toString(36).slice(2);
  przedZapisem=undefined; rew=nr=licznik=pozaWalka=0;
  ruchy=[]; nrExtra=0; extra=[];
}
export function stan(k:string) {
  const s=dane[k];
  return s && s.doMs>czas()?s:undefined;
}
export const zaplacono=(a:Aktor)=>Object.hasOwn(stan(a.k)?.wyplaty??{},idCelu(a));
export function wyplata(a:Akcja,exp:number,baza:(id:string)=>number,share?:(xp:number)=>number) {
  const cykl=stan(a.k)?.cykl??generacja+'-'+(++licznik);
  const wynik=rozlicz(dane,a,cykl,czas(),exp,baza,share);
  ruchy.push({nr:++nr,inne:pozaWalka,a:zWersja(a),cykl,suma:wynik.suma,lup:JSON.stringify(wynik.lup)});
  return wynik;
}
// Źródła inne niż proceduralne spotkania mają osobny bilans (misje, kary, prolog).
export function inneExp(n:number) { pozaWalka+=n; return n; }
export function extraExp(n:number, typ:Extra['typ'], kind='', pietro=1, mnoznik=1, fala=1) {
  extra.push({nr:++nrExtra,po:nr,inne:pozaWalka,typ,kind,pietro,mnoznik,...(typ==='wrog'&&{bal:BALANS_WALKI,...(fala>2&&{fala})})});
  return inneExp(n);
}
export function miejsca() { return Object.entries(dane).filter(([,s])=>s.doMs>czas()); }
let przedZapisem:(()=>void)|undefined;
export function migawka(fn?:()=>void) { przedZapisem=fn; }
export function zapiszSwiat():Swiat {
  przedZapisem?.();
  dane=Object.fromEntries(miejsca());
  return {rew:++rew,czas:czas(),dane,nr,ruchy,pozaWalka,generacja,nrExtra,extra};
}
export function potwierdz(s:Swiat) {
  if(s.generacja!==generacja) return;
  ruchy=ruchy.filter(r=>r.nr>s.nr);
  const doNr=s.nrExtra??0;
  extra=extra.filter(r=>r.nr>doNr);
}

// D06 reads the next journal position without advancing the save revision.
export const nastepnyWpisWalki = (journal:'ruchy'|'extra') => 1+(journal==='ruchy'?nr:nrExtra);
