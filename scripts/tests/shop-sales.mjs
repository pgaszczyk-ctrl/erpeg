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
const { gear, freshGear, item, pointsForLevel, ustawPoziomPostaci } = await import(path.join(root, 'inventory.js'));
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
gear.resources.counts = { miedz: 203, luska: 1, wegiel: 3 };
gear.bag = [
  { goods: 'drewno', counts: { drewno: 2, chrust: 1 } },
  { goods: 'drewno', counts: { drewno: 2 } },
];
const before = structuredClone(gear);
for (const n of [0, -1, 0.5, 204, NaN, Infinity]) assert.equal(sellGoodsKind('miedz', n), 0);
assert.deepEqual(gear, before);
assert.equal(sellGoodsKind('miedz', 201), 201 * 45);
assert.equal(sellGoodsKind('miedz', 3), 0);
assert.deepEqual(gear.resources.counts, { miedz: 2, luska: 1, wegiel: 3 });
assert.equal(sellGoodsKind('drewno', 3), 3 * 12);
assert.equal(gear.bag[0].counts.chrust, 1);
assert.deepEqual(gear.bag[1].counts, { drewno: 1 });
console.log('PASS: quantity validation, one kind across mixed stacks, stale stock, wood and brushwood');
{
  // Młot burzowy to nagroda (23 XII 2026): oferta sklepu bierze tylko dwuręczne z gdzie = sklep.
  const { PRZEDMIOTY } = await import(path.join(root, 'content/przedmioty.js'));
  const src = readFileSync('src/scenes/GameScene.ts', 'utf8');
  const filtr = src.match(/PRZEDMIOTY\.filter\((\(p\) => \(p\.szklany \|\| p\.oburacz\).*)\)\);/)[1];
  const oferta = PRZEDMIOTY.filter(new Function('owns', `return ${filtr}`)(() => false)).map(p => p.id);
  assert.deepEqual(oferta.sort(), ['miecz_dwureczny', 'mlot_dwureczny', 'rope_dart', 'szklany_miecz', 'topor_dwureczny']);
  console.log('PASS: storm hammer is not for sale');
}
