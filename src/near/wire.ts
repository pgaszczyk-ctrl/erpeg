import type { Nearby } from './types'
// The first sighting and any outfit change carry the full profile. Most updates
// are Motion packets. Keep the attack history only when there is an attack.
type Motion=[string, number, number, number, number, number, number, number]
export function pack(p:Nearby):Motion|Nearby{
  const a=p.pose
  if(p.name || a.attack || a.attacks || 'activity' in a && a.activity)return p
  const bits=Number(a.walking)+2*Number(p.party)+4*Number(p.voice)+8*Number(p.canVoice===true)
  return [p.id,Math.round(a.lat*1e7),Math.round(a.lon*1e7),Math.round(a.angle*1e4),a.level,a.lift,bits,Math.ceil(p.distance*100)/100]
}
export function unpack(p:Nearby|Motion,known:Map<string,Nearby>):Nearby{
  if(!Array.isArray(p))return {...known.get(p.id),...p}
  const [id,lat,lon,angle,level,lift,bits,distance]=p
  return {...known.get(id)!,id,distance,voice:!!(bits&4),party:!!(bits&2),canVoice:!!(bits&8),
    pose:{lat:lat/1e7,lon:lon/1e7,angle:angle/1e4,level,lift,walking:!!(bits&1)}}
}

// A delta is relative to the preceding motion in the same reliable session.
export function motionDecoder(){
  const prev=new Map<string,Motion>()
  return (p:Nearby|Motion|[string,number,number,number])=>{
    if(!Array.isArray(p)){prev.delete(p.id);return p}
    if(p.length===4){
      const older=prev.get(p[0])
      if(!older)throw Error('Missing motion keyframe')
      p=[p[0],older[1]+p[1],older[2]+p[2],older[3],older[4],older[5],older[6],p[3]]
    }
    prev.set(p[0],p)
    return p
  }
}
