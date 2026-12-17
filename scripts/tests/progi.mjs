import assert from 'node:assert/strict';
import { CityMap, PX_PER_M as m } from '../../src/map/CityMap.ts';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { localFalls } = await server.ssrLoadModule('/src/map/progi.ts');
  const data = JSON.parse((await import('node:fs')).readFileSync('src/map/wodospady.json'));
  const sites = [[49.2141556, 20.0439611]];
  for (const arr of Object.values(data))
    for (let i = 0; i < arr.length; i += 3)
      if (arr[i + 2] > 0 && arr[i] > 63 && arr[i + 1] < 0 && sites.length < 5) sites.push([arr[i], arr[i + 1]]);
  assert.ok(sites.length > 1);
  for (const [lat, lon] of sites) {
    const c = CityMap.world('w:test', { lat, lon }, () => async () => ({ a: [], b: [], l: [] }));
    c.tileSet = null;
    c.addLine(5, 'stream', 0, [0, 80, 0, -160], 0);
    c.addLine(6, 'path', 0, [32, 80, 0, -160], 0);
    c.waterfalls = localFalls(c, 0, 0, m);
    const lip = c.waterfalls.find((f) => Math.hypot(f.x, f.y) < m);
    assert.ok(lip);
    for (const f of c.waterfalls.filter((f) => Math.hypot(f.x, f.y) < 10 * m)) {
      assert.ok(c.atFall(f.x, f.y));
      assert.equal(c.atFall(f.x, f.y, 1), false);
      for (const dir of [-1, 1])
        for (const offset of [-1.5, 0, 1.5]) {
          let hit = false;
          for (let j = 0; j <= 18; j++) {
            const d = (j - 9) * dir * 0.5 * m;
            if (!c.heroFree(f.x + offset * m * f.vy + f.vx * d, f.y - offset * m * f.vx + f.vy * d, 2, 1.5)) {
              hit = true;
              break;
            }
          }
          assert.ok(hit);
        }
    }
    assert.ok(c.heroFree(16 * m, 0, 2, 1.5));
    c.addLine(7, 'path', 1, [-32, 0, 64, 0], 0);
    assert.ok(c.heroFree(0, 0, 2, 1.5));
    console.log(lat, lon, 'blocked, alternate level + path free');
  }
  const plain = CityMap.world('w:test', { lat: 0, lon: 0 }, () => async () => ({}));
  plain.terrain = { heightAt: (x, y) => 1000 - y };
  plain.addLine(1, 'stream', 0, [0, 120, 0, -240], 0);
  assert.equal(localFalls(plain, 0, 0, m).length, 0);
  plain.tileSet = null;
  Object.assign(plain.terrain, { slopeAt: () => 1.5, maxSlope: 1, rockOnlyPaths: true });
  assert.equal(plain.heroFree(0, 0, 2, 1.5), true, 'steep stream without a mapped fall');
  assert.equal(plain.heroFree(10*m, 0, 2, 1.5), false, 'dry cliff still blocks');
  plain.addArea(44, 'rock', [[-10,-10,20,0,0,20,-20,0]]);
  assert.equal(plain.heroFree(0, 0, 2, 1.5), false, 'actual rock still blocks');
} finally {
  await server.close();
}
