import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT || 4173;
const remote=!!process.env.REMOTE
const TELEFON = process.env.TELEFON === '1';
import {preview} from 'vite'
const web=await preview({preview:{port:Number(PORT),host:'127.0.0.1',strictPort:true}})
const {Client}=require(process.env.PORT_TEST_PG)
const pg=new Client({host:'127.0.0.1',port:5489,user:'agent',database:'t01'})
await pg.connect()
assert.equal((await pg.query("select current_setting('portfixture.test') as v")).rows[0].v,'yes')
const browser = await chromium.launch({ executablePath:process.env.BROWSER_EXECUTABLE || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-webgl'] });
const ctx = await browser.newContext(TELEFON
  ? { viewport: { ...(process.env.PION ? {width:390,height:844} : {width:844,height:390}) }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL' }
  : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
let lastSave, saves=0;
await mkdir("work",{recursive:true})
import {CityMap,PX_PER_M} from '../../src/map/CityMap.ts'
const startPort=JSON.parse(readFileSync('src/porty/porty.json')).find(p=>p.id==='p01')
const D=startPort.doors[0]
const startCity=new CityMap(JSON.parse(readFileSync('public/'+startPort.path)),startPort.map)
const szczelina={campaign:"pilot",plan:{A:D,B:D,D,toB:[],toD:[],compact:true},progress:{version:1,scene:12,cursor:0,origin:2,reply:'',question:'',seen:[],marks:['finish_intro'],outside:true,round:0,hurt:0,revision:0}}
const save={wersjaExp:2,coins:60000,story:{st:'koniec',walked:99,piec:{szczelina,trasy:{},powroty:{}}},flagi:{samouczek:1},tu:{m:startCity.id,...startCity.fromLatLon(D.lat,D.lon),s:PX_PER_M}}
if(remote)Object.assign(save.tu,{x:900,y:1650})

save.story.f07={version:1,A:'p01',B:'p02',B1:'p02/archiwum',etap:'gotowe',numer:'F07X',pieczec:'p01',oprawa:true,odpowiedzi:['I'],kursy:['F07X/bilet','F07X/pieczec'],odpis:'F07X',odebrano:true}
await pg.query("insert into public.players(token_hash,save) values ('t',$1)",[save])
await pg.query("update exp1129.port_v1_config set opened=true,trade=true,courtyards=true")
let drop=true
await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await ctx.routeWebSocket('**/*',ws=>ws.close());
await ctx.route('**/*.supabase.co/**', async (r) => {
  const n = new URL(r.request().url()).pathname.split('/').pop();
  assert.ok(!["port_pilot","port_l09"].includes(n));
  let body = null;
  if(n==='save_game_v2'){
    console.log('save',r.request().postDataJSON().p_save.tu)
    lastSave=r.request().postDataJSON().p_save;saves++
    await pg.query("update public.players set save=$1 where token_hash='t'",[lastSave])
  }
  if(n==='port_trip_v1'){
    const a=r.request().postDataJSON()
    try{
     const [row]=(await pg.query('select public.port_trip_v1($1,$2,$3,$4,$5,$6,$7,$8) as r',
      [a.p_token,a.p_from,a.p_to,a.p_op,a.p_rev,a.p_amount,a.p_link,a.p_request])).rows
     body=row.r
     console.log(a.p_op,a.p_from,a.p_to,body.money)
     if(drop&&a.p_op==='jump'){drop=false;return r.abort()}
    }catch(e){console.error(e.message);body={error:e.message}}
  }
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
const box=p.locator('#sieci-portow')
async function open(){
 await p.waitForFunction(()=>window.__game.scene.getScene('game')?.port?.h.can(),null,{timeout:16000})
 console.log('entry',await p.evaluate(()=>{
  const g=window.__game.scene.getScene('game')
  const target=g.port.targets()[0]
  if(!target)throw Error('Brak wejścia '+g.city.id)
  const check=[g.city.id,target.label,g.player.x,g.player.y,target.x,target.y,g.port.h.can()]
  g.player.setPosition(target.x,target.y)
  target.run()
  return check
 }))
 await p.waitForFunction(()=>window.__game.scene.getScene('port')?.player?.active)
 await p.evaluate(()=>window.__game.scene.getScene('port').cele[0].run())
 await box.locator('input').waitFor({timeout:20000})
}
try{
 await open()
 await box.locator('input').fill('wroclaw')
 await box.getByRole('button',{name:/Wrocław/}).first().click()
 const jump=box.getByRole('button',{name:/Teleportuj/})
 await jump.waitFor()
 await p.screenshot({path:'work/port-v1-'+(TELEFON?'mobile':'pc')+'.png'})
 await jump.click()
 await p.waitForFunction(()=>window.__game.scene.getScene('game')?.city?.id==='hala-EPWR',null,{timeout:30000})
 await p.locator('.port-transfer').waitFor({state:'detached',timeout:45000})
 await sleep(900)
 await open()
 await box.getByRole('button',{name:/Pieczęć/}).click()
 await p.waitForFunction(()=>window.__game.scene.getScene('game')?.city?.id==='lot-0',null,{timeout:30000})
 const {rows}=await pg.query('select action,delta,balance from exp1129.port_v1_receipt order by created')
 assert.deepEqual(rows.map(x=>x.action),['jump','return'])
 assert.ok(rows[0].delta<0&&rows[1].delta===0&&rows[0].balance===rows[1].balance)
 assert.deepEqual(errs,[])
 console.log('OK',rows,saves)
}catch(e){
 console.log(await p.evaluate(()=>{const g=window.__game.scene.getScene('game');return [g.inCombat(),g.travelling,g.player.isDead,g.nocleg,g.leaving,g.story.busy,g.pojazd, g.port.pending]}))
 console.log(await p.locator('body').innerText().then(s=>s.slice(-460)))
 await p.screenshot({path:'work/port-failure.png'})
 throw e
}finally{await browser.close();await pg.end();await web.close()}
