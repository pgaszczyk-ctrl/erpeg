// Run from the repository root with a local OSM extract and the corresponding
// compact, single-file CityMap. A dry run never changes the catalogue.
import {readFileSync,writeFileSync} from 'node:fs'
import {CityMap} from '../../src/map/CityMap.ts'
import {katalog} from '../../src/porty/swiat.ts'
import {extract,plan} from './plan.mjs'

const [, , source,path,flag]=process.argv
if (!source || !/^lotniska\/[\w-]+\.json$/.test(path) || flag && flag!=='--zapisz')
  throw Error('node scripts/lotniska/generuj.mjs źródło.geojsonseq.gz lotniska/port-XYZ.json [--zapisz]')
const read=file=>JSON.parse(readFileSync(file))
const write=(file,value,indent)=>writeFileSync(file,JSON.stringify(value,null,indent)+'\n')
const catalog='src/porty/porty.json', nodes='src/porty/wezly.json', index='src/map/lotniska/index.json'
const existing=read(catalog), rows=read(nodes), plans=read(index)
const all=[...existing,...katalog(rows)]
const raw=read('public/'+path)
if (!raw.bounds || raw.tiles || !raw.lines?.length) throw Error('Potrzebna jest pełna mapa z drogami')
const city=new CityMap(raw,'plan')
const features=extract(source)
const ids=new Set(features.filter(f=>f.properties.aeroway==='aerodrome').map(f=>f.properties.icao))
const results=all.filter(p=>ids.has(p.ident)).map(p=>({p,result:plan(features,p.ident,city)})).filter(a=>a.result)
if (results.length!==1) throw Error('Wymagany jest jeden sprawdzony port na wycinek. Nie zmieniono rejestru.')
const [{p,result}]=results
const previous=existing.find(q=>q.id===p.id)
if (previous && !previous.annex && previous.path!==path) throw Error('Zmiana układu współrzędnych wymaga migracji zapisów.')
const before=previous && !previous.annex && plans.find(([w,s,e,n])=>previous.doors.some(({lon,lat})=>lon>=w&&lon<=e&&lat>=s&&lat<=n))
const url=before?.[4]??'lotniska/kopalnia-'+p.ident+'.json'
if (url===path || existing.some(q=>q.id!==p.id && q.path===path))
  throw Error('Każda mapa i każdy plan muszą mieć odrębną ścieżkę.')
const {virtual,annex,...base}=p
const entry={...base,map:virtual||annex?'lot-'+p.ident:p.map,path,bounds:raw.bounds,doors:result.doors,geometry:2}
console.log(p.ident,'wyrobiska',result.plan.zones.length,'schody',entry.doors)
if (flag==='--zapisz') {
  if (previous) existing[existing.indexOf(previous)]=entry
  else existing.push(entry)
  if (before) plans.splice(plans.indexOf(before),1)
  plans.push([...result.limits,url])
  write('public/'+url,result.plan)
  write(index,plans.sort((a,b)=>a[4].localeCompare(b[4])),2)
  write(catalog,existing,2)
  if (virtual) write(nodes,rows.filter(([ident])=>ident!==p.ident))
}
