// Built game, local Lublin map and isolated account. All server writes stay inside Playwright fixtures.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 4186, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const out='work/nauka';
await mkdir(out,{recursive:true});
try {
  for (const [name, width, height, mobile] of [['telefon',844,390,true],['pion',390,844,true]]) {
    if(process.env.DEVICE && name!==process.env.DEVICE) continue;
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', reducedMotion: 'reduce' });
    // Avoid fullscreen changes caused by the emulated phone's first touch.
    await context.addInitScript(() => { localStorage.setItem('exp-wyglad-pokazany:jam', '1'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture')); });
    await context.route('**/*', r => r.request().url().startsWith('http://127.0.0.1:4186/') ? r.continue() : r.abort());

    await context.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    await context.route('**/*.supabase.co/**', r => {
      const fn = new URL(r.request().url()).pathname.split('/').pop();
      let body = true;
      if (fn === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 9022, start_y: 12320,
        map_scale: 1.92, exp: 400, age: 12, dead: false, konto: true, save: { coins: 90000, diamenty: 99, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 },
          equip: { bron: 'zelazny' }, bag: [{ goods: 'surowce', counts: { luska: 1, wegiel: 1, ruda_zelaza: 4, zloty_pazur: 1, pazur_kopacza: 13 } },
            { goods: 'surowce', counts: { miedz: 183, szczurzy_zab: 8 } }, { goods: 'drewno', counts: { drewno: 4, chrust: 5 } }, { goods: 'owoce', counts: { jablko: 10 } }, { goods: 'warzywa', counts: { marchewka: 5 } }, { item: 'korona' }, { item: 'zelazny' }, { item: 'zelazny' }, { item: 'zelazny_helm' }, { item: 'miecz_rekruta' }] } } };
      if (fn === 'game_settings') body = {};
      if (['game_content', 'school_quizzes', 'game_ports', 'game_stwory', 'kurier_wiesci'].includes(fn)) body = [];
      if (fn === 'server_now') body = new Date().toISOString();
      if (fn === 'ma_stan') body = { enabled: false };
      return r.fulfill({ json: body });
    });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.log(name, 'pageerror', e.message); });
    console.log('START', name);
    await page.goto('http://127.0.0.1:4186/?lang=pl&wysokoscSlonca=40&pora=lato&pogoda=czysto&ostrosc=1&live=1&skrot=0.8&scenki=0&lowiska=0#postac=Jam&kod=ANGELIKA');
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden, null, { timeout: 110000 }).catch(async error => {
      await page.screenshot({ path: `work/nauka/${name}-loading-failed.png` });
      console.log(await page.evaluate(() => ({ cover: document.getElementById('loading-map')?.textContent, scenes: window.__game?.scene.scenes.map(s => [s.sys.settings.key, s.sys.settings.status]) })));
      throw error;
    });
    console.log('READY', name);
    await page.evaluate(() => {
      const s=window.scena=__game.scene.getScene('game');
      __game.scene.getScene('ui').closeDialog();
      s.scene.resume(); s.witam=false; s.lingerUntil=s.talkReadyAt=0;
      s.game.sound.mute=true;
      window.filia=n=>s.city.places.find(p=>p.kind==='library' && p.name.endsWith('nr '+n));
      window.goToBranch=n=>{
        const p=filia(n);
        s.player.setPosition(p.door.x,p.door.y);
        s.cameras.main.setZoom(2.15,1.72);
        s.cameras.main.centerOn(s.player.x,s.player.y);
        s.protectUntil=Infinity;
      };
      goToBranch(24);
    });
    const shot=async label=>page.screenshot({path:out+'/'+name+'-'+label+'.png'});
    await page.waitForTimeout(2700);
    await shot('ulica');

    const boardHit=await page.evaluate(()=>{
      const s=scena, b=s.placeSigns.get('place:'+filia(24).id).board;
      const p=s.kameraTerenu.worldToScreen(b.x,b.y+b.displayHeight/2);
      const target=s.worldTargetAt(p.x,p.y);
      if (target) target.run();
      return !!target;
    });
    assert(boardHit,'the board opens the selected door');
    await page.waitForSelector('#shop .s26-choices');
    await page.waitForTimeout(400);
    await shot('menu');
    const visibleActions=await page.locator('.s26-choices button').evaluateAll(bs=>bs.slice(0,2).every(b=>{
      const r=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
    assert(visibleActions,'talk and learn visible on opening');
    if(name==='pion'){assert.deepEqual(errors,[]);await context.close(); continue;}
    const tabs=page.locator('#shop .s26-tab');
    assert.equal(await tabs.count(),3);
    assert.equal(await page.locator('.s26-stock').count(),0);
    assert(await page.locator('.s26-speaker img').evaluate(i=>i.naturalWidth>0));
    for (const i of [1,2,0]) {
      await tabs.nth(i).click();
      if(i) {
        await page.waitForSelector('#shop .s26-stock');
        assert.equal(await page.locator('.s26-choices').count(),0);
        await shot('tab'+i);
      }
    }
    await page.getByRole('button',{name:'Porozmawiaj'}).click();
    assert.equal(await page.locator('#shop').count(),0);
    await page.evaluate(()=>{__game.scene.getScene('ui').closeDialog();scena.openPlace(filia(24))});
    const learn=page.getByRole('button',{name:/Naucz się magii/});
    assert.equal(await learn.count(),1);
    await learn.click();
    assert(await page.evaluate(()=>__gear.magic));
    assert.equal(await learn.count(),0);
    await page.locator('.s26-close').click();
    await page.waitForTimeout(450);
    await page.evaluate(()=>scena.openPlaceInner(scena.city.places.find(p=>p.isced==='kindergarten'||/Przedszkole/.test(p.name))));
    await page.waitForSelector('#shop .s26-choices');
    await shot('przedszkole');
    assert(!(await page.locator('#shop h2').innerText()).includes('★'));
    await page.getByRole('button',{name:'Rozpocznij naukę'}).click();
    assert.equal(await page.locator('#shop').count(),0);
    await page.evaluate(()=>__game.scene.getScene('ui').closeDialog());
    for(const n of [24,2,15]){
      await page.evaluate(n=>goToBranch(n),n);
      await page.waitForTimeout(1800);
      for(let q=0;q<4;q++){
        await page.waitForFunction(([n,q])=>{
          const s=scena,b=filia(n).building;
          const w=s.mapView.wysokie.wszystkie.get(b.id);
          return s.kameraTerenu?.quarter===q && w?.b.widok===q && w.im && !w.czeka;
        },[n,q],{timeout:30000});
        const result=await page.evaluate(n=>{
          const p=filia(n), s=scena;
          const w=s.mapView.wysokie.wszystkie.get(p.building.id);
          return [w.b.wieze?.length,s.city.isBlocked(p.door.x,p.door.y),s.placeSigns.get('place:'+p.id)?.board.visible];
        },n);
        console.log(n,q,result);
        assert(result[0]>0 && result[0]<=2 && !result[1] && result[2]);
        await shot(n+'-'+q);
        await page.evaluate(()=>scena.kameraTerenu.turn());
      }
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
} finally { await browser.close(); await server.close(); }
