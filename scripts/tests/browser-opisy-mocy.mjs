// Karta przedmiotu w Kufrze pokazuje zakres obrażeń mocy, nie samą nazwę (właściciel 24.12.2026).
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-opisy-mocy.mjs  (TELEFON=1, JEZYK=en)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mobile = process.env.TELEFON === '1', port = process.env.PORT ?? 4173, jezyk = process.env.JEZYK ?? 'pl';
const nazwa = `${mobile ? 'tel' : 'pc'}-${jezyk}`;
mkdirSync('work/opisy-mocy', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL' });
  const errors = [], zapisy = [];
  const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, stats: { m: 5000 }, equip: { bron: 'gromowladny' }, bag: [{ esencja: 'mroz' }, { item: 'rozdzka' }, { item: 'swietlisty' }] };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 14230, start_y: 10393, map_scale: 1.92, save, exp: 5000, dead: false, died_at: null, age: 12, trudnosc_wybrana: true, konto: true } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports') || /kurier_wiesci|my_characters/.test(path)) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (/save_game(_v2)?$/.test(path)) zapisy.push(route.request().postDataJSON());
    if (/save_game(_v2)?$/.test(path) || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.addInitScript(() => { for (const k of ['exp-postac', 'exp-postac-test']) localStorage.setItem(k, JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); localStorage.setItem('exp-wyglad-pokazany:jam', '1'); });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${port}/?lang=${jezyk}&pogoda=czysto&ostrosc=1&wysokoscSlonca=50`);
  await page.getByRole('button', { name: /▶ Jam/ }).first().click();
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  // Krzepa i skupienie na 10. poziomie: wszystkie moce Gromowładnego działają.
  await page.evaluate(() => { for (const u of ['miecz', 'magia', 'luk']) window.__gear.skills[u] = 8000; const g = window.__game.scene.getScene('game'); g.protect?.(600000); });
  await page.evaluate(() => window.__game.scene.getScene('ui').openCharacter('eq'));
  await page.waitForSelector('#character');
  const karta = async (obraz) => {
    await page.locator('#character .sl-cell', { has: page.locator(`img[src*="${obraz}"]`) }).first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `work/opisy-mocy/${nazwa}-${obraz}.png` });
    return (await page.locator('#character').innerText()).replace(/\n+/g, ' | ');
  };
  const grom = await karta('gromowladny'), mroz = await karta('esencja_mroz');
  const wytnij = (t, od, ile) => t.slice(Math.max(0, t.search(od)), Math.max(0, t.search(od)) + ile);
  console.log(nazwa, wytnij(grom, /⚡ (Piorun|Lightning)/, 260), '\n', wytnij(mroz, /❄ (Mróz|Frost)/, 160));
  assert.match(grom, /⚡ (Łańcuch piorunów|Chain lightning)[^|]*\| *\d+–\d+/, 'łańcuch piorunów z zakresem');
  assert.match(mroz, /❄ (Mróz|Frost) \d+–\d+/, 'mróz z zakresem');
  assert.doesNotMatch(grom, /25 ?% (ciosów|of blows)/, 'bez tłumaczenia, jak często strzela');
  assert.deepEqual(errors, []);
  console.log('OK', nazwa);
} finally { await browser.close(); }
