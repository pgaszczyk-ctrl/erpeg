// Exercise the real fog classes on two small, independent canvases, without loading a city.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, stripTypeScriptTypes } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const source = stripTypeScriptTypes(readFileSync('src/map/Fog.ts', 'utf8'), { mode: 'transform' })
  .replace(/^import .*$/gm, '').replaceAll('export ', '');
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: `
    const MGLA = { odScian: 4 }, WALLS_UP = true, WALL_SKEW = 0.35, wallHeight = b => b.height;
    ${source}
    window.classes = { Explored, FogView };` });
  const result = await page.evaluate(() => {
    const { Explored, FogView } = window.classes;
    const e = new Explored();
    for (const x of [-65, -64, -1, 0, 63, 64]) {
      if (e.hasCell(x, -1)) throw Error('unexpected explored cell');
      e.mark(4 * x, -4);
      if (!e.hasCell(x, -1)) throw Error('miss followed by mark');
    }
    e.load(undefined);
    if (e.hasCell(64, -1)) throw Error('stale cell after load');

    // Isolate the wall layer. Compare reuse with redrawing at every camera position.
    const view = Object.assign(Object.create(FogView.prototype), {
      walls: document.createElement('canvas'), wallsX: 0, wallsY: 0, outlines: new Map(),
    });
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const a = { height: 24, rings: [[10,10, 70,10, 70,60, 10,60]] };
    const b = { height: 16, rings: [[50,50, 130,80, 90,100]] };
    function draw(list, x, w = 100) {
      ctx.clearRect(0, 0, 100, 100);
      view.drawBuildings(ctx, list, x, -10, w, 100);
      return ctx.getImageData(0, 0, w, 100).data;
    }
    if (!draw([a,b], 0).some(Boolean)) throw Error('empty silhouette');
    let max = 0;
    function compare(list, x, w) {
      const actual = draw(list, x, w);
      view.outlines.clear();
      const expected = draw(list, x, w);
      for (let i = 3; i < actual.length; i += 4) max = Math.max(max, Math.abs(actual[i]-expected[i]));
    }
    compare([a,b], 4);
    compare([b,a], -8, 84);
    compare([b], -8);
    b.height = 40;
    compare([b], -8);
    b.rings = a.rings;
    compare([b], -8);
    view.podZiemia = true;
    compare([b], -8);
    compare([b], 48);
    if (draw([], 0).some(Boolean)) throw Error('removed building still present');
    return max;
  });
  assert(result <= 2, 'unexpected alpha difference: ' + result);
  console.log('PASS: fog cache invalidation, maximum alpha delta', result);
} finally {
  await browser.close();
}
