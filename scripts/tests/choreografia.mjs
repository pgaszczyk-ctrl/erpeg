import assert from 'node:assert/strict';
import { renderuj, E, rzutKontaktu } from '../../src/chibi/rysownik.ts';
import { NA_POSTACI } from '../../src/content/naPostaci.ts';
import { RZUTY, petlaLiny, pozaLiny, pozaOburacz, pozaMiecza, sytuacjaCiosu, wybierzCiecie, wybierzStrzal } from '../../src/chibi/choreografia.ts';

const znalezione = new Set();
for (const sytuacja of ['stoi', 'przod', 'bok', 'tyl']) {
  let historia = [];
  for (let i = 0; i < 12; i++) {
    const wariant = wybierzCiecie(sytuacja, historia, true);
    assert.ok(!historia.slice(0, 2).includes(wariant), 'powtórka w serii');
    znalezione.add(wariant);
    historia = [wariant, ...historia.filter(v => v !== wariant)].slice(0, 8);
  }
  assert.notEqual(wybierzCiecie(sytuacja, historia, false), 'pchniecie');
}
assert.equal(znalezione.size, 8);
assert.equal(wybierzCiecie('przod', [], true), 'wykrok');
assert.equal(wybierzCiecie('tyl', [], true), 'odchylenie');
assert.equal(new Set([...znalezione, 'znadGlowy', 'wirMiecza'].map(v => JSON.stringify(pozaMiecza(v, 0.32)))).size, 10);
assert.equal(pozaMiecza('wirMiecza', 1).obrot, Math.PI * 2);
assert.equal(pozaMiecza('pchniecie', 0.8).tnie, false);
assert.deepEqual([[1, 0], [1, 1], [.2, 1], [-1, 0], [0, 0]].map(([x, y]) => sytuacjaCiosu(0, { x, y })), ['przod', 'przod', 'bok', 'tyl', 'stoi']);
assert.deepEqual(
  [['stoi', false, false], ['stoi', true, false], ['przod', true, false], ['bok', true, false], ['tyl', true, false], ['stoi', false, true]]
    .map(args => wybierzStrzal(...args)),
  ['szybki', 'w_miejscu', 'bieg', 'bok', 'odwrot', 'specjalny'],
);
console.log('choreografia: 8 podstawowych cięć, mocne, wir, 6 strzałów');

const ruch = typ => Array.from({ length: 6 }, (_, i) => pozaOburacz(typ, i / 6));
const bok = ruch('wymach'), dol = ruch('ziemia');
assert.ok(bok[0].poza.a > 1 && bok[4].poza.a < -1);
const ukos = ruch('ukos');
assert.ok(dol[0].poza.h > 1 && dol[2].poza.kontakt);
assert.ok(ukos[0].poza.a < 0 && ukos[4].poza.a > 0 && ukos[4].poza.h > ukos[0].poza.h);
assert.ok([...bok, ...ukos].every(f => !f.poza.kontakt));
for (const klatki of [bok, dol, ukos]) {
  assert.ok(klatki[2].tnie && klatki[2].wykrok > 0);
  assert.equal(klatki[5].tnie, false);
}
assert.equal(pozaOburacz('wir', 1).obrot, Math.PI * 2);
assert.equal(pozaOburacz('wir', 1).tnie, false);
assert.ok(pozaOburacz('lina', .5).poza.a > pozaOburacz('lina', 0).poza.a);
assert.deepEqual(pozaOburacz('lina', 0), pozaOburacz('lina', 1));
// In profile the contact point is level with the feet. Check the same in world space after projection.
for (const id of ['mlot_dwureczny', 'mlot_burzowy', 'topor_dwureczny', 'miecz_dwureczny', 'prosty_miecz_2h', 'topor_drwalski', 'mlot_kowalski', 'buzdygan']) {
  const look = { styl: 'A', bron: 'miecz', eq: { bron: NA_POSTACI[id] },
    kolory: { skora: '#F1C7A5', wlosy: '#B5481F', mundur: '#335f8c', spodnie: '#634633' } };
  const klatki = NA_POSTACI[id].ksztalt === 'wielki_miecz' ? ukos : dol;
  if (klatki === dol) {
    // At the front camera the sweep and spin travel in opposite directions.
    const czolo = f => {
      const { ostrze } = renderuj({ ...look, ...f }, 0, 0, 24);
      return ostrze.koniec.x - ostrze.srodek.x;
    };
    assert.ok(czolo(bok[2]) < (id === 'buzdygan' ? -2 : -3) && czolo(pozaOburacz('wir', .3)) > 2, id);
  }
  for (const yaw of [0, Math.PI/2, Math.PI, 3*Math.PI/2]) {
    const {ostrze} = renderuj({ ...look, ...klatki[2] }, yaw, 0, 24);
    const y = v => v.z * Math.sin(E) - v.y / 1.2 * Math.cos(E);
    if (klatki === dol) {
      const zapas = rzutKontaktu({ ...look, ...klatki[2] }, yaw, 24);
      assert.ok(Math.hypot(zapas.x - ostrze.koniec.x, zapas.y - ostrze.koniec.y) < .001, id);
      assert.ok(ostrze.kontakt && Math.abs(y(ostrze.koniec)) < .001, id);
      assert.ok((id === 'buzdygan' ? Math.abs(y(ostrze.srodek) - 2.45) < .001 : y(ostrze.srodek) > 3) && Math.abs(ostrze.srodek.x - ostrze.koniec.x) < .001, id);
    } else assert.ok(!ostrze.kontakt && y(ostrze.koniec) > y(ostrze.srodek));
  }
}
console.log('choreografia oburącz: wymach, skos, kontakt z ziemią z 4 stron, obrót i lina');

const sylwetka = (id, f) => renderuj({ styl: 'A', bron: 'miecz', eq: { bron: NA_POSTACI[id] },
  kolory: { skora: '#F1C7A5', wlosy: '#B5481F', mundur: '#335f8c', spodnie: '#634633' },
  ...f }, 1 + (f.obrot || 0), 0, 24);
for (const f of [{}, dol[2], bok[2], pozaOburacz('wir', .4)]) {
  const zloty = sylwetka('mlot_dwureczny', f), burzowy = sylwetka('mlot_burzowy', f);
  assert.deepEqual(zloty.ostrze, burzowy.ostrze);
  assert.notDeepEqual(zloty.px, burzowy.px);
}
for (const r of RZUTY) {
  const klatki = [0,.2,.4,.6,.8,1].map(p => pozaLiny(r,p));
  assert.ok(klatki[3].wykrok > klatki[1].wykrok);
  assert.ok(klatki.every(k => !k.tnie));
  assert.ok(Math.hypot(...Object.values(petlaLiny(r, 1))) < .001);
  assert.ok(Math.hypot(...Object.values(petlaLiny(r, .45))) > 5);
  const fazy = klatki.map(f => sylwetka('rope_dart', f).lina);
  assert.ok(fazy.every(f => Number.isFinite(f.x) && Number.isFinite(f.y)));
  assert.ok(new Set(fazy.map(f => JSON.stringify(f))).size >= 4);
}
assert.equal(pozaLiny('obrotLiny',.4).obrot, Math.PI * 2);
assert.equal(pozaLiny('niskiRzut',.4).przysiad, 1);
assert.ok(pozaLiny('petla',.2).poza.wys > 3);
console.log('dwa odmienne młoty o zgodnych ruchach, trzy rzuty i powrót liny');
