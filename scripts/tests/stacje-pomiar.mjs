// Run this script in each tree after building the maps. Compare coordinates
// via the digest and count distance operations separately from timing.
// This measures the rack planner alone, not rendering or the game's FPS.
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CityMap,PX_PER_M as m} from '../../src/map/CityMap.ts';
import assert from 'node:assert/strict';

const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
  const {Stacje}=await vite.ssrLoadModule('/src/pojazdy/stacje.ts');
  for(const path of ['public/lotniska/port-1.json',process.env.LUBLIN_MAP || '.cache/lublin-full.json']){
    const city=new CityMap(JSON.parse(readFileSync(path)),path),cell=1000*m;
    const points=Array.from(new Map(city.places.map(t=>[Math.floor(t.door.x/cell)+':'+Math.floor(t.door.y/cell),t.door])).values()).slice(0,320);
    if(points.length<40)for(let i=2;i<12;i++)for(let j=2;j<10;j++)points.push({x:i*cell+5,y:j*cell+5});
    function run(){
      const racks=new Stacje();
      const start=performance.now();
      // Planowanie idzie po kawałku na klatkę: przy każdym punkcie tyle kroków, ile trzeba na jego okolicę.
      for(let i=0,t=0;i<points.length;i++)for(let k=0;k<200;k++){racks.krok(city,points[i],t+=200);if(!racks.praca&&k>2&&racks.gotowe.size===racks.ostatnio)break;racks.ostatnio=racks.gotowe.size;}
      const ms=performance.now()-start;
      return {ms,n:racks.lista.length,digest:createHash('sha256').update(JSON.stringify(racks.lista.sort((a,b)=>a.id<b.id?-1:1))).digest('hex')};
    }
    const baseline=run();
    const times=[];
    for(let i=0;i<8;i++){
      const current=run();
      assert.equal(current.digest,baseline.digest);
      times.push(current.ms);
    }
    times.sort((a,b)=>a-b);
    const hypot=Math.hypot;
    let calls=0;
    try{
      Math.hypot=(...args)=>{calls++;return hypot(...args);};
      assert.equal(run().digest,baseline.digest);
    }finally{Math.hypot=hypot;}
    console.log(path,{cells:points.length,racks:baseline.n,digest:baseline.digest,hypot:calls,medianMs:(times[3]+times[4])/2});
  }
}finally{await vite.close();}
