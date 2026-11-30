// Compact HUD on small phones sideways (ui/kompakt.ts; owner, 29 Nov 2026: „GUI zajmuje tyle miejsca, że nie da się grać”).
// Actual built game with isolated map/account fixtures; nothing is written to the real server.
// Run after `npx vite build`: node scripts/tests/browser-hud-kompakt.mjs   (screens in work/hud-kompakt/; TYLKO=ipad,galaxy-s9)
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/hud-kompakt',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4174,strictPort:true}});
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader'],chromiumSandbox:false});
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[['minor',0,[0,2880,5760,0],'Test road']],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
let fails=0;
try {
const ANDROID='Mozilla/5.0 (Linux; Android 10; SM-G960F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const TABLET='Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
// [name, width, height, touch, compact, expected control scale, user agent]
const URZADZENIA=[['iphone',844,390,true,true,1],['galaxy-s9',740,360,true,true,1,ANDROID],['maly',667,375,true,true,1],['pion',390,844,true,true,1],
 ['ipad',1024,768,true,true,1.38],['galaxy-tab',1280,800,true,true,1.45,TABLET],['komputer',1280,800,false,false,1]];
const tylko=process.env.TYLKO?.split(',');
for(const [name,width,height,mobile,kompakt,skala,ua] of URZADZENIA.filter(u=>!tylko||tylko.includes(u[0]))) {
 const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'pl-PL',deviceScaleFactor:mobile&&width<1000?2:1,...(ua?{userAgent:ua}:{})});
 const errors=[];
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{
  const fn=new URL(r.request().url()).pathname.split('/').pop();let body=null;
  if(fn==='login')body={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:124,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'miecz_rekruta',dystans:'tarcza_drewniana'},skills:{miecz:0,luk:0,magia:0},mikstury:3}}};
  if(['save_game','heartbeat','logout','log_error'].includes(fn))body=true;
  if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))body=[];
  if(fn==='game_settings')body={};if(fn==='server_now')body=new Date().toISOString();return r.fulfill({json:body});
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 try {
  await page.goto('http://127.0.0.1:4174/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0#postac=Jam&kod=ANGELIKA');
  await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});
  await page.waitForFunction(()=>document.querySelector('.hs-atak'));
  const g=fn=>page.evaluate(fn);
  await g(()=>{const s=window.__game.scene.getScene('game');s.noHurtUntil=Infinity;s.protectUntil=Infinity;window.__session.immortal=true;});
  await page.waitForTimeout(800);
  assert.equal(await g(()=>document.body.classList.contains('hud-kompakt')),kompakt,'compact class');
  await page.screenshot({path:`work/hud-kompakt/${name}-start.png`});
  if(kompakt){
   // The town line is out right after the start, then folds away; the purse stays hidden.
   assert(await page.locator('.hud-lines').isVisible(),'town line shows at the start');
   assert(await page.locator('.hud-money').isHidden(),'purse hidden');
   assert(await page.locator('#hud-ster small').first().isHidden(),'no button labels');
   const opac=sel=>page.locator(sel).evaluate(e=>Number(getComputedStyle(e).opacity));
   await page.waitForTimeout(7000);
   assert(await page.locator('.hud-lines').isHidden(),'town line folds away');
   const q=page.locator('.hud-quest');
   if(await q.isVisible()) assert(await q.locator('.t').isHidden(),'quest text folds away');
   // ACT shows only with something selectable (e.g. a milestone stone next to the road), else it's gone.
   const gotowa=await page.locator('.hs-akcja').evaluate(e=>e.classList.contains('gotowa'));
   if(gotowa) assert((await opac('.hs-akcja'))>0.5,'ACT shows with a target');
   else assert.equal(await opac('.hs-akcja'),0,'ACT hidden without a target');
   // Walk away from everything: ACT must disappear.
   await g(()=>{const s=window.__game.scene.getScene('game');s.player.x+=900;});
   await page.waitForTimeout(900);
   if(!(await page.locator('.hs-akcja').evaluate(e=>e.classList.contains('gotowa')))) assert.equal(await opac('.hs-akcja'),0,'ACT hidden without a target');
   assert.equal(await opac('.hs-lecz'),0,'HEAL hidden at full life');
   await g(()=>{const p=window.__game.scene.getScene('game').player;p.hp=Math.max(1,p.hp-3);});
   await page.waitForTimeout(600);
   assert((await opac('.hs-lecz'))>0.5,'HEAL shows when hurt');
   // Gold changes → the purse comes out for a moment.
   await g(()=>{window.__session.coins+=7;});
   await page.waitForTimeout(500);
   assert(await page.locator('.hud-money').isVisible(),'purse shows on a gold change');
   // Buttons: inside the screen and not overlapping.
   const boxes=[];
   for(const sel of ['.hs-atak','.hs-spec','.hs-lecz']){const b=await page.locator(sel).boundingBox();boxes.push([sel,b]);
    assert(b.x>=0&&b.y>=0&&b.x+b.width<=Math.max(width,height)+1&&b.y+b.height<=Math.max(width,height)+1,`${sel} on screen`);}
   if(name!=='pion') for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const [a,A]=boxes[i],[b,B]=boxes[j];
    const ov=Math.max(0,Math.min(A.x+A.width,B.x+B.width)-Math.max(A.x,B.x))*Math.max(0,Math.min(A.y+A.height,B.y+B.height)-Math.max(A.y,B.y));
    assert(ov<0.12*Math.min(A.width*A.height,B.width*B.height),`${a} vs ${b} overlap`);}
   assert.equal(await g(()=>window.__game.scene.getScene('ui').joyBase.alpha),0.55,'joystick half see-through');
   // Control size grows with the screen; joystick and ATTACK stay near the edges, where the thumbs of a two-hand grip are.
   const ks=await g(()=>Number(getComputedStyle(document.body).getPropertyValue('--ks')));
   assert(Math.abs(ks-skala)<0.03,`control scale ${ks} ≈ ${skala}`);
   const joy=await g(()=>{const u=window.__game.scene.getScene('ui');return {x:u.joyHome.x,y:u.joyHome.y,w:u.view.width,h:u.view.height,r:u.joyBase.displayWidth/2};});
   assert(Math.abs(joy.r-Math.round(44*skala))<2,`joystick radius ${joy.r}`);
   if(name!=='pion'){
    const joyL=joy.x-joy.r, joyB=joy.h-(joy.y+joy.r);
    assert(joyL<110*skala&&joyB<50*skala,`joystick near the corner (${Math.round(joyL)} from left, ${Math.round(joyB)} from bottom)`);
    const at=await page.locator('.hs-atak').boundingBox();
    const atR=width-(at.x+at.width), atB=height-(at.y+at.height);
    assert(atR<60*skala&&atB<45*skala,`ATTACK near the corner (${Math.round(atR)} from right, ${Math.round(atB)} from bottom)`);
    console.log(name,'scale',ks,'joystick r',joy.r,'edges',Math.round(joyL),Math.round(joyB),'attack',Math.round(at.width),'edges',Math.round(atR),Math.round(atB));
   }
   await page.screenshot({path:`work/hud-kompakt/${name}-gra.png`});
  } else {
   assert(await page.locator('.hud-lines').isVisible(),'computer keeps the town line');
   assert(await page.locator('.hs-akcja').isVisible(),'computer keeps ACT');
  }
  assert.deepEqual(errors,[],'page errors');
  console.log('OK',name);
 } catch(e){fails++;console.log('FAIL',name,e.message);await page.screenshot({path:`work/hud-kompakt/${name}-blad.png`}).catch(()=>{});}
 await context.close();
}
} finally {await browser.close();server.httpServer.close();}
process.exit(fails?1:0);
