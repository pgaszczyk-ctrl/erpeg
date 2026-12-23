import { PX_PER_M as M, type CityMap } from '../map/CityMap';
import type { PlanLochu } from '../loch/plan';
import type { Miejsce, Plan, RolaFali } from './posilki';
import type { Wejscie } from './wejscia';
import type { Zejscie } from '../party/jama';

type Punkt = {x:number; y:number};
/** numer: 0 = pierwsza grupa jeszcze stoi, 1 = fala II walczy, 2 = coś zaraz wyjdzie, od 3 = trzeba zejść. */
export type Wlaz = Punkt & {id:string; numer:number; alarm:boolean; wejscie:Wejscie; miejsce?:Miejsce; zejscie?:Zejscie & {mapa?:string}};

/** Project onto the nearest traversable street centreline once, when planning
 * scouts. Don't move a settled group when the player returns to the street. */
export function naJezdni(city:CityMap, p:Punkt, wolne:(x:number,y:number)=>boolean) {
  const r=28*M;
  let min=r*r, najlepszy:Punkt|undefined;
  const {lines}=city.query({x0:p.x-r,y0:p.y-r,x1:p.x+r,y1:p.y+r});
  for(const l of lines){
    if(l.bridge || l.elevated || !['major','medium','minor','pedestrian','service','living_street'].includes(l.kind))continue;
    const a=l.pts;
    for(let i=2;i<a.length;i+=2){
      const x0=a[i-2],y0=a[i-1],dx=a[i]-x0,dy=a[i+1]-y0;
      const t=Math.max(0,Math.min(1,((p.x-x0)*dx+(p.y-y0)*dy)/(dx*dx+dy*dy||1)));
      const x=x0+t*dx,y=y0+t*dy,d=(x-p.x)**2+(y-p.y)**2;
      if(d<min && wolne(x,y)){najlepszy={x,y};min=d}
    }
  }
  return najlepszy;
}

/** Osobne komnaty, nikt przy zejściu. Ocalały wraca do tej samej komnaty. */
export function wKomnatach(p:PlanLochu,plan:Plan,zywi:readonly RolaFali[]){
  const duze=p.komnaty.filter(k=>!k.wejscie && k.duza);
  const sale=(duze.length?duze:p.komnaty).slice().sort((a,b)=>b.glebokosc-a.glebokosc);
  const zajete:Punkt[]=[];
  const pod=(x:number,y:number)=>x>=0&&y>=0&&x<p.w&&y<p.h&&p.siatka[y*p.w+x]===1;
  const punkty=plan.czlonkowie.map((_,i)=>{
    const k=sale[i%sale.length];
    let naj={x:k.cx,y:k.cy},min=Infinity;
    // Najbliżej środka komnaty: podłoga z wolnym brzegiem, z dala od wejścia i innych.
    for(let y=k.cy-8;y<=k.cy+8;y++)for(let x=k.cx-8;x<=k.cx+8;x++){
      let wolne=true;
      for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)wolne&&=pod(x+a,y+b);
      if(!wolne)continue;
      if(zajete.some(q=>Math.hypot(q.x-x,q.y-y)<2))continue;
      const d=Math.hypot(x-k.cx,y-k.cy)+Math.max(0,7-Math.hypot(x-p.start.x,y-p.start.y))*3;
      if(d<min){min=d;naj={x,y}}
    }
    zajete.push(naj);
    return naj;
  });
  return zywi.map(czlonek=>{
    const q=punkty[plan.czlonkowie.indexOf(czlonek)];
    return {czlonek,punkt:{x:(q.x+.5)*p.T,y:(q.y+.5)*p.T}};
  });
}
