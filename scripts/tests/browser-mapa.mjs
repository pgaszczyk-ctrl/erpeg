// The map screen (ui/minimap.ts): street names, no rental racks, icons and names never on top of each other, the
// switches (kept on the device), an icon's card with „Prowadź”, dragging and „Do mnie”, the wheel, all five levels.
// Real Lublin map, mocked server, the wide levels from data/world-sample/lublin.pmtiles.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-mapa.mjs   (EKRAN=pc|tel|pion, PORT)
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const ekran = process.env.EKRAN ?? 'pc', port = process.env.PORT ?? 4173, mob = ekran !== 'pc';
await mkdir('work/mapa', { recursive: true });
const probka = await readFile('data/world-sample/lublin.pmtiles');
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { pc: { width: 1366, height: 768 }, tel: { width: 844, height: 390 }, pion: { width: 390, height: 844 } }[ekran], isMobile: mob, hasTouch: mob, deviceScaleFactor: 2, locale: 'pl-PL' });
  await context.addInitScript(() => { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); localStorage.setItem('exp-czas-wyjasniony', '1'); });
  await context.route('**/*.supabase.co/**', (route) => {
    const n = new URL(route.request().url()).pathname.split('/').pop();
    let body = true;
    if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 14230, start_y: 10393, map_scale: 1.92, save: { wersjaExp: 2, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } }, exp: 9000, dead: false, died_at: null, age: 12, konto: true } };
    if (/game_settings|game_stwory/.test(n)) body = {};
    if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
    if (n === 'server_now') body = new Date().toISOString();
    if (n === 'weather') body = { cell: 't', at: new Date().toISOString(), h: [] };
    if (n === 'settings') body = { external: { google: false } };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.route((u) => u.pathname.endsWith('/probka.pmtiles'), (r) => {
    const m = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range ?? '');
    const a = +(m?.[1] ?? 0), z = Math.min(+(m?.[2] ?? probka.length), probka.length - 1);
    return r.fulfill({ status: 206, headers: { 'content-range': `bytes ${a}-${z}/${probka.length}` }, body: probka.subarray(a, z + 1) });
  });
  const page = await context.newPage();
  const bledy = [];
  page.on('pageerror', (e) => bledy.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&world=http://127.0.0.1:${port}/probka.pmtiles`);
  await page.getByRole('button', { name: /Kontynuuj|▶ Jam/ }).click({ timeout: 40000 });
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 60000 });
  // The whole neighbourhood explored, with the rental racks planned round the hero.
  await page.evaluate(() => { const g = window.__game.scene.getScene('game'), p = g.player; for (let x = -1500; x <= 1500; x += 4) for (let y = -1500; y <= 1500; y += 4) g.explored.mark(p.x + x, p.y + y); });
  await page.waitForFunction(() => window.__game.scene.getScene('game').stacje.lista.length > 0, null, { timeout: 60000 });
  await page.evaluate(() => { const ui = window.__game.scene.getScene('ui'); ui.closeDialog?.(); ui.openMap(); });
  await page.waitForSelector('#minimap');
  const stan = () => page.evaluate(() => window.__mmStan());
  const poziom = async (i) => { await page.evaluate((q) => document.querySelector(`[data-mm="${q}"]`).click(), i); await page.waitForTimeout(500); };
  // Paper by day, dark from an hour after sunset (Lublin, 23 Dec: sunset about 15:27, sunrise about 7:33 Warsaw time).
  const godzina = async (t) => {
    await page.clock.setFixedTime(new Date(`2026-12-23T${t}:00+01:00`));
    await page.evaluate(() => { const ui = window.__game.scene.getScene('ui'); if (document.querySelector('#minimap')) document.querySelector('[data-mm-zamknij]').click(); ui.openMap(); });
    await page.waitForSelector('#minimap');
    return page.evaluate(() => document.querySelector('#minimap').classList.contains('mm-noc'));
  };
  const klik = (sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
  await poziom(0);

  // Street names, and every icon a real signboard.
  let s = await stan();
  console.log('ulice', s.ms, 'ms', s.nazwy.length, 'nazw,', s.grupy.length, 'ikon');
  assert.ok(s.nazwy.includes('Krakowskie Przedmieście'), s.nazwy.join());
  assert.ok(s.nazwy.length >= 8);
  assert.ok(!(await page.evaluate(() => /wypożycz/i.test(document.getElementById('minimap').innerText))), 'no rentals');
  for (const [i, a] of s.grupy.entries()) for (const b of s.grupy.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > 20 || Math.abs(a.y - b.y) > 20, `icons apart: ${a.nazwy[0]} / ${b.nazwy[0]}`);
  await page.screenshot({ path: `work/mapa/${ekran}-ulice.png` });

  // Every switch fits on the screen; one turned off takes its icons away and is remembered.
  const poza = await page.evaluate(() => { const p = document.querySelector('.mm-panel'); return p.scrollHeight - p.clientHeight; });
  assert.ok(poza <= 1, `the switches fit (${poza})`);
  assert.ok(s.grupy.some((g) => g.ikony.includes('shop')));
  await klik('[data-warstwa="sklepy"]');
  s = await stan();
  assert.ok(!s.grupy.some((g) => g.ikony.includes('shop')), 'shops off');
  assert.ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('exp-mapa-warstwy')).includes('sklepy'))));
  await klik('[data-warstwa="nauka"]');
  s = await stan();
  assert.ok(s.grupy.some((g) => g.ikony.some((i) => ['school', 'library', 'university'].includes(i))), 'schools on');
  await klik('[data-warstwa="sklepy"]');
  s = await stan();

  // A real press on an icon: its card (through the list when several stand there), then „Prowadź”.
  // The turned page (an upright phone) is pressed in the screen's own coordinates.
  const naEkran = (x, y) => page.evaluate(([a, b]) => { const c = document.querySelector('#minimap canvas'), k = c.width / c.clientWidth, w = document.documentElement.classList.contains('exp-obrot') ? document.documentElement.clientHeight : 0; return w ? { x: b / k, y: w - a / k } : { x: a / k, y: b / k }; }, [x, y]);
  const g = s.grupy.find((q) => !q.ikony.includes('zadanie') && q.y > 200 && q.x > 200);
  const m = await naEkran(g.x, g.y);
  await page.mouse.click(m.x, m.y);
  await page.waitForSelector('.mm-karta', { timeout: 3000 });
  if (await page.$('.mm-pozycja')) await klik('.mm-pozycja');
  assert.ok(g.nazwy.includes(await page.textContent('.mm-karta b')), 'the card names the icon');
  await page.screenshot({ path: `work/mapa/${ekran}-karta.png` });
  await klik('.mm-karta .mm-rzad button');
  await page.waitForFunction(() => !document.querySelector('#minimap'));
  assert.ok(await page.evaluate(() => window.__game.scene.getScene('game').drogaDo()), 'the guide is on');
  await page.evaluate(() => window.__game.scene.getScene('ui').openMap());
  await page.waitForSelector('#minimap');

  // Dragging moves the map with the finger and „Do mnie” comes back.
  await poziom(1);
  assert.ok(await page.evaluate(() => document.querySelector('.mm-domnie').hidden));
  const a = await naEkran(700, 450), b = await naEkran(400, 330);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  assert.ok(!(await page.evaluate(() => document.querySelector('.mm-domnie').hidden)), 'moved');
  assert.ok(!(await page.$('.mm-karta')), 'a drag opens no card');
  await page.screenshot({ path: `work/mapa/${ekran}-przeciagniete.png` });
  await klik('.mm-domnie');
  assert.ok(await page.evaluate(() => document.querySelector('.mm-domnie').hidden));

  // Wheel, and the wide levels with names of districts and towns.
  if (ekran === 'pc') { await page.mouse.move(400, 300); await page.mouse.wheel(0, 100); await page.waitForTimeout(400); assert.equal((await stan()).poziom, 'miasto'); }
  for (const [i, nazwa] of [[2, 'Czechów'], [3, 'Lubartów'], [4, 'Lwów']]) {
    await poziom(i);
    await page.waitForFunction((n) => window.__mmStan().nazwy.includes(n), nazwa, { timeout: 8000 });
    await page.screenshot({ path: `work/mapa/${ekran}-${i}.png` });
  }
  for (const [t, noc] of [['12:00', false], ['16:10', false], ['16:45', true], ['23:30', true], ['07:10', true], ['07:50', false]]) {
    assert.equal(await godzina(t), noc, `dark at ${t}`);
    if (t === '16:45') { await poziom(0); await page.screenshot({ path: `work/mapa/${ekran}-noc.png` }); }
  }
  // The first opening on a device explains the times; no km or m anywhere; Escape closes.
  await klik('[data-mm-zamknij]');
  await page.evaluate(() => { localStorage.removeItem('exp-czas-wyjasniony'); window.__game.scene.getScene('ui').openMap(); });
  await page.waitForSelector('.mm-rada');
  const tekst = await page.evaluate(() => document.getElementById('minimap').innerText);
  assert.ok(!/\d\s?(km|m)\b/.test(tekst), tekst);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#minimap', { state: 'detached' });
  assert.ok(await page.evaluate(() => !document.querySelector('#minimap') && window.__game.loop.running));
  assert.deepEqual(bledy, []);
  console.log(ekran, 'OK');
} finally {
  await browser.close();
}
