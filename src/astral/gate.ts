import type {CityMap} from '../map/CityMap';
import type {Point} from './cave';

// Flood only dry, connected ground, testing intervening points between nodes.
// Expand the search in bands to avoid loading a half-kilometre on every click.
export async function findGate(city:CityMap,origin:Point,unit:number){
  const {x,y}=origin, stride=4;
  for(const radius of [100,250,500]){
    const b=(radius+55)*unit;
    await city.ensure(x,y,b);
    if(!city.ready({x0:x-b,y0:y-b,x1:x+b,y1:y+b}))return;
    const queue=[{a:0,b:0}],seen=new Set<number>([0]);
    let best=Infinity,chosen:Point|undefined,started=performance.now();
    const dry=(a:number,b:number)=>city.isFree(x+a*unit,y+b*unit,1.3,1.3)
      && !city.waterDepth(x+a*unit,y+b*unit);
    for(let i=0;i<queue.length;i++){
      const {a,b}=queue[i],d=Math.hypot(a,b);
      if(d>=50&&d<best&&!city.roadWithin(x+a*unit,y+b*unit,10.05*unit)
          &&!city.buildingWithin(x+a*unit,y+b*unit,50.05*unit)){
        best=d;chosen={x:x+a*unit,y:y+b*unit};
      }
      if(i%128===0&&performance.now()-started>10){
        await new Promise(resolve=>setTimeout(resolve,0));started=performance.now();
      }
      for(const [da,db] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const u=a+stride*da,v=b+stride*db,key=u*2048+v;
        if(seen.has(key)||u*u+v*v>radius*radius)continue;
        if(!dry(u,v)){seen.add(key);continue;}
        if(!dry(u-da,v-db)||!dry(u-2*da,v-2*db)||!dry(u-3*da,v-3*db))continue;
        seen.add(key);queue.push({a:u,b:v});
      }
    }
    if(chosen)return city.toLatLon(chosen.x,chosen.y);
  }
}
