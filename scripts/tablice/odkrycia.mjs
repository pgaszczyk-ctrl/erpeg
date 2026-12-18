import { PX_PER_M, distToPolyline } from '../../src/map/CityMap.ts';
import { discoveryPlan, clearVerge } from '../../src/map/planOdkryc.ts';
import { punktPamieci } from '../../src/content/miejscaPamieci.ts';

// Old four-field records have coordinate-based save keys. Move only their physical
// socket, retaining the original key even if the nearest safe verge is across the road.
function besideRoad(city, row, pending, index) {
  const [x,y,t,n] = row;
  if (clearVerge(city,x,y)) return row;
  const line = city.kierunekDrogi(x,y,32);
  if (!line) return row;
  const {dx,dy} = line;
  const first = ((Math.imul(x,31)^y)&1) ? 1 : -1;
  const available = (a,b) => clearVerge(city,a,b) && city.nearPath(a,b) && city.insideCity(a,b)
    && !city.isBlocked(a,b) && city.isFree(a,b,5,5) && !punktPamieci(city,a,b)
    && !city.areaKindsAt(a,b).some(k => ['cemetery','water','military','farmland'].includes(k))
    && !city.places.some(p => Math.hypot(p.door.x-a,p.door.y-b)<14) && city.reachesFar(a,b,24);
  const id = `lub:${x}:${y}`;
  for (let d=3; d<=26; d++) for (const shift of [0,6,-6,12,-12]) for (const side of [first,-first]) {
    const a = Math.round(x+dx*shift-dy*side*d), b = Math.round(y+dy*shift+dx*side*d);
    if (available(a,b)) return [a,b,t,n,id];
  }
  // At complex junctions try the other verges, within interaction range of the old save.
  for (let d=3; d<=36; d+=2) for (let i=0; i<48; i++) {
    const angle = first*i*Math.PI/24;
    const a = Math.round(x+d*Math.cos(angle)), b = Math.round(y+d*Math.sin(angle));
    if (available(a,b)) return [a,b,t,n,id];
  }
  // Reserve all T4 positions before filling gaps missed by the rays.
  if (city.roadAt(x,y)) pending.push({index, available});
  return row;
}

// The lookup radius is 24 m, but the action itself only reaches 36 px.
const action = 36;
function fillGap(city, kept, generated, {index, available}) {
  const [x,y,t,n] = kept[index];
  const road = city.roadAt(x,y);
  if (road.bridge || road.pass || road.elevated || (n && road.name !== n)) return;
  const lines = city.query({x0:x-action-5,y0:y-action-5,x1:x+action+5,y1:y+action+5}).lines;
  const hazards = lines.filter(l => l.pass || l.bridge || l.elevated ||
    ['rail','tram','river','stream'].includes(l.kind));
  const nearby = generated.filter(([u,v])=>Math.hypot(u-x,v-y)<95*PX_PER_M+action);
  let best = action ** 2 + 1;
  for (let i=-action; i<=action; i++) for (let j=-action; j<=action; j++) {
    const d2=i*i+j*j, a=x+i, b=y+j;
    if (d2>=best || distToPolyline(road.pts,a,b)>road.width/2+3*PX_PER_M) continue;
    // Retain discoveryPlan's 95 m separation and the rounded doors in the tile index.
    if (nearby.some(([u,v])=>Math.hypot(u-a,v-b)<95*PX_PER_M)) continue;
    if (!available(a,b) || city.places.some(({door})=>Math.hypot(Math.round(door.x)-a,Math.round(door.y)-b)<14)) continue;
    if (hazards.some(l=>distToPolyline(l.pts,a,b)<=l.width/2+5)) continue;
    // A neighbouring discovery can swallow the action even if already claimed.
    if (kept.some(([u,v],k)=>k!==index && Math.hypot(u-a,v-b)<2*24*PX_PER_M)) continue;
    const steps=Math.ceil(Math.sqrt(d2));
    let clear=true;
    for (let k=0;k<=steps;k++) {
      const u=x+i*k/steps, v=y+j*k/steps;
      if (city.isBlocked(u,v) || !city.isFree(u,v,2,1.5) || city.waterDepth(u,v,0,true)
        || hazards.some(l=>distToPolyline(l.pts,u,v)<=l.width/2+2)) {
        clear=false;
        break;
      }
    }
    if (!clear) continue;
    best=d2;
    kept[index]=[a,b,t,n,`lub:${x}:${y}`];
  }
}

export function odkrycia(city, legacy = []) {
  const pending = [];
  const kept = legacy.filter(([x,y])=>city.insideCity(x,y)&&city.isFree(x,y,5,5)&&!punktPamieci(city,x,y))
    .map((row,i)=>besideRoad(city,row,pending,i));
  // Freeze the original disc: plan, including cells that would otherwise become
  // eligible when a legacy point moves away. Share geometry, isolate only its grid.
  const Grid = city.odkrycia.constructor;
  const plan = pending.length ? Object.assign(Object.create(city), {odkrycia:new Grid([])}) : city;
  for (const [x,y,t,n,id] of kept) plan.addDiscovery(x,y,t,n,id);
  const generate = discoveryPlan(plan, PX_PER_M, punktPamieci);
  const generated = generate({x0:city.minX,y0:city.minY,x1:city.width,y1:city.height});
  for (const gap of pending) fillGap(city,kept,generated,gap);
  const result = kept.concat(generated);
  if (plan !== city) for (const [x,y,t,n,id] of result) city.addDiscovery(x,y,t,n,id);
  return result;
}
