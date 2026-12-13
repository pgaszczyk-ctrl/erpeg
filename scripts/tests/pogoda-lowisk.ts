// Atlas, etap 3b: pora dnia i pogoda zmieniają tylko SKŁAD nowej grupy łowiska (nigdy liczbę – noc zostaje przy
// wartościach z TEST, decyzja właściciela). Uruchom: node scripts/tests/pogoda-lowisk.mjs (buduje rolldownem).
import assert from 'node:assert/strict';
import { skladWgPogody, POGODA_LOWISK } from '../../src/content/bestiariusz';
const rng = (s) => () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
const baza = { noc: false, deszcz: false, sniegCm: 0, region: 'umiarkowany', woda: false, rdzen: false };
const wilki = ['wilk', 'wilk', 'wilk', 'wilk'];
// Dzień: bez zmian.
assert.deepEqual(skladWgPogody(wilki, baza, rng(1)), wilki);
// Noc: sęp i gekon zamienione, liczba ta sama.
const n = skladWgPogody(['szpon_stepowy', 'sep', 'gekon_cierniowy'], { ...baza, noc: true }, rng(2));
assert.deepEqual(n, ['szpon_stepowy', 'szpon_stepowy', 'piaskowy_szczypiec']);
// Śnieg w chłodnym regionie: ok. połowa watah śnieżna, cała wataha naraz; w suchym regionie nigdy.
let snieznych = 0;
for (let i = 0; i < 400; i++) {
  const o = skladWgPogody(wilki, { ...baza, sniegCm: 5 }, rng(i + 10));
  assert.equal(o.length, 4);
  assert.ok(o.every((k) => k === o[0]), 'cała wataha jednego koloru');
  if (o[0] === 'sniezny_wilk') snieznych++;
}
console.log('śnieżnych watah:', snieznych, '/ 400');
assert.ok(snieznych > 150 && snieznych < 250);
for (let i = 0; i < 50; i++) assert.ok(!skladWgPogody(wilki, { ...baza, sniegCm: 5, region: 'suchy' }, rng(i)).includes('sniezny_wilk'));
// Deszcz przy wodzie: bańki zamiast części członków (pierwszy zostaje), z dala od wody – nie; rdzeń nietknięty.
let blobow = 0, razem = 0;
for (let i = 0; i < 300; i++) {
  const o = skladWgPogody(wilki, { ...baza, deszcz: true, woda: true }, rng(i + 1000));
  assert.equal(o.length, 4); assert.equal(o[0], 'wilk');
  blobow += o.filter((k) => k === 'blob').length; razem += 3;
}
console.log('bańki w deszczu przy wodzie:', (blobow / razem).toFixed(2), '(cel', POGODA_LOWISK.deszczBloby + ')');
assert.ok(Math.abs(blobow / razem - POGODA_LOWISK.deszczBloby) < 0.08);
assert.deepEqual(skladWgPogody(wilki, { ...baza, deszcz: true }, rng(5)), wilki);
assert.deepEqual(skladWgPogody(['koziol', 'warg', 'warg'], { ...baza, deszcz: true, woda: true, sniegCm: 9, rdzen: true }, rng(5)), ['koziol', 'warg', 'warg']);
console.log('OK pogoda-lowisk');
