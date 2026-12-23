// The map screen (ui/minimap.ts): street names, no rental racks, icons and names never on top of each other, the
// switches (kept on the device), an icon's card with „Prowadź”, dragging and „Do mnie”, the wheel, the three
// levels showing only what is known, the player's own places (tap, name, rename, delete, kept in the save).
// Real Lublin map, mocked server, the wide levels from data/world-sample/lublin.pmtiles.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-mapa.mjs   (EKRAN=pc|tel|pion, PORT)
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const ekran = process.env.EKRAN ?? 'pc', port = process.env.PORT ?? 4173, mob = ekran !== 'pc';
await mkdir('work/mapa', { recursive: true });
const probka = await readFile('data/world-sample/lublin.pmtiles');
const zapisy = [];
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { pc: { width: 1366, height: 768 }, tel: { width: 844, height: 390 }, pion: { width: 390, height: 844 } }[ekran], isMobile: mob, hasTouch: mob, deviceScaleFactor: 2, locale: 'pl-PL' });
  await context.addInitScript(() => { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); localStorage.setItem('exp-czas-wyjasniony', '1'); localStorage.setItem('exp-mapa-wlasne-rada', '1'); });
  await context.route('**/*.supabase.co/**', (route) => {
    const n = new URL(route.request().url()).pathname.split('/').pop();
    let body = true;
    if (n.startsWith('save_game')) zapisy.push(route.request().postDataJSON());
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
  // The neighbourhood explored as a real walk leaves it: along wandering ways, as far as one sees.
  await page.evaluate(() => { const g = window.__game.scene.getScene('game'), p = g.player; let z = 7; const los = () => (z = (z * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 9; t++) { let x = 0, y = 0, k = (t * Math.PI * 2) / 9; for (let i = 0; i < 13; i++) { const r = 150 + 110 * los(); for (let a = -r; a <= r; a += 4) for (let b = -r; b <= r; b += 4) if (a * a + b * b < r * r) g.explored.mark(p.x + x + a, p.y + y + b); k += (los() - 0.5) * 1.1; x += Math.cos(k) * 125; y += Math.sin(k) * 125; } } });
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
  console.log('dzielnica', s.ms, 'ms', s.nazwy.length, 'nazw,', s.grupy.length, 'ikon');
  if (process.env.PODGLAD) await page.screenshot({ path: `work/mapa/${ekran}-dzielnica.png` });
  assert.ok(s.nazwy.includes('Bernardyńska'), s.nazwy.join());
  assert.ok(s.nazwy.length >= 3);
  assert.ok(!(await page.evaluate(() => /wypożycz/i.test(document.getElementById('minimap').innerText))), 'no rentals');
  for (const [i, a] of s.grupy.entries()) for (const b of s.grupy.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) > 20 || Math.abs(a.y - b.y) > 20, `icons apart: ${a.nazwy[0]} / ${b.nazwy[0]}`);
  await page.screenshot({ path: `work/mapa/${ekran}-dzielnica.png` });

  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.mm-poziom')].map((b) => b.textContent)), ['Dzielnica', 'Okolica', 'Świat']);
  assert.equal(await page.evaluate(() => document.querySelector('.mm-warstwa').dataset.warstwa), 'wlasne', 'the star comes first');
  // Every switch fits on the screen; one turned off takes its icons away and is remembered.
  const poza = await page.evaluate(() => { const p = document.querySelector('.mm-panel'); return p.scrollHeight - p.clientHeight; });
  assert.ok(poza <= 1, `the switches fit (${poza})`);
  assert.ok(s.grupy.some((g) => g.ikony.includes('shop')));
  await klik('[data-warstwa="sklepy"]');
  s = await stan();
  assert.ok(!s.grupy.some((g) => g.ikony.includes('shop')), 'shops off');
  assert.ok(!(await page.evaluate(() => JSON.parse(localStorage.getItem('exp-mapa-warstwy')).dzielnica.includes('sklepy'))));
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
  await poziom(0);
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

  // An own place: a tap on an empty spot, a name, „Dodaj”; it is there on every level and in the save.
  const pusty = await page.evaluate(() => { const c = document.querySelector('#minimap canvas'), k = c.width / c.clientWidth, w = document.documentElement.classList.contains('exp-obrot') ? document.documentElement.clientHeight : 0, gr = window.__mmStan().grupy;
    for (let y = 90; y < c.clientHeight - 90; y += 15) for (let x = 60; x < c.clientWidth - 60; x += 15) { const p = w ? { x: y, y: w - x } : { x, y }; if (gr.every((g) => Math.hypot(g.x / k - x, g.y / k - y) > 45) && document.elementFromPoint(p.x, p.y) === c) return p; } });
  await page.mouse.click(pusty.x, pusty.y);
  await page.waitForSelector('.mm-nazwa');
  assert.equal(await page.inputValue('.mm-nazwa'), 'Moje miejsce 1');
  await page.fill('.mm-nazwa', '');
  await page.type('.mm-nazwa', 'Mucha m');
  await page.screenshot({ path: `work/mapa/${ekran}-nowe.png` });
  await klik('.mm-zapisz');
  const gwiazdka = async () => (await stan()).grupy.find((q) => q.ikony.includes('wlasne'));
  await page.waitForFunction(() => window.__mmStan().grupy.some((q) => q.nazwy.includes('Mucha m')));
  await page.screenshot({ path: `work/mapa/${ekran}-gwiazdka.png` });
  const dotknij = async () => { const g = await gwiazdka(), q = await naEkran(g.x, g.y); await page.mouse.click(q.x, q.y); await page.waitForSelector('.mm-karta'); };
  await dotknij();
  await page.screenshot({ path: `work/mapa/${ekran}-gwiazdka-karta.png` });
  await klik('[aria-label="Zmień nazwę"]');
  await page.fill('.mm-nazwa', 'Kryjówka');
  await klik('.mm-zapisz');
  await page.waitForFunction(() => window.__mmStan().grupy.some((q) => q.nazwy.includes('Kryjówka')));
  await klik('[data-warstwa="wlasne"]');
  assert.ok(!(await gwiazdka()), 'stars off');
  await klik('[data-warstwa="wlasne"]');

  // Wheel, and the wide levels: only known towns; the region starts with own places, quests and stations; no switches on the world.
  if (ekran === 'pc') { await page.mouse.move(400, 300); await page.mouse.wheel(0, 100); await page.waitForTimeout(400); assert.equal((await stan()).poziom, 'okolica'); }
  for (const i of [1, 2]) {
    await poziom(i);
    await page.waitForTimeout(1500); if (process.env.PODGLAD) await page.screenshot({ path: `work/mapa/${ekran}-${i}.png` });
    await page.waitForFunction(() => window.__mmStan().nazwy.includes('Lublin'), null, { timeout: 8000 });
    s = await stan();
    console.log(s.poziom, s.nazwy.join(), s.grupy.map((g) => g.nazwy.join('+')).join(' | '));
    assert.ok(!s.nazwy.some((n) => ['Lubartów', 'Lwów', 'Warszawa', 'Świdnik'].includes(n)), 'unknown towns stay hidden');
    assert.ok(await gwiazdka(), 'the star');
    assert.ok(s.grupy.every((g) => g.ikony.every((q) => ['wlasne', 'zadanie', 'station', 'port'].includes(q))));
    if (i === 1) assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.mm-warstwa[aria-pressed="true"]')].map((b) => b.dataset.warstwa)), ['wlasne', 'zadania', 'podroz']);
    assert.equal(await page.evaluate(() => document.querySelector('.mm-warstwy').offsetHeight > 0), i === 1);
    await page.screenshot({ path: `work/mapa/${ekran}-${i}.png` });
  }
  await poziom(0);
  // Closing the map saves it soon.
  await klik('[data-mm-zamknij]');
  for (let i = 0; i < 60 && !JSON.stringify(zapisy).includes('Kryjówka'); i++) await page.waitForTimeout(250);
  assert.ok(JSON.stringify(zapisy).includes('Kryjówka'), `in the save (${zapisy.length})`);
  await page.evaluate(() => window.__game.scene.getScene('ui').openMap());
  await page.waitForSelector('#minimap');
  await dotknij();
  await klik('.mm-usun');
  assert.ok(await gwiazdka(), 'asks first');
  await klik('.mm-usun');
  await page.waitForTimeout(200);
  assert.ok(!(await gwiazdka()), 'deleted');
  // Arriving where „Prowadź” led: no words, the place glows (at most 1.5× its size), pulses twice and folds into its door.
  await klik('[data-mm-zamknij]');
  const cel = await page.evaluate((dom) => { const g = window.__game.scene.getScene('game'), p = g.player, m = g.city.places.filter((q) => q.kind === 'shop' && q.building?.rings?.length && (!dom || Math.max(q.building.x1 - q.building.x0, q.building.y1 - q.building.y0) < 60)).sort((a, b) => Math.hypot(a.door.x - p.x, a.door.y - p.y) - Math.hypot(b.door.x - p.x, b.door.y - p.y))[0];
    g.prowadzDo({ nazwa: m.name, ...g.city.toLatLon(m.door.x, m.door.y), rodzaj: 'cel', km: 0 }, true); g.tweens.timeScale = 0.15; window.__toasty = []; const t = g.toast.bind(g); g.toast = (...a) => { window.__toasty.push(a[0]); return t(...a); };
    const q = g.city.freeNear(m.door.x, m.door.y + 14); p.setPosition(q.x, q.y); return m.name; }, ekran === 'pc');
  const aura = () => page.evaluate(() => window.__game.scene.getScene('game').children.list.some((q) => q.name === 'aura-celu'));
  await page.waitForFunction(() => window.__game.scene.getScene('game').children.list.some((q) => q.name === 'aura-celu'), null, { timeout: 20000, polling: 30 });
  for (let i = 0; i < 14 && await aura(); i++) await page.screenshot({ path: `work/mapa/${ekran}-aura-${i}.png` });
  await page.waitForFunction(() => !window.__game.scene.getScene('game').children.list.some((q) => q.name === 'aura-celu'), null, { timeout: 20000 });
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('game').drogaDo()), null, `guide to ${cel} over`);
  assert.ok(!(await page.evaluate(() => window.__toasty.some((t) => /na miejscu/i.test(t)))), 'no words');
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
  await klik('[data-mm-zamknij]');
  await page.evaluate(() => { localStorage.removeItem('exp-mapa-wlasne-rada'); window.__game.scene.getScene('ui').openMap(); });
  assert.match(await page.textContent('.mm-rada'), /własne miejsce/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#minimap', { state: 'detached' });
  assert.ok(await page.evaluate(() => !document.querySelector('#minimap') && window.__game.loop.running));
  assert.deepEqual(bledy, []);
  console.log(ekran, 'OK');
} finally {
  await browser.close();
}
