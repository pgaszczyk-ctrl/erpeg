import {CityMap,PX_PER_M as M} from '../../map/CityMap'
import {Crossings} from '../../map/poziomy'
import {Terrain} from '../../map/terrain'
import {planPosterunku} from '../../nabor/miejsca'
import {planLokalny,type PunktKampanii,type OpcjeLokalne} from '../lokalna'
import {teren,okregi} from '../lokalna/teren'
import {drogi,dlugosc,type XY} from '../lokalna/droga'
import type {Etap,Miejsce} from '../stan'

export interface Wejscie {
 mapa:ReturnType<CityMap['wycinekDrog']>
 od:XY
 szukaj:boolean
 dalej?:Miejsce
 wyprawa?:Miejsce
 opcje:Pick<OpcjeLokalne,'kmh'|'cywile'|'interakcje'|'luskaOdebrana'|'staraLuska'>
}
type Geo={lat:number;lon:number}
export type Trasy=Partial<Record<Etap,Geo[]>>
export type Odcinek={miejsca:Plan['miejsca'];drogi:Trasy}
export interface Plan {
 pary?:Record<string,Odcinek>
 miejsca:Partial<Record<Etap,Miejsce>>
 drogi:Trasy
 powroty:Partial<Record<'2B'|'2C',Geo[]>>
}
/** Rebuild the map snapshot in the worker, including bridges and terrain. */
export function mapaGry(mapa:Wejscie['mapa']){
 const c=CityMap.zWycinka(mapa)
 if(mapa.przejscia)c.crossings=Crossings.zWycinka(M,mapa.przejscia)
 if(mapa.wysokosci)c.terrain=Terrain.zWycinka((x,y)=>c.toLatLon(x,y),M,mapa.wysokosci)
 return c
}

function odcinek(c:CityMap,punkty:PunktKampanii[]):Odcinek{
 const a:Odcinek={miejsca:{},drogi:{}}
 for(const q of punkty){
   const {lat,lon,warstwa,wariant}=q,id=q.id as Etap
   a.miejsca[id]={lat,lon,warstwa,wariant}
   if(q.droga.length>1)a.drogi[id]=q.droga.map(p=>c.toLatLon(p.x,p.y))
 }
 return a
}
export function przygotuj({mapa,od,szukaj,opcje,dalej}:Wejscie):Plan|null {
 const c=mapaGry(mapa)
 if(dalej){
   const piec={...c.fromLatLon(dalej.lat,dalej.lon),wariant:dalej.wariant}
   const plan=planLokalny(c,od,{...opcje,piec,wszystkiePary:true,zasiegM:10})
   if(plan.stan!=='gotowy')return null
   const koszt=(v:PunktKampanii[])=>v.reduce((m,p)=>m+dlugosc(p.droga),0)
   const pary=Object.fromEntries(Object.entries(plan.pary).sort((a,b)=>koszt(a[1])-koszt(b[1])).map(([k,v])=>[k,odcinek(c,v)]))
   const stale=odcinek(c,plan.punkty.filter(p=>p.id>='4A'&&(p.id<='5A'||p.id>='7A')))
   // The final walk starts at the pump, not at the bakery.
   const odPompy=plan.punkty.find(p=>p.id==='7A')!,jablko=plan.punkty.find(p=>p.id==='8E')!
   const t=drogi(c)(odPompy,jablko,2600)
   if(t)stale.drogi['8E']=t.map(p=>c.toLatLon(p.x,p.y))
   return {...stale,pary,powroty:{}}
 }
 const pierwotny=szukaj?planPosterunku(c,od).urzednik:od
 const wolne=teren(c)
 const dojscie=drogi(c)
 const p=!wolne(pierwotny,0)?pierwotny:Array.from(okregi(pierwotny,3,65,4))
    .sort((a,b)=>Math.hypot(a.x-od.x,a.y-od.y)-Math.hypot(b.x-od.x,b.y-od.y))
    .find(q=>!wolne(q,1)&&dojscie(od,q,2000))
 if(!p)return null
 const plan=planLokalny(c,p,{...opcje,tylkoPiec:true})
 if(plan.stan!=='gotowy')return null
 const wynik:Plan={miejsca:{},drogi:{},powroty:{}}
 const geo=({x,y}:XY)=>c.toLatLon(x,y)
 for(const q of plan.punkty){
   if(+q.id[0]>3)continue
   const id=q.id as Etap
   const {lat,lon,warstwa,wariant}=q
   wynik.miejsca[id]={lat,lon,warstwa,wariant}
   if(q.droga.length>1)wynik.drogi[id]=q.droga.map(geo)
 }
 const piec=plan.punkty.find(q=>q.id==='1B')!
 for(const id of ['2B','2C'] as const){
   const cel=plan.punkty.find(q=>q.id===id)!
   const t=dojscie(cel,piec,1500)??dojscie(piec,cel,1500)?.reverse()
   if(t)wynik.powroty[id]=t.map(geo)
 }
 return wynik
}
