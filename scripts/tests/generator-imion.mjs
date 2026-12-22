// node scripts/tests/generator-imion.mjs [ścieżka do zaakceptowanego HTML]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generatorImion, stylImienia, imieWDialogu, MAKS_NAZWY_POSTACI } from '../../src/content/imiona.ts';

assert.equal(MAKS_NAZWY_POSTACI, 20);
for (const [full, first] of [['  Dobrawa  Łaskawa ', 'Dobrawa'], ['Gniewko', 'Gniewko'],
  ['Jean-Luc Dupré', 'Jean-Luc'], ['aŚKa 123', 'aŚKa'], ["O’Connor\tWest", "O’Connor"]]) {
  assert.equal(imieWDialogu(full), first);
}

const spec = [
  ['pl', [2400, 3600, 2000, 640, 960, 400]],
  ['en', [300, 450, 250, 2880, 4320, 1800]],
];
let seed = 20261222;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
}

// Wzorzec jest opcjonalny. Czytamy wyłącznie dane, bez uruchamiania skryptów z HTML.
const catalog = process.argv[2] ? namesFromHtml(readFileSync(process.argv[2], 'utf8')) : null;
for (const [lang, weights] of spec) {
  const grid = Array(6).fill(0);
  for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) grid[stylImienia(lang, i/100, j/100)]++;
  assert.deepEqual(grid, weights);
  console.log(lang, 'grid', grid.join(' '));
  for (const sex of ['m', 'k']) {
    const count = Array(6).fill(0);
    let max = 0;
    for (let session = 0; session < 1000; session++) {
      const used = new Set();
      let rolls;
      const draw = generatorImion(() => {
        const value = random();
        if (rolls.length < 2) rolls.push(value);
        return value;
      });
      for (let i = 0; i < 100; i++) {
        rolls = [];
        const name = draw(lang, sex);
        const style = stylImienia(lang, ...rolls);
        count[style]++;
        assert.match(name, /^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+$/u);
        assert(name.length <= 20 && !used.has(name), name);
        assert.equal(imieWDialogu(name), name.split(' ')[0]);
        if (catalog) assert(catalog[sex][style].has(name), [lang, style, sex, name].join(' '));
        used.add(name);
        max = Math.max(max, name.length);
      }
    }
    const pl = count[0] + count[1] + count[2];
    console.log(lang, sex, 'PL', pl, 'world', 100000-pl, 'max', max, 'styles', count.join(' '));
    for (let i = 0; i < 6; i++) assert(Math.abs(count[i] - weights[i] * 10) < 650);
    assert(Math.abs(pl - (lang === 'pl' ? 80000 : 10000)) < 650);
  }
}

// Stałe źródło losowości wymusza ścieżkę awaryjną i wyczerpanie jednego stylu.
const stuck = generatorImion(() => 0);
const first = new Set();
for (let i = 0; i < 1200; i++) {
  const name = stuck('pl', 'k');
  assert(name.endsWith('a') && name.length <= 20);
  if (i < 100) { assert(!first.has(name)); first.add(name); }
}

function namesFromHtml(html) {
  const dict = Object.fromEntries([...html.matchAll(/^const (\w+)='([^']+)';$/gm)].map(m => [m[1], m[2]]));
  const blocked = new Set(html.match(/const blocked = new Set\(words\('([^']+)'/)[1].split(' '));
  const fold = x => x.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'');
  const expand = spec => spec.split('|').flatMap(rule => {
    const [roots, tails = ''] = rule.split(':');
    return roots.split(' ').flatMap(root => tails.split(' ').map(tail => root + tail));
  }).filter(x => !blocked.has(x) && !/(.)\1\1|(.{2,})\2/i.test(x)
    && !/(kurw|pierd|chuj|huj|cip[aey]|gown|dupa|kutas|sran|jeb|shit|fuck|dick|anal)/.test(fold(x)));
  const result = {};
  for (const sex of ['m','k']) {
    const female = sex === 'k', suffix = female ? 'F' : 'M';
    const nick = dict.ep.replace(/([a-zł])~/g, (_, c) => c + (female ? 'a' : /[kg]/.test(c) ? 'i' : 'y'));
    const rod = html.match(/const rod=f=>'([^']+)'\+\(f\?[^)]+\)\+'([^']+)'/);
    const family = rod[1] + (female ? 'owska' : 'owski') + rod[2] + (female ? 'ka' : 'ki');
    const groups = [[0,dict['trad'+suffix],nick], [1,dict['mid'+suffix],dict.pl+'|'+family],
      [2,dict['wild'+suffix],dict.pl+'|'+nick], [3,dict['west'+suffix],dict.westS], [4,dict['high'+suffix],dict.highS]];
    for (const line of html.match(/^add\(5,.*$/gm)) {
      const [,m,f,last] = [...line.matchAll(/'([^']+)'/g)].map(x => x[1]);
      groups.push([5,female ? f : m,last]);
    }
    assert.equal(groups.length, 13);
    const sets = result[sex] = Array.from({length:6}, () => new Set());
    for (const [style, given, familyNames] of groups) {
      const lasts = expand(familyNames);
      for (const a of expand(given)) for (const b of lasts) {
        const x = fold(a), y = fold(b);
        if (a.length < 3 || a.length > 9 || a.length + b.length > 19 || x.includes(y) || y.includes(x)
          || x.slice(0,3) === y.slice(0,3) || x.slice(-3) === y.slice(-3)) continue;
        sets[style].add(a + ' ' + b);
      }
    }
  }
  return result;
}
