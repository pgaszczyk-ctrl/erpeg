import { poziomPostaci } from '../content/progresja';
import { BALANS_WALKI, expZaWrogaWLochu, LOCHY, nagrodaFali, POZIOMY_LOCHU, SKRZYNIA_UKRYTA, type RodzajLochu } from '../content/lochy';
import { FORT } from '../content/forty';
import { LEGENDY } from '../content/legendy';
import { GRUPKA_SLABA } from '../content/gangi';
import { OPISY_SCENEK } from '../content/scenki';
import { losujLup, losujSprzet } from '../content/stwory';
import { rng } from '../rng';
import type { Miejsce } from './posilki';
import type { ZapisFal } from './fale';

export const CZASY = { ulica:30, scenka:60, lowisko:15, szef:360, legenda:1440, loch:120, skrzynia:1440 };
export type Typ = keyof typeof CZASY;
export const klucz = (typ:Typ,mapa:string,id:string) => JSON.stringify([typ,mapa,id]);
export const punkt = (m: Pick<Miejsce,'mapa'|'id'|'zrodlo'>) => klucz(m.zrodlo,m.mapa,m.id);
export type Aktor = { k:string; i:number; ile:number; fala?:number; ranga?:number };
export type Akcja = Aktor & { kind:string; pietro?:number; mnoznik?:number; straznik?:boolean; ukryty?:boolean; scenka?:string;
  /** Wersja nagród (content/lochy.ts BALANS_WALKI). Brak = starsza gra; serwer liczy ją po staremu. */ bal?:number };
