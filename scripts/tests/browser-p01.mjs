// VITE_TEST=1 with local Vite preview. Playwright only, synthetic login, no live RPC or external connections.
// STARY=1 for the walking baseline, TELEFON=1 [PION=1], MIASTO=berlin, FILM=1 for game canvas capture.
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT || 4173;
const TELEFON = process.env.TELEFON === '1';
const MIASTO = process.env.MIASTO || 'lublin';
const STARY = process.env.STARY === '1';

const sample = await readFile(`data/world-sample/${MIASTO}.pmtiles`);
// Lublin: Krakowskie Przedmieście (pedestrian street); Berlin: city centre.
const LL = MIASTO === 'lublin' ? (process.env.FILM ? [51.24791,22.56080] : [51.24779, 22.56205]) : process.env.SCIEZKA ? [52.52037,13.40334] : [52.5180,13.4000];

const browser = await chromium.launch({ executablePath:process.env.BROWSER_EXECUTABLE || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-webgl'] });
const ctx = await browser.newContext(TELEFON
  ? { viewport: { ...(process.env.PION ? {width:390,height:844} : {width:844,height:390}) }, isMobile: true, hasTouch: true, deviceScaleFactor: process.env.SCIEZKA ? 1 : 2, locale: 'pl-PL' }
  : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, ...(sample ? { tu: { m: `w:${LL[0].toFixed(4)},${LL[1].toFixed(4)}`, x: 0, y: 0, s: 1.92 } } : {}) };
await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await ctx.routeWebSocket('**/*',ws=>ws.close());
await ctx.route('**/*.supabase.co/**', (r) => {
  const n = new URL(r.request().url()).pathname.split('/').pop();
  let body = null;
  if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'LOCALXYZ', start_place: 'x', start_x: 7600, start_y: 6400, map_scale: 1.92, save, exp: '450', dead: false, age: 12, konto: true, immortal: true } };
  if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
  if (n === 'game_settings') body = {};
  if (n === 'server_now') body = new Date().toISOString();
  if (n === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (['heartbeat', 'save_game', 'save_game_v2', 'logout', 'log_error'].includes(n)) body = true;
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
if (sample) await ctx.route((u) => u.pathname.endsWith('/sample.pmtiles'), (route) => {
  const m = /bytes=(\d+)-(\d+)/.exec(route.request().headers().range ?? '');
  if (!m) return route.fulfill({ status: 200, body: sample });
  const a = +m[1], b = Math.min(+m[2], sample.length - 1);
  return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
});
const errs = [];

async function wejdz() {
  const p = await ctx.newPage();
  if(process.env.SCIEZKA && TELEFON) await p.addInitScript(()=>Object.defineProperty(navigator,'hardwareConcurrency',{value:2}));
  p.on('pageerror', (e) => {console.error(e.message);errs.push(e.message)});
  p.on('request',r=>{if(/_(rower|hulajnoga)\.png/.test(r.url())) errs.push('legacy PNG')});
  await p.addInitScript(() => { try { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'LOCALXYZ' })); localStorage.setItem('exp-instalacja-proponowana', '1'); } catch { /* */ } });
  const world = sample ? `&world=http://127.0.0.1:${PORT}/sample.pmtiles` : '';
  await p.goto(`http://127.0.0.1:${PORT}/?p01=1&wysokoscSlonca=40&pora=lato&lang=pl&ostrosc=1&pogoda=czysto&slonce=0${world}`);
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
  await p.evaluate(([lat,lon])=>{
    document.querySelectorAll('.m-screen,#samouczek-krok').forEach(e=>e.remove());
    const g=window.g=window.__game.scene.getScene('game'), pl=g.player;
    window.mapIdP01=g.city.id;
    const t=g.city.fromLatLon(lat,lon), q=g.city.reachableNear?.(t.x,t.y)??g.city.freeNear(t.x,t.y);
    pl.setPosition(q.x,q.y);g.cameras.main.centerOn(q.x,q.y);
    Object.assign(window.__session.look,{guard3d:'k',wyg:{f:'kucyk',s:1,w:4}});
    window.h=g.ludzik3d;
    window.r=h.p01;
    window.pr=g.ludzieChibi.p;
    window.pos=()=>[pl.x,pl.y];
    window.current=()=>[...pr.gotowe].find(([k,v])=>v.klucz===h.image.texture.key)?.[0];
    g.witam=false;g.game.sound.mute=true;
    pl.facing.set(1,0);
    r?.wybierz('rower');
  }, LL);
  await p.waitForTimeout(process.env.SCIEZKA ? 250 : 3500);
  console.log('map',await p.evaluate(()=>[mapIdP01,pos(),g.city.origin]));
  if(MIASTO==='berlin') assert.match(await p.evaluate(()=>mapIdP01),/^w:/);
  return p;
}
import {writeFile} from 'node:fs/promises';
const dir=process.env.OUT || 'work/p01';
await mkdir(dir,{recursive:true});
async function film(p) {
  await p.evaluate(()=>{
    g.protectUntil=0;
    const move=g.player.move.bind(g.player);
    window.v=0;
    g.player.move=(x,y,...rest)=>move(v,0,...rest);
    window.zoom=()=>{for(let i=0;i<4;i++)if(g.toggleZoom())break};
    window.statusP=()=>[pos(),g.cameras.main.zoomX,g.kameraTerenu.quarter,current()?.split('"jazda":')[1],h.image.visible,g.player.visible];
  });
  await p.waitForTimeout(6000);
  await p.screenshot({path:dir+'/pc.png'});
  await p.evaluate(()=>{g.game.loop.sleep();window.time=g.game.loop.time;});
  for(let i=0;i<360;i++){
    const [frame,state]=await p.evaluate(i=>{
      if(i===38)zoom();
      if(i===180) {r.wybierz('hulajnoga');g.player.facing.set(-1,0)}
      const j=i%180;
      v=(j>=14 && j<65 || j>=135 && j<161)?(i<180?.19:-.19):0;
      if(j===78)r.pieszo=true;
      if(j===108)r.pieszo=false;
      if(j===164)g.kameraTerenu.turn(1);
      if(j===0 && i)g.kameraTerenu.turn(3);
      g.game.step(time+=50,50);
      return [g.game.canvas.toDataURL('image/jpeg',.97).split(',')[1],statusP()];
    },i);
    console.log(i,JSON.stringify(state));
    await writeFile(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(frame,'base64'));
    if([0,180].includes(i))await p.waitForTimeout(9200);
    if([65,164].includes(i%180))await p.waitForTimeout(3900);
    if(i%180>=65 && i%180<135)await p.waitForTimeout(60);
  }
}
async function test(p){
  const before=await p.evaluate(()=>JSON.stringify([window.__gear.equip,window.__session.coins]));
  const results=[];
  const mem=async()=>{const c=await ctx.newCDPSession(p);await c.send('HeapProfiler.collectGarbage');const m=await c.send('Runtime.getHeapUsage');await c.detach();return Math.round(m.usedSize/104857.6)/10};
  const heap0=await mem();
  for(const typ of ['rower','hulajnoga']){
    await p.evaluate(typ=>{
      window.r?.wybierz(typ);
      const pl=g.player;
      pl.facing.set(1,0);
      window.origMove??=pl.move.bind(pl);
      window.vel=0;
      pl.move=(x,y,...rest)=>origMove(vel,0,...rest);
    },typ);
    await p.waitForTimeout(1500);
    const pomiar=await p.evaluate(async()=>{
      const dt=[], frames=new Set(), angles=new Set();
      let t=0, len=0, prev=pos(),duplicate=0;
      for(let i=0;i<=180;i++){
        const now=await new Promise(requestAnimationFrame);
        if(t)dt.push(now-t);
        t=now;
        if(i%10===0)window.vel=i%20===0?.6:-.6;
        if(i>0 && i%45===0)g.kameraTerenu.turn();
        angles.add(g.kameraTerenu.quarter);
        if(h.image.visible && g.player.visible)duplicate++;
        frames.add(h.image.texture.key);
        const q=pos();len+=Math.hypot(q[0]-prev[0],q[1]-prev[1]);prev=q;
      }
      window.vel=0;
      dt.sort((a,b)=>a-b);
      return {len,angles:[...angles],duplicate,frames:frames.size,ms:[.5,.95,.99].map(f=>+dt[Math.ceil(f*dt.length)-1].toFixed(1)),over33:dt.filter(x=>x>33).length,cache:pr.klatkiGracza};
    });
    console.log(typ,pomiar);
    assert.equal(pomiar.duplicate,0);assert.equal(pomiar.angles.length,4);assert.ok(pomiar.len>1);
    results.push({typ,...pomiar});
    if(STARY) continue;
    const wait=async t=>p.waitForFunction(t=>{
      const key=current(),str=key?.split('"jazda":')[1];
      if(!str)return false;
      const o=JSON.parse(key.split('|')[2]);
      return o.jazda.typ===r.typ && o.jazda.zejscie===t && o.jazda.podpora===1 && h.image.visible && !g.player.visible;
    },t,{timeout:30000});
    await wait(0);
    const a=await p.evaluate(()=>current());
    await p.waitForTimeout(400);
    assert.equal(await p.evaluate(()=>current()),a);
    await p.evaluate(()=>{r.pieszo=true});
    await wait(1);
    await p.screenshot({path:dir+'/'+typ+'-off.png'});
    await p.evaluate(()=>{r.pieszo=false});
    await wait(0);
    assert.equal(await p.evaluate(()=>current()),a);
    await p.screenshot({path:dir+'/'+typ+'.png'});
  }
  const heap1=await mem();
  assert.equal(await p.evaluate(()=>JSON.stringify([window.__gear.equip,window.__session.coins])),before);
  console.log('heap',heap0,heap1);
  await writeFile(dir+'/metrics.json',JSON.stringify({viewport:p.viewportSize(),heap0,heap1,results},null,2));
  if(!STARY){
    if(MIASTO==='lublin') await p.evaluate(()=>{
      const a=g.city.fromLatLon(51.24791,22.5608);
      const q=g.city.reachableNear(a.x,a.y);
      g.player.setPosition(q.x,q.y);
      g.cameras.main.centerOn(q.x,q.y);
    });
    await p.evaluate(()=>{
      Object.assign(window.__gear.equip,{zbroja:'skorzana_zbroja_jakosc0',helm:'skorzany_helm',buty:'skorzane_buty'});
      window.__session.look.wyg.f='warkocze';
      history.replaceState(null,'','?p01=1&wysokoscSlonca=-30&pora=lato&pogoda=czysto');
      g.slonceAt=0;g.mapView.slonceAt=-Infinity;g.poraDnia();g.toggleZoom();
    });
    await p.waitForFunction(()=>current()?.includes('warkocze')&&current().includes('"helm"')&&current().includes('"zbroja"')&&current().includes('"jazda"'));
    await p.waitForTimeout(2400);
    await p.screenshot({path:dir+'/gear.png'});
  }
}
try {
  const p=await wejdz();
  if(process.env.SCIEZKA) await (await import('./browser-sciezka.mjs')).sprawdz(p,dir);
  else if(process.env.FILM) await film(p); else await test(p);
  assert.deepEqual(errs,[]);
}finally {await browser.close()}
