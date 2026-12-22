// Isolate the real character panel from expensive terrain rendering. No login or save requests.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.env.PANEL_OUT || 'work/podstawy-postaci';
await mkdir(out, { recursive: true });
const port = Number(process.env.PORT || 4491);
const host = 'http://127.0.0.1:' + port;
// Build separately so that the bundler's working memory is released before Chromium opens.
const buildOnly = process.argv[2] === '--build-panel';
const outDir = buildOnly ? process.argv[3] : await mkdtemp(join(tmpdir(), 'postac-'));
if (buildOnly) await (await import('vite')).build({
  logLevel: 'error',
  plugins: [{
    name: 'local-trunk-fixture', enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/main.ts')) return;
      // Preserve the game's import order, including the Player/quests dependency cycle.
      const start = code.indexOf('const game = new Phaser.Game(');
      assert(start > 0);
      return code.slice(0, start) + 'if (!location.search.includes("panel=1")) {' + code.slice(start) + `
        }
        import { poczatekSesji } from './quests';
        import { ustawObrot } from './obrot';
        import { toggleCharacter } from './ui/character';
        document.querySelector('#loading-map').hidden = true;
        ustawObrot(innerWidth < innerHeight);
        session.immortal = true;
        session.exp = 400;
        poczatekSesji.t = Date.now();
        gear.bag = [{item:'siekiera'}, {item:'mlot_burzowy'}, {item:'mlot_dwureczny'}, {item:'rope_dart'},
          {goods:'owoce', counts:{jablko:4, sliwka:8}}];
        gear.equip.bron = 'miecz_rekruta';
        gear.equip.dystans = null;
        window.__gear = gear;
        toggleCharacter({page:'eq', hp:7, maxHp:12, fruitPerHeal:10, onChange(){}, eat:()=>9, quests:()=>[], onClose(){}, toggleArrow(){}});
      `;
    }
  }],
  build: { outDir, copyPublicDir:false, reportCompressedSize:false },
});
if (buildOnly) process.exit(0);
execFileSync(process.execPath, [process.argv[1], '--build-panel', outDir], {stdio:'inherit'});
const server = await (await import('vite')).preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port, strictPort: true },
});
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE,
  args: ['--no-sandbox','--disable-gpu','--no-zygote','--num-raster-threads=1','--enable-low-end-device-mode','--disable-gpu-compositing'],
});
try {
  for (const [width, height, lang] of [[1024,768,'pl'],[1920,1080,'pl'],[1366,768,'en'],[1280,720,'pl'],[864,390,'pl'],[390,844,'en']]) {
    const mobile = width <= 960;
    const page = await browser.newPage({ viewport: { width, height }, locale: lang, isMobile: mobile, hasTouch: mobile });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    await page.route('**/*', r => {
      const url = new URL(r.request().url());
      if (url.origin !== host) return r.abort();
      if (url.pathname === '/' || url.pathname.startsWith('/assets/')) return r.continue();
      if (!/^\/[a-zA-Z0-9_./-]+$/.test(url.pathname)) return r.abort();
      return r.fulfill({ path: './public' + url.pathname }).catch(() => r.abort());
    });
    await page.goto(host + '/?panel=1&lang=' + lang);
    await page.locator('#character').waitFor({timeout:8000});
    await page.evaluate(() => document.fonts.ready);
    const click = async sel => mobile ? page.locator(sel).tap() : page.locator(sel).click();
    await click('#character [data-zone=bag][data-key="1"]');
    await page.evaluate(() => Promise.all(Array.from(document.querySelectorAll('#character img'), img => img.decode().catch(() => null))));
    await page.screenshot({path:out + '/' + width + '.png'});
    const sizes = await page.evaluate(() => {
      const find = sel => document.querySelector('#character ' + sel);
      const body = find('.k-body'), card = find('.k-card'), bag = find('[data-zone=bag]'), doll = find('[data-zone=eq]');
      return { overflow: body.scrollWidth - body.clientWidth, width: find('.k-box').offsetWidth,
        card: card.offsetHeight, bag: bag.offsetWidth, doll:doll.offsetWidth,
        badge: getComputedStyle(find('.sl-tag')).fontSize, cut: find('.k-styl').getBoundingClientRect().bottom - body.getBoundingClientRect().bottom };
    });
    console.log(width, sizes);
    assert(sizes.overflow <= 1);
    if (!mobile) {
      assert(sizes.width > Math.min(1140,width - 25) && sizes.doll > 54 && sizes.bag > 54 && sizes.card >= 320 && sizes.cut <= 1);
    }
    await click('#character [data-zone=bag][data-key="0"]');
    await click('#character [data-akcja=nos]');
    assert.equal(await page.evaluate(() => window.__gear.equip.bron), 'siekiera');
    await click('#character [data-akcja=plecak]');
    if (mobile) await click('#character [data-strona=stan]');
    const labels = await page.locator('.k-cecha dt').allTextContents();
    assert.deepEqual(labels, lang === 'pl' ? ['Poziom','HP','Krzepa','Skupienie','Celność'] : ['Level','HP','Strength','Focus','Accuracy']);
    assert.equal((await page.locator('.k-cecha dd').nth(1).textContent()).split(' / ')[0], '7');
    assert.equal(await page.locator('.k-szczegoly[open]').count(),0);
    if (mobile) await page.screenshot({path:out + '/' + width + '-stats.png'});
    const first = page.locator('.k-szczegoly summary').first();
    await first.click();
    assert(await page.locator('.k-skill-name').first().isVisible());
    await click('#character .k-level-info ~ .c-btn');
    assert.equal(await page.locator('.k-cecha dd').nth(1).textContent(), '9 / 12');
    assert.equal(await page.locator('.k-szczegoly[open]').count(),1);
    await first.click();
    assert.equal(await page.locator('.k-szczegoly[open]').count(),0);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
  await rm(outDir, {recursive:true,force:true});
}
