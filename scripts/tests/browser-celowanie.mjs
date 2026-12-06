// Built-game combat checks. Map, accounts and all server writes are isolated fixtures.
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/celowanie',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4177,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const results=[];
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
try{for(const mobile of [false,true])for(const magia of [false,true]){
 const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',locale:'pl-PL'});
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
 if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'}}}};
 if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
 if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
 if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4177/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0&mieszkancy3d=0#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});

 await page.waitForTimeout(4000);
 const wynik=await page.evaluate((magia)=>{
 const s=window.__game.scene.getScene('game'),gear=window.__gear;window.__game.scene.pause('game');
 const reset=()=>{for(const e of [...s.enemies]){s.wilki.get(e)?.destroy();e.destroy();}s.wilki.clear();s.enemies=[];for(const q of s.shots)q.sprite.destroy();s.shots=[];};
 reset();s.player.x-=450;s.player.reach=1;s.player.face(1,0);s.protectUntil=Infinity;s.noHurtUntil=Infinity;
 const P=()=>({x:s.player.x,y:s.player.y});
 const spawn=(dx,dy)=>{const e=s.spawnEnemy(P().x+dx,P().y+dy,'cel-'+dx+'-'+dy,'herszt');e.hp=10000;e.spokojny=false;e.setVisible(true);return e;};
 gear.ammo.strzaly=1000;gear.skills.luk=0;gear.skills.magia=0;gear.magic=true;gear.equip.bron=magia?'rozdzka':'luk_rekruta';s.applySkill();window.__session.level.celnosc=100;
 // Magia działa jak łuk, tylko w wachlarzu 100° (właściciel 6.12.2026).
 const sk=magia?'magia':'luk',range=s.shotRange(sk),kier={x:1,y:0},pol=magia?50:22.5;
 const build=s.city.buildingAt;
 const p0=P(),sciana={id:-77,rings:[[p0.x+18,p0.y-45,p0.x+22,p0.y-45,p0.x+22,p0.y-10,p0.x+18,p0.y-10]],levels:1};s.city.buildingAt=(x,y)=>x>=p0.x+18&&x<=p0.x+22&&y>=p0.y-45&&y<=p0.y-10?sciana:undefined;
 const A=spawn(40,-30),bok=magia?spawn(20,40):spawn(50,25),dalej=spawn(70,5),blizej=spawn(40,-8),C=spawn(150,0);
 const out={range};
 let r=s.analizaCelu(kier,sk,false,pol,true);
 const pow=Object.fromEntries(r.odrzucone.map(o=>[Math.round(o.x-P().x)+','+Math.round(o.y-P().y),o.powod]));out.powody=pow;
 if(r.cel?.e!==blizej)throw Error('fan: the nearest enemy in the fan must be the target');
 if(pow[magia?'20,40':'50,25']!=='bok')throw Error('enemy must be outside the fan: '+JSON.stringify(pow));
 if(magia){const w27=spawn(50,25);const r2=s.analizaCelu(kier,sk,false,pol,true);if(r2.odrzucone.some(o=>o.x===w27.x&&o.y===w27.y))throw Error('enemy at 27° must be inside the 100° fan');w27.destroy();s.enemies=s.enemies.filter(e=>e!==w27);}
 if(pow['40,-30']!=='sciana'||pow['150,0']!=='zasieg')throw Error('wall/range reasons '+JSON.stringify(pow));
 // a moving target: the analysis follows it
 blizej.x=P().x+range+20;r=s.analizaCelu(kier,sk,false,pol,true);if(r.cel?.e!==dalej)throw Error('after the near one left, the next nearest in the fan');
 // dummy as a target
 reset();s.training.targetsOf=()=>[{x:P().x+40,y:P().y+5}];r=s.analizaCelu(kier,sk,false,pol,true);if(!(r.cel&&!r.cel.e))throw Error('dummy');
 s.training.targetsOf=()=>[];reset();
 // tap with no enemy close: nothing
 spawn(60,0);s.lastShot=-1e9;s.clickWorld=null;s.lukStukniecie(magia?{id:'rozdzka',miejsce:'bron',rodzaj:'magia',moc:4}:{id:'luk_rekruta',miejsce:'bron',rodzaj:'luk',moc:2},s.time.now);
 if(s.shots.length)throw Error('a far tap must not shoot');
 // tap with an enemy right next to the hero: point-blank arrow (half damage), then a blow with the bow
 reset();const z=spawn(8,0);s.bliskiLukRaz=0;s.lastShot=-1e9;const w=magia?{id:'rozdzka',miejsce:'bron',rodzaj:'magia',moc:4}:{id:'luk_rekruta',miejsce:'bron',rodzaj:'luk',moc:2};
 s.lukStukniecie(w,s.time.now);const q=s.shots[0];if(!q)throw Error('point-blank arrow missing');
 out.bliskiStrzal={zasieg:+q.range.toFixed(1),obrazenia:+q.damage.toFixed(2)};if(q.range>30)throw Error('point-blank arrow flies too far');
 s.updateShots(.05);out.poStrzale=10000-z.hp;
 s.lastShot=-1e9;const hp0=z.hp,n0=s.shots.length;s.lukStukniecie(w,s.time.now+1);out.cios=hp0-z.hp;
 if(!(z.hp<hp0&&s.shots.length===n0))throw Error('second tap must be a blow with the bow');
 reset();s.city.buildingAt=build;
 // the picture scene: wall-blocked, outside the fan, nearest in the fan, too far
 window.__sciana={id:-77,rings:[[P().x+18,P().y-45,P().x+22,P().y-45,P().x+22,P().y-10,P().x+18,P().y-10]],levels:1};const p1=P();s.city.buildingAt=(x,y)=>x>=p1.x+18&&x<=p1.x+22&&y>=p1.y-45&&y<=p1.y-10?window.__sciana:undefined;
 window.__cele={A:spawn(40,-30),bok:magia?spawn(20,40):spawn(50,25),dalej:spawn(70,5),blizej:spawn(40,-8),C:spawn(150,0)};
 for(const e of s.enemies){e.daze(s.time.now,1e9);}
 s.lastShot=-1e9;s.fogView.lightAt=Infinity;// the fixture map has no lat/lon for the minute daylight check
 window.__game.scene.resume('game');
 const cam=s.cameras.main,rc=window.__game.canvas.getBoundingClientRect();
 const ekran=(x,y)=>({x:rc.left+(x-cam.worldView.x)*cam.zoomX*rc.width/window.__game.canvas.width,y:rc.top+(y-cam.worldView.y)*cam.zoomY*rc.height/window.__game.canvas.height});
 out.cel=ekran(P().x+60,P().y);const atk=document.querySelector('.hs-atak')?.getBoundingClientRect();out.atak=atk?{x:atk.x+atk.width/2,y:atk.y+atk.height/2}:null;
 return out;},magia);

 await page.waitForTimeout(1500);
 Object.assign(wynik,await page.evaluate(()=>{const s=window.__game.scene.getScene('game'),cam=s.cameras.main,rc=window.__game.canvas.getBoundingClientRect();
 const ekran=(x,y)=>({x:rc.left+(x-cam.worldView.x)*cam.zoomX*rc.width/window.__game.canvas.width,y:rc.top+(y-cam.worldView.y)*cam.zoomY*rc.height/window.__game.canvas.height});
 const h={x:(s.player.x-cam.worldView.x)*cam.zoomX/(window.__game.canvas.width/rc.width)+rc.left,y:(s.player.y-cam.worldView.y)*cam.zoomY/(window.__game.canvas.height/rc.height)+rc.top};return{bohater:h,cel:{x:innerWidth/2+260,y:innerHeight/2-60}};}));
 // a real drag: desktop = hold the mouse towards the enemy, phone = drag the ATTACK button to the right
 let cdp;
 if(mobile){cdp=await context.newCDPSession(page);const a=wynik.atak;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1}]});
  for(let k=1;k<=6;k++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+k*8,y:a.y,id:1}]});await page.waitForTimeout(30);}
 }else{await page.mouse.move(wynik.cel.x,wynik.cel.y);await page.mouse.down();await page.mouse.move(wynik.cel.x+4,wynik.cel.y+1);}
 await page.waitForTimeout(900);
 await page.screenshot({path:`work/celowanie/${mobile?'phone':'desktop'}${magia?'-magia':''}.png`});
 const hpPrzed=await page.evaluate(()=>window.__cele.blizej.hp);
 if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();
 await page.waitForTimeout(900);
 const poPuszczeniu=await page.evaluate(()=>{const c=window.__cele;window.__game.scene.pause('game');return{blizej:10000-c.blizej.hp,dalej:10000-c.dalej.hp,bok:10000-c.bok.hp,A:10000-c.A.hp};});
 wynik.przeciagniecie=poPuszczeniu;
 if(!((poPuszczeniu.blizej>0)!==(poPuszczeniu.dalej>0)&&poPuszczeniu.bok===0&&poPuszczeniu.A===0))throw Error('drag shot must hit only the nearest enemy in the fan: '+JSON.stringify(poPuszczeniu));
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'phone':'desktop',magia?'magia':'łuk',JSON.stringify(wynik));await context.close();
}}finally{await browser.close();await server.httpServer.close();}
