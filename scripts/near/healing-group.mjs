import assert from 'node:assert/strict'
import {setupHealing} from './healing-db.mjs'
const {db,query,ids,seats,room,heal,step}=await setupHealing(['Tank','Mag','Lucznik','Wojownik','Zdrowy','Daleko','Inna','Martwy'])
try{
 // A single cast can include a teammate and a passing stranger at the same time.
 await query('begin')
 await query('delete from party_d02_private.members where player not in ($1,$2)',ids[0],ids[1])
 const handles=[]
 for(const [i,actor] of ids.entries()){
   const pose={level:0,lat:51+i*.000035,lon:22}
   const [person]=await query(`insert into street146.live(actor,sid,seen,lat,pose,hero,nick,voice_ok)
     select id,token_hash,now(),51,$2,'{}','Test',false from players where id=$1 returning handle`,actor,pose)
   handles.push(person.handle)
   if(i<2)await query('update party_d02_private.members set pose=$2,moved=now() where player=$1',actor,pose)
   await heal(i,{hp:i===4?12:2,max:12})
 }
 await query("insert into street146.blocks(actor,target,nick) values ($1,$2,'Mag')",ids[3],ids[1])
 await query("update party_d02_private.aid_state set seen=now()-interval '5 seconds' where actor=$1",ids[5])
 await query("update players set dead=true where id=$1",ids[6])
 await query("update players set session_open=false where id=$1",ids[7])
 const mixed=await heal(1,{hp:2,max:12,cast:crypto.randomUUID(),weapon:'kostur_jutrzenki',mana:26})
 assert.equal(mixed.sent,12)
 assert.deepEqual(new Set(mixed.links),new Set([seats[0],handles[2]]))
 assert.equal((await heal(0,{hp:2,max:12})).incoming.hp,6)
 assert.equal((await heal(2,{hp:2,max:12})).incoming.hp,6)
 await query('rollback')
 console.log('PASS party + stranger, no duplicate, full, blocked, stale, dead or offline target.')
 const id=crypto.randomUUID()
 const ask={stage:'ask',seed:42,demon:'Gryzel',id,squad:Object.fromEntries(seats.map(k=>[k,{yes:true}])),end:0,expires:Date.now()+60000}
 await query('insert into party_d02_private.rift(room,data) values($1,$2)',room,ask)
 const run=await step(0,{op:'read'})
 assert.equal(run.stage,'run')
 const hp=[1,2,10,8,12,4,6,0],x=[50,0,10,-22,4,50.01,8,3]
 const base={max:12,run:id}
 for(const [i,s] of seats.entries()){
   Object.assign(run.squad[s],{x:x[i],y:0,seen:Date.now(),hp:hp[i]})
   await heal(i,{...base,hp:hp[i],run:i===6?crypto.randomUUID():id})
 }
 Object.assign(run,{hp:100,max:100,boss:{start:Date.now()-1000,attack:0,seq:4}})
 await query('update party_d02_private.rift set data=$2 where room=$1',room,run)
 const cast={...base,cast:crypto.randomUUID(),hp:2,weapon:'kostur_jutrzenki',mana:26}
 const result=await heal(1,cast)
 assert.equal(result.sent,12)
 assert.deepEqual(new Set(result.links),new Set([seats[0],seats[2],seats[3]]))
 assert.deepEqual(await heal(1,cast),result)
 assert.equal((await heal(1,{...cast,cast:crypto.randomUUID()})).error,'cooldown')
 const receipts=new Set()
 for(const i of [2,0,3,4,5,6,7,1]){
   const {incoming}=await heal(i,{...base,hp:hp[i]})
   const n=[6,0,2,4,0,0,0,0][i]
   if(!n){assert.equal(incoming,null);continue}
   assert.equal(incoming.hp,n)
   receipts.add(incoming.id)
   const ack={...base,hp:hp[i]+n,ack:{id:incoming.id,before:hp[i],amount:n,wounds:[{life:id,seq:4,hp:n}]}}
   assert.equal((await heal(i,ack)).incoming,null)
   await heal(i,ack)
 }
 assert.equal(receipts.size,3)
 const [score]=await query('select count(*) n,sum(hp) hp,sum(share) share from party_d02_private.aid_score where caster=$1',ids[1])
 assert.equal(+score.n,3); assert.equal(+score.hp,12);assert.equal(+score.share,1)
 assert.deepEqual(await heal(1,cast),result)
 console.log('PASS Gryzel: 8 players, three recipients +6/+2/+4, self, max, 50.01m, other instance and dead excluded. Retries, XP, cooldown.')
}finally{await db.close()}
