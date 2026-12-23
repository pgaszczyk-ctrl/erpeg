import {readFile} from 'node:fs/promises'
const sample=await readFile('data/world-sample/lublin.pmtiles')
// Run from the repository root after npm run build. Remote requests are intercepted.
// MOBILE=1 for a touch phone, SMALL=1 for 568x320. Set SCREENSHOTS to an existing directory.
// Login uses the real form with temporary local fixture accounts.
import {createRequire} from 'node:module'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setupStreet} from './street-db.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const voice=true
const names=['Irys','Witold']
const tokens=names.map(()=>crypto.randomUUID())
const errors=[],pages=[]
const {db,add,call}=await setupStreet()
global.gc?.()
for(const [i,name] of names.entries())await add(name,tokens[i],voice)
async function sync(args){
  const m=await call(args)
  if(m?.error)throw Error('street_sync '+m.error)

  return m
}
async function party(i,{p_token,p_realm,p_cmd,p_hero}){
  assert.equal(p_token,tokens[i])
  assert.equal(p_realm,'prod')
  const result=await db.query('select public.party_d02($1,$2,$3::jsonb,$4::jsonb) as snap',
    [p_token,p_realm,JSON.stringify(p_cmd),JSON.stringify(p_hero)])
  const s=result.rows[0].snap
  if(s?.error)throw Error('party_d02 '+s.error)

  return s
}
let sent;const port=Number(process.env.PORT??4387),origin='http://127.0.0.1:'+port
const path=name=>join(process.env.SCREENSHOTS||tmpdir(),'street-'+name+'.png')
const vite=await preview({build:{outDir:process.env.BUILD_DIR||'dist'},preview:{host:'127.0.0.1',port,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-webgl','--disable-dev-shm-usage','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling',
  '--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
async function login(i){
  const name=names[i],mobile=i===1
  const ctx=await browser.newContext({viewport:mobile?process.env.SMALL?{width:568,height:320}:{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile,locale:'pl-PL',serviceWorkers:'block',permissions:['microphone']})
  await ctx.addInitScript(name=>{
    localStorage.setItem('exp-instalacja-proponowana','1')
    localStorage.setItem('exp-wyglad-pokazany:'+name.toLowerCase(),'1')
    window.microphoneCalls=0
    navigator.mediaDevices.getUserMedia=async()=>{window.microphoneCalls++;throw Error('Unexpected microphone access')}
  },name)
  const player={name,idik:crypto.randomUUID().slice(0,8).toUpperCase(),start_place:'Lublin',start_x:9476,start_y:12185,map_scale:1.92,
    exp:1420,age:12,dead:false,immortal:true,konto:true,trudnosc_wybrana:true,
    save:{swiat:{generacja:'browser',rew:0,czas:Date.now(),dane:{},nr:0,ruchy:[],pozaWalka:0},language:'pl',wersjaExp:2,
      tu:{m:'w:51.2478,22.5621',x:0,y:0,s:1.92},coins:2310,diamenty:15,story:{st:'koniec',walked:99},
      flagi:{samouczek:1,nabor:1},missions:{'prolog.recruit.v1':'done'},equip:{bron:'zelazny'}}}
  await ctx.addInitScript(saved => localStorage.setItem('exp-postac', JSON.stringify(saved)), {name,code:player.idik})
  let logged=false
  await ctx.routeWebSocket('**/*',ws=>ws.close())
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url()),fn=u.pathname.split('/').pop()
    if(u.pathname.endsWith('/map/world.json'))return r.fulfill({json:{lublin:[],towns:[],edges:[]}})
    if(u.origin===origin)return r.continue()
    if(!u.hostname.endsWith('.supabase.co'))return r.abort()
    let json=null
    try{
      if(fn==='report_bug'){sent=r.request().postDataJSON();json=true}
      if(fn==='ma_stan')json={enabled:false}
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
        json=await sync(args)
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
  await ctx.route((u) => u.pathname.endsWith('/sample.pmtiles'), (route) => {
    const m = /bytes=(\d+)-(\d+)/.exec(route.request().headers().range ?? '');
    if (!m) return route.fulfill({ status: 200, body: sample });
    const a = +m[1], b = Math.min(+m[2], sample.length - 1);
    return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
  });
  const p=await ctx.newPage()
  pages[i]=p
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,180))})

  await p.goto(origin+'/?lang=pl&ostrosc=1&wysokoscSlonca=40&pogoda=czysto&nabor=0&lowiska=0&live=1&pora=lato&slonce=0&world='+origin+'/sample.pmtiles')
  await p.waitForTimeout(1700)
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(x=>x.close()))

  await p.getByRole('button',{name:'▶ '+name}).click({timeout:45000})
  await p.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.querySelector('#loading-map')?.hidden,null,{timeout:120000})
  await p.evaluate(()=>{const g=__game.scene.getScene('game');g.noHurtUntil=Infinity;g.protectUntil=0;g.player.ochronaM=0;__game.scene.getScene('ui').closeDialog()})
  assert(logged)
  assert.equal(await p.evaluate(()=>__session.name),name)
  assert.equal(await p.locator('#pair37,#pilot-stats').count(),0)
  console.log('Login',name,await p.evaluate(()=>{const s=__game.scene.getScene('game');return [s.city.id,s.player.x,s.player.y,s.player.level]}))
  return p
}

