// Plansza zbliżeń kamieni milowych (typy × ozdoby/bez × 1–2 nazwy × klimaty), rysowana kodem gry.
// Uruchom: npm run build && npx vite preview --port 4173 & node scripts/tests/kamienie-plansza.mjs [plik.png]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] ?? 'work/kamienie/plansza.png';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
await page.route('**/rest/v1/rpc/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
await page.goto(`http://127.0.0.1:${process.env.PORT ?? 4173}/?lang=pl`);
await page.waitForFunction(() => !!window.__rysujKamien, null, { timeout: 120000 });
await page.evaluate(() => {
  const R = window.__rysujKamien;
  const W2 = [{ tekst: 'Garbów 5 km', kier: 5 }, { tekst: 'Sieprawki 3 km', kier: 1 }];
  const W1 = [{ tekst: 'Nałęczów 12 km', kier: 6 }];
  const WD = [{ tekst: 'Szczebrzeszyn 27 km', kier: 4 }, { tekst: 'Łódź 140 km', kier: 0 }];
  const zest = [];
  for (const typ of ['slupek', 'glaz', 'plyta']) for (const zd of [true, false]) zest.push([typ, 'umiarkowany', 11 + zest.length, zd ? W2 : W1, zd]);
  zest.push(['plyta', 'suchy', 3, WD, true], ['glaz', 'afryka', 5, W2, false], ['slupek', 'polnoc', 7, WD, true], ['plyta', 'srodziemnomorski', 9, W1, false]);
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#cfc6b6;display:flex;flex-wrap:wrap;gap:14px;padding:14px;align-items:flex-end';
  for (const z of zest) { const { canvas } = R(...z); canvas.style.cssText = `width:${canvas.width * 3}px;image-rendering:pixelated`; box.append(canvas); }
  document.body.append(box);
});
await page.waitForTimeout(300);
await page.screenshot({ path: out });
await browser.close();
console.log('ok', out);
