const assert=require('node:assert/strict')
const fs=require('node:fs')
const code=fs.readFileSync('src/kampania/gra/szczelina/przebieg.ts','utf8').replace("import data from './story.json'","const data=require('../../../src/kampania/gra/szczelina/story.json')").replaceAll("export ","")
const {start,valid,view,move,memory,unlocked}=new Function('require',require('node:module').stripTypeScriptTypes(code)+';return {start,valid,view,move,memory,unlocked}')(require)
let n=0,steps=0
for(let origin=0;origin<4;origin++)for(let q of [true,false])for(let family of ['line','axle'])for(let captain of ['trust','guard']){
 let p=start(origin),limit=300,declined=new Set(),marks=[],lost=false,exited=false
 while(p.scene<12&&limit--){
  p=JSON.parse(JSON.stringify(p))
  assert(valid(p))
  const z=view(p);assert(!('picture' in z));if(z.flag)marks.push(z.flag)
  const opts=z.actions.map(a=>a[0])
  if(p.scene===10&&!exited&&p.marks.includes('mute_echo')){
   const exit=move(p,'close',7);assert(exit.close&&exit.p.outside)
   assert.strictEqual(move(exit.p,'resume',6).p,exit.p)
   p=move(exit.p,'resume',7).p;exited=true;continue
  }
  if(opts.includes('enter_solo'))assert.strictEqual(move(p,'enter_solo',6).p,p)
  const defer=opts.find(k=>['later','wait_contact','wait'].includes(k))
  if(defer&&!declined.has(defer)){
   let r=move(p,defer,7);assert(r.close);assert.equal(r.p.cursor,p.cursor);p=r.p;declined.add(defer);continue
  }
  let key=opts.find(k=>[family,captain].includes(k))||(!q&&opts.includes('continue')?'continue':opts[0])
  if(opts.includes('grab'))key=lost?({sword:'dodge',shield:'grab',knife:'block'})[z.flag]:'grab'
  if(key==='retry')lost=true
  if(z.flag==='tune_home')assert.strictEqual(move(p,'wrong',7).p,p)
  const r=move(p,key,7)
  assert.notStrictEqual(r.p,p)
  assert.strictEqual(move(r.p,key,7,p.revision).p,r.p)
  if(memory(r.p))assert(r.p.marks.includes('enter_solo'))
  assert(!unlocked(p,7))
  p=r.p;steps++
 }
 assert(valid(p)&&unlocked(p,7)&&!unlocked(p,6))
 assert.deepEqual([...declined],['later','wait_contact','wait'])
 assert(p.marks.includes('disarm_guard')&&p.marks.includes('disarm_captain')&&p.marks.includes('family'))
 assert.equal(marks.filter(z=>z==='fire_seen').length,1);assert(marks.indexOf('bell_strike')<marks.indexOf('fire_seen'));n++
}
console.log(n,'complete routes,',steps,'transitions, with snapshot reloads, loss, pause, level checks, double inputs, return and resume')
