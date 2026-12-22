import type {CityMap} from '../map/CityMap'
import type {Port} from './swiat'
type XY={x:number;y:number}
const dist=(a:XY,b:XY)=>Math.hypot(a.x-b.x,a.y-b.y)
function clear(c:CityMap,a:XY,b:XY,m:number){
 const n=Math.max(1,Math.ceil(dist(a,b)/m))
 for(let i=0;i<=n;i++){
  const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n
  if(!c.isFree(x,y,4,4)||c.waterDepth(x,y)>0)return false
 }
 return true
}
// roadPath also snaps both ends. Never count an unchecked off-road connector as a route.
export function pieszo(c:CityMap,a:XY,b:XY,m:number){
 if(dist(a,b)<=24*m&&clear(c,a,b,m))return dist(a,b)/m
 const path=c.roadPath(a,b)
 if(!path||path.length<6)return Infinity
 let total=0,prev=a
 for(let j=2;j<path.length;j+=2){
  const next={x:path[j],y:path[j+1]},d=dist(prev,next)
  if((j===2||j===path.length-2)&&d>65*m||!clear(c,prev,next,m))return Infinity
  total+=d;prev=next
 }
 return total/m
}
export function wezly(c:CityMap,point:XY,ports:Port[],m:number){
 const connected=ports.flatMap(p=>p.doors.map((g,i)=>{
  const raw=c.fromLatLon(g.lat,g.lon)
  if(dist(raw,point)>1500*m)return null
  const door=c.isFree(raw.x,raw.y,4,4)?raw:c.freeNear(raw.x,raw.y)
  const length=dist(raw,door)>16*m?Infinity:pieszo(c,point,door,m)
  return length<=1500?{p,i,length}:null
 })).filter(x=>x!=null).sort((a,b)=>a.length-b.length)
 const stop=c.places.filter(q=>['station','port','merchant'].includes(q.kind)&&dist(point,q.door)<450*m)
  .sort((a,b)=>dist(point,a.door)-dist(point,b.door)).slice(0,12)
  .map(q=>({door:q.door,length:pieszo(c,point,q.door,m)})).filter(a=>a.length<500).sort((a,b)=>a.length-b.length)[0]
 const street=c.freeNear(point.x,point.y)
 const safe=dist(point,street)<70*m&&clear(c,point,street,m)
 return {connected,stop:stop?.door??(safe?street:point)}
}
export function archiwum(c:CityMap,from:XY,m:number,kmh=50){
 const min=Math.max(280,20*kmh/3.6)
 const candidates=c.buildings.filter(b=>Math.hypot((b.x0+b.x1)/2-from.x,(b.y0+b.y1)/2-from.y)<700*m)
  .map(b=>c.entranceOf(b)).filter(p=>dist(from,p)>=min*m&&dist(from,p)<=650*m&&
    c.places.every(q=>dist(q.door,p)>20*m))
  .sort((a,b)=>dist(from,a)-dist(from,b))
 for(const door of candidates.slice(0,48)){
  const length=pieszo(c,from,door,m)
  if(length>=min&&length<=650)return {door,length}
 }
 return null
}
// Try distinct verified endpoints. If the selected pair fails, fall back to the remaining candidates.
export async function para<T>(options:Port[],verify:(port:Port)=>Promise<T>){
 const ready:{p:Port;result:T}[]=[]
 for(const p of options){
  if(ready.some(a=>a.p.id===p.id))continue
  try{ready.push({p,result:await verify(p)})}catch{continue}
  if(ready.length===2)return ready
 }
 return null
}

// This ranking is used only for the carrier's shuttle. Walkable ports use road distances above.
export function przewoznik(here:{lat:number;lon:number},ports:Iterable<Port>){
 const rad=Math.PI/180
 let best:Port|undefined,d=Infinity
 for(const port of ports){
  for(const g of port.doors){
   const a=Math.sin((here.lat-g.lat)*rad/2)**2+Math.cos(here.lat*rad)*Math.cos(g.lat*rad)*Math.sin((here.lon-g.lon)*rad/2)**2
   if(a<d){best=port;d=a}
  }
 }
 return best
}

// A point in the airline catalogue may be in the middle of a runway, offshore,
// or in an empty tile. Only a connected street can host the carrier's stop.
const streets = new Set(['pedestrian', 'path', 'minor', 'medium', 'service'])
export function przystanek(c: CityMap, center: XY, m: number, excluded: (p: XY) => boolean = () => false) {
  const r = 660 * m
  const streetsHere = c.query({x0:center.x-r,y0:center.y-r,x1:center.x+r,y1:center.y+r}).lines
  const seen = new Set<string>()
  const points: XY[] = []
  for (const l of streetsHere) {
    if (!streets.has(l.kind) || l.bridge || l.elevated) continue
    for (let i=0; i+1<l.pts.length; i+=2) {
      const p = {x:l.pts[i], y:l.pts[i+1]}
      if (dist(center,p)>r) continue
      const cell = Math.round(p.x/(12*m))+':'+Math.round(p.y/(12*m))
      if (seen.has(cell)) continue
      seen.add(cell)
      points.push(p)
    }
  }
  points.sort((a,b)=>dist(center,a)-dist(center,b)||a.x-b.x||a.y-b.y)
  const safe = (p: XY) => !excluded(p) && c.isFree(p.x,p.y,4,4) && !c.waterDepth(p.x,p.y)
  const candidates = points.filter(safe)
  // Limit path searches even in a dense city. Opposite directions are tried
  // separately so an inaccessible station doesn't shadow the neighbouring road.
  let attempts = 0
  for (const point of candidates) {
    if (dist(point,center)>480*m) break
    if (c.places.some(q=>dist(q.door,point)<20*m)) continue
    const directions = new Set<number>()
    for (const end of candidates) {
      const distance = dist(end,point)/m
      if (distance<120 || distance>240) continue
      const sector = Math.round(Math.atan2(end.y-point.y,end.x-point.x)*4/Math.PI)
      if (directions.has(sector)) continue
      directions.add(sector)
      if (++attempts>16) return null
      const length = pieszo(c,point,end,m)
      if (length>=120 && length<=370) return {point,end,length}
    }
  }
  return null
}

type Geo = {lat:number;lon:number}
type Surface = (lat:number,lon:number)=>Promise<CityMap>
/** Recheck geographical ownership after snapping, including on sector edges. */
export async function drogaZeStacji(p:Port, surface:Surface, m:number, excluded:(city:CityMap,point:XY)=>boolean) {
  if (!p.virtual) return null
  const get = ({lat,lon}:Geo)=>surface(lat,lon)
  const center=p.doors[0]
  const city=await get(center)
  if (city.id===p.map || city.loch) return null
  const raw=city.fromLatLon(center.lat,center.lon)
  await city.ensure(raw.x,raw.y,680*m)
  const stop=przystanek(city,raw,m,q=>excluded(city,q))
  if (!stop) return null
  const {point,end}=stop
  const door=city.toLatLon(point.x,point.y)
  if ((await get(door)).id!==city.id || (await get(city.toLatLon(end.x,end.y))).id!==city.id) return null
  await city.ensure(point.x,point.y,420*m)
  if (!city.isFree(point.x,point.y,4,4) || city.waterDepth(point.x,point.y) ||
      !city.heroFree(point.x,point.y+5,2,1.5)) return null
  return {city,point,door}
}
