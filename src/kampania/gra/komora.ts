import {scianyPlanu,type PlanLochu} from '../../loch/plan'
import {LOCH} from '../../content/lochy'

export type Sala='piec'|'sklad'|'kotly'
export const pole=(x:number,y:number)=>({x:(x+.5)*LOCH.kratka,y:(y+.5)*LOCH.kratka})
export const stacje={
 stol:pole(10,11),korba:pole(15,9),obejscie:pole(21,4),plaszcz:pole(27,11),sklad:pole(15,11),
 wyplyw:pole(24,11)
}
/** The common interior is independent of surface geography. There is a second, northern steam pipe. */
export function komora(seed:number,sala:Sala):PlanLochu {
 const piec=sala==='piec', kotly=sala==='kotly', w=piec||kotly?34:24,h=22,g=new Uint8Array(w*h)
 function podloga(x0:number,y0:number,x1:number,y1:number){
   for(let y=y0;y<=y1;y++)g.fill(1,y*w+x0,y*w+x1+1)
 }
 podloga(3,7,12,16)
 podloga(12,10,16,13)
 podloga(15,7,piec||kotly?30:20,16)
 if(kotly){
   // A protected siding. Keep the two connections clear even with a large cart.
   podloga(8,3,30,6);podloga(8,6,11,8);podloga(25,6,30,9)
   g.fill(0,7*w+15,7*w+25)
 }
 if(piec){
   podloga(14,3,27,5);podloga(14,5,16,8);podloga(25,5,27,8)
   g.fill(0,7*w+23,7*w+25)
 }
 const ozdoby:PlanLochu['ozdoby']=[]
 const add=(x:number,y:number,co:PlanLochu['ozdoby'][number]['co'])=>ozdoby.push({x,y,co,r:.35})
 add(5,8,'worki');add(8,15,'beczka');add(17,15,'skrzynka')
 if(piec){ add(10,10,'stol');add(19,8,'kociol');add(21,8,'rury');add(26,15,'zebatka');add(29,8,'regal');add(19,4,'krata') }
 else if(kotly){add(29,9,'kociol');add(16,3,'rury');add(20,3,'zebatka');add(14,5,'krata');add(24,12,'worki')}
 else {add(17,8,'worki');add(10,8,'skrzynka')}
 return {rodzaj:'podziemia',seed,sala,w,h,T:LOCH.kratka,siatka:g,komnaty:[],schody:{x:4,y:11},start:{x:7,y:11},
    skrzynia:{x:18,y:11},poziom:1,normalne:1,ukryty:false,ukrytyPoziom:false,maSkrzynie:false,
    zejscie:null,ukryte:null,sciany:scianyPlanu(g,w,h,4),pochodnie:[{x:6,y:6},{x:11,y:6},{x:18,y:6},
    ...piec||kotly?[{x:21,y:2},{x:28,y:6}]:[]],ozdoby,skala:'zwykly',zyly:[]}
}
