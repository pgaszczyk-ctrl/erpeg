// Node 24, Vite and PGlite. Isolated PostgreSQL, no network or game accounts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { build } from 'vite';
import { createCombatRewards } from '../../src/party/combatRewards.ts';
const { PGlite } = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'.cache/d06',lib:{
  entry:{memory:'src/balans/pamiec.ts',xp:'src/balans/zapis.ts',loot:'src/content/stwory.ts'},
  formats:['es'],fileName:(_,name)=>name+'.mjs'}}});
const mem = await import('../../.cache/d06/memory.mjs');
const {zapiszExp} = await import('../../.cache/d06/xp.mjs');
const {ustawStwory} = await import('../../.cache/d06/loot.mjs');
ustawStwory({wilk:{exp:12,lup:[{co:'kiel',ile:3,szansa:100}]}});
const db = new PGlite();
const sql = name => readFileSync('docs/sql/'+name+'.sql','utf8');
const uuid = () => crypto.randomUUID();
const run = async (q,...params) => (await db.query(q,params)).rows;
const scalar = async (...args) => (await run(...args))[0].v;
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
`+sql('party_d02')+`
create table party_d02_private.combat_credit(realm text,death_id uuid,player uuid,
  enemy_key text,created_at timestamptz,primary key(realm,death_id,player));
