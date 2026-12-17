// Shooting while walking (owner, 8 Dec 2026: „nie da się strzelać chodząc”): on a phone the left thumb holds and moves
// the joystick while the right thumb drags ATTACK – the arrow must fly. Also a level-1 hero's arrow hurts a skeleton.
// npx vite build, then: node scripts/tests/browser-strzal-w-ruchu.mjs
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/strzal-w-ruchu',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4178,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
try{
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'pl-PL'});
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
  if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:0,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'luk_rekruta'}}}};
  if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
  if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
  if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4178/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=0#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});
 await page.waitForTimeout(4000);
 const ust=await page.evaluate(()=>{
  const s=window.__game.scene.getScene('game'),gear=window.__gear;
  for(const e of [...s.enemies]){e.destroy();}s.enemies=[];
  s.protectUntil=Infinity;s.noHurtUntil=Infinity;gear.ammo.strzaly=500;gear.equip.bron='luk_rekruta';s.applySkill?.();window.__session.level.celnosc=100;
  const e=s.spawnEnemy(s.player.x+110,s.player.y,'szkielet-test','szkielet');e.hp=10000;e.setVisible(true);e.daze(s.time.now,1e9);window.__cel=e;
  s.fogView.lightAt=Infinity;s.lastShot=-1e9;
  const atk=document.querySelector('.hs-atak').getBoundingClientRect();
  return {atak:{x:atk.x+atk.width/2,y:atk.y+atk.height/2},x0:s.player.x,poziom:window.__inv?.poziomTeraz?.()};});
 const cdp=await context.newCDPSession(page);
 // The fixed stick moves with HUD layout and the safe area. Start at its current centre.
 const joy=await page.evaluate(()=>{
   const {x,y}=window.__game.scene.getScene('ui').joyHome;
   return {x,y};
 }),a=ust.atak;
 // Left thumb down and walking towards the skeleton, then the right thumb on ATTACK, both moving together.
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:joy.x,y:joy.y,id:2}]});
 for(let k=1;k<=4;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:joy.x+k*8,y:joy.y,id:2}]});await page.waitForTimeout(40);}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:joy.x+32,y:joy.y,id:2},{x:a.x,y:a.y,id:1}]});
 for(let k=1;k<=8;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:joy.x+32+(k%2),y:joy.y-(k%2),id:2},{x:a.x+k*7,y:a.y,id:1}]});await page.waitForTimeout(40);}
 const wTrakcie=await page.evaluate(()=>({strzaly:window.__gear.ammo.strzaly}));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 // Software rendering may take longer than a fixed wall-clock sleep to advance a shot.
 await page.waitForFunction(()=>window.__gear.ammo.strzaly<500 && !window.__game.scene.getScene('game').shots.length,null,{timeout:15000});
 const po=await page.evaluate(()=>{const s=window.__game.scene.getScene('game');const e=window.__cel,hp=e.hp;e.hit(s.player.facing.clone().set(e.x-20,e.y),s.time.now,5,{rodzaj:'strzala',bohater:true});return{strzaly:window.__gear.ammo.strzaly,obrazenia:10000-hp,bezposrednio:hp-e.hp,wyzszy:(()=>{e.huntStars=2;const h=e.hp;e.hit(s.player.facing.clone().set(e.x-20,e.y),s.time.now,5,{rodzaj:'strzala',bohater:true});e.huntStars=0;return h-e.hp;})(),cel:{x:e.x-s.player.x,y:e.y-s.player.y,zywy:!e.isDead},strzalyLecace:s.shots.length};});
 await page.screenshot({path:'work/strzal-w-ruchu/telefon.png'});
 console.log({ust,wTrakcie,po});
 assert.equal(wTrakcie.strzaly,500,'no shot before ATTACK is released');
 assert(po.strzaly<500,'an arrow flew while the joystick was held and moving');
 assert(po.obrazenia>0,'arrows hurt a level-1 skeleton (no immunity on level-1 enemies)');
 assert.equal(po.wyzszy,0,'a level-2 skeleton stays immune to arrows');
 assert.deepEqual(errors,[]);
 console.log('browser-strzal-w-ruchu: OK');
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
