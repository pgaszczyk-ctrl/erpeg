// Built-game combat checks. Map, accounts and all server writes are isolated fixtures.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/celowanie',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4186,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});

try{for(const mobile of [false]){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',locale:'pl-PL'});
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
 if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:15715,start_y:9549,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'}}}};
 if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
 if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
 if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>console.error(e.message) || errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,100))});
 await page.goto('http://127.0.0.1:4186/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=1&wysokoscSlonca=48#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});

 await page.waitForTimeout(4000);

 const state=()=>page.evaluate(()=>{
   const s=window.__game.scene.getScene('game'),p=s.player;
   return {x:p.x,y:p.y,map:s.city.id,ready:s.firstViewReady(),queue:s.stworyChibi.p.czeka,
     horses:s.wozy.map(w=>[w.p.name,w.img.texture.key,w.img.visible,w.img.x,w.img.y]),
     people:s.ludzieChibi.sloty.size};
 });
 console.log('initial',await state());
 await page.waitForFunction(()=>window.__game.scene.getScene('game').wozy.some(w=>w.img.visible&&w.img.texture.key.startsWith('chibi:')&&w.p.name==='Dworzec Autobusowy'),null,{timeout:45000});
 const pose=await page.evaluate(()=>{
   const s=window.__game.scene.getScene('game'),w=s.wozy.find(w=>w.p.name==='Dworzec Autobusowy');
   s.player.setPosition(w.img.x-14,w.img.y+10);
   return w.img.texture.key;
 });
 await page.waitForTimeout(3000);
 await page.screenshot({path:'work/celowanie/dworzec.png'});
 console.log('final',await state());
 assert.ok((await state()).ready);
 assert.ok(pose.startsWith('chibi:'));
 assert.deepEqual(errors,[]);
 console.log('PASS Lublin');
 await context.close();
}}finally{await browser.close();await server.httpServer.close()}
