// Inputs shared by the offline planner and the server. No prices or times from a client.
import {readFileSync} from 'node:fs'
import {katalog} from '../../src/porty/swiat.ts'
import {DUZE_MIASTA,POCIAG,WOZNICA} from '../../src/content/pociagi.ts'
import {PROM} from '../../src/content/porty.ts'

export const read=file=>JSON.parse(readFileSync(file))
export const ports=new Map(read('src/porty/porty.json').map(p=>[p.id,p]))
export const world=katalog(read('src/porty/wezly.json'))
for(const p of world)ports.set(p.id,p)
export const terminals=new Map([...ports.values()].map(p=>[p.id,{id:p.id,name:p.name,...p.doors[0]}]))

const {porty,linie}=read('public/porty.json')
export const piers=new Map(porty.map(([id,name,lat,lon])=>[id,{id,name,lat,lon}]))
export const ferries=new Map()
for(const [a,b,km] of linie){
 const key=a<b?a+'/'+b:b+'/'+a
 if(!ferries.has(key)||ferries.get(key).km>km)ferries.set(key,{a,b,km})
}

// Same intercity destinations as coachOffers (src/travel.ts).
const {lublin:regional}=read('data/towns.json')
const hub=regional.find(s=>/główny/i.test(s.name))??regional[0]
export const stations=new Map(DUZE_MIASTA.map(({nazwa:name,lat,lon})=>[name,{name,lat,lon}]))
if(hub)stations.set(hub.name,hub)
const rad=Math.PI/180
export function distance(a,b){
 return Math.ceil(12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((a.lat-b.lat)*rad/2)**2+
  Math.cos(rad*a.lat)*Math.cos(rad*b.lat)*Math.sin((a.lon-b.lon)*rad/2)**2))))
}
function leg(a,b,mode,km=distance(a,b)){
 const statek=mode==='ferry',train=mode==='train'
 const rule=statek?PROM:train?POCIAG:WOZNICA
 const round=statek?PROM.zaokraglenie:WOZNICA.zaokraglenie
 if(!(km>0)||!Number.isFinite(km))throw Error('Nieprawidłowa długość odcinka.')
 return {from:a.name,to:b.name,km,statek,train,price:Math.ceil((rule.oplata+km*rule.zaKm)/round)*round,
  duration:Math.round(3600000*km/rule.kmh)}
}
export function itinerary({from,to,rail,pier,landing,island=false}){
 const a=terminals.get(from),d=terminals.get(to)
 const legs=[]
 let here=a
 if(rail){
  for(const [i,name] of rail.entries()){
   const station={...stations.get(name),name:'Dworzec · '+name}
   legs.push(leg(here,station,i?'train':'coach'))
   here=station
  }
 }
 if(pier!=null){
  const line=ferries.get(pier<landing?pier+'/'+landing:landing+'/'+pier)
  if(!line)throw Error('Brak linii promowej. Odśwież szlaki.')
  const b=piers.get(pier),c=piers.get(landing)
  const quay=(p,near)=>p.name===near.name?{...p,name:'Przystań · '+p.name}:p
  const start=quay(b,here),end=quay(c,d)
  legs.push(leg(here,start,'coach'),leg(start,end,'ferry',line.km))
  here=end
 }
 legs.push(leg(here,d,'coach'))
 const km=distance(a,d),price=legs.reduce((s,l)=>s+l.price,0)
 return {from,to,km,island,legs,price}
}
export const mountable=path=>path.km>400||path.island&&path.legs.some(l=>l.statek)
