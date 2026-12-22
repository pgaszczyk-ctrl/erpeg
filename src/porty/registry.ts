import {indeks} from '../map/lotniska/okolica'
import data from './porty.json'
import {type Port} from './swiat'
export type {Port}
const enabled=import.meta.env.VITE_PORTY!=='0'
// Only verified surface extracts own geography. A fixed annex and a generated
// courtyard are both indoor fallback maps, even if they have lat/lon origins.
export const porty:Port[]=enabled?data.filter(p=>!p.annex):[]
export const stacje=new Map(porty.map(p=>[p.id,p]))
export const mapyPortow=new Map([...stacje.values()].map(p=>[p.map,p]))

export const portyW = indeks(porty,p=>p.bounds)
