import {courtyard} from './dziedziniec.mjs'
import {read,ports,world,itinerary,mountable} from './transport.mjs'
export {ports,world}
export const generated=new Map(world.map(p=>['/'+p.path,p]))
const rad=Math.PI/180
export function landing(id){
 const p=ports.get(id),{lat,lon}=p.doors[0],{origin:o}=p.virtual?courtyard(p):read('public/'+p.path)
 const s=1.92
 return {m:p.map,s,x:(lon-o.lon)*111412.84*Math.cos(o.lat0*rad)*s,y:(o.lat-lat)*(111132.954-559.822*Math.cos(2*o.lat0*rad))*s}
}

// Keep the original route first for saves and pilots. Index each undirected plan once at startup.
export const routes=[...read('src/porty/szlaki.json'),...read('src/porty/szlaki-siec.json')].flatMap(spec=>{
 const r=itinerary(spec)
 if(!mountable(r))throw Error('Nieprawidłowy szlak '+r.from+' → '+r.to)
 return [r,{...r,from:r.to,to:r.from,legs:r.legs.toReversed().map(l=>({...l,to:l.from,from:l.to}))}]
})
const byOrigin=Map.groupBy(routes,r=>r.from)
export const pathsFrom=id=>byOrigin.get(id)??[]
export const pathBetween=(a,b)=>pathsFrom(a).find(r=>r.to===b)
