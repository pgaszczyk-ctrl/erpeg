// Run from the repository root with Node 24. No network or browser required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { CityMap, PX_PER_M as m } from '../../src/map/CityMap.ts';

const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try {
  const {Stacje}=await vite.ssrLoadModule('/src/pojazdy/stacje.ts');
  const {Rowerzysci}=await vite.ssrLoadModule('/src/pojazdy/rowerzysci.ts');
  // Koszt miejsc: jeden przegląd listy usług na kratkę, nie na każdą sprawdzaną stronę drogi.
  const here={x:500*m,y:500*m};
  const lane={id:7,kind:'minor',pts:[here.x-90,here.y,here.x+90,here.y],width:8};
  const fake={
    query(){assert.fail('Vehicle planner queried unrelated geometry');},
    id:'lublin',queryLines:()=>[lane],ready:()=>true,roadAt:()=>undefined,buildingWithin:()=>undefined,
    isBlocked:()=>false,isFree:()=>true,dlaPojazdu:()=>true,areaOfKindAt:()=>false,wChronionym:()=>false,
    zabudowa:()=>1,terrain:null,toLatLon:()=>({lat:51.25,lon:22.57}),rentals:[],tablice:[],
  };
  function rack(places=[],inne={}){
    const stations=new Stacje();
    for(let i=0;i<400;i++) stations.krok({...fake,places,...inne},here,i*200);
    return stations.lista.find(s=>s.id==='rental:0:0');
  }
  const first=rack();
  assert.ok(first&&first.y<here.y,'north of an east-west road, front to the road');
  assert.equal(rack([],{wChronionym:()=>true}),undefined,'never in a national park');
  assert.equal(rack([],{terrain:{zoneHeight:()=>-900,slopeAt:()=>0,heightAt:x=>x/m}}),undefined,'never in the mountains');
  assert.equal(rack([],{queryLines:()=>['path','track','service','steps','pedestrian'].map((kind,id)=>({...lane,kind,id}))}),undefined,'never by paths');
  let reads=0;
  const places=Array.from({length:2000},()=>({get door(){reads++;return {x:9e6,y:9e6};}}));
  assert.deepEqual(rack(places),first);
  // 2 × 2 kratki bloku wokół bohatera i sąsiednie bloki: po jednym przeglądzie, z drugim podejściem do centrum.
  assert.ok(reads<=16*places.length,'One scan per new cell: '+reads/places.length);
  reads=0;
  const riders=new Rowerzysci();
  const near={x:here.x,y:here.y+240*m-.01};
  riders.krok({...fake,places:[...places,{door:near},{door:{x:here.x+240*m+.01,y:here.y}}]},
    here,1/60,1,0,{},[],()=>true,()=>false);
  assert.deepEqual(riders.drzwi,[near]);
  assert.equal(reads,places.length);
  console.log('PASS single place pass per cell, neighbour clearance, cyclist door radius');

  for (const id of [0,1]) {
    const city=new CityMap(JSON.parse(readFileSync('public/lotniska/port-'+id+'.json')),'lot-'+id);
    const step=180*m;
    let tested=0;
    for(let i=0;i<10;i++) for(let j=0;j<10;j++) {
      const x0=i*step,y0=j*step;
      const box={x0,y0,x1:x0+step,y1:y0+step};
      const lines=city.queryLines(box);
      assert.deepEqual(lines,city.query(box).lines);
      const unsorted=[...city.lineGrid.query(box)];
      assert.deepEqual(lines,unsorted.sort((a,b)=>a.id-b.id));
      if(lines.length)tested++;
    }
    assert.ok(tested>0);
    console.log('PASS deterministic line order in',tested,'nonempty cells at port',id);
  }
} finally { await vite.close(); }
