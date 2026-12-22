import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {AttackCursor,dziennikAtakow,validHistoria,enqueueAttacks,nextAttack,kierunekAtaku,ATAK_LIMIT,ATAK_HISTORIA_MS} from '../../src/party/atak.ts';
const kinds=['cios','mocny','luk','czar'];
const angles=[Math.PI, Math.PI/2, 0, -Math.PI/2];
let stream=0;
const newStream=()=> (++stream).toString(16).padStart(16,'0');
const make=()=>dziennikAtakow(newStream);
const signature=events=>events.map(e=>[e.kind,e.angle]);
const wire=h=>JSON.parse(JSON.stringify(h));
function pose(sender,t) {const attacks=sender.historia(t,k=>+k.toFixed(4)); return attacks?wire({attacks}):{};}
const actual=kinds.map((k,i)=>[k,+angles[i].toFixed(4)]);
// Reproduce the exact counter-jump logic from the reviewed world.ts, on its old input.
const lastAttack=1, legacy={attack:4,attackKind:'czar',attackAngle:-1.5708};
const diff=(legacy.attack-lastAttack+999999)%999999;
const old=Array.from({length:diff},()=>[legacy.attackKind,legacy.attackAngle]);
assert.notDeepEqual(old,actual.slice(1));
console.log('OLD confirmed: '+JSON.stringify(old)+' instead of '+JSON.stringify(actual.slice(1)));
// Every ordered pair of distinct players is checked at each group size.
for(const n of [2,4,8]) {
  const senders=Array.from({length:n},make);
  const cursors=Array.from({length:n},()=>Array.from({length:n},()=>new AttackCursor()));
  const queues=Array.from({length:n},()=>Array.from({length:n},()=>[]));
  for(let r=0;r<n;r++)for(let s=0;s<n;s++)if(r!==s)cursors[r][s].receive({},0,0);
  for(let s=0;s<n;s++)for(let j=0;j<4;j++)senders[s].zapisz(kinds[(j+s)%4],angles[(j+s)%4],100+j*120);
  const expected=s=>Array.from({length:4},(_,j)=>actual[(j+s)%4]);
  // First sender pose packet is lost; next contains all four distinct events.
  const oldSnapshots=senders.map(s=>pose(s,470));
  const reports=senders.map(s=>pose(s,650));
  for(let r=0;r<n;r++)for(let s=0;s<n;s++)if(r!==s) {
    const cursor=cursors[r][s], queue=queues[r][s], delay=[0,80,300,900][(r+s)%4];
    const t=650+delay;
    const received=cursor.receive(reports[s],t,delay);
    assert.deepEqual(signature(received),expected(s));
    enqueueAttacks(queue,received,t);
    // Duplicate and reordered reports must not append anything.
    enqueueAttacks(queue,cursor.receive(reports[s],t+1,delay+1),t+1);
    enqueueAttacks(queue,cursor.receive(oldSnapshots[s],t+2,delay+182),t+2);
    assert.equal(queue.length,4);
    const shown=[]; let playAt=t;
    for(let i=0;i<4;i++){const e=nextAttack(queue,playAt);assert(e);shown.push(e);playAt+=420;}
    assert.deepEqual(signature(shown),expected(s));
    for(let q=0;q<4;q++)for(let i=0;i<shown.length;i++) {
      const angle=shown[i].angle;
      assert.equal(kierunekAtaku(angle,0,q),(kierunekAtaku(angle,0,0)-4*q+16)%16);
      assert.equal(kierunekAtaku(angle,Math.PI/2,q),(kierunekAtaku(angle,0,q)+4)%16);
    }
    assert.equal(nextAttack(queue,playAt),undefined);
    // Recreated actor, retained cursor; no historical duplicates.
    assert.deepEqual(cursor.receive(reports[s],t+1000,delay+1000,true),[]);
  }
  // A fresh hit after brief connection loss survives. A stale hit after a long loss does not.
  for(const s of senders)s.zapisz('mocny',.33,1800);
  for(let r=0;r<n;r++)for(let s=0;s<n;s++)if(r!==s){
    const c=cursors[r][s];
    assert.deepEqual(signature(c.receive(pose(senders[s],1900),2300,400)),[['mocny',.33]]);
    senders[s].historia(2400); // no mutation except prune
  }
  const delayed=senders.map(s=>pose(s,2000));
  for(let r=0;r<n;r++)for(let s=0;s<n;s++)if(r!==s)assert.deepEqual(cursors[r][s].receive(delayed[s],7000,5000),[]);
  // Sender reload = new stream, sequence starts at one, old packets ignored.
  for(const s of senders){s.reset();s.zapisz('luk',-.9,7100);}
  for(let r=0;r<n;r++)for(let s=0;s<n;s++)if(r!==s){
    const c=cursors[r][s];
    assert.deepEqual(signature(c.receive(pose(senders[s],7200),7300,100,true)),[['luk',-.9]]);
    assert.deepEqual(c.receive(delayed[s],7301,0),[]);
  }
  console.log(`PASS ${n} clients: ${n*(n-1)} ordered pairs, mixed series, directions, loss, 0–900 ms delay, duplicate, reordered, reconnect, reload`);
}
// Fresh entrant should not see the entire previous fight.
const fresh=make();fresh.zapisz('cios',0,0);fresh.zapisz('luk',1,800);
assert.deepEqual(signature(new AttackCursor().receive(pose(fresh,900),900,0)),[['luk',1]]);
assert.deepEqual(new AttackCursor().receive(pose(fresh,900),1400,500),[]);
assert.equal(fresh.historia(800+ATAK_HISTORIA_MS),undefined);
// A delayed mixed snapshot retains only events younger than the transport TTL.
const late=make();late.zapisz('cios',0,0);late.zapisz('mocny',.2,400);late.zapisz('luk',.4,800);
const lc=new AttackCursor();lc.receive({},0,0);
assert.deepEqual(signature(lc.receive(pose(late,1000),3100,2100)),[['mocny',.2],['luk',.4]]);
assert.deepEqual(lc.receive(pose(late,1100),3200,2100),[]);
for(let d=0;d<16;d++)for(let q=0;q<4;q++) {
  const angle=d*Math.PI/8;assert.equal(kierunekAtaku(angle,0,q),(d-4*q+16)%16);
}
// A fresh burst delivered close to the transport limit still has time to play
// on a slow client. An identical burst received after that limit stays stale.
const burst=make();
for(let i=0;i<4;i++)burst.zapisz(kinds[i],angles[i],60*i);
const lagged=new AttackCursor();lagged.receive({},0,0);
const buffered=lagged.receive(pose(burst,1000),2800,1800);
for(let i=0;i<4;i++)assert.equal(nextAttack(buffered,2800+i*750)?.kind,kinds[i]);
assert.deepEqual(lagged.receive(pose(burst,1000),2900,1900),[]);
const stale=new AttackCursor();stale.receive({},0,0);
assert.deepEqual(stale.receive(pose(burst,1000),3200,2200),[]);
// Legacy no fabricated copies, wrap and delayed stale duplicate.
const legacyCursor=new AttackCursor();legacyCursor.receive({},0,0);
assert.equal(legacyCursor.receive({attack:999998,attackKind:'cios',attackAngle:0},1,0).length,1);
assert.deepEqual(signature(legacyCursor.receive({attack:2,attackKind:'luk',attackAngle:1},2,0)),[['luk',1]]);
assert.deepEqual(legacyCursor.receive({attack:999998,attackKind:'cios',attackAngle:0},3,0),[]);
// Overflow is bounded and keeps newest actual events; stale pending events never play.
const spam=make();for(let i=0;i<20;i++)spam.zapisz(kinds[i%4],i/20,i*10);
const h=spam.historia(200);assert.equal(h.events.length,8);assert.equal(h.events[0][0],13);assert(validHistoria(h));
const cursor=new AttackCursor();cursor.receive({},0,0);const queue=[];
enqueueAttacks(queue,cursor.receive({attacks:h},200,0),200);assert.equal(queue.length,8);
spam.zapisz('czar',0,210);enqueueAttacks(queue,cursor.receive(pose(spam,210),210,0),210);
assert.equal(queue.length,8);assert(queue[0].id.endsWith(':14'));
assert.equal(nextAttack(queue,5000),undefined);assert.equal(queue.length,0);
// Invalid peer data must not enter the renderer.
for(const bad of [null,[],{}, {...h,extra:1},{...h,stream:'x'},{...h,events:[]},{...h,events:[...h.events,h.events[0]]},
  {...h,events:[[1,'fire',0,0]]},{...h,events:[[1,'cios',Infinity,0]]},{...h,events:[[1,'cios',0,-1]]},
  {...h,events:[[1,'cios',0,3001]]},{...h,events:[[1,'cios',0,0],[1,'luk',0,0]]},
  {...h,events:[[2,'cios',0,0],[1,'luk',0,0]]},{...h,events:[[1,'cios',0,0],[2,'luk',0,1]]}])assert(!validHistoria(bad));
