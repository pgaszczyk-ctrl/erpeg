// Node 24, PGlite. Isolated migrations, no live database.
import {START_X,plan} from '../../src/astral/cave.ts';
import {motion,danger} from '../../src/astral/motion.ts';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validCode} from '../../src/party/protocol.ts';
const {PGlite} = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
await db.exec(`
create role anon;
create role authenticated;
create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,
  save jsonb,exp text default '0');
create function public._player_by_token(p_token text) returns public.players language sql as
$$select p.* from public.players p where p.token=p_token$$;
create schema exp1129;
create function exp1129.zablokuj_token(t text) returns public.players language plpgsql as $$
declare p public.players;
begin
 select * into p from public.players where token=t for update;
 if not found then raise exception 'Sesja wygasła'; end if;
 return p;
end $$;
-- Contract double: preserve revision and exact retry, simulate a failed write
-- after modifying players. D06 must roll back BOTH tables even on false.
create function public.save_game_v2(t text,s jsonb,x text) returns boolean language plpgsql as $$
declare p public.players;
begin
 p:=exp1129.zablokuj_token(t);
 if p.save=s and p.exp=x then return true; end if;
 if (s#>>'{swiat,rew}')::int <= (p.save#>>'{swiat,rew}')::int then raise exception 'stale'; end if;
 update public.players set save=s,exp=x where id=p.id;
 if s?'fail' then raise exception 'failed'; end if;
 return not (s?'refuse');
end $$;
`);
const tokens = new Map();
for (const name of ['Jam','Arceus','Sol','Mira']) {
  tokens.set(name,crypto.randomUUID());
  await db.query('insert into public.players(name,token) values($1,$2)',[name,tokens.get(name)]);
}
await db.exec(fs.readFileSync('docs/sql/party_d02.sql','utf8'));
for(const file of ['party_combat_d04','party_rewards_d06','party_d05'])
  await db.exec(fs.readFileSync('docs/sql/'+file+'.sql','utf8'));
