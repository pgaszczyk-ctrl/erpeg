// The game's font (Jersey Exp) in every window: screenshots + a list of cut-off or foreign-font texts.
// Run: VITE_TEST=1 npx vite build --outDir dist-test && npx vite preview --outDir dist-test --port 4173 &
// for e in pc tel pion; do E=$e node scripts/tests/browser-font.mjs & done
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/font', { recursive: true });
const PORT = process.env.PORT || 4173;
const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
const map = { unitsPerM: 1.92, w: 6000, h: 6000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 3000, 5760, 0], 'Test']], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] };

// [name, size at open, size after (null = no change), touch]
const EKRANY = [['pc',{width:1280,height:720},false],['tel',{width:844,height:390},true],['pion',{width:390,height:844},true]].filter(e=>!process.env.E||e[0]===process.env.E);
const OKNA = {
  hud: ``,
  awans: `ui.gratulacje(7)`,
  krotki: `g.dialog({ title: 'Strażnik Łukasz', text: 'Hej, rekrucie! Ktoś znów ukradł zębatkę z wieży.\\n\\n\u2063📜 Zadanie: znajdź zębatkę i wróć przed świtem.', buttons: ['Przyjmuję', 'Później'], natychmiast: true, onChoose: () => {} })`,
  alchemik: `g.openAlchemist?.({ id: 'alch', kind: 'alchemist', name: 'Orlen', door: { x: g.player.x, y: g.player.y } })`,
  postac: `ui.openCharacter('eq'); setTimeout(() => document.querySelector('#character [data-item], #character .k-prawa .sl-cell')?.click(), 200)`,
  menu: `ui.openGameMenu()`,
  ustawienia: `ui.openSettingsMenu()`,
  kod: `ui.openGameMenu(); wybierz(1)`,
  bug: `ui.openGameMenu(); wybierz(2)`,
  muzyka: `ui.openSettingsMenu(); wybierz(3)`,
  trudnosc: `ui.openSettingsMenu(); wybierz(2)`,
  kufer: `ui.openCharacter('eq')`,
  kuferZloto: `ui.openCharacter('gold')`,
  dziennik: `ui.openCharacter('quests')`,
  mapa: `ui.openMap()`,
  sklep: `g.openShop({ id: 'shop:skan', kind: 'shop', name: 'Żabka', door: { x: g.player.x, y: g.player.y } })`,
  sklepSprzedaj: `g.openShop({ id: 'shop:skan', kind: 'shop', name: 'Żabka', door: { x: g.player.x, y: g.player.y } }, 1)`,
  kufer2: `g.openChest()`,
  gazeta: `g.newspaper({ id: 'skan', name: 'Franek', x: g.player.x, y: g.player.y })`,
  dlugiDialog: `g.dialog({ title: 'Wdowa Agata – Czarci Wyrok', text: 'Pod Trybunałem siedzi kobieta. '.repeat(30), buttons: ['Przyjmuję', 'Później'], kto: { tex: 'hd-babcia' }, onChoose: () => {} })`,
  wieleGuzikow: `g.dialog({ title: 'Lista', text: 'Wybierz.', buttons: Array.from({ length: 9 }, (_, i) => 'Opcja ' + (i + 1)), onChoose: () => {} })`,
  powrot: `window.__powrot.pokaz()`,
};

const W_STRONIE = () => {
  window.wybierz = (i) => {
    const ui = window.__game.scene.getScene('ui');
    const c = ui.dialogChoose; ui.closeDialog(); c?.(i);
  };
};


