// Run with Vite preview on PORT. No real accounts or native install dialogs.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const host = 'http://127.0.0.1:' + (process.env.PORT || 4246);
const out = process.env.OUT || 'work/install';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--disable-webgl'] });
const errors = [];
async function open(device, lang, mode = '', width = 390, height = 844) {
  const page = await browser.newPage({ ...devices[device], viewport: {width, height}, deviceScaleFactor: 1 });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(host + '/') ? r.continue() : r.fulfill({ json: [] }));
  await page.addInitScript(mode => {
    if (mode === 'ios') Object.defineProperty(navigator, 'standalone', { value: true });
    const media = window.matchMedia.bind(window);
    window.matchMedia = q => mode === 'app' && q.includes('display-mode: fullscreen') ? {matches:true} : media(q);
    window.calls = [];
    Element.prototype.requestFullscreen = async () => { window.calls.push('fullscreen'); };
    window.offer = outcome => {
      const event = new Event('beforeinstallprompt', {cancelable:true});
      event.prompt = async () => {
        window.calls.push(navigator.userActivation.isActive ? 'prompt' : 'no gesture');
        if (outcome === 'error') throw Error('expired');
      };
      event.userChoice = Promise.resolve({outcome});
      return !window.dispatchEvent(event);
    };
  }, mode);
  await page.goto(host + '/?lang=' + lang);
  await page.waitForSelector('#menu .m-box');
  return page;
}
const dialog = '#instalacja';
const link = '[data-install-link]';
const primary = dialog + ' .m-primary';
async function fits(p) {
  assert(await p.locator(dialog).evaluate(d => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight &&
    [...d.querySelectorAll('button')].every(b => b.getBoundingClientRect().bottom <= innerHeight)));
}
try {
  const p = await open('iPhone 13', 'pl');
  await p.waitForSelector(dialog);
  await fits(p);
  assert.equal(await p.textContent(dialog+' h2'), 'Graj na pełnym ekranie!');
  await p.screenshot({path:out+'/start.png'});
  await p.tap(primary);
  await p.tap(dialog+' footer button:nth-child(2)');
  for (const [i, title] of ['Udostępnij','Do ekranu głównego','Otwórz jako aplikację www','Dodaj','Uruchom Exp-lore'].entries()) {
    if (i) await p.tap('[aria-label="Następny krok"]');
    assert.equal(await p.textContent(dialog+' h2'), title);
    await fits(p);
    await p.screenshot({path:out+'/step'+i+'.png'});
  }
  await p.tap(primary);
  await p.reload();
  await p.waitForSelector(link);
  assert.equal(await p.locator(dialog).count(), 0);
  await p.tap(link);
  assert.equal(await p.textContent(dialog+' h2'), 'Udostępnij');
  assert.deepEqual(await p.evaluate(()=>window.calls), []);
  await p.close();
  console.log('iOS PL steps, reload, menu OK');
  for (const [w,h] of [[320,568],[568,320]]) {
    const q = await open('iPhone 13','en','',w,h);
    await fits(q);
    await q.tap(primary);
    assert.equal(await q.textContent(dialog+' h2'), 'Share');
    await fits(q);
    await q.tap('[aria-label="Next step"]');
    await q.tap('[aria-label="Next step"]');
    await fits(q);
    await q.screenshot({path:out+'/small'+w+'.png'});
    await q.close();
  }
  console.log('EN 320x568, 568x320 OK');
  const a = await open('Pixel 5','en');
  assert(await a.evaluate(()=>window.offer('dismissed')));
  await a.tap(primary);
  await a.waitForSelector(dialog,{state:'detached'});
  assert.deepEqual(await a.evaluate(()=>window.calls), ['prompt']);
  await a.tap(link);
  assert.match(await a.textContent(dialog+' p'), /Install app/);
  await a.tap(primary);
  await a.evaluate(()=>window.offer('error'));
  await a.tap(link);
  assert.match(await a.textContent(dialog+' p'), /Install app/);
  await a.tap(primary);
  await a.evaluate(()=>window.offer('accepted'));
  await a.tap(link);
  assert.equal(await a.textContent(dialog+' h2'),'Ready!');
  assert.deepEqual(await a.evaluate(()=>window.calls), ['prompt','prompt','prompt']);
  await a.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));
  assert.equal(await a.isVisible(link),false);
  await a.close();
  console.log('Android cancellation, missing/expired offer, retry, acceptance OK');
  const later = await open('Pixel 5','pl');
  await later.getByText('Później',{exact:true}).tap();
  await later.waitForSelector(dialog,{state:'detached'});
  await later.getByRole('button', {name:/Nowa postać|Podgląd kreatora/}).tap();
  await later.waitForSelector('.m-warianty');
  assert.equal(await later.locator(dialog).count(),0);
  assert((await later.evaluate(()=>window.calls)).includes('fullscreen'));
  await later.close();
  for (const mode of ['ios','app','desktop']) {
    const b = await open(mode === 'ios' ? 'iPhone 13' : mode === 'app' ? 'Pixel 5' : 'Desktop Chrome','pl',mode);
    assert.equal(await b.locator(dialog).count(),0);
    if (mode !== 'desktop') {
      assert.equal(await b.locator(link).count(),0);
      assert(await b.evaluate(()=>document.documentElement.classList.contains('exp-obrot')));
      await b.setViewportSize({width:844,height:390});
      await b.waitForFunction(()=>!document.documentElement.classList.contains('exp-obrot'));
      assert.deepEqual(await b.evaluate(()=>window.calls),[]);
    }
    await b.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Later, character form, fullscreen recovery, app modes and desktop OK');
} finally { await browser.close(); }
