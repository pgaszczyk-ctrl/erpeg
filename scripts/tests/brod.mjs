import assert from 'node:assert/strict';
import { CityMap, PX_PER_M as m, wadeFactor } from '../../src/map/CityMap.ts';
const rect = (x, y, w, h) => [x, y, w, 0, 0, h, -w, 0];
const strip = (x, w) => ['water', rect(x, 120, w, 160)];
function river(areas, lines = []) {
  return new CityMap({
    unitsPerM: 1,
    w: 400,
    h: 400,
    bounds: { minLat: 0, maxLat: 1, minLon: 0, maxLon: 1 },
    boundary: [rect(0, 0, 400, 400)],
    areas,
    lines,
    buildings: [],
  });
}
assert.deepEqual([0, 2, 2.1, 4, 4.1, 8, 8.00001].map(wadeFactor), [1, 0.35, 0.18, 0.18, 0.1, 0.1, 0]);
for (const width of [12, 16, 18])
  for (const direction of [1, -1])
    for (const angle of [0, Math.PI / 4]) {
      const x0 = 199.123456789;
      const map = river([strip(x0, width)]);
      const free = (x, y) => map.heroFree(x, y, 2, 1.5);
      assert.equal(free((x0 + width / 2) * m, 200 * m), width <= 16);
      let x = (x0 + (direction < 0 ? width : 0)) * m,
        y = 200 * m,
        seconds = 0;
      const walk = (sign, speed, dt) => {
        const length = speed * dt * m,
          n = Math.ceil(length);
        for (let i = 0; i < n; i++) {
          const step = ((sign * length) / n) * wadeFactor(map.waterDepth(x, y));
          const a = x + Math.cos(angle) * step,
            b = y + Math.sin(angle) * step;
          if (!free(a, b)) return false;
          x = a;
          y = b;
        }
        return true;
      };
      const run = (sign) => {
        while (x / m >= x0 - 1e-10 && x / m <= x0 + width + 1e-10 && seconds < 30) {
          seconds += 1 / 60;
          if (!walk(sign, 60 / 3.6, 1 / 60)) return false;
        }
        return true;
      };
      assert.equal(run(direction), width <= 16);
      if (width > 16) {
        assert.equal(walk(direction, 9 / 0.34, 0.34), false);
        assert.ok(Math.abs(x / m - x0 - width / 2) >= 1 - 1e-6);
        assert.equal(run(-direction), true);
      } else {
        const expected = (4 / 0.35 + 4 / 0.18 + (width - 8) / 0.1) / (60 / 3.6) / Math.cos(angle);
        assert.ok(Math.abs(seconds - expected) < 0.09);
      }
      console.log(
        width,
        direction,
        angle ? 'diagonal' : 'straight',
        seconds.toFixed(3),
        width > 16 ? 'blocked + retreat' : 'crossed',
      );
    }
const seam = river([strip(192, 8), strip(200, 8)]);
assert.ok(Math.abs(seam.waterDepth(200 * m, 200 * m) - 8) < 1e-8);
assert.equal(seam.waterDepth(200 * m, 200 * m, 1), 0);
assert.equal(seam.waterDepth(200 * m, 200 * m, -1), 0);
assert.equal(river([strip(191, 18)], [['path', 1, [150, 200, 100, 0], 0]]).waterDepth(200 * m, 200 * m), 0);
assert.equal(river([strip(191, 18)], [['major', 9, [150, 200, 100, 0], 0]]).heroFree(200 * m, 200 * m, 2, 1.5), false);
const creek = river([], [['stream', 0, [200, 100, 0, 200], 0]]);
assert.equal(creek.waterDepth(200 * m, 200 * m), 1.5);
assert.ok(creek.heroFree(200 * m, 200 * m, 2, 1.5));
