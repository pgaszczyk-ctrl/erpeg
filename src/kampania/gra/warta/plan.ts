import {type CityMap} from '../../../map/CityMap'
import {drogi,odl,dlugosc,type XY} from '../../lokalna/droga'
import {box,teren,sasiedztwo,uslugi,okregi} from '../../lokalna/teren'
import {minimumMarszu} from '../../lokalna'
import type {StanKampanii} from '../../stan'

export type Geo={lat:number;lon:number}
export type Miasto=Geo&{nazwa:string}
export type Gildia='mapy'|'tryby'|'poczta'
export type PlanWarty={
 baza:Geo;trop:Geo;gniazdo:Geo
 trasy:Partial<Record<'trop'|'gniazdo'|'meldunek',Geo[]>>
 miasto?:Miasto
}
export type Warta={
 gildia:Gildia
 etap:'wyjazd'|'trop'|'gniazdo'|'meldunek'|'koniec'
 plan:PlanWarty
 dowod?:'wlasny'|'teren'
 raport?:'jawny'|'tajny'
 czlonek?:boolean
}
export function km(a:Geo,b:Geo){
 const rad=Math.PI/180
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)))
}

// One hour by coach at most. Keep a margin for the landing.
export const MAX_KM=80
export function celMiasta(dom:Geo,list:[string,number,number,number][],regiony:{bbox?:number[]}[],koniec:Geo){
 const cities=list.flatMap(([n,lat,lon,pop])=>{
   const m={nazwa:n.split('|')[0],lat,lon}
   const d=km(dom,m)
   if(!m.nazwa||!Number.isFinite(d)||Math.abs(lat)>85||Math.abs(lon)>180||d<31||d>MAX_KM||km(koniec,m)<31||pop<10000)return []
   return [{...m,d}]
 }).sort((a,b)=>a.d-b.d||a.lat-b.lat||a.lon-b.lon)
 // Prefer a locally available extract within a reasonable detour.
 const near=cities.find(p=>p.d<=60&&regiony.some(({bbox:b})=>b&&p.lon>=b[0]&&p.lat>=b[1]&&p.lon<=b[2]&&p.lat<=b[3]))
 return near??cities[0]
}

export function rozstaw(c:CityMap,od:XY,dom:boolean,gildia:Gildia,kmh:number):PlanWarty|null{
 const test=teren(c), droga=drogi(c),geo=(p:XY)=>c.toLatLon(p.x,p.y)
 const min=minimumMarszu(Math.max(60,kmh))+15
 if(!dom&&!c.query(box(od,600)).lines.length)return null
 function* bazy(){
   if(dom){yield od;return}
   yield* uslugi(c,od,['police','office','station'])
   yield* okregi(od,25,240,23)
 }
 let baza:XY|undefined
 for(const p of bazy()){
   if(odl(p,od)>350||test(p,1))continue
   if(!dom&&sasiedztwo(c,p).droga>45)continue
   baza=p;break
 }
 if(!baza)return null
 const b=baza
 const typy=gildia==='mapy'?['library','office']:gildia==='tryby'?['workshop','shop']:['station','merchant','port']
 function* miejsca(){
   yield* uslugi(c,b,typy)
   yield* okregi(b,min,min+230,32)
 }
 const mozliwe:{p:XY;woda:number;droga:number;usluga:boolean}[]=[]
 for(const p of miejsca()){
   const d=odl(b,p)
   if(d<min||d>min+260||test(p,1))continue
   const s=sasiedztwo(c,p)
   mozliwe.push({p,woda:Math.min(s.brzeg,s.rzeka),droga:s.droga,usluga:'typ' in p})
   if(mozliwe.length===85)break
 }
 const slady=[...mozliwe].sort((a,b)=>Number(b.usluga)-Number(a.usluga)||a.droga-b.droga)
 const woda=[...mozliwe].sort((a,b)=>a.woda-b.woda)
 let proby=0
 for(const {p:t} of slady.slice(0,9)){
   const a=droga(b,t,1250)
   if(!a||dlugosc(a)>1150)continue
   for(const {p:g} of woda){
     if(odl(g,t)<min||odl(g,t)>870)continue
     if(++proby>22)return null
     const z=droga(t,g,1350),r=z&&droga(g,b,1250)
     if(!z||!r||dlugosc(z)>1300||dlugosc(r)>1150)continue
     return {baza:geo(b),trop:geo(t),gniazdo:geo(g),trasy:{trop:a.map(geo),gniazdo:z.map(geo),meldunek:r.map(geo)}}
   }
 }
 return null
}

// On small islands reuse the already visited bakery and the old lead.
// No new target may be invented outside a loaded map.
export function zapasowy(s:StanKampanii,kmh:number):PlanWarty{
 const geo=({lat,lon}:Geo)=>({lat,lon})
 const m=s.miejsca,baza=geo(m['1A']!),trop=geo(m['1B']!)
 const min=minimumMarszu(Math.max(60,kmh))+12
 const gniazdo=[m['1D'],m['2B'],m['2C'],m['4A'],m['5E']].find(p=>p&&
   km(p,baza)*1000>=min&&km(p,trop)*1000>=min&&km(p,baza)<1.4)??baza
 return {baza,trop:km(baza,trop)*1000>=min?trop:baza,gniazdo:geo(gniazdo),trasy:{}}
}
