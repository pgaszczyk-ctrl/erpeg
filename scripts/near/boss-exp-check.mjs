// Local PGlite only. The real D07 SQL handles sequence numbers, resistances,
// combat credits and the rift lifecycle. Only the player fixtures are synthetic.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setupStreet} from './street-db.mjs'

const sql=name=>readFileSync(new URL('../../docs/sql/'+name+'.sql',import.meta.url),'utf8')
const {db,add}=await setupStreet()
const query=async (q,values=[]) => (await db.query(q,values)).rows
try {
  await db.exec(sql('party_combat_d04'))
  await db.exec('alter table party_d02_private.combat_credit add column xp_weights jsonb;')
  await db.exec(sql('party_d07'))
  await db.exec(sql('boss_exp_147'))
  const room=crypto.randomUUID(),ids=[],tokens=[],seats=[]
  await query("insert into party_d02_private.rooms(id,realm,goal,board) values($1,'test','rift','test')",[room])
  for(let i=0;i<3;i++){
    tokens.push(crypto.randomUUID())
    ids.push(await add('hero'+i,tokens[i]))
    const [{seat}]=await query("insert into party_d02_private.members(realm,room,player,hero,seen) values('test',$1,$2,'{\"level\":3}',now()) returning seat",[room,ids[i]])
    seats.push(String(seat))
  }
  let id
  const rpc=async (index,cmd)=>{
    const [{s}]=await query("select public.party_d07($1,'test',$2,$3) as s",[tokens[index],room,{id,...cmd}])
    for(const actor of ids)assert.ok(!JSON.stringify(s).includes(actor),'player identity leaked')
    return s
  }
  async function start(demon,legacy=false){
    id=crypto.randomUUID()
    const ask={stage:'ask',seed:42,demon,id,squad:Object.fromEntries(seats.map(k=>[k,{yes:true}])),end:0,expires:Date.now()+60000}
    await query('insert into party_d02_private.rift(room,data) values($1,$2) on conflict(room) do update set data=excluded.data',[room,ask])
    const run=await rpc(0,{op:'read'})
    assert.equal(run.stage,'run')
    assert.deepEqual((await query('select boss_damage from party_d02_private.rift where room=$1',[room]))[0].boss_damage,{})
    // Skip the corridor walk. No combat counters are injected.
    const now=run.now
    for(const p of Object.values(run.squad))Object.assign(p,{x:0,y:0,seen:now})
    Object.assign(run,{hp:100,max:100,boss:{start:now+60000,attack:0},mobs:[{x:0,hp:20}]})
    if(demon==='Flor')Object.assign(run,{florAt:now,wave:0})
    await query('update party_d02_private.rift set data=$2, boss_damage=case when $3 then null else boss_damage end where room=$1',[room,run,legacy])
  }
  const hit=(i,seq,damage,idx=-1)=>rpc(i,{op:'step',seq,damage,idx,x:0,y:0,hp:80})
  async function verify(expected,eligible=[0,1]){
    const rows=await query('select player,xp_weights from party_d02_private.combat_credit where death_id=$1',[id])
    assert.equal(rows.length,eligible.length)
    for(const row of rows){
      assert(eligible.includes(ids.indexOf(row.player)))
      assert.deepEqual(row.xp_weights,expected)
    }
  }
  for(const demon of ['Gryzel','Oby','Flor']){
    await start(demon)
    const flor=demon==='Flor'
    assert.equal((await hit(2,1,100,0)).hp,100,'corridor enemies do not count')
    assert.equal((await hit(2,2,.0000001)).squad[seats[2]].hits,0)
    assert.equal((await hit(0,1,99)).hp,flor?80.2:1)
    assert.equal((await hit(0,1,99)).hp,flor?80.2:1,'retries do not count')
    if(flor){
      await query("update party_d02_private.rift set data=jsonb_set(data,'{florAt}',to_jsonb(floor(extract(epoch from clock_timestamp())*1000)::bigint-7800)) where room=$1",[room])
    }
    const won=await hit(1,1,240)
    assert.equal(won.stage,'win')
    await hit(1,1,240)
    await verify({[ids[0]]:flor?19800000:99000000,[ids[1]]:flor?80200000:1000000})
    console.log(demon,'applied damage, resistance, overkill, retry, no corridor credit OK')
  }
  await start('Oby')
  await hit(0,1,99)
  await rpc(0,{op:'leave'})
  await hit(1,1,100)
  await verify({[ids[0]]:99000000,[ids[1]]:1000000},[1])
  await start('Gryzel',true)
  await hit(0,1,80)
  await hit(1,1,20)
  await verify(null)
  await start('Flor')
  await hit(0,1,1)
  await query('delete from party_d02_private.rooms where id=$1',[room])
  assert.equal((await query('select from party_d02_private.rift')).length,0)
  console.log('Departure, legacy, new fight and room cleanup OK')
} finally { await db.close() }
