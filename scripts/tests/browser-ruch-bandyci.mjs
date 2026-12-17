// Built game, isolated account and map. All server writes stay inside Playwright fixtures.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 4187, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
await mkdir('work/teren', { recursive: true });
const ring = [0, 0, 6000, 0, 0, 6000, -6000, 0];
const map = { unitsPerM: 1.92, w: 6000, h: 6000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 },
  boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 3000, 6000, 0], 'Test']], buildings: [], pois: [], towns: [['Lublin', 3000, 3000]] };
try {
  for (const [name, width, height, mobile] of [['desktop',800,480,false]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', reducedMotion: 'reduce' });
    // Avoid fullscreen changes caused by the emulated phone's first touch.
    await context.addInitScript(() => { localStorage.setItem('exp-wyglad-pokazany:jam', '1'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture')); });
    await context.route('**/*', r => r.request().url().startsWith('http://127.0.0.1:4187/') ? r.continue() : r.abort());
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
    await page.goto('http://127.0.0.1:4187/?lang=pl&wysokoscSlonca=40&pora=lato&pogoda=czysto&ostrosc=1&live=1&skrot=0.8&scenki=0&lowiska=0#postac=Jam&kod=ANGELIKA');
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden, null, { timeout: 110000 }).catch(async error => {
      await page.screenshot({ path: `work/teren/${name}-loading-failed.png` });
      console.log(await page.evaluate(() => ({ cover: document.getElementById('loading-map')?.textContent, scenes: window.__game?.scene.scenes.map(s => [s.sys.settings.key, s.sys.settings.status]) })));
      throw error;
    });
    console.log('READY', name);
    await page.evaluate(() => {
      const s = window.scena = window.__game.scene.getScene('game'), p = s.player;
      window.__game.scene.getScene('ui').closeDialog();
      s.scene.resume(); s.witam=false; s.lingerUntil=s.talkReadyAt=0;
      s.game.sound.mute=true;
      p.x+=130; p.y-=15;
      s.cameras.main.centerOn(p.x,p.y);
      s.cameras.main.setZoom(3.2,2.56);
      s.folk.interactionPeople=()=>[]; s.fixed.positions=()=>[];s.training.visibleNpcs=()=>[];
      s.npcs.list.splice(0);s.story.wizardSpot=()=>null;
      s.safeAt={x:p.x-1000,y:p.y}; s.protectUntil=0; s.noHurtUntil=0;
      window.npc=s.npcs.list;
      s.game.loop.stop();
      window.now=s.time.now;
      window.step=()=>s.game.step(now+=50,50);
      window.bandits=[];
      window.hero=s.ludzik3d;
      window.frames=[];
      const pool=s.stworyChibi.p;
      window.pose=()=>{
        const key=hero.image?.texture.key;
        const id=[...pool.gotowe].find(([,v])=>v.klucz===key)?.[0];
        if(!id)return null;
        const [,,str,,phase]=id.split('|'),o=JSON.parse(str);
        return [o.bieg?'run':o.chod?'walk':'still',o.poza?.typ??'-',+phase];
      };
      window.capture=()=>{
        const c=document.createElement('canvas'),src=s.game.canvas;
        c.width=480;c.height=270;
        c.getContext('2d').drawImage(src,(src.width-480)/2,(src.height-270)/2,480,270,0,0,480,270);
        return c.toDataURL().split(',')[1];
      };
    });
    await page.evaluate(record=>window.record=record,!!process.env.RECORD);
    console.log('setup',await page.evaluate(()=>[hero.strojO.bron,hero.maMiecz(),pose(),scena.player.speed,scena.game.canvas.width]));
    await page.waitForTimeout(3000);
    await page.keyboard.down('ArrowRight');
    for(let i=0;i<132;i++){
      if(i===41){await page.keyboard.up('ArrowRight');await page.keyboard.down('ArrowLeft');}
      if(i===65)await page.keyboard.press('Shift');
      if(i===75)await page.keyboard.up('ArrowLeft');
      const data=await page.evaluate(i=>{
        const s=scena,p=s.player;
        if(i===0){const move=s.ruch.krok.bind(s.ruch);s.ruch.krok=(...args)=>{move(...args);if(window.walk)p.vel.scale(.55)};}
        window.walk=i<25;
        if([8,20,33,45,56].includes(i))s.animateMelee(i<41?0:Math.PI,false);
        if(i===80){
          for(let j=0;j<3;j++){
            const e=s.spawnEnemy(p.x+23+j*20,p.y+11*(j-1),undefined,'bandyta',true);
            e.ambient=true;bandits.push(e);
          }
        }
        if(i===96)npc.push({id:'friend',x:p.x-15,y:p.y,name:'Ewa',female:true,difficulty:1});
        step();
        const f=[i,hero.idzie,hero.biegnie,hero.cios?.miecz??'-',pose(),p.unikDo>now,bandits.map(e=>[e.ostrzezenie?.visible,e.chasing,Math.round(e.x-p.x),!!e.modelAttack]),p.hp];
        frames.push(f);
        return [f,window.record?capture():null];
      },i);
      if(i%10===0||i===81||i===95||i===96)console.log(JSON.stringify(data[0]));
      if(data[1])await writeFile('work/teren/f'+String(i).padStart(3,'0')+'.png',Buffer.from(data[1],'base64'));
      await page.waitForTimeout(80);
    }
    const log=await page.evaluate(()=>frames);
    await writeFile('work/teren/frames.json',JSON.stringify(log));
    const attack=log.filter(f=>f[1]&&f[3]!=='-'&&!f[5]);
    console.log('moving attack, stationary frames, blade frames',attack.length,attack.filter(f=>f[4]?.[0]==='still').length,attack.filter(f=>f[4]?.[1]==='ostrze').length);
    assert(attack.length>=30);
    for(const gait of ['walk','run']){
      const phases=new Set(attack.filter(f=>f[4]?.[0]===gait).map(f=>f[4][2]));
      assert.equal(phases.size,4, gait+' uses the entire stride');
    }
    assert(log.slice(96).every(f=>f[7]===log[95][7]), 'no damage near friend');
    assert(attack.every(f=>f[4]), 'visible pose during motion');
    assert.equal(attack.filter(f=>f[4]?.[0]==='still').length,0);
    assert(log.at(-1)[6][0][2]>log[95][6][0][2],'a bandit inside moves away');
    assert(log[81][6].every(e=>e[0]&&!e[3]));
    assert(log.slice(81,96).some(f=>f[6].some(e=>e[1])));
    assert(log.slice(96).every(f=>f[6].every(e=>!e[1]&&!e[3])));
    assert(log.some(f=>f[5]));
    assert(log[80][6].every(e=>e[0]&&!e[1]&&!e[3]));
    assert(attack.some(f=>f[4][1]==='ostrze'&&f[4][0]==='walk'));
    assert(attack.some(f=>f[4][1]==='ostrze'&&f[4][0]==='run'));
    assert(log[79][1]===false && log[79][4][0]==='still');
    const checks=await page.evaluate(()=>{
      const s=scena,p=s.player;
      const result={};
      const g=s.streets;
      const at=npc[0];
      g.placeGang('test',at.x,at.y,'test');
      const group=g.grupy.find(q=>q.id==='test');
      group.spots=[{x:at.x,y:at.y,kind:'bandyta'},{x:at.x+100,y:at.y,kind:'bandyta'}];
      group.alive=new Set([0,1]); group.boss='out'; g.next=0;
      g.update(p.x,p.y,now);
      result.spawn=[...group.members.keys()];
      result.night=s.spotkania.h.bezpieczne(at.x,at.y);
      result.radius=[s.przyNpc(at.x+17*1.92,at.y),s.przyNpc(at.x+19*1.92,at.y)];
      result.dodge=[p.kolejnyUnik-p.unikStart,p.odpornyDo-p.unikStart];
      const weapons=[['miecz_dwureczny',{oburacz:'ukos'}],['mlot_dwureczny',{oburacz:'ziemia'}],
        ['topor_dwureczny',{oburacz:'wymach'}],['kamien_na_sznurku',{oburacz:'petla'}],
        ['luk_rekruta',{strzal:'luk',luk:true}],['kostur_krysztalowy',{strzal:'magia'}]];
      result.weapons=weapons.map(([id,opts])=>{
        __gear.equip.bron=id; s.applySkill();hero.atakuj(0,undefined,0,opts);
        const a=hero.cios, type=a.oburacz??a.rodzaj;
        for(const t of [0,.25,.5,.75,.99])hero.pozaCiosu({...a,p:t});
        return type;
      });
      return result;
    });
    console.log(checks);
    assert.deepEqual(checks.spawn,[1]);
    assert.deepEqual(checks.radius,[true,false]);
    assert.deepEqual(checks.dodge,[1500,100]);
    assert.equal(checks.night,true);
    assert.deepEqual(checks.weapons,['ukos','ziemia','wymach','petla','luk','magia']);
    // Continue running past recovery, including a change to the separate two-handed animation.
    await page.keyboard.down('ArrowLeft');
    for (const id of ['zelazny','miecz_dwureczny']) {
      await page.evaluate(id=>{ __gear.equip.bron=id; scena.applySkill(); step(); step(); },id);
      await page.waitForTimeout(1400);
      const samples=[];
      for(let j=0;j<20;j++){
        samples.push(await page.evaluate(({id,j})=>{
          if(j===0) hero.atakuj(Math.PI,undefined,0,id==='zelazny'?{}:{oburacz:'ukos'});
          step();
          return [!!hero.cios,hero.idzie,pose()];
        },{id,j}));
        await page.waitForTimeout(120);
      }
      console.log(id, 'swing and recovery', JSON.stringify(samples));
      assert(samples.some(f=>f[0]&&f[2]?.[1]==='ostrze'));
      assert(samples.slice(-4).every(f=>!f[0]));
      assert(samples.every(f=>f[1] && f[2] && f[2][0]!=='still'));
    }
    await page.keyboard.up('ArrowLeft');
    assert.deepEqual(errors,[]);
    await context.close();
  }
} finally { await browser.close(); await server.close(); }
