import assert from 'node:assert/strict'
import {xpShare} from '../../src/party/combatRewards.ts'
let seed=147
const random=limit=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%limit)
for(let i=0;i<10000;i++){
 const weights=Array.from({length:1+random(8)},()=>String(1+random(1000000000)))
 const pool=[0,1,7,2000,53,1000000000][random(6)]
 const sum=weights.reduce((a,b)=>a+BigInt(b),0n)
 const points=weights.map((_,index)=>xpShare({index,weights})(pool))
 assert.equal(points.reduce((a,b)=>a+b,0),pool)
 for(const [j,value] of points.entries()){
   const delta=BigInt(value)*sum-BigInt(weights[j])*BigInt(pool)
   assert(delta<sum&&delta> -sum)
 }
}
for(const weights of [[],['0'],['-1'],['1.5'],[1],['NaN']])assert.throws(()=>xpShare({weights,index:0}))
console.log('PASS 10000 allocations, zero, solo, overkill-sized ratios and large pools')
