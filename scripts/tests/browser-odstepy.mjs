// Full built game, real Berlin/Lublin terrain, isolated account/RPCs. No real player writes.
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url), { chromium } = require('playwright');
const base = 'http://127.0.0.1:' + (process.env.PORT || 4257);
const oldBuild = !!process.env.OLD;
const out = 'work/odstepy';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE || '/usr/bin/chromium', args:['--no-sandbox','--enable-unsafe-swiftshader']});
const sample = await readFile('data/world-sample/berlin.pmtiles');
const pixelAt = (origin, at) => ({
  x: (at.lon - origin.lon) * 111412.84 * Math.cos((origin.lat0 ?? origin.lat) * Math.PI / 180) * 1.92,
  y: (origin.lat - at.lat) * (111132.954 - 559.822 * Math.cos(2 * (origin.lat0 ?? origin.lat) * Math.PI / 180)) * 1.92,
});
async function run(mobile, native = false) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', locale: 'pl-PL' });
  const errors = [];
  const old = {lat:52.52, lon:13.405}, target = {lat:52.518, lon:13.4};
  const lublin = JSON.parse(await readFile('public/map/lublin.json', 'utf8'));
  const lubOrigin = lublin.origin;
  const home = pixelAt(lubOrigin, { lat: 51.24830, lon: 22.56330 });
  const save = { wersjaExp: 2, coins: 100000, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 },
    tu: native ? { m: 'lublin', ...home, s: 1.92 } : { m: 'w:52.5200,13.4050', ...pixelAt(old, target), s: 1.92 } };
  await context.route('**/*', r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  await context.route('**/*.supabase.co/**', route => {
    const fn = new URL(route.request().url()).pathname.split('/').pop();
    let body = null;
    if (fn === 'login') body = { token: 'isolated', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: home.x, start_y: home.y,
      map_scale: 1.92, save, exp: 450, konto:true, age: 12, dead: false, immortal: true } };
    if (fn === 'game_settings') body = {};
    if (['game_content', 'school_quizzes', 'game_ports'].includes(fn)) body = [];
    if (fn === 'server_now') body = new Date().toISOString();
    if (fn === 'ma_stan') body = { enabled: false };
    if (fn === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (['save_game', 'heartbeat', 'logout', 'log_error'].includes(fn)) body = true;
    return route.fulfill({ json: body });
  });
  await context.route(url => url.pathname.endsWith('/sample.pmtiles'), route => {
    const match = /bytes=(\d+)-(\d+)/.exec(route.request().headers().range ?? '');
    if (!match) return route.fulfill({ body: sample, contentType: 'application/octet-stream' });
    const a = +match[1], b = Math.min(+match[2], sample.length - 1);
    return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
  });
  // Elevations are irrelevant to identity; use a flat real-size terrarium tile offline.
  await context.route('**/elevation-tiles-prod/**', r => r.fulfill({ body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64'), contentType: 'image/png' }));
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on("pageerror", e=>console.log("error",e.message));
  await page.addInitScript(()=>{localStorage.setItem('exp-wyglad-pokazany:jam','1'); localStorage.setItem('exp-instalacja-proponowana','1')});
  page.setDefaultTimeout(75000);
  if(process.env.DEBUG_QA)page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,170))});
  await page.goto(`${base}/?lang=pl&live=1&scenki=0&lowiska=0&wysokoscSlonca=45&pora=lato&pogoda=czysto&ostrosc=1&world=${base}/sample.pmtiles#postac=Jam&kod=ANGELIKA`);
  if(process.env.DEBUG_QA){
    await page.waitForTimeout(9000);
    console.log(await page.evaluate(()=>[document.body.innerText.slice(-460),window.__game?.scene.scenes.map(s=>[s.sys.settings.key,s.sys.settings.status]),window.__game?.scene.getScene('game')?.city?.id]));
    await page.screenshot({path:out+'/debug.png'});
  }
  await page.waitForFunction(() => {
    const s = window.__game?.scene.getScene('game');
    const cover = document.getElementById('loading-map');
    return s?.sys.isActive() && s.firstViewReady() && (!cover || cover.hidden);
  }, null, { timeout: 85000 });
  await page.evaluate(() => document.querySelectorAll('.m-screen, #samouczek-krok').forEach(e => e.remove()));
  const result = await page.evaluate(() => {
    const s = window.__game.scene.getScene('game'), p = s.player, m = 1.92;
    window.__game.scene.getScene('ui').closeDialog();
    s.scene.resume(); s.witam=false; s.lingerUntil=s.talkReadyAt=0;
    s.game.sound.mute=true;
    const geo = s.city.query({x0:p.x-420, y0:p.y-420, x1:p.x+420,y1:p.y+420});
    const free = (x,y)=>s.freeFeet(x,y+5) && !s.przyStalym(x,y);
    let at;
    for(let r=0;r<210 && !at;r+=8) for(let j=0;j<20&&!at;j++){
      const x=p.x+r*Math.cos(.314*j), y=p.y+r*Math.sin(.314*j);
      let ok=true;
      for(let dx=-16;dx<=54&&ok;dx+=4)for(let dy=-18;dy<=18&&ok;dy+=4)ok=free(x+dx,y+dy);
      if(ok)at={x,y};
    }
    if(!at)throw Error('Missing open test area on '+s.city.id);
    p.setPosition(at.x,at.y); p.ochronaM=0;
    s.safeAt={x:p.x-1000,y:p.y}; s.noHurtUntil=Infinity;
    s.cameras.main.centerOn(p.x,p.y);
    s.game.loop.stop();
    // Same choices of circling direction for the two builds.
    let seed=412;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const group = Array.from({length:6},()=>s.spawnEnemy(p.x+40,p.y,undefined,'bandyta',true));
    let now=s.time.now;
    const step=(render=true)=>{
      now+=40; s.game.loop.rawDelta=40;
      if(render)s.game.step(now,40);
      else s.update(now,40);
    };
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/m;
    const min=()=>Math.min(...group.flatMap((a,i)=>group.slice(0,i).map(b=>dist(a,b))));
    window.test={s,p,group,min,step,dist};
    for(let i=0;i<5;i++)step(i===4);
    return {map:s.city.id, houses:geo.buildings.length, roads:geo.lines.length, initial:min(),hero:s.city.toLatLon(p.x,p.y)};
  });
  const label=(oldBuild?'old':'new')+(mobile?'-tel':'-pc');
  console.log(label, result);
  await page.waitForTimeout(1000);
  await page.evaluate(()=>window.test.step());
  await page.screenshot({path:out+'/'+label+'-start.png'});
  const chase=await page.evaluate(()=>{
    const {s,p,group,min,step,dist}=window.test;
    const points=()=>group.map(e=>[+((e.x-p.x)/1.92).toFixed(3),+((e.y-p.y)/1.92).toFixed(3)]);
    const track=[points()];
    let attacks=0, below=0, best=Infinity, unlocked=Infinity, wall=0;
    for(let i=0;i<100;i++){
      step(i%25===24);
      track.push(points());
      const d=min();
      if(d<1)below++;
      best=Math.min(best,d);
      for(const [k,e] of group.entries()){
        if(e.modelAttack) attacks++;
        if(!s.freeFeet(e.x,e.y+5))wall++;
        for(const f of group.slice(k+1))if(!s.wilki.get(e)?.zajetyAtakiem && !s.wilki.get(f)?.zajetyAtakiem)
          unlocked=Math.min(unlocked,dist(e,f));
      }
    }
    return {track,stats:{attacks,below,best,unlocked,wall,end:min(),near:Math.min(...group.map(a=>dist(a,p)))}};
  });
  console.log(label,chase.stats);
  await writeFile(out+"/"+label+".json", JSON.stringify({result,...chase}));
  await page.screenshot({timeout:90000,path:out+'/'+label+'-chase.png'});
  assert(result.houses>0 && result.roads>0);
  assert(native?result.map==='lublin':result.map.startsWith('w:52.'));
  assert.equal(errors.length,0);
  if(!oldBuild){
    assert(result.initial>=4 && chase.stats.below===0);
    assert(chase.stats.attacks>0 && chase.stats.near<12);
    assert(chase.stats.unlocked>=1 && chase.stats.wall===0);
  }
  await context.close();
}
try { if(!process.env.TEL)await run(false,true); if(!process.env.PC)await run(true,false); } finally {await browser.close()}
