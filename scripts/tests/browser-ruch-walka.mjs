// VITE_TEST=1 npm run build
// BROWSER_EXECUTABLE=/path/to/chromium node scripts/tests/browser-ruch-walka.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const host = 'http://127.0.0.1:4189';
const out = 'work/ruch-walka';
await mkdir(out, { recursive: true });
const server = await preview({ build: { outDir: process.env.TEST_DIST || 'dist' }, preview: { host: '127.0.0.1', port: 4189, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });

async function otworz(viewport) {
  const mobile = viewport.width < 600;
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', locale: 'pl-PL' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => new URL(r.request().url()).origin === host ? r.continue() : r.abort());
  await page.clock.setFixedTime(new Date('2026-12-12T10:00:00Z'));
  await page.goto(host + '/?makieta=rury&widok=3d&pogoda=czysto&lang=pl&ostrosc=1');
  await page.waitForFunction(() => {
    const s = window.__game?.scene.getScene('game');
    return s?.player && s.firstViewReady() && s.ludzik3d?.gotowy && s.kameraTerenu && document.getElementById('loading-map')?.hidden !== false;
  }, null, { timeout: 120000 });
  await page.evaluate(() => {
    const s = window.__game.scene.getScene('game');
    window.testScena = s;
    s.lingerUntil = 0;
    s.noHurtUntil = Infinity;
    s.protectUntil = 0;
    window.__session.level.celnosc = 100;
    window.__gear.ammo.strzaly = 500;
    window.__gear.equip.bron = 'luk_rekruta';
    s.applySkill();
    window.testStrzaly = [];
    const stary = s.fireShot.bind(s);
    s.fireShot = (...args) => {
      const przed = s.shots.length, strzaly = window.__gear.ammo.strzaly;
      const wynik = stary(...args);
      const q = s.shots.at(-1);
      window.testStrzaly.push({ os: { x: args[1].x, y: args[1].y }, pocisk: s.shots.length > przed ? { x: q.vx, y: q.vy } : null,
        wariant: s.ludzik3d.ostatniWariant, amunicja: strzaly - window.__gear.ammo.strzaly });
      return wynik;
    };
  });
  assert.equal(await page.locator('#world3d').count(), 0);
  return { page, errors };
}

try {
  const { page, errors } = await otworz({ width: 900, height: 600 });
  const center = await page.evaluate(() => {
    const s = window.testScena, p = s.player, kat = s.aimDirection.bind(s);
    window.testOs = { x: 1, y: 0 };
    s.aimDirection = () => kat() && window.testOs;
    const prowadz = s.prowadzCelowanie.bind(s);
    s.prowadzCelowanie = (bron, zajety) => prowadz(bron, zajety, 1 / 60);
    p.face(1, 0);
    s.lastShot = -Infinity;
    s.city.buildingAt = () => undefined;
    const m = s.kameraTerenu.worldToScreen(p.x, p.y);
    return { x: m.x + 98, y: m.y - 36 };
  });
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.waitForFunction(() => window.testScena.celowanieReczne.poza?.uniesienie === 1);
  assert.equal(await page.evaluate(() => window.testScena.celowanieReczne.chod), 0.8);
  const mid = await page.evaluate(() => new Promise(resolve => {
    const s = window.testScena;
    s.events.once('postupdate', () => {
      window.testOs = { x: -1, y: 0 };
      s.events.once('postupdate', () => {
        const { x, y } = s.celowanieReczne.kierunek;
        for (const [dx, dy] of [[x * 25, y * 25], [-19, 0]]) {
          const e = s.spawnEnemy(s.player.x + dx, s.player.y + dy, undefined, 'bandyta');
          e.brain = () => {};
          e.daze(s.time.now, 1e8);
          e.setVisible(true);
        }
        window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
        resolve({ x, y });
      });
    });
  }));
  await page.mouse.up();
  await page.waitForFunction(() => window.testStrzaly.length === 1);
  const [pierwszy] = await page.evaluate(() => window.testStrzaly);
  assert.deepEqual(pierwszy.os, mid);
  assert.ok(mid.x > 0.9 && mid.y > 0);
  assert.ok(pierwszy.pocisk.x > 0 && pierwszy.amunicja === 1);
  assert.equal(pierwszy.wariant, 'w_miejscu');
  await page.waitForFunction(() => window.testScena.celowanieReczne.chod === 1 && !window.testScena.celowanieReczne.poza);

  // Turning the camera changes projection. A held weapon keeps its axis in world coordinates.
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  const obroty = await page.evaluate(async () => {
    const s = window.testScena;
    window.testOs = { x: 0, y: 1 };
    const klatki = n => new Promise(resolve => {
      const f = () => { if (--n <= 0) { s.events.off('postupdate', f); resolve(); } };
      s.events.on('postupdate', f);
    });
    await klatki(29);
    const osie = [];
    for (let i = 0; i < 4; i++) {
      s.kameraTerenu.turn();
      await klatki(2);
      osie.push({ q: s.kameraTerenu.quarter, ...s.celowanieReczne.kierunek });
    }
    window.dispatchEvent(new Event('blur'));
    return osie;
  });
  await page.mouse.up();
  assert.equal(new Set(obroty.map(x => x.q)).size, 4);
  assert.ok(obroty.every(({ x, y }) => Math.abs(x) < 1e-7 && y > 0.999));
  assert.equal(await page.evaluate(() => window.testStrzaly.length), 1);

  const walka = await page.evaluate(() => {
    const s = window.testScena, gear = window.__gear;
    s.enemies.forEach(e => e.destroy());
    s.enemies = [];
    gear.equip.bron = 'miecz_rekruta';
    s.applySkill();
    const akcje = [];
    let now = s.time.now + 1500;
    for (let i = 0; i < 12; i++) {
      s.krokAtaku = i < 6 ? { x: 0, y: 0 } : i < 9 ? { x: 1, y: 0 } : { x: -1, y: 0 };
      s.player.face(1, 0);
      s.normalnyAtak(now += 560, null);
      akcje.push(s.ludzik3d.ostatniWariant);
    }
    s.animateMelee(0, true);
    const mocny = s.ludzik3d.ostatniWariant;
    s.animateMelee(0, true, true);
    return { akcje, mocny, wir: s.ludzik3d.ostatniWariant };
  });
  assert.equal(walka.akcje.length, 12);
  for (let i = 2; i < 12; i++) assert.ok(!walka.akcje.slice(i - 2, i).includes(walka.akcje[i]), walka.akcje.join(', '));
  assert.equal(walka.mocny, 'znadGlowy');
  assert.equal(walka.wir, 'wirMiecza');
  await page.screenshot({ path: out + '/komputer.png' });
  assert.deepEqual(errors, []);
  await page.close();

  const telefon = await otworz({ width: 390, height: 844 });
  const p = telefon.page, cdp = await p.context().newCDPSession(p);
  const atak = await p.locator('.hs-atak').boundingBox();
  assert.ok(atak);
  const x = atak.x + atak.width / 2, y = atak.y + atak.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 36, y, id: 1 }] });
  await p.waitForFunction(() => window.testScena.celowanieReczne.chod < 0.99);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await p.waitForFunction(() => window.testScena.celowanieReczne.chod === 1 && !window.testScena.celowanieReczne.poza);
  assert.equal(await p.evaluate(() => window.testStrzaly.length), 0);
  await p.screenshot({ path: out + '/telefon.png' });
  assert.deepEqual(telefon.errors, []);
  console.log({ mid, pierwszy, obroty, walka, anulowanieDotyku: true });
} finally {
  await browser.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
