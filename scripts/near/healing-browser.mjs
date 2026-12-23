// Three isolated game clients, native PostgreSQL or PGlite. Login fixture only.
// Start after vite build. All requests outside localhost are blocked or routed to this DB.
import {createRequire} from 'node:module'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {setupHealing} from './healing-db.mjs'
import {zapamietaj} from '../tests/wejscie.mjs'
import {xpShare} from '../../src/party/combatRewards.ts'
const {chromium}=createRequire(import.meta.url)('playwright')
const names=['Tank','Mag','Lucznik']
const {db,query,ids,seats,room,tokens,heal}=await setupHealing(names)
const errors=[],log=[],port=4397,origin='http://127.0.0.1:'+port
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-zygote','--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--num-raster-threads=1','--disable-accelerated-2d-canvas','--disable-gpu-compositing','--enable-low-end-device-mode','--js-flags=--max_old_space_size=192','--max-decoded-image-size-mb=48']})
const out='work/healing/'
mkdirSync(out,{recursive:true})
async function login(i){
 const name=names[i],mobile=i!==0
 const ctx=await browser.newContext({viewport:i===2?{width:390,height:844}:mobile?{width:844,height:390}:{width:890,height:490},isMobile:mobile,hasTouch:mobile,locale:'pl-PL',serviceWorkers:'block'})
 const player={name,idik:'ABCDEF1234',start_place:'Lublin',start_x:9476,start_y:12185,map_scale:1.92,
   exp:15000,age:12,dead:false,konto:true,trudnosc_wybrana:true,
   save:{swiat:{generacja:'browser',rew:0,czas:Date.now(),dane:{},nr:0,ruchy:[],pozaWalka:0},language:'pl',wersjaExp:2,
    tu:{m:'lublin',x:[13293,13312,13342][i],y:4925,s:1.92},coins:40000,story:{st:'koniec',walked:99},
    flagi:{samouczek:1,nabor:1},missions:{'prolog.recruit.v1':'done'},magic:true,skills:{magia:10000,miecz:5000,luk:0},equip:{bron:i===1?'kostur_jutrzenki':'kijek'}}}
 await zapamietaj(ctx,name,player.idik)
 await ctx.addInitScript(name=>{
   localStorage.setItem('exp-instalacja-proponowana','1')
   localStorage.setItem('exp-wyglad-pokazany:'+name.toLowerCase(),'1')
   Object.defineProperty(navigator,'hardwareConcurrency',{value:2})
 },name)
 await ctx.routeWebSocket('**/*',ws=>ws.close())
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url()),fn=u.pathname.split('/').pop()
  if(u.origin===origin)return r.continue()
  if(!u.hostname.endsWith('.supabase.co'))return r.abort()
  let json=null
  try{
    const q=r.request().postDataJSON()||{}
    if(fn==='login')json={token:tokens[i],player}
    if(fn==='street_sync')json=(await query('select public.street_sync($1,$2,$3,$4,$5) s',tokens[i],q.p_pose,q.p_hero,q.p_cmd,q.p_known))[0].s
    if(fn==='party_d02')json=(await query("select public.party_d02($1,'prod',$2,$3) s",tokens[i],q.p_cmd,q.p_hero))[0].s
    if(fn==='healing_sync'){
      assert.equal(q.p_token,tokens[i])
      json=await heal(i,q.p_cmd)
      log.push({i,cmd:q.p_cmd,json})
      if(json?.sent||json?.incoming||q.p_cmd.cast||q.p_cmd.ack)console.log(name,q.p_cmd.hp,json, q.p_cmd.ack)
    }
    if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[]
    if(fn==='game_settings')json={}
    if(fn==='server_now')json=new Date().toISOString()
    if(fn==='weather')json={cell:'test',at:new Date().toISOString(),h:[]}
    if(['heartbeat','logout','log_error','save_game_v2'].includes(fn))json=true
  }catch(e){errors.push(e.message);console.error(fn,e.message)}
  await r.fulfill({status:200,json,headers:{'Access-Control-Allow-Origin':origin}}).catch(()=>{})
 })
 const p=await ctx.newPage()
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
 await p.goto(origin+'/?lang=pl&ostrosc=1&wysokoscSlonca=40&pogoda=czysto')
 await p.locator('#menu .m-device button',{hasText:name}).click({timeout:30000})
 await p.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.querySelector('#loading-map')?.hidden,null,{timeout:180000})
 console.log(name,await p.evaluate(()=>{window.g=__game.scene.getScene('game');return [g.player.hp,g.player.x,g.player.y,g.umiejetnosc().id,__gear.equip.bron]}))
 const fonts=await p.evaluate(async()=>Promise.all(['Jersey Exp','Jersey Exp Gruby'].map(async name=>
    (await document.fonts.load('16px "'+name+'"','Zażółć gęślą jaźń')).map(f=>f.status))))
 assert.deepEqual(fonts,[['loaded'],['loaded']])
 console.log(name,'Jersey fonts',fonts)
 return p
}
async function wait(test,label){
 for(let i=0;i<100;i++){if(await test())return;await new Promise(r=>setTimeout(r,140))}
 throw Error(label+' '+JSON.stringify(log.slice(-3)))
}
try{
 // Intentionally keep the third client on the street, outside the two-person party.
 await query('delete from party_d02_private.members where player=$1',ids[2])
 // Keep the idle fixture in the party while the three game assets load in Chromium.
 await query("update party_d02_private.members set seen=now()+interval '5 minutes' where room=$1",room)
 const [a,b]=await Promise.all([login(0),login(1)])
 await wait(async()=>+(await query('select count(*) n from party_d02_private.members where moved>now()-interval \'3 seconds\''))[0].n===2,'party')
 const [{pose}]=await query('select pose from party_d02_private.members where player=$1',ids[0])
 const scope={partyId:room,groupKey:'ulica:world:cell:1'}
 const call=async cmd=>(await query("select public.party_combat_d04($1,'prod',$2) r",tokens[0],{...scope,...cmd}))[0].r
 const {lat,lon}=pose
 const start=await call({op:'start',wave:1,lat,lon,enemies:[{lat,lon,kind:'bandyta',slot:'1/0'}]})
 const life=start.enemies[0].lifeId
 // Fixture contact at a known position. The game accounts for actual lost HP.
 await query('update party_d02_private.combat_foe set strike=$1, hp=1 where life=$2',{seq:1,seat:seats[0],at:Date.now(),damage:2},life)
 const full=await a.evaluate(life=>{
   g.player.heal(500);const max=g.player.hp
   g.player.ochronaM=0;g.player.invulnerableUntil=0;g.player.odpornyDo=0
   g.surface.h.hurt({x:g.player.x-5,y:g.player.y},2,life,1)
   return max
 },life)
 await wait(()=>log.some(x=>x.i===0&&x.cmd.hp<full),'wound')
 const prior=await a.evaluate(()=>g.player.hp)
 assert.match(await b.locator('.hs-spec').getAttribute('title'),/26/)
 await b.evaluate(()=>{__zasoby.m=26;__zasoby.mAt=__zasoby.czas})
 await b.keyboard.press('h'); console.log('cast H',prior,full)
 await wait(()=>log.some(x=>x.cmd.ack),'confirmation')
 assert(await b.evaluate(()=>g.player.zadyszkaDo>0))
 console.log('PASS last mana and breath')
 await a.screenshot({path:out+'tank.png'})
 await b.screenshot({path:out+'mag.png'})
 assert.equal(await a.evaluate(()=>g.player.hp),full)
 const restored=log.find(x=>x.cmd.ack).cmd.ack.amount
 assert.equal(restored,full-prior)
 assert(restored>0&&restored<6)
 const hit=await call({op:'hit',lifeId:life,actionId:crypto.randomUUID(),at:Date.now(),effect:'normal'})
 assert(hit.ack.damage>0)
 const credits=await query('select player,party_d02_private.allocation147(xp_weights,player,death_id) spec from party_d02_private.combat_credit')
 assert.equal(credits.length,2)
 const amounts=ids.slice(0,2).map(id=>xpShare(credits.find(c=>c.player===id).spec)(100))
 assert.equal(amounts[0]+amounts[1],100);assert(amounts[1]>0)
 console.log('EXP per 100',amounts,'actual restored',restored)
 await query("update players set save=jsonb_set(save,'{equip}',$2) where id=$1",ids[1],{bron:'rozdzka_rosy',dystans:'kula'})
 await b.evaluate(()=>{__gear.equip.bron='rozdzka_rosy';__gear.equip.dystans='kula'})
 const c=await login(2)
 await b.waitForTimeout(4300)
 await c.evaluate(()=>{g.player.heal(500);g.player.hp-=1})
 await wait(()=>log.some(x=>x.i===2&&x.cmd.hp===full-1),'second patient')
 await a.evaluate(()=>{g.player.hp-=4})
 await wait(()=>log.some(x=>x.i===0&&x.cmd.hp===full-4),'wand target')
 assert.match(await b.locator('.hs-spec').getAttribute('title'),/12/)
 await b.evaluate(()=>{
   window.links=0
   g.events.on('postupdate',()=>{
     const beam=g.children.getByName('healing-links')
     if(beam)window.links=Math.max(window.links,beam.commandBuffer.filter(value=>value===0x9cffca).length)
   })
 })
 await b.locator('.hs-spec').tap()
 await b.waitForFunction(()=>window.links===2,null,{timeout:5000})
 await b.screenshot({path:out+'links.png'})
 await wait(()=>log.filter(x=>x.cmd.ack).length===3,'wand')
 assert.equal(await a.evaluate(()=>g.player.hp),full-2)
 assert.equal(await c.evaluate(()=>g.player.hp),full)
 const offers=log.filter(x=>x.json?.sent)
 assert.equal(offers.length,2)
 assert.equal(offers[1].json.sent,3)
 const [{handle}]=await query('select handle from street146.live where actor=$1',ids[2])
 assert.deepEqual(new Set(offers[1].json.links),new Set([seats[0],handle]))

 console.log('PASS wand on two recipients, 2+1 HP, link drawing',await b.evaluate(()=>window.links))
 assert.equal(+(await query('select count(*) n from party_d02_private.aid_score where life<>$1',life))[0].n,0)
 assert.deepEqual(log.filter(x=>x.cmd.ack)[1].cmd.ack.wounds,[])
 const self=await a.evaluate(()=>{
   const hp=g.player.hp,random=Math.random
   try{
     Math.random=()=>0.19
     g.events.emit('direct-leech',{weapon:'stalowy~wampir3'},0)
     const miss=g.player.hp-hp
     g.events.emit('direct-leech',{weapon:'stalowy~wampir3'},5)
     const once=g.player.hp-hp
     Math.random=()=>0
     g.events.emit('direct-leech',{weapon:'stalowy~wampir3'},100)
     const twice=g.player.hp-hp
     return {miss,once,twice}
   }finally{Math.random=random}
 })
 assert.deepEqual(self,{miss:0,once:1,twice:1})
 console.log('PASS Leech III on client, zero damage and cooldown',self)
 await a.waitForTimeout(2100)
 const cap=await a.evaluate(()=>{
   const rand=Math.random
   try{
     Math.random=()=>0
     g.player.heal(500)
     const max=g.player.hp
     g.player.hp-=.25
     g.events.emit('direct-leech',{weapon:'stalowy~wampir3'},30)
     const delta=g.player.hp-(max-.25)
     g.events.emit('direct-leech',{weapon:'stalowy~wampir3'},30)
     return [delta,g.player.hp-max]
   }finally{Math.random=rand}
 })
 assert.deepEqual(cap,[.25,0])
 console.log('PASS fractional HP cap',cap)
 const stock=await a.evaluate(()=>g.offers('biblioteka').map(p=>p.id))
 for(const id of ['rozdzka_rosy','rozdzka_serca','kostur_opiekuna','kostur_jutrzenki','plaszcz_iskier','plaszcz_kopuly','plaszcz_mgly'])
   assert.equal(stock.filter(x=>x===id).length,1,id)
 assert(await b.evaluate(()=>!g.offers('biblioteka').some(p=>p.id==='rozdzka_rosy')))
 console.log('PASS library',stock)
 const portrait=await c.screenshot({path:out+'portrait.png'})
 assert.equal(portrait.readUInt32BE(16),390)
 assert.equal(portrait.readUInt32BE(20),844)
 console.log('PASS 390x844 portrait')
 assert.deepEqual(errors,[])
 console.log('PASS 3 clients: staff, wand with orb, actual HP, no credit for untracked HP.')
}finally{
 for(const [i,c] of browser.contexts().entries())await c.pages()[0]?.screenshot({path:out+'last'+i+'.png',timeout:3000}).catch(()=>{})
 await browser.close();await server.close();await db.close()
}
