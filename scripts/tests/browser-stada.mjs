// Built game, real Tatra tiles, isolated save. WORLD_URL can point at a local
// Range proxy for the pinned world archive. TERRAIN_URL can mirror Terrarium.
// Run after VITE_TEST=1 npm run build, with Playwright as in browser-odkrycia.mjs.
import { WORLD_ARCHIVE } from '../../src/map/worldRules.ts';
const archive = process.env.WORLD_URL || 'https://pub-e885d1b5314941a1bc22df18bed8e25d.r2.dev/' + WORLD_ARCHIVE;
const terrain = process.env.TERRAIN_URL || 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const url =
  'http://127.0.0.1:4187/?world=' +
  encodeURIComponent(archive) +
  '&terrain=' +
  encodeURIComponent(terrain) +
  '&lang=pl&wysokoscSlonca=40&pora=lato&pogoda=czysto&ostrosc=1&live=1&skrot=0.8&wiatr=0#postac=Jam&kod=ANGELIKA';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || 'dist' },
  preview: { host: '127.0.0.1', port: 4187, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE,
  args: ['--no-sandbox', ...(process.env.CANVAS ? ['--disable-webgl'] : []), '--enable-unsafe-swiftshader'],
});
const out = 'work/gory';
await mkdir(out, { recursive: true });
try {
  for (const [name, width, height, mobile] of [['desktop', 960, 600, false]]) {
    if (process.env.DEVICE && name !== process.env.DEVICE) continue;
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      locale: 'pl-PL',
      reducedMotion: 'reduce',
    });
    // Avoid fullscreen changes caused by the emulated phone's first touch.
    await context.addInitScript(() => {
      localStorage.setItem('exp-wyglad-pokazany:jam', '1');
      Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture'));
    });
    await context.route('**/*', (r) =>
      r.request().url().startsWith('http://127.0.0.1:4187/') ? r.continue() : r.abort(),
    );

    await context.route('**/map/world.json', (r) => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    for (const pattern of [archive, terrain + '/**'])
      await context.route(pattern, (r) =>
        ['GET', 'OPTIONS', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort(),
      );
    let saved;
    await context.route('**/*.supabase.co/**', (r) => {
      const fn = new URL(r.request().url()).pathname.split('/').pop();
      let body = true;
      if (fn === 'save_game') saved = r.request().postDataJSON().p_save;
      if (fn === 'login')
        body = {
          token: 'fixture',
          player: {
            name: 'Jam',
            idik: 'ANGELIKA',
            start_place: 'Lublin',
            start_x: 9476,
            start_y: 12185,
            map_scale: 1.92,
            exp: 0,
            age: 12,
            dead: false,
            konto: true,
            save: saved ?? {
              tu: { m: 'w:49.2000,20.0000', x: 6162, y: -2995, s: 1.92 },
              coins: 20,
              story: { st: 'koniec', walked: 99 },
              flagi: { samouczek: 1, nabor: 1 },
              equip: { bron: 'zelazny' },
              bag: [{ goods: 'owoce', counts: { jablko: 10 } }],
            },
          },
        };
      if (fn === 'game_settings') body = {};
      if (['game_content', 'school_quizzes', 'game_ports', 'game_stwory', 'kurier_wiesci'].includes(fn)) body = [];
      if (fn === 'server_now') body = new Date().toISOString();
      if (fn === 'ma_stan') body = { enabled: false };
      return r.fulfill({ json: body });
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(name, 'pageerror', e.message);
    });
    console.log('START', name);
    await page.goto(url);
    await page
      .waitForFunction(
        () => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden,
        null,
        {
          timeout: 110000,
        },
      )
      .catch(async (error) => {
        await page.screenshot({ path: `${out}/${name}-loading-failed.png` });
        console.log(
          await page.evaluate(() => ({
            cover: document.getElementById('loading-map')?.textContent,
            scenes: window.__game?.scene.scenes.map((s) => [s.sys.settings.key, s.sys.settings.status]),
          })),
        );
        throw error;
      });
    console.log('READY', name);
    await page.evaluate(() => {
      const s = (window.scena = __game.scene.getScene('game'));
      __game.scene.getScene('ui').closeDialog();
      s.scene.resume();
      s.witam = false;
      s.lingerUntil = s.talkReadyAt = 0;
      s.game.sound.mute = true;
      s.protectUntil = 0;
      history.replaceState(null, '', '?wysokoscSlonca=40&pora=lato&pogoda=czysto');
      s.slonceAt = 0;
      s.mapView.slonceAt = -Infinity;
      s.poraDnia();
    });
    await page.waitForTimeout(3000);
    const wait = (ms) => page.waitForTimeout(ms);
    await page.evaluate(() => {
      const s = scena,
        p = s.player,
        cam = s.cameras.main;
      window.setup = (x, y, z) => {
        p.setPosition(x, y - 5);
        p.vel.set(0, 0);
        p.level = 0;
        cam.setZoom(z, 0.8 * z);
        cam.centerOn(p.x, p.y);
      };
      window.stats = async (n) => {
        const events = scena.game.events,
          dt = [];
        let last;
        await new Promise((resolve) => {
          const tick = () => {
            const t = performance.now();
            if (last) dt.push(t - last);
            last = t;
            if (dt.length === n - 1) {
              events.off('postrender', tick);
              resolve();
            }
          };
          events.on('postrender', tick);
        });
        return dt;
      };
    });
    await page.evaluate(() => setup(4393, -2452, 3.8));
    await wait(3000);
    const samples = [[], []];

    assert.equal(
      await page.evaluate(() => {
        const s = scena,
          h = s.herds,
          group = h.active.get('12,-8'),
          a = group.herd;
        window.group = group;
        window.herd = a;
        // Fill a maximal stress group on the same meadow, only on legal free points.
        for (let i = 0; i < 1000 && a.members.length < 25; i++) {
          const ox = 35 * Math.cos(i * 2.39),
            oy = 35 * Math.sin(i * 2.39);
          if (a.members.some((b) => (b.ox - ox) ** 2 + (b.oy - oy) ** 2 < 72) || !a.ground.free(a.x + ox, a.y + oy))
            continue;
          a.members.push({ ...a.members[0], x: a.x + ox, y: a.y + oy, ox, oy, phase: (i * 1.77) % 7 });
        }
        // Legal test formation, all 25 sheep can run along the slope together.
        const available = [];
        for (let j = -38; j <= 38; j += 10)
          for (let i = -48; i <= 48; i += 10) {
            let ok = true;
            for (let d = -10; d <= 10; d++)
              if (!a.ground.free(a.x + i + d, a.y + j)) {
                ok = false;
                break;
              }
            if (ok) available.push({ x: i, y: j });
          }
        available.sort((a, b) => a.x * a.x + a.y * a.y - b.x * b.x - b.y * b.y);
        if (available.length < 25) throw Error('pasture too small ' + available.length);
        a.members.forEach((v, i) => {
          const u = available[i];
          v.ox = u.x;
          v.oy = u.y;
          v.x = a.x + u.x;
          v.y = a.y + u.y;
        });

        window.real = h.update.bind(h);

        return a.members.length;
      }),
      25,
    );
    for (const on of [false, true, true, false]) {
      const data = await page.evaluate(async (on) => {
        const h = scena.herds;
        for (const g of h.active.values()) for (const img of g.images) img?.setVisible(false);
        let n = 0,
          steps = 0,
          avg = 0,
          frames = [],
          prev;

        setup(herd.x, herd.y + 12, 3.2);
        h.update = on
          ? function (...args) {
              if (n++ % 30 === 0) {
                herd.goal = { x: herd.x + (n % 60 === 1 ? 20 : -20), y: herd.y };
                herd.alarm = 8;
              }
              real(...args);

              avg += herd.members.filter((b) => b.running).length;
              steps += group.images.filter((im) => im?.visible).length;
            }
          : () => {};
        await stats(35);
        const events = scena.game.events;
        const tick = () => {
          const t = performance.now();
          if (prev) frames.push(t - prev);
          prev = t;
        };
        events.on('prestep', tick);
        await stats(230);
        events.off('prestep', tick);
        return { on, n, avg: avg / n, seen: steps / n, frames };
      }, on);
      if (on) {
        assert.equal(data.seen, 25);
        assert.ok(data.avg > 22);
      }
      samples[Number(on)].push(...data.frames);
    }
    await page.evaluate(() => {
      scena.herds.update = real;
    });
    const cd = await context.newCDPSession(page);
    await cd.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const slow = await page.evaluate(async () => {
      const dt = await stats(115);
      const result = (1000 * dt.length) / dt.reduce((a, b) => a + b);
      return {
        result,
        slow: scena.herds.slow,
        legal: herd.members.every((a) => herd.ground.free(a.x, a.y)),
        size: herd.members.length,
      };
    });
    await cd.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    assert.ok(slow.legal && slow.size === 25);
    const p95 = samples.map((a) => a.sort((a, b) => a - b)[Math.floor(0.95 * a.length)]);
    console.log({ p95, delta: p95[1] - p95[0], slow });
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
