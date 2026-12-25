// VITE_TEST=1 with local Vite preview. Playwright only, synthetic login, no live RPC or external connections.
// PIEC=1 tests refuelling, combat, and the actual HUD. PIEC_LIGHT=1 lowers emulated memory.
// PIERWSZA=1 [PODEJSCIE=1] [NATYCHMIAST=1] [HULAJNOGA=1] [NAGRAJ=1] live first ride.
// POROWNAJ=1 records a P06 baseline without applying P07 assertions.
// TELEFON=1 [PION=1], MIASTO=berlin, DODATKOWE=1 refresh/attack, SZYBKO=1 no perf run, FILM=1, FILM=rower, FILM=para or NPC=1 for game canvas capture.
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT || 4173;
const TELEFON = process.env.TELEFON === '1';
const MIASTO = process.env.MIASTO || 'lublin';


const sample = process.env.REGION ? null : await readFile(`data/world-sample/${MIASTO}.pmtiles`);
// Lublin: Krakowskie Przedmieście (pedestrian street); Berlin: city centre.
const LL = MIASTO === 'lublin' ? (process.env.FILM ? [51.24791,22.56080] : [51.24779, 22.56205]) : [52.5180,13.4000];

const browser = await chromium.launch({ executablePath:process.env.BROWSER_EXECUTABLE || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-webgl',...(process.env.PIEC_LIGHT?['--disable-gpu','--disable-accelerated-2d-canvas','--disable-dev-shm-usage','--no-zygote','--single-process','--js-flags=--max-old-space-size=256 --optimize-for-size','--enable-low-end-device-mode','--num-raster-threads=1','--disable-software-rasterizer']:[])] });
const ctx = await browser.newContext(TELEFON
  ? { viewport: { ...(process.env.PION ? {width:390,height:844} : {width:844,height:390}) }, isMobile: true, hasTouch: true, deviceScaleFactor: process.env.PIEC_LIGHT?1:2, locale: 'pl-PL' }
  : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
if(process.env.PIEC_LIGHT) await ctx.addInitScript(()=>{Object.defineProperty(navigator,"deviceMemory",{value:2});Object.defineProperty(navigator,"hardwareConcurrency",{value:2});});
let lastSave, saves=0;
const save = { wersjaExp: 2, coins: 140, bag:[{item:"rower"}], chest:{slots:[{item:"hulajnoga_parowa"}]}, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, ...(sample ? { tu: { m: `w:${LL[0].toFixed(4)},${LL[1].toFixed(4)}`, x: 0, y: 0, s: 1.92 } } : {}) };
if(process.env.PIEC){
 save.resources={wegiel:12};
 save.bag.push({goods:'drewno',counts:{drewno:7,chrust:12}});
}
await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await ctx.routeWebSocket('**/*',ws=>ws.close());
await ctx.route('**/*.supabase.co/**', (r) => {
  const n = new URL(r.request().url()).pathname.split('/').pop();
  assert.ok(!["port_pilot","port_l09"].includes(n));
  let body = null;
  if(n==='save_game_v2'){lastSave=r.request().postDataJSON().p_save;saves++;}
  if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'LOCALXYZ', start_place: 'x', start_x: 7600, start_y: 6400, map_scale: 1.92, save: lastSave??save, exp: '450', dead: false, age: 12, konto: true, immortal: false } };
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

async function wejdz(p=undefined) {
  const powrot=!!p;
  p??=await ctx.newPage();
  p.on('pageerror', (e) => {console.error(e.message);errs.push(e.message)});
  p.on('request',r=>{if(/_(rower|hulajnoga)\.png/.test(r.url())) errs.push('legacy PNG')});
  await p.addInitScript(() => { try { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'LOCALXYZ' })); localStorage.setItem('exp-instalacja-proponowana', '1'); } catch { /* */ } });
  const world = sample ? `&world=http://127.0.0.1:${PORT}/sample.pmtiles` : '';
  await p.goto(`http://127.0.0.1:${PORT}/?wysokoscSlonca=40&pora=lato&lang=pl&ostrosc=1&pogoda=czysto&slonce=0${world}`);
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
    const t=lat===null?pl:g.city.fromLatLon(lat,lon), q=g.city.reachableNear?.(t.x,t.y)??g.city.freeNear(t.x,t.y);
    if(lat!==null) {pl.setPosition(q.x,q.y);g.cameras.main.centerOn(q.x,q.y);}
    Object.assign(window.__session.look,{guard3d:'k',wyg:{f:'kucyk',s:1,w:4}});
    window.h=g.ludzik3d;
    window.r=h.p01;
    window.pr=g.ludzieChibi.p;
    window.pos=()=>[pl.x,pl.y];
    window.current=()=>[...pr.gotowe].find(([k,v])=>v===h.ostatniaKlatka)?.[0];
    g.witam=false;g.game.sound.mute=true;
    pl.facing.set(1,0);
    window.pl=pl;
  }, powrot?[null,null]:LL);
  await p.waitForTimeout(3500);
  console.log('map',await p.evaluate(()=>[mapIdP01,pos(),g.city.origin]));
  if(MIASTO==='berlin') assert.match(await p.evaluate(()=>mapIdP01),/^w:/);
  return p;
}
import {writeFile} from 'node:fs/promises';
const dir=process.env.OUT || 'work/pojazdy';
await mkdir(dir,{recursive:true});
async function wybierz(p,i,dwa=false) {
  await p.waitForFunction(()=>window.ui?.dialogChoose);
  await p.evaluate(([i,dwa])=>{
    const f=ui.dialogChoose;
    ui.closeDialog();
    f(i);
    if(dwa) f(i);
  },[i,dwa]);
  await p.waitForTimeout(550);
}
async function stan(p){
  const res=await p.evaluate(()=>[g.pojazd??'-',g.parking?.typ??'-',__session.coins,
    document.getElementById('hud-ride')?.title,g.doWsiadania??'-',r.przejscie,pos(),pl.level]);
  console.log(res);
  return res.slice(0,3);
}
async function stojak(p){
 await p.evaluate(()=>{
   window.ui=g.scene.get('ui');
   window.start=pos();
   window.s=g.stacje.lista.filter(s=>!g.enemies.some(e=>!e.isDead&&!e.peaceful&&Math.hypot(s.x-e.x,s.y-e.y)<145)).sort((a,b)=>Math.hypot(pl.x-a.x,pl.y-a.y)-Math.hypot(pl.x-b.x,pl.y-b.y))[0];
   pl.setPosition(s.x-Math.sin(s.os)*14,s.y+Math.cos(s.os)*14-5);g.cameras.main.centerOn(pl.x,pl.y);
   window.menu=()=>g.interactionCandidates().find(t=>t.id===s.id).run();
 });
 await p.waitForTimeout(1600);
 console.log('stacje',await p.evaluate(()=>[g.inCombat(),g.stacje.lista.length,s,g.city.rentals.length,g.city.dlaPojazdu(pl.x,pl.y+5,0)]));
 await p.screenshot({path:dir+'/stacja.png'});
 await p.evaluate(()=>menu());
 await p.waitForTimeout(900);
 await p.evaluate(()=>{if(ui.pisanie)ui.skoczDoAkapitu()});
 await p.waitForTimeout(400);
 await p.screenshot({path:dir+'/menu.png'});
}
async function hud(p){
 const b=p.locator('#hud-ride');
 await b.waitFor({timeout:8000});
 await (TELEFON?b.tap():b.click());
 await p.waitForTimeout(600);
 await p.waitForFunction(()=>!r.przejscie,null,{timeout:15000});
}
async function pomiar(p){
 const mem=async()=>{const c=await ctx.newCDPSession(p);await c.send('HeapProfiler.collectGarbage');const m=await c.send('Runtime.getHeapUsage');await c.detach();return Math.round(m.usedSize/104857.6)/10};
 const wyniki=[];
 await p.evaluate(()=>{window.npc=g.rowerzysci;window.krok=npc.krok.bind(npc);pl.setPosition(...start);g.cameras.main.centerOn(...start);});
 for(const ruch of [false,true]){
   await p.evaluate(ruch=>{npc.krok=ruch?krok:()=>{};},ruch);
   await p.waitForTimeout(1500);
   const mb=await mem();
   const wynik=await p.evaluate(async ruch=>{
     const frames=[],rowery=new Set(),katy=new Set();
     const before=npc.lista.map(n=>n.przebieg);
     let t=await new Promise(requestAnimationFrame);
     for(let i=0;i<120;i++){
       if(i%30===0)g.kameraTerenu?.turn(1);
       katy.add(g.kameraTerenu?.quarter??0);
       for(const key of g.obrazy.obiekty.keys())if(key.startsWith('bike:'))rowery.add(key);
       const b=await new Promise(requestAnimationFrame);
       frames.push(b-t);t=b;
     }
     frames.sort((a,b)=>a-b);
     const per=q=>+frames[Math.floor(frames.length*q)].toFixed(1);
     return {ruch,p50:per(.50),p95:per(.95),p99:per(.99),over33:frames.filter(f=>f>33).length,
       widoczne:rowery.size,aktywni:npc.lista.length,kierunki:[...katy],poruszyli:npc.lista.filter((n,i)=>n.przebieg!==before[i]).length};
   },ruch);
   wyniki.push({...wynik,mb,po:await mem()});
   console.log('metryki',JSON.stringify(wyniki.at(-1)));
 }
 await writeFile(dir+'/metryki.json',JSON.stringify(wyniki,null,2));
 assert.ok(wyniki[1].aktywni>0 && wyniki[1].poruszyli>0);
 assert.deepEqual(errs,[]);
}
async function poziomy(p) {
 const result=await p.evaluate(()=>{
   const przetestowane=[];
   for(const level of [1,-1]){
     const c=new g.city.crossings.constructor(1.92);
     c.add([{level,layer:level,kind:'major',pts:[{x:0,y:0},{x:180,y:0}]}]);
     const a=c.axes[0];
     const start=a.at(-5), player={x:start.x,y:start.y-5,level:0};
     const city={crossings:c,ready:()=>true,dlaPojazdu:g.city.dlaPojazdu,
       waterDepth:x=>+(x>10&&x<170),lineGrid:{at:()=>[]}};
     const model={player,city,pojazd:g.pojazd,freeFeet:()=>true,currentStructure:()=>player.structure};
     let srodek=false;
     for(let s=-4;s<a.length+5;s+=.7){
       const t=a.at(s);
       if(!g.tryFeet.call(model,t.x,t.y,true))throw Error('blocked crossing '+s);
       player.x=t.x;player.y=t.y-5;
       if(Math.abs(s-a.length/2)<1)srodek=player.level===level;
     }
     if(!srodek||player.level!==0) throw Error('wrong crossing level');
     if(g.tryFeet.call(model,90,90,false))throw Error('entered water');
     przetestowane.push(level);
   }
   return przetestowane;
 });
 assert.deepEqual(result,[1,-1]);
 console.log('PASS GameScene.tryFeet bridge / tunnel / water on isolated geometry');
}
async function test(p){
 await stojak(p);
 await wybierz(p,0,true);
 await p.waitForFunction(()=>!r.przejscie);
 assert.deepEqual(await stan(p),['rower','-',120]);
 assert.equal(await p.locator('#hud-ride').getAttribute('title'),'Zejdź z roweru');
 assert.equal(await p.locator('#hud-palenisko').isVisible(),false);
 assert.ok(await p.locator('#hud-ride.jedzie .strzalka').isVisible());
 await p.screenshot({path:dir+'/rower-ikona.png'});
 if(process.env.TYLKO_ROWER){
   await hud(p);
   assert.equal(await p.locator('#hud-ride').getAttribute('title'),'Wsiądź na rower');
   await hud(p);
   assert.deepEqual(await stan(p),['rower','-',120]);
   assert.deepEqual(errs,[]);
   console.log('PASS bicycle button, dismount, remount and no stove');
   return;
 }
 await poziomy(p);
 console.log('snapshot',saves,lastSave?.wynajem,lastSave?.dawnePojazdy);
 assert.equal(lastSave.coins,120);
 assert.equal(lastSave.dawnePojazdy.length,2);
 assert.ok(!JSON.stringify([lastSave.bag,lastSave.chest]).includes('rower'));
 await p.screenshot({path:dir+'/rower.png'});
 await hud(p);
 assert.deepEqual(await stan(p),['-','rower',120]);
 await hud(p);
 assert.deepEqual(await stan(p),['rower','-',120]);
 if(process.env.DODATKOWE){
   await p.evaluate(()=>g.normalnyAtak(g.time.now,null));
   assert.deepEqual(await stan(p),['-','rower',120]);
   await p.waitForTimeout(1200);
   await hud(p);
   await hud(p);
   assert.deepEqual(await stan(p),['-','rower',120]);
   await p.waitForTimeout(800);
   console.log('before reload',lastSave.tu,lastSave.wynajem);
   const poczatek=await p.evaluate(()=>window.start);
   await wejdz(p);
   // Reload discards window globals, including the origin of the camera benchmark.
   await p.evaluate(poczatek=>{window.start=poczatek},poczatek);
   assert.deepEqual(await stan(p),['-','rower',120]);
   await p.evaluate(()=>{
     window.ui=g.scene.get('ui');
     window.s=g.stacje.lista.find(t=>Math.hypot(pl.x-t.x,pl.y-t.y)<40);
     window.menu=()=>g.interactionCandidates().find(t=>t.id===s.id).run();
   });
   await hud(p);
   assert.deepEqual(await stan(p),['rower','-',120]);
   await hud(p);
   await p.evaluate(()=>menu());await wybierz(p,0,true);
   await p.waitForFunction(()=>!r.przejscie);
   assert.deepEqual(await stan(p),['rower','-',120]);
   console.log('PASS attack, refresh, remount, same rack free');
 }
 await p.evaluate(()=>menu());await wybierz(p,1);await wybierz(p,0,true);
 await p.waitForFunction(()=>!r.przejscie);
 assert.deepEqual(await stan(p),['hulajnoga','-',70]);
 await p.screenshot({path:dir+'/para.png'});
 await p.evaluate(()=>{pl.ochronaM=0;pl.drain(1)});
 assert.deepEqual(await stan(p),['-','hulajnoga',70]);
 await p.evaluate(()=>{window.saldo=__session.coins;__session.coins=0;menu()});
 await wybierz(p,0);await wybierz(p,0);
 assert.deepEqual(await stan(p),['-','hulajnoga',0]);
 await p.evaluate(()=>{__session.coins=saldo;menu()});
 await wybierz(p,2);
 assert.deepEqual(await stan(p),['-','-',70]);
 assert.deepEqual(errs,[]);
 if(!process.env.SZYBKO) await pomiar(p);
 console.log('PASS');
}
async function ulica(p){
 await p.evaluate(()=>{
   g.protectUntil=0;
   pl.ochronaM=0;
   for(const e of g.enemies)e.peaceful=true;
   window.npc=g.rowerzysci;
   window.rower=[...npc.lista].sort((a,b)=>Math.hypot(pl.x-a.x,pl.y-a.y)-Math.hypot(pl.x-b.x,pl.y-b.y))[0];
   window.tor=rower.pas;
   const a=tor.kat;
   const s=Math.min(tor.dl-9,Math.max(9,tor.dl/2));
   const x=tor.start.x+Math.sin(a)*s, y=tor.start.y+Math.cos(a)*s;
   const miejsce=g.city.reachableNear(x+Math.cos(a)*13,y-Math.sin(a)*13);
   pl.setPosition(miejsce.x,miejsce.y-5);g.cameras.main.centerOn(pl.x,pl.y);
   for(let i=0;i<4;i++)if(g.toggleZoom())break;
 });
 await p.waitForTimeout(3600);
 console.log('ruch',await p.evaluate(()=>[pos(),tor,npc.lista.map(n=>[n.pas.id,n.x,n.y]),[...g.obrazy.obiekty.keys()]]));
 await p.evaluate(()=>{g.game.loop.sleep();window.time=g.game.loop.time;});
 for(let i=0;i<Number(process.env.NPC_FRAMES||140);i++){
   const [frame,state]=await p.evaluate(i=>{
     g.game.step(time+=50,50);
     return [g.game.canvas.toDataURL('image/jpeg',.97).split(',')[1],[pos(),rower.x,rower.y,rower.nawrot?.a,rower.kat,[...g.obrazy.obiekty.keys()]]];
   },i);
   if(i%10===0)console.log(i,JSON.stringify(state));
   await writeFile(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(frame,'base64'));
   if(i===0)await p.waitForTimeout(1600);
 }
}
async function film(p){
 await p.evaluate(()=>{for(const e of g.enemies)e.peaceful=true});
 await stojak(p); await wybierz(p,1);
 await p.waitForFunction(()=>!r.przejscie);
 await p.evaluate(()=>{
   g.protectUntil=0;
   pl.ochronaM=0;
   pl.setPosition(...start);pl.facing.set(1,0);g.cameras.main.centerOn(...start);
   const move=pl.move.bind(pl);
   window.v=0;
   pl.move=(x,y,...rest)=>move(v,0,...rest);
   for(let i=0;i<4;i++)if(g.toggleZoom())break;
 });
 await p.waitForTimeout(4200);
 await p.screenshot({path:dir+'/jazda.png'});
 await p.evaluate(()=>{g.game.loop.sleep();window.time=g.game.loop.time;});
 for(let i=0;i<236;i++){
   const [frame,state]=await p.evaluate(i=>{
     v=i>=15&&i<83||i>=150&&i<185 ? .38:0;
     if(i===94||i===124)g.akcjaPojazdu();
     if(i===190)g.kameraTerenu?.turn(1);
     if(i===209)g.kameraTerenu?.turn(2);
     g.game.step(time+=50,50);
     return [g.game.canvas.toDataURL('image/jpeg',.97).split(',')[1],[pos(),g.pojazd,r.poza?.zejscie,g.kameraTerenu?.quarter,g.rowerzysci.lista.length,h.para?.visible,__session.coins]];
   },i);
   if(i%5===0)console.log(i,JSON.stringify(state));
   await writeFile(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(frame,'base64'));
   if([0,83,190,209].includes(i))await p.waitForTimeout(2200);
   if(i>=84 && i<=150)await p.waitForTimeout(65);
 }
}
async function filmP05(p,rower) {
  await p.evaluate(()=>{for(const e of g.enemies)e.peaceful=true});
  await stojak(p); await wybierz(p,rower?0:1);
  await p.waitForFunction(()=>!r.przejscie);
  console.log('trasa',await p.evaluate(rower=>{
    g.protectUntil=0; pl.ochronaM=0;
    let [x,y]=start;
    if(rower){
      // Start on a clear patch of the real map. Do not bypass the game's collision checks.
      const wolne=(x,y)=>g.freeFeet(x,y+5,true)&&g.city.dlaPojazdu(x,y+5,0);
      szukaj:for(let radius=0;radius<=150;radius+=5)for(let a=0;a<6.28;a+=.25){
        const xx=x+radius*Math.cos(a),yy=y+radius*Math.sin(a);
        let ok=true;
        for(let i=-25;i<=25&&ok;i+=4)for(let j=-20;j<=20&&ok;j+=4)ok=wolne(xx+i,yy+j);
        if(ok){x=xx-14;y=yy-7;break szukaj;}
      }
    }
    pl.setPosition(x,y);pl.facing.set(1,0);g.cameras.main.centerOn(x,y);
    const move=pl.move.bind(pl);
    window.vx=window.vy=0;
    pl.move=(x,y,...rest)=>move(vx,vy,...rest);
    for(let i=0;i<4;i++)if(g.toggleZoom())break;
    return [pos(),g.pojazd,pl.speed];
  },rower));
  await p.waitForTimeout(3600);
  if(rower && process.env.ROZGRZANY) await p.waitForFunction(()=>
    [...pr.gotowe.keys()].filter(k=>k.startsWith('B|')&&k.includes('"luk":')&&k.includes('"typ":"rower"')).length>=64,
    null,{timeout:90000});
  await p.evaluate(()=>{g.game.loop.sleep();window.time=g.game.loop.time;});
  const klatki=[];
  for(let i=0;i<(rower?164:140);i++){
    const [frame,state]=await p.evaluate(([i,rower])=>{
      const a=i<40?0:i<54?Math.PI/2:i<80?Math.PI:i<96?-Math.PI/2:i<120?0:Math.PI;
      const v=i<14 ? 0 : rower ? (i<147?.37:0) : (i<42?.24:i<98?.48:0);
      vx=rower ? v*Math.cos(a) : v;
      vy=rower ? v*Math.sin(a) : 0;
      g.game.step(time+=50,50);
      const key=current()?.split('|');
      return [g.game.canvas.toDataURL('image/jpeg',.97).split(',')[1],
        [i,...pos().map(x=>+x.toFixed(2)),+r.kat.toFixed(2),r.poza?.luk??0,key?.at(-2),key&&JSON.parse(key[2]).jazda?.luk,
         h.obloczkiPary?.moc,h.obloczkiPary?.dymki.length]];
    },[i,rower]);
    klatki.push(state);
    console.log(JSON.stringify(state));
    await writeFile(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(frame,'base64'));
    if(rower)await p.waitForTimeout(115);
  }
  if(rower){
    for(const znak of [-1,1]){
      const kierunki=new Set(klatki.filter(k=>Math.sign(k[6])===znak).map(k=>k[5]));
      assert.ok(kierunki.size>=4,'missing visible turn');
      console.log('PASS visible bicycle turn',znak,kierunki.size);
    }
    assert.ok(!klatki.at(-1)[6]);
  }else{
    assert.ok(klatki[14][7]<.1 && klatki[28][7]<.5 && klatki[80][7]>.72);
    assert.ok(klatki[80][8]>klatki[24][8] && klatki.at(-1)[7]===0);
    console.log('PASS steam builds and cools');
  }
  assert.deepEqual(errs,[]);
}
// Fresh browser context, actual game clock. Capture a real first rental without
// sleeping the game loop, moving the rider after selection or waiting for poses.
async function pierwsza(p){
  const para=!!process.env.HULAJNOGA, podejscie=!!process.env.PODEJSCIE;
  const film=!!process.env.NAGRAJ;
  const szybki=!!process.env.NATYCHMIAST;
  console.log('stojak',await p.evaluate(podejscie=>{
    window.ui=g.scene.get('ui');
    for(const e of g.enemies)e.peaceful=true;
    const wolne=(x,y)=>g.freeFeet(x,y,true)&&g.city.dlaPojazdu(x,y,0);
    const lista=[...g.stacje.lista].sort((a,b)=>Math.hypot(pl.x-a.x,pl.y-a.y)-Math.hypot(pl.x-b.x,pl.y-b.y));
    let najlepszy=-1,tu;
    // Prefer the paved street to a service yard behind a tree.
    for(const st of lista)for(const [d,dy] of [[0,-22],[1,-19],[3,-17],[8,-10],[-8,0],[0,0]]){
      const x=st.x+d,y=st.y+dy;
      if(!wolne(x,y))continue;
      let ile=0;
      for(let dx=-3;dx<=28;dx+=3)for(let j=-20;j<=18;j+=3)if(wolne(x+dx,y+j))ile++;
      if(st.zrodlo==='minor')ile+=100;
      ile-=dy;
      if(ile>najlepszy){najlepszy=ile;tu=[x,y-5];window.s=st;}
    }
    window.zlicz=()=>[...pr.gotowe.keys()].filter(k=>k.startsWith('B|')&&k.includes('"jazda":'));
    window.zimny=zlicz().length;
    window.trasa={cel:tu,dl:0,dx:1,dy:0};
    if(podejscie){
      // Find an unobstructed approach without moving the player through a wall.
      for(let j=0;j<16;j++){
        const dx=Math.cos(j*Math.PI/8),dy=Math.sin(j*Math.PI/8);
        let dl=0;
        while(dl<106&&wolne(tu[0]-dx*(dl+1),tu[1]-dy*(dl+1)+5))dl++;
        if(dl>trasa.dl)Object.assign(trasa,{dl,dx,dy});
      }
      if(trasa.dl<32)throw Error('short approach '+trasa.dl);
    }
    const {dx,dy,dl}=trasa;
    pl.setPosition(tu[0]-dx*dl,tu[1]-dy*dl);pl.facing.set(dx,dy);g.cameras.main.centerOn(...pos());
    g.protectUntil=0;pl.ochronaM=0;
    for(let i=0;i<4;i++)if(g.toggleZoom())break;
    return [tu,s,najlepszy,trasa,zimny];
  },podejscie));
  await p.waitForTimeout(850);
  console.log('podejscie',await p.evaluate(async film=>{
    const canvas=g.game.canvas;
    window.kadr=()=>{
      const k=document.createElement('canvas');
      k.width=Math.min(768,canvas.width);k.height=Math.min(432,canvas.height);
      const ctx=k.getContext('2d',{alpha:false,willReadFrequently:true});
      ctx.drawImage(canvas,Math.floor((k.width-canvas.width)/2),Math.floor((k.height-canvas.height)/2));
      return k;
    };
    window.dojscie=[];
    window.poczatek=zlicz().length;
    const {cel,dl}=trasa;
    window.odstepy=[];
    let poprzedni=performance.now();
    const mierz=()=>{
      const t=performance.now();
      odstepy.push(+(t-poprzedni).toFixed(2));
      poprzedni=t;
      if(film && t-(dojscie.at(-1)?.t??0)>=40){
        dojscie.push({t,k:kadr()});
        while(t-dojscie[0].t>2000)dojscie.shift().k.width=0;
      }
    };
    const begin=performance.now(),move=pl.move.bind(pl);
    if(dl){
      g.game.events.on('postrender',mierz);
      await new Promise((ok,fail)=>{
        const id=setTimeout(()=>fail(Error('approach timeout '+pos())),16000);
        pl.move=(x,y,...rest)=>{
          const d=Math.hypot(pl.x-cel[0],pl.y-cel[1]);
          if(d<3 || (d<6 && performance.now()-begin>8000)){
            pl.move=move;clearTimeout(id);ok();return move(0,0,...rest);
          }
          const v=Math.min(.91,Math.max(.18,d/12));
          return move((cel[0]-pl.x)*v/d,(cel[1]-pl.y)*v/d,...rest);
        };
      });
    }
    g.game.events.off('postrender',mierz);
    window.marsz=performance.now()-begin;
    return [marsz,poczatek,zlicz().length,pos(),pl.speed];
  },film));
  await p.evaluate(()=>{
    window.ile=()=>[...pr.gotowe.keys()].filter(k=>k.startsWith('B|')&&k.includes('"toczenie":true')&&k.includes('"luk":')).length;
    window.przed=ile();
    window.podejscieGotowe=['rower','hulajnoga'].map(typ=>zlicz().filter(k=>k.includes('"typ":"'+typ+'"')).length);
    window.koszty=[];
    window.czasyPostaci=[];
    const postac=h.update.bind(h);
    h.update=(...args)=>{
      const t=performance.now();
      const ret=postac(...args);
      czasyPostaci.push(+(performance.now()-t).toFixed(2));
      return ret;
    };
    const sync=pr.naLuku.bind(pr);
    pr.naLuku=(...args)=>{
      const ts=performance.now(),kl=sync(...args);
      koszty.push(performance.now()-ts);return kl;
    };
    window.otwarte=performance.now();
    const rent=()=>g.interactionCandidates().find(t=>t.id===s.id).run();
    // A new street encounter can spawn while approaching a rack on the
    // streamed map. Check rejection before resuming the peaceful ride fixture.
    window.combatCheck=false;
    if(g.inCombat()){
      const balance=__session.coins;
      rent();
      if(ui.dialogChoose || balance!==__session.coins || r.typ)throw Error('rental during combat');
      window.combatCheck=true;
    }
    const calm=()=>{for(const e of g.enemies)e.peaceful=true};
    calm();
    g.events.on('preupdate',calm);
    g.events.once('shutdown',()=>g.events.off('preupdate',calm));
    if(g.inCombat())throw Error('ride fixture still in combat');
    rent();
    if(ui.pisanie)ui.skoczDoAkapitu();
  });
  if(await p.evaluate(()=>window.combatCheck))console.log('PASS combat blocks rental without charge');
  await p.waitForFunction(()=>!!ui.dialogChoose);
  if(!szybki){
    await p.waitForTimeout(850);
    await p.screenshot({path:dir+'/menu.png'});
  }
  if(para&&process.env.BRAK_KOPNIEC)await p.evaluate(()=>{
    // Simulate missing kick frames while straight coasting frames are ready.
    const request=pr.klatka.bind(pr)
    window.missingKicks=0
    pr.klatka=(o,...args)=>{
      if(o.jazda?.kop>0){missingKicks++;return undefined}
      return request(o,...args)
    }
  })
  const wynik=await p.evaluate(async ([film,para])=>{
    const f=ui.dialogChoose;
    const typ=para?'hulajnoga':'rower';
    const montaz=()=>zlicz().filter(k=>k.includes('"typ":"'+typ+'"')&&k.includes('"podpora":1')).length;
    const start=performance.now(),menu=ile(),wsiadanie=montaz();
    czasyPostaci.length=0;
    ui.closeDialog();f(para?1:0);
    const move=pl.move.bind(pl);
    let jazda,gotowe,ts=-100;
    if(r.typ!==typ)throw Error('wrong vehicle '+r.typ);
    const klatki=[],zapis=dojscie.map(d=>d.k);
    const widoki=new WeakMap();
    function pokaz(){
      const kl=h.ostatniaKlatka;
      if(!kl)return;
      if(!widoki.has(kl)){
        const key=current()?.split('|');
        const jazda=key&&JSON.parse(key[2]).jazda;
        widoki.set(kl,jazda?{yaw:Number(key.at(-2))*Math.PI/32,luk:jazda.luk??0,kop:jazda.kop,zejscie:jazda.zejscie}:null);
      }
      return widoki.get(kl);
    }
    window.jpg=[];

    pl.move=(x,y,...rest)=>{
      if(!g.pojazd || r.przejscie)return move(0,0,...rest);
      if(jazda===undefined){jazda=performance.now();gotowe=ile()}
      const t=(performance.now()-jazda)/1000;
      const a=t<1.35?0:t<2.1?Math.PI/2:t<3.25?Math.PI:t<4.2?-Math.PI/2:t<5.55?0:t<6.45?-Math.PI/2:t<7.5?Math.PI:t<8.5?Math.PI/2:0;
      const v=t<9.5?.36:0;
      return move(v*Math.cos(a),v*Math.sin(a),...rest);
    };
    await new Promise((ok,fail)=>{
      const koniec=setTimeout(()=>fail(Error('ride timed out')),45000);
      const zbierz=()=>{
        const now=performance.now(),t=now-start,sek=jazda===undefined?-1:(now-jazda)/1000;
        const widok=pokaz();
        const nr=film&&t-ts>=30 ? zapis.length : -1;
        klatki.push([+t.toFixed(2),+sek.toFixed(3),pl.x,pl.y,r.kat,r.poza?.luk??0,widok?.yaw,widok?.luk,h.kola?.droga,r.drogaKol,nr,g.kameraTerenu?.quarter??0,widok?.zejscie,widok?.kop,h.obloczkiPary?.moc,h.obloczkiPary?.dymki.length]);
        if(nr>=0){
          ts=t;
          zapis.push(kadr());
        }
        if(sek>10.25){g.game.events.off('postrender',zbierz);clearTimeout(koniec);ok()}
      };
      g.game.events.on('postrender',zbierz);
    });

    const postacMs=czasyPostaci.slice();
    // Encode only after the actual ride, outside the timed section.
    for(const k of zapis){
      await new Promise(done=>k.toBlob(blob=>{jpg.push(blob);done()},'image/jpeg',.96));
      k.width=0;
    }
    return {typ,zimny,poczatek,marsz,odstepy,postacMs,podejscieGotowe,syncMs:koszty.filter(t=>t>=1).map(t=>+t.toFixed(2)),przed,wyborMs:start-otwarte,menu,wsiadanie,gotowe,pierwszyRuchMs:jazda-start,dojscieMs:dojscie.map(d=>+(d.t-start).toFixed(2)),klatki,foto:jpg.length};
  },[film,para]);
  const {klatki,dojscieMs,...info}=wynik;
  const {odstepy,postacMs,...start}=info;
  const czasy=[...postacMs].sort((a,b)=>a-b);
  console.log('postac',JSON.stringify({klatki:czasy.length,p95:czasy[Math.floor(czasy.length*.95)],max:czasy.at(-1)}));
  const marsz=[...odstepy].sort((a,b)=>a-b);
  console.log('start',start,'walkP95',marsz[Math.floor(marsz.length*.95)],'walkMax',marsz.at(-1));
  await writeFile(dir+'/pomiar.json',JSON.stringify(wynik));
  if(film){
    let lista='';
    const czasy=[...dojscieMs,...klatki.filter(k=>k[10]>=0).map(k=>k[0])];
    for(const [nr,t] of czasy.entries()){
      const nazwa=String(nr).padStart(4,'0')+'.jpg';
      const dane=await p.evaluate(nr=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(jpg[nr])}),nr);
      await writeFile(dir+'/'+nazwa,Buffer.from(dane,'base64'));
      const czas=(czasy[nr+1]??t+40)-t;
      lista+="file '"+nazwa+"'\noption framerate 1000\nduration "+czas/1000+"\n";
    }
    await writeFile(dir+'/film.txt',lista);
  }
  if(podejscie && !process.env.POROWNAJ){
    assert.ok(info.podejscieGotowe.every(n=>n>0),'both vehicle models should be available on approach');
  }
  const luk=klatki.filter(k=>(para||k[5])&&k[1]>=0);
  const rozruch=klatki.filter(k=>k[1]>=0&&k[1]<3);
  const opoznienia=rozruch.slice(1).map((k,i)=>k[0]-rozruch[i][0]).sort((a,b)=>a-b);
  console.log('pierwsze3s',JSON.stringify({p95:opoznienia[Math.floor(opoznienia.length*.95)],max:opoznienia.at(-1),ponad100:opoznienia.filter(t=>t>100).length,
    wsiadanie:[...new Set(klatki.filter(k=>k[1]<0).map(k=>k[12]))],kop:Math.max(...luk.map(k=>k[13])),para:Math.max(...luk.map(k=>k[14]??0)),dym:Math.max(...luk.map(k=>k[15]??0))}));
  const blad=k=>Math.abs(Math.atan2(Math.sin(k[4]-k[6]),Math.cos(k[4]-k[6])));
  const odst=klatki.slice(1).map((k,i)=>k[0]-klatki[i][0]).sort((a,b)=>a-b);
  console.log('metryki',JSON.stringify({klatki:klatki.length,luk:luk.length,katy:new Set(luk.map(k=>k[6])).size,
    bladStopnie:Math.max(...luk.map(blad))*180/Math.PI,p50:odst[Math.floor(odst.length*.5)],p95:odst[Math.floor(odst.length*.95)],p99:odst[Math.floor(odst.length*.99)]}));
  if(process.env.POROWNAJ)return;
  assert.ok(luk.length>10);
  assert.ok(luk.every(k=>k[8]===k[9]),'rotating wheels');
  assert.equal(klatki.at(-1)[8],klatki.at(-3)[8]);
  assert.deepEqual(errs,[]);
  if(para){
    assert.ok(luk.every(k=>k[6]!=null && blad(k)<=Math.PI/16+.0001),'scooter heading');
    assert.ok(luk.some(k=>k[13]>0) && luk.some(k=>k[14]>.5&&k[15]>0),'kick and vapour');
    if(process.env.BRAK_KOPNIEC){
      const count=await p.evaluate(()=>missingKicks)
      assert.ok(count>0)
      console.log('PASS fallback, skipped kick requests',count)
    }
    console.log('PASS real-time scooter, kick and steam');
    return;
  }
  assert.ok(luk.every(k=>k[6]!=null && blad(k)<=Math.PI/32+.0001 && Math.sign(k[5])===Math.sign(k[7])));

  console.log('PASS real-time first ride, both wheels driven by distance throughout turns');
}
async function testPieca(p){
 await stojak(p);
 await wybierz(p,1);
 await p.waitForFunction(()=>!r.przejscie);
 const ride=p.locator('#hud-ride'), button=p.locator('#hud-palenisko'), panel=p.locator('#menu-pieca');
 const click=async b=>TELEFON?b.tap({timeout:4000}):b.click({timeout:4000});
 const screen=async name=>p.screenshot({path:dir+'/'+name+'.png'});
 const fuel=async f=>p.evaluate(f=>window.__gear.resources.counts[f]??0,f);
 const zakres=async()=>p.evaluate(()=>document.querySelector('#hud-piec').title);
 const krok=async(v,t)=>p.evaluate(([v,t])=>{
   const x=pl.x,y=pl.y;
   pl.vel.set(v,0);
   g.moveActor(pl,t);
   pl.vel.set(0,0);
   return Math.hypot(pl.x-x,pl.y-y);
 },[v,t]);
 assert.ok(await p.locator('#hud-ride.jedzie .strzalka').isVisible());
 assert.equal(await ride.innerText(),'');
 assert.equal(await ride.getAttribute('title'),'Zejdź z hulajnogi');
 await screen('empty');
 assert.equal(await krok(20,.1),0);
 await click(button);
 await p.waitForFunction(()=>[...document.querySelectorAll('#menu-pieca img')].every(i=>i.naturalWidth>0));
 await p.waitForTimeout(300);
 await screen('piecyk');
 console.log('menu',await panel.innerText());
 assert.equal(await panel.locator('[data-paliwo]').count(),3);
 assert.doesNotMatch(await panel.innerText(),/arkion|odzysk|zsiądź/i);
 assert.deepEqual(await panel.locator('[data-paliwo] span').allTextContents(),['0/10','0/5','0/10']);
 assert.equal(await panel.locator('strong').innerText(),'0 m');
 assert.ok(await p.locator('#hud-palenisko .kula').isVisible());
 const heights=await p.evaluate(()=>['.tel-rura.ogien','#hud-ride','#hud-palenisko'].map(id=>{
   const el=document.querySelector(id);
   return [el.offsetHeight,el.getBoundingClientRect().toJSON(),getComputedStyle(el).boxShadow];
 }));
 const [[bar,glass],[upper,vehicle],[bottom,stove]]=heights;
 assert.ok(upper<bar/2 && bottom<bar/2);
 assert.ok(heights.every(h=>h[2]===heights[0][2] && h[2]!=='none'));
 const axis=process.env.PION?['left','right']:['top','bottom'];
 assert.ok(Math.abs(vehicle[axis[0]]-glass[axis[0]])<1 && Math.abs(stove[axis[1]]-glass[axis[1]])<1);
 const boxes=await p.evaluate(()=>['#hud-piec','#hud-ride','#hud-palenisko','#menu-pieca'].map(id=>{
   const el=document.querySelector(id),r=el.getBoundingClientRect();
   const w=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return [r.x,r.y,r.right,r.bottom,el.contains(w),el.scrollWidth<=el.clientWidth];
 }));
 console.log('boxes',JSON.stringify(boxes));
 assert.ok(boxes.every(b=>b[4]&&b[5]));
 const [tube,top,lower,menu]=boxes;
 if(process.env.PION) assert.ok(top[3]<=tube[1] && top[2]<=lower[0] && menu[3]<=top[1]);
 else assert.ok(tube[2]<=top[0] && top[3]<=lower[1] && lower[2]<=menu[0]);
 await click(panel.locator('[data-paliwo=wegiel] button').first());
 assert.equal(await panel.locator('strong').innerText(),'667 m');
 assert.equal(await panel.locator('[data-paliwo] span').innerText(),'1/10');
 await screen('jedna');
 await click(panel.locator('[data-paliwo=wegiel] .pelny'));
 assert.equal(await fuel('wegiel'),2);
 assert.equal(await panel.locator('strong').innerText(),'6,67 km');
 await click(panel.locator('header button'));
 await p.evaluate(()=>{
   const feet=g.tryFeet;
   try {
     g.tryFeet=()=>false;
     pl.vel.set(15,0);g.moveActor(pl,1);pl.vel.set(0,0);
   } finally {g.tryFeet=feet;}
 });
 await p.waitForTimeout(600);
 await screen('pelny');
 assert.match(await zakres(),/100%/);
 const anchor=await p.evaluate(()=>{
   const a=g.partyHeroAnchor();
   const x=a.x,y=a.y+.38*a.height;
   return document.documentElement.classList.contains('exp-obrot')?[y,document.body.clientWidth-x]:[x,y];
 });
 console.log('anchor',anchor);
 if(TELEFON)await p.touchscreen.tap(...anchor);else await p.mouse.click(...anchor);
 await p.waitForTimeout(250);
 await screen('tap');
 assert.equal(await panel.isVisible(),true);
 assert.equal(await panel.locator('[data-paliwo] span').innerText(),'10/10');
 assert.ok(await panel.locator('[data-paliwo] button').isDisabled());
 await click(button);
 await hud(p);
 assert.equal(await fuel('wegiel'),12);
 assert.equal(await ride.getAttribute('title'),'Wsiądź na hulajnogę');
 assert.ok(!await p.locator('#hud-piec').isVisible());
 assert.ok(!await button.isVisible());
 await hud(p);
 await click(button);
 await click(panel.locator('[data-paliwo=drewno] .pelny'));
 assert.equal(await panel.locator('[data-paliwo] span').innerText(),'5/5');
 await click(p.locator('#hud-piec'));
 await p.waitForTimeout(450);
 assert.match(await zakres(),/100%/);
 await hud(p);
 assert.equal(await p.evaluate(()=>__gear.resources.counts.drewno??0),7);
 await hud(p);
 await click(button);
 // Exhaust the first twig in one oversized tick on a clear test line.
 await click(panel.locator('[data-paliwo=chrust] button').first());
 await click(button);
 const dx=await p.evaluate(()=>{
   const x=pl.x,y=pl.y,feet=g.tryFeet;
   try {
     g.tryFeet=()=>true;
     pl.vel.set(400,0);
     g.moveActor(pl,1);
     return pl.x-x;
   } finally {g.tryFeet=feet;pl.setPosition(x,y);pl.vel.set(0,0);}
 });
 assert.ok(Math.abs(dx-320)<1e-5);
 assert.equal(await krok(20,.1),0);
 await click(button);
 await click(panel.locator('[data-paliwo=chrust] button').first());
 await click(button);
 await p.waitForTimeout(550);
 assert.match(await zakres(),/10%/);
 const before=await p.evaluate(()=>{
   window.testDistance=0;
   const move=g.moveSegment.bind(g);
   g.moveSegment=(a,dt)=>{
     const {x,y}=a;move(a,dt);
     if(a===pl)window.testDistance+=Math.hypot(a.x-x,a.y-y);
   };
   return pos();
 });
 await p.keyboard.down('ArrowRight');await p.waitForTimeout(950);await p.keyboard.up('ArrowRight');await p.waitForTimeout(600);
 const after=await p.evaluate(()=>pos());
 console.log('travel',before,after,await zakres());
 assert.notDeepEqual(before,after);
 await click(button);
 await screen('droga');
 await click(button);
 await p.evaluate(()=>{pl.ochronaM=0;pl.drain(1)});
 await p.waitForTimeout(1000);
 assert.ok(!await button.isVisible());
 assert.ok(lastSave.piecHulajnogi.chrust>0 && lastSave.piecHulajnogi.chrust<1000/6);
 assert.equal(lastSave.bag.reduce((n,s)=>n+(s?.counts?.chrust??0),0),10);
 const distance=await p.evaluate(()=>window.testDistance);
 assert.ok(Math.abs((1000/6-lastSave.piecHulajnogi.chrust)*1.92-distance)<1e-5);
 console.log('PASS empty stop, hidden Arkion, both tap targets, full loads, refund, drive, combat and save',lastSave.piecHulajnogi);
 assert.deepEqual(errs,[]);
}

try {const p=await wejdz();await (process.env.PIEC?testPieca(p):process.env.PIERWSZA?pierwsza(p):process.env.FILM==='rower'||process.env.FILM==='para'?filmP05(p,process.env.FILM==='rower'):process.env.NPC?ulica(p):process.env.FILM?film(p):test(p))} finally {await browser.close()}
