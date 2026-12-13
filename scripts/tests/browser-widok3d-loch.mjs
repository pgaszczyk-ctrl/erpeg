// After VITE_TEST=1 npm run build. A local Makieta session, no account, saves or network calls.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await preview({ preview: { host: '127.0.0.1', port: 4198, strictPort: true } });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
});
const base = 'http://127.0.0.1:4198',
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
  await page.evaluate(() => {
    const { x, y } = s.player;
    const a = s.view3d.axes(0.5, -0.9);
    const w = { id: 'local-cave', rodzaj: 'jaskinia', x: x + a.x * 10, y: y + a.y * 10, seed: 17351 };
    s.lochy.addTutorial(w);
    window.entry = w;
  });
  const choose = async () => {
    await page.waitForFunction(() => window.__game.scene.getScene('ui').dialogChoose !== undefined);
    await page.evaluate(() => {
      const ui = window.__game.scene.getScene('ui'),
        fn = ui.dialogChoose;
      ui.closeDialog();
      fn(0);
    });
  };
  await page.waitForFunction(() => s.interactionSelection.id === 'dungeon:local-cave', null, { timeout: 15000 });
  console.log('Entrance', await page.locator('.hs-akcja').getAttribute('title'));
  await shot('entrance');
  await page.locator('.hs-akcja').tap();
  await choose();
  await page.waitForFunction(
    () => s.loch && s.player?.active && !s.view3d && s.cameras.main.visible && s.firstViewReady(),
  );
  console.log(
    'Underground',
    await page.evaluate(() => [s.city.id, s.player.x, s.player.y, s.loch.schody.x, s.loch.schody.y]),
  );
  await page.waitForTimeout(1400);
  await shot('underground');
  await page.evaluate(() => {
    s.player.setPosition(s.loch.schody.x, s.loch.schody.y);
  });
  await page.waitForFunction(() => s.interactionSelection.id === 'dungeon:stairs', null, { timeout: 20000 });
  await page.locator('.hs-akcja').tap();
  await choose();
  await page.waitForFunction(() => !s.loch && s.view3d?.stats().tiles >= 9);
  console.log('Return', await page.evaluate(() => [s.city.id, s.player.x, s.player.y, entry.x, entry.y]));
  assert.ok(
    await page.evaluate(
      () =>
        Math.hypot(s.player.x - entry.x, s.player.y - entry.y - 6) < 10 &&
        document.querySelectorAll('#world3d').length === 1,
    ),
  );
  assert.deepEqual(errors, []);
  console.log('PASS: 3D surface, cave, stairs, 3D return');
} finally {
  await browser.close();
  await server.close();
}
