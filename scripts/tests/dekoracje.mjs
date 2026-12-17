// node scripts/tests/dekoracje.mjs after npm run map. No network or player account.
import { build } from 'vite';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    outDir: '.cache/dekoracje',
    lib: {
      entry: {
        map: 'src/map/CityMap.ts',
        yards: 'src/map/podworka.ts',
        art: 'src/map/sznurki.ts',
        boards: 'src/map/oznaczenia.ts',
      },
      formats: ['es'],
      fileName: (_format, name) => name + '.mjs',
    },
  },
});
const { CityMap } = await import('../../.cache/dekoracje/map.mjs');
const { podworka } = await import('../../.cache/dekoracje/yards.mjs');
const { wiatr } = await import('../../.cache/dekoracje/art.mjs');
const { rzutTablicy } = await import('../../.cache/dekoracje/boards.mjs');
const load = (p) => JSON.parse(readFileSync('public/map/' + p));
const m = new CityMap(load('lublin.json'));
const prev = globalThis.fetch;
try {
  globalThis.fetch = async (url) => ({ ok: true, json: () => load('lublin/' + url.split('/').pop()) });
  await m.ensure(9476, 12185, 2800);
} finally {
  globalThis.fetch = prev;
}
let lines = 0,
  fences = 0;
const seen = new Set();
for (let i = 15; i <= 21; i++)
  for (let j = 21; j <= 26; j++) {
    const plan = (trees = [], pipes = [], extras = []) => podworka(m, i * 512, j * 512, 512, trees, pipes, 2, extras);
    const a = plan();
    assert.deepEqual(plan(), a);
    assert(a.length <= 5);
    for (const p of a) {
      const key = p.x + ',' + p.y;
      assert(!seen.has(key));
      seen.add(key);
      if (p.plot) fences++;
      else lines++;
      assert(!m.places.some(({ door }) => Math.hypot(door.x - p.x, door.y - p.y) < 62));
      assert(!m.przyOdkryciu(p.x, p.y));
      for (let n = -20; n <= 20; n++) {
        const x = p.x + (p.dx * n) / 20,
          y = p.y + (p.dy * n) / 20;
        assert(!m.nearPath(x, y) && !m.isBlocked(x, y) && !m.buildingWithin(x, y, 4), key);
      }
      const absent = (arr) => !arr.some((o) => o.x === p.x && o.y === p.y);
      assert(absent(plan([{ x: p.x * 2, y: p.y * 2 }])));
      assert(absent(plan([], [{ pts: [2 * p.x - 10, 2 * p.y, 2 * p.x + 10, 2 * p.y] }])));
      assert(absent(plan([], [], [{ x: p.x + p.dx, y: p.y + p.dy }])));
    }
  }
assert(lines > 0 && fences > 0);
const frame = [];
const img = {
  visible: true,
  setVisible(v) {
    this.visible = v;
  },
  setFrame(k) {
    frame.push(k);
  },
};
const o = { img, p: { x: 50, y: 50, seed: 0, plot: false }, q: 0, frame: 0 };
const cam = { left: 0, right: 100, top: 0, bottom: 100 };
wiatr(o, 320, 0, { ...cam, left: 200, right: 300 }, 4);
assert(!img.visible && !frame.length);
wiatr(o, 320, 0, cam, 4);
assert(img.visible && frame[0] === 'f1');
wiatr(o, 650, 0, cam, 4);
assert.deepEqual(frame, ['f1', 'f2']);
o.p.plot = true;
wiatr(o, 1000, 0, cam, 4);
assert.equal(frame.length, 2);
for (let axis = 0; axis < 4; axis++) {
  const a = rzutTablicy(axis, 0),
    b = rzutTablicy(axis, 1);
  assert.equal(a.side, rzutTablicy(axis, 2).side);
  assert(a.rise(44) * b.rise(44) < 0);
}
console.log('42 chunks, candidate spans before trees and pipes', { lines, fences });
