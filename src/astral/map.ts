import {PX_PER_M as M} from '../map/CityMap';
import {mapaZPlanu,idLochu,nazwyLochow,type PlanLochu} from '../loch/mapa';
import {plan,biomes,ORIGIN_X,WIDTH_M,type Point} from './cave';
import {tx} from '../i18n';
export const world=(p:Point)=>({x:(p.x+ORIGIN_X)*M,y:(p.y+150)*M});
export const meters=(p:Point)=>({x:p.x/M-ORIGIN_X,y:p.y/M-150});
export function crystalMap(seed:number){
  // Separate projection for D03. Never use these coordinates for a surface save.
  const l={rodzaj:'jaskinia' as const,seed,lat:0,lon:0},id=idLochu(l);
  const cave=plan(seed),w=WIDTH_M/5,h=60,T=5*M,hidden={x:-100,y:-100};
  const p:PlanLochu={astral:true,...l,w,h,T,siatka:new Uint8Array(w*h),komnaty:[],schody:hidden,
    start:{x:30,y:30},skrzynia:hidden,poziom:1,normalne:1,ukryty:false,ukrytyPoziom:false,
    maSkrzynie:false,zejscie:null,ukryte:null,sciany:[],pochodnie:[],ozdoby:[],skala:'zwykly',zyly:[]};
  const blocked=(x:number,y:number)=>cave.depth(x/M-ORIGIN_X,y/M-150)<1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)p.siatka[y*w+x]=+!blocked((x+.5)*T,(y+.5)*T);
  const city=mapaZPlanu(p,l,id,true);
  city.przeszkoda=blocked;
  const b=biomes[seed%4];nazwyLochow.set(id,tx(b[0],b[1]));
  return city;
}