// Worst-case approximate JSONB wire representation (Postgres adds spaces after delimiters).
const p={op:'sync',pose:{lat:-89.9999999,lon:-179.9999999,angle:-3.1416,lift:-127.99,level:-1,walking:false,attack:999999,attackKind:'mocny',attackAngle:-3.1416,
  attacks:{stream:'ffffffffffffffff',events:Array.from({length:8},(_,i)=>[999992+i,'mocny',-3.1416,2999-i])}}};
const bytes=v=>Buffer.byteLength(JSON.stringify(v));
const jsonbEstimate=Buffer.byteLength(JSON.stringify(p).replace(/([,:])/g,'$1 '));
assert(jsonbEstimate<1024);const {attacks,...legacyPose}=p.pose;
console.log('Max sync command:',bytes(p),'B compact, ~'+jsonbEstimate+' B JSONB, delta',bytes(p)-bytes({op:'sync',pose:legacyPose}),'B');
// CPU of only the history layer (not GPU, SQL or browser FPS).
const reps=100000;const sample=pose(spam,220);const c=new AttackCursor();const t0=performance.now();
for(let i=0;i<reps;i++)c.receive(sample,220,0);
console.log('Duplicate snapshot validation/dedup:',reps,'calls,', (performance.now()-t0).toFixed(1),'ms');
console.log('D08 transport regressions PASS');
