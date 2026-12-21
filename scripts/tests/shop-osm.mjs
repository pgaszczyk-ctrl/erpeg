// Node 24, after npm run map. No network or player account.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { CityMap } from '../../src/map/CityMap.ts';

mkdirSync('work', {recursive:true});
const tmp = mkdtempSync('work/shop-osm-');
const read = f => JSON.parse(readFileSync(f, 'utf8'));
const ring = (x,y,w) => [[x,y],[x+w,y],[x+w,y+w],[x,y+w],[x,y]];
const polygon = (properties, coordinates) => ({type:'Feature',properties,geometry:{type:'Polygon',coordinates:[coordinates]}});
const point = (properties, x) => ({type:'Feature',properties,geometry:{type:'Point',coordinates:[x,51.25]}});
const features = [
  polygon({boundary:'administrative',name:'Lublin',admin_level:'8'},ring(22.54,51.24,0.02)),
  polygon({building:'yes'},ring(22.5498,51.2498,0.0004)),
  point({shop:'convenience',name:'Corner'},22.55),
  point({shop:'convenience',brand:'Mini'},22.55),
  point({shop:'supermarket',name:'Corner'},22.55005),
  point({amenity:'bank',name:'Bank'},22.5501),
  point({shop:'sports',name:'Sport'},22.55012),
  point({shop:'convenience',name:'Corner'},22.555),
  point({shop:'discount',name:'Budget'},22.556),
  point({shop:'convenience',name:'Stop',amenity:'fuel'},22.557),
  point({shop:'convenience',name:'Outside'},20),
];
try {
  for (const [i,args] of [[],['--bbox','22.54,51.24,22.56,51.26']].entries()) {
    const src = tmp + '/' + i + '.gz', out = tmp + '/' + i + '.json';
    writeFileSync(src,gzipSync(features.map(f=>JSON.stringify(f)).join('\n')));
    execFileSync(process.execPath,['scripts/build-map.mjs','--src',src,'--out',out,...args]);
    const raw = read(out);
    for (const pois of [raw.pois,[...raw.pois].reverse()]) {
      const {places} = new CityMap({...raw,pois});
      assert.equal(new Set(places.map(p=>p.id)).size,places.length);
      assert.deepEqual(places.filter(p=>p.kind==='shop').map(p=>p.name).sort(),['Budget','Corner','Corner','Mini','Stop']);
      const b = places.find(p=>p.name==='Bank')?.building;
      assert.ok(b);
      assert.deepEqual(places.filter(p=>p.building===b).map(p=>p.name).sort(),['Bank','Corner','Mini','Sport']);
      assert.equal(places.find(p=>p.name==='Sport')?.gearType,'sports');
      assert.ok(places.find(p=>p.name==='Stop' && p.kind==='alchemist'));
    }
  }
} finally { rmSync(tmp,{recursive:true,force:true}); }
const places = read('public/map/lublin.json').places;
const shops = places.filter(p=>p[0]==='shop');
const stores = brand => shops.filter(p=>p[1]===brand);
assert.equal(new Set(shops.map(p=>p[2])).size,shops.length);
assert.ok(stores('Żabka').length>100 && stores('Lewiatan').length>10 && stores('Groszek').length>10);
const shared = shops.filter(p=>p[3]!==-1 && places.some(q=>q!==p && q[3]===p[3]));
assert.ok(shared.length>0);
console.log('PASS shops in game area, including surroundings', shops.length, 'Żabka', stores('Żabka').length, 'shared', shared.length);
