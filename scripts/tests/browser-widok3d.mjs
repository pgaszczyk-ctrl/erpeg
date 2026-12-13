// After VITE_TEST=1 npm run build. A local Makieta session, no account, saves or network calls.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await preview({ preview: { host: '127.0.0.1', port: 4197, strictPort: true } });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
});
const base = 'http://127.0.0.1:4197',
  out = 'work/widok3d';
await mkdir(out, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    locale: 'pl-PL',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(110000);
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && /Shader Error|VALIDATE_STATUS|GL_INVALID/.test(m.text())) errors.push(m.text());
  });
  page.on('pageerror', (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  await page.clock.setFixedTime(new Date('2026-12-12T10:00:00Z'));
  await page.route('**/*', (r) =>
    new URL(r.request().url()).origin === base ? r.continue() : r.fulfill({ status: 404 }),
  );
  const url = base + '/?makieta=rury&pogoda=czysto&lang=pl&ostrosc=1&snieg=0&pora=lato';
  const shot = (name) => page.screenshot({ path: out + '/' + name + '.png' });
  await page.goto(url + '&widok=3d', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.view3d?.stats().tiles >= 9);
  await page.evaluate(() => {
    window.s = window.__game.scene.getScene('game');
  });
  const read = () => page.evaluate(() => ({ x: s.player.x, y: s.player.y, ...s.view3d.stats() }));
  const first = await read();
  console.log('Panorama', first);
  await shot('panorama');
  assert.ok(first.dist > 45);
  await page.locator('.hud-zoom').tap();
  await page.waitForFunction(() => s.view3d.stats().dist < 7.45);
  console.log('TPP', await read());
  await shot('tpp');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  await touch('Start', { x: 125, y: 306, id: 1 });
  await touch('Move', { x: 125, y: 252, id: 1 });
  await page.waitForFunction(([x, y]) => Math.hypot(s.player.x - x, s.player.y - y) > 0.2, [first.x, first.y]);
  await touch('End');
  console.log('Walk', await read());
  assert.ok((await read()).walkers > 0);
  await page.evaluate(({ x, y }) => {
    const a = s.view3d.axes(0, -1);
    // Walk into the real encounter after seeing the lookout at spawn.
    s.player.setPosition(x + a.x * 27, y + a.y * 27);
    s.player.face(a.x, a.y);
  }, first);
  await page.waitForFunction(() => s.enemies.some((e) => e.kindId === 'bandyta') && s.inCombat());
  const hp = await page.evaluate(() => {
    window.mob = s.enemies.find((e) => e.kindId === 'bandyta');
    return mob.hp;
  });
  await page.waitForFunction(() => mob.visible && !mob.inAir);
  await page.waitForTimeout(600);
  assert.ok(await page.evaluate(() => s.enemies.includes(mob) && mob.active));
  await shot('enemy');
  // Melee can miss. Retry only after the actual game cooldown.
  for (let n = 0; n < 6; n++) {
    await page.locator('.hs-atak').tap();
    await page.waitForTimeout(650);
    const status = await page.evaluate(() => [
      mob.hp,
      mob.isDead,
      mob.visible,
      s.time.now,
      s.player.attackCooldown,
      s.player.facing.x,
      s.player.facing.y,
      mob.x,
      mob.y,
      mob.active,
      s.player.lastAttack,
    ]);
    console.log('HP', hp, status);
    if (status[0] < hp || status[1]) break;
    await page.waitForFunction((t) => s.time.now > t, status[3] + status[4]);
  }
  assert.ok(await page.evaluate((h) => mob.hp < h || mob.isDead, hp));
  await shot('hit');
  assert.deepEqual(
    await page.evaluate(() => {
      const pose = (strong = false, spin = false) => {
        s.view3d.hit(strong, spin);
        return s.view3d.stats().attack;
      };
      return [new Set([pose(), pose(), pose(), pose()]).size, pose(true), pose(true, true)];
    }),
    [4, 4, 5],
  );
  await touch('Start', { x: 430, y: 218, id: 1 });
  await touch('Move', { x: 316, y: 222, id: 1 });
  await touch('End');
  const turned = await read();
  console.log('Turn', turned);
  assert.ok(Math.abs(turned.yaw - first.yaw) > 0.4);
  assert.ok(first.pipes > 0 && first.pipe);
  // Put the orbit camera in the nearest building, with the player on the free side of the wall.
  const alley = await page.evaluate(({ x, y }) => {
    const { buildings } = s.city.query({ x0: x - 60, y0: y - 60, x1: x + 60, y1: y + 60 });
    for (const b of buildings) {
      if (b.open) continue;
      const r = b.rings[0];
      for (let i = 2; i < r.length; i += 2) {
        const dx = r[i] - r[i - 2],
          dy = r[i + 1] - r[i - 1],
          len = Math.hypot(dx, dy);
        if (len < 18) continue;
        for (const sign of [-1, 1]) {
          const u = (sign * dy) / len,
            v = (-sign * dx) / len;
          const px = r[i] - dx * 0.5 + u * 7,
            py = r[i + 1] - dy * 0.5 + v * 7;
          if (!s.city.isFree(px, py, 4, 4) || s.city.isFree(px - 12 * u, py - 12 * v, 1, 1)) continue;
          s.player.setPosition(px, py);
          s.view3d.turn((s.view3d.stats().yaw - Math.atan2(-u, -v)) / 0.006, 0);
          return true;
        }
      }
    }
    return false;
  }, first);
  assert.ok(alley);
  await page.waitForTimeout(900);
  await shot('alley');
  const eye = await read();
  console.log('Alley camera', eye.eyeDistance);
  assert.ok(eye.eyeDistance > 6.9 && eye.eyeDistance < 10);

  await page.evaluate((pipe) => {
    const a = s.view3d.axes(0, 5);
    const pos = s.city.reachableNear(pipe.x + a.x * 2, pipe.y + a.y * 2);
    s.player.setPosition(pos.x, pos.y);
  }, first.pipe);
  await page.waitForFunction(() => s.view3d.stats().pipes > 0);
  await page.waitForTimeout(1800);
  await shot('pipes');
  await touch('Start', { x: 300, y: 200, id: 1 }, { x: 535, y: 200, id: 2 });
  await touch('Move', { x: 390, y: 200, id: 1 }, { x: 445, y: 200, id: 2 });
  await touch('End');
  await page.waitForFunction(() => s.view3d.stats().dist > 15);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(
    () =>
      document.querySelector('#world3d').width > document.querySelector('#world3d').height &&
      document.documentElement.classList.contains('exp-obrot'),
  );
  await shot('portrait');
  await page.evaluate(() => s.view3d.screen.dispatchEvent(new Event('webglcontextlost')));
  await page.waitForFunction(() => !s.view3d && s.cameras.main.visible && !document.querySelector('#world3d'));
  await shot('fallback');
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const scene = window.__game?.scene.getScene('game');
    return scene?.player && scene.firstViewReady() && document.querySelector('.hud-rotate');
  });
  assert.ok(
    await page.evaluate(
      () => !document.querySelector('#world3d') && window.__game.scene.getScene('game').cameras.main.visible,
    ),
  );
  await shot('classic');
  assert.deepEqual(errors, []);
  console.log('PASS: EXP-LORE 3D, mobile controls, combat, rotation, fallback and classic');
} finally {
  await browser.close();
  await server.close();
}
