// Inputs are complete GeoJSONSeq extracts, not point records or clipped vector tiles.
// All polygon operations use decimetres in a local metric projection. The resulting
// plan stays in metres so the renderer can project it onto any surface sector.
import C from 'clipper-lib'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {PX_PER_M as m} from '../../src/map/CityMap.ts'
import {MIEJSCA_PAMIECI} from '../../src/content/miejscaPamieci.ts'
import {pieszo} from '../../src/porty/dostep.ts'

export function extract(file) {
  return gunzipSync(readFileSync(file)).toString().split('\n')
    .map(line=>line.replace(/^\x1e/,'').trim()).filter(Boolean).map(line=>JSON.parse(line))
}

const polygons = g => g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:[]
const positive = (ring,outer=true) => C.Clipper.Orientation(ring)===outer?ring:ring.reverse()
const point = (x,y) => ({X:Math.round(x),Y:Math.round(y)})
const distance = (a,b) => Math.hypot(a.X-b.X,a.Y-b.Y)
const toMeters = p => [p.X/10 || 0,p.Y/10 || 0]
const between = (a,b,t) => point(a.X+(b.X-a.X)*t,a.Y+(b.Y-a.Y)*t)
const box = rings => C.Clipper.GetBounds(rings)

function offset(paths,metres,open=false) {
  const co = new C.ClipperOffset(2,2), out=[]
  co.AddPaths(paths,C.JoinType.jtRound,open?C.EndType.etOpenRound:C.EndType.etClosedPolygon)
  co.Execute(out,metres*10)
  return out
}
function trim(subject,exclude=[]) {
  const clip = new C.Clipper(), tree = new C.PolyTree()
  clip.AddPaths(subject,C.PolyType.ptSubject,true)
  clip.AddPaths(exclude,C.PolyType.ptClip,true)
  clip.Execute(C.ClipType.ctDifference,tree,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero)
  return C.JS.PolyTreeToExPolygons(tree).map(({outer,holes})=>[outer,...holes])
}
function contains(poly,p) {
  return C.Clipper.PointInPolygon(p,poly[0])===1 &&
    !poly.slice(1).some(ring=>C.Clipper.PointInPolygon(p,ring)!==0)
}
const area = poly => poly.reduce((sum,path)=>sum+C.Clipper.Area(path),0)/100
const flat = poly => poly.map(ring=>ring.flatMap(toMeters))
function terraces(poly) {
  const levels = []
  let current = [poly]
  while (current.length && levels.length<9) {
    levels.push(current.map(flat))
    current = trim(offset(current.flat(),-7)).filter(piece=>area(piece)>=250)
  }
  return levels
}

// In addition to the runway width, leave a margin around every part of the
// airfield infrastructure. Never use a building, water or fence as an approach.
function buffer(tag,isArea) {
  const air = tag.aeroway ?? tag['area:aeroway']
  const half = Math.max(0,parseFloat(tag.width)||0)/2
  if (air==='runway') return isArea?20:Math.max(half,30)+20
  if (air==='taxiway') return isArea?10:Math.max(half,14)+10
  if (air && air!=='aerodrome') return 9
  if (tag.building || tag['building:part'] || tag.railway || tag.power) return 7
  if (tag.waterway || tag.water || ['water','wetland','coastline'].includes(tag.natural)) return Math.max(7,half+5)
  if (tag.barrier || tag.amenity || tag.leisure || tag.historic || tag.military) return 6
  if (['military','cemetery','reservoir','residential','industrial'].includes(tag.landuse)) return 8
  if (tag.highway) return Math.max(half+4, /motorway|trunk|primary|secondary/.test(tag.highway)?12:7)
  return 0
}

