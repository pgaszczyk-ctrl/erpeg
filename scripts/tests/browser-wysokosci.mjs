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
    await page.goto(base + '/?makieta=rury&pogoda=czysto&lang=pl&ostrosc=1');
    await page.waitForFunction(() => {
      const s = window.__game?.scene.getScene('game');
      return s?.player && s.firstViewReady() && s.kameraTerenu?.relief?.active && document.querySelector('.hud-rotate');
    }, null, { timeout: 90000 });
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
          resolve({ q: k.quarter, houses: houses.length, wrong, trees, sideways, error,
            rise: t.heightAt(x+80,y)-t.heightAt(x,y), uphill: t.speedFactor(x,y,1,0),
            relief: [...m.chunks.values()].some(z => z.img.visible && z.dane?.reliefReady) });
        });
      }));
      console.log(viewport.width, JSON.stringify(frame));
      assert.equal(frame.q, turn);
      assert.equal(frame.wrong, 0);
      assert.equal(frame.sideways, 0);
      assert.ok(frame.trees > 0 && frame.relief && frame.rise > 6 && frame.uphill < 1 && frame.error < .1);
      count += frame.houses;
      await page.screenshot({path: out + '/' + viewport.width + '-' + turn + '.png'});
    }
    assert.ok(count > 0);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
