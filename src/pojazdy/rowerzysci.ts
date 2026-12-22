import { PX_PER_M as M, type CityMap } from '../map/CityMap';
import { WYSOKOSC_LUDZI } from '../chibi/strojeLudzi';
import { roznicaKata } from '../walka/celowanieReczne';
import { CYKL } from '../chibi/pojazd';
import type { Obrazy } from './obrazy';
import { bok, odleglosc } from './stacje';
import type { RuchUliczny, Ucieczka } from '../scenes/RuchUliczny';
import type { Punkt } from './wynajem';

type Pas={id:string; start:Punkt; kat:number; dl:number; szer:number};
type Rowerzysta=Punkt & {pas:Pas; s:number; znak:number; bok:number; przebieg:number; styl:number; v:number; czeka:number;
  kat:number; ucieczka?:Ucieczka; nawrot?:{od:number;bok:number;promien:number;a:number}; obraca?:boolean};
type Wolne=(x:number,y:number)=>boolean;

// Only lanes that can fit a rider. A cyclist never moves the pedestrians.
export function nastepny(r:Rowerzysta,ds:number,ludzie:Punkt[],wolne:Wolne) {
  const {pas,znak}=r;
  const s=r.s+ds*znak;
  if(s<0||s>pas.dl) return;
  const tor=bok(pas.start,pas.kat,s);
  const odsun=(d:number)=>bok(tor,pas.kat+Math.PI/2,d);
  const zmien=(cel:number)=>r.bok+Math.max(-ds,Math.min(ds,cel-r.bok));
  const cele=[pas.szer*.45*znak,pas.szer*znak,-pas.szer*znak,0];
  let wynik,ocena=-Infinity;
  for(const cel of cele){
    const d=zmien(cel),p=odsun(d);
    if(!wolne(p.x,p.y)) continue;
    let min=20;
    for(const l of ludzie){
      if(Math.abs(l.x-p.x)>24||Math.abs(l.y-p.y)>24) continue;
      const od=odleglosc(p,l);
      if(od<9 && od<=odleglosc(r,l)){min=0;break;}
      min=Math.min(min,od,odleglosc(bok(p,pas.kat,znak*7),l));
    }
    if(!min) continue;
    const score=Math.min(13,min)-.05*Math.abs(d-cele[0]);
    if(score>ocena){ocena=score;wynik={...p,s,bok:d};}
    if(min>=13) break;
  }
  return wynik;
}

// Tangent semicircle between the outgoing and returning tracks, in lane coordinates.
// A blocked step never advances the arc. On an impassable lane turn slowly at rest.
function poLuku(r:Rowerzysta,dt:number,ludzie:Punkt[],wolne:Wolne) {
  const {pas,znak}=r;
  const luk=r.nawrot!;
  const a=Math.min(Math.PI,luk.a+dt*Math.min(3,r.v/luk.promien));
  const s=luk.od+znak*luk.promien*Math.sin(a);
  const d=luk.bok+znak*luk.promien*(Math.cos(a)-1);
  const p=bok(bok(pas.start,pas.kat,s),pas.kat+Math.PI/2,d);
  if(!wolne(p.x,p.y)||ludzie.some(l=>odleglosc(p,l)<9 && odleglosc(p,l)<=odleglosc(r,l)))return;
  luk.a=a;
  if(a===Math.PI){r.znak*=-1;r.nawrot=undefined;}
  return {...p,s,bok:d};
}

