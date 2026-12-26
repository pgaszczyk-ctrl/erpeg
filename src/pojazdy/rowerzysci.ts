// Cyclists and steam-scooter riders on the streets. They come from beyond the edge of the screen, keep to the right
// of their road, turn into the next street where theirs ends and go on for as long as the player watches (Trasa keeps
// only a short piece of the way, so a 20 km ride costs what a 200 m one does). They leave only out of the frame.
import { PX_PER_M as M, type CityMap, type Line } from '../map/CityMap';
import { WYSOKOSC_LUDZI } from '../chibi/strojeLudzi';
import { roznicaKata } from '../walka/celowanieReczne';
import { CYKL, type RodzajP01 } from '../chibi/pojazd';
import { RUCH_ULICY } from '../content/ruchUlicy';
import { Trasa } from '../ulica/trasa';
import { MARGINES, pozaKadrem, type Kadr } from '../ulica/kadr';
import { zmglij } from '../ulica/mgielka';
import type { Obrazy } from './obrazy';
import { odleglosc } from './stacje';
import type { RuchUliczny, Ucieczka } from '../scenes/RuchUliczny';
import type { Punkt } from './wynajem';

export type Rowerzysta=Punkt & {id:string; typ:RodzajP01; styl:number; trasa:Trasa;
  /** Cruising speed and the current one, px/s. */
  v:number; teraz:number;
  kat:number;
  /** Sideways place on the road (px right of its axis) now and wanted. */
  bok:number; pas:number;
  przebieg:number; czeka:number; nastPas:number; skret:number; luk:number;
  /** Ridden so far and the stretch after which it may leave (px), seconds out of the frame. */
  droga:number; odcinek:number; poza:number; alfa:number; ucieczka?:Ucieczka;
  /** A dead end ahead: when to look again whether anything leads on. */
  slepa:number};
type Wolne=(x:number,y:number)=>boolean;

const J=RUCH_ULICY.jazda;
const ULICE=new Set(['major','medium','minor','pedestrian']);
/** Turning: at most 4 rad/s, as before. Room kept from other people, px. */
const OBROT=4, LUDZIE=9;
const naUlicy=(l:Line)=>ULICE.has(l.kind)&&!l.elevated&&!l.bridge&&l.width>4;
/** Usable half of the road. */
const polowa=(szer:number)=>Math.max(0,szer/2-2);

export class Rowerzysci {
  lista:Rowerzysta[]=[];
  private kolejne=0;
  private nastepny=0;
  private numer:number;
  private drzwi:Punkt[]=[];
  constructor(private los:()=>number=Math.random){this.numer=Math.floor(los()*J.coKtoryHulajnoga);}

  private losuj([a,b]:readonly number[]){return a+this.los()*(b-a);}

  /** A free place just beyond the edge of the screen, on a road that leads into the picture. */
  private dobierz(city:CityMap,p:Punkt,kadr:Kadr,ludzie:Punkt[],wolne:Wolne,ruch?:RuchUliczny){
    const pas=130, bx=kadr.hx+pas, by=kadr.hy+pas;
    if(ruch?.calyObszarZagrozony(p,Math.hypot(bx,by)))return;
    const start:{l:Line;i:number;kier:1|-1;q:Punkt;ocena:number}[]=[];
    for(const l of city.queryLines({x0:kadr.x-bx,y0:kadr.y-by,x1:kadr.x+bx,y1:kadr.y+by})){
      if(!naUlicy(l))continue;
      for(let n=2;n<l.pts.length;n+=2){
        const ax=l.pts[n-2],ay=l.pts[n-1],dx=l.pts[n]-ax,dy=l.pts[n+1]-ay,dl=Math.hypot(dx,dy);
        if(dl<4)continue;
        // Long straight segments cross the whole ring: a few places along each.
        const ile=Math.min(24,Math.ceil(dl/45));
        for(let j=0;j<ile;j++){
          const t=(j+.5)/ile,q={x:ax+dx*t,y:ay+dy*t},d=pozaKadrem(kadr,q);
          if(d<MARGINES||d>pas)continue;
          const wx=kadr.x-q.x,wy=kadr.y-q.y;
          const cos=(dx*wx+dy*wy)/(dl*Math.hypot(wx,wy));
          if(Math.abs(cos)<.35)continue;
          start.push({l,i:n/2-1+t,kier:cos>0?1:-1,q,ocena:Math.abs(cos)+this.los()});
        }
      }
    }
    start.sort((a,b)=>b.ocena-a.ocena);
    for(const {l,i,kier,q} of start.slice(0,12)){
      if(ruch&&!ruch.pozaChochlikami(q))continue;
      if(ludzie.some(t=>odleglosc(q,t)<12)||this.lista.some(r=>odleglosc(q,r)<90))continue;
      if(this.drzwi.some(t=>odleglosc(q,t)<14))continue;
      const trasa=new Trasa(l,i,kier);
      if(!trasa.dopelnij(90,t=>this.dalej(city,t,wolne)))continue;
      const pasRuchu=polowa(l.width)*.45;
      let ok=true;
      for(let s=0;ok&&s<=80;s+=8){const t=trasa.punkt(s);ok=wolne(t.x-t.dy*pasRuchu,t.y+t.dx*pasRuchu);}
      if(!ok)continue;
      const t=trasa.punkt(0),typ=++this.numer%J.coKtoryHulajnoga?'rower':'hulajnoga';
      const v=M*this.losuj([J[typ][0],J[typ][0]+J[typ][1]]);
      this.lista.push({id:'jedzie:'+this.numer,typ,styl:this.los()<.5?0:1,trasa,v,teraz:v,
        x:t.x-t.dy*pasRuchu,y:t.y+t.dx*pasRuchu,kat:Math.atan2(t.dx,t.dy),bok:pasRuchu,pas:pasRuchu,
        przebieg:0,czeka:0,nastPas:0,skret:0,luk:0,droga:0,odcinek:M*this.losuj(RUCH_ULICY.odcinekM),poza:0,alfa:0,slepa:0});
      return;
    }
  }

