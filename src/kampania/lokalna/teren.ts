import { type CityMap, PX_PER_M as M, distToPolyline, pointInRings, ROAD_KINDS } from '../../map/CityMap'
import { punktPamieci } from '../../content/miejscaPamieci'
import { placWolny, wolne } from '../../nabor/miejsca'
import { type XY, odl } from './droga'

export function box(p:XY,r:number) {
  return {x0:p.x-r*M,y0:p.y-r*M,x1:p.x+r*M,y1:p.y+r*M}
}
const WYKLUCZONE=new Set(['military','restricted','hospital','school','church','place_of_worship','memorial','prison','private','no'])
const POJAZDY=new Set(['major','medium','minor','service','tram','rail'])
export function teren(c:CityMap, dodatkowy?:(p:XY)=>boolean){
  const zakazane=c.places.filter(p=>WYKLUCZONE.has(p.kind))
  return (p:XY,r:number)=>{
    const {x,y}=p
    if(!c.ready(box(p,r)))return 'brak_sektora'
    if(!wolne(c,x,y)||c.waterDepth(x,y)||c.atFall(x,y))return 'kolizja'
    if(punktPamieci(c,x,y)||dodatkowy?.(p)||zakazane.some(a=>odl(a.door,p)<r+15))return 'strefa'
    if(c.crossings?.at(1,x,y)||c.crossings?.at(-1,x,y))return 'przejscie'
    const {buildings,lines,areas}=c.query(box(p,r+22))
    const brzeg=(rings:number[][])=>rings.some(ring=>distToPolyline(ring,x,y)<M*(r+3))
    for(const a of areas)if(WYKLUCZONE.has(a.kind)&&(pointInRings(a.rings,x,y)||brzeg(a.rings)))return 'strefa'
    for(const b of buildings){
      const tag=b.architecture?.tags
      if(tag&&[tag.building,tag.amenity,tag.landuse,tag.access,tag.historic].some(t=>WYKLUCZONE.has(t))
         && (pointInRings(b.rings,x,y)||brzeg(b.rings)))return 'strefa'
    }
    for(const l of lines)if(POJAZDY.has(l.kind)&&distToPolyline(l.pts,x,y)<l.width/2+(r+0.5)*M)return 'ruch'
    if(r>0&&!placWolny(c,p,r*M))return 'brak_miejsca'
    return null
  }
}

/** Distance to road edge and terrain features, not distances to centroids. */
export function sasiedztwo(c:CityMap,p:XY){
  const {x,y}=p,{areas,lines}=c.query(box(p,64))
  let sad=Infinity,droga=Infinity,brzeg=Infinity,rzeka=Infinity
  for(const a of areas)if(a.orchard||a.kind==='water'){
    const d=pointInRings(a.rings,x,y)?0:Math.min(...a.rings.map(r=>distToPolyline(r,x,y)/M))
    if(a.orchard)sad=Math.min(sad,d)
    else brzeg=Math.min(brzeg,d)
  }
  for(const l of lines){
    const d=(distToPolyline(l.pts,x,y)-l.width/2)/M
    if(!l.elevated&&!l.bridge&&ROAD_KINDS.has(l.kind))droga=Math.min(droga,d)
    if(l.kind==='river'||l.kind==='stream')rzeka=Math.min(rzeka,d)
  }
  return {sad,droga,brzeg:Number.isFinite(brzeg)?brzeg:rzeka,rzeka}
}

export function* okregi(p:XY,min:number,max:number,krok=24):Generator<XY>{
  // Alternate shorter and longer radii, favouring the middle of the interval.
  const n=Math.max(1,Math.floor((max-min)/krok))
  for(let i=0;i<n;i++){
    const r=(max+min)/2+(i%2?-1:1)*Math.ceil(i/2)*krok
    const liczba=Math.max(16,Math.ceil(2*Math.PI*r/krok))
    for(let j=0;j<liczba;j++){
      const a=i*0.8+j*2*Math.PI/liczba
      yield {x:p.x+r*M*Math.cos(a),y:p.y+r*M*Math.sin(a)}
    }
  }
}

export function* uslugi(c:CityMap,p:XY,rodzaje:string[]){
  const lista=c.places.filter(a=>rodzaje.includes(a.kind)).sort((a,b)=>
    rodzaje.indexOf(a.kind)-rodzaje.indexOf(b.kind)||odl(p,a.door)-odl(p,b.door)||a.door.x-b.door.x||a.door.y-b.door.y)
  for(const a of lista) {
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4
      yield {x:a.door.x+Math.cos(t)*3.5*M,y:a.door.y+Math.sin(t)*3.5*M,typ:a.kind}
    }
  }
}
