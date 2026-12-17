import {archiveFixture,replay} from './browser-f2.mjs';
// Built game, real Nowy Targ tiles, isolated save. WORLD_URL can point at a local
// Range proxy for the pinned world archive. TERRAIN_URL can mirror Terrarium.
// Run after VITE_TEST=1 npm run build, with Playwright as in browser-odkrycia.mjs.
import { WORLD_ARCHIVE } from '../../src/map/worldRules.ts';
const archive = process.env.F2?'http://127.0.0.1:4187/local.pmtiles':process.env.WORLD_URL || 'https://pub-e885d1b5314941a1bc22df18bed8e25d.r2.dev/' + WORLD_ARCHIVE;
const terrain = process.env.TERRAIN_URL || 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const url =
  'http://127.0.0.1:4187/?world=' +
  encodeURIComponent(archive) +
  '&terrain=' +
  encodeURIComponent(terrain) +
  '&lang=pl&wysokoscSlonca=40&pora=zima&pogoda=czysto&ostrosc=1&live=1&skrot=0.8&wiatr=0#postac=Jam&kod=ANGELIKA';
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
const out = 'work/poziomy';
await mkdir(out, { recursive: true });
try {
  for (const [name, width, height, mobile] of [
    ['pion', 390, 844, true],
    ['desktop', 960, 600, false],
  ]) {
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
      window.pilot=(map)=>{
        const c=map.crossings,center=map.fromLatLon(49.46951,20.00361);
        if(!c?.axes)return c;
        const t=map.fromLatLon(49.468285,20.005547);
        return {center,m:c.m,bridge:c.at(1,center.x,center.y),tunnel:c.at(-1,t.x,t.y)};
      };
      localStorage.setItem('exp-wyglad-pokazany:jam', '1');
      Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture'));
    });
    await context.route('**/*', (r) => (r.request().url().startsWith('http://127.0.0.1:4187/') ? r.continue() : r.abort()));

    await context.route('**/map/world.json', (r) => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    for (const pattern of [archive, terrain + '/**'])
      await context.route(pattern, (r) =>
        ['GET', 'OPTIONS', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort(),
      );
    if(process.env.F2)await archiveFixture(context,archive);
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
              tu: process.env.F2?{m:'w:52.5000,13.4000',x:-144,y:-6180,s:1.92}:{ m: 'w:49.5000,20.0000', x: 502, y: 6506, s: 1.92 },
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
      .waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden, null, {
        timeout: 110000,
      })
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
      s.protectUntil = Infinity;
      history.replaceState(null, '', '?wysokoscSlonca=40&pora=zima&pogoda=czysto');
      s.slonceAt = 0;
      s.mapView.slonceAt = -Infinity;
      s.poraDnia();
    });
    await page.waitForTimeout(3000);

    if(process.env.F2){
      await replay(page,process.env.F2,url,()=>saved);
      assert.deepEqual(errors,[]);
      await context.close();
      continue;
    }
    // FPS=1 replays a warm run without screencasting, also against BUILD_DIR from stage 06.
    if (process.env.FPS) {
      await page.evaluate(async () => {
        await scena.city.ensure(502, 6506, 3840);
      });
      await page.waitForTimeout(2500);
      console.log(
        'ready tiles',
        await page.evaluate(() => [scena.city.lines.length, scena.fogView.daylight, scena.game.renderer.type]),
      );
      for (const mode of ['under', 'tunnel', 'bridge']) {
        if (mode !== 'under' && !(await page.evaluate(() => !!scena.city.crossings))) continue;
        const result = await page.evaluate(async (mode) => {
          const s = scena,
            p = s.player,
            c = pilot(s.city),
            m = 1.92,
            move = p.move;
          const base = s.city.fromLatLon(49.46951, 20.00361);
          const path =
            mode === 'under'
              ? [
                  [-44.1, 30.6],
                  [-29.7, 21],
                  [-8.1, 5.9],
                  [16.8, -12],
                  [36.8, -27.5],
                  [66.9, -52.3],
                ].map(([x, y]) => ({ x: base.x + x * m, y: base.y + y * m }))
              : mode === 'tunnel'
                ? [c.tunnel.at(-15 * m), c.tunnel.at(c.tunnel.length + 15 * m)]
                : c.bridge.segments.slice(17).map((e) => c.bridge.at(e.s));
          let k = 1,
            dir = 1,
            dt = [],
            last = 0,
            changes = 0;
          p.setPosition(path[0].x, path[0].y - 5);
          if (c) p.level = mode === 'bridge' ? 1 : 0;
          s.cameras.main.centerOn(p.x, p.y);
          let level = p.level;
          p.move = function (x, y, t, z) {
            const dx = path[k].x - p.x,
              dy = path[k].y - p.y - 5,
              l = Math.hypot(dx, dy);
            if (l < 1.6) {
              if (k === path.length - 1 || k === 0) dir = -dir;
              k += dir;
            }
            if (level !== p.level) {
              level = p.level;
              changes++;
            }
            return move.call(p, dx / l, dy / l, t, z);
          };
          await new Promise((resolve) => {
            let n = 0;
            function step() {
              let t = performance.now();
              if (n++ > 90) dt.push(t - last);
              last = t;
              if (dt.length >= 900) {
                s.events.off('preupdate', step);
                resolve();
              }
            }
            s.events.on('preupdate', step);
          });
          p.move = move;
          dt.sort((a, b) => a - b);
          return {
            k,
            changes,
            count: dt.length,
            p50: dt[449],
            p95: dt[854],
            p99: dt[890],
            long: dt.filter((x) => x > 33).length,
            fps: (1000 * dt.length) / dt.reduce((a, b) => a + b),
          };
        }, mode);
        console.log(mode, JSON.stringify(result));
      }

      assert.deepEqual(errors, []);
      await context.close();
      continue;
    }
    assert.ok(await page.evaluate(() => scena.city.lines.filter((l) => l.elevated).length >= 2));
    // Sample the rendered layers, including turning back and passing directly above the tunnel.
    const lighting = await page.evaluate(() => {
      const c = pilot(scena.city),
        view = scena.mapView.crossingView;
      const sample = (at, level) => {
        const p = c.tunnel.at(at);
        view.update(p.x, p.y, level, scena.kameraTerenu?.quarter ?? 0);
        const v=view.views.get(c.tunnel);
        return [v.portals[0].image.alpha, v.inside?.image.alpha??0, v.shade?.alpha??0].map((x) => Math.round(x * 100));
      };
      return [0, c.tunnel.length].map((end) => [
        sample(c.tunnel.length / 2, 0),
        ...[0, 3, 5, 10, 15, 10, 3, 0].map((d) => sample(end + (end ? -d : d) * c.m, -1)),
      ]);
    });
    for (const side of lighting) {
      assert.deepEqual(side, [
        [100, 0, 0],
        [100, 0, 0],
        [50, 50, 0],
        [7, 93, 0],
        [0, 100, 50],
        [0, 100, 100],
        [0, 100, 50],
        [50, 50, 0],
        [100, 0, 0],
      ]);
    }
    console.log('PASS surface, tunnel entry and reversal at both portals');
    const validation = await page.evaluate(() => {
      const s = scena,
        c = pilot(s.city),
        p = s.player,
        m = 1.92;
      const results = [];
      const pt = ([x, y]) => ({ x: c.center.x + x * m, y: c.center.y + y * m });
      const street = [
        [-44.1, 30.6],
        [-29.7, 21],
        [-8.1, 5.9],
        [16.8, -12],
        [36.8, -27.5],
      ].map(pt);
      const upper = [
        [79, 83],
        [104, 106],
        [140, 136],
        [177, 164],
        [189, 173],
      ].map(pt);
      for (const [label, axis, path, mid] of [
        ['Ludźmierska', null, street, 0],
        ['DK47 over tunnel', null, upper, 0],
        ['DK47', c.bridge, null, 1],
        ['tunnel', c.tunnel, null, -1],
      ]) {
        for (const rev of [false, true]) {
          const route = axis
            ? [axis.at(-m * 8), ...axis.segments.map((a) => axis.at(a.s)), axis.at(axis.length + 8 * m)]
            : path.slice();
          if (rev) route.reverse();
          p.level = 0;
          p.setPosition(route[0].x, route[0].y - 5);
          let changes = [],
            count = 0,
            stuck = false,
            seen = false;
          for (const to of route.slice(1)) {
            while (true) {
              const dx = to.x - p.x,
                dy = to.y - p.y - 5,
                l = Math.hypot(dx, dy);
              if (l < 0.05) break;
              let old = p.level;
              p.vel.set((dx / l) * 32, (dy / l) * 32);
              s.moveActor(p, Math.min(0.04, l / 32));
              if (old !== p.level) changes.push(p.level);
              if (p.level === mid) seen = true;
              const d = Math.hypot(to.x - p.x, to.y - p.y - 5);
              if (++count > 3000 || d >= l - 0.001) {
                stuck = [(p.x - c.center.x) / m, (p.y + 5 - c.center.y) / m, s.city.isFree(to.x, to.y, 2, 1.5)];
                break;
              }
            }
            if (stuck) break;
          }
          results.push({ label, rev, count, seen, changes, stuck });
        }
      }
      p.vel.set(0, 0);
      return results;
    });
    console.log(JSON.stringify(validation));
    for (const trial of validation) {
      assert.ok(trial.seen && !trial.stuck);
      assert.deepEqual(trial.changes, trial.label === 'DK47' ? [1, 0] : trial.label === 'tunnel' ? [-1, 0] : []);
    }
    const guards = await page.evaluate(() => {
      const s = scena,
        p = s.player,
        c = pilot(s.city),
        out = [];
      for (const a of [c.bridge, c.tunnel])
        for (const direction of [-1, 1]) {
          const mid = a.length * 0.38,
            at = a.at(mid, (a.width - 2.2) * direction);
          p.level = a.level;
          p.setPosition(at.x, at.y - 5);
          const dest = a.at(mid, direction * (a.width + 30));
          const noSkip = !s.tryFeet(dest.x, dest.y, true);
          p.vel
            .set(dest.x - at.x, dest.y - at.y)
            .normalize()
            .scale(60);
          s.moveActor(p, 0.05);
          for (let i = 0; i < 60; i++) {
            const v = a.at(mid, direction * (a.width - 2.2 + i));
            if (!s.tryFeet(v.x, v.y, true)) break;
            p.setPosition(v.x, v.y - 5);
          }
          // Exercise the real dodge loop, including collision stop, at the barrier.
          p.setPosition(at.x, at.y - 5);
          s.wektorUniku
            .set(dest.x - at.x, dest.y - at.y)
            .normalize()
            .scale(200);
          s.przebiegUniku = 0;
          p.unikDo = s.time.now + 20;
          s.update(s.time.now, 16);
          const stopped = p.unikDo === 0 && Math.hypot(p.x - at.x, p.y + 5 - at.y) < 1.1;
          const before = [p.x, p.y];
          s.stuckCheckAt = 0;
          s.unstickHero(s.time.now);
          const enemy = { active: true };
          let interacted = false;
          s.runInteractionTarget({
            x: p.x,
            y: p.y,
            range: 36,
            run() {
              interacted = true;
            },
          });
          out.push({
            level: p.level,
            pass:
              stopped &&
              noSkip &&
              p.level === a.level &&
              p.x === before[0] &&
              p.y === before[1] &&
              !interacted &&
              !s.interactionCandidates().length &&
              !s.moznaTrafic(enemy) &&
              !p.hurt(p, s.time.now + 50000, 1) &&
              !s.inCombat(),
          });
        }
      p.vel.set(0, 0);
      return out;
    });
    console.log('guards', guards);
    assert.ok(guards.every((g) => g.pass));
    for (const [axis, level] of [
      ['bridge', 1],
      ['tunnel', -1],
    ]) {
      const pos = await page.evaluate(
        ([axis, level]) => {
          const s = scena,
            a = pilot(s.city)[axis],
            p = s.player,
            at = a.at(a.length * 0.52);
          p.setPosition(at.x, at.y - 5);
          p.level = level;
          s.save(true);
          return [p.x, p.y];
        },
        [axis, level],
      );
      for (let i = 0; i < 80 && saved?.tu?.level !== level; i++) await page.waitForTimeout(100);
      console.log('save', saved?.tu);
      assert.equal(saved?.tu?.level, level);
      assert.equal(typeof saved.tu.crossing,'string');
      await page.goto(url);
      await page.waitForFunction(
        () => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden,
        null,
        { timeout: 100000 },
      );
      const loaded = await page.evaluate(() => {
        const s = (window.scena = __game.scene.getScene('game')),
          p = s.player;
        __game.scene.getScene('ui').closeDialog();
        s.scene.resume();
        s.witam = false;
        s.lingerUntil = s.talkReadyAt = 0;
        return [p.x, p.y, p.level];
      });
      console.log('resume', loaded);
      assert.ok(Math.hypot(pos[0] - loaded[0], pos[1] - loaded[1]) < 0.001 && loaded[2] === level);
    }
    assert.deepEqual(errors, []);
    await page.screenshot({ path: out + '/' + name + '.png' });
    await context.close();
  }
} finally {
  await browser.close();
  await server.httpServer.close();
}