export type Stan = {
  premie?:Record<string,{co:string;ile:number}[]>;
  doMs:number; cykl:string; wyplaty:Record<string,number>; liczby:Record<string,number>;
  fale?:{ m:Miejsce; ziarno:string; zapis:ZapisFal['miejsca'][number] };
};
export type Dane = Record<string,Stan>;
export type Ruch = { a:Akcja; cykl:string; nr:number; inne:number; suma:number; lup:string };
export const trudnoscFal = [0,4,6,9,13,16];
export function procentExp(poziom:number, trudnosc:number) {
  const d=poziom-trudnosc;
  return d<=3 ? 100 : d<=5 ? 85 : d<=7 ? 65 : d<=9 ? 45 : d<=12 ? 25 : 10;
}
export function expWalki(baza:number, poziom:number, trudnosc:number) {
  return baza>0 ? Math.max(1,Math.round(baza*procentExp(poziom,trudnosc)/100)) : 0;
}
export const premiaPietra = (suma:number) => suma>0 ? Math.max(1,Math.round(suma/4)) : 0;
export function typ(k:string):Typ {
  const [t,m,id]=JSON.parse(k);
  if (!Object.hasOwn(CZASY,t) || typeof m!=='string' || typeof id!=='string' || !m || !id || k!==klucz(t,m,id) || k.length>2048)
    throw Error('Nieznane miejsce');
  return t;
}
export function losowanie(k:string,cykl:string,id:string) {
  let n=2166136261;
  for (const c of JSON.stringify([k,cykl,id])) n=Math.imul(n^c.charCodeAt(0),16777619);
  return rng(n>>>0);
}
export const zWersja = (a:Akcja):Akcja => ({...a,bal:BALANS_WALKI});
export const idCelu = (a:Aktor) => (a.fala??1)+'/'+a.i;
export function rozlicz(dane:Dane,a:Akcja,cykl:string,ms:number,exp:number,baza:(id:string)=>number,share?:(xp:number)=>number) {
  const t=typ(a.k), f=a.fala??1, r=a.ranga??f, p=a.pietro??1, mnoznik=a.mnoznik??1;
  const grupa=t==='ulica'||t==='scenka';
  if (![a.i,a.ile,f,r,p].every(Number.isSafeInteger) || a.ile<1 || a.ile>4096 || a.i<0 || a.i>=a.ile ||
      f<1 || f>(grupa?5:1) || r<Math.max(1,f-1) || r>f || p<1 || p>100 ||
      (t!=='loch' && t!=='skrzynia' && p!==1) || ![1,1.15,1.3].includes(mnoznik) ||
      (t!=='lowisko' && t!=='szef' && mnoznik!==1) || (a.straznik && t!=='loch') ||
      typeof cykl!=='string' || !cykl || cykl.length>80) throw Error('Błędny cel');
  let s=dane[a.k];
  if (!s || (s.doMs<=ms && s.cykl!==cykl)) {
    s={doMs:0,cykl,wyplaty:{},liczby:{}};
  }
  if (s.cykl!==cykl) throw Error('Spotkanie trwa');
  const id=a.kind==='!final'?'final':idCelu(a), poziom=poziomPostaci(exp), los=losowanie(a.k,cykl,id);
  if (Object.hasOwn(s.wyplaty,id)) throw Error('Powtórzona nagroda');
  const komplet=(fala:number)=>!!s.liczby[fala] && Array.from({length:s.liczby[fala]},(_,i)=>fala+'/'+i)
    .every(w=>Object.hasOwn(s.wyplaty,w));
  if (f>1 && !komplet(f-1)) throw Error('Brak poprzedniej fali');
  let suma=0, bonus=0;
  let lup: {co:string;ile:number}[] | null=null;
  if (a.kind==='!fort' || a.kind==='!fortSklad' || a.kind==='!fortMaszyna') {
    const id=JSON.parse(a.k)[2] as string;
    if (t!==(a.kind==='!fort'?'szef':'skrzynia') || !id.startsWith(a.kind.slice(1)+':') || a.ile!==1) throw Error('Fort');
    suma=FORT.nagroda[a.kind==='!fort'?'wyzwolenie':a.kind==='!fortSklad'?'sklad':'maszyna'].exp;
  } else if (t==='skrzynia') {
    if (!Object.hasOwn(LOCHY,a.kind) || a.ile!==1) throw Error('Skrzynia');
    suma=Math.round(LOCHY[a.kind as RodzajLochu].nagroda.exp*(1+POZIOMY_LOCHU.nagrodaNaPoziom*(p-1))*(a.ukryty?SKRZYNIA_UKRYTA.exp:1));
  } else if (a.kind==='!final') {
    if (!grupa || f!==1 || !komplet(1) || a.i!==0 || Object.hasOwn(s.wyplaty,'final')) throw Error('Brak finału');
    const opis=t==='ulica'?GRUPKA_SLABA:OPISY_SCENEK[a.scenka??''];
    if (!opis?.nagroda) throw Error('Finał');
    suma=expWalki(opis.nagroda.exp,poziom,trudnoscFal[1]);
  } else if ((a.kind==='!legenda'||a.kind==='!pokoj') && t==='legenda' && a.ile===1) {
    suma=a.kind==='!pokoj'?LEGENDY.nagroda.exp:0;
  } else {
    if (s.liczby[f] && s.liczby[f]!==a.ile) throw Error('Zmiana składu');
    const b=baza(a.kind);
    if (!Number.isSafeInteger(b) || b<0) throw Error('Nieznany przeciwnik');
    const trudnosc=grupa ? trudnoscFal[r] : t==='loch' ? 8+3*(p-1) : t==='lowisko' ? 7 : 18;
    suma=expWalki(expZaWrogaWLochu(b,p)*mnoznik*nagrodaFali(f)*r/f,poziom,trudnosc);
    if(share)suma=share(suma);
    lup=losujLup(a.kind,los);
    const sprzet=losujSprzet(a.kind,!!a.straznik,los);
    if (sprzet) (lup??=[]).push({co:sprzet,ile:1});
  }
  s.liczby[f]??=a.ile;
  s.wyplaty[a.kind==='!final'?'final':id]=suma;
  if (t==='loch' && komplet(1) && !Object.hasOwn(s.wyplaty,'bonus')) {
    bonus=premiaPietra(Object.values(s.wyplaty).reduce((x,y)=>x+y,0));
    s.wyplaty.bonus=bonus;
  }
  s.doMs=ms+CZASY[t]*60000;
  dane[a.k]=s;
  return {suma:suma+bonus,bonus,lup,los};
}
