import {indeks} from '../map/lotniska/okolica'
import data from './porty.json'
import rows from './wezly.json'
import {katalog,type Port} from './swiat'
export type {Port}
const enabled=import.meta.env.VITE_PORTY!=='0'
// Only verified surface extracts own geography. A fixed annex and a generated
// courtyard are both indoor fallback maps, even if they have lat/lon origins.
export const porty:Port[]=enabled?data.filter(p=>!p.annex):[]
export const stacje=new Map(porty.map(p=>[p.id,p]))
// Keep return maps readable after sales are suspended. Virtual halls never replace geography.
if(enabled){
 for(const p of data)if(p.annex)stacje.set(p.id,{...p,virtual:true})
 for(const p of katalog(rows))stacje.set(p.id,p)
}
export const mapyPortow=new Map([...stacje.values()].map(p=>[p.map,p]))

export const portyW = indeks(porty,p=>p.bounds)