export class Rowerzysci {
  lista:Rowerzysta[]=[];
  private kolejne=0;
  private drzwi:Punkt[]=[];
  private dobierz(city:CityMap,p:Punkt,ludzie:Punkt[],wolne:Wolne,ruch?:RuchUliczny){
    const R=155*M, {x,y}=p;
    if(ruch?.calyObszarZagrozony(p,R+28))return;
    const trasy=[];
    for(const l of city.queryLines({x0:x-R,y0:y-R,x1:x+R,y1:y+R})){
      if(l.bridge||l.elevated||!['major','medium','minor','pedestrian'].includes(l.kind))continue;
      for(let i=2;i<l.pts.length;i+=2){
        const id='bike:'+l.id+':'+i;
        if(this.lista.some(r=>r.pas.id===id))continue;
        const start={x:l.pts[i-2],y:l.pts[i-1]},dx=l.pts[i]-start.x,dy=l.pts[i+1]-start.y;
        const dl=Math.hypot(dx,dy);
        if(dl<30*M || l.width<=4)continue;
        const kat=Math.atan2(dx,dy);
        const s=Math.max(9,Math.min(dl-9,((x-start.x)*dx+(y-start.y)*dy)/dl));
        const odl=odleglosc(bok(start,kat,s),p);
        if(odl>R)continue;
        trasy.push({pas:{id,start,kat,dl,szer:l.width/2-2},s,odl,seed:Math.abs(l.id+i)});
      }
    }
    trasy.sort((a,b)=>a.odl-b.odl||a.seed-b.seed);

    for(const {pas,s,seed} of trasy.slice(0,40)){
      const znak=s>pas.dl/2?-1:1;
      const od=Math.max(2,Math.min(pas.dl-2,s-znak*28));
      const q=bok(pas.start,pas.kat,od);
      if(ruch&&!ruch.pozaChochlikami(q))continue;
      if(ludzie.some(t=>odleglosc(q,t)<12)||this.lista.some(r=>odleglosc(q,r)<50))continue;
      if(this.drzwi.some(t=>odleglosc(q,t)<14)||!wolne(q.x,q.y))continue;
      this.lista.push({...q,pas,s:od,znak,kat:pas.kat+(znak>0?0:Math.PI),bok:0,przebieg:0,styl:seed%2,v:M*(6+seed%5),czeka:0});
      if(this.lista.length===3)break;
    }
  }
  krok(city:CityMap,p:Punkt,dt:number,now:number,q:number,obrazy:Obrazy,ludzie:Punkt[],
       wolne:Wolne,widac:(p:Punkt)=>boolean,ruch?:RuchUliczny) {
    const ok=(x:number,y:number)=>city.dlaPojazdu(x,y,0)&&wolne(x,y);
    if(now>this.kolejne){
      this.kolejne=now+1200;
      this.drzwi.length=0;
      const radius=240*M;
      for(const {door} of city.places){
        if(Math.abs(door.x-p.x)<radius && Math.abs(door.y-p.y)<radius && odleglosc(door,p)<radius)
          this.drzwi.push(door);
      }
      this.lista=this.lista.filter(r=>odleglosc(r,p)<(r.ucieczka?320:200)*M);
      if(this.lista.length<3)this.dobierz(city,p,ludzie,ok,ruch);
    }
    for(const r of this.lista){
      const blisko=ludzie.filter(l=>odleglosc(l,r)<36);
      for(const inny of this.lista) if(inny!==r) blisko.push(inny);
      const przejazd=(x:number,y:number)=>ok(x,y)&&!this.drzwi.some(d=>Math.abs(d.x-x)<12&&Math.hypot(d.x-x,d.y-y)<12);
      const n=Math.max(1,Math.ceil(dt*r.v));
      const x0=r.x,y0=r.y;
      // A panic detour may leave this short lane. Freeze its cursor (including
      // any unfinished U-turn) until the rider retraces the detour.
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
      if(ucieka){
        r.przebieg=(r.przebieg+Math.hypot(r.x-x0,r.y-y0)*40/WYSOKOSC_LUDZI)%(4*CYKL);
        if(!r.ucieczka&&!r.nawrot)r.obraca=true;
      }
      const pasWolny=(x:number,y:number)=>(!ruch||ruch.pozaChochlikami({x,y}))&&przejazd(x,y);
      for(let i=0;!ucieka&&i<n&&!r.obraca;i++){
        const zapas=r.znak>0 ? r.pas.dl-r.s : r.s;
        const promien=Math.min(5,r.pas.szer*.55,(r.pas.szer+r.znak*r.bok)/2,zapas);
        if(!r.nawrot && zapas<=promien+1 && promien>=1)
          r.nawrot={od:r.s,bok:r.bok,promien,a:0};
        const dalej=r.nawrot ? poLuku(r,dt/n,blisko,pasWolny) : nastepny(r,dt*r.v/n,blisko,pasWolny);
        if(!dalej){
          r.czeka+=dt;
          if(r.czeka>.65){r.znak*=-1;r.czeka=0;r.obraca=true;r.nawrot=undefined;}
          break;
        }
        r.czeka=0;
        r.przebieg=(r.przebieg+odleglosc(r,dalej)*40/WYSOKOSC_LUDZI)%(4*CYKL);
        Object.assign(r,dalej);
      }
      const jedzie=x0!==r.x||y0!==r.y;
      const cel=ucieka ? zwrot : jedzie ? Math.atan2(r.x-x0,r.y-y0) : r.obraca ? r.pas.kat+(r.znak>0?0:Math.PI) : r.kat;
      const delta=roznicaKata(r.kat,cel);
      const obrot=Math.max(-4*dt,Math.min(4*dt,delta));
      r.kat+=obrot;
      if(!ucieka&&r.obraca&&!jedzie&&Math.abs(delta-obrot)<.001)r.obraca=false;
      const luk=jedzie && Math.abs(obrot)>dt ? Math.sign(obrot) : 0;
      if(widac(r))obrazy.pokaz(r.pas.id,{x:r.x,y:r.y-5},'rower',r.kat,q,
        r.styl,Math.round(r.przebieg*8/CYKL)%8/8,r.y-5,luk,r.przebieg);
    }
  }
}
