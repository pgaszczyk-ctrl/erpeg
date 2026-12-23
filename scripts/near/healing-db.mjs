import {readFileSync} from 'node:fs'
import {setupStreet} from './street-db.mjs'
const sql=name=>readFileSync(new URL('../../docs/sql/'+name+'.sql',import.meta.url),'utf8')
export async function setupHealing(names=['Tank','Mag']){
 const {db,add}=await setupStreet()
 const query=async (q,...values)=>(await db.query(q,values)).rows
 await db.exec("alter table public.players add column save jsonb,add column exp text default '10000'")
 for(const name of ['party_combat_d04','party_d05','party_d07'])await db.exec(sql(name))
 await db.exec('alter table party_d02_private.combat_credit add column xp_weights jsonb')
 const shared=sql('shared_exp_147')
 await db.exec(shared.slice(shared.indexOf('-- Only the player'),shared.indexOf('-- Bind the division')))
 for(const name of ['monster_exp_147','boss_exp_147','party_spacing_d07','party_combat_przed_153','party_krytyki_153','healing'])await db.exec(sql(name))
 const tokens=names.map(()=>crypto.randomUUID())
 const ids=[]
 const room=crypto.randomUUID(),seats=[]
 await query("insert into party_d02_private.rooms(id,realm,goal,board) values($1,'prod','walk','help')",room)
 for(const i of names.keys()){
   ids.push(await add(names[i],tokens[i]))
   const [{seat}]=await query("insert into party_d02_private.members(realm,room,player,hero,seen) values('prod',$1,$2,'{\"level\":10}',now()) returning seat",room,ids[i])
   seats.push(String(seat))
   await query("update players set save=$2 where id=$1",ids[i],{magic:true,skills:{magia:10000},equip:{bron:i===1?'kostur_jutrzenki':'kijek'}})
 }
 const heal=async(i,cmd)=>(await query("select public.healing_sync($1,'prod',$2) as r",tokens[i],cmd))[0].r
 const step=async(i,cmd)=>(await query("select public.party_d07($1,'prod',$2,$3) as r",tokens[i],room,cmd))[0].r
 return {db,query,ids,seats,room,tokens,heal,step}
}
