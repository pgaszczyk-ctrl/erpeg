// Run from the repository root with Node 24. No network or DB credentials needed.
import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ports,routes} from './routes.mjs'
import {courtyard} from './dziedziniec.mjs'
import {CityMap,PX_PER_M} from '../../src/map/CityMap.ts'

export function price(cost,seconds){
 if(!Number.isSafeInteger(cost)||cost<1||!Number.isSafeInteger(seconds)||seconds<1)throw Error('Brak taryfy')
 const fare=100*Math.ceil(Math.max(8000,2*cost+seconds*600/3600)/100)
 return {fare,fee:10*Math.ceil(fare*15/1000)}
}
export const plans=routes.map(r=>{
 const seconds=Math.ceil(r.legs.reduce((s,l)=>s+l.duration,0)/1000)
 const legs=r.legs.map(l=>[l.train?'Pociąg':l.statek?'Prom':'Dyliżans',l.to,l.price])
 return {a:r.from,b:r.to,cost:r.price,seconds,legs,...price(r.price,seconds)}
})
export function locations(all=false){
 const maps=['lublin',...readdirSync('public/map/towns').filter(f=>f.endsWith('.json')).map(f=>'towns/'+f.slice(0,-5))]
 const extra=new Map()
 for(const path of maps){
  const map=JSON.parse(readFileSync('public/map/'+path+'.json'))
  for(const p of ports.values()){
   if(p.virtual||p.annex)continue
   const b=map.bounds
   for(const g of p.doors){
    if(g.lat<b.minLat||g.lat>b.maxLat||g.lon<b.minLon||g.lon>b.maxLon)continue
    const m=path.split('/').pop(),c=new CityMap(map,m)
    if(!c.hasLatLon(g.lat,g.lon))continue
    const raw=c.fromLatLon(g.lat,g.lon),pt=c.isFree(raw.x,raw.y,4,4)?raw:c.freeNear(raw.x,raw.y)
    if(Math.hypot(pt.x-raw.x,pt.y-raw.y)>16*PX_PER_M)continue
    extra.set(p.id,[...(extra.get(p.id)??[]),{m,x:Math.round(pt.x),y:Math.round(pt.y)}])
   }
  }
 }
 const served=new Set(plans.map(r=>r.a))
 return [...ports.values()].filter(p=>all||served.has(p.id)||!p.virtual&&!p.annex).map(p=>{
  const city=new CityMap(p.virtual?courtyard(p):JSON.parse(readFileSync('public/'+p.path)),p.map)
  const doors=p.doors.map(g=>{
   const a=city.fromLatLon(g.lat,g.lon)
   const {x,y}=city.isFree(a.x,a.y,4,4)?a:city.freeNear(a.x,a.y)
   const q={x:Math.round(x),y:Math.round(y)}
   if(!city.isFree(q.x,q.y,4,4)||city.waterDepth(q.x,q.y)>0||Math.hypot(x-a.x,y-a.y)>16*PX_PER_M)throw Error('Brak wejścia '+p.id)
   return q
  })
  return {id:p.id,m:p.map,lat:p.doors[0].lat,lon:p.doors[0].lon,doors:doors.concat(extra.get(p.id)??[]),annex:!!(p.annex||p.virtual)}
 })
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 console.log('begin;')
 for(const [table,rows] of [['station',locations(process.argv.includes('--all'))],['route',plans.map(({a,b,cost,seconds,legs})=>({a,b,cost,seconds,legs}))]]){
  for(let i=0;i<rows.length;i+=100){
   const data=JSON.stringify(rows.slice(i,i+100)).replaceAll("'","''")
   const update=Object.keys(rows[0]).map(k=>k+'=excluded.'+k).join(',')
   console.log("insert into exp1129.port_v1_"+table+" select * from jsonb_populate_recordset(null::exp1129.port_v1_"+table+",'"+data+"') on conflict on constraint port_v1_"+table+"_pkey do update set "+update+";")
  }
 }
 console.log('commit;')
}
