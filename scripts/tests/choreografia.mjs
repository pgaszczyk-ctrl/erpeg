import assert from 'node:assert/strict';
import { pozaMiecza, sytuacjaCiosu, wybierzCiecie, wybierzStrzal } from '../../src/chibi/choreografia.ts';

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
