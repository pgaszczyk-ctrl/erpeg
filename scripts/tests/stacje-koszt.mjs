// Run from the repository root with Node 24. No network or browser required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { CityMap, PX_PER_M as m } from '../../src/map/CityMap.ts';

const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try {
  const {Stacje}=await vite.ssrLoadModule('/src/pojazdy/stacje.ts');
  const {Rowerzysci}=await vite.ssrLoadModule('/src/pojazdy/rowerzysci.ts');
  // One short road only has space on the left. The first valid rack is
  // 18 px inside the cell. The nearest obstacle may be outside the cell.
  const x=18+1+6*m;
  const lane={id:7,kind:'path',pts:[x,90,x,110],width:2};
  const fake={
    query(){assert.fail('Vehicle planner queried unrelated geometry');},
    queryLines:()=>[lane],ready:()=>true,roadAt:()=>undefined,
    isBlocked:()=>false,isFree:px=>px<=x,dlaPojazdu:()=>true,rentals:[],
  };
  const here={x,y:100};
  function rack(places=[],tablice=[]){
    const stations=new Stacje();
    stations.krok({...fake,places,tablice},here,1);
    return stations.lista[0];
  }
  const first=rack();
  assert.ok(Math.abs(first.x-18)<1e-8);
  assert.equal(rack([{door:{x:-2,y:100}}]),undefined);
  assert.equal(rack([],[{x:-7,y:100}]),undefined);
  assert.deepEqual(rack([{door:{x:-8,y:100}}],[{x:-9,y:100}]),first);

  let reads=0;
  const places=Array.from({length:2000},()=>({get door(){reads++;return {x:9000,y:9000};}}));
  assert.deepEqual(rack(places),first);
  assert.equal(reads,places.length,'One scan per new cell even when testing both sides and all three positions');
  const riders=new Rowerzysci();
  const near={x:here.x,y:100+240*m-.01};
  riders.krok({...fake,places:[...places,{door:near},{door:{x:here.x+240*m+.01,y:100}}]},
    here,1/60,1,0,{},[],()=>true,()=>false);
  assert.deepEqual(riders.drzwi,[near]);
  assert.equal(reads,2*places.length);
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
