import assert from 'node:assert/strict';
import {appendFileSync,writeFileSync,readFileSync} from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT || 4173;
const remote=!!process.env.REMOTE
const TELEFON = process.env.TELEFON === '1';
const browser = await chromium.launch({ executablePath:process.env.BROWSER_EXECUTABLE || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-webgl'] });
const ctx = await browser.newContext(TELEFON
  ? { viewport: { ...(process.env.PION ? {width:390,height:844} : {width:844,height:390}) }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL' }
  : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
let lastSave, saves=0;
import {CityMap,PX_PER_M} from '../../src/map/CityMap.ts'
const startPort=JSON.parse(readFileSync('src/porty/porty.json')).find(p=>p.id==='p01')
const D=startPort.doors[0]
const startCity=new CityMap(JSON.parse(readFileSync('public/'+startPort.path)),startPort.map)
const szczelina={campaign:"pilot",plan:{A:D,B:D,D,toB:[],toD:[],compact:true},progress:{version:1,scene:12,cursor:0,origin:2,reply:'',question:'',seen:[],marks:['finish_intro'],outside:true,round:0,hurt:0,revision:0}}
const save={wersjaExp:2,coins:140,story:{st:'koniec',walked:99,piec:{szczelina,trasy:{},powroty:{}}},flagi:{samouczek:1},tu:{m:startCity.id,...startCity.fromLatLon(D.lat,D.lon),s:PX_PER_M}}
if(remote)Object.assign(save.tu,{x:900,y:1650})
if(TELEFON)save.story.f07={version:1,A:'p01',B:'p02',B1:'p02/archiwum',etap:'bilet',numer:'F07MOBILE',pieczec:'p01',oprawa:true,odpowiedzi:['I'],kursy:[],odebrano:false}
await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await ctx.routeWebSocket('**/*',ws=>ws.close());
await ctx.route('**/*.supabase.co/**', (r) => {
  const n = new URL(r.request().url()).pathname.split('/').pop();
  assert.ok(!["port_pilot","port_l09"].includes(n));
  let body = null;
  if(n==='save_game_v2'){lastSave=r.request().postDataJSON().p_save;saves++;}
  if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'LOCALXYZ', start_place: 'x', start_x: 7600, start_y: 6400, map_scale: 1.92, save: lastSave??save, exp:'30000', dead: false, age: 12, konto: true, immortal: false } };
  if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
  if (n === 'game_settings') body = {};
  if (n === 'server_now') body = new Date().toISOString();
  if (n === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (['heartbeat', 'save_game', 'save_game_v2', 'logout', 'log_error'].includes(n)) body = true;
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const errs = [];

async function wejdz(p=undefined) {

  p??=await ctx.newPage();
  p.setDefaultTimeout(7500)
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))console.log(m.text().slice(0,160))})
  p.on('response',m=>{if(m.status()>=400)console.log(m.status(),m.url().slice(0,150))})

  p.on('pageerror', (e) => {console.error(e.message);errs.push(e.message)});

  await p.addInitScript(() => { try { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'LOCALXYZ' })); localStorage.setItem('exp-instalacja-proponowana', '1'); } catch { /* */ } });
  await p.goto(`http://127.0.0.1:${PORT}/?wysokoscSlonca=40&pora=lato&lang=pl&ostrosc=1&pogoda=czysto&slonce=0`);
  const go = p.locator('#menu .m-device button', { hasText: 'Jam' });
  await go.waitFor({ timeout: 90000 });
  await p.waitForTimeout(1500); // the menu's own background loading settles, as for a player reading it
  await p.evaluate(() => document.querySelectorAll('dialog#instalacja').forEach((d) => d.remove()));
  const t0 = Date.now();
  await (TELEFON ? go.tap() : go.click());
  await p.waitForFunction(() => {
    const g = window.__game?.scene.getScene('game');
    const cover = document.querySelector('#loading-map');
    return window.__game?.scene.isActive('game') && g.firstViewReady?.() && (!cover || cover.hidden);
  }, null, { timeout: 180000, polling: 50 });

  console.log('ready',Date.now()-t0);

  await p.waitForTimeout(500)
  return p
}
const p=await wejdz()
const sleep=ms=>p.waitForTimeout(ms)
const key=k=>p.keyboard.press(k)
const state=()=>p.evaluate(()=>{
 const g=window.__game.scene.getScene('game'),h=window.__game.scene.getScene('port')
 return [g.whereText(),g.port?.f?.etap,g.port?.open,g.port?.targets().map(a=>[a.label,a.x,a.y]),g.port?.h.can(),h.scene.isActive()&&[h.player?.x,h.player?.y,h.celBohatera()?.napis],document.querySelector('#accessible-dialog-title')?.textContent]
})
const film=process.env.FILM
const extra=!!process.env.EXTRA
const out=process.env.OUT||'work/f07'
await mkdir(out,{recursive:true})
let count=0,cdp,prev=0
const mark=name=>{if(film)appendFileSync(out+'/events.txt',count+' '+name+'\n')}
if(film){
 cdp=await ctx.newCDPSession(p)
 cdp.on('Page.screencastFrame',e=>{
   void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   if(e.metadata.timestamp-prev<.047)return
   prev=e.metadata.timestamp
   writeFileSync(out+'/'+(++count)+'.jpg',Buffer.from(e.data,'base64'))
   appendFileSync(out+'/times.txt',prev+'\n')
 })
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:1})
}
const pause=async n=>{if(film)await sleep(n)}
const snap=async name=>{
 await pause(460);mark(name)
 console.log(name,await state())
 await p.screenshot({path:out+'/'+name+'.jpg',quality:88})
}
const act=async()=>{await sleep(570);mark('act');await key('e');await sleep(300)}
const btn=async name=>{const b=p.getByRole('button',{name,exact:true});await b.waitFor({timeout:9500});await pause(310);mark('btn '+(await p.locator('#accessible-dialog-text').innerText()).slice(0,42));await b.click()}
const lines=async n=>{for(let i=0;i<n;i++)await btn('Dalej')}
async function hall(){
 await act()
 await p.waitForFunction(()=>window.__game.scene.getScene('port')?.player?.active)
 await sleep(350)
}
async function walk(key,axis,limit,incr){
 mark('walk '+key);await p.keyboard.down(key)
 try{await p.waitForFunction(([axis,limit,incr])=>{const h=window.__game.scene.getScene('port');return (h.player[axis]-limit)*incr>=0},[axis,limit,incr],{timeout:11500,polling:30})}
 finally{await p.keyboard.up(key);mark('stop')}
 await sleep(180)
}
const frame=p.frameLocator('#komora')
const inside=async id=>{await pause(780);mark('inside '+id);await frame.locator('#'+id).click()}
// Position only the browser fixture at a validated interaction. The road is checked separately by l07.mjs.
async function atGoal(){
 const label=await p.evaluate(()=>{
  const g=window.__game.scene.getScene('game'),goal=g.port.goal()
  const {x,y}=goal.pos
  if(!g.city.isFree(x,y,4,4))throw Error('Zablokowany cel')
  g.player.setPosition(x,y)
  return goal.text
 })
 console.log('PUNKT',label);await sleep(1150)
}
const stage=async id=>{await p.waitForFunction(id=>window.__game.scene.getScene('game')?.port?.f?.etap===id,id,{timeout:13000});await sleep(400)}
if(TELEFON){
 try{
  const c=await ctx.newCDPSession(p)
  const tapAct=async()=>{await sleep(550);await p.locator('.hs-akcja').tap();await sleep(550)}
  const goUp=async()=>{
    const [x,y,rot,h]=await p.evaluate(()=>{const v=window.__game.scene.getScene('ui').joyHome;return [v.x,v.y,document.documentElement.classList.contains('exp-obrot'),innerHeight]})
    console.log('Joystick',x,y,rot,h)
    for(const [type,dy] of [['touchStart',0],['touchMove',-64]])await c.send('Input.dispatchTouchEvent',{type,touchPoints:[rot?{x:y+dy,y:p.viewportSize().height-x,id:1}:{x,y:y+dy,id:1}]})
    await p.waitForFunction(()=>window.__game.scene.getScene('port').player.y<527,null,{timeout:8500})
    await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  if(process.env.PION)await snap('pion')
  await p.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()})
  await sleep(600)
  await snap('tel');await tapAct()
  await p.waitForFunction(()=>window.__game.scene.getScene('port')?.player?.active)
  await sleep(350);await goUp();await snap('hala');await tapAct()
  const labels=frame.locator('#labels')
  await labels.waitFor();await sleep(650)
  for(const r of [362,274,186]){
    const box=await labels.evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})
    const u=(384+r*Math.sin(.69))/768,v=(448-r*Math.cos(.69))/512
    const rotated=await p.evaluate(()=>document.documentElement.classList.contains('exp-obrot'))
    const ax=box.x+box.width*u,ay=box.y+box.height*v;await p.touchscreen.tap(rotated?ay:ax,rotated?p.viewportSize().height-ax:ay)
    await sleep(350)
  }
  await snap('telbilet')
  if(process.env.PION)await snap('pionbilet')
  await frame.locator('#ride').tap()
  await frame.locator('#cancel').tap()
  assert.equal((await state())[1],'bilet')
  await frame.locator('#ride').tap()
  await frame.locator('#ok').tap()
  await stage('tablica')
  await p.locator('.port-transfer').waitFor({state:'detached',timeout:47000})
  await snap('telmalta')
  assert.equal(lastSave.tu.m,'lot-1')
  await wejdz(p);await snap('wznow')
  assert.equal((await state())[1],'tablica')
  assert.match((await state())[0],/^lot-1 /)
  assert.deepEqual(errs,[])
 }catch(e){console.log(e.message);await snap('fail');process.exitCode=1}
 finally{await browser.close()}
 process.exit(process.exitCode??0)
}
try{
 await snap('start');await act();await lines(10);await btn('Poszukam planu');await stage('mira');await snap('quest')
 if(remote){
  assert.ok(lastSave.story.f07.dojazd)
  await atGoal();await act();await btn('Jadę')
  await p.waitForFunction(()=>window.__game.scene.getScene('game')?.port?.f?.dojazd?.used)
  await p.locator('.port-transfer').waitFor({state:'detached',timeout:47000});await sleep(1300)
 }
 await hall();await snap('down');await walk('w','y',495,-1);await snap('up');await act();await lines(6);if(extra){await btn('II · Wyciszenie');await lines(1)}await btn('I · Powrót');await lines(5);await stage('bilet')
 await frame.locator('#labels').focus()
 await sleep(600);await snap('dial')
 for(const k of ['ArrowRight','ArrowDown','ArrowRight','ArrowDown','ArrowRight']){await key(k);await sleep(420)}
 await snap('dial2')
 await inside('ride');await inside('ok')
 await stage('tablica');await p.locator('.port-transfer').waitFor({state:'detached',timeout:47000});await sleep(1250);await snap('luqa')
 await act();await lines(8);await stage('archiwum')
 const street=lastSave.story.f07.archiwum
 if(street){assert.ok(street.metry>=280&&street.metry<=650);await atGoal()}
 else{await hall();await walk('w','y',483,-1);await walk('a','x',285,-1)}
 await snap('arch');await act();await lines(3)
 if(extra){await btn('Wieża nad rzeką');await lines(1);await btn('Rzeka bez mostu');await lines(1)}
 await btn('Młyn z dzwonem i dwie łodzie');await lines(2);await btn('Odwróć arkusz');await lines(5);await stage('alma')
 if(street){await atGoal();await hall();await walk('w','y',483,-1)}
 await walk('d','x',1377,1);await snap('slot');await act();await lines(5)
 await inside('restore');await frame.locator('[data-p="1,1"]').click();await frame.locator('[data-p="0,1"]').click();await snap('write');await inside('write');await lines(6);await stage('powrot')
 assert.equal(lastSave.story.f07.kamien.z,'p02')
 await walk('a','x',880,-1);await act();await frame.locator('#ride').waitFor();await sleep(550);await snap('back');await inside('ride');await inside('ok')
 await stage('zloz');await p.locator('.port-transfer').waitFor({state:'detached',timeout:47000});await sleep(1250);await snap('home')
 await hall();await walk('w','y',492,-1);await act();await lines(3);if(extra){await btn('Później');await act();await lines(3)}await btn('Złóż żeton');await lines(8)
 await stage('gotowe');await snap('done');await pause(900);await act();await pause(900);await snap('closed');await walk('d','x',1377,1);await act();await snap('journal');await pause(1400)
 assert.equal(lastSave.story.f07.kamien.depozyt,'p02')
 // A prepared regional map can own the same door as the port extract.
 // Verify the actual saved position on the active map, then the restored player.
 const home=async saved=>{
  const check=await p.evaluate(({saved,doors,scale})=>{
   const g=window.__game.scene.getScene('game'), c=g.city
   const {x,y}=saved?{x:saved.x*scale/(saved.s||scale),y:saved.y*scale/(saved.s||scale)}:g.player
   const metres=Math.min(...doors.map(d=>{
    const door=c.fromLatLon(d.lat,d.lon)
    return Math.hypot(x-door.x,y-door.y)/scale
   }))
   return {map:c.id,metres,stage:g.port.f?.etap,done:g.port.f?.odebrano,tickets:g.port.f?.kursy.length}
  },{saved,doors:startPort.doors,scale:PX_PER_M})
  if(saved)assert.equal(saved.m,check.map)
  assert.ok(check.metres<=7,JSON.stringify(check))
  assert.equal(check.stage,'gotowe')
  assert.equal(check.done,true)
  assert.equal(check.tickets,2)
  console.log(saved?'Saved at door':'Reloaded at door',check)
 }
 await home(lastSave.tu)
 assert.equal(lastSave.story.f07.kursy.length,2)
 assert.equal(lastSave.story.piec.szczelina.progress.scene,12)
 assert.equal(lastSave.coins,140)
 assert.ok(lastSave.story.f07.odebrano)
 if(!extra&&!remote){
  await wejdz(p)
  await home(null)
  assert.equal(lastSave.story.f07.kamien.depozyt,'p02')
  assert.equal(lastSave.coins,140)
  await snap('wznow-dom')
 }
 if(extra||remote){
  if(extra)assert.deepEqual(lastSave.story.f07.odpowiedzi,['II','I','tower','river','plan'])
  await btn('Zamknij')
  await walk('a','x',856,-1)
  await walk('s','y',763,1).catch(async e=>{if((await state())[5])throw e})
  await p.waitForFunction(()=>!window.__game.scene.isActive('port'))
  await snap('outside')
  if(remote){
   await act();await btn('Wracamy')
   await p.waitForFunction(()=>window.__game.scene.getScene('game')?.port?.f?.dojazd?.back)
   await p.locator('.port-transfer').waitFor({state:'detached',timeout:47000})
   assert.equal(lastSave.story.f07.dojazd.back,true)
   await snap('przewoznik')
  }
 }
 assert.deepEqual(errs,[])
}catch(e){console.log(e.message);await snap('fail');process.exitCode=1}
finally{mark('end');if(cdp)await cdp.send('Page.stopScreencast');console.log('end',lastSave?.story?.f07,errs);await browser.close()}
