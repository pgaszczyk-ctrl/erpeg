// Weapons with added elements (Przedmiot.dodatki): „Obrażenia” is always the physical part, every element adds its own range,
// meets its own resistance and has its own coloured row. node scripts/tests/dodatki-zywiolow.mjs
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('work/dodatki-modules'), seen = new Set();
function compile(file) {
  file = path.resolve(file); if (seen.has(file)) return; seen.add(file);
  const js = stripTypeScriptTypes(readFileSync(file, 'utf8'), { mode: 'transform', disableExperimentalWarning: true });
  const out = js.replaceAll('import.meta.env.VITE_TEST', "'1'").replace(/((?:from|import)\s*['"])(\.[^'"]+)(['"])/g, (_, a, b, c) => { compile(path.resolve(path.dirname(file), b + '.ts')); return a + b + '.js' + c; });
  const dest = path.join(root, path.relative(path.resolve('src'), file)).replace(/\.ts$/, '.js');
  mkdirSync(path.dirname(dest), { recursive: true }); writeFileSync(dest, out);
}
// The barrel `balans/odpornosc` is a folder import; give it its file.
for (const f of ['src/ui/weaponStats.ts', 'src/ui/shopData.ts', 'src/balans/odpornosc/index.ts', 'src/balans/odpornosc/atak.ts', 'src/content/zywioly.ts', 'src/content/afiksy.ts']) compile(f);
const M = (f) => import(path.join(root, f));
const inv = await M('inventory.js'), { gear, freshGear, item, pointsForLevel, podgladTrafienia, ustawPoziomPostaci } = inv;
const { PRZEDMIOTY } = await M('content/przedmioty.js'), { ZYWIOLY, ODPORNOSCI } = await M('content/zywioly.js'), { setLanguage } = await M('i18n.js');
const { losujAtak } = await M('balans/odpornosc/atak.js'), { rozliczAtak, zastosujEfekty } = await M('balans/odpornosc/index.js');
const { weaponRows } = await M('ui/weaponStats.js'), { shopItem } = await M('ui/shopData.js'), { zlozPrzedmiot, SILA_EFEKTU } = await M('content/afiksy.js');
const blisko = (a, b, co) => assert.ok(Math.abs(a - b) < 1e-9, `${co}: ${a} zamiast ${b}`);
setLanguage('pl'); Object.assign(gear, freshGear()); ustawPoziomPostaci(() => 20);
gear.skills.miecz = pointsForLevel(12);
// A sword with four elements, as the owner plans; only here, not in the catalogue.
PRZEDMIOTY.push({ ...item('zelazny'), id: 'test_czworka', baza: undefined, wymaganaKrzepa: undefined, dodatki: { magia: [1, 2], piorun: [1, 3], mroz: [1, 2], ogien: [2, 4] } });
gear.equip.bron = 'test_czworka';
const zwykly = podgladTrafienia(item('zelazny')).razem;

// Card: physical first, then one coloured row per element in a fixed order, always a range.
const rows = weaponRows(item('test_czworka'));
assert.deepEqual(rows[0], ['Obrażenia', zwykly.join('–')]);
const plusy = rows.filter((r) => r[2]?.startsWith('zyw-'));
assert.deepEqual(plusy, [['Mróz', '+1–2', 'zyw-mroz'], ['Ogień', '+2–4', 'zyw-ogien'], ['Piorun', '+1–3', 'zyw-piorun'], ['Magia', '+1–2', 'zyw-magia']]);
assert.deepEqual(shopItem(item('test_czworka'), 0, 0).stats.filter((r) => r[2]?.startsWith('zyw-')), plusy);
assert(!JSON.stringify(rows).includes('%'), 'no percentages');
// Colours on the card = colours of the hit numbers.
const html = readFileSync('index.html', 'utf8');
// Quiet colours, still readable on the card's parchment (#eedab0).
const jasnosc = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
for (const z of Object.keys(ZYWIOLY)) if (z !== 'fizyczny') {
  const k = html.match(new RegExp(`\\.zyw-${z} \\{ --zyw: #([0-9a-f]{6}); \\}`))?.[1];
  assert(k, z); assert((jasnosc('eedab0') + 0.05) / (jasnosc(k) + 0.05) > 4, `contrast ${z}`);
}

