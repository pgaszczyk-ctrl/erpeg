// node scripts/tests/kamera-marsz.mjs
import assert from 'node:assert/strict';
import { rolldown } from 'rolldown';

const bundle = await rolldown({ input: 'src/ruch.ts', platform: 'node' });
const { output } = await bundle.generate({ format: 'esm' });
await bundle.close();
const { DynamikaRuchu } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));

let ogranicz = false, wolna = true;
globalThis.window = { matchMedia: () => ({ matches: ogranicz }) };
const cam = {
  width: 1000, height: 800, zoomX: 4, zoomY: 4,
  setFollowOffset(x, y) { this.x = -x; this.y = -y; },
};
const ruch = new DynamikaRuchu({ cameras: { main: cam } }, { kameraWolna: () => wolna });
const p = { speed: 40 };
const srodek = () => assert.equal(Math.hypot(cam.x, cam.y), 0);

for (const fps of [20, 30, 60, 120]) {
  const marsz = (sekundy, stopnie) => {
    const kat = (stopnie ?? 0) * Math.PI / 180;
    const d = stopnie === null ? 0 : p.speed / fps;
    for (let i = 0; i < Math.round(sekundy * fps); i++)
      ruch.kamera(p, 1 / fps, { x: d * Math.cos(kat), y: d * Math.sin(kat) });
  };
  ruch.zeruj();
  // Krótkie odcinki, cofnięcie, przerwa, łagodny łuk i skos.
  for (const kat of [0, 45, 90, 270, null, 0, 10, 20, 30, 40, 50, 60]) {
    marsz(.2, kat);
    srodek();
  }
  marsz(.75, 135);
  srodek();
  marsz(.15, 135);
  assert(cam.x < 0 && Math.abs(cam.x + cam.y) < 1e-8);
  ruch.zeruj();
  for (const kat of [0, 7, -6, 9, 0]) marsz(.2, kat);
  assert(cam.x > 0 && Math.abs(cam.y) < .16 * cam.x);
  marsz(2, 0);
  assert(cam.x > 23 && cam.x <= 24);
  const przed = cam.x;
  marsz(.7, 90);
  assert(cam.x > 0 && cam.x < przed && Math.abs(cam.y) < .01);
  marsz(.3, 90);
  assert(cam.y > 0);
  const po = Math.hypot(cam.x, cam.y);
  marsz(.5, null);
  assert(Math.hypot(cam.x, cam.y) < po);
  ruch.zeruj();
  marsz(.6, 0);
  marsz(.1, null);
  marsz(.6, 0);
  srodek();
  ogranicz = true;
  marsz(2, 0);
  ogranicz = false;
  marsz(.5, 0);
  wolna = false;
  marsz(2, 0);
  wolna = true;
  marsz(.5, 0);
  srodek();
  console.log('PASS kamera', fps, 'fps');
}
