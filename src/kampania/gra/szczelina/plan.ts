import type {CityMap} from '../../../map/CityMap'
import {drogi,odl,dlugosc,type XY} from '../../lokalna/droga'
import {teren,okregi,sasiedztwo,uslugi} from '../../lokalna/teren'
import {minimumMarszu} from '../../lokalna'
import type {Geo} from '../warta/plan'
export type Route={A:Geo;B:Geo;D:Geo;toB:Geo[];toD:Geo[];compact:boolean}
export function route(city:CityMap,a:XY,kmh:number,known:XY[],people:XY[]):Route{
 const geo=(p:XY)=>city.toLatLon(p.x,p.y), A=geo(a)
 const min=minimumMarszu(kmh),blocked=teren(city,p=>people.some(q=>odl(p,q)<4))
 const path=drogi(city)
 const near:XY[]=[]
 const possible=[...known,...Array.from(uslugi(city,a,['office','workshop','merchant','library'])).slice(0,40)]
 for(const p of okregi(a,Math.max(300,min),Math.max(min+120,700),42)){
  if(possible.length>=300)break
  possible.push(p)
 }
 for(const p of possible){
  const n=odl(p,a)
  if(n<min||n>870||blocked(p,2))continue
  if(!known.includes(p)&&sasiedztwo(city,p).droga>50)continue
  near.push(p)
  if(near.length===60)break
 }
 const penalty=(p:XY)=>Math.abs(odl(p,a)-500)-(known.includes(p)?230:0)
 near.sort((p,q)=>penalty(p)-penalty(q))
 let attempts=0
 for(const b of near.slice(0,8)){
  const ab=path(a,b,900)
  if(!ab||dlugosc(ab)>900||dlugosc(ab)<min)continue
  const byDist=(p:XY)=>Math.abs(odl(p,b)-500)
  for(const d of [...near].sort((p,q)=>byDist(p)-byDist(q))){
   if(odl(b,d)<min||odl(b,d)>870)continue
   if(++attempts>22)break
   const bd=path(b,d,900)
   if(!bd||dlugosc(bd)>900||dlugosc(bd)<min||!path(d,a,900))continue
   return {A,B:geo(b),D:geo(d),toB:ab.map(geo),toD:bd.map(geo),compact:false}
  }
 }
 // Never move the player out of the known interaction area on a tiny map.
 return {A,B:A,D:A,toB:[],toD:[],compact:true}
}
