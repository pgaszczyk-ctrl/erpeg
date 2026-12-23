// Isolated street integration. Synthetic map coordinates and outfits, local database,
// real street polling, UI, invitation, speech and WebRTC with simulated microphones.
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {setupStreet} from './street-db.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const {db,add,call}=await setupStreet()
await db.exec("create table public.ma_miasta(name text,lat float8,lon float8);insert into public.ma_miasta values ('Lublin',51.2506,22.5701),('Ljubljana',46.0511,14.5051)")
await db.exec(readFileSync('docs/sql/street-friends.sql','utf8'))
for(const n of ['Irys','Witold','Mira'])await add(n,n,true)
await add('Guest','Guest',false)
const files={}
for(const src of ['near/street','near/ui','near/uiArt','near/audio','near/audio-ambient','near/audio-map','near/audio-relay','near/friends','odcinki','i18n','czasPodrozy']){
 const code=readFileSync('src/'+src+'.ts','utf8')
 files['/'+src]=stripTypeScriptTypes(code,{mode:'transform'}).replace("import './ui.css';",'')
}
files['/api']=`export async function rpc(fn,args){
 const r=await (await fetch('/'+fn,{method:'POST',body:JSON.stringify(args)})).json()
 if(r?.error)throw Error(r.error);return r
}`
files['/party/world']=`export const localPose=()=>({lat:window.latitude,lon:22.56,level:0,lift:0,walking:false,angle:0}),safeOutfit=x=>x,nearLabel=()=>null,receiveStreet=()=>{},gestureNear=()=>{}`
files['/party/client']='export const refreshStreetParty=async()=>{},request=async()=>{}'
files['/inventory']='export const gear={equip:{}}'
files['/quests']='export const session={token:location.hash.slice(1),idik:location.hash.slice(1)}'
files['/content/historia']='export const poziomPostaci=()=>1'
files['/chibi/LudzikChibi']='export const strojPostaci=()=>({})'
files['/chibi/rysownik']='export const renderuj=()=>({w:1,h:1,ox:1,oy:1,px:new Uint8ClampedArray(4)})'
files['/screen']='export const OSTROSC=1'
files['/music']='export const voiceMix=()=>{}'
const html=`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#22302d}${readFileSync('src/near/ui.css','utf8')}</style>
<script type="module">
import {connectStreet} from '/near/street'
window.latitude=location.hash==='#Irys'?51.249:51.25
window.mics=0;window.rtc=[]
const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
navigator.mediaDevices.getUserMedia=opts=>{window.mics++;return get(opts)}
const RTC=RTCPeerConnection
window.RTCPeerConnection=class extends RTC{constructor(opts){super({...opts,iceServers:[]});window.rtc.push(this)}}
connectStreet({player:{x:1,y:1,level:0},city:{buildingAt:()=>null,fromLatLon:()=>({x:1,y:2})}},new AbortController().signal)
</script>`
const errors=[]
let friendReads=0
const server=createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 try{
   if(req.method==='POST'){
     let data='';for await(const chunk of req)data+=chunk
     const args=JSON.parse(data)
     res.setHeader('content-type','application/json')
     if(path==='/street_sync')return res.end(JSON.stringify(await call(args)))
     if(path==='/street_friends'){
       friendReads++
       const r=await db.query('select public.street_friends($1,$2::jsonb) r',[args.p_token,args.p_cmd])
       return res.end(JSON.stringify(r.rows[0].r))
     }
   }
   if(path==='/'){res.setHeader('content-type','text/html');return res.end(html)}
   if(files[path]){res.setHeader('content-type','text/javascript');return res.end(files[path])}
   res.writeHead(404);res.end()
 }catch(e){errors.push(e.message);res.writeHead(500);res.end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--no-zygote','--no-sandbox','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling','--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const pages=[]
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click()
const menu=async p=>{if(!await p.locator('.n-panel').isVisible())await p.locator('.n-open').click()}
async function other(p,n){await menu(p);await click(p,'Obok');await click(p,n)}
try{
 for(const [name,width,height] of [['Irys',1280,720],['Witold',844,390]]){
   const p=await browser.newPage({viewport:{width,height},locale:'pl-PL',hasTouch:height===390,permissions:['microphone']})
   pages.push(p);p.setDefaultTimeout(10000)
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=pl#'+name)
 }
 const [a,b]=pages
 const mic=(p,mode)=>p.locator('.n-mic[data-state='+mode+']')
 for(const p of pages){
   await mic(p,'off').waitFor()
   const rail=await p.locator('.n-open,.n-mic,.n-feedback').evaluateAll(all=>all.map(e=>{
     const r=e.getBoundingClientRect()
     return [r.x,r.y,r.bottom,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e]
   }))
   assert.equal(rail.length,3)
   assert(rail.every(([x,y,b,hit],i)=>hit&&x===rail[0][0]&&(!i||y>rail[i-1][2])))
 }
 await mic(a,'off').click()
 await mic(a,'ready').waitFor()
 await a.reload()
 await mic(a,'ready').waitFor()
 assert.equal(await a.evaluate(()=>window.mics),0)
 const pageUrl=a.url()
 await a.goto(pageUrl.split('#')[0]+'&other=1#Mira')
 await mic(a,'off').waitFor()
 await a.goto(pageUrl.split('#')[0]+'&other=2#Guest')
 await mic(a,'off').click()
 await a.getByText('Głos jest dostępny dla kont testowych.').waitFor()
 assert.equal(await a.evaluate(()=>window.mics),0)
 await a.goto(pageUrl)
 await mic(a,'ready').waitFor()
 await mic(a,'ready').click()
 await mic(a,'off').waitFor()
 await a.reload()
 await mic(a,'off').waitFor()
 assert.equal(await a.evaluate(()=>window.mics),0)
 console.log('PASS shortcut layout, opt-in, per-character isolation, opt-out after reload')
 await other(a,'Witold')
 await click(a,'Włącz rozmowy głosowe')
 await a.getByText(/Drugi gracz musi/).waitFor()
 await other(b,'Irys')
 await click(b,'Włącz rozmowy głosowe')
 await click(a,'Pogadamy?')
 await b.locator('.n-yes').waitFor()
 for(const p of pages)assert.equal(await p.evaluate(()=>window.mics),0)
 await b.locator('.n-yes').click()
 for(const p of pages)await p.waitForFunction(async()=>{
   for(const pc of window.rtc)if(pc.connectionState==='connected'&&[...(await pc.getStats()).values()].some(x=>x.type==='inbound-rtp'&&x.bytesReceived>0))return true
   return false
 },null,{timeout:20000})
 console.log('PASS voice from both profiles, no mic before consent and RTP both ways')
 await mic(b,'live').waitFor()
 await mic(a,'live').click()
 await mic(a,'muted').click()
 await mic(a,'live').waitFor()
 console.log('PASS mute and unmute on the active call')
 if(process.env.ABRUPT==='1'){
   // Simulate an interrupted app with no server-side leave acknowledgement.
   await a.route('**/street_sync',async r=>{
      if(r.request().postDataJSON().p_pose===null)return r.abort()
      return r.continue()
   })
   await a.reload()
   await mic(a,'ready').waitFor()
   await mic(b,'ready').waitFor()
   await a.locator('.n-open').click()
   await a.waitForTimeout(1700)
   assert.equal(await a.evaluate(()=>window.mics),0)
   assert.equal(await a.locator('.n-contact').count(),0)
   assert.deepEqual(errors,[])
   console.log('PASS abrupt reload, no old pair nor microphone, opt-in retained')
 }else{
   await other(a,'Witold · Głos')
   await click(a,'Dodaj do znajomych')
   await a.getByText('Wysłane zaproszenie').waitFor()
   await menu(b);await click(b,'Znajomi');await click(b,'Przyjmij')
   await click(b,'Udostępnij pozycję')
   await a.getByText(/Online · N · ≈ 100 m/).waitFor()
   await a.getByText(/okolice miasta Lublin/).waitFor()
   await b.evaluate(()=>window.latitude=51.26)
   await a.getByText(/Online · N · ≈ 1,2 km/).waitFor()
   for(const p of pages){
     assert(await p.locator('.n-panel').evaluate(x=>x.scrollWidth<=x.clientWidth&&x.getBoundingClientRect().bottom<=innerHeight))
     if(process.env.SCREENSHOTS)await p.screenshot({path:process.env.SCREENSHOTS+'/friends-'+p.viewportSize().width+'.png'})
     await click(p,'Zamknij')
   }
   const before=friendReads
   await a.waitForTimeout(5400)
   assert.equal(friendReads,before)
   assert.deepEqual(errors,[])
   console.log('PASS both menus, invitation, acceptance, opt-in, distance past 500 m, no hidden polling')
 }
}finally{
 for(const p of pages)console.log((await p.locator('body').innerText()).slice(-245))
 await browser.close();server.close();await db.close()
}
