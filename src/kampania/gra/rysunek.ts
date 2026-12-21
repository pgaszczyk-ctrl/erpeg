import type Phaser from 'phaser'
import {TEX} from '../../art'
import {miniaturaNaZiemi} from '../../lup/lupFx'
import type {Etap} from '../stan'
import type {XY} from '../lokalna/droga'

// Two texture pixels per map unit. These never enter the pickup list.
type Pioro = CanvasRenderingContext2D
const tusz='#221923', braz='#794026', mosiadz='#c08035', blask='#ffda79', biel='#fff8ce'
function drobiazg(c:Pioro,id:Etap) {
 const r=(kolor:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=kolor;c.fillRect(x,y,w,h)}
 r('#160f1860',4,15,14,3);r('#160f1855',6,14,10,5)
 if(id==='6B'||id==='8E'){
   r(tusz,9,3,3,5);r('#96bc57',12,3,5,3);r('#567736',12,6,3,1)
   r(tusz,5,6,12,10);r(tusz,4,8,14,6);r(tusz,7,16,8,2)
   r('#a42a30',6,7,10,8);r('#df5032',5,9,11,4);r('#ff9163',7,8,4,4)
   r(biel,8,8,2,2);r('#6f272a',10,14,4,2)
 }else if(id==='5D'||id==='6E'||id==='4C'){
   r(tusz,5,3,12,15);r('#bf8b58',6,4,10,13);r('#f1db9f',7,5,9,11)
   r(biel,7,5,2,9);r(braz,8,7,6,1);r(braz,8,9,5,1)
   r(tusz,12,11,6,6);r(id==='6E'?'#32738d':'#ac3d29',13,12,4,4);r(blask,14,13,2,1)
 }else if(id==='8C'||id==='5C'||id==='2A'){
   r(tusz,5,5,12,12);r(tusz,8,3,6,3);r(braz,7,6,9,10);r(mosiadz,7,7,4,8)
   r(tusz,4,8,14,3);r(blask,5,9,12,1);r('#3d3842',9,12,5,4);r('#e57e41',10,14,3,1)
 }else if(id==='7D'){
   for(const x of [4,12]){
     r(tusz,x,6,6,11);r(braz,x+1,7,4,9);r(mosiadz,x+1,7,2,6)
     r('#95dbe3',x+1,13,4,3);r(biel,x+1,13,1,1)
   }
   r(tusz,10,8,2,5);r(blask,10,9,2,2)
 }else if(id==='3B'){
   // Capped frost vial with brass collar, facets and a highlight.
   r(tusz,8,2,6,9);r(tusz,6,8,10,9);r(tusz,5,10,12,5);r(tusz,8,16,6,2)
   r(braz,9,3,4,3);r(mosiadz,9,3,3,1);r(blask,8,5,6,1)
   r('#5996ab',9,6,4,4);r('#e4fff9',10,6,1,3)
   r('#357b9b',7,9,8,7);r('#64cde1',6,10,9,4);r('#affffe',7,10,7,1)
   r('#246297',8,14,6,2);r('#edffff',7,10,2,3);r('#c1f9ff',12,12,1,1)
 }else if(id==='1D'){
   for(let j=0;j<14;j++){
     const w=Math.min(6,2+j,14-j),x=12-Math.floor(j/4)-w
     r(tusz,x-1,3+j,w*2+2,1);if(j===0||j===13)continue
     r('#28615c',x,3+j,w*2,1);r('#50ac91',x,3+j,w,1)
     r(j<5?blask:'#8de1bf',x+w-1,3+j,1,1)
   }
   r(biel,8,6,3,1);r(biel,7,7,1,2)
 }else if(id==='3D'){
   for(let j=0;j<13;j++){
     const w=Math.min(8,3+Math.floor(j/2))
     r(tusz,10-w,j+4,2*w+2,1)
     if(j===0||j===12)continue
     r('#324166',11-w,j+4,w*2,1);r('#7584a0',11-w,j+4,2,1);r('#192543',10,j+4,2,1)
   }
   r(tusz,8,5,6,5);r(mosiadz,9,6,4,3);r(blask,9,6,3,1);r(biel,10,7,1,1)
 }else if(id==='2B'){
   r(tusz,6,8,10,10);r(tusz,5,10,12,6);r(tusz,7,4,8,5)
   r('#ae7849',7,9,8,7);r('#f1cf94',7,10,5,5);r('#f1cf94',8,5,6,2)
   r('#af3826',8,7,6,2);r('#e4562a',11,9,2,2)
 }else if(id==='2C'){
   r(tusz,2,11,18,4);r(tusz,5,9,12,5);r(tusz,9,6,4,4)
   r(braz,3,12,16,2);r(mosiadz,6,10,10,3);r(blask,4,12,10,1);r(biel,7,10,3,1)
 }else{
   // Brass valve and red handwheel.
   r(tusz,3,11,16,6);r(tusz,8,5,6,13);r(mosiadz,4,12,14,4);r(blask,4,12,14,1)
   for(const x of [4,15]){r(tusz,x,10,3,8);r(blask,x,11,2,5)}
   r(mosiadz,10,7,2,7);r(tusz,5,4,12,5);r('#a43623',6,5,10,3);r('#ff8451',7,5,7,1)
   r(blask,10,6,2,2)
 }
}

