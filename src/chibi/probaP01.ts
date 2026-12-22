import { roznicaKata } from '../walka/celowanieReczne';
import { CYKL, PROMIEN_H, type PozaP01, type RodzajP01 } from './pojazd';

// Animation controller. Position, collisions and camera remain owned by GameScene.
// One crank revolution = 2 rear turns and 14 front spoke pitches.
// The scooter repeats after one wheel revolution.
const obwod = 2*Math.PI*PROMIEN_H;
const odpychanie = (d:number) => d<25 ? Math.round(4*Math.sin(Math.PI*d/25))/4 : 0;
// One shared departure pose for a cold cache. The wheel layer and steam
// still use actual motion. This is the sixth pose of a standing start.
export function odepchniecieAwaryjne(){
  const poza:PozaP01={typ:'hulajnoga',droga:obwod/2,zejscie:0,podpora:0,
    kop:odpychanie(6*obwod/12),para:0,toczenie:true};
  return {poza,faza:.5};
}
// Coast through the bend with the inside pedal raised. This pose can be
// shared across successive turns irrespective of the incoming pedal phase.
export const PRZECHYL_W_LUKU=.8;
export function zakret(strona:number) {
  const faza=strona>0?0:.5;
  const poza:PozaP01={typ:'rower',droga:faza*CYKL,zejscie:0,podpora:0,kop:0,para:-1,toczenie:true,luk:strona*PRZECHYL_W_LUKU};
  return {poza,faza};
}

export class ProbaP01 {
  typ?: RodzajP01;
  zimnyPiec = false;
  pieszo = false;
  get przejscie() { return this.pieszo ? this.zejscie < 1 : this.zejscie > 0; }
  private droga = 0;
  // Four crank revolutions give 8 complete rear and 7 complete front turns.
  drogaKol = 0;
  private zejscie = 0;
  private podpora = 1;
  private start = 0;
  private jedzie = false;
  private kat?: number;
  private luk = 0;
  private ostatni?: PozaP01;
  wybierz(typ?: RodzajP01) {
    this.typ = typ;
    this.pieszo = this.jedzie = false;
    this.kat = undefined;
    this.luk = this.drogaKol = this.droga = this.zejscie = 0;
    this.podpora = 1;
    this.ostatni = undefined;
  }
  wsiadz(typ:RodzajP01,kat:number) {
    this.wybierz(typ);
    this.kat=kat;
    this.zejscie=1;
  }
  krok(dt:number, dystans:number, kierunek:number) {
    const typ = this.typ;
    if (!typ) return;
    if (this.pieszo && this.zejscie === 1 && dystans > 0) {
      // Return to the ordinary walking animation.
      this.wybierz();
      return;
    }
    const ruch = dystans > 0 && !this.pieszo && !this.zejscie;
    if (typ==='rower' && ruch && this.jedzie && this.kat!==undefined && dt>0) {
      const obrot=roznicaKata(this.kat,kierunek)/dt;
      const cel=Math.max(-1,Math.min(1,obrot/2.5))*Math.min(1,dystans/dt/22);
      this.luk+=(cel-this.luk)*(1-Math.exp(-dt*10));
    } else this.luk=0;
    if (ruch || this.kat === undefined) this.kat = kierunek;
    if (ruch && !this.jedzie) this.start = 0;
    this.jedzie = ruch;
    const cykl = typ === 'rower' ? CYKL : obwod;
    if (ruch) {
      this.drogaKol=(this.drogaKol+dystans)%(typ==='rower'?4*CYKL:obwod);
      this.droga = (this.droga+dystans)%cykl;
      this.start += dystans;
    }
    const n = typ === 'rower' ? 24 : 12;
    const i = Math.round(this.droga/cykl*n)%n;
    if (ruch) this.podpora = typ==='hulajnoga' ? 0 : Math.max(0,this.podpora-dt*6);
    const cel = this.pieszo && this.podpora === 1 ? 1 : 0;
    const poza: PozaP01 = {
      typ, droga:i/n*cykl, zejscie:Math.round(this.zejscie*8)/8, podpora:Math.round(this.podpora*3)/3,
      kop: typ==='hulajnoga' && ruch ? odpychanie(Math.round(this.start*12/obwod)*obwod/12) : 0,
      para:typ==='hulajnoga' && ruch ? (i%6)/6 : -1,
    };
    poza.toczenie=true;
    // Two lean levels on either side keep worker and texture keys bounded.
    const luk=Math.round(Math.abs(this.luk)*2)/2*Math.sign(this.luk);
    if(luk) poza.luk=luk;
    this.ostatni = poza;
    return {poza, kat:this.kat, faza: i/n, gotowa:()=>{
      // Do not skip intermediate poses while a cold worker calculates a frame.
      const krok = Math.min(1/8,dt/.56);
      this.zejscie = Math.max(0,Math.min(1,this.zejscie+(cel?1:-1)*krok));
      if (!ruch) this.podpora = Math.min(1,this.podpora+dt*6);
    }};
  }
  // Predict only the selected vehicle's cycle in the current direction.
  *cykl() {
    const typ=this.typ;
    if (!typ) return;
    const n=typ==='rower'?24:12;
    const dl=typ==='rower'?CYKL:obwod;
    for(let i=0;i<n;i++){
      const faza=i/n;
      const poza:PozaP01={typ,droga:faza*dl,zejscie:0,podpora:0,kop:0,para:typ==='rower'?-1:(i%6)/6};
      poza.toczenie=true;
      yield {poza,faza};
    }
  }
  // The kick lasts longer than one revolution. Warm the start at the actual parked wheel angle.
  *ruszanie() {
    if(this.typ!=='hulajnoga') return;
    const od=Math.round(this.droga*12/obwod);
    for(let j=1;j<=18;j++){
      const i=(od+j)%12, faza=i/12;
      const poza:PozaP01={typ:this.typ,droga:faza*obwod,zejscie:0,podpora:0,
        kop:odpychanie(j*obwod/12),para:(i%6)/6,toczenie:true};
      yield {poza,faza};
    }
  }
  get poza() { return this.ostatni; }
}

