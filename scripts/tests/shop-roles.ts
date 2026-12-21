// Bundle with rolldown scripts/tests/shop-roles.ts --platform node --format esm -o work/shop-roles.mjs
// Run with node work/shop-roles.mjs after building maps. Uses only repository PMTiles.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CityMap, type Place } from '../../src/map/CityMap';
import { shopPortrait } from '../../src/ui/shopPortrait';
import { surface } from './world-f2';

const general = /^sklepy\/(kupiec|przekupka)(-[2-5])?\.webp$/;
const roles = new Map([
  ['hardware','kowal'], ['doityourself','kowal'], ['sports','mysliwy'], ['outdoor','mysliwy'],
  ['workshop','mechanik'], ['maker','przekupka'], ['alchemist','zielarka'],
]);
for (const [type, role] of roles) {
  const seen = new Set<string>();
  for (let i=0; i<200; i++) {
    const gear = ['hardware','doityourself','sports','outdoor'].includes(type);
    const profile = {id:'sample:'+i, name:'Test', kind:gear ? 'gear' : type, gearType:gear ? type : undefined} as Place;
    const url = shopPortrait(profile);
    assert.ok(url.startsWith('sklepy/'+role));
    assert.ok(existsSync('public/'+url));
    seen.add(url);
  }
  assert.equal(seen.size,5);
}
const pools = ['Żabka','Biedronka','E.Leclerc','Carrefour','REWE','Tesco','7-Eleven','スーパー','Local market'].map(name =>
  Array.from({length:200},(_,i)=>shopPortrait({kind:'shop', id:'place:'+i, name})));
for (const list of pools) {
  assert.deepEqual(list,pools[0]);
  assert.equal(new Set(list).size,10);
  for(const url of list) assert.match(url,general);
}
function check(name:string, places:Place[], world=false) {
  const shops = places.filter(p=>p.kind==='shop');
  const gear = places.filter(p=>p.kind==='gear');
  for(const p of [...shops,...gear]) {
    const src = shopPortrait(p);
    if(p.kind==='shop') assert.match(src,general);
    else {
      assert.ok(p.gearType);
      assert.ok(src.startsWith('sklepy/'+roles.get(p.gearType)));
    }
    if(world) assert.ok(p.sellerKey);
    assert.ok(existsSync('public/'+src));
  }
  const cast = new Set(shops.map(p=>shopPortrait(p)));
  console.log(name,{shops:shops.length,keys:new Set(shops.map(p=>p.sellerKey??p.id)).size,cast:cast.size,gear:gear.length,
    types:[...new Set(gear.map(p=>p.gearType))]});
  assert.ok(shops.length>0 && cast.size>1);
}
check('Lublin',new CityMap(JSON.parse(readFileSync('public/map/lublin.json','utf8'))).places);
for(const [city,lat,lon] of [['berlin',52.52,13.405],['barcelona',41.406,2.13],['singapur',1.285,103.86]] as const) {
  const first = await surface(city,lat,lon,1450);
  check(city,first.places,true);
  const again = await surface(city,lat+0.001,lon-0.001,1000);
  const previous = new Map(first.places.filter(p=>p.kind==='shop').map(p=>[p.sellerKey,shopPortrait(p)]));
  const common = again.places.filter(p=>p.kind==='shop' && previous.has(p.sellerKey));
  assert.ok(common.length>0);
  for(const p of common) assert.equal(shopPortrait(p), previous.get(p.sellerKey));
  console.log('Revisited from another origin:',common.length);
}
