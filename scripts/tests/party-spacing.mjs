// Node 24, @electric-sql/pglite. All accounts and game tables are in memory.
import {PGlite} from '@electric-sql/pglite';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {promienM} from '../../src/scenes/Odstepy.ts';
import {combatHit,CombatReplica} from '../../src/party/combatProtocol.ts';
const db=new PGlite();
const sql=n=>readFileSync('docs/sql/'+n+'.sql','utf8');
const run=async(q,...p)=>(await db.query(q,p)).rows;
const val=async(...args)=>(await run(...args))[0].v;
const distance=(a,b)=>{const t=(a.lon-b.lon)*Math.PI/180;return 111195*Math.hypot(a.lat-b.lat,Math.atan2(Math.sin(t),Math.cos(t))*180/Math.PI*Math.cos((a.lat+b.lat)*Math.PI/360))};
const min=actors=>Math.min(...actors.flatMap((e,i)=>actors.slice(i+1).map(f=>distance(e,f))));
const pair=(a,b)=>assert.deepEqual(a.enemies,b.enemies);
const parties=async(key,cmd)=>(await val("select party_d02($1,'test',$2,$3) v",key,cmd,{level:5,outfit:{}})).party;
const call=async(key,cmd)=>(await val("select party_frame_d05($1,'test',$2,$3) v",key,cmd.partyId,JSON.stringify([cmd])))[0];
const move=async(key,pose)=>{
  await run("update party_d02_private.members set moved=now()-interval '2 seconds' where player=(select id from players where token=$1)",key);
  return parties(key,{op:'sync',pose:{...pose,level:0,lift:0,walking:false,angle:0}});
};
// Pin only D04's test clock. Slow WASM queries must not advance one reader
// into the next simulation step before the other can inspect the same frame.
let clock=Date.now();
const advance=async(ms=250)=>{
  clock+=ms;
  await run("select set_config('test.combat_clock',$1,false)",new Date(clock).toISOString());
  await run("update party_d02_private.members set moved=current_setting('test.combat_clock')::timestamptz");
};
async function test(label,point,count,kind,old=false){
 const a=crypto.randomUUID(),b=crypto.randomUUID();
 await run("insert into players(name,token) values('A',$1),('B',$2)",a,b);
 const room=await parties(a,{op:'create',goal:'walk'});
 await parties(b,{op:'join',code:room.invite.code});
 const position=(n,dx=0)=>({lat:point.lat+n/111195,lon:point.lon+dx/(111195*Math.cos(point.lat*Math.PI/180))});
 await move(a,point); const roster=await move(b,position(-4));
 await advance(0);
 const scope={partyId:room.id,groupKey:'ulica:'+label};
 const read={...scope,op:'read'};
 const create={...scope,...position(22),op:'start',wave:1,enemies:Array.from({length:count},(_,i)=>({...position(22),slot:'1/'+i,kind}))};
 const first=await call(a,create);
 assert.equal(first.enemies?.length,count,JSON.stringify(first.error));
 const start=min(first.enemies);
 pair(first,await call(b,{...create,enemies:create.enemies.toReversed()}));
 const ra=new CombatReplica(scope),rb=new CombatReplica(scope);
 const seat=roster.members.find(m=>m.self).seat;
 let low=Infinity, hits=0, warnings=0, prev=first;
 const track=[];
 const frame=foes=>foes.map(e=>[
   +((((e.lon-point.lon+540)%360)-180)*111195*Math.cos(point.lat*Math.PI/180)).toFixed(3),
   +((e.lat-point.lat)*111195).toFixed(3),e.state
 ]);
 track.push(frame(first.enemies));
 for(let i=0;i<32;i++){
   await advance();
   const x=await call(a,read),y=await call(b,read);
   pair(x,y);assert.equal(x.version,y.version);
   assert(ra.receive(x,1).applied && rb.receive(y,seat).applied);
   for(const [j,e] of x.enemies.entries()){
     assert.equal(e.lifeId,first.enemies[j].lifeId);
     if(prev.enemies[j].state==='windup'){
       warnings++;
       assert(distance(e,prev.enemies[j])<.001);
     }
     if(e.strike && prev.enemies[j].strike?.seq!==e.strike.seq)hits++;
   }
   low=Math.min(low,min(x.enemies));
   track.push(frame(x.enemies));
   prev=x;
 }
 console.log(label,{start,low,hits,warnings});
 mkdirSync('work/d07',{recursive:true});writeFileSync('work/d07/'+label+'.json',JSON.stringify(track));
 assert(hits>0 && warnings>0);
 if(!old) {
   const expected=2*promienM(kind==='warg'?1.3:kind==='szczur' ? 0.75 : 1)+1.5;
   assert(start>expected-.02 && low>expected-.1,JSON.stringify({label,expected,start,low}));
   const enemy=prev.enemies.toSorted((x,y)=>distance(x,point)-distance(y,point))[0];
   const cmd=combatHit(prev,enemy.lifeId);
   const one=await call(a,cmd);assert(one.ack?.damage>0,JSON.stringify(one.error));
   const duplicate=await call(a,cmd);assert(duplicate.ack.duplicate);
   const cmd2=combatHit(duplicate,enemy.lifeId);
   const two=await call(b,cmd2);assert(two.ack?.damage>0,JSON.stringify(two.error));
   const hp=r=>r.enemies.find(e=>e.lifeId===enemy.lifeId).hp;
   assert.equal(hp(two),enemy.hp-one.ack.damage-two.ack.damage);
   await parties(a,{op:'leave'});const next=await call(b,read);
   assert.equal(next.driver,seat);assert.equal(hp(next),hp(two));
   await move(b,position(160));
   for(let i=0;i<24;i++){await advance(500);prev=await call(b,read)}
   // A killed foe stays where it fell. Only survivors walk home.
   const alive=prev.enemies.filter(e=>e.hp>0);
   const fallen=prev.enemies.filter(e=>e.hp===0);
   assert.equal(alive.length+fallen.length,count);
   assert.equal(fallen.length,label==='dateline_ko'?1:0);
   for(const e of fallen){
     assert.equal(e.lifeId,enemy.lifeId);
     assert.equal(e.state,'dead');
     const hit=two.enemies.find(f=>f.lifeId===e.lifeId);
     assert.ok(hit.deathId);
     assert.equal(e.deathId,hit.deathId);
     assert(distance(e,hit)<.001);
   }
   assert(alive.every(e=>e.state==='idle'));
   const home=e=>distance(e,first.enemies.find(f=>f.lifeId===e.lifeId));
   console.log('return',label,alive.length,fallen.length,min(alive),Math.max(...alive.map(home)));
   assert(min(alive)>expected-.1);
   assert(alive.every(e=>home(e)<.1));
 }
 await parties(b,{op:'leave'});if(old)await parties(a,{op:'leave'});
}
try{
 await db.exec(`create role anon;create role authenticated;
 create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
 create function public._player_by_token(p_token text) returns public.players language sql as
 $$select p.* from public.players p where token=p_token$$;`);
 for(const f of ['party_d02','party_combat_d04','party_d05'])await db.exec(sql(f).replace("t:=clock_timestamp(); ms:=", "t:=current_setting('test.combat_clock')::timestamptz; ms:="));
 const pl={lat:51.25,lon:22.56},de={lat:52.52,lon:13.405};
 await test('old',pl,6,'bandyta',true);
 await test('old_berlin',de,6,'bandyta',true);
 await db.exec(sql('party_spacing_d07'));
 const scales=Object.fromEntries([...readFileSync('src/objects/Slime.ts','utf8').matchAll(/^  (\w+): \{.*?scale: ([\d.]+),/gm)].map(m=>[m[1],+m[2]]));
 const rows=await run('select kind,party_d02_private.foot_m(kind) as r from party_d02_private.combat_kind');
 for(const {kind,r} of rows)assert(Math.abs(r-promienM(scales[kind]))<1e-8,kind);
 console.log('scales',rows.length);
 await test('lublin',pl,6,'bandyta');
 await test('berlin',de,6,'bandyta');
 await test('south',{lat:-33.8688,lon:151.2093},4,'warg');
 // Exercise both ends of the stick's damage range in the disposable fixture.
 const maximum=await val("select hi as v from party_d02_private.combat_weapon where weapon='kijek'");
 await run("update party_d02_private.combat_weapon set hi=lo where weapon='kijek'");
 await test('dateline',{lat:0,lon:179.99999},12,'szczur');
 await run("update party_d02_private.combat_weapon set lo=$1,hi=$1 where weapon='kijek'",maximum);
 await test('dateline_ko',{lat:0,lon:179.99999},12,'szczur');
} catch(e){console.error(e.message,e.where,e.detail,e.position,e.stack?.slice(0,600));process.exitCode=1}
finally{await db.close()}
