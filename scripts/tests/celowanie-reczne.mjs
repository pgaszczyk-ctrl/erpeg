// node --experimental-strip-types scripts/tests/celowanie-reczne.mjs
import assert from 'node:assert/strict';
import { CELOWANIE, CelowanieReczne, roznicaKata, naciagLuku, zasiegNaciagu, szansaZLuku } from '../../src/walka/celowanieReczne.ts';

const kat = a => a * Math.PI / 180;
const dir = a => ({ x: Math.cos(kat(a)), y: Math.sin(kat(a)) });
const blisko = (x, y, tolerancja = 1e-8) => assert.ok(Math.abs(x - y) <= tolerancja, `${x} ≈ ${y}`);

for (const ms of [0, 200, 400, 650, 2000]) {
  const t = Math.min(650, ms) / 650;
  blisko(naciagLuku(ms), t);
  blisko(zasiegNaciagu(100, t), 55 + 45*t);
  blisko(szansaZLuku(0.7,t,true), 0.7+0.3*t);
  blisko(szansaZLuku(0.7,t,false), 0.7+0.15*t);
}
for (const baza of [0.7, 0.8, 1]) {
  for (const trening of [false, true]) blisko(szansaZLuku(baza, 0, trening, true), baza * .9);
}
for (const fps of [30, 60, 120]) {
  const dt = 1 / fps;
  for (const stopnie of [90, 180]) {
    const cel = new CelowanieReczne();
    let klatki = 0;
    do {
      cel.aktualizuj(1, 'luk_rekruta', 'luk', dir(stopnie), dir(0), dt);
      klatki++;
    } while (Math.abs(roznicaKata(cel.poza.kat, kat(stopnie))) > 1e-8);
    blisko(klatki * dt, kat(stopnie) / CELOWANIE.obrotLukuNaS, dt);
    const strzal = cel.pusc(1, 'luk_rekruta');
    blisko(strzal.x, dir(stopnie).x);
    blisko(strzal.y, dir(stopnie).y);
    assert.equal(cel.pusc(1, 'luk_rekruta'), undefined);
  }
  const cel = new CelowanieReczne();
  cel.aktualizuj(7, 'luk_marcina', 'luk', dir(-179), dir(179), dt);
  blisko(cel.poza.kat, kat(-179));
  for (let i = 0; i < fps; i++) cel.predkosc(true, dt);
  blisko(cel.chod, CELOWANIE.chodLuk);
  cel.predkosc(false, dt);
  const predkosc = cel.chod;
  blisko(cel.predkosc(true, 0), predkosc);
  for (let i = 0; i < fps; i++) cel.predkosc(false, dt);
  blisko(cel.chod, 1);
  cel.aktualizuj(8, 'luk_rekruta', 'luk', dir(90), dir(0), dt);
  assert.notDeepEqual(cel.kierunek, dir(90));
  assert.equal(cel.pusc(7, 'luk_marcina'), undefined);
  cel.anuluj();
  assert.equal(cel.poza, undefined);
  assert.equal(cel.kierunek, undefined);
  assert.equal(cel.chod, 1);
}
console.log('celowanie-reczne: 30, 60, 120 FPS, 90°/180°, granica kąta, zwolnienie, anulowanie');
