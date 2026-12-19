// Disposable local PostgreSQL only. Node 24 + pg. No game backend or live credentials.
import { Client } from 'pg';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { combatGroupKey, combatHit, CombatReplica } from '../../src/party/combatProtocol.ts';

const port=Number(process.env.D04_TEST_PORT);
assert(Number.isInteger(port) && port>1024 && port!==5432);
const db='d04_'+crypto.randomUUID().replaceAll('-','');
const connect=async database=>{
  const c=new Client({host:'127.0.0.1',user:'postgres',port,database});
  await c.connect();
  return c;
};
const admin=await connect('postgres');
const clients=[];
try {
  assert.equal((await admin.query("select count(*) from pg_roles where rolname in ('anon','authenticated')")).rows[0].count,'0');
  await admin.query('create role anon; create role authenticated');
  await admin.query('create database '+db);
  for(let i=0;i<4;i++) clients.push(await connect(db));
  const [owner,a,b,c]=clients;
  await owner.query(`
    create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
    create function public._player_by_token(p_token text) returns public.players language sql as
    $$select p.* from public.players p where token=p_token$$;
    revoke all on function public._player_by_token(text) from public;
  `);
  for(const name of ['party_d02','party_combat_d04']) {
    const sql=readFileSync(new URL('../../docs/sql/'+name+'.sql',import.meta.url),'utf8');
    try {await owner.query(sql)} catch(e) {console.error(sql.slice(e.position-90,+e.position+80));throw e}
  }
  for(const conn of [a,b,c]) {
    conn.key=crypto.randomUUID();
    await owner.query('insert into players(name,token) values($1,$2)',['Twin',conn.key]);
    await conn.query('set role anon');
  }
  const party=async(conn,cmd)=> (await conn.query("select party_d02($1,'test',$2,$3) as r",
    [conn.key,cmd,{level:999999,outfit:{}}])).rows[0].r.party;
  const call=async(conn,cmd,realm='test',token=conn.key)=>
    (await conn.query('select party_combat_d04($1,$2,$3) as r',[token,realm,cmd])).rows[0].r;
  const here={lat:51.25,lon:22.56}, far={lat:51.253,lon:22.56};
  const move=async(conn,p=here)=> {
    await owner.query("update party_d02_private.members set moved=now()-interval '2 seconds' where player=(select id from players where token=$1)",[conn.key]);
    return party(conn,{op:'sync',pose:{...p,level:0,lift:0,walking:false,angle:0}});
  };
  const room=await party(a,{op:'create',goal:'walk'});
  const scope={partyId:room.id,groupKey:combatGroupKey('ulica','world:cell:1')};
  const read={...scope,op:'read'};
  const start={...scope,op:'start',wave:1,...here,enemies:[{...here,kind:'bandyta',slot:'1/0'}]};
  const enemy=r=>r.enemies[0];
  const hit=s=>combatHit(s,enemy(s).lifeId);
  await move(a);
  const first=await call(a,start);
  assert.equal(enemy(first).hp,40);
  assert.equal((await call(a,{...hit(first),damage:10000})).error,'invalid');
  assert.equal((await call(a,read,'prod')).error,'denied');
  assert.equal((await call(a,read,'test',crypto.randomUUID())).error,'denied');
  await party(c,{op:'create',goal:'walk'});await move(c);
  assert.equal((await call(c,read)).error,'denied');
  await assert.rejects(c.query('select * from party_d02_private.combat_credit'),{code:'42501'});
  const cmd=hit(first);
  const x=await call(a,cmd);
  assert(x.ack.damage>=4 && x.ack.damage<=6);
  assert.equal((await call(a,hit(x))).error,'cooldown');
  await party(b,{op:'join',code:room.invite.code});
  await move(b,far);
  assert.equal((await call(b,hit(x))).error,'denied');
  await move(b,{...here,lat:51.251});
  assert.equal((await call(b,hit(x))).error,'range');
  const joined=await move(b);
  assert.equal((await call(b,{...start,enemies:[...start.enemies,...start.enemies]})).error,'invalid');
  const again=await call(b,start);
  assert.equal(enemy(again).lifeId,enemy(x).lifeId);
  assert.equal(enemy(again).hp,enemy(x).hp);
  const y=await call(b,hit(again));
  assert.equal(enemy(y).hp,40-x.ack.damage-y.ack.damage);
  const retry=await call(a,cmd);
  assert.equal(retry.ack.duplicate,true);
  assert.equal(enemy(retry).hp,enemy(y).hp);
  assert.equal((await call(a,{...hit(y),at:1})).error,'late');
  const advance=async()=>owner.query('update party_d02_private.combat_clock set ready=0;update party_d02_private.combat_site set tick=tick-500');
  await advance();
  const contested=[hit(y),hit(y)];
  const both=await Promise.all([call(a,contested[0]),call(b,contested[1])]);
  assert(both.every(s=>s.ack && !s.ack.duplicate));
  const wind=await call(b,read);
  assert.equal(enemy(wind).hp,enemy(y).hp-both[0].ack.damage-both[1].ack.damage);
  const dup=await Promise.all([call(a,contested[0]),call(b,contested[1])]);
  assert(dup.every(s=>s.ack.duplicate && enemy(s).hp===enemy(wind).hp));
  assert.equal(enemy(wind).state,'windup');
  await owner.query('update party_d02_private.combat_foe set ready=ready-750');
  await advance();
  const strike=await call(a,read);
  const replica=new CombatReplica(scope);
  const seat=enemy(strike).strike.seat;
  replica.receive(wind,seat);
  assert.equal(replica.receive(strike,seat).events.length,1);
  assert.equal(replica.receive(strike,seat).events.length,0);
  assert(!replica.receive(wind,seat).applied);
  // Force the last HP. Hold the room lock until both independent sessions have queued.
  await owner.query('update party_d02_private.combat_foe set hp=1;begin;select id from party_d02_private.rooms for update');
  const finish=[hit(strike),hit(strike)];
  const race=Promise.all([call(a,finish[0]),call(b,finish[1])]);
  await owner.query('select pg_sleep(0.05);commit');
  const results=await race;
  assert.equal(results.filter(r=>r.ack).length,1);
  assert.equal(results.filter(r=>r.error==='dead').length,1);
  assert(enemy(results[0]).deathId && enemy(results[0]).deathId===enemy(results[1]).deathId);
  assert(results.every(r=>enemy(r).hp===0 && enemy(r).eligible));
  const win=results.findIndex(r=>r.ack);
  assert((await call([a,b][win],finish[win])).ack.duplicate);
  assert.equal((await owner.query('select count(*) from party_d02_private.combat_credit')).rows[0].count,'2');
  await party(c,{op:'leave'});
  await party(c,{op:'join',code:room.invite.code});
  await move(c);
  assert.equal(enemy(await call(c,read)).eligible,false);
  await party(c,{op:'leave'});
  const wave={...start,wave:2,enemies:Array.from({length:4},(_,i)=>({...here,kind:'bandyta',slot:'2/'+i}))};
  assert.equal((await call(a,wave)).error,'wave');
  await owner.query('update party_d02_private.combat_site set next_at=next_at-5100');
  const two=await call(a,wave);
  assert.equal(two.wave,2);
  assert.deepEqual((await call(b,{...wave,enemies:wave.enemies.reverse()})).enemies,two.enemies);
  assert.equal((await call(b,hit(first))).error,'late');
  await advance();
  const wounded=await call(b,hit(two));
  assert(wounded.ack.damage>0);
  await party(a,{op:'leave'});
  await move(b);
  const resumed=await call(b,read);
  assert.equal(resumed.driver,joined.members.find(m=>m.self).seat);
  assert.equal(enemy(resumed).hp,enemy(wounded).hp);
  assert.equal((await call(a,read)).error,'denied');
  assert.equal((await call(b,{...scope,op:'reset'})).error,'nearby');
  await move(b,far);
  const reset=await call(b,{...scope,op:'reset'});
  assert.equal(reset.rank,1);
  assert(reset.closed);
  assert.equal(enemy(reset).lifeId,enemy(wounded).lifeId);
  assert(Math.abs(enemy(reset).hp/40-enemy(wounded).hp/ enemy(wounded).maxHp)<1e-6);
  // Independent Southern Hemisphere fixture. Bow, range, real movement and cooldown.
  const abroad={lat:-33.8688,lon:151.2093};
  await move(b,abroad);
  const ranged={...start,...abroad,groupKey:combatGroupKey('spawn','world:cell:2'),
    enemies:[{...abroad,lat:abroad.lat+.00026,kind:'warg',slot:'north'}]};
  const opened=await call(b,ranged);
  await advance();
  assert.equal((await call(b,hit(opened))).error,'range');
  await owner.query("update players set save=$1 where token=$2",[{equip:{bron:'luk'}},b.key]);
  const arrow=await call(b,hit(opened));
  assert(arrow.ack.damage>=6.6 && arrow.ack.damage<=8.8);
  assert(enemy(arrow).lat<ranged.enemies[0].lat);
  const delay=await owner.query("select ready from party_d02_private.combat_clock where player=(select id from players where token=$1)",[b.key]);
  assert.equal(Number(delay.rows[0].ready)-arrow.now,867);
  await advance();
  await owner.query("update party_d02_private.combat_foe set resistance='fizyczny',maximum=10000000000,hp=10000000000 where life=$1",[enemy(arrow).lifeId]);
  const resist=await call(b,hit(arrow));
  assert(resist.ack.damage>=.33 && resist.ack.damage<=.44 && enemy(resist).hp>9999999999);
  await owner.query("update party_d02_private.members set moved=now()-interval '7 seconds'");
  assert.equal((await call(b,{...read,groupKey:ranged.groupKey})).error,'denied');
  await move(b,abroad);
  const reconnected=await call(b,ranged);
  assert.equal(enemy(reconnected).lifeId,enemy(resist).lifeId);
  assert.equal(enemy(reconnected).hp,enemy(resist).hp);
  const burn={...hit(reconnected),effect:'burn'};
  const ticked=await call(b,burn);
  assert(ticked.ack.damage>0 && ticked.ack.damage<.06);
  assert.equal((await call(b,burn)).ack.duplicate,true);
  assert.equal((await call(b,{...hit(ticked),effect:'burn'})).error,'cooldown');
  await advance();
  const strong=await call(b,{...hit(ticked),effect:'heavy'});
  assert(strong.ack.damage>=.726 && strong.ack.damage<=.968);
  console.log('OK: room isolation, simultaneous finish, credits, replay, AI, waves, reconnect and retreat');
} finally {
  await Promise.all(clients.map(c=>c.end()));
  if(clients.length) {
    await admin.query('drop database '+db);
    await admin.query('drop role anon;drop role authenticated');
  }
  await admin.end();
}
