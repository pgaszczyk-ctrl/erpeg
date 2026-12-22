// Run from the repository root after npm run build. Remote requests are intercepted.
// VOICE=1 tests local WebRTC with fake microphones and trusted synthetic accounts.
// Login uses the real form with temporary local fixture accounts.
import {createRequire} from 'node:module'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setupStreet} from './street-db.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const voice=process.env.VOICE==='1'
const names=['Irys','Witold']
const tokens=names.map(()=>crypto.randomUUID())
const errors=[],pages=[],calls=[0,0],partyIds=[],reports=[]
const {db,add,call}=await setupStreet()
global.gc?.()
for(const [i,name] of names.entries())await add(name,tokens[i],voice)
async function sync(i,args){
  const m=await call(args)
  if(m?.error)throw Error('street_sync '+m.error)
  if(args.p_pose)reports[i]=args.p_pose
  return m
}
async function party(i,{p_token,p_realm,p_cmd,p_hero}){
  assert.equal(p_token,tokens[i])
  assert.equal(p_realm,'prod')
  const result=await db.query('select public.party_d02($1,$2,$3::jsonb,$4::jsonb) as snap',
    [p_token,p_realm,JSON.stringify(p_cmd),JSON.stringify(p_hero)])
  const s=result.rows[0].snap
  if(s?.error)throw Error('party_d02 '+s.error)
  if(s?.party?.members?.length===2)partyIds[i]=s.party.id
  return s
}
const port=Number(process.env.PORT??4387),origin='http://127.0.0.1:'+port
const path=name=>join(process.env.SCREENSHOTS||tmpdir(),'street-'+name+'.png')
const vite=await preview({preview:{host:'127.0.0.1',port,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-webgl','--disable-dev-shm-usage','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling',
  '--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
async function login(i){
  const name=names[i],mobile=i===1
  const ctx=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,locale:'pl-PL',serviceWorkers:'block',permissions:['microphone']})
  await ctx.addInitScript(({name,voice})=>{
    localStorage.setItem('exp-instalacja-proponowana','1')
    localStorage.setItem('exp-wyglad-pokazany:'+name.toLowerCase(),'1')
    window.microphoneCalls=0
    window.localTracks=[]
    window.localPeers=[]
    const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia=async opts=>{
      window.microphoneCalls++
      if(!voice)throw Error('Unexpected microphone request')
      const media=await capture(opts)
      window.localTracks.push(...media.getAudioTracks())
      return media
    }
    const RTC=window.RTCPeerConnection
    window.RTCPeerConnection=class extends RTC{constructor(opts){super({...opts,iceServers:[]});window.localPeers.push(this)}}
  },{name,voice})
  const player={name,idik:crypto.randomUUID().slice(0,8).toUpperCase(),start_place:'Lublin',start_x:9476,start_y:12185,map_scale:1.92,
    exp:500,age:12,dead:false,immortal:true,konto:true,trudnosc_wybrana:true,
    save:{swiat:{generacja:'browser',rew:0,czas:Date.now(),dane:{},nr:0,ruchy:[],pozaWalka:0},language:'pl',wersjaExp:2,
      tu:{m:'lublin',x:mobile?13312:13293,y:4925,s:1.92},coins:20,story:{st:'koniec',walked:99},
      flagi:{samouczek:1,nabor:1},missions:{'prolog.recruit.v1':'done'},equip:{bron:'zelazny'}}}
  await ctx.addInitScript(saved => localStorage.setItem('exp-postac', JSON.stringify(saved)), {name,code:player.idik})
  let logged=false
  await ctx.routeWebSocket('**/*',ws=>ws.close())
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url()),fn=u.pathname.split('/').pop()
    if(u.origin===origin)return r.continue()
    if(!u.hostname.endsWith('.supabase.co'))return r.abort()
    let json=null
    try{
      if(fn==='near37_exchange')throw Error('Unexpected QR call')
      if(fn==='login'){
        const data=r.request().postDataJSON()
        assert.equal(data.p_name,name);assert.equal(data.p_idik,player.idik)
        logged=true
        json={token:tokens[i],player}
      }
      if(fn==='street_sync'){
        const args=r.request().postDataJSON()
        assert(logged)
        assert.equal(args.p_token,tokens[i])
        calls[i]++
        json=await sync(i,args)
      }
      if(fn==='party_d02')json=await party(i,r.request().postDataJSON())
      if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[]
      if(fn==='game_settings')json={}
      if(fn==='server_now')json=new Date().toISOString()
      if(fn==='weather')json={cell:'test',at:new Date().toISOString(),h:[]}
      if(['heartbeat','logout','log_error','save_game_v2'].includes(fn))json=true
    }catch(error){errors.push(error.message);console.error(error);return r.abort()}
    return r.fulfill({status:200,json,headers:{'Access-Control-Allow-Origin':origin}})
  })
  const p=await ctx.newPage()
  pages[i]=p
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,180))})
  await p.goto(origin+'/?lang=pl&ostrosc=1&wysokoscSlonca=40&pogoda=czysto')
  await p.locator('#menu .m-device button',{hasText:name}).click({timeout:60000})
  await p.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.querySelector('#loading-map')?.hidden,null,{timeout:120000})
  assert(logged)
  assert.equal(await p.evaluate(()=>__session.name),name)
  assert.equal(await p.locator('#pair37,#pilot-stats').count(),0)
  console.log('Login',name,await p.evaluate(()=>{const s=__game.scene.getScene('game');return [s.city.id,s.player.x,s.player.y,s.player.level]}))
  return p
}
const hit=(p,name)=>p.locator('.n-hit[aria-label="'+name+'"]')
const click=(p,label)=>p.locator('#near-hud').getByRole('button',{name:label,exact:true}).click()
const menu=p=>p.locator('.n-open').click()
async function selectOther(a){
  await menu(a)
  await click(a,'Obok')
  await a.locator('.n-list button').filter({hasText:names[1]}).first().click()
}
async function checkVoice(a,b){
  for(const p of pages){
    await menu(p)
    await click(p,'Opcje')
    await click(p,'Włącz rozmowy głosowe')
    await p.locator('#near-hud').getByText('Wyłącz rozmowy głosowe',{exact:true}).waitFor()
    await menu(p)
  }
  await selectOther(a)
  await click(a,'Pogadamy?')
  await b.locator('.n-invite').filter({hasText:'Pogadamy?'}).waitFor()
  for(const p of pages)assert.equal(await p.evaluate(()=>window.microphoneCalls),0)
  await b.locator('.n-yes').click()
  await Promise.all(pages.map(p=>p.waitForFunction(async ()=>{
    if(!window.localTracks.some(t=>t.readyState==='live'))return false
    for(const pc of window.localPeers){
      if(pc.connectionState==='connected'&&[...(await pc.getStats()).values()].some(x=>x.type==='inbound-rtp'&&x.bytesReceived>0))return true
    }
    return false
  })))
  console.log('No capture before acceptance. Bidirectional WebRTC audio OK')
}
async function both(state){
  await Promise.all(pages.map((p,i)=>hit(p,names[1-i]).waitFor({state})))
  for(const p of pages)assert.equal(await p.locator('.n-hit').count(),state==='detached'?0:1)
}
// Move the actual avatar across the server's discovery radius. Never substitute
// a remote player's pose in the intercepted street request or SQL response.
async function move(p,offset){
  await p.evaluate(async offset=>{
    const game=__game.scene.getScene('game'),{city,player}=game
    const here=window.streetStart??=city.toLatLon(player.x,player.y)
    const next=city.fromLatLon(here.lat+offset,here.lon)
    await city.ensure(next.x,next.y,400)
    const pos=offset===0?next:city.freeNear(next.x,next.y)
    player.setPosition(pos.x,pos.y)
  },offset)
}
const distance=()=>{
  const [a,b]=reports
  return Math.round(111195*Math.hypot(a.lat-b.lat,(a.lon-b.lon)*Math.cos(a.lat*Math.PI/180)))
}
try{
  const a=await login(0),b=await login(1)
  await both('visible')
  assert(distance()<100)
  console.log('Auto-discovery, no QR',distance(),'m')
  await menu(a)
  await click(a,'Cześć!')
  await b.locator('.n-bubble.n-quick').filter({hasText:'Cześć!'}).waitFor()
  await b.screenshot({path:path('mobile-bubble')})
  await menu(b)
  await click(b,'Gest')
  await click(b,'Pomachaj')
  await a.locator('.n-bubble.n-emote').filter({hasText:'👋'}).waitFor()
  await a.screenshot({path:path('desktop-gesture')})
  console.log('Quick message and gesture OK')
  if(voice)await checkVoice(a,b)
  else{
    await menu(b)
    await click(b,'Opcje')
    assert.equal(await b.locator('#near-hud').getByText('Włącz rozmowy głosowe',{exact:true}).count(),0)
    await click(b,'Ukryj mnie na mapie')
    await both('detached')
    assert.equal(await b.evaluate(()=>localStorage.getItem('exp-street-hidden')),'1')
    await menu(b)
    await click(b,'Opcje')
    await click(b,'Pokaż mnie na mapie')
    await both('visible')
    assert.equal(await b.evaluate(()=>localStorage.getItem('exp-street-hidden')),'0')
    console.log('Untrusted accounts have no voice switch. Hide/show OK')
  }
  await move(b,0.0058)
  await both('detached')
  assert(distance()>500)
  console.log('Out of range',distance(),'m')
  if(voice)for(const p of pages)await p.waitForFunction(()=>window.localTracks.every(t=>t.readyState==='ended'))
  await move(b,0)
  await both('visible')
  assert(distance()<100)
  console.log('Back in range',distance(),'m')
  await selectOther(a)
  await click(a,'Zaproś do drużyny')
  await b.locator('.n-invite').filter({hasText:'Drużyna?'}).waitFor()
  await b.screenshot({path:path('mobile-invite')})
  await b.locator('.n-yes').click()
  for(let i=0;i<100&&!(partyIds[0]&&partyIds[1]);i++)await new Promise(r=>setTimeout(r,150))
  assert(partyIds[0]&&partyIds[0]===partyIds[1],'Both clients must fetch the new party')
  await both('visible')
  if(!voice)for(const p of pages)assert.equal(await p.evaluate(()=>window.microphoneCalls),0)
  assert.deepEqual(errors,[])
  console.log('PASS proximity, speech, gesture, distance, party',voice?'voice':'silent mic',calls)
}finally{
  for(const [i,p] of pages.entries())if(p){
    console.log('End',i,await p.evaluate(()=>document.body.innerText.slice(-280)).catch(()=>'-'))
    await p.screenshot({path:path('end'+i)}).catch(()=>{})
  }
  await browser.close();await vite.close();await db.close()
}
