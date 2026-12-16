// Built-game combat checks. Map, accounts and all server writes are isolated fixtures.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preview} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
await mkdir('work/celowanie',{recursive:true});
const server=await preview({build:{outDir:process.env.BUILD_DIR||'dist'},preview:{host:'127.0.0.1',port:4190,strictPort:true}});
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
 await context.addInitScript(()=>{
   localStorage.setItem('exp-wyglad-pokazany:jam','1');
   const Original=window.Worker;
   window.awarie={};
   window.Worker=class extends Original{
     constructor(url,opts){
       super(url,opts);
       this.typ=String(url).match(/(chibi|ziemia09)\.worker/)?.[1];
     }
     postMessage(d,...args){
       const typ=this.typ;
       if(typ && (d.nr || d.id) && !window.awarie[typ]){
         window.awarie[typ]=true;
         setTimeout(()=>this.dispatchEvent(new ErrorEvent('error',{cancelable:true})),50);
         return;
       }
       super.postMessage(d,...args);
     }
   };
 });
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>console.error(e.message) || errors.push(e.message));
 await page.goto('http://127.0.0.1:4190/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=1&wysokoscSlonca=48#postac=Jam&kod=ANGELIKA');
 await page.waitForFunction(()=>window.__game?.scene.isActive('game')&&document.getElementById('loading-map')?.hidden!==false,null,{timeout:120000});

 await page.waitForTimeout(4000);
 const click=async selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
 const money=await page.evaluate(()=>{
   window.sc=window.__game.scene.getScene('game');
   return {faults:window.awarie,ready:sc.firstViewReady(),money:document.querySelector('.hud-money').className,hero:sc.ludzik3d.gotowy};
 });
 console.log('loaded',mobile,money);
 assert.ok(money.ready&&money.hero&&money.faults.ziemia09&&money.faults.chibi);
 assert.ok(!money.money.includes('top'));
 await click('.tel-portret');
 await page.waitForSelector('#character .k-bag-head');
 assert.equal(await page.locator('.tel-kolo:visible').count(),0);
 await click('[data-strona=opcje]');
 await page.waitForSelector('[data-skrot=unik]');
 await page.screenshot({path:'work/celowanie/opcje-'+mobile+'.png'});
 const key=k=>page.locator('[data-skrot='+k+']');
 assert.equal(await key('unik').inputValue(),'Shift');
 assert.equal(await key('lecz').inputValue(),'Q');
 await key('unik').selectOption('R');
 assert.equal(await key('obrot').inputValue(),'Shift');
 await click('.k-valve');
 await page.waitForFunction(()=>!document.querySelector('#character')&&window.__game.scene.isActive('game'));
 const tex=await page.evaluate(()=>{
   const s=sc,p=s.player;
   s.freeFeet=()=>true;
   const mob=window.lider=s.spawnEnemy(p.x+28,p.y,'test-safe-spawn','stary_kopacz');
   s.wilki.get(mob)?.destroy();s.wilki.delete(mob);mob.brain=()=>{}; mob.walkaDo=s.time.now+50000; mob.setVisible(true);mob.mimikra=false;
   s.stworyChibi.update(s.enemies,s.time.now);
   s.ostatnioTrafiony=mob;
   s.emitZasoby();
   return [mob.texture.key,document.querySelector('.hs-cel').className, document.querySelector('.hs-cel').textContent];
 });
 console.log('first frame',tex);
 assert.equal(tex[0],'start-stworow');
 assert.ok(tex[1].includes('lider'));

 await page.waitForFunction(()=>lider.texture.key.startsWith('chibi:'),null,{timeout:16000});
 await page.screenshot({path:'work/celowanie/lider-'+mobile+'.png'});
 await page.evaluate(()=>{
   sc.player.face(1,0);sc.noHurtUntil=Infinity;sc.player.kolejnyUnik=0;
   window.anim=[];
   sc.events.on('postupdate',()=>{
     const p=sc.player,a=sc.ludzik3d;
     if(p.unikDo>sc.time.now&&a.image)anim.push({mode:p.unikTyp,angle:a.image.rotation,h:p.y-a.image.y,lines:a.ped?.commandBuffer?.length});
   });
 });
 for(let i=0;i<3;i++){
   await page.evaluate(()=>{sc.player.kolejnyUnik=0;});
   await page.keyboard.press('r');
   await page.waitForFunction(i=>sc.player.unikTyp===i&&!sc.player.unikDo,i,{timeout:10000});
 }
 const anim=await page.evaluate(()=>anim);
 console.log('poses',anim.length, JSON.stringify(anim.slice(-3)));
 assert.ok(anim.some(a=>a.mode===0));
 assert.ok(anim.filter(a=>a.mode===0).every(a=>a.angle===0&&a.h===0),'no sprite spin or vertical lift');
 // Inspect every pose independently of display refresh rate. Its opaque outline must meet the shadow.
 const roll=await page.evaluate(()=>{
   const p=sc.player,a=sc.ludzik3d,now=sc.time.now;
   const frames=[];
   p.unikTyp=0;
   for(let i=0;i<=8;i++){
     p.unikStart=now-(.1+i*.1)*340;p.unikDo=p.unikStart+340;
     a.update(p,0);
     const img=a.image,c=img.texture.getSourceImage(),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     let j=c.width*c.height-1;
     while(j>=0&&data[j*4+3]<128)j--;
     const ground=img.y+(Math.floor(j/c.width)+1-img.displayOriginY)*img.scaleY;
     frames.push({key:img.texture.key,gap:ground-p.y-img.getData('chibiStopa')*img.scaleY});
   }
   p.unikDo=0;p.unikTyp=2;
   return frames;
 });
 console.log('roll',roll);
 assert.ok(roll.every(f=>Math.abs(f.gap)<.01),'grounded throughout roll');
 assert.equal(new Set(roll.map(f=>f.key)).size,8);
 assert.equal(roll[0].key,roll[8].key,'finish crouched');
 assert.ok(anim.some(a=>a.mode===1&&a.h>4));
 assert.ok(anim.some(a=>a.mode===2&&a.lines>15));
 await click('.tel-portret');
 await click('[data-strona=opcje]');
 await click('.k-opcje section:last-child button');
 assert.equal(await key('unik').inputValue(),'Shift');
 await click('.k-opcje section:first-child button:first-of-type');
 await page.waitForFunction(()=>window.__game.scene.getScene('ui').hasDialog);
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);
 console.log('PASS',mobile?'portrait':'desktop');
 await context.close();
}}finally{await browser.close();await server.httpServer.close()}
