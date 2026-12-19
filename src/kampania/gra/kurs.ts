import type Phaser from 'phaser'
import {TEX} from '../../art'
import {tx} from '../../i18n'
import {segment} from '../wyprawa/drogi'
import {odl,type XY} from '../lokalna/droga'
import type {Gra} from './gra'
import type {Etap} from '../stan'
import {WOZ_KMH} from './q10/tempo'

/** One free leg per story transition. Position is persisted by the usual
 * player save. Rejoin only at a point on this leg, never cross a gap. */
export class Kurs {
 private droga:XY[]=[]
 private i=0
 private czas=0
 private wyjazd=0
 private woz?:Phaser.GameObjects.Image
 get aktywny(){return !!this.woz}
 krok(g:Gra,now:number,id:Etap,atak:number){
   const {player:p,city:c}=g
   if(!this.woz){
     this.droga=(g.dane.trasy[id]??[]).map(a=>c.fromLatLon(a.lat,a.lon))
     const koniec=g.s.miejsca[id]
     if(!koniec||p.level||!this.droga.length||odl(this.droga[this.droga.length-1],c.fromLatLon(koniec.lat,koniec.lon))>1)return 'stop'
     this.i=this.droga.findIndex((a,i)=>odl(p,a)<=5.5&&segment(c,p,a)||i>0&&naOdcinku(p,this.droga[i-1],a)&&segment(c,p,a))
     if(this.i<0)return 'stop'
     this.wyjazd=this.czas=now
     this.woz=g.sc.add.image(p.x,p.y,TEX.cart).setOrigin(.5,.8).setScale(.86)
     g.toast(tx('Wóz rusza. Ruch, atak lub trafienie przerwą jazdę.','Wagon departing. Moving, attacking or getting hit ends the ride.'))
   }
   if(p.isDead||p.stunnedUntil>now||atak>=this.wyjazd||p.vel.lengthSq()||p.unikDo)return 'stop'
   let metry=Math.min(250,now-this.czas)*WOZ_KMH/3600
   this.czas=now
   while(metry>0&&this.i<this.droga.length){
     const a=this.droga[this.i],d=odl(p,a),u=d?Math.min(1,metry/d):1
     const x=p.x+(a.x-p.x)*u,y=p.y+(a.y-p.y)*u
     if(!segment(c,p,{x,y}))return 'stop'
     this.woz.setFlipX(x<p.x)
     p.setPosition(x,y)
     this.woz.setPosition(x,y+3+Math.sin(now*.023)*.4).setDepth(y+1)
     metry-=d
     if(u===1)this.i++
   }
   return this.i===this.droga.length?'koniec':'jedzie'
 }
 destroy(){this.woz?.destroy();this.woz=undefined;this.droga=[]}
}
function naOdcinku(p:XY,a:XY,b:XY){
 const x=b.x-a.x,y=b.y-a.y
 const u=((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)
 return u>=0&&u<=1&&odl(p,{x:a.x+x*u,y:a.y+y*u})<.25
}