// The hit: exactly the printed amounts on top of the physical roll.
for (const [los, k] of [[() => 0, 0], [() => 0.9999, 1]]) {
  const a = losujAtak(undefined, undefined, los), suma = [5, 11][k];
  assert.equal(a.zywiol, 'fizyczny'); assert.equal(a.dodatki.length, 4);
  blisko(a.dodatki.reduce((s, d) => s + d.sila, 0), suma, 'suma dodatków');
  assert.equal(Math.round(a.razem - suma), zwykly[k]);
  blisko(inv.meleeDamage(los), a.razem, 'jeden rachunek');
}
// Every element against its own resistance, for ordinary enemies and in waves; a strong blow scales all of it.
const a = losujAtak(undefined, undefined, () => 0), fiz = a.razem - 5;
for (const kindId of ['glut', 'driada', 'szkielet', 'bandyta']) for (const obronaFali of [undefined, { chroniony: false }]) for (const mnoz of [1, 2]) {
  const o = ODPORNOSCI[kindId], w = rozliczAtak({ odpornosc: o, obronaFali, poziomWroga: 3, kindId }, a.razem * mnoz, { zrodla: a, bohater: true, rodzaj: 'ostrze' });
  const r = (z) => o?.[z] ?? 1;
  blisko(w.obrazenia, mnoz * (fiz * r('fizyczny') + r('mroz') + 2 * r('ogien') + r('piorun') + r('magia')), `${kindId} ×${mnoz}`);
}
const zar = rozliczAtak({ poziomWroga: 3, kindId: 'bandyta' }, 3, { podpalenie: true, zrodla: a });
assert.equal(zar.dodatki.length, 0, 'a burn tick adds nothing again');
// Effects: every frost/lightning/fire part starts its own, burning only from the fire's share.
const efekty = [], w = rozliczAtak({ poziomWroga: 3, kindId: 'bandyta' }, a.razem, { zrodla: a, bohater: true });
zastosujEfekty(w, w.obrazenia, false, (z, ile, sila) => efekty.push([z, Math.round(ile * 1e6) / 1e6, sila]));
assert.deepEqual(efekty, [['mroz', 1, 1], ['ogien', 2, 1], ['piorun', 1, 1]]);
for (const z of ['mroz', 'ogien', 'piorun', 'magia']) assert(inv.niesieZywiol(z), z);
assert(!inv.niesieZywiol('swiatlo')); assert.equal(inv.zywiolBroni(), undefined);

// An affix sword „chłodu”: the same blade, frost on top, only a gentle slow.
const chlod = zlozPrzedmiot(item('zelazny'), { przyrostek: { id: 'mroz', stopien: 1 } });
assert.deepEqual(weaponRows(chlod).filter((r) => r[2]?.startsWith('zyw-')), [['Mróz', '+1–2', 'zyw-mroz']]);
assert.equal(chlod.silaDodatkow, SILA_EFEKTU[0]);
// A pair suffix: two elements, two rows, both in the blow.
const islandzki = zlozPrzedmiot(item('stalowy'), { przyrostek: { id: 'islandzki', stopien: 1 } });
assert.equal(islandzki.nazwa, 'Stalowy miecz islandzki');
assert.deepEqual(weaponRows(islandzki).filter((r) => r[2]?.startsWith('zyw-')), [['Mróz', '+1–2', 'zyw-mroz'], ['Ogień', '+1–2', 'zyw-ogien']]);

// The four older elemental weapons follow the same rule; the power still sleeps below its skill.
for (const [id, z, wiersz] of [['gromowladny', 'piorun', ['Piorun', '+1–9']], ['swietlisty', 'swiatlo', ['Światło', '+4–6']], ['excalibur', 'swiatlo', ['Światło', '+6–10']], ['mlot_burzowy', 'piorun', ['Piorun', '+1–12']]]) {
  gear.equip.bron = id;
  assert.deepEqual(weaponRows(item(id)).find((r) => r[2] === `zyw-${z}`), [...wiersz, `zyw-${z}`], id);
  assert.equal(losujAtak().zywiol, 'fizyczny'); assert.equal(losujAtak().dodatki[0].zywiol, z);
}
gear.equip.bron = 'swietlisty'; gear.skills.miecz = pointsForLevel(4);
assert.deepEqual(weaponRows(item('swietlisty')).find((r) => /Światło/.test(r[0])), ['Światło od krzepy 5', '+4–6', 'brak']);
assert.equal(losujAtak().dodatki.length, 0); assert(!inv.niesieZywiol('swiatlo'));
gear.skills.miecz = pointsForLevel(12);
// Off hand: its share; broken: nothing; a card never compares with the weapon in hand (owner, 25 Dec 2026).
gear.equip.bron = 'rycerski'; gear.equip.dystans = 'gromowladny';
blisko(losujAtak(undefined, undefined, () => 0.9999).dodatki[0].sila, 9 * 0.35, 'druga ręka');
assert.deepEqual(weaponRows(item('gromowladny'), 'off').find((r) => r[2] === 'zyw-piorun'), ['Piorun', '+0–3', 'zyw-piorun']);
gear.equip.dystans = null; gear.equip.bron = 'mlot_burzowy';
assert(!weaponRows(item('zelazny')).some((r) => /Obecna|izyczn/.test(r.join())));
gear.wear.mlot_burzowy = 1e9; assert.equal(losujAtak().dodatki.length, 0, 'broken');
console.log('PASS: physical damage first, coloured element ranges, resistances, effects, powers asleep, off hand, broken');