await db.exec(fs.readFileSync('docs/sql/party_d07.sql','utf8'));
const pose={lat:51,lon:20,angle:0,walking:false,level:0,lift:0};
const gate={lat:51.001,lon:20};
const realm=process.env.PARTY_TEST?'test':'prod';
async function party(name,cmd){
  const q=await db.query('select public.party_d02($1,$2,$3,$4) as a',[tokens.get(name),realm,cmd,{level:1,outfit:{}}]);
  return q.rows[0].a;
}
const a='Jam',b='Arceus';
const {party:room}=await party(a,{op:'create',goal:'rift'});
assert(validCode(room.invite.code));
let id=null;
async function go(name,op,data={}){
  const q=await db.query('select public.party_d07($1,$2,$3,$4) as a',[tokens.get(name),realm,room.id,{op,id,...data}]);
  return q.rows[0].a;
}
await party(a,{op:'sync',pose});
assert.equal(await go(a,'open',{gate}),null);
await party(b,{op:'join',code:room.invite.code});
assert.equal(await go(b,'open',{gate}),null);
assert.equal(await go(a,'open',{gate:pose}),null);
// Exercise the real random draw and the generation lock. Never reseed in the game.
const rolls={Flor:0,Oby:0,Gryzel:0};
await db.query('select setseed(0.237)');
for(let trial=0;trial<90;trial++){
  if(trial%15===0)await party(a,{op:'sync',pose});
  const gateRun=await go(a,'open',{gate});id=gateRun.id;
  assert.equal(gateRun.seed%4,gateRun.demon==='Flor'?2:0);
  assert.equal((await go(b,'read')).demon,gateRun.demon);
  const reopened=await go(a,'open',{gate});
  assert.equal(reopened.id,id);assert.equal(reopened.demon,gateRun.demon);
  rolls[gateRun.demon]++;
  assert.equal(await go(a,'close'),null);
}
assert(Object.values(rolls).every(n=>n>0));console.log('90 shared gates',rolls);
const r=await go(a,'open',{gate});
assert.equal(r.stage,'gate'); id=r.id;
assert(['Gryzel','Oby','Flor'].includes(r.demon));assert.equal(r.seed%4,r.demon==='Flor'?2:0);
assert.equal((await go(b,'read')).demon,r.demon);
assert.equal((await go(b,'open',{gate})).id,id);
assert.equal((await go(a,'enter')).stage,'gate');
await new Promise(r=>setTimeout(r,500));
await party(a,{op:'sync',pose:{...pose,...gate}});
const ask=await go(a,'enter');
assert.equal(ask.end-ask.now,15000);
assert.equal((await go(b,'no')).stage,'gate');
await go(a,'enter');
await db.exec("update party_d02_private.rift set data=jsonb_set(data,'{end}','0')");
const start=await go(a,'read');
assert.equal(start.stage,'run');
assert.equal(start.hp,240);
assert(start.mobs.length>=6&&start.mobs.length<=7);
assert(Object.values(start.squad).every(p=>p.x===START_X));
assert.equal(start.mobs[0].x,START_X+200);
assert.equal(start.mobs.at(-1).x,-200);
assert(start.mobs.every(m=>plan(start.seed).depth(m.x,0)>1));
const seats=Object.keys(start.squad);
const strike=(p,seq,damage,idx=-1,x=-18)=>go(p,'step',{x,y:0,hp:18,damage,idx,seq});
assert.equal((await strike(a,1,6)).hp,240);
async function set(s){
  await db.query("update party_d02_private.rift set data=$1",[s]);
}
for(const k of seats)Object.assign(start.squad[k],{x:start.mobs[0].x,y:0});
await set(start);
let s=await strike(a,1,5,0,start.mobs[0].x);
assert.equal(s.mobs[0].hp,start.mobs[0].hp-5);
s=await strike(b,1,20,0,start.mobs[0].x);
assert.equal(s.mobs[0].hp,0);
for(const k of seats)Object.assign(s.squad[k],{x:-18,y:0});
await set(s);
s=await go(a,'read');
assert(s.roar && !s.boss);
const roaring=await go(b,'read');
assert.equal(roaring.roar,s.roar);assert(!roaring.boss);
{
  const open=async age=>(await db.query('select party_d02_private.flor_open($1) as v',[age])).rows[0].v;
  for(const ms of [0,6999,7000,11999,12000,13999,14000,18999,19000,21000,28000])
    assert.equal(await open(ms),ms>=7000&&ms%7000<5000);
  const base=structuredClone(s);base.demon='Flor';base.roar=Date.now()-4000;
  await set(base);
  const first=await go(a,'read');
  assert.equal(first.wave,0);assert(!first.school);assert.equal(first.florAt,first.boss.start);
  assert.equal((await strike(a,2,100)).hp,220);
  assert.equal((await strike(a,2,100)).hp,220);
  const jump=async(age)=>{
    const z=await go(a,'read');z.florAt=Date.now()-age;
    for(const h of Object.values(z.squad))h.seen=Date.now();
    await set(z);return go(a,'read');
  };
  let l=await jump(7200);
  assert.equal(l.wave,1);assert.equal(l.school.filter(Boolean).length,13);
  assert.equal((await strike(b,2,100)).hp,120);
  const take=(p,wave,mask)=>go(p,'step',{x:-18,y:0,hp:18,catch:mask,wave});
  await Promise.all([take(a,1,1),take(b,1,1)]);
  for(const p of [a,b])assert.equal((await go(p,'read')).school.filter(Boolean).length,12);
  await take(b,1,8191);assert.equal((await go(a,'read')).school.filter(Boolean).length,0);
  await jump(12100);assert.equal((await strike(a,3,100)).hp,100);
  for(const wave of [2,3,4]){
    l=await jump(7000*wave+150);assert.equal(l.wave,wave);
    assert.equal(l.school.filter(Boolean).length,13);
    assert.equal((await take(a,wave-1,8191)).school.filter(Boolean).length,13);
    assert.equal((await take(b,wave,3)).school.filter(Boolean).length,11);
  }
  l=await go(a,'read');l.school[3]=[-180,0];l.schoolTick=Date.now();await set(l);
  const slow=await take(a,4,0),who=Object.values(slow.squad).find(h=>h.slowed);
  assert.equal(who.slowed-slow.now,600);
  assert.equal(Object.values((await take(a,4,0)).squad).find(h=>h.slowed).slowed,who.slowed);
  assert.equal((await db.query('select count(*) as n from party_d02_private.combat_credit')).rows[0].n,0);
  const victory=await strike(b,3,150);assert.equal(victory.stage,'win');assert(!victory.school);
  assert.equal((await db.query("select * from party_d02_private.combat_credit where enemy_key like 'Flor|%'")).rows.length,2);
  console.log('Flor OK: 20/100, 4 waves of 13, simultaneous and stale hits, slow, victory, 2 credits.');
  await db.exec("delete from party_d02_private.combat_credit where enemy_key like 'Flor|%'");
}
for(const h of Object.values(s.squad))h.seen=Date.now();
s.demon='Gryzel';s.roar-=3300;
await set(s);
s=await go(a,'read');
assert.deepEqual(s.boss.from,{x:0,y:0});
console.log('Shared opening roar before first attack OK');
// Exercise both decks independently on this same two-client arena.
let last=-1,from=s.boss.from;
for(let round=0;round<12;round++){
  const group=new Set();
  for(let i=0;i<7;i++){
    const m=s.boss;
    assert.deepEqual(m.from,from);
    assert.notEqual(m.attack,last);
    assert(Math.hypot(m.to.x,m.to.y)<=55.001);
    const end=motion(m,m.start+2050);
    assert(Math.hypot(end.x-m.to.x,end.y-m.to.y)<.001);
    assert(end.shapes.every(shape=>!danger(shape,{x:300,y:0})));
    assert(end.shapes.some(shape=>danger(shape,m.target)));
    group.add(m.attack);last=m.attack;from=m.to;
    s.boss.start=0;
    for(const k of seats) s.squad[k].seen=Date.now();
    await set(s);s=await go(b,'read');
  }
  assert.equal(group.size,7);
}
assert.equal((await strike(a,2,6.5)).hp,233.5);
assert.equal((await strike(a,2,6.5)).hp,233.5);
assert.equal((await strike(b,2,7)).hp,226.5);
const beforeOby=structuredClone(s);
delete beforeOby.boss;delete beforeOby.pool;
beforeOby.demon='Oby';beforeOby.roar=Date.now()-4000;
let oby=beforeOby,prev=-1;
for(let round=0;round<12;round++){
  const attacks=new Set();
  for(let i=0;i<5;i++){
    for(const h of Object.values(oby.squad))h.seen=Date.now();
    if(oby.boss)oby.boss.start=0;
    await set(oby);oby=await go(a,'read');
    assert.equal(oby.demon,'Oby');
    assert.equal((await go(b,'read')).boss.attack,oby.boss.attack);
    assert.notEqual(oby.boss.attack,prev);prev=oby.boss.attack;
    assert(prev>=0&&prev<5);attacks.add(prev);
  }
  assert.equal(attacks.size,5);
}
console.log('Oby OK: 60 shared moves, 12 complete decks');
await set(oby);
assert.equal((await strike(a,2,6.5)).hp,233.5);
assert.equal((await strike(b,2,7)).hp,226.5);
for(const p of [a,b])assert.equal((await strike(p,3,240)).stage,'win');
assert.equal((await db.query("select * from party_d02_private.combat_credit where enemy_key like 'Oby|%'")).rows.length,2);
await go(a,'leave');assert.equal(await go(b,'leave'),null);
// The leader may open a fresh instance. An old action cannot start it.
await party(a,{op:'sync',pose:{...pose,...gate}});
const second=await go(a,'open',{gate:pose});
assert.notEqual(second.id,id);
assert.equal((await go(a,'enter')).stage,'gate');
id=second.id;
await new Promise(r=>setTimeout(r,150));
await party(a,{op:'sync',pose});
assert.equal((await go(a,'enter')).stage,'ask');
assert.equal((await go(a,'yes')).stage,'ask');
assert.equal((await go(b,'yes')).stage,'run');
await go(b,'leave');
assert.equal(await go(a,'leave'),null);
assert.equal((await db.query('select * from party_d02_private.combat_credit')).rows.length,2);
assert.equal((await db.query("select public.party_d07($1,$4,$2,$3) as a",[tokens.get(a),room.id,{op:'read'},realm==='prod'?'test':'prod'])).rows[0].a,null);
// New four-seat instance. Apply D07 again to exercise the in-place local update.
await db.exec(fs.readFileSync('docs/sql/party_d07.sql','utf8'));
const four=[a,b,'Sol','Mira'];
for(const name of four.slice(2))assert((await party(name,{op:'join',code:room.invite.code})).party);
await party(a,{op:'sync',pose});
id=(await go(a,'open',{gate})).id;
await new Promise(r=>setTimeout(r,500));
await party(a,{op:'sync',pose:{...pose,...gate}});
await go(a,'enter');
let group;
for(const name of four)group=await go(name,'yes');
group.demon="Gryzel";assert.equal(group.max,480);
assert.equal(Object.keys(group.squad).length,4);
const lash={seq:10,attack:3,start:Date.now()-2170,from:{x:-2,y:0},target:{x:-23,y:0},to:{x:0,y:0}};
const report={seq:10,x:-23,y:0,before:18,after:15};
const step=(name=a,d=report,extra={})=>go(name,'step',{x:-23,y:0,hp:d.after,leech:d,...extra});
async function reset(hp,move=lash,age=2180,extra={}){
  for(const hero of Object.values(group.squad))Object.assign(hero,{x:-23,y:0,hp:18,seen:Date.now()-225});
  await set({...group,hp,boss:{...move,start:Date.now()-age},...extra});
}
await reset(300);
assert.equal((await step(a,{...report,seq:9})).hp,300);
assert.equal((await step(a,{...report,after:18})).hp,300);
assert.equal((await step(a,{...report,y:9})).hp,300);
assert.equal((await step(a,{...report,x:0})).hp,300);
await reset(300,lash,2180,{demon:'Oby'});assert.equal((await step()).hp,300);
await reset(300,lash,1000);assert.equal((await step()).hp,300);
await reset(300,{...lash,attack:5});assert.equal((await step()).hp,300);
await reset(300);
for(const [i,name] of four.entries()){
  const data=await step(name);
  assert.equal(data.hp,307+7*i);
  assert.equal(data.absorbed,7*(i+1));
  assert.equal((await step(name)).hp,data.hp);
}
assert.equal((await go(b,'read')).hp,328);
await reset(477.5);
assert.equal((await step()).hp,480);
assert.equal((await step()).absorbed,2.5);
await reset(480);
assert.equal((await step()).absorbed,0);
assert.equal((await step(a,report,{seq:1,damage:15,idx:-1})).hp,465);
assert.equal((await step()).hp,465);
await reset(300);
assert.equal((await step(a,report,{seq:1,damage:4,idx:-1})).hp,303);
assert.equal((await step(a,report,{seq:1,damage:4,idx:-1})).hp,303);
await reset(300,{...lash,seq:11,attack:2},250,{lastLash:{...lash,start:Date.now()-3550}});
assert.equal((await step()).hp,307);
await reset(300,{...lash,seq:11,attack:2},2100,{lastLash:{...lash,start:Date.now()-5500}});
assert.equal((await step()).hp,300);
await reset(300);
assert.equal((await go('Mira','leave',{leech:{...report,after:0}})).hp,307);
assert.equal((await step('Mira')).hp,307);
await reset(1);
assert.equal((await strike(a,1,7,-1,-23)).stage,'win');
assert.equal((await step(b)).hp,0);
// Exercise the SQL centreline against the actual game function for every arm.
const samples=[];
for(let seq=1;seq<=14;seq++){
  const m={...lash,seq,target:{x:23*Math.cos(seq),y:23*Math.sin(seq)}};
  const {shapes}=motion(m,m.start+2050);
  for(const shape of shapes)for(const d of [7,15,23,36,49,53])for(const offset of [-4,0,3]){
    const a=shape.angle,p={x:d*Math.cos(a)-offset*Math.sin(a),y:d*Math.sin(a)+offset*Math.cos(a)};
    samples.push({m,...p,expected:shapes.some(s=>danger(s,p))});
  }
}
const mismatches=await db.query('select count(*) as n from jsonb_to_recordset($1::jsonb) as r(m jsonb,x float8,y float8,expected boolean) where expected is distinct from party_d02_private.tendril_contact(m,x,y)',[JSON.stringify(samples)]);
assert.equal(Number(mismatches.rows[0].n),0);
console.log('Life leech OK: 300 to 328, 4 players, replay, dodge, cap at 480, damage and heal, delayed ack, retreat, no resurrection, '+samples.length+' contact samples');
console.log('PGlite OK · 84 moves / 12 draws, retry, shared health, 2 credits');await db.close();
