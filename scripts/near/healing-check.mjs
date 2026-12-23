import assert from 'node:assert/strict'
import {setupHealing} from './healing-db.mjs'
import {xpShare} from '../../src/party/combatRewards.ts'
const {db,query,ids,seats,room,heal,step}=await setupHealing()
try{
 // On the public street two strangers can heal, even without a party. No credit.
 await query('begin')
 await query('delete from party_d02_private.members')
 for(const [i,actor] of ids.entries())await query(`insert into street146.live(actor,sid,seen,lat,pose,hero,nick,voice_ok)
   values ($1,'fake',now(),51,$2,'{}','Test',false)`,actor,{level:0,lat:51+i*.0002,lon:22})
 const street={max:12,hp:3}
 const offer={...street,cast:crypto.randomUUID(),weapon:'kostur_jutrzenki',mana:30}
 assert.equal((await heal(1,offer)).sent,undefined)
 await heal(0,street)
 await query("insert into street146.blocks(actor,target,nick) values ($1,$2,'Mag')",...ids)
 assert.equal((await heal(1,offer)).sent,undefined)
 await query('delete from street146.blocks')
 assert.equal((await heal(1,offer)).sent,6)
 const msg=(await heal(0,street)).incoming
 await heal(0,{max:12,hp:9,ack:{id:msg.id,before:3,amount:6,wounds:[]}})
 assert.equal((await query('select * from party_d02_private.aid_score')).length,0)
 await query('rollback')
 console.log('PASS public street, no self, blocks, no shared combat credit.')
 const id=crypto.randomUUID()
 const ask={stage:'ask',seed:42,demon:'Gryzel',id,squad:Object.fromEntries(seats.map(k=>[k,{yes:true}])),end:0,expires:Date.now()+60000}
 await query('insert into party_d02_private.rift(room,data) values($1,$2)',room,ask)
 const run=await step(0,{op:'read'})
 assert.equal(run.stage,'run')
 const set=async distance=>{
  for(const [i,s] of seats.entries())Object.assign(run.squad[s],{x:i*distance,y:0,seen:Date.now(),hp:i?12:4})
  Object.assign(run,{hp:100,max:100,boss:{start:Date.now()-1000,attack:0,seq:4}})
  await query('update party_d02_private.rift set data=$2 where room=$1',room,run)
 }
 const base={max:12,run:id},cast={...base,cast:crypto.randomUUID(),hp:12,weapon:'kostur_jutrzenki',mana:40}
 await set(50.01)
 await heal(0,{...base,hp:4})
 assert.equal((await heal(1,cast)).sent,undefined)
 await set(50)
 assert.equal((await heal(1,{...cast,mana:0})).error,'equipment')
 assert.equal((await heal(1,cast)).sent,6)
 assert.equal((await heal(1,cast)).sent,6)
 assert.equal((await heal(1,{...cast,cast:crypto.randomUUID()})).error,'cooldown')
 const {incoming}=await heal(0,{...base,hp:6})
 assert.equal(incoming.hp,6)
 const ack={...base,hp:12,ack:{id:incoming.id,before:6,amount:6,wounds:[{life:id,seq:4,hp:6}]}}
 await heal(0,ack);await heal(0,ack)
 assert.equal(Number((await query('select sum(hp) n from party_d02_private.aid_score'))[0].n),6)
 // Compare with a target who drank a potion while a spell was in transit.
 await query("update party_d02_private.aid_state set ready=null")
 await heal(0,{...base,hp:7})
 assert.equal((await heal(1,{...cast,cast:crypto.randomUUID()})).sent,5)
 const cancelled=(await heal(0,{...base,hp:12})).incoming
 assert.equal(cancelled.hp,0)
 await heal(0,{...base,hp:12,ack:{id:cancelled.id,before:12,amount:0,wounds:[{life:id,seq:4,hp:5}]}})
 assert.equal(Number((await query('select sum(hp) n from party_d02_private.aid_score'))[0].n),6)
 await query('begin')
 await query('update party_d02_private.aid_score set share=2')
 const [{w}]=await query('select party_d02_private.aid_weights($1,$2) w',{[ids[0]]:32},id)
 assert.equal(Number(w[ids[0]])*2,Number(w[ids[1]])*3)
 await query('rollback')
 console.log('PASS potion before receipt, no excess credit, 40% healing cap.')
 const won=await step(0,{id,op:'step',seq:1,damage:120,idx:-1,x:0,y:0,hp:12})
 assert.equal(won.stage,'win')
 assert.equal(won.squad[seats[1]].hits,0)
 assert(won.squad[seats[1]].assisted)
 const rewards=await query('select player,party_d02_private.allocation147(xp_weights,player,death_id) spec from party_d02_private.combat_credit where death_id=$1',id)
 assert.equal(rewards.length,2)
 for(const {player,spec} of rewards){
   const amount=xpShare(spec)(2000)
   assert.equal(amount,player===ids[0]?1600:400)
   assert.equal(+((await query('select party_d02_private.part147(2000,$1) a',spec))[0].a),amount)
 }
 console.log('PASS Gryzel: 50 m accepted, 50.01 rejected, mana, cooldown, retries, 6/12 healed, 1600+400 EXP without a healer attack.')
}finally{await db.close()}