`+sql('party_rewards_d06')+sql('party_rewards_d06'));
const tokens = Array.from({length:4},uuid);
const [a,b,far,absent] = tokens;
const death = {deathId:uuid(),enemyKey:'wilk|1|1/0|ulica:world:17'};
for (const token of tokens) {
  await run('insert into players(token,save) values($1,$2)',token,
    {wersjaExp:2,swiat:{generacja:token.slice(0,8),rew:0,nr:0,nrExtra:0}});
  if (token===a || token===b) await run(
    "insert into party_d02_private.combat_credit select 'test',$1,id,$2,now() from players where token=$3",
    death.deathId,death.enemyKey,token);
}
await db.exec('set role anon');
await assert.rejects(run('select * from party_d02_private.combat_receipt'),/permission denied/);
await assert.rejects(run('select * from party_d02_private.combat_credit'),/permission denied/);
const lookup = (token,realm='test',id=null,after=null) =>
  scalar('select public.party_rewards_d06($1,$2,$3,$4) v',token,realm,id,after);
const save = p => scalar('select public.party_save_d06($1,$2,$3,$4,$5) v',
  p.p_token,p.p_realm,JSON.stringify(p.p_claims),p.p_save,p.p_exp);
await assert.rejects(lookup(uuid()),/Sesja/);
for (const t of [far,absent]) assert.deepEqual(await lookup(t),[]);
assert.deepEqual(await lookup(a,'prod'),[]);
assert.deepEqual(Object.keys((await lookup(b))[0]).sort(),['at','deathId','enemyKey']);
let token=a, kills=0, exp=0, drops=[], quest=0, last, solo=0, lose=false;
const host = {realm:'test',token:()=>token,kills:()=>kills,next:mem.nastepnyWpisWalki,
  exp:zapiszExp,save:async()=>{solo++;return true},
  rpc:async (name,p)=>{
    if (name==='party_rewards_d06') return lookup(p.p_token,p.p_realm,p.p_death,p.p_after);
    assert.equal(name,'party_save_d06');
    last=structuredClone(p);
    const ok=await save(p);
    if(lose) throw Error('lost ACK');
    return ok;
  }};
const rewards=createCombatRewards(host);
const start=()=>{
  mem.wczytajSwiat({generacja:token.slice(0,8),dane:{},czas:Date.now()});
  exp=kills=quest=0; drops=[];
};
const snapshot=()=>structuredClone({wersjaExp:2,swiat:mem.zapiszSwiat(),stats:{kills:{wilk:kills}},quest});
const apply=()=>{
  const result=mem.wyplata({k:JSON.stringify(['ulica','world','17']),kind:'wilk',i:0,ile:1,fala:1},exp,()=>12);
  exp+=result.suma; drops.push(...result.lup); kills++;
  if(token===a) quest++; // only one hero has the matching objective
  return true;
};
const settle=(d=death)=>rewards.settle(d,'wilk','ruchy',apply);
start();
await rewards.capture()(a,snapshot(),0);
assert.equal(solo,1);
assert.equal(await settle({...death,enemyKey:'other'}),'unavailable');
assert.equal(await rewards.settle(death,'wilk','ruchy',()=>false),'skipped');
assert.deepEqual(await Promise.all([settle(),settle()]),['staged','duplicate']);
const send=rewards.capture(), data=snapshot();
for (const flag of ['refuse','fail']) {
  await assert.rejects(send(a,{...data,[flag]:true},exp),/failed/);
  assert.equal((await rewards.pending()).length,1);
  assert.equal(await settle(),'duplicate');
}
const good={...last,p_save:data};
assert.equal(good.p_exp,'12');
for(const change of [{p_realm:'prod'},{p_token:uuid()},{p_save:{...data,stats:{}}},
  {p_claims:[...good.p_claims,...good.p_claims]},{p_save:{...data,wersjaExp:1}},
  {p_save:{...data,swiat:{...data.swiat,ruchy:[]}}},
  {p_claims:[{...good.p_claims[0],enemyKey:'wrong'}]},
  {p_claims:[{...good.p_claims[0],deathId:uuid()}]}])
  await assert.rejects(save({...good,...change}));
await db.exec('reset role');
assert.equal(await scalar('select count(*)::int v from party_d02_private.combat_receipt'),0);
assert.equal(await scalar('select exp v from players where token=$1',a),'0');
await db.exec('set role anon');
lose=true;
await assert.rejects(send(a,data,exp),/lost ACK/);
lose=false;
assert.deepEqual(await rewards.pending(),[]);
assert.equal(await settle(),'duplicate');
assert.equal(await send(a,data,exp),true);
assert.equal(await settle(),'unavailable');
await assert.rejects(save({...good,p_claims:[{...good.p_claims[0],attempt:uuid()}]}),/already paid/);
assert.deepEqual([exp,kills,drops.filter(d=>d.co==='kiel'),quest],[12,1,[{co:'kiel',ile:3}],1]);
assert.deepEqual(await createCombatRewards(host).pending(),[]);
token=b; start();
assert.equal(await settle(),'staged');
assert.equal(await rewards.capture()(b,snapshot(),exp),true);
assert.deepEqual([exp,kills,drops.filter(d=>d.co==='kiel'),quest],[12,1,[{co:'kiel',ile:3}],0]);
await db.exec('reset role');
assert.equal(await scalar('select count(*)::int v from party_d02_private.combat_receipt'),2);
const second={deathId:uuid(),enemyKey:death.enemyKey};
await run("insert into party_d02_private.combat_credit select 'test',$1,id,$2,now() from players where token=$3",
  second.deathId,second.enemyKey,b);
await db.exec('set role authenticated');
const pending=settle(second);
token=absent;
await assert.rejects(pending,/session/);
token=b;
assert.equal(await rewards.settle(second,'wilk','extra',()=>{
  kills++; exp+=mem.extraExp(12,'wrog','wilk'); return true;
}),'staged');
await rewards.capture()(b,snapshot(),exp);
assert.deepEqual(await lookup(b),[]);
assert.equal(solo,1);
// Logout and re-login with a new token. Credits survive leader and room cleanup.
// No live members exist in this fixture. A paid death stays closed, a missed one is discoverable.
await db.exec('reset role');
const rotated=uuid();
await run('update players set token=$1 where token=$2',rotated,b);
await run("insert into party_d02_private.combat_credit select 'test',gen_random_uuid(),id,'wilk|1|1/0|spawn:'||i,now() from players cross join generate_series(1,33) i where token=$1",rotated);
await db.exec('set role anon');
await assert.rejects(lookup(b),/Sesja/);
assert.deepEqual(await lookup(rotated,'test',death.deathId),[]);
token=rotated;
const page=await rewards.pending(), more=await rewards.pending(page.at(-1));
assert.equal(page.length,32);
assert.equal(more.length,1);
assert.equal(new Set([...page,...more].map(c=>c.deathId)).size,33);
for(const credit of page.slice(0,2)) {
  assert.equal(await rewards.settle(credit,'wilk','extra',()=>{
    kills++; exp+=mem.extraExp(12,'wrog','wilk'); return true;
  }),'staged');
}
const batch=rewards.capture(), latest=snapshot();
await assert.rejects(batch(token,{...latest,fail:true},exp),/failed/);
const invalid=structuredClone(last);
delete invalid.p_save.fail;
invalid.p_claims[1].seq=invalid.p_claims[0].seq;
await assert.rejects(save(invalid),/unique/);
assert.equal((await rewards.pending()).length,32);
assert.equal(await batch(token,latest,exp),true);
assert.equal((await rewards.pending()).length,31);
await db.close();
console.log('D06 OK: D02 + credit, EXP v2, loot, kills, rollback, retries, session and realm');