const UCIETE = () => { const o = []; for (const e of document.querySelectorAll('body *')) { if (e.closest('#loading-map,script,style') || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
  const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 3 || s.visibility === 'hidden') continue;
  const id = (e.className?.baseVal ?? e.className) + ':' + e.textContent.trim().slice(0, 28);
  if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) o.push('szer ' + id + ' ' + e.scrollWidth + '>' + e.clientWidth);
  else if (e.clientHeight && s.overflowY !== 'visible' && s.overflowY !== 'auto' && s.overflowY !== 'scroll' && e.scrollHeight > e.clientHeight + 2) o.push('wys ' + id + ' ' + e.scrollHeight + '>' + e.clientHeight);
  if (!/Jersey Exp/.test(s.fontFamily)) o.push('FONT ' + s.fontFamily.slice(0, 30) + ' ' + id); } return [...new Set(o)]; };
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
setTimeout(()=>{console.log('LIMIT');process.exit(1)},110000).unref();
await Promise.all(EKRANY.map(async ([nazwaEkranu, start, dotyk]) => {
    const context = await browser.newContext({ viewport: start, hasTouch: dotyk, isMobile: dotyk, deviceScaleFactor: 2, locale: 'pl-PL' });
    await context.route('**/map/lublin.json', (r) => r.fulfill({ json: map }));
    await context.route('**/map/world.json', (r) => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    await context.route('**/*.supabase.co/**', (route) => {
      const name = new URL(route.request().url()).pathname.split('/').pop();
      let body = true;
      if (name === 'login') body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { wersjaExp: 2, coins: 12450, equip: { bron: 'zelazny', zbroja: 'skorzana', helm: 'skorzany_helm' }, bag: [{ item: 'rycerski' }, { item: 'karabela_damascenska' }], story: { st: 'start', walked: 0 }, flagi: { samouczek: 1 } }, exp: 400, dead: false, died_at: null, age: 12, konto: true } };
      if (/game_settings|game_stwory/.test(name)) body = {};
      if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(name)) body = [];
      if (name === 'server_now') body = new Date().toISOString();
      if (name === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
      if (name === 'settings') body = { external: { google: false } };
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const page = await context.newPage();
    const bledy = [];
    page.on('pageerror', (e) => bledy.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); });
    await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=2`);
    await page.getByRole('button',{name:/Kontynuuj|▶ Jam/}).waitFor({timeout:25000}).catch(async e=>{await page.screenshot({path:'work/dbg.png'});console.log(await page.evaluate(()=>document.body.innerText.slice(0,400)),bledy);throw e;});
    await page.evaluate(() => document.querySelectorAll('dialog').forEach(d => d.remove()));
    await page.screenshot({path:`work/font/${nazwaEkranu}-start.png`});
    await page.getByRole('button',{name:/Kontynuuj|▶ Jam/}).click();
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('.lm-on'), null, { timeout: 60000 }).catch(() => {});
    await page.waitForFunction(() => { const l = document.getElementById('loading-map'); return !l || getComputedStyle(l).display === 'none' || +getComputedStyle(l).opacity === 0; }, null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.evaluate(W_STRONIE);

    for (const [okno, kod] of Object.entries(OKNA)) {
      try { await page.evaluate((k) => { const g = window.__game.scene.getScene('game'), ui = window.__game.scene.getScene('ui'); void g; void ui; eval(k); }, kod); } catch (e) { console.log(nazwaEkranu, okno, 'BŁĄD', e.message.split('\n')[0]); }
      await page.waitForTimeout(okno === 'awans' ? 1200 : 900);
      const u = okno === 'gazeta' ? [] : await page.evaluate(UCIETE);
      await page.screenshot({ path: `work/font/${nazwaEkranu}-${okno}.png` });
      if (u.length) console.log(nazwaEkranu, okno, u.join(' | '));
      await page.evaluate(() => { const g = window.__game, ui = g.scene.getScene('ui'); ui.closeDialog?.();
        for (const el of [...document.body.children]) if (el.id && /^(character|minimap|shop|alchemist|gazeta|prompt|brag|powrot|music-settings|codecard|chest|quit-ask|tablica)$/.test(el.id)) el.remove();
        for (const el of [...document.querySelectorAll('.m-screen,dialog')]) if (el.id !== 'loading-map') el.remove();
        if (!g.loop.running) g.loop.wake(); if (g.scene.isPaused('game')) g.scene.resume('game'); });
      await page.waitForTimeout(250);
    }
    if (bledy.length) console.log(nazwaEkranu, 'błędy', [...new Set(bledy)].slice(0, 5));
}));
await browser.close();
