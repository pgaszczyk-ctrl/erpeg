import type Phaser from 'phaser'
import {rotate} from '../../map/obrot'
import {TEX} from '../../art'
import {tx} from '../../i18n'
import {PX_PER_M as M} from '../../map/CityMap'
import {odl,xy,type XY} from '../lokalna/droga'

// Distance along the verified polyline, in metres. The player keeps control.
export class Spacer {
  readonly p:XY
  readonly metry:number[]=[0]
  od=0
  czeka=false
  get koniec(){return this.od>=this.dlugosc}
  get dlugosc(){return this.metry[this.metry.length-1]}
  constructor(readonly droga:XY[],gracz:XY,zapis?:number){
    this.p=xy(droga[0])
    let min=Infinity,blisko=0
    for(let i=1;i<droga.length;i++){
      const a=droga[i-1],b=droga[i],d=odl(a,b)
      this.metry.push(this.metry[i-1]+d)
      const u=d?Math.max(0,Math.min(1,((gracz.x-a.x)*(b.x-a.x)+(gracz.y-a.y)*(b.y-a.y))/(d*M)**2)):0
      const r=odl(gracz,{x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y)})
      if(r<min){min=r;blisko=this.metry[i-1]+u*d}
    }
    // Old saves can already be halfway to the scale.
    this.ustaw(zapis??(min<12?blisko:0))
  }
  private ustaw(m:number){
    this.od=Math.min(this.dlugosc,Math.max(0,m))
    const i=this.metry.findIndex((x,j)=>j>0&&x>=this.od)
    if(i<1)return
    const a=this.droga[i-1],b=this.droga[i],u=(this.od-this.metry[i-1])/(this.metry[i]-this.metry[i-1]||1)
    this.p.x=a.x+(b.x-a.x)*u
    this.p.y=a.y+(b.y-a.y)*u
  }
  krok(gracz:XY,dt:number,mps:number){
    const d=odl(this.p,gracz)
    if(this.koniec)return
    // A faster player can overtake her. Don't ask them to double back.
    const i=this.metry.findIndex(x=>x>this.od),cel=this.droga[i]
    const przed=cel&&(cel.x-this.p.x)*(gracz.x-this.p.x)+(cel.y-this.p.y)*(gracz.y-this.p.y)>0&&odl(cel,gracz)<odl(cel,this.p)
    this.czeka=!przed&&d>(this.czeka?5:10)
    if(!this.czeka)this.ustaw(this.od+Math.min(.1,Math.max(0,dt))*mps*(przed?1.18:d>7?.76:1.04))
  }
}

export function nadJulka(sc:Phaser.Scene,p:XY,piksele:number){
  const cam=sc.cameras.main as Phaser.Cameras.Scene2D.Camera & {quarter?:number}
  const off=rotate(0,-14-piksele/cam.zoomY,-(cam.quarter??0))
  return {x:p.x+off.x,y:p.y+off.y}
}

export function przewodniczka(sc:Phaser.Scene){
  const sp=sc.add.sprite(0,0,TEX.hero,'down-0').setData('chibiStopy',true)
  sp.setData('chibiLudz',{o:{styl:'A',plec:'k',kolory:{skora:'#efba88',wlosy:'#553b36',mundur:'#405a82',spodnie:'#3d2c37',czapka:'#ffe8ba'},fryz:'bob',podwiniete:1,pas:1},H:24})
  const napis=sc.add.text(0,0,'Julka',{fontFamily:'Jersey Exp, sans-serif',fontSize:'11px',fontStyle:'bold',color:'#ffe497',stroke:'#241c1c',strokeThickness:3}).setResolution(2).setOrigin(.5,1).setDepth(1200000)
  return {
    ustaw(p:XY,gracz:XY,czeka:boolean,wola:boolean){
      sp.setPosition(p.x,p.y).setDepth(p.y).setData('chibiPatrz',czeka?xy(gracz):undefined)
      const a=nadJulka(sc,p,2)
      napis.setScale(1.2/sc.cameras.main.zoomX).setPosition(a.x,a.y).setText(wola?tx('Julka  •  Tędy!','Julka  •  This way!'):'Julka')
    },
    destroy(){sp.destroy();napis.destroy()}
  }
}
