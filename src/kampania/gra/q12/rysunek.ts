import type Phaser from 'phaser'
import {miniaturaNaZiemi} from '../../../lup/lupFx'
import type {XY} from '../../lokalna/droga'
import type {StanKampanii} from '../../stan'

export type Stacja='1A'|'1B'|'7A'|'8E'
type Decyzja=NonNullable<StanKampanii['zakonczenie']>
const tusz=0x251d28, miedz=0xaf5938, zloto=0xe6a348, blask=0xffdb82, stal=0x617382, cien=0x384050

/** Both textures use the same 22px drop canvas. The scale is only a trace in the ash. */
function jablko(c:CanvasRenderingContext2D,ogryzek:boolean){
  const r=(k:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
  const brzeg='#2c1a21'
  r('#24131a65',3,14,16,4)
  r(brzeg,9,3,2,6);r('#579951',11,4,4,2);r('#afcb50',13,3,3,2)
  if(ogryzek){
    r(brzeg,6,6,8,3);r(brzeg,8,8,4,7);r(brzeg,6,13,8,3)
    r('#e86538',7,7,6,1);r('#ffe89f',9,8,2,6);r('#b83229',7,14,6,1)
    for(let i=0;i<4;i++){r('#83b5a090',14+i,11+i,1,2);r('#83b5a090',20-i,11+i,1,2)}
  }else{
    r(brzeg,6,6,9,10);r(brzeg,4,7,13,7);r(brzeg,7,14,7,3)
    r('#ae2330',6,7,9,8);r('#d73324',5,8,11,5);r('#f2592c',7,7,3,7)
    r('#ffeac1',6,9,2,2);r('#ffaf4b',11,8,3,1)
  }
}

export function rysuj12(sc:Phaser.Scene,p:XY,id:Stacja,wybor:Decyzja,ogryzek:boolean){
  const {x,y}=p
  if(id==='8E'){
    const a=miniaturaNaZiemi(sc,ogryzek?'piec-ogryzek':'piec-jablko',x,y,c=>jablko(c,ogryzek))
    return ()=>a.destroy()
  }
  const g=sc.add.graphics({x,y:y-3}).setDepth(y-1)
  g.scaleX=g.scaleY=.72
  const r=(k:number,x:number,y:number,w:number,h:number)=>g.fillStyle(k).fillRect(x,y,w,h)
  const para:Phaser.GameObjects.Graphics[]=[]
  g.fillStyle(0x151321,.33).fillEllipse(0,0,26,6)
  if(id==='1A'){
    for(const i of [-8,6]){r(tusz,i,-16,3,18);r(miedz,i+1,-16,1,17)}
    r(tusz,-11,-19,23,14);r(0x83482d,-10,-18,21,12);r(zloto,-11,-18,23,1)
    r(0xfde5ac,-6,-16,11,9);r(0xa0372c,-2,-16,2,2)
    for(const j of [-13,-11,-9])r(0x8e5732,-4,j,6,1)
  }else if(id==='1B'){
    r(tusz,3,-22,6,12);r(miedz,4,-21,4,11);r(zloto,2,-22,8,2)
    r(tusz,-10,-14,21,15);r(0x9e4930,-9,-13,19,13)
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)r(0xd0784b,-8+i*6,-12+j*4,5,3)
    r(tusz,-6,-8,13,9);r(tusz,-4,-10,9,3);r(0xe14920,-5,-5,11,4);r(blask,-2,-4,5,3)
    if(wybor==='piec'){
      for(const i of [-12,-6,0]){
        r(tusz,i,-3,7,5);r(zloto,i+1,-3,5,4);r(blask,i+2,-4,3,2)
      }
    }else if(wybor==='pompa'){
      // A clock showing six on the sign, and smoke from the coal burner.
      r(tusz,-11,-19,9,9);r(0xffe6ae,-10,-18,7,7);r(tusz,-7,-17,1,6)
      for(let i=0;i<3;i++){
        const d=sc.add.graphics({x:x+4,y:y-19}).setDepth(y+.3).setAlpha(0)
        d.fillStyle(0x998e89).fillRect(-2,-2,4,4).fillRect(1,0,3,3)
        sc.tweens.add({targets:d,alpha:{from:.65,to:0},x:x+12,y:y-35,duration:2100,delay:i*700,repeat:-1})
        para.push(d)
      }
    }else{
      for(const i of [-12,-6]){
        r(tusz,i,-8,6,10);r(stal,i+1,-7,4,8);r(zloto,i,-6,6,1);r(zloto,i,-2,6,1)
      }
    }
  }else{
    // Riveted shaft, spout, basin and handle. The point of use stays on the ground.
    r(tusz,-10,-6,21,8);r(tusz,-8,-8,17,11);r(cien,-9,-5,19,6)
    r(stal,-8,-6,17,3);r(0x429dbc,-7,-6,15,2);r(0x82e6df,-5,-5,9,1)
    r(0x323346,-7,0,15,2);r(stal,-8,-3,17,1)
    for(const i of [-7,-2,3,7])r(blask,i,-2,1,1)
    r(tusz,-9,-22,7,18);r(stal,-8,-21,5,16);r(0xa6c2c6,-7,-21,1,15);r(cien,-4,-20,1,14)
    r(tusz,-5,-18,11,5);r(tusz,2,-17,5,6);r(stal,-5,-17,10,3);r(0x9cbbc4,-4,-17,9,1)
    for(const yy of [-21,-13,-7]){
      r(tusz,-10,yy,9,4);r(miedz,-9,yy+1,7,2);r(zloto,-8,yy+1,5,1);r(blask,-7,yy+1,1,1)
    }
    r(tusz,-7,-25,3,4);r(tusz,-13,-26,13,3);r(miedz,-12,-25,11,1)
    r(blask,-6,-25,1,1);r(miedz,3,-15,3,4);r(zloto,2,-13,5,1)
    r(0x4ab7df,4,-11,2,6);r(0xd2fcff,4,-10,1,4);r(0xc3f0ff,2,-6,6,1)
    if(wybor==='piec'){
      r(tusz,-13,-6,10,8);r(miedz,-12,-5,8,6);r(0xf99327,-10,-4,4,3)
      for(const j of [-3,0]){r(tusz,4,j,10,3);r(miedz,5,j+1,7,1);r(blask,11,j+1,2,1)}
    }
  }
  if(wybor==='klan'&&id!=='1A'){
    r(tusz,7,-10,5,9);r(blask,9,-10,1,4);r(0xbe2435,7,-6,5,4);r(0xffcb70,9,-5,1,2)
  }
  return ()=>{
    for(const d of para){sc.tweens.killTweensOf(d);d.destroy()}
    g.destroy()
  }
}
