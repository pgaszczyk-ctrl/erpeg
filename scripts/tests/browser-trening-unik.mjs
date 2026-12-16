// Built-game combat checks. Map, accounts and all server writes are isolated fixtures.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/celowanie',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4188,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader']});

const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
try{for(const mobile of [false,true]){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',locale:'pl-PL'});
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{const fn=new URL(r.request().url()).pathname.split('/').pop();let json=null;
 if(fn==='login')json={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{coins:0,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'}}}};
 if(['heartbeat','logout','log_error','save_game'].includes(fn))json=true;
 if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))json=[];
 if(fn==='game_settings')json={};if(fn==='server_now')json=new Date().toISOString();return r.fulfill({json});});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>console.error(e.message) || errors.push(e.message));
 await page.goto('http://127.0.0.1:4188/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=1&wysokoscSlonca=-10#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});

 await page.waitForTimeout(4000);
 const setup=await page.evaluate(()=>{
   const s=window.sc=window.__game.scene.getScene('game'), g=window.__gear, p=s.player;
   for (const e of [...s.enemies]) {s.wilki.get(e)?.destroy();e.destroy();}
   s.wilki.clear();s.enemies=[];
   const x=p.x,y=p.y;
   const radii=[];
   for (const id of [undefined,'latarenka_blon','naszyjnik_swietlikow','serce_arkionu','serce_arkionu']) {
     g.equip.talizman=id;
     if(radii.length===4) {g.equip.talizman2='naszyjnik_swietlikow';g.equip.talizman3='latarenka_blon';}
     s.noc.update(s.time.now,s.cameras.main,p,1);
     radii.push(s.noc.lastRadius);
   }
   for (const k of ['talizman','talizman2','talizman3']) delete g.equip[k];
   const sizes=['ruda_zelaza','wegiel','miedz','chrust'].map((f,i)=>{
     s.dropFruit(x+20+i*10,y+16,f);
     const o=s.tweens.getTweens().at(-1).targets[0];
     return Math.max(o.displayWidth,o.displayHeight);
   });
   p.face(1,0);s.freeFeet=()=>true;
   return {radii,sizes,x,icons:['serce_arkionu','naszyjnik_swietlikow'].map(id=>s.textures.exists('item-'+id))};
 });
 console.log('setup',mobile,setup);
 assert.deepEqual(setup.icons,[true,true]);
 assert.deepEqual(setup.sizes,[8,8,8,8]);
 assert.deepEqual(setup.radii,[1,1.25,1.5,2,2.5].map(t=>27.45*t));
 const dodge=async()=>mobile?page.locator('.hs-unik').tap():page.keyboard.press('Shift');
 await dodge();
 await page.waitForFunction(()=>sc.player.kolejnyUnik>0 && !sc.player.unikDo);
 const dash=await page.evaluate(()=>{const p=sc.player; const t=p.kolejnyUnik; document.querySelector(".hs-unik").dispatchEvent(new PointerEvent("pointerdown"));sc.ruchUniku(t-500,false);return {x:p.x,t,cd:t-p.unikStart,guard:p.odpornyDo-p.unikStart,still:p.kolejnyUnik};});
 console.log('dash',setup.x-dash.x,dash.cd);
 assert.ok(Math.abs(setup.x-dash.x-9*1.92)<1e-5);
 assert.ok(Math.abs(dash.cd-1500)<1e-6);
 assert.ok(Math.abs(dash.guard-100)<1e-6);
 assert.equal(dash.still,dash.t);
 await page.evaluate(()=>{
   const p=sc.player; p.kolejnyUnik=0;
   const x=p.x;sc.freeFeet=(u,v)=>u>x-2;
 });
 await dodge();
 await page.waitForFunction(t=>sc.player.kolejnyUnik>t && !sc.player.unikDo,dash.t);
 assert.ok(await page.evaluate(x=>sc.player.x>=x-2 && sc.player.x<x,dash.x));
 await page.evaluate(()=>{
   const s=sc,p=s.player,g=window.__gear,n=s.nabor;
   s.freeFeet=()=>true;
   const at=(x,y)=>({...s.city.toLatLon(x,y),zastepczy:true});
   window.__session.story.nabor={wersja:2,status:'aktywny',etap:'luk_kukla',mapa:s.city.id,miasto:'Lublin',
     miejsca:{plac:at(p.x+32,p.y),posterunek:at(p.x+100,p.y),nabor:at(p.x+150,p.y)},kuklaMiecz:10,kuklaLuk:0,
     tarcza:0,tarczaExtra:0,podejscia:0,nagrody:[],oczekujace:[],pozyczone:[],papiery:[],galezie:[]};
   g.equip.bron='luk_rekruta';g.equip.dystans='kolczan_lowcy';g.ammo.strzaly=10;s.applySkill();p.face(-1,0);
   n.update(s.time.now);
   s.city.buildingAt=()=>undefined;
 });
 await page.waitForFunction(()=>sc.nabor.kukla?.visible);
 await page.waitForTimeout(500);
 const archery=await page.evaluate(()=>{
   const s=sc,k=s.nabor.kukla,p=s.player;
   const dir={x:1,y:0};
   const w={id:'luk_rekruta',rodzaj:'luk',miejsce:'bron',moc:2};
   const prev=Math.random;
   try {
     Math.random=()=>0.99999;
     s.fireShot(w,dir,false,s.time.now,true,true,10,false,true,1);
     const range=s.shots.at(-1)?.range;
     s.updateShots(1);
     return {range,hit:s.nabor.s.kuklaLuk,ammo:window.__gear.ammo.strzaly,free:s.kosztUniku()};
   } finally {Math.random=prev;}
 });
 console.log('archery',archery);
 assert.equal(archery.hit,1);assert.equal(archery.ammo,10);assert.equal(archery.free,0);
 await page.evaluate(()=>{sc.nabor.s.etap='luk_obrona';sc.nabor.startObrona();});
 await page.waitForFunction(()=>sc.nabor.partnerzy.length===2);
 await page.waitForTimeout(600);
 await page.screenshot({path:'work/celowanie/'+(mobile?'portrait':'desktop')+'-obrona.png'});
 const obrona=await page.evaluate(()=>{
   const n=sc.nabor, e=n.partnerzy[0].s;
   const hit=()=>e.hit(sc.player.getCenter(),sc.time.now,1,{rodzaj:'strzala',bohater:true});
   const names=n.partnerzy.map(p=>p.s.nazwaWalki), looks=n.partnerzy.map(p=>[p.s.texture.key,sc.stworyChibi.H(p.s,p.s.getData('chibiStwor'))]);
   hit();const half=e.udzialZycia;hit();
   e.setPosition(sc.player.x,sc.player.y);
   n.krokRundy(sc.time.now);
   return {names,looks,half,alive:e.active,list:sc.enemies.includes(e),next:n.partnerzy.filter(p=>p.s.active).map(p=>p.s.nazwaWalki),tries:n.s.podejscia};
 });
 console.log('obrona',obrona);
 assert.deepEqual(obrona.names,['Tadeusz','Julka']);assert.deepEqual(obrona.next,['Julka','Kamil']);
 assert.ok(!obrona.alive&&!obrona.list&&!obrona.tries&&obrona.half===0.5);
 assert.ok(obrona.looks.every(([key,h])=>key.startsWith('chibi:')&&h===24));
 await page.evaluate(()=>{
   const n=sc.nabor;
   for (let i=1;i<4;i++){
     const e=n.partnerzy[i].s;
     for(let j=0;j<2;j++)e.hit(sc.player.getCenter(),sc.time.now,1,{rodzaj:'strzala',bohater:true});
     n.krokRundy(sc.time.now);
   }
 });
 assert.equal(await page.evaluate(()=>sc.nabor.s.etap),'luk_dokument');
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'portrait':'desktop');
 await context.close();
}}finally{await browser.close();await server.httpServer.close();}