  private dalej(city:CityMap,t:Trasa,wolne:Wolne){return t.naNastepna(city,naUlicy,this.los,wolne);}

  /** Which side of the road is clear a little further on: the right-hand lane first, else round the people in the way. */
  private wybierzPas(r:Rowerzysta,ludzie:Punkt[],wolne:Wolne){
    const t=r.trasa.punkt(r.trasa.s+14),h=polowa(t.szer);
    let ocena=-Infinity;
    for(const c of [h*.45,h,0,-h*.6,-h]){
      const x=t.x-t.dy*c,y=t.y+t.dx*c;
      if(!wolne(x,y))continue;
      let min=16;
      for(const l of ludzie)min=Math.min(min,Math.hypot(l.x-x,l.y-y));
      const w=Math.min(14,min)-.12*Math.abs(c-h*.45);
      if(w>ocena){ocena=w;r.pas=c;}
      if(min>=14)break;
    }
  }

  /** Steer towards a point on the lane ahead: bends, corners and turning back are all one smooth, limited turn. */
  private jedz(city:CityMap,r:Rowerzysta,dt:number,now:number,ludzie:Punkt[],wolne:Wolne){
    const {trasa}=r;
    const dalej=(t:Trasa)=>{
      if(now<r.slepa)return false;
      const jest=this.dalej(city,t,wolne);
      if(!jest)r.slepa=now+1000;
      return jest;
    };
    if(!trasa.dopelnij(60,dalej) && trasa.zapas<12){trasa.zawroc();r.slepa=0;}
    if(now>=r.nastPas){r.nastPas=now+160;this.wybierzPas(r,ludzie,wolne);}
    r.bok+=Math.max(-9*dt,Math.min(9*dt,r.pas-r.bok));
    const t=trasa.punkt(trasa.s+7+r.teraz*.35);
    const cel=Math.atan2(t.x-t.dy*r.bok-r.x,t.y+t.dx*r.bok-r.y);
    const blad=Math.abs(roznicaKata(r.kat,cel));
    // Slow down for a corner, almost to a stop for turning back.
    const chce=r.v*Math.max(.3,Math.min(1,1.35-blad*.75));
    r.teraz+=Math.max(-45*dt,Math.min(14*dt,chce-r.teraz));
    const skret=Math.max(-OBROT*dt,Math.min(OBROT*dt,roznicaKata(r.kat,cel)));
    r.kat+=skret;
    const krok=r.teraz*dt;
    for(const odchyl of [0,.5,-.5]){
      const a=r.kat+odchyl,x=r.x+krok*Math.sin(a),y=r.y+krok*Math.cos(a);
      if(!wolne(x,y)||ludzie.some(l=>{const d=Math.hypot(l.x-x,l.y-y);return d<LUDZIE&&d<=odleglosc(l,r);}))continue;
      r.x=x;r.y=y;r.czeka=0;
      trasa.dogon(r,Math.max(4,krok*3));
      return skret;
    }
    // Someone or something in the way: brake, let them pass, and only then turn back.
    r.teraz=0;
    r.czeka+=dt;
    if(r.czeka>2.2){r.czeka=0;trasa.zawroc();r.pas=polowa(trasa.punkt().szer)*.45;}
    return skret;
  }

