// Run scripts/tests/krytyk.mjs first. Uses only the disposable local database.
import assert from 'node:assert/strict'
import {setupHealing} from './healing-db.mjs'
import * as inv from '../../work/krytyk-modules/inventory.js'
import {setLanguage} from '../../work/krytyk-modules/i18n.js'
import {PRZEDMIOTY} from '../../work/krytyk-modules/content/przedmioty.js'
const weapons=PRZEDMIOTY.filter(p=>p.pomoc||p.id.includes('~wampir'))
assert.equal(weapons.length,19)
for(const lang of ['pl','en']){
 setLanguage(lang)
 for(const p of weapons){
  assert(p.nazwa && p.opis && !/undefined|null/.test(p.nazwa+p.opis))
  if(p.pomoc)assert.match(p.nazwa,lang==='pl'?/Różdżka|Kostur/:/wand|staff/)
  else{
   assert.match(p.nazwa,lang==='pl'?/^(Spragniony|Żarłoczny|Wampirzy) stalowy miecz$/:/^(Thirsty|Voracious|Vampiric) steel sword$/)
   assert(p.opis.includes([10,15,20][+p.id.at(-1)-1]+'%'))
  }
 }
 console.log(lang, weapons.slice(0,7).map(p=>p.nazwa))
}
const {db,query,ids,room,tokens}=await setupHealing()
try{
 let count=0
 inv.gear.magic=true
 inv.ustawPoziomBroni(()=>10)
 for(const lvl of [5,10,20]){
  const points=inv.pointsForLevel(lvl)
  const skills={miecz:points,magia:points}
  Object.assign(inv.gear.skills,skills)
  for(const p of weapons){
   if(p.wymaganySkill>lvl)continue
   for(const dystans of p.pomoc?[null,'kula','ksiega','ksiega_grimuar']:[null])
   for(const armor of p.pomoc?[{},{zbroja:'plaszcz_iskier'},{zbroja:'kolczuga',helm:'zelazny_helm',buty:'zelazne_buty'}]:[{}]){
    const equip={bron:p.id,dystans,...armor}
    inv.gear.equip={...equip}
    const {pierwsza,druga}=inv.skladnikiCiosu(p,!!p.pomoc,true)
    const valid=[]
    for(let n=pierwsza.baza[0];n<=pierwsza.baza[1];n++)valid.push(n*pierwsza.mnoznik+(druga?.baza[0]??0))
    const ms=inv.cooldown(p.pomoc?'magia':'miecz')
    const rows=await query(`select r.* from generate_series(1,12) i cross join lateral party_d02_private.combat_roll(
     $1,'14400',jsonb_populate_record(null::party_d02_private.combat_foe,jsonb_build_object('hp',10000+i,'wave',1,'kind','fixture'))) r`,{equip,skills})
    for(const r of rows){
      assert.equal(r.delay_ms,ms,p.id)
      assert(valid.some(v=>Math.abs(v-r.damage)<.00051),JSON.stringify({equip,lvl,r,valid}))
      count++
    }
   }
  }
 }
 console.log('PASS client vs SQL timing and damage',count)
 // Server rolls on the same D04 that contains the healing share.
 const pos={lat:51.25,lon:22.56}
 const scope={partyId:room,groupKey:'ulica:world:integration'}
 const rpc=async cmd=>(await query("select public.party_combat_d04($1,'prod',$2) r",tokens[0],{...scope,...cmd}))[0].r
 await query('update party_d02_private.members set pose=$1,moved=now(),seen=now()',{...pos,level:0,lift:0,walking:false,angle:0})
 const best={bron:'karabin_trybunal',dystans:'kolczan_zloty',zbroja:'kaftan_lowcy_jakosc4',helm:'skorzany_helm_jakosc4',buty:'skorzane_buty_jakosc4'}
 const equip=async e=>query("update players set exp='242400',save=$1 where id=$2",{equip:e,skills:{luk:114020,miecz:114020}},ids[0])
 await equip(best)
 const start=await rpc({op:'start',wave:1,...pos,enemies:[{...pos,kind:'wielki_herszt',slot:'1/0'}]})
 const lifeId=start.enemies[0].lifeId
 await query('update party_d02_private.combat_foe set hp=10000,maximum=10000 where life=$1',lifeId)
 for(const [weapon,expected] of [[best,'crit'],[{bron:'mlot_dwureczny'},'crush'],[{bron:'stalowy~wampir3'},null]]){
   await equip(weapon)
   let found=false
   for(let i=0;i<150&&!found;i++){
     await query('update party_d02_private.combat_clock set ready=0')
     await query('update party_d02_private.members set moved=now(),seen=now()')
     const cmd={op:'hit',lifeId,actionId:crypto.randomUUID(),at:Date.now(),effect:'normal'}
     const hit=await rpc(cmd)
     assert(hit.ack?.damage>0,JSON.stringify(hit).slice(0,200))
     const retry=await rpc(cmd)
     assert.equal(retry.ack.duplicate,true)
     assert.equal(retry.ack.special,hit.ack.special)
     assert.equal(retry.ack.damage,hit.ack.damage)
     if(hit.ack.special===expected)found=true
     else assert.equal(hit.ack.special,null)
   }
   assert(found)
   console.log('PASS merged D04, repeat',weapon.bron,expected)
 }
}finally{await db.close()}
