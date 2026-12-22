// The party server's table of bow criticals and metal gear, and its bosses (docs/sql/party_krytyki_153.sql), must match the game.
// Run: node scripts/tests/krytyk.mjs && node scripts/tests/krytyk-serwer.mjs   (WYPISZ=1 prints the rows for the migration)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve('work/krytyk-modules');
const { PRZEDMIOTY } = await import(path.join(root, 'content/przedmioty.js'));
const { WALKA } = await import(path.join(root, 'content/walka.js'));
const { BOSSOWIE, ZYCIE_BOSSA } = await import(path.join(root, 'content/bossowie.js'));
const q = (s) => `'${s}'`;
const sprzet = PRZEDMIOTY.filter((p) => p.krytyk || p.wymaganaKrzepa).map((p) => `(${q(p.id)},${p.krytyk ?? 0},${!!p.wymaganaKrzepa})`).sort();
const gra = readFileSync('src/scenes/GameScene.ts', 'utf8'), bestie = readFileSync('src/content/bestiariusz.ts', 'utf8');
const lista = (t) => [...t.matchAll(/'(\w+)'/g)].map((m) => m[1]);
const elity = new Set([...bestie.matchAll(/elity: \[([^\]]*)\]/g)].flatMap((m) => lista(m[1])));
for (const k of lista(/const LIDERZY = new Set\(\[(.*)\]\);/.exec(gra)[1])) elity.add(k);
elity.add('elzet');
const bossowie = [...BOSSOWIE].sort(), twardzi = [...elity].filter((k) => !BOSSOWIE.has(k)).sort();
if (process.env.WYPISZ) {
  console.log(sprzet.join(',\n')); console.log(bossowie.map(q).join(',')); console.log(twardzi.map(q).join(',')); process.exit();
}
const sql = readFileSync('docs/sql/party_krytyki_153.sql', 'utf8');
const wiersze = /-- BEGIN gear\n([\s\S]*?)-- END gear/.exec(sql)[1];
assert.deepEqual([...wiersze.matchAll(/\('\w+',\d+,(?:true|false)\)/g)].map((m) => m[0]).sort(), sprzet);
assert.deepEqual(lista(/set grade='boss' where kind in \(([^)]*)\)/.exec(sql)[1]).sort(), bossowie);
assert.deepEqual(lista(/set grade='elita' where kind in \(([^)]*)\)/.exec(sql)[1]).sort(), twardzi);
const K = WALKA.luk.krytyk, M = WALKA.miazdzacy;
for (const s of [`least(${K.maks},${K.baza}+${K.poziomy.at(-1)[1]}*(skill_lv-1)/19.0`, `dealt*${K.mnoznik}`, `random()<${M.szansa}`, `then ${M.boss} else ${M.zycie}`,
  `${ZYCIE_BOSSA[0][1]}+${+(ZYCIE_BOSSA[1][1] - ZYCIE_BOSSA[0][1]).toFixed(3)}*(max(l.lvl)-1)/19.0`]) assert.ok(sql.includes(s), s);
console.log('PASS', sprzet.length, 'items,', bossowie.length, 'bosses');
