// Disposable local DB only. PostgreSQL functions are loaded verbatim from the project.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite')
const db=new PGlite()
const migrate=name=>db.exec(readFileSync(new URL('../../docs/sql/'+name+'.sql',import.meta.url),'utf8'))
try{
 await db.exec(`create role anon;create role authenticated;
 create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
 create function public._player_by_token(p_token text) returns public.players language sql as
 $$select p.* from public.players p where token=p_token$$;`)
 for(const f of ['party_d02','party_combat_d04','party_d05'])await migrate(f)
 await db.exec('alter table party_d02_private.combat_credit add column xp_weights jsonb')
 await migrate('monster_exp_147')
 const add=async()=>{const token=crypto.randomUUID()
   const {rows:[{id}]}=await db.query("insert into players(name,token) values('Twin',$1) returning id",[token])
   return {id,token}}
 const a=await add(),b=await add(),c=await add()
 const party=async(p,cmd)=>(await db.query("select public.party_d02($1,'prod',$2,$3) as r",[p.token,cmd,{level:1,outfit:{}}])).rows[0].r.party
 const room=await party(a,{op:'create',goal:'walk'})
 const here={lat:51.25,lon:22.56}
 const scope={partyId:room.id,groupKey:'ulica:world:cell:1'}
 const call=async(p,cmd)=>(await db.query("select public.party_combat_d04($1,'prod',$2) as r",[p.token,cmd])).rows[0].r
 const batch=async(p,cmds)=>(await db.query("select public.party_frame_d05($1,'prod',$2,$3::jsonb) as r",[p.token,room.id,JSON.stringify(cmds)])).rows[0].r
 for(const p of [a,b,c]){
   if(p!==a)await party(p,{op:'join',code:room.invite.code})
   await party(p,{op:'sync',pose:{...here,level:0,lift:0,walking:false,angle:0}})
 }
 const first=await call(a,{...scope,op:'start',wave:1,...here,enemies:[{...here,kind:'bandyta',slot:'1/0'}]})
 const lifeId=first.enemies[0].lifeId
 const hit=(effect='normal')=>({...scope,op:'hit',lifeId,actionId:crypto.randomUUID(),at:Date.now(),effect})
 const initial=hit(),ack1=(await call(a,initial)).ack
 assert(ack1.damage>0)
 assert((await call(a,initial)).ack.duplicate)
 const tick=(await call(a,hit('burn'))).ack
 assert(tick.damage>0)
 const ack2=(await call(b,hit())).ack
 assert(ack2.damage>0)
 await party(b,{op:'leave'})
 await db.query("update party_d02_private.combat_foe set hp=0.123456 where life=$1",[lifeId])
 const finish=hit('heavy')
 const [killed,retry]=await batch(c,[finish,finish])
 assert.equal(killed.ack.damage,0.123456)
 assert.equal(retry.ack.duplicate,true)
 assert.equal(killed.enemies[0].hp,0)
 const expected={[a.id]:Math.round((ack1.damage+tick.damage)*1e6),[b.id]:Math.round(ack2.damage*1e6),[c.id]:123456}
 const {rows}=await db.query("select player,xp_weights from party_d02_private.combat_credit where death_id=$1",[killed.enemies[0].deathId])
 assert.equal(rows.length,2)
 for(const row of rows){
   assert.notEqual(row.player,b.id)
   assert.deepEqual(row.xp_weights,expected)
 }
 await db.exec('delete from party_d02_private.rooms')
 assert.deepEqual((await db.query('select xp_weights from party_d02_private.combat_credit')).rows[0].xp_weights,expected)
 console.log('PASS D04 and D05, burn, capped heavy finish, duplicate actions, departed contribution, cleanup')
} catch(e){ console.error(e.message,e.where);process.exitCode=1 }
finally{await db.close()}
