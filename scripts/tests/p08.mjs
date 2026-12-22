// Run with Node 24. Inspect actual endpoints before rasterisation, including tall boots.
import assert from 'node:assert/strict';
import { CYKL, pojazd, uniesienieRowerzysty } from '../../src/chibi/pojazd.ts';
import { renderuj } from '../../src/chibi/rysownik.ts';

const tools = Object.fromEntries(['kaps','sph','rbox','torusX','elip','cyl'].map(k=>[k,(...args)=>args]));
function support(i, podpora, zejscie=0) {
  const phase=i/24;
  const pose={typ:'rower',droga:CYKL*phase,zejscie,podpora,kop:0,para:-1};
  const sw=Math.sin(phase*Math.PI*2);
  const height=uniesienieRowerzysty(pose,sw);
  if (!podpora) assert.equal(height,5.32+.18*sw*sw);
  const parts=[];
  pojazd((shape,mat,extra)=>parts.push({shape,mat,extra}),pose,6.2+(1-zejscie)*height,{},tools,{cholewa:true});
  const [[hip,knee],[joint,ankle]]=parts.filter(p=>p.mat==='spodnie').slice(-2).map(p=>p.shape);
  const boot=parts.findLast(p=>p.extra?.podeszwa!==undefined);
  const cuff=parts.findLast(p=>p.mat==='buty' && p.extra?.fasety);
  assert.deepEqual(knee,joint);
  assert.deepEqual(cuff.shape.slice(0,2),[ankle,knee]);
  assert.ok(boot.extra.podeszwa>=0);
  if(podpora===1) {
    assert.equal(boot.extra.podeszwa,0);
    hip.forEach((v,j)=>assert.ok(Math.abs((v+ankle[j])/2-knee[j])<1e-8));
    if(!zejscie) {
      assert.ok(Math.abs(hip[2]-ankle[2])<1e-8);
      assert.ok(Math.hypot(...hip.map((v,j)=>v-ankle[j]))<6.5);
      assert.ok(boot.shape[0][2]>ankle[2]);
    }
  }
  return {hip,knee,ankle,sole:boot.extra.podeszwa};
}
const hero={styl:'A',plec:'m',detalBohatera:true,kolory:{skora:'#F1C7A5',wlosy:'#91562d',mundur:'#315c74',spodnie:'#593834',szal:'#d84328'},rekrut:true};
for(let i=0;i<24;i++) {
  let prev=Infinity;
  for(const u of [0,1/3,2/3,1]) {
    const {sole}=support(i,u);
    assert.ok(sole<prev);
    prev=sole;
  }
  for(let t=0;t<=8;t++)assert.deepEqual(support(i,1,t/8),support(0,1,t/8));
  for(let k=0;k<16;k++){
    const jazda={typ:'rower',droga:i*CYKL/24,zejscie:0,podpora:1,kop:0,para:-1,toczenie:true};
    const {px,w,h}=renderuj({...hero,jazda},k*Math.PI/8,i/24,36);
    assert.ok(px.some(Boolean));
    for(let n=3;n<px.length;n+=4) if(px[n]){
      const x=(n>>2)%w,y=Math.floor((n>>2)/w);
      assert.ok(x>0 && y>0 && x<w-1 && y<h-1);
    }
  }
}
console.log('PASS 24 crank phases, 4 support levels, 9 dismount positions, 384 frames');
