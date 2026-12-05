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
try{for(const mobile of [false,true]){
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
 const wynik=await page.evaluate(()=>{
 const s=window.__game.scene.getScene('game'),gear=window.__gear;window.__game.scene.pause('game');
 const reset=()=>{for(const e of [...s.enemies]){s.wilki.get(e)?.destroy();e.destroy();}s.wilki.clear();s.enemies=[];for(const q of s.shots)q.sprite.destroy();s.shots=[];};
 reset();s.player.x+=450;s.player.reach=1;s.player.face(1,0);s.protectUntil=Infinity;s.noHurtUntil=Infinity;
 const P=()=>({x:s.player.x,y:s.player.y});
 const spawn=(dx,dy)=>{const e=s.spawnEnemy(P().x+dx,P().y+dy,'cel-'+dx+'-'+dy,'herszt');e.hp=10000;e.spokojny=false;e.setVisible(true);return e;};
 gear.ammo.strzaly=1000;gear.skills.luk=0;gear.equip.bron='luk_rekruta';s.applySkill();
 const range=s.shotRange('luk');
 const kier={x:1,y:0},st=60*Math.PI/180;
 const wallRect=(x,y)=>{const p=P();return x>=p.x+18&&x<=p.x+22&&y>=p.y-45&&y<=p.y-10?'sciana':undefined;};
 const build=s.city.buildingAt;s.city.buildingAt=wallRect;
 const A=spawn(40,-30),B=spawn(30,10),C=spawn(150,0),D=spawn(10,40);
 const out={range};
 let r=s.analizaCelu(kier,'luk',false,60);
 const powody=Object.fromEntries(r.odrzucone.map(o=>[Math.round(o.x-P().x)+','+Math.round(o.y-P().y),o.powod]));
 out.powody=powody;out.celJestB=r.cel?.e===B;
 if(!out.celJestB)throw Error('target should be the nearest clear enemy B');
 if(powody['40,-30']!=='sciana')throw Error('A should be blocked by the wall: '+JSON.stringify(powody));
 if(powody['150,0']!=='zasieg')throw Error('C should be too far');
 if(powody['10,40']!=='bok')throw Error('D should be off to the side');
 // moving target: the mark follows it
 B.x=P().x+60;B.y=P().y-4;r=s.analizaCelu(kier,'luk',false,60);if(!(r.cel?.e===B&&Math.abs(r.cel.x-B.x)<1e-6))throw Error('mark does not follow the moving target');
 B.x=P().x+range+30;r=s.analizaCelu(kier,'luk',false,60);if(r.cel)throw Error('target beyond range still selected');
 B.x=P().x+30;B.y=P().y+10;
 // 180 deg (ATTACK without aim) takes the side one too
 r=s.analizaCelu(kier,'luk',false,180);if(r.cel?.e!==D&&r.cel?.e!==B)throw Error('auto cone');
 // a training dummy (no creature) is a target as well
 reset();s.training.targetsOf=()=>[{x:P().x+40,y:P().y+7*0.67}];r=s.analizaCelu(kier,'luk',false,60);
 if(!(r.cel&&!r.cel.e))throw Error('dummy not targeted');
 // another creature standing on the line takes the arrow
 const stub=spawn(30,2);r=s.analizaCelu(kier,'luk',false,60);if(r.cel?.e!==stub)throw Error('interceptor must be the target');
 reset();s.training.targetsOf=()=>[];
 // no target, only unavailable ones -> a reason toast
 const Cf=spawn(150,0);s.celToast=0;s.lastShot=-1e9;
 s.fireShot({id:'luk_rekruta',miejsce:'bron',rodzaj:'luk',moc:2},kier,false,s.time.now,false,true,60);
 if(!(s.celToast>0))throw Error('no reason shown when the target is too far');
 for(const q of s.shots)q.sprite.destroy();s.shots=[];reset();
 // picture: a ring on B, crossed rings on A (wall), C (far), D (side)
 const A2=spawn(40,-30),B2=spawn(30,10),C2=spawn(150,0),D2=spawn(10,40);
 s.player.face(1,0);s.updateRanged(s.time.now,false);out.narysowano=!!s.celCache&&s.celCache.wynik.cel?.e===B2&&s.celCache.wynik.odrzucone.length;out.polecen=s.aimLine.commandBuffer?.length;out.aimDepth=s.aimLine.depth;out.vis=s.aimLine.visible;
 // a shot into the wall prints "przeszkoda"
 s.fireShot({id:'luk_rekruta',miejsce:'bron',rodzaj:'luk',moc:2},{x:0.7,y:-0.7},false,s.time.now,false,false);for(let i=0;i<40;i++)s.updateShots(.02);
 s.cameras.main.centerOn(P().x+30,P().y);
 s.city.buildingAt=build;
 return out;});
 await page.waitForTimeout(400);
 await page.screenshot({path:`work/celowanie/${mobile?'phone':'desktop'}.png`});assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'phone':'desktop',JSON.stringify(wynik));await context.close();
}}finally{await browser.close();await server.httpServer.close();}
