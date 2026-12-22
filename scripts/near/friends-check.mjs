import {setupStreet} from './street-db.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {db,add,call}=await setupStreet()
try{
 await db.exec("create table public.ma_miasta(name text,lat float8,lon float8);insert into public.ma_miasta values ('Lublin',51.2506,22.5701),('Ljubljana',46.0511,14.5051)")
await db.exec(readFileSync('docs/sql/street-friends.sql','utf8'))
 const users={}
 for(const name of ['Irys','Witold','Mira'])users[name]=await add(name,name,name!=='Mira')
 async function friends(token,cmd={op:'list'}){
   return db.transaction(async tx=>{
     await tx.exec('set local role anon')
     return (await tx.query('select public.street_friends($1,$2::jsonb) r',[token,cmd])).rows[0].r
   })
 }
 const at=async(p_token,lat=51.249,lon=22.56,p_cmd=null)=>{
   await db.exec("update street146.live set seen=now()-interval '200 ms'")
   return call({p_token,p_pose:{lat,lon,level:0,lift:0,walking:false,angle:0},p_cmd,p_hero:{level:1,outfit:{}}})
 }
 const a='Irys',b='Witold'
 assert.equal(await friends('bad'),null)
 const left=await at(a),right=await at(b)
 assert(!left.voiceEnabled&&!right.voiceEnabled&&!right.peers[0].canVoice)
 const pending=(await friends(a,{op:'request',handle:right.self.id})).items[0]
 assert.equal(pending.state,'sent')
 assert.equal(pending.online,undefined)
 const id=pending.id
 assert.equal((await friends(a,{op:'accept',id})).error,'gone')
 assert.equal((await friends('Mira',{op:'accept',id})).error,'gone')
 assert.equal((await friends('Mira',{op:'remove',id})).error,'gone')
 assert.equal((await friends(b)).items[0].state,'received')
 const yes=await friends(b,{op:'accept',id})
 assert(yes.items[0].online)
 assert.equal(yes.items[0].meters,undefined);assert.equal(yes.items[0].town,undefined)
 await friends(b,{op:'share',id,value:true})
 await at(b,51.25)
 let item=(await friends(a)).items[0]
 assert.equal(item.town,"Lublin");assert.equal(item.meters,100);assert.equal(item.bearing,0)
 assert.equal((await friends(b)).items[0].meters,undefined)
 assert(Object.values(users).every(v=>!JSON.stringify(item).includes(v)))
 assert(!('lat' in item||'lon' in item||'pose' in item))
 await at(a,1,179.99);await at(b,1,-179.99)
 item=(await friends(a)).items[0]
 assert.equal(item.town,undefined);assert.equal(item.bearing,2);assert.equal(item.meters,2200)
 await at(a,46.05,14.51);await at(b,46.06,14.51)
 assert.equal((await friends(a)).items[0].meters,1100);assert.equal((await friends(a)).items[0].town,"Ljubljana")
 await call({p_token:b,p_pose:null})
 assert.equal((await friends(a)).items[0].online,false)
 assert.equal((await friends(a)).items[0].meters,undefined)
 const back=await at(b)
 assert.notEqual(back.self.id,right.self.id)
 await at(a)
 assert.equal((await friends(a)).items[0].meters,0)
 await friends(b,{op:'share',id,value:false})
 assert.equal((await friends(a)).items[0].meters,undefined)
 await db.exec("update street146.live set seen=now()-interval '7 seconds'")
 assert.equal((await friends(a)).items[0].online,false)
 await at(b)
 const z=await at(a)
 await at(b,51.249,22.56,{type:'block',to:z.self.id})
 assert.equal((await friends(a)).items.length,0)
 assert.equal((await friends(b)).items.length,0)
 await db.exec('delete from street146.friend_cooldown')
 assert.equal((await friends(a,{op:'request',name:b})).error,'unavailable')
 const request=await friends('Mira',{op:'request',name:'irys'})
 assert.equal(request.items[0].state,'sent')
 assert.equal((await friends(a,{op:'remove',id:request.items[0].id})).items.length,0)
 await db.exec('delete from street146.friend_cooldown')
 await add('IRYS','other-session')
 assert.equal((await friends('Mira',{op:'request',name:'Irys'})).error,'ambiguous')
 assert.deepEqual((await friends('Mira')).items,[])
 const chosen=await at(a)
 await at('Mira')
 await db.exec('delete from street146.friend_cooldown')
 const exact=await friends('Mira',{op:'request',handle:chosen.self.id})
 assert.equal(exact.items[0].name,a)
 assert.equal((await friends(a)).items[0].state,'received')
 assert.deepEqual((await friends('other-session')).items,[])
 console.log('PASS unique recipient by handle, ambiguous names rejected')
 console.log('PASS friends, consent, distance, location privacy, stale and renewed sessions, blocks, names, removal')
}finally{await db.close()}
