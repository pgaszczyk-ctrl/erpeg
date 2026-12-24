import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('work/shop-sales-modules'), seen = new Set();
function compile(file) {
  file = path.resolve(file); if (seen.has(file)) return; seen.add(file);
  const js = stripTypeScriptTypes(readFileSync(file, 'utf8'), { mode: 'transform', disableExperimentalWarning: true });
  const out = js.replaceAll('import.meta.env.VITE_TEST', "'1'").replace(/(from\s*['"])(\.[^'"]+)(['"])/g, (_, a, b, c) => { compile(path.resolve(path.dirname(file), b + '.ts')); return a + b + '.js' + c; });
  const dest = path.join(root, path.relative(path.resolve('src'), file)).replace(/\.ts$/, '.js');
  mkdirSync(path.dirname(dest), { recursive: true }); writeFileSync(dest, out);
}
compile('src/shopSales.ts'); compile('src/ui/shopData.ts');
const { bagSaleOffer, sellBagItem, sellGoodsKind } = await import(path.join(root, 'shopSales.js'));
const { gear, freshGear, item, podgladTrafienia, pointsForLevel, ustawPoziomPostaci } = await import(path.join(root, 'inventory.js'));
const { shopBagItem, shopItem } = await import(path.join(root, 'ui/shopData.js'));
const { setLanguage } = await import(path.join(root, 'i18n.js'));
setLanguage('pl');
Object.assign(gear, freshGear());
for (const [id, skill, label, n] of [
  ['zelazny', 'miecz', 'Wymaga krzepy', 3], ['miecz_dwureczny', 'miecz', 'Wymaga krzepy', 8],
  ['mlot_burzowy', 'miecz', 'Wymaga krzepy', 12], ['dlugi_luk', 'luk', 'Wymaga celności', 7],
  ['kostur_krysztalowy', 'magia', 'Wymaga skupienia', 4],
]) {
  const p = item(id);
  for (const mode of ['buy', 'owned']) {
    gear.skills[skill] = pointsForLevel(n - 1);
    const rows = shopItem(p, 0, p.cena, mode).stats;
    assert.deepEqual(rows[1], [label, String(n), 'brak']);
    assert.equal(rows.filter(row => row[0] === label).length, 1);
    assert(!JSON.stringify(rows).includes('🔒'));
    gear.skills[skill] = pointsForLevel(n);
    assert.deepEqual(shopItem(p, 0, p.cena, mode).stats[1], [label, String(n)]);
  }
}
// One damage number, the real hit; the arithmetic behind it (skill and level bonuses) stays off the card.
for (const id of ['zelazny', 'dlugi_luk', 'kostur_krysztalowy', 'miecz_dwureczny']) {
  const rows = shopItem(item(id), 0, 0, 'owned').stats, [min, max] = podgladTrafienia(item(id)).razem;
  assert.deepEqual(rows[0], ['Obrażenia', min === max ? String(min) : `${min}–${max}`], id);
  assert(!rows.some(([k]) => /^(Krzepa|Celność|Skupienie) \d|^Poziom postaci|^Trafienie|^Premia/.test(k)), JSON.stringify(rows));
}
// Armour lists its requirement in the same place as weapons: right under the main number.
for (const id of ['zelazny_helm', 'kolczuga']) {
  const p = item(id), n = p.wymaganaKrzepa;
  assert(n > 1, id);
  for (const mode of ['buy', 'owned']) {
    gear.skills.miecz = pointsForLevel(n - 1);
    const rows = shopItem(p, 0, p.cena, mode).stats;
    assert.equal(rows[0][0], 'Pancerz');
    assert.deepEqual(rows[1], ['Wymaga krzepy', String(n), 'brak']);
    assert.equal(rows.filter(row => row[0] === 'Wymaga krzepy').length, 1);
    gear.skills.miecz = pointsForLevel(n);
    assert.deepEqual(shopItem(p, 0, p.cena, mode).stats[1], ['Wymaga krzepy', String(n)]);
  }
}
setLanguage('en');
const high = { ...item('zelazny'), wymaganyPoziom: 5 };
ustawPoziomPostaci(() => 4);
assert.deepEqual(shopItem(high, 0, 0).stats.slice(1, 3), [['Requires level', '5', 'brak'], ['Requires Strength', '3']]);
ustawPoziomPostaci(() => 5);
assert.deepEqual(shopItem(high, 0, 0).stats[1], ['Requires level', '5']);
ustawPoziomPostaci(() => 1);
setLanguage('pl');
Object.assign(gear, freshGear());
console.log('PASS: PL/EN shop requirements below and at thresholds, no lock');
const sword = { item: 'zelazny' }, duplicate = { item: 'zelazny' }, helmet = { item: 'zelazny_helm' };
gear.equip.bron = 'zelazny'; gear.bag = [sword, duplicate, helmet];
assert.equal(bagSaleOffer(sword).price, 600);
gear.wear.zelazny = 300; assert.equal(bagSaleOffer(sword).price, 300);
assert(shopBagItem(sword, 1, 0).stats.some(([name, value]) => name === 'Wytrzymałość' && value === '300/600'));
gear.wear.zelazny = 600; assert.equal(bagSaleOffer(sword).price, 1);
delete gear.wear.zelazny;
assert.equal(sellBagItem({ item: 'zelazny' }), 0, 'equal-looking objects cannot sell another slot');
assert.equal(sellBagItem(sword), 600); assert.deepEqual(gear.bag, [null, duplicate, helmet]);
assert.equal(gear.equip.bron, 'zelazny', 'worn weapon is untouched');
assert.equal(sellBagItem(sword), 0, 'stale callback cannot sell the remaining duplicate');
assert.equal(sellBagItem(helmet), Math.floor(item(helmet.item).cena * .4));
assert.deepEqual(gear.bag, [null, duplicate, null]);
assert.equal(sellBagItem(duplicate), 600); assert.deepEqual(gear.bag, [null, null, null]);
for (const slot of [{ item: 'korona' }, { item: 'miecz_rekruta' }, { item: 'paczek' }, { item: 'rower' }, { item: 'hulajnoga_parowa' }, { item: 'unknown' }, { esencja: 'dab' }, { goods: 'owoce', counts: { jablko: 2 } }]) {
  gear.bag = [slot]; const before = JSON.stringify(gear);
  assert.equal(bagSaleOffer(slot).price, 0); assert(bagSaleOffer(slot).reason);
  assert.equal(sellBagItem(slot), 0); assert.equal(JSON.stringify(gear), before);
  if (!('goods' in slot)) assert(shopBagItem(slot, 0, 0).disabledReason);
}
const rare = { item: 'stalowy_jakosc4' }; gear.bag = [rare];
assert.equal(bagSaleOffer(rare).price, Math.floor(item(rare.item).cena * .4));
console.log('PASS: worn equipment, individual duplicates, exact identity/stale callbacks, protected rewards, premium items and essence, quality variants');
gear.resources.counts = { miedz: 203, luska: 1, wegiel: 3, drewno: 4, chrust: 1 };
gear.bag = [];
const before = structuredClone(gear);
for (const n of [0, -1, 0.5, 204, NaN, Infinity]) assert.equal(sellGoodsKind('miedz', n), 0);
assert.deepEqual(gear, before);
assert.equal(sellGoodsKind('miedz', 201), 201 * 45);
assert.equal(sellGoodsKind('miedz', 3), 0);
assert.deepEqual(gear.resources.counts, { miedz: 2, luska: 1, wegiel: 3, drewno: 4, chrust: 1 });
assert.equal(sellGoodsKind('drewno', 3), 3 * 12);
assert.deepEqual(gear.resources.counts, { miedz: 2, luska: 1, wegiel: 3, drewno: 1, chrust: 1 });
console.log('PASS: quantity validation, stale stock, wood and brushwood');