export function plan(features,ident,city) {
  const airports = features.filter(f=>f.properties.aeroway==='aerodrome' &&
    f.properties.icao===ident && polygons(f.geometry).length)
  if (airports.length!==1) return null
  const airport = airports[0]
  if (airport.properties.military || airport.properties.aerodrome==='military' ||
      airport.properties.landuse==='military' || airport.properties.access==='private') return null
  const boundary = polygons(airport.geometry)
  const points = boundary.flat(2)
  if (!points.length || points.some(([x,y])=>!Number.isFinite(x+y) || !city.hasLatLon(y,x))) return null
  if (boundary.flat().some(r=>r.length<4 || r[0][0]!==r.at(-1)[0] || r[0][1]!==r.at(-1)[1])) return null
  const limits = points.reduce(([w,s,e,n],[x,y])=>[Math.min(w,x),Math.min(s,y),Math.max(e,x),Math.max(n,y)],[180,90,-180,-90])
  const [w,s,e,n] = limits
  const lon=(w+e)/2, lat=(s+n)/2, rad=lat*Math.PI/180
  const mx=111412.84*Math.cos(rad), my=111132.954-559.822*Math.cos(2*rad)
  if ((e-w)*mx>50000 || (n-s)*my>50000 || mx<100) return null
  const xy = ([x,y])=>point((x-lon)*mx*10,(y-lat)*my*10)
  const ll = p=>({lat:lat+p.Y/(10*my),lon:lon+p.X/(10*mx)})
  const project = p=>city.fromLatLon(ll(p).lat,ll(p).lon)
  const bounds = boundary.map(poly=>poly.map((r,i)=>positive(r.map(xy),i===0)))
  const frame = box(bounds.flat())
  const barriers=[], roads=[], streets=[], terminals=[]
  let runway=false
  // Batch equal offsets. This avoids an offset operation per building and
  // prevents small rounded corners from leaking between touching exclusions.
  const groups = new Map()
  for (const {geometry:g,properties:t} of features) {
    if (t.aeroway==='aerodrome') continue
    const polys=polygons(g),closed=!!polys.length
    const width=buffer(t,closed)
    if (!width) continue
    const paths = closed ? polys.map(p=>positive(p[0].map(xy))) :
      g.type==='LineString'?[g.coordinates.map(xy)]:g.type==='MultiLineString'?g.coordinates.map(l=>l.map(xy)):
      g.type==='Point'?[[xy(g.coordinates)]]:[]
    if (!paths.length) continue
    const b = box(paths), pad=10*width
    if (b.right<frame.left-pad || b.left>frame.right+pad || b.bottom<frame.top-pad || b.top>frame.bottom+pad) continue
    if (t.aeroway==='runway' && paths.some(path=>path.length>1 && path.some(p=>bounds.some(r=>contains(r,p))))) runway=true
    if (t.aeroway==='terminal') terminals.push(point((b.left+b.right)/2,(b.top+b.bottom)/2))
    const road = !!t.highway && !t.barrier && !t.railway && !t.aeroway &&
      !['private','no','military'].includes(t.access) && !['no','private'].includes(t.foot) &&
      !/motorway|trunk|construction/.test(t.highway) && !t.bridge && !t.tunnel
    if (road && !closed) streets.push(...paths)
    const key=[width,closed,road].join('/')
    if (!groups.has(key)) groups.set(key,{paths:[],width,closed,road})
    groups.get(key).paths.push(...paths)
  }
  if (!runway || !streets.length) return null
  for (const {paths,width,closed,road} of groups.values()) {
    const target=road?roads:barriers
    for (const p of offset(paths,width,!closed)) target.push(p)
  }
  for (const site of MIEJSCA_PAMIECI) {
    const p = xy([site.lon,site.lat])
    if (distance(p,point(0,0))<Math.hypot(frame.right,frame.bottom)+site.km*10000)
      barriers.push(...offset([[p]],site.km*1020+12,true))
  }
  const inside = offset(bounds.flat(),-9)
  const safe = trim(inside,barriers)
  const pits = trim(safe.flat(),roads).filter(p=>area(p)>=1800)
    .sort((a,b)=>area(b)-area(a)).filter(p=>offset(p,-9).length)
  if (!pits.length) return null
  const stairs = entrances(streets,pits,safe,terminals,city,project)
  if (!stairs.length) return null
  return {limits,doors:stairs.map(line=>ll(line[1])),plan:{
    origin:[lon,lat,mx,my],zones:pits.map(terraces),stairs:stairs.map(line=>line.map(toMeters))
  }}
}

// Find actual street points near the edge. The entrance, 9 m staircase and
// handrails must fit the unblocked area, and a dry route must lead away.
function entrances(streets,pits,safe,terminals,city,project,interior=false) {
  const access=[]
  for (const path of streets) for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], steps=Math.max(1,Math.ceil(distance(a,b)/120))
    for (let j=0;j<steps;j++) access.push(between(a,b,j/steps))
  }
  const byCell=new Map()
  for (const p of access) {
    const key=Math.floor(p.X/500)+','+Math.floor(p.Y/500)
    if (!byCell.has(key)) byCell.set(key,[])
    byCell.get(key).push(p)
  }
  const candidates=[]
  for (const pit of pits) for(const ring of (interior ? pit.slice(1) : [pit[0]])) {
    for (let i=0;i<ring.length;i++) {
      const start=ring[i], end=ring[(i+1)%ring.length], count=Math.ceil(distance(start,end)/100)
      for (let j=0;j<count;j++) {
        const b=between(start,end,(j+.5)/count)
        const x=Math.floor(b.X/500), y=Math.floor(b.Y/500)
        for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++){
          for (const a of byCell.get(u+','+v)??[]) {
            const d=distance(a,b)
            if (d<60 || d>450) continue
            const last=between(a,b,1+90/d)
            if(!contains(pit,last))continue
            const terminal=terminals.length?Math.min(...terminals.map(t=>distance(t,b))):0
            candidates.push({line:[a,b,last],pit,score:d+terminal*.05})
          }
        }
      }
    }
  }
  candidates.sort((a,b)=>a.score-b.score)
  const out=[]
  const safeBoxes=safe.map(poly=>({poly,b:box(poly)}))
  let routes=0
  for (const {line,pit} of candidates) {
    const [a,b,end]=line
    if (out.some(([,p])=>distance(p,b)<3500)) continue
    const safePoly=safeBoxes.find(({poly,b})=>a.X>b.left && a.X<b.right && a.Y>b.top && a.Y<b.bottom && contains(poly,a))?.poly
    if (!safePoly) continue
    const footprint=offset([[a,between(b,end,1.3)]],5,true)
    if (!footprint[0].every(p=>contains(safePoly,p)) || trim(offset([[end]],3.5,true),pit).length) continue
    const start=project(a),door=project(b)
    if (!city.roadAt(start.x,start.y) || city.places.some(q=>Math.hypot(q.door.x-door.x,q.door.y-door.y)<20*m)) continue
    if (!Number.isFinite(pieszo(city,start,door,m)) || !Number.isFinite(pieszo(city,door,project(end),m))) continue
    if (++routes>80) break
    const goals = access.filter(p=>distance(p,a)>1200 && distance(p,a)<2000)
    if (!goals.some((p,i)=>i<16 && pieszo(city,door,project(p),m)<=370)) continue
    if (trim(footprint,safePoly).length) continue
    out.push(line)
    if (out.length===3) break
  }
  // A road can end inside the airport and cut a hole in a single large pit.
  if (!out.length && !interior && pits.some(p=>p.length>1))
    return entrances(streets,pits,safe,terminals,city,project,true)
  return out
}