const aktorzy:Partial<Record<Etap,[string,string,string,boolean?]>>={
 '1A':['#884020','#ae572f','kucyk',true], '2D':['#41334e','#397777','kucyk',true],
 '4A':['#9c704b','#628248','krotkie'], '4B':['#69392a','#b46838','jez'],
 '5A':['#553b36','#405a82','bob',true], '5B':['#854026','#6e5347','krotkie'],
 '5E':['#603120','#495b82','krotkie'], '6A':['#884020','#ae572f','kucyk',true],
 '6C':['#854026','#6e5347','krotkie'], '6D':['#ad9c84','#49647f','kok',true],
 '6F':['#ad9c84','#49647f','kok',true], '7A':['#302735','#7b4734','afro'],
 '7B':['#683425','#426d69','krotkie'], '7C':['#69392a','#b46838','jez'],
 '8D':['#884020','#ae572f','kucyk',true],
}
export const osoba=(id:Etap)=>!!aktorzy[id]

/** Keep the interaction point at the object's feet. The code-drawn people share the city's renderer. */
export function pokaz(sc:Phaser.Scene,p:XY,id:Etap,wariant:string,tor?:number){
 const objects:Phaser.GameObjects.GameObject[]=[]
 const {x,y}=p
 const g=sc.add.graphics({x,y}).setDepth(y+.2)
 objects.push(g)
 const rect=(c:number,a:number,b:number,w:number,h:number)=>g.fillStyle(c).fillRect(a,b,w,h)
 const gold=0xf5c663,brass=0xb47636,dark=0x332332

 if(id==='8B'&&tor!==undefined){
   // The loaded cart draws up beside the current brake, away from the little lever.
   const przy=x-12,woz=sc.add.image(przy-(tor?64:0),y+5,TEX.cart).setScale(.7).setDepth(y-1)
   objects.push(woz)
   if(tor)sc.tweens.add({targets:woz,x:przy,duration:1900,ease:'Sine.easeInOut'})
 }
 const person=wariant==='eryk'?['#ebe3cd','#355263','zaczesane',false]:id==='4A'&&wariant==='targ'?['#884020','#658352','warkocz',true]:aktorzy[id]
 if(person){
   const [wlosy,mundur,fryz,kobieta]=person
   const sp=sc.add.sprite(x,y,TEX.hero,'down-0').setDepth(y)
   sp.setData('chibiLudz',{o:{styl:'A',plec:kobieta?'k':'m',kolory:{skora:'#efba88',wlosy,mundur,spodnie:'#3d2c37',czapka:'#ffe8ba'},fryz,podwiniete:1,pas:1},H:24})
   objects.push(sp)
   g.fillStyle(0x16141c,.28).fillEllipse(0,2,12,4)
 }else if(id==='8A'){
   objects.push(sc.add.image(x,y,TEX.cart).setScale(.8).setOrigin(.5,.85).setDepth(y))
 }else if(id==='1B'||id==='1C'||id==='3A'||(id==='1D'&&wariant==='wybor')){
   if(wariant==='woz')objects.push(sc.add.image(x,y+3,TEX.cart).setScale(.75).setOrigin(.5,.8).setDepth(y-1))
   rect(dark,-13,-18,26,20);rect(0x90412b,-12,-17,24,17)
   for(let j=0;j<4;j++)for(let i=0;i<3;i++)rect(0xb7663b,-12+i*8,-17+j*4,7,3)
   rect(dark,-7,-9,14,10);g.fillStyle(dark).fillCircle(0,-8,7)
   rect(0xd54720,-5,-5,10,4);rect(0xffcb55,-4,-4,8,2);rect(brass,-14,-19,28,2)
   rect(dark,6,-26,5,7);rect(gold,5,-27,7,2)
   if(id==='3A'){rect(dark,-8,0,16,6);for(let i=-6;i<8;i+=3)rect(brass,i,0,1,6)}
   if(id==='1C')for(let i=0;i<7;i++)rect(0xffefd0,13+i*3,2+(i%2)*2,2,1)
 }else{
   objects.push(miniaturaNaZiemi(sc,'piec-lup-'+id,x,y,c=>drobiazg(c,id)))
 }
 // The HUD already draws the single quest arrow and honours the journal toggle.
 return ()=>{for(const o of objects){if(id==='8B')sc.tweens.killTweensOf(o);o.destroy()}}
}
export function przelot(sc:Phaser.Scene,p:XY,cel:XY){
 const angle=Math.atan2(cel.y-p.y,cel.x-p.x),dx=Math.cos(angle)*360,dy=Math.sin(angle)*360
 const a=sc.add.image(p.x-dx,p.y-dy,TEX.dragonShadow,'f0').setRotation(angle).setAlpha(.63).setScale(5).setDepth(1250000)
 const flap=sc.time.addEvent({delay:210,loop:true,callback:()=>a.setFrame(a.frame.name==='f0'?'f1':'f0')})
 sc.tweens.add({targets:a,x:p.x+dx,y:p.y+dy,duration:2950,onComplete:()=>{flap.remove();a.destroy()}})
}
