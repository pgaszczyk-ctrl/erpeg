// Built game, isolated account and map. All server writes stay inside Playwright fixtures.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 4186, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
await mkdir('work/teren', { recursive: true });
const ring = [0, 0, 6000, 0, 0, 6000, -6000, 0];
const map = { unitsPerM: 1.92, w: 6000, h: 6000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 },
  boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 3000, 6000, 0], 'Test']], buildings: [], pois: [], towns: [['Lublin', 3000, 3000]] };
try {
  for (const [name, width, height, mobile] of [['desktop',1280,720,false],['phone',390,844,true]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', reducedMotion: 'reduce' });
    // Avoid fullscreen changes caused by the emulated phone's first touch.
    await context.addInitScript(() => { localStorage.setItem('exp-wyglad-pokazany:jam', '1'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture')); });
    await context.route('**/*', r => r.request().url().startsWith('http://127.0.0.1:4186/') ? r.continue() : r.abort());
    await context.route('**/map/lublin.json', r => r.fulfill({ json: map }));
    await context.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    await context.route('**/*.supabase.co/**', r => {
      const fn = new URL(r.request().url()).pathname.split('/').pop();
      let body = true;
      if (fn === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000,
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
    await page.goto('http://127.0.0.1:4186/?lang=pl&pogoda=czysto&ostrosc=1&live=1&skrot=0.8&scenki=0&lowiska=0#postac=Jam&kod=ANGELIKA');
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden, null, { timeout: 120000 }).catch(async error => {
      await page.screenshot({ path: `work/teren/${name}-loading-failed.png` });
      console.log(await page.evaluate(() => ({ cover: document.getElementById('loading-map')?.textContent, scenes: window.__game?.scene.scenes.map(s => [s.sys.settings.key, s.sys.settings.status]) })));
      throw error;
    });
    console.log('READY', name);
    await page.evaluate(() => {
      const s = window.scena = window.__game.scene.getScene('game'), p = s.player;
      window.__game.scene.getScene('ui').closeDialog();
      s.scene.resume(); s.witam=false; s.lingerUntil=s.talkReadyAt=0;
      s.streets.update=()=>{}; s.folk.update=()=>{}; s.folk.interactionPeople=()=>[];
      s.fixed.interactionPeople=()=>[]; s.training.visibleNpcs=()=>[]; s.story.wizardSpot=()=>null;
      s.prolog=s.nabor=s.elzet=undefined; s.npcs.list.splice(0); s.city.places=[]; s.city.tablice=[];
      s.stalls=[]; s.wozy=[]; s.lochy.lista.splice(0);
      window.actors=[]; s.etapy.interactionTargets=()=>window.actors;
      s.kamieniePolne.blisko=()=>[];
      const k=s.mapView.korony;
      window.tree={t:{x:(p.x+12)*2,y:p.y*2,g:'jablon',o:'sad'},a:{ky:40}};
      k.blisko=()=>[window.tree]; k.sezon=()=>false;
      s.orchards.plant(p.x-14,p.y,'jablko',2); s.orchards.update(p.x,p.y,s.time.now);
      window.drops=[]; const drop=s.dropFruit.bind(s);
      s.dropFruit=(...args)=>{window.drops.push(args[2]);return drop(...args)};
      window.state=()=>{
        s.updateInteractionTarget();
        return [s.interactionSelection.id,s.interactionLabel.visible,document.querySelector('.hs-akcja').disabled,s.celeDrzew().map(t=>t.label)];
      };
    });
    console.log('initial', await page.evaluate(()=>[state(),scena.interactionBlocked(),scena.player.x,scena.player.y]));
    assert.deepEqual(await page.evaluate(()=>state()),[null,false,true,[]]);
    assert.equal(await page.evaluate(()=>{
      const s=scena,c=s.cameras.main;
      const x=(tree.t.x/2-c.worldView.x)*c.zoomX,y=(tree.t.y/2-3-c.worldView.y)*c.zoomY;
      return s.worldTargetAt(x,y)===null;
    }),true);
    assert.deepEqual(await page.evaluate(()=>{
      const k=scena.mapView.korony;k.sezon=()=>true;
      return state()[3];
    }),['Zbierz jabłka','Zbierz jabłka']);
    assert.deepEqual(await page.evaluate(()=>{
      const s=scena,k=s.mapView.korony;
      s.orchards.near(s.player.x,s.player.y,26)[0].left=0;
      k.owoce=()=>0;
      return state();
    }),[null,false,true,[]]);
    const act=async()=>mobile? page.locator('.hs-akcja').tap():page.keyboard.press('e');
    assert.deepEqual(await page.evaluate(()=>{tree.t.o=null;tree.t.c=true;return state()[3]}),['Zbierz chrust']);
    await act();
    await page.waitForFunction(()=>drops.includes('chrust'),null,{timeout:14000});
    assert.deepEqual(await page.evaluate(()=>state()),[null,false,true,[]]);
    assert.deepEqual(await page.evaluate(()=>{__gear.bag.push({item:'siekiera'});__gear.wear.siekiera=999;return state()}),[null,false,true,[]]);
    assert.deepEqual(await page.evaluate(()=>{__gear.wear.siekiera=0;return state()[3]}),['Ścinaj']);
    await page.evaluate(()=>{const s=scena;s.mapView.korony.trzes=()=>{};s.mapView.korony.zetnij=()=>{s.mapView.korony.blisko=()=>[]};});
    await act();
    await page.waitForFunction(()=>drops.includes('drewno'),null,{timeout:20000});
    assert.deepEqual(await page.evaluate(()=>drops),['chrust','drewno']);
    await page.waitForFunction(()=>{
      const s=scena;
      for(const q of [...s.pickups])if(['fruit:drewno','fruit:chrust'].includes(q.getData('kind')))s.collect(q);
      const n=id=>__gear.bag.reduce((sum,b)=>sum+(b.counts?.[id]??0),0);
      return n('chrust')===6 && n('drewno')===5;
    },null,{timeout:10000});
    await context.close();
    assert.deepEqual(errors,[]);
    console.log('OK',name);
  }
} finally { await browser.close(); await server.close(); }
