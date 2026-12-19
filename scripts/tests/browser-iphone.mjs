// Run against a local VITE_TEST preview. No account data or network requests leave the fixture.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium,devices}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const host='http://127.0.0.1:'+(process.env.PORT||4247);
const out=process.env.OUT||'work/iphone';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox',process.env.GL?'--enable-unsafe-swiftshader':'--disable-webgl']});
const real=!!process.env.REAL, baseline=!!process.env.BASELINE;
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[['minor',12,[2450,2770,860,220],'Test']],buildings:[[[[2820,2830,36,9,-7,31,-36,-9]],0,0,1]],pois:[],towns:[['Lublin',2880,2880]]};
const [x,y]=real?[15291,10334]:[2880,2880];
const player={name:'Jam',idik:'FIXTURE1',start_place:'Lublin',start_x:x,start_y:y,map_scale:1.92,exp:0,dead:false,age:12,konto:true,
 save:{wersjaExp:2,coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1,nabor:1},equip:{bron:'zelazny'}}};
try{
 const ctx=await browser.newContext({...devices['iPhone 13'],locale:'pl-PL',timezoneId:'Europe/Warsaw',serviceWorkers:'block'});
 await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===host){
     if(!real&&u.pathname==='/map/lublin.json')return r.fulfill({json:map});
     if(!real&&u.pathname==='/map/world.json')return r.fulfill({json:{lublin:[],towns:[],edges:[]}});
     return r.continue();
   }
   if(!u.hostname.endsWith('.supabase.co'))return r.abort();
   const fn=u.pathname.split('/').pop();
   let json=null;
   if(fn==='login')json={token:'fixture',player};
   if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory','stwory_lup'].includes(fn))json=[];
   if(fn==='game_settings')json={};
   if(fn==='server_now')json=new Date().toISOString();
   if(['heartbeat','logout','log_error','save_game','save_game_v2'].includes(fn))json=true;
   return r.fulfill({json});
 });
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.addInitScript(()=>{
   for(const k of ['exp-wyglad-pokazany:jam','exp-instalacja-proponowana'])localStorage.setItem(k,'1');
   Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined});
   Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined});
   window.scene=()=>window.__game?.scene.getScene('game');
   // Repeatable slow frames, including a return to the tab when smoothing is active.
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>window.lag?raf(t=>setTimeout(()=>fn(performance.now()),window.lag)):raf(fn);
 });
 await page.goto(host+'/?lang=pl&live=1&pogoda=czysto&wiatr=0&wysokoscSlonca='+(process.env.DAY?40:-10)+'#postac=Jam&kod=FIXTURE1');
 await page.waitForFunction(()=>scene()?.scene.isActive()&&scene().firstViewReady()&&!document.querySelector('#loading-map:not([hidden])'),null,{timeout:100000});
 const cdp=await ctx.newCDPSession(page);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const pos=()=>page.evaluate(()=>{const s=scene(),p=s.player,u=s.scene.get('ui'),g=s.game;return {x:p.x,y:p.y,v:p.speed,jx:u.joyHome.x,jy:u.joyHome.y,canvas:[g.canvas.width,g.canvas.height],zoom:s.cameras.main.zoomX,rot:document.documentElement.classList.contains('exp-obrot'),home:s.homeAt,fps:g.loop.actualFps}});
 for(const [w,h] of [[390,844],[844,278],[390,680],[844,390],[844,278]]){
   await page.setViewportSize({width:w,height:h});
   await page.waitForTimeout(600);
   const p=await pos();console.log(w,h,p);
   const atk=await page.locator('#hud-ster .hs-atak').boundingBox();
   assert(atk && atk.x>=0 && atk.x+atk.width<=w && atk.y>=0 && atk.y+atk.height<=h);
   assert(p.jx>44&&p.jy>44&&p.jx<Math.max(w,h)-44&&p.jy<Math.min(w,h)-44);
   await page.screenshot({scale:'css',path:out+'/'+w+'x'+h+'.png'});
   if(!baseline){assert.equal(p.rot,h>w);assert.deepEqual(p.canvas,[Math.max(w,h),Math.min(w,h)]);}
 }
 if(!baseline&&!real){
   // A thumb held through rotation must not leave the player walking without a finger.
   const before=await pos();
   await touch('touchStart',{x:before.jx+44,y:before.jy,id:1});
   await page.waitForTimeout(300);
   assert((await pos()).x>before.x);
   await page.setViewportSize({width:390,height:844});
   await page.waitForTimeout(400);
   const turned=await pos();
   await page.waitForTimeout(300);
   assert.equal((await pos()).x,turned.x);
   await touch('touchEnd');
   await touch('touchStart',{x:turned.jy,y:844-turned.jx-44,id:1});
   await page.waitForTimeout(350);
   await touch('touchEnd');
   assert((await pos()).x>turned.x+2);
   await page.setViewportSize({width:844,height:278});
   await page.waitForTimeout(500);
   await page.evaluate(()=>scene().player.setPosition(2880,2880));
   // Standard and prefixed fullscreen support and re-entry after exit. Real taps, mocked platform APIs.
   for(const prefix of [false,true]){
     await page.evaluate(prefix=>{
       window.calls=[];window.full=null;
       Object.defineProperty(navigator,'standalone',{configurable:true,value:false});
       Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>window.full});
       Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:!prefix});
       const capture=async o=>{window.calls.push(o?.navigationUI||'webkit'); window.full=document.documentElement};
       const root=document.documentElement;
       Object.defineProperty(root,prefix?'webkitRequestFullscreen':'requestFullscreen',{configurable:true,value:capture});
       document.dispatchEvent(new Event('fullscreenchange'));
     },prefix);
     await page.touchscreen.tap(94,212);
     await page.waitForTimeout(100);
     assert.deepEqual(await page.evaluate(()=>window.calls),[prefix?'webkit':'hide']);
   }
 }
 const p=await pos();
 await page.evaluate(()=>{window.lag=80;scene().game.loop.resetDelta();window.__odcinki.zeruj()});
 const a=await pos(),t=Date.now();
 await touch('touchStart',{x:p.jx,y:p.jy,id:1});
 await touch('touchMove',{x:p.jx+44,y:p.jy,id:1});
 await page.waitForTimeout(2400);
 const b=await pos(),sec=(Date.now()-t)/1000;
 await touch('touchEnd');
 console.log('walk',b,'distance',b.x-a.x,'seconds',sec,'speed fraction',(b.x-a.x)/b.v/sec);
 console.log('timings',await page.evaluate(()=>Object.entries(window.__odcinki.suma()).sort((a,b)=>b[1]-a[1]).slice(0,12)));
 if(!baseline&&!real)assert.ok(b.x-a.x>b.v*sec*.75);
 await page.evaluate(()=>window.lag=0);
 await page.waitForTimeout(350);
 const stopped=await pos();
 await page.waitForTimeout(300);
 assert.deepEqual([(await pos()).x,(await pos()).y],[stopped.x,stopped.y]);
 if(!baseline&&!real){
   const wall=await page.evaluate(()=>{
     const s=scene(),p=s.player;
     p.setPosition(2840,2890);
     p.vel.set(0,-p.speed);
     // Check the whole sweep. On the inclined wall the hero can slide around the west corner.
     let free=true,deflected=false;
     for(let i=0;i<18;i++){
       s.moveActor(p,.125);
       free &&= s.city.heroFree(p.x,p.y+5,2,1.5);
       deflected ||= Math.abs(p.x-2840)>1;
     }
     return {x:p.x,y:p.y,free,deflected,home:s.hitsHome(s.homeAt.x,s.homeAt.y)};
   });
   assert(wall.free&&wall.deflected&&wall.home,JSON.stringify(wall));
 }
 assert.deepEqual(errors,[]);
 console.log('PASS');
}finally{await browser.close()}
