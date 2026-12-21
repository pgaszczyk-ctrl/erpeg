import assert from 'node:assert/strict';
import {Odstepy, promienM, LUZ_M} from '../../src/scenes/Odstepy.ts';
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const min=points=>Math.min(...points.flatMap((p,i)=>points.slice(i+1).map(q=>length(p,q))));
function run(m,hz,count,free=()=>true){
  const crowd=Array.from({length:count},()=>({x:0,y:0}));
  const step = (a,x,y) => {
    if(!free(x/m,y/m))return false;
    a.x=x; a.y=y;
    return true;
  };
  for(let i=0;i<2*hz;i++){
    const g=new Odstepy(m), prev=crowd.map(a=>({...a}));
    for(const a of crowd)g.dodaj(a,promienM(1)*m,10*m/hz);
    g.rozsun(step);
    for(const [j,p] of crowd.entries()){
      assert(free(p.x/m,p.y/m));
      assert(length(prev[j],p)<=10*m/hz+1e-8);
    }
  }
  return min(crowd)/m;
}
for(const m of [1.92,2.88])for(const hz of [15,30,60,120]){
  const open=run(m,hz,13), wall=run(m,hz,6,(x,y)=>x>=0&&y>=0);
  console.log({m,hz,open,wall});
  assert(open>2*promienM(1)+LUZ_M-.01);
  assert(wall>1);
}
for(const size of [.7,1,1.9]){
  const anchor={x:0,y:0}, mover={x:0,y:0};
  const g=new Odstepy(1);
  g.dodaj(anchor,promienM(1),0);
  g.dodaj(mover,promienM(size),10);
  g.rozsun((p,x,y)=>{Object.assign(p,{x,y});return true});
  assert.deepEqual(anchor,{x:0,y:0});
  assert(Math.abs(length(mover,anchor)-promienM(size)-promienM(1)-LUZ_M)<1e-8);
}
// Two people walking along exactly the same street in opposite directions.
for(const hz of [15,30,60,120]){
  const a={x:-8,y:0}, b={x:8,y:0};
  let closest=Infinity;
  for(let i=0;i<hz*4;i++){
    const g=new Odstepy(1);
    for(const p of [a,b]){
      p.x+=(p===a?1:-1)*6/hz;
      p.y-=Math.sign(p.y)*Math.min(Math.abs(p.y),2/hz);
      g.dodaj(p,promienM(.9),7/hz);
    }
    g.rozsun((p,x,y)=>{Object.assign(p,{x,y});return true},true);
    closest=Math.min(closest,length(a,b));
  }
  console.log({hz,closest,passed:a.x>b.x});
  assert(a.x>b.x && closest>=1);
}
