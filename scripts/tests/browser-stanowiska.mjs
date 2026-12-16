// Built-game training station checks. Map, accounts and all server writes are isolated fixtures.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/trening',{recursive:true});
const server=await preview({build:{outDir:process.env.DIST||'dist'},preview:{host:'127.0.0.1',port:4188,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});

const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring],['pitch',[2810,2740,140,0,0,140,-140,0]]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
try{for(const mobile of [false,true]){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',locale:'pl-PL'});
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
 if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'FIXTURE1',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'}}}};
 if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
 if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
 if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>console.error(e.message) || errors.push(e.message));
 await page.goto('http://127.0.0.1:4188/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=1&wysokoscSlonca=45#postac=Jam&kod=FIXTURE1');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});

 await page.waitForFunction(()=>window.__game.scene.getScene('game').training?.targetsOf('luk').length);
 const info=await page.evaluate(()=>{
   const s=window.sc=window.__game.scene.getScene('game'),p=s.player,t=s.training;
   const targets=window.stations=['miecz','luk','magia'].map(k=>t.targetsOf(k)[0]);
   const states=window.states=()=>targets.map(st=>[st.sprite.x,st.sprite.y,st.sprite.angle,st.sprite.frame.name]);
   const near=targets[0];
   p.setPosition(near.x,near.y+10);
   const actions=s.interactionCandidates().filter(a=>a.id.startsWith('training:'));
   return {before:states(),actions:actions.length,player:[p.x,p.y],target:[near.x,near.y],textures:targets.map(st=>st.sprite.texture.key)};
 });
 console.log('setup',mobile,info);
 await page.keyboard.down('d');
 await page.waitForFunction(x=>sc.player.x>x+12,info.player[0]);
 await page.keyboard.up('d');
 await page.screenshot({path:'work/trening/'+(mobile?'mobile':'pc')+'.png'});
 const result=await page.evaluate(()=>({x:sc.player.x,after:states()}));
 console.log('walk',result);
 assert.equal(info.actions,0);
 assert.ok(result.x>info.player[0]);
 assert.deepEqual(result.after,info.before);
 assert.ok(info.before.every(v=>v[3]==='0'));
 // The dummy is in range, but a swing away from the pitch must leave it idle.
 const miss=await page.evaluate(()=>{
   const st=stations[0],p=sc.player,t=sc.training;
   p.setPosition(st.x,st.y+9);
   const nearby=t.stationAt(p.x,p.y,sc.swingReach()*1.5,'miecz')===st;
   sc.resolveAttack({x:p.x,y:p.y+15},sc.time.now);
   return {nearby,after:states(),wrong:t.hitAt(st.x,st.y-5,2,'luk')===null};
 });
 assert.ok(miss.nearby && miss.wrong);
 assert.deepEqual(miss.after,info.before);
 const frames=await page.evaluate(()=>{
   const data=[];
   for (const st of stations) {
     const hit=sc.training.hitAt(st.x,st.y-5,2,st.kind);
     data.push(hit===st && st.sprite.frame.name);
   }
   return data;
 });
 assert.deepEqual(frames,['1','1','1']);
 await page.waitForFunction(()=>states().every(v=>v[3]==='0'));
 assert.deepEqual(await page.evaluate(()=>states()),info.before);
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'mobile':'desktop');
 await context.close();
}}finally{await browser.close();await server.httpServer.close();}
