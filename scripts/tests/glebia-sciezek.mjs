// node --experimental-strip-types scripts/tests/glebia-sciezek.mjs
import assert from 'node:assert/strict';
import { pathField, TILE, FINE } from '../../src/map/glebiaSciezek.ts';
const line = pts => ({kind:'footway',pts});
const parts = [line([0,32,32,32,64,32]),line([32,32,32,64])];
const field = pathField(parts,0,0,64,()=>12);
const n=TILE/FINE+1;
function sample(x,y){
  const i=Math.min(3,Math.floor(x/TILE)),j=Math.min(3,Math.floor(y/TILE));
  const map=field[j*4+i],p=2*((y-j*TILE)*n+x-i*TILE)/FINE;
  return map ? [map[p],map[p+1]] : [0,0];
}
for(let x=0;x<=64;x+=FINE) {
  assert.deepEqual(sample(x,32),[0,0]); // centre line
  assert.deepEqual(sample(0,x),[0,0]);
  assert.deepEqual(sample(64,x),[0,0]);
}
assert.deepEqual(sample(32,28),[0,0]); // protected junction
assert.deepEqual(sample(32,36),[0,0]);
assert.ok(sample(12,28)[1]<0 && sample(12,36)[1]>0);
for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let p=0;p<n;p++){
  const pair=(x,y,k)=>[field[y*4+x]?.[2*k]??0,field[y*4+x]?.[2*k+1]??0];
  if(i<3)assert.deepEqual(pair(i,j,p*n+n-1),pair(i+1,j,p*n));
  if(j<3)assert.deepEqual(pair(i,j,(n-1)*n+p),pair(i,j+1,p));
}
console.log('OK: path banks, axis, junction and shared edges');
