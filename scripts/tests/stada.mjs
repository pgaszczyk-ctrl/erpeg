// Isolated terrain fixtures. Test ranges, planning, every stride at 60/15 FPS,
// avoiding roads, water and walls and retaining the group after leaving view.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { CityMap, PX_PER_M as m } from '../../src/map/CityMap.ts';
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { generate, region, simulate, Ground, cell } = await server.ssrLoadModule('/src/map/stada.ts');
  const { StadaGorskie } = await server.ssrLoadModule('/src/map/StadaGorskie.ts');
  const alps = { lat: 46.3, lon: 13.8 },
    island = { lat: 63.532, lon: -19.51 };
  for (const [lat, lon, goat] of [
    [49.214, 20.04, true],
    [46.3, 13.8, true],
    [42.6, 0, true],
    [63.53, -19.51, false],
    [35, 138, false],
    [43, -110, false],
    [-79, 15, false],
  ]) {
    assert.equal(region(lat, lon).chamois, goat, lat + ' ' + lon);
  }
  assert.equal(region(-79, 15).sheep, false);
  const make = (ll, rock) => {
    const c = CityMap.world('w:test', ll, () => async () => ({}));
    c.terrain = {
      revision: 1,
      zoneAt: () => (rock ? 2 : 1),
      zoneHeight: () => 100,
      heightAt: () => 1700,
      slopeAt: () => (rock ? 0.42 : 0.1),
    };
    c.tileSet = null;
    return c;
  };
  const c = make(alps, false);
  c.addLine(90, 'path', 0, [-50, 0, 100, 0], 0);
  c.addLine(91, 'stream', 0, [-50, 20, 100, 0], 0);
  c.addBuilding(1, [[0, -30, 10, 0, 0, 10, -10, 0]], 0, 0, 2);
  for (const goat of [true, false]) {
    const ground = new Ground(c, { x: 0, y: 0 }, goat);
    for (const [x, y] of [
      [0, 0],
      [0, 10 * m],
      [2 * m, -12 * m],
    ])
      assert.ok(!ground.free(x, y));
    assert.ok(!ground.walk({ x: 0, y: 5 * m }, 0, 10 * m));
  }
  for (const [ll, goat] of [
    [alps, true],
    [island, false],
    [alps, false],
  ]) {
    const c = make(ll, goat);
    let largest;
    for (let i = -16; i <= 16; i++)
      for (let j = -16; j <= 16; j++) {
        const h = generate(c, i, j);
        if (!h) continue;
        assert.equal(h.goat, goat);
        const count = h.members.length;
        assert.ok(goat ? count >= 2 && count <= 7 : count >= 8 && count <= 25);
        if (!largest || largest.members.length < count) largest = h;
      }
    assert.ok(largest);
    console.log(ll, goat ? 'chamois' : 'sheep', largest.members.length);
    for (const fps of [15, 60]) {
      const h = largest;
      for (let i = 0; i < fps * 10; i++) {
        simulate(h, 1 / fps, h.x, h.y + (i < fps ? 2 : 140));
        if (i === 1) assert.ok(h.alarm > 0);
        assert.ok(h.members.every((a) => h.ground.free(a.x, a.y)));
      }
      assert.equal(h.alarm, 0);
      assert.ok(h.members.some((a) => a.stride > 1));
    }
    const image = {
      frame: { name: '' },
      setVisible() {
        return this;
      },
      setScale() {
        return this;
      },
      setOrigin() {
        return this;
      },
      setData() {
        return this;
      },
      setFrame() {},
      setAlpha() {
        return this;
      },
      setDepth() {
        return this;
      },
      setPosition() {
        return this;
      },
      destroy() {},
    };
    const v = {
      x: largest.x - 100,
      y: largest.y - 100,
      right: largest.x + 100,
      bottom: largest.y + 100,
      width: 200,
      height: 200,
    };
    const manager = new StadaGorskie(
      { cameras: { main: { worldView: v } }, events: { once() {} }, add: { image: () => image } },
      c,
    );
    const x = largest.x,
      y = largest.y,
      key = Math.floor(x / cell) + ',' + Math.floor(y / cell);
    for (let i = 0; i < 30; i++) manager.update(x, y, i * 100, 100, 0);
    assert.ok(manager.slow > 29);
    const h = manager.active.get(key).herd,
      old = h.time;
    manager.update(x + 3000, y, 3100, 100, 0);
    assert.ok(!manager.active.has(key));
    manager.update(x + 3000, y, 5000, 100, 0);
    assert.equal(h.time, old);
    manager.update(x, y, 6000, 100, 0);
    assert.equal(manager.active.get(key).herd, h);
  }
} finally {
  await server.close();
}
