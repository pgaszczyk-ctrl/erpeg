// Built game, local Lublin map and isolated account. All server writes stay inside Playwright fixtures.
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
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
const out = 'work/odkrycia' + (process.env.PRZED ? '0' : '1');
await mkdir(out, { recursive: true });
try {
  for (const [name, width, height, mobile] of [
    ['pion', 390, 844, true],
    ['desktop', 1280, 800, false],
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
      localStorage.setItem('exp-wyglad-pokazany:jam', '1');
      Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture'));
    });
    await context.route('**/*', (r) => (r.request().url().startsWith('http://127.0.0.1:4187/') ? r.continue() : r.abort()));

    await context.route('**/map/world.json', (r) => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    let saved, legacy;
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
            save: legacy ?? saved ?? {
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
    const url =
      'http://127.0.0.1:4187/?lang=pl&wysokoscSlonca=40&pora=lato&pogoda=czysto&ostrosc=1&live=1&skrot=0.8&wiatr=0#postac=Jam&kod=ANGELIKA';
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
      s.player.setPosition(9476, 12185);
    });
    await page.waitForTimeout(3000);
    const shot = async (label) => page.screenshot({ path: out + '/' + name + '-' + label + '.png' });
    for (let k = 0; k < Number(process.env.REPEATS || 1); k++) {
      const result = await page.evaluate(async () => {
        const p = scena.player,
          move = p.move,
          start = [p.x, p.y];
        let direction = 1,
          dist = 0,
          old = start;
        p.move = function (x, y, ...args) {
          if (p.x > 9524) direction = -1;
          if (p.x < 9430) direction = 1;
          dist += Math.hypot(p.x - old[0], p.y - old[1]);
          old = [p.x, p.y];
          return move.call(p, direction, 0, ...args);
        };
        const frames = [];
        let t = performance.now(),
          end = t + (innerWidth >= 1200 ? 24000 : 12000);
        while (t < end) {
          await new Promise(requestAnimationFrame);
          const n = performance.now();
          frames.push(n - t);
          t = n;
        }
        p.move = move;
        frames.sort((a, b) => a - b);
        return {
          start,
          dist,
          speed: p.speed,
          frames: frames.length,
          p: [0.5, 0.95, 0.99].map((q) => frames[Math.ceil(q * frames.length) - 1]),
          over33: frames.filter((t) => t > 33).length,
          max: frames.at(-1),
        };
      });
      console.log(name, result);
      assert(result.dist > 100);
    }
    if (process.env.TRASY) {
      const data = JSON.parse(await readFile(process.env.TRASY, 'utf8'));
      const report = await page.evaluate(async ({ paths, services, PODLOZE }) => {
        const s = scena,
          city = s.city,
          p = s.player;
        const origin = [p.x, p.y],
          results = [];
        for (const [name, path] of Object.entries(paths)) {
          const jobs = [];
          for (let j = 0; j < path.length; j += 2) jobs.push(city.ensure(path[j], path[j + 1], 120));
          await Promise.all(jobs);
          const fresh = city.odkrycia?.query({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height }) ?? [];
          const sites = [
            ...city.places.filter((q) => services.includes(q.kind)).map((q) => ({ ...q.door, id: 'place:' + q.id, label: q.name })),
            ...[...fresh].map((q) => ({ ...q, label: q.typ + ' ' + q.ulica, fresh: true })),
          ];
          let t = 0,
            blocked = 0,
            first = null;
          const events = [],
            discoveries = [0],
            seen = new Set();
          for (let i = 0; i < path.length - 2; i += 2) {
            const ax = path[i],
              ay = path[i + 1],
              dx = path[i + 2] - ax,
              dy = path[i + 3] - ay;
            const L = Math.hypot(dx, dy),
              n = Math.ceil(L);
            const near = sites.filter((q) => Math.abs(q.x - ax) <= Math.abs(dx) + 42 && Math.abs(q.y - ay) <= Math.abs(dy) + 42);
            for (let j = 0; j < n; j++) {
              const x = ax + (j * dx) / n,
                y = ay + (j * dy) / n - 5;
              if (!s.freeFeet(x, y + 5)) {
                blocked++;
                first ??= [x, y + 5];
              }
              for (const q of near) {
                const key = q.x + ',' + q.y;
                if (seen.has(key) || Math.hypot(q.x - x, q.y - y) > 36) continue;
                p.setPosition(x, y);
                p.face(q.x - x, q.y - y);
                s.vision = [];
                s.updateFog();
                if (!s.interactionCandidates().some((c) => c.id === q.id)) continue;
                seen.add(key);
                events.push([t, q.label]);
                if (q.fresh) discoveries.push(t);
              }
              const slope = city.terrain?.speedFactor(x, y, dx, dy) ?? 1;
              t += L / n / (p.speed * PODLOZE[city.surfaceAt(x, y)] * slope * city.steepFactor(x, y));
            }
          }
          const times = [0, ...events.map((e) => e[0]), t];
          const gaps = times.slice(1).map((v, i) => +(v - times[i]).toFixed(1));
          discoveries.push(t);
          const discoveryGaps = discoveries.slice(1).map((v, i) => +(v - discoveries[i]).toFixed(1));
          results.push({ name, blocked, first, t, discoveryGaps, max: Math.max(...gaps), gaps, events: events.map(([t, l]) => [Math.round(t), l]) });
        }
        p.setPosition(...origin);
        return results;
      }, data);
      console.log(JSON.stringify(report));
      for (const row of report) {
        assert.equal(row.blocked, 0);
        if (!process.env.PRZED) {
          assert(row.max <= 180, row.name);
          assert(Math.max(...row.discoveryGaps) <= 180, row.name + ' without services');
        }
      }
    }
    if (!process.env.PRZED) {
      await page.evaluate(() => {
        const s = scena;
        s.player.setPosition(9464, 12185);
        s.player.face(1, 0);
        s.talkReadyAt = 0;
        const dialog = s.dialog.bind(s);
        s.dialog = (req) => {
          window.req = req;
          dialog(req);
        };
      });
      await page.waitForTimeout(900);
      await shot('znak');
      const info = await page.evaluate(() => {
        const s = scena,
          p = s.city.przyOdkryciu(9476, 12185);
        const target = s.interactionCandidates().find((t) => t.id === p?.id);
        const q = s.kameraTerenu.worldToScreen(9476, 12180);
        s.worldTargetAt(q.x, q.y)?.run();
        if (!window.req) s.worldTargetAt(q.x, q.y)?.run();
        return [p?.id, target?.label, window.req?.title, s.przyNpc(9476, 12185), s.odkrycia.znaki.size];
      });
      console.log(name, info);
      assert.equal(info[2], 'Wybierz zapasy');
      assert(info[3]);
      await page.waitForTimeout(500);
      await shot('dialog');
      const check = await page.evaluate(() => {
        const s = scena,
          id = 'lub:9476:12185',
          bag = () => JSON.stringify([window.__gear.bag, window.__gear.resources.counts]);
        const before = bag();
        req.onChoose(2);
        if (__session.flagi[id]) throw Error('cancelled');
        req.onChoose(0);
        const after = bag();
        req.onChoose(1);
        return [__session.flagi[id], before !== after, after === bag(), s.interactionCandidates().some((t) => t.id === id)];
      });
      assert.deepEqual(check, [1, true, true, false]);
      for (let j = 0; j < 60 && !saved?.flagi?.['lub:9476:12185']; j++) await page.waitForTimeout(100);
      assert.equal(saved?.flagi?.['lub:9476:12185'], 1);
      assert.equal(saved.bag.find((q) => q?.goods === 'owoce').counts.jablko, 11);
      console.log('Zapis skrytki OK');
      const quiz = await page.evaluate(() => {
        const s = scena,
          city = s.city;
        const points = [...city.odkrycia.query({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height })];
        s.dialog = (d) => {
          window.req = d;
        };
        s.save = () => {};
        return ['zawor', 'depesza', 'poczta'].map((typ) => {
          const p = points.find((q) => q.typ === typ),
            coins = __session.coins;
          s.otworzOdkrycie(p);
          const i = (p.seed >>> 5) % 3;
          req.onChoose((i + 1) % 3);
          if (__session.coins !== coins || __session.flagi[p.id]) throw Error('wrong answer');
          req.onChoose(i);
          req.onChoose(i);
          return [__session.coins - coins, __session.flagi[p.id]];
        });
      });
      assert.deepEqual(quiz, [
        [3, 1],
        [3, 1],
        [3, 1],
      ]);
      // Older local saves have lub: rewards but no bridge or tunnel fields.
      assert.equal(saved.tu.m, 'lublin');
      legacy = structuredClone(saved);
      delete legacy.tu.level;
      delete legacy.tu.crossing;
      // The game removes the login hash. Force a document change even if only that hash differs.
      const resume = new URL(url);
      resume.searchParams.set('testResume', '1');
      await page.goto(resume.href);
      await page.waitForFunction(
        () => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden,
        null, { timeout: 110000 },
      );
      const restored = await page.evaluate(() => {
        const s = __game.scene.getScene('game'), p = s.player, id = 'lub:9476:12185';
        return {
          level: p.level,
          nearby: s.city.przyOdkryciu(p.x, p.y)?.id === id,
          claimed: __session.flagi[id],
          offered: s.interactionCandidates().some(t => t.id === id),
          apples: __gear.resources.counts.jablko,
        };
      });
      assert.deepEqual(restored, { level: 0, nearby: true, claimed: 1, offered: false, apples: 11 });
      console.log('Wczytanie starego zapisu OK');
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
