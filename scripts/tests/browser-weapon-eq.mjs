// Actual built game; isolated map/account fixtures. No requests write real player state.
// Like browser-live/lochy, use ostrosc=1: cooldown is active-play time, not wall time;
// software-rendered 2x canvases on shared CI can otherwise time out before 2.5 active seconds.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import { wejdz, zapamietaj } from './wejscie.mjs';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/comic-hud',{recursive:true});
const PORT=Number(process.env.PORT||4173);
const server=await preview({preview:{host:'127.0.0.1',port:PORT,strictPort:true}});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader'],chromiumSandbox:false});
const results=[];
const ring=[0,0,5760,0,0,5760,-5760,0];
const map={unitsPerM:1.92,w:3000,h:3000,bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5},boundary:[ring],areas:[['paved',ring]],lines:[['minor',0,[0,2880,5760,0],'Test road']],buildings:[],pois:[],towns:[['Lublin',2880,2880]]};
try {
for(const [name,width,height,mobile] of [['desktop',1280,800,false],['phone',844,390,true],['upright',390,844,true]].filter(([n])=>!process.env.EKRAN||process.env.EKRAN===n)) {
 const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'pl-PL',reducedMotion:'reduce'});
 const errors=[],saves=[];
 await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
 await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
 await context.route('**/*.supabase.co/**',r=>{
  const fn=new URL(r.request().url()).pathname.split('/').pop();let body=null;
  if(fn==='login')body={token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,save:{wersjaExp:2,coins:124,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron:'zelazny'},skills:{miecz:0,luk:0,magia:0},mikstury:3}}};
  if(fn==='save_game'){saves.push(r.request().postDataJSON());body=true;}
  if(['heartbeat','logout','log_error'].includes(fn))body=true;
  if(['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn))body=[];
  if(fn==='game_settings')body={};if(fn==='server_now')body=new Date().toISOString();return r.fulfill({json:body});
 });
 await zapamietaj(context);
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0`);
 await wejdz(page);
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});
 await page.waitForFunction(()=>document.body.classList.contains('hud-comic-a')&&document.querySelector('.tel-rura.hp'));
 const g=fn=>page.evaluate(fn);
 await g(()=>{const s=window.__game.scene.getScene('game');s.noHurtUntil=Infinity;s.protectUntil=Infinity;window.__session.immortal=true;for(const e of s.enemies)e.destroy();s.enemies=[];});

 await g(()=>{window.__gear.skills.miecz=2000;window.__gear.equip.bron='stalowy_jakosc4';window.__gear.bag=[{item:'zelazny_jakosc0'}];window.__game.scene.getScene('ui').openCharacter('eq');});
 await page.locator('#character .weapon-card').waitFor();
 assert.equal(await page.locator('.weapon-card .weapon-quality i.filled').count(),5);
 assert((await page.locator('.weapon-card').innerText()).includes('14–18'));
 assert((await page.locator('.weapon-card').innerText()).includes('Zamach'));
 const img=page.locator('.weapon-card .c-card-icon img');
 assert(await img.evaluate(e=>e.complete && e.naturalWidth>0));
 assert((await img.boundingBox()).width>=76);
 await page.evaluate(()=>document.fonts.ready);
 assert(await page.locator('.c-card-name').evaluate(e=>getComputedStyle(e).fontFamily.includes('Jersey')));
 assert(await page.locator('.sl-cell > .weapon-quality').evaluateAll(nodes=>nodes.every(e=>{const s=e.parentElement.getBoundingClientRect();return [...e.children].every(i=>{const r=i.getBoundingClientRect();return r.left>=s.left+2&&r.right<=s.right-2&&r.bottom<=s.bottom-2;});})));
 assert((await page.locator('.weapon-card').innerText()).includes('Wymaga krzepy'));
 assert(await page.locator('.c-actions button').last().evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.left>=p.left&&r.right<=p.right&&r.top>=p.top&&r.bottom<=p.bottom;}),'action button fits the card without scrolling');
 await page.screenshot({path:`work/comic-hud/${name}-weapon.png`});
 // Tap a backpack weapon: it has one quality dot and its own base damage range.
 const slot=page.locator('.sl-cell[data-zone="bag"][data-key="0"]');
 await slot.dispatchEvent('pointerdown',{pointerId:1,clientX:1,clientY:1});
 await slot.dispatchEvent('pointerup',{pointerId:1,clientX:1,clientY:1,bubbles:true});
 assert.equal(await page.locator('.weapon-card .weapon-quality i.filled').count(),1);
 assert.match(await page.locator('.weapon-card').innerText(),/Obrażenia\s+\d+–\d+/);
 assert(!/Poziom postaci|Trafienie|Krzepa \d/.test(await page.locator('.weapon-card').innerText()),'one damage number, no arithmetic');
 assert(!(await page.locator('.weapon-card').innerText()).includes('Aktywny atak specjalny'));
 // Locked weapons show the requirement and cannot be equipped even with high character EXP.
 await g(()=>{window.__gear.skills.miecz=0;window.__session.exp=1000000;});
 await slot.dispatchEvent('pointerdown',{pointerId:2,clientX:1,clientY:1});
 await slot.dispatchEvent('pointerup',{pointerId:2,clientX:1,clientY:1,bubbles:true});
 assert((await page.locator('.weapon-card .c-stat.brak').innerText()).includes('Wymaga krzepy'));
 assert(!(await page.locator('.weapon-card').innerText()).includes('Za niski poziom umiejętności'));
 assert.equal(await page.locator('.c-actions button').filter({hasText:/^Załóż$/}).count(),0);
 await page.screenshot({path:`work/comic-hud/${name}-locked.png`});
 // Armour shows its requirement in the same place as weapons: second row, under the main number.
 await g(()=>{window.__gear.bag[0]={item:'kolczuga'};});
 await slot.dispatchEvent('pointerdown',{pointerId:4,clientX:1,clientY:1});
 await slot.dispatchEvent('pointerup',{pointerId:4,clientX:1,clientY:1,bubbles:true});
 const zbroja=await page.locator('.weapon-card .c-stat').allInnerTexts();
 assert(zbroja[0].includes('Pancerz')&&zbroja[1].includes('Wymaga krzepy'),zbroja.join(' | '));
 assert.equal(zbroja.filter(t=>t.includes('Wymaga krzepy')).length,1);
 await page.screenshot({path:`work/comic-hud/${name}-armour.png`});
 await g(()=>{window.__gear.bag[0]={item:'luk_rekruta'};});
 await slot.dispatchEvent('pointerdown',{pointerId:3,clientX:1,clientY:1});
 await slot.dispatchEvent('pointerup',{pointerId:3,clientX:1,clientY:1,bubbles:true});
 assert((await page.locator('.weapon-card .c-card-icon img').getAttribute('src')).endsWith('items_hd/luk_rekruta.png'));
 assert((await page.locator('.weapon-card').innerText()).includes('Wymaga celności'));
 await page.screenshot({path:`work/comic-hud/${name}-bow.png`});
 assert.deepEqual(errors,[]);
 console.log(`PASS ${name}: large weapon card, image, damage, actual active skill, quality and bag selection`);
 await context.close();
}
}finally{await browser.close();await server.httpServer.close();}
