// Element magic (worek na później, punkt 7): frost slows / holds, lightning slows / stuns (interrupts a wind-up),
// fire burns and jumps (2 targets with an ordinary hit, 3 with a strong one), dies out when the enemies scatter,
// skeletons don't burn, dryads burn harder, and a short guard stops endless strong locks.
// Usage: npx vite build && node scripts/tests/browser-magia-zywiolow.mjs   (TELEFON=1 = only the phone)
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
await mkdir('work/magia',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4181,strictPort:true}});
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
const tryby=process.env.TELEFON?[true]:[false,true];
try{for(const mobile of tryby){
 const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,locale:'pl-PL',deviceScaleFactor:mobile?2:1});
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
  if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'}}}};
  if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
  if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
  if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4181/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0&chibi=0&mieszkancy3d=0&stwory3d=0#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});
 await page.evaluate(()=>{
  const s=window.__game.scene.getScene('game');
  window.__t={s,M:window.__magia,
   reset(){for(const e of [...s.enemies]){s.wilki.get(e)?.destroy();e.destroy();}s.wilki.clear();s.enemies=[];},
   spawn(kind,dx,dy=0,ai=false){const e=s.spawnEnemy(s.player.x+dx,s.player.y+dy,'fx',kind);e.hp=10000;e.setVisible(true);if(!ai){e.brain=()=>{e.vel.set(0,0);};e.chasing=false;}return e;},
   hit(e,z,mocny,ile=10){return e.hit(new (s.player.facing.constructor)(s.player.x,s.player.y),s.time.now,ile,{bohater:true,zywiol:z,mocny});},
   wait:(ms)=>new Promise(r=>setTimeout(r,ms))};
  s.player.x+=450;s.protectUntil=Infinity;s.noHurtUntil=Infinity;s.player.minHp=1e9;s.city.buildingAt=()=>undefined;s.player.face(1,0);
 });
 // ---------- frost ----------
 const lod=await page.evaluate(async()=>{const T=window.__t,s=T.s;T.reset();
  const e=T.spawn('herszt',20);T.hit(e,'mroz',false);const n0=s.time.now;
  const zwykly=e.mnoznikRuchu(s.time.now);
  // walking test: it tries to walk right at 30 px/s
  const w=T.spawn('herszt',20,30);w.brain=()=>w.vel.set(30,0);await T.wait(300);const wolny=w.vel.x;
  T.hit(w,'mroz',false);await T.wait(300);const zw=w.vel.x;
  await T.wait(1300);const poLodzie=e.mnoznikRuchu(s.time.now);
  T.hit(e,'mroz',true);const mocny=e.mnoznikRuchu(s.time.now);const ochrona=e.ochronaDo-s.time.now;
  w.brain=()=>w.vel.set(30,0);T.hit(w,'mroz',true);const x2=w.x;await T.wait(500);const stoi=w.x-x2;
  await T.wait(700);const poBloku=e.mnoznikRuchu(s.time.now);
  T.hit(e,'mroz',true);const wOchronie=e.mnoznikRuchu(s.time.now);
  return {zwykly,wolny,zw,poLodzie,mocny,stoi,ochrona,poBloku,wOchronie,dt:s.time.now-n0};});
 console.log('lod',JSON.stringify(lod));
 assert(Math.abs(lod.zwykly-0.45)<0.01,'frost slows');assert(Math.abs(lod.zw-lod.wolny*0.45)<0.5,'slowed walk is shorter');
 assert.equal(lod.poLodzie,1,'slow wears off');assert.equal(lod.mocny,0,'strong frost holds');
 assert(lod.stoi<0.5,'held one does not walk');assert.equal(lod.poBloku,1,'ice melts after ~1 s');
 assert(lod.ochrona>2000,'guard set');assert(lod.wOchronie>0,'during the guard a strong hit only slows');
 // ---------- lightning ----------
 const prad=await page.evaluate(async()=>{const T=window.__t,s=T.s;T.reset();
  const e=T.spawn('herszt',20);T.hit(e,'piorun',false);
  const out={ruch:e.mnoznikRuchu(s.time.now),tempo:e.tempoAtaku(s.time.now)};
  // a real fighter winding up its attack
  const w=T.spawn('wilk',14,0,true);w.hp=10000;
  let ai=null;for(let i=0;i<120;i++){ai=s.wilki.get(w);if(ai?.stan==='zapowiedz')break;await T.wait(50);}
  out.zapowiedz=ai?.stan;T.hit(w,'piorun',true);await T.wait(120);out.poCiosie=s.wilki.get(w)?.stan;out.dazed=w.isDazed(s.time.now);
  // ordinary lightning stretches its next wind-up
  await T.wait(900);
  out.ochrona=w.ochronaDo>s.time.now;T.hit(w,'piorun',true);out.wOchronieDazed=w.isDazed(s.time.now)&&w.dazedUntil>s.time.now+400;
  return out;});
 console.log('prad',JSON.stringify(prad));
 assert(Math.abs(prad.ruch-0.6)<0.01&&Math.abs(prad.tempo-0.55)<0.01,'lightning slows walk and attack pace');
 assert.equal(prad.zapowiedz,'zapowiedz','wolf was winding up');assert.notEqual(prad.poCiosie,'zapowiedz','strong lightning interrupts');
 assert(prad.dazed,'and stuns');assert(prad.ochrona&&!prad.wOchronieDazed,'guard: no second stun right away');
 // ---------- fire ----------
 const ogien=await page.evaluate(async()=>{const T=window.__t,s=T.s,M=T.M;
  const lancuch=async(mocny,uklad)=>{T.reset();const e=uklad.map(([k,dx,dy])=>T.spawn(k,dx,dy));M.historia.length=0;T.hit(e[0],'ogien',mocny);
   await T.wait(3300);return {cele:M.historia[0]?.cele.map(q=>e.indexOf(q)),hp:e.map(q=>Math.round(10000-q.hp))};};
  const rzad=[['herszt',14,0],['herszt',30,0],['herszt',46,0],['herszt',62,0],['herszt',78,0]];
  const out={};
  out.zwykly=await lancuch(false,rzad);
  out.mocny=await lancuch(true,rzad);
  // a skeleton in between is skipped: no burn, tiny direct damage
  out.zeSzkieletem=await lancuch(true,[['herszt',14,0],['szkielet',26,0],['herszt',40,0]]);
  T.reset();const sk=T.spawn('szkielet',14);T.hit(sk,'ogien',true);out.szkieletPali=M.pali(sk);out.szkieletHp=10000-sk.hp;
  // dryads burn harder than bandits
  T.reset();const d=T.spawn('driada',14),b=T.spawn('herszt',14,60);T.hit(d,'ogien',false);T.hit(b,'ogien',false);
  const d0=d.hp,b0=b.hp;await T.wait(1600);out.driadaTik=d0-d.hp;out.bandytaTik=b0-b.hp;
  // scattered: the others run off before the jump – the chain dies out
  T.reset();const a=T.spawn('herszt',14),c=T.spawn('herszt',30);M.historia.length=0;T.hit(a,'ogien',true);
  c.x+=200;await T.wait(1400);out.rozbiegli=M.historia[0]?.cele.length;out.cPali=M.pali(c);
  return out;});
 console.log('ogien',JSON.stringify(ogien));
 assert.deepEqual(ogien.zwykly.cele,[0,1],'ordinary hit: 2 targets');assert.equal(ogien.zwykly.hp[2],0);
 assert.deepEqual(ogien.mocny.cele,[0,1,2],'strong hit: 3 targets');assert.equal(ogien.mocny.hp[3],0);
 assert(ogien.mocny.hp[1]>ogien.mocny.hp[2],'each next target burns shorter');
 assert.deepEqual(ogien.zeSzkieletem.cele,[0,2],'skeleton skipped');assert.equal(ogien.zeSzkieletem.hp[1],0);
 assert(!ogien.szkieletPali&&ogien.szkieletHp>0&&ogien.szkieletHp<=3,'skeleton: small damage, no burn');
 assert(ogien.driadaTik>ogien.bandytaTik*2,'dryad burns harder');
 assert.equal(ogien.rozbiegli,1,'scattered: chain dies');assert(!ogien.cPali);
 // ---------- screenshots: the fire jump mid-air, then every state at once ----------
 await page.evaluate(async()=>{const T=window.__t;T.reset();
  const f={lodowy:T.spawn('herszt',-40,-6),iskrzy:T.spawn('herszt',-22,16),sk:T.spawn('szkielet',4,-16),dr:T.spawn('driada',22,6),b1:T.spawn('herszt',40,-4),b2:T.spawn('herszt',56,10),og:T.spawn('herszt',-10,-30)};
  window.__fot=f;T.hit(f.sk,'ogien',true);T.hit(f.dr,'ogien',true);await T.wait(1060);});
 await page.screenshot({path:`work/magia/${mobile?'telefon':'komputer'}-przeskok.png`});
 await page.evaluate(async()=>{const T=window.__t,f=window.__fot;await T.wait(1100);T.hit(f.lodowy,'mroz',true);T.hit(f.iskrzy,'piorun',false);await T.wait(150);});
 await page.screenshot({path:`work/magia/${mobile?'telefon':'komputer'}-zywioly.png`});
 // the same group in the dark (a stand-in for night / a dungeon: dark veil like LochWnetrze, light on)
 await page.evaluate(async()=>{const T=window.__t,s=T.s,f=window.__fot;T.M.host.ciemno=()=>1;
  const v=s.cameras.main.worldView;window.__noc=s.add.rectangle(v.centerX,v.centerY,v.width*2,v.height*2,0x0a0c1c,0.72).setDepth(999500);
  T.hit(f.dr,'ogien',true);T.hit(f.b1,'ogien',false);T.hit(f.iskrzy,'piorun',false);await T.wait(150);});
 await page.screenshot({path:`work/magia/${mobile?'telefon':'komputer'}-noc.png`});
 assert.deepEqual(errors,[]);
 await context.close();
}}finally{await browser.close();server.httpServer.close();}
console.log('magia zywiolow OK');
