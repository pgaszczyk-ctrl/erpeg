import assert from 'node:assert/strict';
import {rolldown} from 'rolldown';
async function load(file){
  const app=await rolldown({input:'src/astral/'+file+'.ts'});
  try{
    const code=(await app.generate({format:'esm'})).output[0].code;
    return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }finally{await app.close()}
}
const {motion,balance,pivot,footwork,arcDelta,lashArc}=await load('motion');
const {pixels,frame}=await load('demon');
const {w,h}=frame;
let count=0,xMargin=w,yMargin=h;
function inspect(t,pose,a){
  const pix=pixels(t,pose,a);
  let ink=0;
  for(let n=0;n<w*h;n++)if(pix[n*4+3]){
    const x=n%w,y=Math.floor(n/w);
    xMargin=Math.min(xMargin,x,w-x-1);yMargin=Math.min(yMargin,y,h-y-1);
    ink++;
  }
  assert(ink>1800);count++;
}
for(const angle of [2.7,-2.7,Math.PI,-Math.PI,.5,-.5]){
  let last=[0,0],maxReach=0;
  for(let t=0;t<=1000;t+=5){
    const {turn,facing}=pivot(0,angle,t);
    maxReach=Math.max(maxReach,Math.abs(balance(turn).arm));
    const legs=[-1,1].map(s=>footwork(s,turn));
    assert(Math.min(...legs.map(l=>l.rise))<1e-5);
    for(const [i,l] of legs.entries()){
      // No yaw drift while the hoof bears weight.
      if(l.rise<1e-5)assert(Math.abs(facing+l.yaw-last[i])<.013);
      last[i]=facing+l.yaw;
    }
  }
  assert(maxReach>.4);
  for(const a of last)assert(Math.abs(arcDelta(a,angle))<1e-6);
}
assert(Math.abs(lashArc(0))<1e-8);
for(let t=-900;t<=950;t+=10)assert(Math.abs(balance(undefined,t).whip)<1.02);
for(const delta of [-2.7,2.7])for(let q=0;q<8;q++){
  const start=q*Math.PI/4;
  for(let t=0;t<=1000;t+=40){
    const {facing,turn}=pivot(start,start+delta,t);
    inspect(t,{walk:false,wind:0,slam:0,lift:0,facing,turn},0);
    const air=motion({seq:1,start:0,attack:2,from:{x:-7,y:0},target:{x:1,y:0},to:{x:1,y:0}},t);
    inspect(t,{...air,facing,turn},2);
  }
  for(let t=1280;t<=2910;t+=60){
    const p=motion({seq:2,start:0,attack:6,from:{x:-7,y:0},target:{x:1,y:0},to:{x:1,y:0}},t);
    inspect(t,{...p,facing:start,impact:{kind:delta>0?1:0,age:82}},6);
  }
}
// The airborne wing tips must fit the frame even with the feet planted.
for(let roar=0;roar<=2800;roar+=40){
  inspect(roar,{walk:false,wind:0,slam:0,lift:0,facing:Math.PI*.72,roar},0);
}
console.log('Opening roar',71,'frames');
console.log({count,xMargin,yMargin});
assert(xMargin>0&&yMargin>0);
console.log('Turning in both directions, planted hoof, upper body reach, tail contact, no model clipping OK');
