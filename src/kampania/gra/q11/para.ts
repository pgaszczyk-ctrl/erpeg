import type {Gra} from '../gra'
import type {Slime} from '../../../objects/Slime'
import {PX_PER_M as M} from '../../../map/CityMap'

/** Vents lock onto the closest grate, never follow the hero after the warning.
 * The jet pushes and staggers without draining hearts. Dodge and spawn protection
 * go through the ordinary Player.hurt path. The Phaser clock stops in a menu. */
export function para11(g:Gra,przeciwnicy:Set<Slime>) {
  const {player,sc}=g
  const fala=[...przeciwnicy]
  const trwa=()=>!player.isDead && fala.some(e=>przeciwnicy.has(e)&&e.active&&!e.isDead)
  const r=4*M
  const wyloty=[0,-1,1].map(i=>player.vel.clone().set(player.x+i*6*M,player.y+M))
    .filter(p=>g.city.isFree(p.x,p.y,1,1))
  if(!wyloty.length)return
  const d=(p:{x:number,y:number})=>Math.hypot(p.x-player.x,p.y-player.y)
  function syk() {
    if(!trwa())return
    const od=wyloty.reduce((a,b)=>d(a)<d(b)?a:b)
    const fx=sc.add.graphics({x:od.x,y:od.y}).setDepth(od.y+1)
    fx.lineStyle(2,0x331c10).strokeCircle(0,0,r)
    fx.lineStyle(1,0xffcb58).strokeCircle(0,0,r)
    for(const x of [-3,0,3])fx.fillStyle(0xfff0ce).fillRect(x-1,-2,2,4)
    sc.tweens.add({targets:fx,alpha:.4,duration:200,yoyo:true,repeat:2})
    sc.time.delayedCall(1200,()=>{
      if(!trwa()){fx.destroy();return}
      if(d(od)<=r)player.hurt(od,sc.time.now,0)
      fx.clear().setDepth(od.y+35)
      for(let i=0;i<5;i++)fx.fillStyle(0xf1fffb,.58).fillCircle((i-2)*r/3,-(i%2)*r*.5,r*.45)
      sc.tweens.add({targets:fx,y:od.y-18,alpha:0,duration:520,onComplete:()=>fx.destroy()})
      sc.time.delayedCall(2300,syk)
    })
  }
  sc.time.delayedCall(650,syk)
}