// Generate exactly the same ordered pose fields as krok() – they form the cache key.
// Interleave both choices, so even a short walk prepares the first steps of each.
export function* planWypozyczalni(kier:number) {
  const typy=['rower','hulajnoga'] as const;
  for(let i=8;i>=0;i--) for(const typ of typy){
    const poza:PozaP01={typ,droga:0,zejscie:i/8,podpora:1,kop:0,para:-1,toczenie:true};
    yield {poza,kier,faza:0,pr:17+i/16};
  }
  yield* kierunkiJazdy(kier,typy);
  const h=new ProbaP01();
  h.wybierz('hulajnoga');
  for(const f of h.ruszanie())yield {...f,kier,pr:14.5};
  for(const [od,krok,pr] of [[0,8,14],[4,8,13],[2,4,12]])
    for(let i=od;i<64;i+=krok)for(const strona of [-1,1])
      yield {...zakret(strona),kier:(kier+i)%64,pr};
  const r=new ProbaP01();
  r.wybierz('rower');
  for(const f of r.cykl())if(f.faza)yield {...f,kier,pr:11};
}

export function* kierunkiJazdy(kier:number,typy:readonly RodzajP01[]){
  // One coasting frame for each straight heading keeps the wheel layer moving
  // even when a new pedal phase is not yet available.
  for(const krok of [16,8,4]) for(let d=krok===16?0:krok;d<64;d+=krok===16?16:2*krok){
    for(const typ of typy){
      const poza:PozaP01={typ,droga:0,zejscie:0,podpora:0,kop:0,para:typ==='rower'?-1:0,toczenie:true};
      yield {poza,kier:(kier+d)%64,faza:0,pr:15+krok/16};
    }
  }
}
