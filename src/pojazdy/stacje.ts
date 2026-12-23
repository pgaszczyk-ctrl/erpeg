import { PX_PER_M as M, type CityMap } from '../map/CityMap';
import { LATARNIE } from '../content/swiat';
import { boardSpace } from '../tablice/swiatowe';
import { kluczKratki, kratki } from '../map/sektory';
import type { Punkt } from './wynajem';

export type Stacja = Punkt & {id:string; kat:number; zrodlo:string};
export const odleglosc=(a:Punkt,b:Punkt)=>Math.hypot(a.x-b.x,a.y-b.y);
export const bok=(p:Punkt,kat:number,d:number)=>({x:p.x+d*Math.sin(kat),y:p.y+d*Math.cos(kat)});
const krok=180*M;
const drogi=['pedestrian','major','medium','minor','service','track','path'];

function stojak(city:CityMap,i:number,j:number,numer:string):Stacja|undefined {
  const x0=i*krok,y0=j*krok,x1=x0+krok,y1=y0+krok;
  const w=(p:Punkt)=>p.x>=x0 && p.x<x1 && p.y>=y0 && p.y<y1;
  const srodek={x:x0+krok/2,y:y0+krok/2};
  // One snapshot per planned cell. Include neighbours across the seam:
  // the largest clearance is 26 px, and the two side probes need 8 + 14.
  const near=(p:Punkt)=>p.x>=x0-26 && p.x<=x1+26 && p.y>=y0-26 && p.y<=y1+26;
  const miejsca=city.places.filter(t=>near(t.door));
  const tablice=city.tablice.filter(near);
  const cele=[...city.rentals.filter(w),...miejsca.filter(p=>p.kind==='station'&&w(p.door)).map(p=>p.door)];
  const opcje=[], lampy:Punkt[]=[];
  for(const l of city.queryLines({x0,y0,x1,y1})){
    const typ=drogi.indexOf(l.kind);
    if(typ<0 || l.elevated || l.bridge) continue;
    const a=l.pts;
    // Reserve lamp sockets before their decorative chunk is painted (MapRenderer.paintLamps).
    if(LATARNIE.ulice.includes(l.kind)){
      const skok=LATARNIE.coM*M;
      let t=skok/2+(l.id%7)*M, bok=l.id%2?1:-1;
      for(let n=2;n<a.length;n+=2){
        const dx=a[n]-a[n-2],dy=a[n+1]-a[n-1],len=Math.hypot(dx,dy);
        if(len<.01) continue;
        for(;t<len;t+=skok){
          const d=(l.width/2+2*M)*bok;
          const lampa={x:a[n-2]+(dx*t-dy*d)/len,y:a[n-1]+(dy*t+dx*d)/len};
          if(near(lampa)) lampy.push(lampa);
          bok=-bok;
        }
        t-=len;
      }
    }
    for(let n=2;n<a.length;n+=2){
      const dx=a[n]-a[n-2],dy=a[n+1]-a[n-1],len=Math.hypot(dx,dy);
      if(len<5*M) continue;
      const kat=Math.atan2(dx,dy);
      const liczba=Math.ceil(len/(24*M));
      for(let m=0;m<liczba;m++){
        const f=(m+.5)/liczba;
        const p={x:a[n-2]+dx*f,y:a[n-1]+dy*f};
        if(!w(p)) continue;
        let score=typ*9*M+odleglosc(p,srodek),zrodlo=l.kind;
        for(const c of cele){
          const d=odleglosc(p,c);
          const priorytet=city.rentals.includes(c)?2:1;
          if(d<70*M && d-priorytet*krok<score) {
            score=d-priorytet*krok;
            zrodlo=priorytet===2?'bicycle_rental':'station';
          }
        }
        opcje.push({p,kat,score,zrodlo,width:l.width});
      }
    }
  }
  opcje.sort((a,b)=>a.score-b.score||a.p.x-b.p.x||a.p.y-b.p.y||a.kat-b.kat);
  for(const {p,kat,zrodlo,width} of opcje.slice(0,65)){
    for(const d of [6,10,15]) for(const strona of [1,-1]){
      const od=width/2+d*M;
      const obok=(r:number)=>bok(p,kat+strona*Math.PI/2,r);
      const q=obok(od);
      if(Math.min(q.x-x0,x1-q.x,q.y-y0,y1-q.y)<17) continue;
      if(lampy.some(t=>odleglosc(t,q)<22)) continue;
      if(tablice.some(t=>odleglosc(t,q)<26)||miejsca.some(t=>odleglosc(t.door,q)<25)) continue;
      if(![-8,0,8].every(r=>{
        const {x,y}=bok(q,kat,r);
        return boardSpace(city,x,y,miejsca)&&city.dlaPojazdu(x,y,0);
      })) continue;
      // Leave a walkable path from the lane, including both ends.
      let ok=true;
      for(let r=0;r<=od;r+=2) {
        const {x,y}=obok(r);
        if(!city.isFree(x,y,2,1.5)||!city.dlaPojazdu(x,y,0)){ok=false;break;}
      }
      if(ok) return {...q,kat,zrodlo,id:'rack:'+numer};
    }
  }
}

// Plan one cell per turn. New tiles only add whole cells, never shift an existing rack.
export class Stacje {
  readonly lista:Stacja[]=[];
  private gotowe=new Set<string>();
  private nast=0;
  krok(city:CityMap,p:Punkt,now:number) {
    if(now<this.nast || city.loch) return;
    this.nast=now+120;
    // Hero's own cell first, then the ones around it.
    const kolejno=kratki(city,krok,p.x-krok,p.y-krok,p.x+krok,p.y+krok)
      .map(q=>({q,d:Math.max(Math.abs((q.cx+.5)*krok-p.x),Math.abs((q.cy+.5)*krok-p.y))})).sort((a,b)=>a.d-b.d);
    for(const {q} of kolejno){
      const {cx:i,cy:j}=q,id=kluczKratki(city,q,':');
      if(this.gotowe.has(id)||!city.ready({x0:i*krok-26,y0:j*krok-26,x1:(i+1)*krok+26,y1:(j+1)*krok+26})) continue;
      const s=stojak(city,i,j,id);
      if(s) this.lista.push(s);
      this.gotowe.add(id);
      return;
    }
  }
}
