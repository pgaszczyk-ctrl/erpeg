import {surface} from './world-f2';
import {findGate} from '../../src/astral/gate';
import {CityMap,PX_PER_M as m} from '../../src/map/CityMap';
import {dist,plan,walk} from '../../src/astral/cave';
import assert from 'node:assert/strict';
// Width and rounded segment ends matter. A parking area does not count
// as a road, whereas an access lane within its boundary does.
const parking={kind:'parking',x0:-300,x1:300,y0:-300,y1:300,id:1,rings:[[-300,-300,300,-300,300,300,-300,300]]};
for(const kind of ['major','service','path']){
  const half=kind==='major'?7:kind==='service'?2:1.25;
  const line={id:1,kind,width:2*half*m,pts:[-90,0,90,0],x0:-110,x1:110,y0:-20,y1:20};
  const map=CityMap.zWycinka({id:'lot',box:parking,lines:[line],areas:[parking],buildings:[]} as unknown as Parameters<typeof CityMap.zWycinka>[0]);
  assert(map.roadWithin(0,(half+9.99)*m,10*m));
  assert(map.roadWithin(90+(half+9.99)*m,0,10*m));
  assert(!map.roadWithin(0,(half+10.01)*m,10*m));
  assert(!map.roadWithin(0,200,10*m));
}
console.log('Parking, lanes, segment ends and margins OK');
for(const [name,lat,lon] of [['berlin',52.52,13.405],['lublin',51.247,22.56]] as const){
  const city=await surface(name,lat,lon,800);
  assert(city.buildings.length>100);
  const a=city.freeNear(0,0),ll=await findGate(city,a,m);
  assert(ll);
  const p=city.fromLatLon(ll.lat,ll.lon);
  assert(!city.buildingWithin(p.x,p.y,50*m)&&!city.isBlocked(p.x,p.y));
  assert(!city.roadWithin(p.x,p.y,10*m));
  const d=dist(p,a)/m;
  assert(d>=50&&d<=500);
  console.log(name,city.buildings.length,'buildings',d.toFixed(2),'m');
}
for(let seed=0;seed<128;seed++){
  const cave=plan(seed),p={...cave.path[0]};
  assert.equal(cave.path.slice(1).reduce((sum,b,i)=>sum+dist(cave.path[i],b),0),2000);
  for(let i=0;i<1750&&p.x<-1;i++){
    const dest=cave.path.find(q=>q.x>p.x+1)!;
    const k=1.38/dist(dest,p);
    walk(cave,p,(dest.x-p.x)*k,(dest.y-p.y)*k);
  }
  assert(dist(p,{x:0,y:0})<2);
}
console.log('128 routes OK');
