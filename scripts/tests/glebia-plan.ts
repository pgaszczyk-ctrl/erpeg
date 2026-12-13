// Wielopoziomowe podziemia (etap 5, src/loch/glebia.ts): piwnice prawdziwych zajętych domów Lublina – wyrwa
// osiągalna od schodów, jaskinia pod domem z tym samym układem przy każdym wczytaniu, poziomy −2…−5 spójne,
// zejścia i schody osiągalne, szyb na jednym poziomie, skrzynia na ostatnim, klasa rośnie, id w obie strony.
// Uruchom: node scripts/tests/glebia-plan.mjs (potrzebuje .cache/lublin-full.json)
import { readFileSync } from 'node:fs';
import { CityMap } from '../../src/map/CityMap';
import { Przejecia, ustawDzienPrzejec } from '../../src/przejete';
import { cechyDomu, zapamietajObrys } from '../../src/loch/dom';
import { podloga, type PlanLochu } from '../../src/loch/plan';
import { czytajIdLochu, idGlebi, idLochu, idPoziomu, mapaLochu } from '../../src/loch/mapa';
import { poziomSzybu, poziomyGlebi, wyrwaDomu } from '../../src/loch/glebia';
import { GLEBIA, klasaGlebi } from '../../src/content/lochy';

const city = new CityMap(JSON.parse(readFileSync('.cache/lublin-full.json', 'utf8')));
let zle = 0, piwnic = 0, wyrw = 0, poziomow = 0, szybow = 0;
const blad = (...a: unknown[]) => { console.log('BŁĄD', ...a); zle++; };
const osiagalne = (p: PlanLochu, s: { x: number; y: number }) => {
  const d = new Uint8Array(p.w * p.h), q = [s.y * p.w + s.x];
  d[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % p.w, y = (c - x) / p.w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (podloga(p, nx, ny) && !d[ny * p.w + nx]) { d[ny * p.w + nx] = 1; q.push(ny * p.w + nx); } } }
  return (t: { x: number; y: number }) => !!d[t.y * p.w + t.x];
};
const t0 = performance.now();
for (let dzien = 1; dzien <= 8; dzien++) {
  ustawDzienPrzejec(`2026-12-${dzien}`);
  for (const x of new Przejecia(city).policz({ x0: city.minX, y0: city.minY, x1: city.width, y1: city.height })) {
    const b = x.b, seed = b.id * 7919 + dzien;
    const c = { ...cechyDomu(seed, 1), piwnica: true };
    zapamietajObrys(seed, b.rings, city.entranceOf(b));
    const ll = city.toLatLon(b.cx ?? b.rings[0][0], b.cy ?? b.rings[0][1]);
    const dom = { frakcja: x.frakcja, ...c };
    const idDomu = idLochu({ rodzaj: 'dom', seed, lat: ll.lat, lon: ll.lon, dom });
    const idPiw = idPoziomu(idDomu, 0);
    piwnic++;
    const piw = mapaLochu(idPiw).loch!;
    const ma = wyrwaDomu(seed, true);
    if (!ma) { if (piw.wyrwa) blad(seed, 'wyrwa bez losu'); continue; }
    wyrw++;
    if (!piw.wyrwa) { blad(seed, 'brak miejsca na wyrwę'); continue; }
    if (!osiagalne(piw, piw.schody)(piw.wyrwa)) blad(seed, 'wyrwa nieosiągalna');
    if (Math.hypot(piw.wyrwa.x - piw.schody.x, piw.wyrwa.y - piw.schody.y) < 3) blad(seed, 'wyrwa przy schodach');
    const K = poziomyGlebi(seed);
    if (K < GLEBIA.poziomy[0] || K > GLEBIA.poziomy[1]) blad(seed, 'poziomów', K);
    let maSzyb = 0;
    for (let g = 1; g <= K; g++) {
      const id = idGlebi(idPiw, g);
      const l = czytajIdLochu(id);
      if (l?.glebia !== g || l.seed !== seed || l.dom?.klasa !== c.klasa) blad(seed, 'id', id);
      if (idLochu(l!) !== id) blad(seed, 'id w obie strony', id);
      const p = mapaLochu(id).loch!, p2 = mapaLochu(id).loch!;
      poziomow++;
      if (p.siatka.length !== p2.siatka.length || p.siatka.some((v, i) => v !== p2.siatka[i]) || JSON.stringify(p.szyb) !== JSON.stringify(p2.szyb)) blad(seed, g, 'inny układ przy drugim wczytaniu');
      if (p.rodzaj !== 'jaskinia' || p.podDomem?.g !== g) blad(seed, g, 'to nie jaskinia pod domem');
      if (p.klasa !== klasaGlebi(c.klasa, g)) blad(seed, g, 'klasa', p.klasa);
      const ok = osiagalne(p, p.schody);
      if (!ok(p.start)) blad(seed, g, 'start nieosiągalny');
      if ((g < K) !== !!p.zejscie) blad(seed, g, 'zejście', !!p.zejscie);
      if (p.zejscie && !ok(p.zejscie)) blad(seed, g, 'zejście nieosiągalne');
      if (p.maSkrzynie !== (g === K)) blad(seed, g, 'skrzynia na złym poziomie');
      if (p.maSkrzynie && !ok(p.skrzynia)) blad(seed, g, 'skrzynia nieosiągalna');
      if (p.szyb) { maSzyb++; szybow++; if (!ok(p.szyb)) blad(seed, g, 'szyb nieosiągalny'); if (g !== poziomSzybu(seed)) blad(seed, g, 'szyb na złym poziomie'); }
      if (idPoziomu(id, g - 1) !== (g === 1 ? idPiw : idGlebi(idPiw, g - 1))) blad(seed, g, 'w górę');
    }
    if (maSzyb !== 1) blad(seed, 'szybów', maSzyb);
  }
}
console.log(`piwnic ${piwnic}, z wyrwą ${wyrw}, poziomów jaskiń ${poziomow}, szybów ${szybow}, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
if (zle) { console.log(`BŁĘDÓW: ${zle}`); process.exit(1); }
console.log('OK');
