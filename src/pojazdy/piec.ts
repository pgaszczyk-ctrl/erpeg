// One kind at a time. Store range in metres so even a short ride uses exactly
// the accepted distance. A partial piece occupies one physical slot.
export const paliwa = {
  wegiel: { limit:10, metry:1000/1.5 },
  drewno: { limit:5, metry:1000/3 },
  chrust: { limit:10, metry:1000/6 },
  arkion: { limit:10, metry:50000 },
} as const;
export type Paliwo = keyof typeof paliwa;
export type Zapas = Partial<Record<Paliwo, number>>;
export interface PlecakPaliwa {
  zna(f:Paliwo):boolean;
  ile(f:Paliwo):number;
  wez(f:Paliwo,n:number):boolean;
  oddaj(f:Paliwo):boolean;
}
const rodzaje = Object.keys(paliwa) as Paliwo[];
const eps = 1e-6; // one micrometre, for floating point error at piece boundaries
const sztuki = (f:Paliwo,m:number) => Math.ceil((m-eps)/paliwa[f].metry);

export class Piec {
  private reszta:Zapas = {};
  private typ?:Paliwo;
  private droga = 0;
  private readonly torba:PlecakPaliwa;
  constructor(torba:PlecakPaliwa) {this.torba=torba;}
  get paliwo(){ return this.typ; }
  get metry(){ return this.droga; }
  get udzial(){
    const p = this.typ && paliwa[this.typ];
    return p ? this.droga/(p.metry*p.limit) : 0;
  }
  opcja(f:Paliwo) {
    const {limit,metry} = paliwa[f];
    const zapas = this.reszta[f] ?? 0;
    const ile = this.torba.ile(f)+sztuki(f,zapas);
    const zajete = this.typ===f ? sztuki(f,this.droga) : 0;
    const wolne = this.typ && this.typ!==f ? 0 : limit-zajete;
    const max = this.torba.zna(f) ? Math.min(wolne,ile) : 0;
    const zasieg = (n:number) => this.droga + (zapas ? zapas+(n-sztuki(f,zapas))*metry : n*metry);
    return {f,ile,max,limit,zajete,zapas,zasieg};
  }
  opcje(){
    return rodzaje.filter(f=>this.torba.zna(f)).map(f=>this.opcja(f)).filter(o=>o.ile>0);
  }
  doloz(f:Paliwo,n:number){
    const {max,zapas,zasieg} = this.opcja(f);
    if (!Number.isSafeInteger(n) || n<1 || n>max) return false;
    const zRezerwy = sztuki(f,zapas);
    const wez = Math.max(0,n-zRezerwy);
    if (wez && !this.torba.wez(f,wez)) return false;
    // Use the partly spent piece first, followed by any pending whole pieces.
    const zostalo = Math.max(0,zRezerwy-n)*paliwa[f].metry;
    if (zostalo) this.reszta[f]=zostalo;
    else delete this.reszta[f];
    this.droga=Math.min(zasieg(n),paliwa[f].metry*paliwa[f].limit);
    this.typ=f;
    return true;
  }
  jedz(m:number) {
    if (!Number.isFinite(m) || m<=0 || !this.typ) return;
    this.droga-=m;
    if (this.droga<=eps) { this.typ=undefined; this.droga=0; }
  }
  // Logging back in starts on foot. Both an active ride and a parked one
  // therefore save the same unspent range, independently of rental expiry.
  zapisz():Zapas {
    const out={...this.reszta};
    if (this.typ) out[this.typ]=(out[this.typ]??0)+this.droga;
    return out;
  }
  wczytaj(stan?:Zapas){
    this.typ=undefined;
    this.droga=0;
    this.reszta={};
    for (const f of rodzaje) {
      const m=stan?.[f];
      if (typeof m==='number' && m>eps && m<=paliwa[f].metry*paliwa[f].limit+eps) this.reszta[f]=m;
    }
    this.zwroc();
  }
  zwroc(){
    this.reszta=this.zapisz();
    this.typ=undefined;
    this.droga=0;
    for(const f of rodzaje){
      let m=this.reszta[f]??0;
      // Never discard fuel when pickups have filled the last backpack cell.
      while (m+eps>=paliwa[f].metry && this.torba.oddaj(f)) m-=paliwa[f].metry;
      if (m>eps) this.reszta[f]=m;
      else delete this.reszta[f];
    }
  }
}
