import {rolldown} from 'rolldown';
import assert from 'node:assert/strict';
async function moduleFrom(input){
  const app=await rolldown({input});
  const js=(await app.generate({format:'esm'})).output[0].code;
  await app.close();
  return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
}
const {demons,demonName}=await moduleFrom('src/astral/demons.ts');
assert.equal(demonName('Gryzel','pl'),'Gryzel');
assert.equal(demonName('Gryzel','en'),'Grisel');
for(const lang of ['pl','en','fr'])assert.equal(demonName('Oby',lang),'Oby');
assert.equal(demons.Gryzel.height,4.25);
assert.equal(demons.Oby.height,3.5);
const {motion}=await moduleFrom('src/astral/motion.ts');
for(const [id,path] of [['Gryzel','demon'],['Oby','oby']]){
  const {pixels,frame}=await moduleFrom('src/astral/'+path+'.ts');
  const {w,h}=frame;
  const dt=[],sides=[];
  let bx=w,by=h;
  for(let a=0;a<7;a++)for(let k=0;k<8;k++)for(let t=0;t<2700;t+=130){
    const pose=motion({start:0,seq:1,attack:a,target:{x:1,y:3},to:{x:1,y:2},from:{x:-2,y:6}},t);
    pose.facing=k*Math.PI/4;
    const tick=performance.now(),p=pixels(t,pose,a);
    dt.push(performance.now()-tick);
    let l=w,r=0,u=h,d=0,count=0;
    for(let i=3;i<p.length;i+=4)if(p[i]){
      const x=(i>>2)%w,y=(i/4/w)|0;
      l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);d=Math.max(d,y);count++;
    }
    assert(count>1900);
    bx=Math.min(bx,l,w-1-r);by=Math.min(by,u,h-1-d);
    if(!a&&!t)sides.push([r-l+1,d-u+1]);
  }
  assert(bx>0&&by>0);
  assert(sides[2][0]>1.35*sides[0][0]);
  assert(sides[6][0]>1.35*sides[4][0]);
  dt.sort((a,b)=>a-b);
  console.log({id,frames:dt.length,margin:[bx,by],medianMs:dt[dt.length>>1],p95Ms:dt[Math.floor(dt.length*.95)],sides});
}
