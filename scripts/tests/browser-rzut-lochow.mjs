// Wygląd podziemi w rzucie budynków i otwory zamiast schodów (src/loch/rzut.ts, otwory.ts): wchodzi po kolei do podanych
// lochów w prawdziwej grze, sprawdza wyjście i zejście, robi zdjęcia do work/rzut/.
// Uruchom: VITE_TEST=1 npx vite build --outDir dist-test && node scripts/tests/browser-rzut-lochow.mjs   (TELEFON=1, CO=kanal,norka…, PORT=)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', PORT = Number(process.env.PORT || 4198), LL = ':51.24780:22.56780';
const LOCHY = {
  krypta: ['krypta:4' + LL, 0], podziemia: ['podziemia:4' + LL, 0], jaskinia: ['jaskinia:4' + LL, 1], jaskinia2: ['jaskinia:4' + LL + ':p2', 1], kopalnia: ['kopalnia:9' + LL + ':kd', 1],
  marmur: ['krypta:3' + LL + ':p6', 0], dom: ['dom:21' + LL + ':h1c31', 0], piwnica: ['dom:21' + LL + ':h1c31:p0', 0],
  podDomem: ['dom:21' + LL + ':h1c31:g1:p0', 1], sciana: ['krypta:3' + LL + ':p5', 0],
  kanal: ['kanal:podziemia:7' + LL + ':p3', 1], norka: ['norka:jaskinia:3' + LL + ':p3', 1], tunel: ['tunel:jaskinia:11' + LL + ':p4', 1], jama: ['jama:jaskinia:5' + LL + ':p4', 1], melina: ['melina:dom:9' + LL + ':p3', 0],
};
const co = (process.env.CO || Object.keys(LOCHY).join()).split(',');
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist-test' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
await mkdir('work/rzut', { recursive: true });
try {
  const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 960, height: 620 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  await context.route('**/*.supabase.co/**', r => {
    const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
    if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, exp: 4000, dead: false, age: 12, konto: true,
      save: { wersjaExp: 2, coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'zelazny' } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game', 'save_game_v2'].includes(name)) body = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
    if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
  });
  await zapamietaj(context);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
  await page.goto(`http://127.0.0.1:${PORT}/?lang=${process.env.JEZYK || 'pl'}&pogoda=czysto&ostrosc=1&nabor=0&przejete=0&forty=0&siedliska=0`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 90000 });
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); window.__session.immortal = true; s.zejdzDoLochu({ id: 'proba', rodzaj: 'krypta', x: s.player.x, y: s.player.y, seed: 1 }); });
  const gotowe = id => page.waitForFunction(id => { const s = window.__game.scene.getScene('game'); return s?.loch && (!id || s.city.id === id) && !s.travelling && s.player && document.getElementById('loading-map')?.hidden !== false; }, id, { timeout: 45000 });
  await gotowe(null);
  for (const k of co) {
    const [id, otwory] = LOCHY[k];
    await page.evaluate(id => { const s = window.__game.scene.getScene('game'); s.przejdzPoziom(s.loch.plan.poziom + 1, id); }, 'loch:' + id);
    await gotowe('loch:' + id);
    const zdjecie = async (nazwa, gdzie) => {
      await page.evaluate(gdzie => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; for (const e of s.enemies) e.peaceful = true;
        const q = gdzie && s.loch[gdzie]; if (!q) return; const p = [[0, 26], [26, 0], [-26, 0], [0, -26], [0, 18], [18, 12]].map(([a, b]) => ({ x: q.x + a, y: q.y + b })).find(p => { const l = s.loch.plan; return l.siatka[Math.floor(p.y / l.T) * l.w + Math.floor(p.x / l.T)] === 1 && s.city.isFree(p.x, p.y, 4, 4); }); if (p) { s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); } }, gdzie);
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `work/rzut/${phone ? 'tel' : 'pc'}-${k}-${nazwa}.png` });
    };
    await zdjecie('wejscie', 'schody');
    const d = await page.evaluate(() => { const s = window.__game.scene.getScene('game'), l = s.loch, t = k => s.textures.exists(k), sc = l.schody, z = l.zejscie;
      return { otwory: l.otwory, gora: t('loch-otwor-gora'), dol: t('loch-otwor-dol'), zejscie: !!z, przyG: l.przy(sc.x, sc.y), przyD: z && l.przy(z.x, z.y), ms: Math.round(window.__czasLochu), wyrwa: !!l.wyrwa }; });
    assert.equal(d.otwory, !!otwory, k + ': otwory'); assert.equal(d.przyG, 'schody', k + ': wyjście pod ręką');
    if (otwory) assert.ok(d.gora, k + ': kopiec z liną');
    if (otwory && d.zejscie) { assert.ok(d.dol, k + ': dziura w dół'); assert.equal(d.przyD, 'zejscie'); }
    if (k === 'sciana') { await page.evaluate(() => { const s = window.__game.scene.getScene('game'), u = s.loch.plan.ukryte, q = s.loch.px(u.x, u.y + 3); s.player.setPosition(q.x, q.y); }); await zdjecie('ukryta');
      const odkryte = await page.evaluate(() => { const s = window.__game.scene.getScene('game'), l = s.loch, u = l.plan.ukryte, q = l.px(u.x, u.y); let n = 0; while (!l.zejscie && n < 9) { l.uderzSciane(q.x, q.y); n++; } return n; });
      assert.equal(odkryte, 3, 'ściana pada po trzech ciosach'); await zdjecie('odkryta'); }
    if (d.zejscie) await zdjecie('zejscie', 'zejscie');
    console.log(k, JSON.stringify(d));
  }
  assert.deepEqual(errors, []);
  console.log('OK');
} finally { await browser.close(); await server.close(); }
