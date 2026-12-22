import assert from 'node:assert/strict'
import {Meetings,resetAt} from '../src/near/meetings.ts'

for(const [start,end] of [
  ['2026-03-28T13:00Z','2026-03-29T02:23Z'],['2026-10-24T11:00Z','2026-10-25T03:23Z'],
  ['2026-10-24T00:01Z','2026-10-25T03:23Z']])
  assert.equal(resetAt(Date.parse(start),true),Date.parse(end))
let t=Date.parse('2026-12-22T11:00Z')
const clock=()=>t
const fightEvents=[]
const combat={
  handle(id,p,{rid}){fightEvents.push([id,p?.scope]);return {type:'combat',rid}},
  disconnect(id){fightEvents.push([id,'offline'])}
}
const w=new Meetings({clock,combat})
const messages=new Map()
function open(id,child=false){
  const events=[]
  const user=w.open({id,child},m=>events.push(structuredClone(m)))
  messages.set(user,events)
  return user
}
const act=(user,type,opts={})=>w.handle(user,{type,...opts})
const pos=(p,d,base=51.24,lon=22.5,level=0)=>act(p,'pose',{pose:{lat:base+d/6371008.8*180/Math.PI,lon,level,angle:0,lift:0,walking:true}})
const voice=(p,value=true)=>act(p,'voice',{value})
const ask=(a,b,kind='voice')=>act(a,'invite',{to:b.id,kind})
const vote=(a,yes=true,id=a.request.id)=>act(a,'answer',{yes,id})
const last=p=>messages.get(p).at(-1)
const speak=(p,mode,text)=>act(p,'speech',{mode,text})
const x=open('Gniewko'),y=open('Mira')
const frame=(d=10)=>{pos(x,0);pos(y,d);w.tick()}
voice(x);voice(y)
for(const lat of [51.24,-33.87,89.995]){
  pos(x,0,lat);pos(y,499.99,lat);w.tick()
  assert.equal(last(x).peers[0].id,y.id)
  assert.equal(last(x).peers.length,1)
  pos(y,500.01,lat);w.tick();assert.deepEqual(last(x).gone,[y.id])
}
// Cross Greenwich and ±180° in both directions. The first pair lies on two sides of the Y=0 grid seam.
for(const [a,b] of [[-.001,.001],[179.999,-179.999],[-179.999,179.999]]){
  t+=1000;pos(x,0,0,a);pos(y,0,0,b);w.tick()
  assert(Math.abs(last(x).peers[0].distance-222.39)<.1)
  pos(y,0,0,b,-1);w.tick();assert.deepEqual(last(x).gone,[y.id])
}
frame(201);ask(x,y);assert(!y.request)
frame();const signal=()=>act(x,'signal',{to:y.id,data:{kind:'ready',id:'a'}})
signal();assert.notEqual(last(y).type,'signal')
for(const duration of [30,30,300,300,0]){
  ask(x,y);w.tick();assert.equal(last(y).invite.expires,t+15000)
  vote(y,true,'wrong');assert(y.request);vote(y,false)
  const until=duration?t+duration*1000:Date.parse('2026-12-23T03:23Z')
  t=until-1;frame();ask(x,y);assert(!y.request)
  assert.equal(last(x).type,'notice')
  t++;frame()
}
ask(x,y);t+=15000;frame();assert(!y.request)
ask(x,y);assert(!y.request)
ask(y,x);vote(x);w.tick();assert(last(x).peers[0].voice)
signal();assert.equal(last(y).type,'signal')
t+=1200;frame();ask(x,y,'party');vote(y);assert(y.party.has(x))
frame(501);assert(last(x).gone.includes(y.id));signal();assert.notEqual(last(y).type,'signal')
t+=29000;frame();assert(last(x).peers[0].voice)
frame(550);t+=30001;frame();assert(!x.voice&&!y.voice&&x.party.has(y))
for(const [mode,d] of [['say',80],['whisper',10],['shout',150]]){
  t+=4000;frame(d-.01);speak(x,mode,'Tak');assert.equal(last(y).text,'Tak')
  t+=4000;frame(d+.01);speak(x,mode,'Nie');assert.notEqual(last(y).text,'Nie')
}
frame();act(x,'report',{to:y.id,reason:'abuse'})
assert.equal(w.reports.size,1)
act(x,'block',{to:y.id});w.tick();assert(!x.party&&!y.party)
assert(last(x).gone.includes(y.id))
w.close(y)
const z=open(y.id)
voice(z)
pos(z,12);w.tick();ask(z,x);assert(!x.request)
act(x,'unblock',{to:z.id});w.tick()
assert.equal(last(x).peers[0].name,z.name)
ask(z,x);vote(x);w.tick();assert(last(x).peers[0].voice)
act(x,'combat',{rid:'ok'});assert.equal(last(x).rid,'ok')
assert.deepEqual(fightEvents.at(-1),[x.id,'street'])
t+=3001
act(z,'signal',{to:x.id,data:{kind:'ready'}});assert.notEqual(last(x).type,'signal')
act(x,'combat',{rid:'stale'});assert.deepEqual(fightEvents.at(-1),[x.id,undefined])
w.tick();assert(last(x).gone.includes(z.id))
pos(x,0);pos(z,10);w.tick()
act(z,'pose',{pose:{lat:NaN,lon:123}});w.tick();assert(last(x).gone.includes(z.id))
pos(z,10);w.tick();w.close(z);w.tick()
assert(!x.voice&&!z.voice);assert(last(x).gone.includes(z.id))
act(z,'pose',{pose:{}});assert(!z.pos)
const kid=open('Test',true);pos(kid,20);voice(kid);assert(!kid.voiceEnabled)
speak(kid,'say','secret');assert.notEqual(last(x).text,'secret')
speak(kid,'quick','1');assert.equal(last(x).text,'1')
w.close(kid)
const start=messages.get(x).length
for(let n=0;n<40;n++){t+=250;pos(x,0);w.tick()}
assert(messages.get(x).length-start<=11)
w.close(x);w.tick();assert.equal(w.users.size,0)
const quota=new Meetings({clock,limit:16000})
const a=quota.open({id:'Gniewko'},()=>{}),b=quota.open({id:'Mira'},()=>{})
for(const p of [a,b]){
  quota.handle(p,{type:'voice',value:true})
  quota.handle(p,{type:'pose',pose:{lat:51,lon:22,angle:0,level:0,lift:0,walking:false}})
}
quota.handle(a,{type:'invite',kind:'voice',to:b.id})
quota.handle(b,{type:'answer',id:b.request.id,yes:true})
quota.tick();t+=800;quota.tick()
assert.equal(quota.budget.state.quality,'low')
t+=160;quota.tick();assert.equal(quota.budget.state.quality,'off')
assert(!a.voice&&!b.voice)
console.log('M37–44 sectors, boundaries, idle frames, 04:23 DST, refusal schedule, circles, stale inputs, cleanup, child and audio estimate OK')

// Two towns cross many independent sector boundaries over a simulated minute.
const towns=new Meetings({clock})
const views=Array.from({length:100},()=>new Set())
const seats=views.map((ids,i)=>towns.open({id:'hero'+i},m=>{
  if(m.type!=='state')return
  for(const id of m.gone)ids.delete(id)
  for(const q of m.peers)ids.add(q.id)
}))
for(let n=0;n<240;n++){
  for(const [i,p] of seats.entries()){
    const lat=(i%2===0?51.25:46.05)+(i%10)*.0001+n*.0001
    towns.handle(p,{type:'pose',pose:{lat,lon:i%2===0?22.56:14.51,angle:0,lift:0,walking:true,level:0}})
  }
  towns.tick()
  for(const [idx,ids] of views.entries()){
    assert.equal(ids.size,49)
    assert(!ids.has('hero'+idx))
    for(const id of ids)assert.equal(Number(id.substring(4))%2,idx%2)
  }
  t+=250
}
console.log('240 frames, 100 synthetic walkers split 50/50 between Lublin and Ljubljana, no cross-region peers')
