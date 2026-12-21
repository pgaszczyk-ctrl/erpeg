import {rolldown} from 'rolldown';
import assert from 'node:assert/strict';
async function load(id){
  const app=await rolldown({input:'src/astral/'+id+'.ts'});
  try{
    const code=(await app.generate({format:'esm'})).output[0].code;
    return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }finally{await app.close()}
}
const {pixels,frame}=await load('oby');
const {obyAttacks,obyEffects,obyMotion}=await load('forge');
const {danger,pivot}=await load('motion');
let left=frame.w,top=frame.h,frames=0;
function check(t,pose,a){
  const p=pixels(t,pose,a);
  let ink=0;
  for(let i=3;i<p.length;i+=4)if(p[i]){
    const x=(i>>2)%frame.w,y=Math.floor(i/4/frame.w);
    left=Math.min(left,x,frame.w-1-x);
    top=Math.min(top,y,frame.h-1-y);
    ink++;
  }
  assert(ink>1550);
  frames++;
}
assert.equal(obyAttacks.length,5);
for(let a=0;a<5;a++){
  let effects=0;
  const draw=(...args)=>{assert(args.flat().every(Number.isFinite));effects++};
  const brush={dot:draw,tri:draw,line:draw};
  for(let i=0;i<8;i++){
    const f=i*Math.PI/4,o={x:0,y:0};
    const m={attack:a,seq:1,start:0,from:{x:-14,y:-6},target:o,to:{x:Math.cos(f)*[-7,-16,0,-20,-12][a],y:Math.sin(f)*[-7,-16,0,-20,-12][a]}};
    const hit=obyMotion(m,2050);
    assert(hit.shapes.some(s=>danger(s,o)));
    assert(hit.shapes.every(s=>!danger(s,{x:65,y:55})));
    for(let t=0;t<=2950;t+=95){
      const pose=obyMotion(m,t);
      const turn=pivot(f-1.6,f,t);
      check(t,{...pose,...turn,impact:{kind:i%4,age:t-1890}},a);
      obyEffects(brush,brush,pose,a);
    }
  }
  assert(effects>0);
  console.log(obyAttacks[a][0],effects,'drawing primitives');
}
for(let t=0;t<2800;t+=40)check(t,{walk:false,lift:0,wind:0,slam:0,roar:t,facing:.72*Math.PI},0);
console.log({frames,left,top});
assert(left>0&&top>0);
