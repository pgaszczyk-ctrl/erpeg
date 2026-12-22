import type { RodzajP01 } from '../chibi/pojazd';
import type { Level } from '../map/poziomy';

export const ceny = {rower:20,hulajnoga:50};
export type Punkt = {x:number;y:number};
export type Postoj = Punkt & {mapa:string;kat:number;poziom:Level;most?:string;skala:number};
export type Umowa = Postoj & {typ:RodzajP01;id:string;czas:number};
export const wznowienie = 15*60*1000;

export function wznawialna(u:Umowa|null|undefined, id:string|null, teraz:number) {
  return !!u && u.id===id && (u.typ==='rower'||u.typ==='hulajnoga') &&
    [u.x,u.y,u.kat,u.skala,u.czas].every(Number.isFinite) && u.skala>0 &&
    [-1,0,1].includes(u.poziom) && teraz>=u.czas && teraz-u.czas<wznowienie;
}

// The tab holds only the identifier. Money and reservation travel together
// in the existing save snapshot, including its retry. Never replay a debit.
export class Wynajem {
  aktywny?:Umowa;
  private klucz='';
  private znacznik(id?:string) {
    try {
      if(id) sessionStorage.setItem(this.klucz,id);
      else sessionStorage.removeItem(this.klucz);
    } catch { /* storage disabled: current play session only */ }
  }
  start(postac:string,zapis:Umowa|null|undefined,skala:number) {
    this.klucz='exp-wynajem:'+postac;
    let id=null;
    try { id=sessionStorage.getItem(this.klucz); } catch { /* no resume */ }
    this.aktywny=undefined;
    if(zapis && wznawialna(zapis,id,Date.now())){
      const k=skala/zapis.skala;
      this.aktywny={...zapis,x:zapis.x*k,y:zapis.y*k,skala};
    } else this.znacznik();
  }
  wydaj(typ:RodzajP01, miejsce:Postoj, poprzedni:string|undefined, saldo:number, zaplac:(n:number)=>void) {
    if(this.aktywny?.id!==poprzedni || !(saldo>=ceny[typ])) return false;
    const id=crypto.randomUUID();
    this.aktywny={...miejsce,typ,id,czas:Date.now()};
    this.znacznik(id);
    zaplac(ceny[typ]);
    return true;
  }
  zwrot() { this.aktywny=undefined; this.znacznik(); }
  zapisz() {
    if(!this.aktywny) return null;
    return {...this.aktywny,czas:Date.now()};
  }
}
export const wynajem=new Wynajem();
