// Run after vite build. Only synthetic saves and a small offline map.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { wejdz, zapamietaj } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = 'work/kufer-obrot';
await mkdir(out, {recursive:true});
import { preview } from 'vite';
const server = await preview({build:{outDir:process.env.DIST || 'dist'},preview:{host:'127.0.0.1',port:Number(process.env.PORT||4173),strictPort:true}});
const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE, args:['--no-sandbox','--enable-unsafe-swiftshader']});
const ring = [0,0,5760,0,0,5760,-5760,0];
const map = { unitsPerM:1.92, w:3000,h:3000, bounds:{minLat:51.2,maxLat:51.3,minLon:22.4,maxLon:22.5}, boundary:[ring],areas:[['paved',ring]],lines:[],buildings:[],pois:[],towns:[['Lublin',2880,2880]] };
try {
  for (const [width,height,bron] of [[1280,800,'miecz_dwureczny'],[844,390,'mlot_dwureczny'],[390,844,'luk_rekruta']]) {
    const mobile = width < 1000;
    const context = await browser.newContext({viewport:{width,height}, isMobile:mobile, hasTouch:mobile, locale:'pl-PL', reducedMotion:'reduce'});
    await context.route('**/*',r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
    await context.route('**/map/lublin.json',r=>r.fulfill({json:map}));
    await context.route('**/map/world.json',r=>r.fulfill({json:{lublin:[],towns:[],edges:[]}}));
    const female = width === 390;
    let savedLook = female ? {guard3d:'k',wyg:{t:3,z:2,f:'dlugie',s:1,w:4}} : undefined;
    await context.route('**/*.supabase.co/**', r=>{
      const fn = new URL(r.request().url()).pathname.split('/').pop();
      let json = null;
      if (fn === 'login') json = {token:'fixture',player:{name:'Jam',idik:'ANGELIKA',start_place:'Lublin',start_x:2880,start_y:2880,map_scale:1.92,exp:400,dead:false,age:12,konto:true,
        save:{look:savedLook,wersjaExp:2,coins:124,story:{st:'koniec',walked:99},flagi:{samouczek:1},equip:{bron}}}};
      if (fn==='save_game_v2') {
        savedLook=r.request().postDataJSON().p_save.look;
        json=true;
      }
      if (['heartbeat','logout','log_error','save_game'].includes(fn)) json=true;
      if (['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn)) json=[];
      if (fn==='game_settings') json={};
      if (fn==='server_now') json=new Date().toISOString();
      return r.fulfill({json});
    });
    await zapamietaj(context);
    const page = await context.newPage(), errors=[];
    page.on('pageerror', e=>{errors.push(e.message);console.error(e.message)});
    const file = out+'/'+width;
    try {
      if (!mobile) await page.addInitScript(() => {
        const send = Worker.prototype.postMessage;
        window.poses = [];
        Worker.prototype.postMessage = function(msg,...args) {
          if (msg?.o?.calyStroj) window.poses.push(msg.o.poza?.typ || (msg.o.oddech ? 'breath' : 'still'));
          return send.call(this,msg,...args);
        };
      });
      await page.goto('http://127.0.0.1:'+(process.env.PORT || 4173)+'/?lang=pl&ostrosc=1&live=1&nabor=0&lowiska=0');
      if (!mobile) {
        const creator=page.getByRole('button',{name:/Nowa postać|Podgląd kreatora/}).first();
        await creator.click({timeout:20000});
        const next=page.locator('.m-portret-akcje [data-akcja=twarz]');
        const label=()=>next.getAttribute('aria-label');
        const choose=p=>page.locator('[data-plec='+p+']').click();
        const last={};
        for (const p of ['k','m']) {
          await choose(p);
          const beard=page.locator('.m-portret-akcje [data-akcja=zarost]');
          assert.equal(await beard.isVisible(),p==='m');
          if (p==='m') {
            const original=await beard.getAttribute('aria-label'), states=new Set();
            for (let i=0;i<3;i++) { await beard.click(); states.add(await beard.getAttribute('aria-label')); }
            assert.equal(states.size,3);
            assert.equal(await beard.getAttribute('aria-label'),original);
            await page.screenshot({path:file+'-male.png'});
          }
          const start=await label(), variants=new Set();
          for (let i=0;i<3;i++) { await next.click(); variants.add(await label()); }
          assert.equal(variants.size,3);
          assert.equal(await label(), start);
          await next.click();
          last[p]=await label();
        }
        await choose('k');
        assert.equal(await label(),last.k);
        await page.screenshot({path:file+'-new.png'});
        await page.reload();
      }
      await wejdz(page);
      await page.waitForFunction(()=>window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden!==false,null,{timeout:60000});
      await page.evaluate(b=>{
        window.__gear.equip.bron=b;
        window.__gear.equip.dystans=null;
        window.__gear.equip.helm='zelazny_helm';
        window.__game.scene.getScene('ui').openCharacter('eq');
      },bron);
      const pic=page.locator('#character button.k-dag-pic'), panel=page.locator('.k-styl');
      const frame=async()=>{
        const c=pic.locator('canvas:not([aria-busy])');
        await c.waitFor({timeout:10000});
        return c.evaluate(el=>el.toDataURL());
      };
      const first=await frame();
      await page.screenshot({path:file+'-start.png'});
      assert.equal(await panel.isVisible(),false);
      assert.equal(await page.locator('.k-styl-toggle').count(),0);
      const rotated=await page.evaluate(()=>document.documentElement.classList.contains('exp-obrot'));
      const cdp=await context.newCDPSession(page);
      const drag=async(dir)=>{
        const b=await pic.boundingBox();
        const coord=t=>({x:b.x+b.width*(.5+(rotated?0:dir*t)),y:b.y+b.height*(.5-(rotated?dir*t:0))});
        const point=coord(0);
        if(mobile){
          const touch=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[coord(t)]});
          await touch('touchStart',0);
          for (const t of [.1,.25,.5,.75]) await touch('touchMove',t);
          await touch('touchEnd',0);
        } else {
          await page.mouse.move(point.x,point.y);
          await page.mouse.down();
          const end=coord(.75);
          await page.mouse.move(end.x,end.y,{steps:10});
          await page.mouse.up();
        }
      };
      const tap=async el=>{
        const toggles = el === pic;
        const open = await panel.isVisible();
        if (mobile) await el.tap(); else await el.click();
        if (toggles) await panel.waitFor({state:open?'hidden':'visible',timeout:3000});
      };
      await drag(1);
      const turned=await frame();
      assert(turned!==first,'different angle after dragging');
      assert.equal(await panel.isVisible(),false);
      await page.screenshot({path:file+'-turn.png'});
      await drag(-1);
      assert((await frame())===first,'return to original angle');
      if (!mobile) {
        const b=await pic.boundingBox();
        await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
        await page.mouse.down();
        await page.mouse.move(b.x+b.width*2.5,b.y+b.height/2,{steps:10});
        await page.mouse.up();
        assert((await frame())===first,'full turn with capture outside the frame');
        assert.equal(await panel.isVisible(),false);
      }
      await tap(pic);
      assert.equal(await panel.locator('button:visible').count(),female?6:7);
      const noHelmet=await frame();
      assert(noHelmet!==first,'helmet hidden during edit');
      const faceButton=panel.locator('.k-wyg-twarz');
      const faces=new Set();
      for (const n of [2,3,1]) {
        await tap(faceButton);
        assert((await faceButton.getAttribute('aria-label')).includes(n+'/3'));
        faces.add(await frame());
      }
      assert.equal(faces.size,3);
      assert.equal(await frame(),noHelmet);
      const beard=panel.locator('.k-wyg-zarost');
      if (female) {
        assert.equal(await beard.count(),0);
        assert.equal(await page.evaluate(()=>window.__session.look.wyg.z),0);
      } else {
        const styles=new Set();
        for (const n of [2,3,1]) {
          await tap(beard);
          assert((await beard.getAttribute('aria-label')).includes(n+'/3'));
          styles.add(await frame());
        }
        assert.equal(styles.size,3);
        assert.equal(await frame(),noHelmet);
        await tap(beard);
        await tap(beard);
        await frame();
      }
      await page.screenshot({path:file+'-edit.png'});
      await drag(1);
      assert((await frame())!==noHelmet);
      assert.equal(await panel.isVisible(),true);
      const hair=panel.locator('.k-wyg-wlosy');
      const label=await hair.getAttribute('aria-label');
      await tap(hair);
      await page.waitForFunction(old=>document.querySelector('.k-wyg-wlosy').getAttribute('aria-label')!==old,label,{timeout:3000});
      await frame();
      await tap(panel.locator('.k-styl-gotowe'));
      await panel.waitFor({state:'hidden',timeout:3000});
      assert.equal(await panel.isVisible(),false);
      assert.equal(await page.evaluate(()=>window.__gear.equip.helm),'zelazny_helm');
      await tap(pic);
      assert(await panel.isVisible());
      await tap(pic);
      assert(!await panel.isVisible());
      if (!mobile) {
        const f=await frame();
        await pic.press('ArrowLeft');
        assert(f!==await frame());
        assert(!(await page.evaluate(()=>window.poses.some(p=>p!=='still'))),'reduced motion');
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(()=>window.poses.includes('breath'),null,{timeout:5000});
        await page.waitForFunction(()=>window.poses.includes('ostrze'),null,{timeout:10000});
        await page.screenshot({path:file+'-swing.png'});
        await pic.press('Enter');
        assert(await panel.isVisible());
        const edit = await frame();
        await page.waitForTimeout(1250);
        assert(edit === await frame(),'steady while styling');
      }
      if (!mobile) {
        await tap(faceButton);
        await frame();
        const selected=await page.evaluate(()=>window.__session.look.wyg);
        assert.equal(selected.t,1);
        assert.equal(selected.z,2);
        await page.getByRole('button',{name:'Zamknij kufer'}).click();
        for (let i=0; i<50 && savedLook?.wyg?.t!==1; i++) await page.waitForTimeout(100);
        assert.deepEqual(savedLook?.wyg,selected);
        await page.reload();
        await wejdz(page);
        await page.waitForFunction(()=>window.__game?.scene.isActive('game'),null,{timeout:60000});
        assert.deepEqual(await page.evaluate(()=>window.__session.look.wyg),selected);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',width,height,bron,'rotated',rotated);
    } catch (e) {
      await page.screenshot({path:file+'-failure.png'});
      throw e;
    } finally { await context.close(); }
  }
} finally { await browser.close(); server.httpServer.close(); }
