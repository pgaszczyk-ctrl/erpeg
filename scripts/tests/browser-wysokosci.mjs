// After VITE_TEST=1 npm run build. Exercise the real map without an account or external RPCs.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await preview({ preview: { host: '127.0.0.1', port: 4196, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const base = 'http://127.0.0.1:4196', out = 'work/wysokosci';
await mkdir(out, { recursive: true });
try {
  for (const viewport of [{ width: 1200, height: 800 }, { width: 390, height: 844 }]) {
    const mobile = viewport.width < 600;
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-12T10:00:00Z'));
    await page.route('**/*', r => new URL(r.request().url()).origin === base ? r.continue() : r.fulfill({ status: 404 }));
    // Reproduce the phone's reduced-effects mode. Static terrain is independent of parallax.
    if(mobile)await page.addInitScript(()=>localStorage.setItem('exp-efekt-gor','0'));
    await page.goto(base + '/?makieta=rury&pogoda=czysto&lang=pl&ostrosc=1&snieg='+(mobile?35:0));
    await page.waitForFunction(snow => {
      const s = window.__game?.scene.getScene('game');
      return s?.player && s.firstViewReady() && s.kameraTerenu?.relief?.active===!snow &&
        (!snow || s.mapView.sniegW(s.player.x,s.player.y)>.9) && document.querySelector('.hud-rotate');
    }, mobile, { timeout: 90000 });
    await page.evaluate(() => {
      const s=window.__game.scene.getScene('game'), {x,y}=s.player;
      window.testMob=s.spawnEnemy(x+33,y+21,undefined,'glut');
      const mob=window.testMob;
      mob.brain=()=>{};
      mob.huntStars=2;
      mob.walkaDo=s.time.now+60000;
    });
    await page.waitForFunction(()=>window.testMob?.podpis?.visible);
    // Step on a snow-covered grass cell even with a locally clear forecast.
    if(mobile){
      const snow=await page.evaluate(()=>{
        const s=window.__game.scene.getScene('game'),{x,y}=s.player;
        const sl=s.slady, q=s.kameraTerenu.quarter;
        sl.krok(x,y,1,0,'trawa',s.mapView.sniegW(x,y),q);
        return sl.odciski.at(-1)?.kolor===0x7d93ab && !sl.zdzbla.length && !s.trawaPrzod?.img.visible;
      });
      assert.ok(snow);
    }
    let count = 0;
    for (let turn = 0; turn < 4; turn++) {
      const frame = await page.evaluate(() => new Promise(resolve => {
        const s = window.__game.scene.getScene('game'), m = s.mapView, k = s.kameraTerenu;
        const c = s.cameras.main, renderer = s.game.renderer;
        const old = k.quarter, oldTextures = new Set([...m.wysokie.wszystkie.values()].map(w => w.tex).filter(Boolean));
        let trees = 0, sideways = 0;
        // Observe rotation during the draw. Phaser restores original angles afterwards.
        const inspect = (scene, cam) => {
          if (scene !== s || cam !== c || k.quarter === old || trees) return;
          for (const { im } of m.korony.wszystkie) {
            if (!im.visible || !im.texture.key.startsWith('drz09-pien-')) continue;
            trees++;
            if (Math.cos(im.rotation + cam.rotation) < .9999) sideways++;
          }
        };
        renderer.on('render', inspect);
        // Trigger the actual combat code before turning, while both bubbles are alive.
        const enemy=window.testMob;
        enemy.hp=100;
        s.missText(enemy.x,enemy.y);
        enemy.hit(s.player,s.time.now,12,{krytyk:true});
        const bubbles=s.children.list.filter(o=>o.data && o.getData('dymek')).slice(-2);
        document.querySelector('.hud-rotate').click();
        s.events.once('render', () => {
          renderer.off('render', inspect);
          const houses = [...m.wysokie.wszystkie.values()].filter(w => w.im?.visible);
          const wrong = houses.filter(w => w.b.widok !== k.quarter || oldTextures.has(w.tex)).length;
          const {x,y} = s.player, t = s.city.terrain;
          let error = 0;
          for (let i = 1; i < 30; i++) {
            const u = i * 321 % innerWidth, v = i * 87 % innerHeight;
            const p = k.screenToWorld(u,v), a = k.worldToScreen(p.x,p.y);
            error = Math.max(error, Math.hypot(u-a.x,v-a.y));
          }
          // Map distances are unchanged by relief even at opposite edges.
          const left=k.worldToScreen(x-120,y), right=k.worldToScreen(x+120,y);
          const span=Math.hypot(right.x-left.x,right.y-left.y);
          const fixed=Math.abs(span-c.zoom*240)<.001;
          const mob=window.testMob, label=mob.podpis;
          const aligned=label.visible && Math.cos(c.rotation+label.rotation)>.9999 &&
            Math.hypot(label.x-mob.x,label.y-mob.y)<.01 && label.list.includes(mob.pasek) &&
            label.list.includes(mob.napis) && mob.napis.y < -8 && mob.napis.x===0 &&
            mob.napis.text.includes('★★');
          const combat=bubbles.length===2 && bubbles.some(b=>b.name.startsWith('comic-miss')) &&
            bubbles.some(b=>b.name.startsWith('comic-hit')) &&
            bubbles.every(b=>b.active && Math.cos(c.rotation+b.rotation)>.9999 && b.first.y<0);
          const d=k.relief.delta(x,y);
          const focus=Math.hypot(d.x,d.y)<.001 && Math.abs(d.scale-1)<.001;
          const uphillScale=k.relief.delta(x+80,y).scale;
          resolve({ fixed, combat, focus, uphillScale, aligned, q: k.quarter, houses: houses.length, wrong, trees, sideways, error,
            rise: t.heightAt(x+80,y)-t.heightAt(x,y), uphill: t.speedFactor(x,y,1,0),
            relief: [...m.chunks.values()].some(z => z.img.visible && z.dane?.reliefReady) });
        });
      }));
      console.log(viewport.width, JSON.stringify(frame));
      assert.equal(frame.q, turn);
      assert.ok(frame.fixed);
      assert.ok(frame.aligned && frame.combat && frame.focus);
      assert.ok(mobile ? frame.uphillScale===1 : frame.uphillScale>1.03);
      assert.equal(frame.wrong, 0);
      assert.equal(frame.sideways, 0);
      assert.ok(frame.trees > 0 && frame.relief && frame.rise > 6 && frame.uphill < 1 && frame.error < .1);
      count += frame.houses;
      await page.screenshot({path: out + '/' + viewport.width + '-' + turn + '.png'});
    }
    // The same locations must keep the same apparent size on both legs.
    const valley=await page.evaluate(()=>{
      const s=window.__game.scene.getScene('game'),{x,y}=s.player;
      const camera=s.kameraTerenu,grid=camera.relief;
      let displaced=0, peakFog=0, min=1, max=1;
      const legs=[];
      for(let i=0;i<=40;i++){
        const dx=80-Math.abs(20-i)*4;
        grid.update(x+dx,y);
        const point={...grid.delta(x,y)}, top={...grid.delta(x+80,y)}, focus=grid.delta(x+dx,y);
        peakFog=Math.max(peakFog,point.fog);
        min=Math.min(min,point.scale);
        max=Math.max(max,top.scale);
        if(point.x || point.y || top.x || top.y || focus.fog || focus.scale!==1)displaced++;
        legs.push([point.scale,point.fog,top.scale,top.fog]);
      }
      grid.update(x,y);
      return {displaced,peakFog,min,max,shader:grid.shader,legs};
    });
    console.log('valley',viewport.width,valley.min,valley.max,valley.peakFog);
    assert.ok(valley.shader);
    assert.deepEqual(valley.legs,[...valley.legs].reverse());
    assert.equal(valley.displaced,0);
    assert.ok(mobile ? valley.peakFog===0 && valley.min===1 && valley.max===1 :
      valley.min<.90 && valley.min>=.81999 && valley.max>1.10 && valley.max<=1.18001 &&
      valley.peakFog>30 && valley.peakFog<=122);
    if(!mobile){
      // Check the actual WebGL output too. A nonzero vertex tint can be
      // ignored by the GPU. Keep sight fog out of this comparison.
      const pixels=await page.evaluate(async()=>{
        const s=window.__game.scene.getScene('game'),{x,y}=s.player,k=s.kameraTerenu;
        s.player.setPosition(x+90,y);
        s.cameras.main.stopFollow().centerOn(x+90,y);
        s.fogView.setVisible(false);
        const frame=()=>new Promise(done=>requestAnimationFrame(done));
        for(let i=0;i<20;i++)await frame();
        async function sample(enabled){
          k.relief.preview=enabled;
          await frame();await frame();
          const point=k.worldToScreen(x,y);
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=64;
          const ctx=canvas.getContext('2d');
          const snap=await new Promise(resolve=>s.game.renderer.snapshotArea(
            Math.round(point.x)-32,Math.round(point.y)-32,64,64,resolve));
          ctx.drawImage(snap,0,0);
          const data=ctx.getImageData(0,0,64,64).data;
          let total=0;
          for(let i=0;i<data.length;i+=4)total+=data[i]+data[i+1]+data[i+2];
          return total/(64*64*3);
        }
        return {plain:await sample(false),mist:await sample(true)};
      });
      console.log('valley pixels',pixels);
      assert.ok(pixels.mist>pixels.plain+6);
    }
    // Exercise the real replacement artwork, not the invisible cropped HD sprite.
    await page.evaluate(mobile=>{
      const s=window.__game.scene.getScene('game'),{x,y}=s.player;
      s.kameraTerenu.relief.preview=true;
      const npc={id:'depth-test',x:x+(mobile?80:-90),y,female:true,name:'Ania',greeting:'',difficulty:1};
      s.npcs.list.push(npc);
      s.npcs.update(x,y,()=>true,()=>true);
      s.npcs.list.pop();
      window.actor=npc.sprite;
    },mobile);
    await page.waitForFunction(()=>{
      const s=window.__game.scene.getScene('game');
      return s.ludzieChibi?.sloty.get(window.actor)?.img.visible;
    });
    const depth=await page.evaluate(()=>new Promise(resolve=>{
      const s=window.__game.scene.getScene('game'),r=s.game.renderer,c=s.cameras.main;
      const o=s.ludzieChibi.sloty.get(window.actor).img,base=o.scaleX;
      const inspect=(scene,cam)=>{
        if(scene!==s || cam!==c)return;
        r.off('render',inspect);
        const ratio=o.scaleX/base,blur=o.tint2TopLeft&255,active=o.tintMode===4;
        s.events.once('render',()=>resolve({ratio,blur,active,restored:o.scaleX===base&&!o.isTinted}));
      };
      r.on('render',inspect);
    }));
    console.log('visible NPC',viewport.width,depth);
    assert.ok(depth.restored && depth.active && depth.blur>0);
    assert.ok(mobile ? depth.ratio>1.05 : depth.ratio<.95);
    await page.screenshot({path:out+'/'+viewport.width+'-depth.png'});
    // Inspect the same houses as the Rury comparison. A taller wall may
    // change the roof edge only, including after each quarter turn.
    await page.evaluate(mobile=>{
      const s=window.__game.scene.getScene('game'), c=s.cameras.main;
      const x=s.player.x-(mobile?0:90),y=s.player.y;
      s.player.setPosition(x,y);
      c.stopFollow().setZoom(mobile?1.4:2.85).centerOn(x+96,y-42);
      s.kameraTerenu.relief.preview=true;
      window.houses=()=>[...s.mapView.wysokie.wszystkie.values()].filter(w=>w.im?.visible && w.projection);
    },mobile);
    for(let turn=0;turn<4;turn++){
      await page.evaluate(()=>window.__game.scene.getScene('game').kameraTerenu.turn());
      await page.waitForFunction(q=>{
        const s=window.__game.scene.getScene('game');
        return s.kameraTerenu.quarter===q && window.houses().some(w=>w.projection.lift>0);
      },turn,{timeout:45000});
      const result=await page.evaluate(()=>new Promise(resolve=>{
        const s=window.__game.scene.getScene('game'),c=s.cameras.main,r=s.game.renderer;
        const inspect=(scene,cam)=>{
          if(scene!==s || cam!==c)return;
          r.off('render',inspect);
          const lifted=window.houses().filter(w=>w.projection.lift>0);
          const pinned=lifted.every(w=>{
            const {normal:g,lift}=w.projection,im=w.im,q=s.kameraTerenu.quarter;
            const dx=2*im.x-g.x0,dy=2*im.y-g.y0;
            const dw=im.width-g.obraz.width,dh=im.height-g.obraz.height;
            return w.b.widok===q && im.scaleX===.5 && im.scaleY===.5 &&
              lift<=Math.ceil(w.b.h*.5) && dx===[0,-lift,0,0][q] && dy===[-lift,0,0,0][q] &&
              dw===(q%2?lift:0) && dh===(q%2?0:lift);
          });
          resolve({pinned,n:lifted.length});
        };
        r.on('render',inspect);
      }));
      console.log('wall projection',viewport.width,turn,result);
      assert.ok(result.pinned && result.n);
    }
    await page.evaluate(()=>{window.__game.scene.getScene('game').kameraTerenu.relief.preview=false;});
    await page.waitForFunction(()=>window.houses().length && window.houses().every(w=>
      w.projection.lift===0 && w.x0===w.projection.normal.x0 && w.y0===w.projection.normal.y0 &&
      w.tex.canvas===w.projection.normal.obraz && !w.projection.pending));
    assert.ok(count > 0);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
