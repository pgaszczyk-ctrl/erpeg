// Bundle with rolldown --platform node --format esm. Use local OSM samples only.
import assert from 'node:assert/strict';
import { surface } from './world-f2';
import { skosDomu } from '../../src/map/szyldDomu';
import { PX_PER_M } from '../../src/map/CityMap';

for (const [name, lat, lon] of [['berlin', 52.52, 13.405], ['lublin', 51.248, 22.566]] as const) {
  const map = await surface(name, lat, lon, 400);
  const tilts = new Set<number>();
  for (const b of map.buildings.slice(0,200)) {
    const d = map.entranceOf(b);
    const road = map.kierunekDrogi(d.x,d.y,45 * PX_PER_M);
    if (!road) continue;
    const {dx,dy} = road;
    for (let q = 0; q < 4; q++) {
      const t = skosDomu(road,q);
      assert(Math.abs(t) <= .38);
      assert.equal(t, skosDomu({dx:-dx,dy:-dy},q));
      assert.equal(t, skosDomu(road,q+2));
      tilts.add(t);
    }
  }
  assert(tilts.size > 4);
  console.log(name, 'distinct slopes', tilts.size);
}