// Gathered goods never take a place in the backpack (owner, 23 Dec 2026): old saves move over, 99 of a kind to a cell.
const { loadGear, saveGear, kratkiZasobow, addFruit, bagUsed, fruitCount, totalFruit, groupCount, takeGroup, wyjmijZasob, storeSlot, moveThing } = await import(path.join(root, 'inventory.js'));
const { sellSeveral } = await import(path.join(root, 'shopSales.js'));
const old = { bag: [{ item: 'zelazny' }, { goods: 'drewno', counts: { drewno: 4, chrust: 196 } }, null, { goods: 'owoce', counts: { jablko: 99 } },
  { goods: 'mikstury', counts: { mikstura: 5 } }, { goods: 'kamienie', counts: { kamien: 100 } }], resources: { miedz: 183 }, fruits: { sliwka: 2 } };
loadGear(structuredClone(old));
assert.equal(bagUsed(), 1);
assert.deepEqual(gear.resources.counts, { miedz: 183, drewno: 4, chrust: 196, jablko: 99, mikstura: 5, kamien: 100, sliwka: 2 });
loadGear(structuredClone(saveGear()));
assert.equal(fruitCount('chrust'), 196, 'a second save and load neither loses nor doubles anything');
assert.deepEqual(kratkiZasobow('trofea'), [{ kind: 'miedz', n: 99 }, { kind: 'miedz', n: 84 }]);
const zbiory = kratkiZasobow('zbiory');
assert.deepEqual(zbiory.filter(k => k.kind === 'jablko'), [{ kind: 'jablko', n: 99 }]);
assert.deepEqual(zbiory.filter(k => k.kind === 'chrust').map(k => k.n), [99, 97]);
addFruit('jablko');
assert.deepEqual(kratkiZasobow('zbiory').filter(k => k.kind === 'jablko').map(k => k.n), [99, 1], 'the 100th apple starts a cell');
gear.bag = Array.from({ length: 20 }, () => ({ item: 'zelazny' }));
addFruit('grzyb'); assert.equal(fruitCount('grzyb'), 1, 'a full backpack does not stop gathering');
assert.equal(totalFruit(), 103); assert.equal(groupCount('drewno'), 200);
const lezy = wyjmijZasob('chrust', 97); assert.equal(fruitCount('chrust'), 99);
assert(storeSlot(lezy)); assert.equal(fruitCount('chrust'), 196, 'a dropped cell can be picked up again');
const skrzynia = [{ goods: 'owoce', counts: { jablko: 150 } }];
moveThing({ zone: 'chest', i: 0 }, { zone: 'bag', i: 0 }, skrzynia);
assert.equal(skrzynia[0], null); assert.equal(fruitCount('jablko'), 250);
const q = (kind, n) => ({ source: { kind, count: fruitCount(kind) }, unit: { jablko: 2, chrust: 3, miedz: 45 }[kind], n });
const stare = [q('jablko', 99), { ...q('chrust', 1), source: { kind: 'chrust', count: 7 } }], przed = structuredClone(gear.resources);
assert.equal(sellSeveral(stare), 0); assert.deepEqual(gear.resources, przed, 'a stale quote sells nothing at all');
assert.equal(sellSeveral([q('jablko', 1), q('jablko', 1)]), 0); assert.equal(sellSeveral([]), 0);
assert.equal(sellSeveral([q('jablko', 99), q('chrust', 196), q('miedz', 84)]), 198 + 588 + 3780);
assert.deepEqual([fruitCount('jablko'), fruitCount('chrust'), fruitCount('miedz')], [151, 0, 99]);
assert.equal(takeGroup('owoce', 500), 153);
console.log('PASS: goods outside the backpack, old saves and chests, cells of 99, selling several kinds at once');
{
  // Młot burzowy to nagroda (23 XII 2026): oferta sklepu bierze tylko dwuręczne z gdzie = sklep.
  const { PRZEDMIOTY } = await import(path.join(root, 'content/przedmioty.js'));
  const src = readFileSync('src/scenes/GameScene.ts', 'utf8');
  const filtr = src.match(/PRZEDMIOTY\.filter\((\(p\) => \(p\.szklany \|\| p\.oburacz\).*)\)\);/)[1];
  const oferta = PRZEDMIOTY.filter(new Function('owns', `return ${filtr}`)(() => false)).map(p => p.id);
  assert.deepEqual(oferta.sort(), ['miecz_dwureczny', 'mlot_dwureczny', 'rope_dart', 'szklany_miecz', 'topor_dwureczny']);
  console.log('PASS: storm hammer is not for sale');
}
