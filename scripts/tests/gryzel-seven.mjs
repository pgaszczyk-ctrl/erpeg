import assert from 'node:assert/strict';
import {rolldown} from 'rolldown';
async function load(file){
  const app=await rolldown({input:'src/astral/'+file+'.ts'});
  try{
    const code=(await app.generate({format:'esm'})).output[0].code;
    return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }finally{await app.close()}
}
const {motion,danger,pivot,reaction,arcDelta,bend}=await load('motion');
const {droplets,recordDrain}=await load('siphon');
const {effects}=await load('effects');
const {pixels,frame}=await load('demon');
const tau=Math.PI*2;
const offset=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
function check(a,t,seq=1){
  const from={x:-3,y:9},to={x:2,y:4},target=offset(to,seq*.73,23);
  return motion({attack:a,seq,start:0,from,to,target},t);
}
for(let seq=1;seq<=100;seq++){
  const arms=check(3,2050,seq).shapes,rocks=check(5,2050,seq).shapes;
  assert.equal(arms.length,7);assert.equal(rocks.length,7);
  for(const s of arms){
    for(let x=5;x<52;x+=4){
      const on=offset(offset(s.o,s.angle,x),s.angle+Math.PI/2,bend(s,x));
      assert(danger(s,on));
      assert(!danger(s,offset(on,s.angle+Math.PI/2,2.7)));
    }
    assert(!arms.some(v=>danger(v,offset(s.o,s.angle+tau/14,23))));
  }
  for(const s of rocks)assert.equal(rocks.filter(v=>danger(v,s.o)).length,1);
  assert(!rocks.some(v=>danger(v,offset(rocks[0].o,0,7.5))));
}
const hit=check(3,2050,1),p={x:1,y:2};
assert(danger(hit.shapes[0],offset(hit,hit.facing,23)));
assert.equal(recordDrain(1,2050,p,99,99),undefined);
assert.equal(recordDrain(1,2050,p,99,100),undefined);
const drop=recordDrain(1,2050,p,99,98);
p.x+=4;
assert.equal(drop.from.x,1);
let shards=0,tips=0,beads=0;
const g={dot(p,r,c){assert(p.every(Number.isFinite));if(c===0xff1846)beads++},
  tri(a,b,c){assert([...a,...b,...c].every(Number.isFinite));shards++},
  line(a,b,w,c){assert([...a,...b,w].every(Number.isFinite));if(c===0xffbab8)tips++}};
effects(g,hit,3);assert.equal(tips,7);
effects(g,check(3,2650),3);assert.equal(tips,7);
droplets(g,drop.from,hit,360);assert.equal(beads,7);
droplets(g,drop.from,hit,1100);assert.equal(beads,7);
shards=0;effects(g,check(5,1750),5);assert(shards>315);
shards=0;effects(g,check(5,2280),5);assert.equal(shards,7*13*5);
shards=0;effects(g,check(5,3100),5);assert.equal(shards,0);
for(let q=0;q<4;q++)for(let t=1080;t<3100;t+=43)for(const a of [3,5])
  effects(g,check(a,t),a,{x:Math.cos(q*tau/4),y:Math.sin(q*tau/4)});
assert(check(1,1250).weight>.95);
assert(check(2,2145).weight>=1);
assert(check(2,2400).weight<.2);
assert(Math.abs(arcDelta(3.12,-3.12))<.05);
assert(Math.abs(arcDelta(pivot(3.12,-3.12,900).facing,-3.12))<1e-6);
const snapshots=new Set();
let count=0;
for(let kind=0;kind<4;kind++)for(let q=0;q<8;q++)for(let i=0;i<7;i++){
  const pose=check(i,1900);
  const impact={kind,age:83};
  assert(Object.values(reaction(impact)).some(v=>Math.abs(v)>.9));
  assert(Object.values(reaction({kind,age:580})).every(v=>v===0));
  const image=pixels(1900,{...pose,impact,facing:q*tau/8},i);
  if(!i&&!q)snapshots.add(Buffer.from(image).toString('base64'));
  for(let n=0;n<frame.w*frame.h;n++)if(image[4*n+3]){
    assert(n>=frame.w&&n<frame.w*(frame.h-1)&&n%frame.w!==0&&n%frame.w!==frame.w-1);
  }
  count++;
}
assert.equal(snapshots.size,4);
console.log('100 spreads, 7 curved tendrils, 7 HP-dependent droplets, rockfall & shattering, safe gaps, charge, landing, pivot, four distinct reactions, '+count+' impact frames OK');
