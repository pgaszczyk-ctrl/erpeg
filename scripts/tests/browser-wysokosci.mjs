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
          // An unloaded neighbour must not show through the mesh on the first frame.
          const grid=k.relief, view=c.worldView;
          let exposed=0;
          if(grid.active)for(let j=0;j<grid.h;j++)for(let i=0;i<grid.w;i++){
            const gx=grid.x0+i*grid.step,gy=grid.y0+j*grid.step,n=j*grid.w+i;
            const tx=gx+grid.dx[n],ty=gy+grid.dy[n];
            if((gx<=view.x && tx>view.x) || (gx>=view.right && tx<view.right) ||
               (gy<=view.y && ty>view.y) || (gy>=view.bottom && ty<view.bottom))exposed++;
          }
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
          resolve({ exposed, combat, focus, uphillScale, aligned, q: k.quarter, houses: houses.length, wrong, trees, sideways, error,
            rise: t.heightAt(x+80,y)-t.heightAt(x,y), uphill: t.speedFactor(x,y,1,0),
            relief: [...m.chunks.values()].some(z => z.img.visible && z.dane?.reliefReady) });
        });
      }));
      console.log(viewport.width, JSON.stringify(frame));
      assert.equal(frame.q, turn);
      assert.equal(frame.exposed,0);
      assert.ok(frame.aligned && frame.combat && frame.focus);
      assert.ok(mobile ? frame.uphillScale===1 : frame.uphillScale>1.03);
      assert.equal(frame.wrong, 0);
      assert.equal(frame.sideways, 0);
      assert.ok(frame.trees > 0 && frame.relief && frame.rise > 6 && frame.uphill < 1 && frame.error < .1);
      count += frame.houses;
      await page.screenshot({path: out + '/' + viewport.width + '-' + turn + '.png'});
    }
    // Walk the elevation reference up the Rury bank. No change of scale
    // or position is allowed below it, even while the reference is moving.
    const valley=await page.evaluate(()=>{
      const s=window.__game.scene.getScene('game'),{x,y}=s.player;
      const camera=s.kameraTerenu,grid=camera.relief;
      let displaced=0, below=0, peakFog=0;
      for(let q=0;q<4;q++)for(let dx=0;dx<=96;dx+=4){
        grid.update(q,x+dx,y);
        const point=grid.delta(x,y);
        peakFog=Math.max(peakFog,point.fog);
        if(point.x!==0 || point.y!==0 || point.scale!==1)displaced++;
        if(!grid.active)continue;
        for(let i=0;i<grid.w*grid.h;i++){
          if(grid.rise[i]>0)continue;
          below++;
          if(grid.dx[i]!==0 || grid.dy[i]!==0 || grid.scale[i]!==1)displaced++;
        }
      }
      grid.update(camera.quarter,x,y);
      return {below,displaced,peakFog};
    });
    console.log('valley',viewport.width,valley);
    assert.equal(valley.displaced,0);
    assert.ok(mobile ? valley.peakFog===0 : valley.below>0 && valley.peakFog>30 && valley.peakFog<=115);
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
    assert.ok(count > 0);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