try{
  const i=+process.env.MOBILE||0;
  const p=await login(i)
  const snap=async label=>{await p.waitForTimeout(550);await p.screenshot({path:path(i+'-'+label)})}
  await p.locator('.n-mic[data-state=off]').waitFor({timeout:45000})
  await p.waitForTimeout(4200)
  const rail=await p.locator('.n-open,.n-mic,.n-feedback').evaluateAll(all=>all.map(e=>{
    const r=e.getBoundingClientRect()
    return [r.x,r.y,r.bottom,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e]
  }))
  assert.equal(rail.length,3)
  assert(rail.every(([x,y,b,hit],j)=>hit&&x===rail[0][0]&&(!j||y>rail[j-1][2])))
  console.log('HUD',rail)
  await snap('off')
  await p.locator('.n-mic')[i?'tap':'click']()
  await p.locator('.n-mic[data-state=ready]').waitFor()
  await p.waitForTimeout(3700)
  await snap('ready')
  assert.equal(await p.evaluate(()=>window.microphoneCalls),0)
  await p.locator('.n-feedback')[i?'tap':'click']()
  await p.locator('#prompt textarea').waitFor()
  await snap('form')
  assert(await p.locator('#prompt button').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().bottom<=innerHeight)))
  assert(await p.evaluate(()=>__game.scene.isPaused('game')))
  await p.locator('#prompt button').filter({hasText:'Anuluj'}).click()
  await p.waitForFunction(()=>window.__game.scene.isActive('game'))
  assert(!sent)
  await p.locator('.n-feedback')[i?'tap':'click']()
  await p.locator('#prompt textarea').fill('Sprawdzam lokalne zgłoszenie')
  if(i)await p.locator('#prompt input[type=checkbox]').uncheck()
  await p.locator('#prompt button').filter({hasText:'Wyślij'}).click()
  await p.waitForFunction(()=>window.__game.scene.isActive('game'))
  assert.equal(sent.p_text,'Sprawdzam lokalne zgłoszenie')
  assert.equal(!!sent.p_shot,!i)
  assert.deepEqual(errors,[])
  console.log('PASS controls, feedback cancel, submit, screenshot, resume')
}finally{
 for(const p of pages)if(p){console.log((await p.locator('body').innerText()).slice(-400));await p.screenshot({path:path('last-'+process.env.MOBILE)}).catch(()=>{})}
 await browser.close();await vite.close();await db.close()
}