  krok(city:CityMap,p:Punkt,dt:number,now:number,q:number,obrazy:Obrazy,ludzie:Punkt[],
       wolne:Wolne,widac:(p:Punkt)=>boolean,ruch?:RuchUliczny,kadr:Kadr={x:p.x,y:p.y,hx:320,hy:200}) {
    const ok=(x:number,y:number)=>city.dlaPojazdu(x,y,0)&&wolne(x,y);
    const przejazd=(x:number,y:number)=>ok(x,y)&&!this.drzwi.some(d=>Math.abs(d.x-x)<12&&Math.hypot(d.x-x,d.y-y)<12);
    if(now>this.kolejne){
      this.kolejne=now+1200;
      this.drzwi.length=0;
      const radius=240*M;
      for(const {door} of city.places){
        if(Math.abs(door.x-p.x)<radius && Math.abs(door.y-p.y)<radius && odleglosc(door,p)<radius)
          this.drzwi.push(door);
      }
      const przed=this.lista.length;
      this.lista=this.lista.filter(r=>{
        const poza=pozaKadrem(kadr,r);
        // Never while in the frame. Fleeing riders get more room: they come back to where they were.
        if(poza<=MARGINES)return true;
        if(r.ucieczka)return odleglosc(r,p)<Math.max(320*M,kadr.hx+kadr.hy);
        return poza<220 && !(r.droga>r.odcinek && r.poza>RUCH_ULICY.pozaKadremS);
      });
      if(this.lista.length<przed)this.nastepny=Math.max(this.nastepny,now+1000*this.losuj(J.przerwaS));
      const ilu=J.ilu[Math.floor(now/1000/J.zmianaS)%J.ilu.length];
      if(this.lista.length<ilu&&now>=this.nastepny){
        const n=this.lista.length;
        this.dobierz(city,p,kadr,ludzie,przejazd,ruch);
        if(this.lista.length>n)this.nastepny=now+1000*this.losuj(J.przerwaS);
      }
    }
    for(const r of this.lista){
      const blisko=ludzie.filter(l=>Math.abs(l.x-r.x)<36&&Math.abs(l.y-r.y)<36);
      for(const inny of this.lista) if(inny!==r&&odleglosc(inny,r)<36) blisko.push(inny);
      const x0=r.x,y0=r.y;
      // A panic detour leaves the road. The cursor waits where it was until the rider retraces the detour.
      let zwrot=r.kat;
      const ucieka=ruch?.ewakuuj(r,dt,now,{
        wolne:(x,y)=>przejazd(x,y)&&!blisko.some(l=>{
          const d=(l.x-x)**2+(l.y-y)**2;
          return d<81&&d<=(l.x-r.x)**2+(l.y-r.y)**2;
        }),
        obroc:cel=>{
          zwrot=Math.atan2(cel.x-r.x,cel.y-r.y);
          return Math.abs(roznicaKata(r.kat,zwrot))<.35;
        },
      });
      let skret=0;
      if(ucieka){
        r.teraz=0;
        skret=Math.max(-OBROT*dt,Math.min(OBROT*dt,roznicaKata(r.kat,zwrot)));
        r.kat+=skret;
      }else if(dt>0){
        const jezdnia=(x:number,y:number)=>(!ruch||ruch.pozaChochlikami({x,y}))&&przejazd(x,y);
        // Long frames in short steps: no shortcut across a corner or through a passer-by.
        const n=Math.min(6,Math.max(1,Math.ceil(dt*r.v)));
        for(let i=0;i<n;i++)skret+=this.jedz(city,r,dt/n,now,blisko,jezdnia);
      }
      const d=Math.hypot(r.x-x0,r.y-y0);
      r.droga+=d;
      r.przebieg=(r.przebieg+d*40/WYSOKOSC_LUDZI)%(4*CYKL);
      const poza=pozaKadrem(kadr,r);
      r.poza=poza>MARGINES?r.poza+dt:0;
      // Leaning into a turn, with hysteresis so that it doesn't flicker on a gentle bend.
      if(dt>0)r.skret+=((d?skret/dt:0)-r.skret)*Math.min(1,dt*9);
      r.luk=Math.abs(r.skret)>(r.luk?.45:1)?Math.sign(r.skret):0;
      r.alfa=zmglij(r.alfa,widac(r),dt);
      // Asked for while still beyond the edge, so the picture is ready before it comes in.
      if(poza<60&&(r.alfa>0||poza>0))obrazy.pokaz(r.id,{x:r.x,y:r.y-5},r.typ,r.kat,q,
        r.styl,Math.round(r.przebieg*8/CYKL)%8/8,r.y-5,r.luk,r.przebieg,r.alfa);
    }
  }
}
