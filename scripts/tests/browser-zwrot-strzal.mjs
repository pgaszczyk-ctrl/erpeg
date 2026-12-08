// Bow balance (owner, 8 Dec 2026): 80% of the arrows stuck in a monster come back as loot when it dies; arrows left
// under ATTACK and on the quiver in the Kufer; arrows half price. npx vite build, then: node scripts/tests/browser-zwrot-strzal.mjs
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/zwrot-strzal',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4179,strictPort:true}});
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
try{
 for(const tel of [false,true]){
 const context=await browser.newContext(tel?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'pl-PL'}:{viewport:{width:1280,height:720},reducedMotion:'reduce',locale:'pl-PL'});
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
  if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:0,dead:false,age:12,konto:true,save:{coins:1000,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'luk',dystans:'kolczan_lowcy'}}}};
  if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
  if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
  if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4179/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=0#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});
 await page.waitForTimeout(3000);
 const r=await page.evaluate(async()=>{
  const s=window.__game.scene.getScene('game'),gear=window.__gear;
  for(const e of [...s.enemies]) e.destroy(); s.enemies=[];
  s.protectUntil=Infinity;s.noHurtUntil=Infinity;gear.ammo.strzaly=150;window.__session.level.celnosc=100;s.emitHud();
  const e=s.spawnEnemy(s.player.x+60,s.player.y,'herszt-test','herszt');e.hp=1e6;e.setVisible(true);e.daze(s.time.now,1e9);
  let strzelone=0;
  for(let i=0;i<60;i++){ s.lastShot=-1e9; const n0=gear.ammo.strzaly; s.fireShot({id:'luk',nazwa:'Łuk',rodzaj:'luk',moc:4,miejsce:'bron',cena:0},{x:1,y:0},false,s.time.now,false,false); if(gear.ammo.strzaly<n0) strzelone++; await new Promise(r=>setTimeout(r,60)); }
  await new Promise(r=>setTimeout(r,800));
  const wbite=e.getData('wbite')?.strzaly??0;
  await new Promise(r=>requestAnimationFrame(r));
  const przed=gear.ammo.strzaly; const amm=document.querySelector('.hs-amm')?.textContent;
  s.onEnemyKilled(e);
  const lup=s.children.list.filter(o=>String(o.getData?.('kind')).startsWith('ammo:'));
  const wLupie=lup.reduce((n,o)=>n+o.getData('n'),0);
  await new Promise(r=>setTimeout(r,900));
  for(const o of lup) if(o.active) s.collect(o);
  await new Promise(r=>setTimeout(r,200));
  return {strzelone,wbite,wLupie,przed,po:gear.ammo.strzaly,amm,amm2:document.querySelector('.hs-amm')?.textContent,zasieg:s.shotRange('luk')/s.shotRange('magia')};
 });
 await page.screenshot({path:`work/zwrot-strzal/${tel?'telefon':'komputer'}-hud.png`});
 await page.evaluate(()=>window.__game.scene.getScene('ui').openCharacter?.('eq'));
 await page.waitForTimeout(600);
 const kol=await page.evaluate(()=>document.querySelector('.sl-strzaly')?.textContent);
 await page.screenshot({path:`work/zwrot-strzal/${tel?'telefon':'komputer'}-kufer.png`});
 console.log(tel?'telefon':'komputer',r,{kol});
 assert(r.wbite>=20,'arrows stuck in the wolf');
 assert(r.wLupie>=r.wbite*0.55&&r.wLupie<=r.wbite*0.97,'about 80% come back');
 assert.equal(r.po,r.przed+r.wLupie,'picked up into the quiver');
 assert.match(r.amm,/🏹 \d+/);assert.equal(r.amm2,`🏹 ${r.po}`);
 assert.ok(Math.abs(r.zasieg-1.1)<1e-6,'bow range ×1.1 vs magic');
 assert.equal(kol,`🏹${r.po}`);
 assert.deepEqual(errors,[]);
 await context.close();
 }
 console.log('browser-zwrot-strzal: OK');
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
