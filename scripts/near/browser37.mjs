import {createRequire} from 'node:module'
import {setup} from './test-db.mjs'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const {db,call}=await setup()
const vite=await preview({preview:{host:'127.0.0.1',port:4380,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-webgl','--no-sandbox','--disable-dev-shm-usage','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling','--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const origin='http://127.0.0.1:4380'
let a,b,ops=0
const errors=[],requests=new Set()
const open=async phone=>{
 const c=await browser.newContext({viewport:phone?{width:844,height:390}:{width:1280,height:720},isMobile:phone,hasTouch:phone,locale:'pl-PL',serviceWorkers:'block',permissions:['microphone']})
 await c.addInitScript(({phone,relay})=>{
   if(!phone)localStorage.setItem('erpeg-google',JSON.stringify({access_token:'local-fixture',expires_at:Date.now()/1000+1200}))
   localStorage.setItem('exp-instalacja-proponowana','1')
   window.pcs=[]
   const peer=window.RTCPeerConnection
   window.RTCPeerConnection=class extends peer{
     constructor(opts){super({...opts,iceServers:[]});window.pcs.push(this)}
     createDataChannel(...args){if(relay)throw Error('offline');return super.createDataChannel(...args)}
   }
   const url=window.URL
   window.URL=class extends url {set hash(val){super.hash=val;if(String(val).startsWith('para='))window.qr=this.href}get hash(){return super.hash}}
 },{phone,relay:!!process.env.RELAY})
 await c.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin===origin)return r.continue()
    if(u.pathname.endsWith('/near37_exchange')){
      ops++
      const args=r.request().postDataJSON()
      const m=await call(args,r.request().headers().authorization==='Bearer local-fixture')
      return r.fulfill({status:200,json:m,headers:{'Access-Control-Allow-Origin':origin}})
    }
    requests.add(u.pathname.split('/').pop())
    await r.abort()
 })
 const p=await c.newPage()
 p.setDefaultTimeout(48000)
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.message.slice(0,200))})
 return p
}
try{
 a=await open(false);b=await open(true)
 await a.goto(origin+'/?multi=1&lang=pl&ostrosc=1&wysokoscSlonca=40&pogoda=czysto')
 await a.locator('#pair37 button').click()
 await a.locator('#pair37 canvas').waitFor()
 const qr=await a.evaluate(()=>window.qr)
 console.log('QR created',!!qr)
 await b.goto(qr)
 await b.locator('#pair37 button').click()
 const pages=[a,b]
 await Promise.all(pages.map(async p=>{
   await p.waitForSelector('#near-hud',{state:'attached',timeout:85000})
   await p.waitForFunction(()=>window.__game.scene.getScene('game').firstViewReady(),null,{timeout:85000})
   console.log(await p.evaluate(()=>[__session.name,__game.scene.getScene('game').scene.isPaused(),__session.exp]))
 }))
 await a.locator('.n-hit[aria-label="Mira"]').waitFor({state:'attached'})
 await b.locator('.n-hit[aria-label="Gniewko"]').waitFor({state:'attached'})
 await a.locator('#pilot-stats button[aria-controls]').click()
 await a.waitForTimeout(2800)
 console.log('Network',await a.locator('#pilot-values').innerText())
 await a.getByText('Przywołaj wroga',{exact:true}).click()
 await a.waitForFunction(()=>[...__game.scene.getScene('game').surface.bodies.values()].some(e=>e.life&&e.enemy.getData('worldSlot')?.[0]==='pilot'))
 const life=await a.evaluate(()=>[...__game.scene.getScene('game').surface.bodies.values()].find(e=>e.enemy.getData('worldSlot')?.[0]==='pilot').life)
 await b.waitForFunction(l=>[...__game.scene.getScene('game').surface.bodies.values()].some(e=>e.life===l),life)
 console.log('Same combat entity on both devices')
 await a.locator('#pilot-stats button[aria-controls]').click()
 const menu=p=>p.locator('.n-open').click()
 const go=(p,t)=>p.locator('#near-hud button').filter({hasText:t}).first().click()
 for(const p of pages){
   await menu(p);await go(p,'Opcje');await go(p,'Włącz rozmowy')
   await p.getByText('Wyłącz rozmowy głosowe',{exact:true}).waitFor();await menu(p)
 }
 await menu(a);await go(a,'Obok');await go(a,'Mira');await go(a,'Pogadamy?')
 await b.locator('.n-yes').waitFor()
 await b.screenshot({path:'/tmp/m37invite.png'})
 await b.locator('.n-yes').click()
 for(const p of pages)await p.waitForFunction(async()=>{for(const pc of window.pcs)if(pc.connectionState==='connected'&&[...(await pc.getStats()).values()].some(x=>x.type==='inbound-rtp'&&x.bytesReceived>0))return true})
 console.log('RTP both directions OK')
 await menu(a);await a.locator('.n-write input').fill('Pogadamy?')
 await a.locator('.n-write input').press('Enter')
 await b.locator('.n-bubble').waitFor({state:'attached'})
 if(await a.locator('.n-panel').isHidden())await menu(a)
 await go(a,'Obok');await go(a,'Mira');await go(a,'Zaproś do drużyny')
 await b.locator('.n-yes').click()
 await menu(b);await go(b,'Opcje');await b.getByText('Opuść drużynę').waitFor()
 await go(b,'Zakończ rozmowę')
 await a.locator('.n-contact').waitFor({state:'detached'})
 console.log('Party + bubble OK',ops)
 await b.locator('#pilot-stats button[aria-controls]').click()
 await b.getByText('550 m',{exact:true}).click()
 await a.locator('.n-hit[aria-label="Mira"]').waitFor({state:'detached'})
 await b.getByText('14 m',{exact:true}).click()
 await a.locator('.n-hit[aria-label="Mira"]').waitFor({state:'attached'})
 await b.getByText('Rozłącz na 10 s',{exact:true}).click()
 await a.locator('.n-hit[aria-label="Mira"]').waitFor({state:'detached'})
 await a.locator('.n-hit[aria-label="Mira"]').waitFor({state:'attached'})
 assert.deepEqual(errors,[])
 assert(!requests.has('save_game_v2'))
 console.log('PASS',Array.from(requests))
}finally{
 for(const [i,p] of [a,b].entries())if(p){
   console.log('end',i,await p.evaluate(()=>document.body.innerText.slice(-230)).catch(()=>'-'))
   await p.screenshot({path:'/tmp/m37end'+i+'.png'}).catch(()=>{})
 }
 await browser.close();await vite.close();await db.close()
}
