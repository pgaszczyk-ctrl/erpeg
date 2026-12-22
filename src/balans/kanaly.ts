import { PX_PER_M as M, type CityMap } from '../map/CityMap';
import type { PlanLochu } from '../loch/plan';
import type { Miejsce, Plan, RolaFali } from './posilki';
import type Phaser from 'phaser';

type Punkt = {x:number; y:number};
export type Wlaz = Punkt & {id:string; numer:number; alarm:boolean; miejsce?:Miejsce; wspolny?:string};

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

/** Separate rooms, no spawn at the ladder. A survivor keeps the same room. */
export function wKomnatach(p:PlanLochu,plan:Plan,zywi:readonly RolaFali[]){
  const sale=p.komnaty.filter(k=>!k.wejscie).sort((a,b)=>b.glebokosc-a.glebokosc);
  return zywi.map(czlonek=>{
    const i=plan.czlonkowie.indexOf(czlonek), k=sale[i%sale.length];
    const x=(k.cx+.5+(i>=sale.length?1:0))*p.T;
    return {czlonek,punkt:{x,y:(k.cy+.5)*p.T}};
  });
}

/** A broken cast-iron grate with a brass lip and light below the missing bars.
 * Draw once per state change; no textures or animation on distant streets. */
export class Kratki {
  private obiekty=new Map<string,{g:Phaser.GameObjects.Graphics;stan:number}>();
  constructor(private scena:Phaser.Scene){}
  pokaz(lista:Wlaz[]){
    for(const [id,{g}] of this.obiekty)if(!lista.some(p=>p.id===id)){g.destroy();this.obiekty.delete(id)}
    for(const p of lista){
      const stan=p.alarm?-1:p.numer;
      const stara=this.obiekty.get(p.id);
      if(stara?.stan===stan)continue;
      const g=stara?.g??this.scena.add.graphics().setPosition(p.x,p.y).setDepth(-20000);
      this.obiekty.set(p.id,{g,stan});
      const blask=stan<0?0xff653b:stan?0xffcb60:0x968878;
      g.clear().fillStyle(0x291e22,.44).fillCircle(.5,1,7.3);
      g.fillStyle(0x293037).fillCircle(0,0,6.9).lineStyle(.7,blask).strokeCircle(0,0,6.4);
      g.fillStyle(0x10121e).fillCircle(0,0,5).lineStyle(.45,0x737675).strokeCircle(0,0,5);
      if(stan)g.fillStyle(blask,.65).fillCircle(0,.5,3.8);
      for(const x of [-3.6,-1.8,0,1.8,3.6]){
        const h=Math.sqrt(23-x*x),y=Math.abs(x)<2?(x>0?-2:-.5):h;
        g.lineStyle(1.2,0x40474c).lineBetween(x,-h,x,y);
        g.lineStyle(.35,0xa0aaa3).lineBetween(x-.32,-h,x-.32,y);
        if(y!==h)g.lineStyle(1,0x65655d).lineBetween(x,h,x+.6,2.4);
      }
      for(const a of [0,1,2,3])g.fillStyle(0xe4c48a).fillCircle(5.65*Math.cos(a*1.571),5.65*Math.sin(a*1.571),.42);
      if(stan>0)g.lineStyle(1,blask).lineBetween(-2,-10,0,-8).lineBetween(0,-8,2,-10);
    }
  }
}
