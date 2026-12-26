// Moce przedmiotów w liczbach: karta musi mówić to samo, co robi walka. Uruchom: node scripts/tests/opisy-mocy.mjs
import assert from 'node:assert/strict';
import { gear, freshGear, item, loadGear, pointsForLevel, meleeDamage, shotDamage, ustawPoziomPostaci } from '../../src/inventory';
import { PRZEDMIOTY, PIORUNY } from '../../src/content/przedmioty';
import { ESENCJE } from '../../src/content/esencje';
import { MAGIA_ZYWIOLOW as M } from '../../src/content/magiaZywiolow';
import { WALKA_SPECJALNE as S } from '../../src/content/walka';
import { moceBroni, mocEsencji, opisSpecjalnego, premiaWsparcia, zakres } from '../../src/ui/efektyBroni';
import { dodatkiRows, weaponRows } from '../../src/ui/weaponStats';
import { shopItem } from '../../src/ui/shopData';
import { opisFlakonu } from '../../src/ui/flakony';

const ubierz = (equip: object, p: Partial<Record<'miecz' | 'luk' | 'magia', number>> = {}) => {
  Object.assign(gear, freshGear());
  loadGear({ equip });
  gear.magic = true;
  for (const k of ['miecz', 'luk', 'magia'] as const) gear.skills[k] = pointsForLevel(p[k] ?? 1);
};
ustawPoziomPostaci(() => 10);
const wiersz = (id: string, re: RegExp) => moceBroni(item(id)!).find((r) => re.test(r[0]));
const min = () => 0, maks = () => 0.9999;

assert.equal(zakres([1.2, 3.4]), '1–3'); assert.equal(zakres([8, 8.2]), '8'); assert.equal(zakres([0.3, 0.6]), '<1');

// Gromowładny: pioruny z nieba i łańcuch jako zakres; ostatni skok najsłabszego ciosu … pierwszy skok najmocniejszego.
ubierz({ bron: 'gromowladny' }, { miecz: 6, magia: 3 });
const L = item('gromowladny')!.lancuch!;
assert.equal(wiersz('gromowladny', /Pioruny/)![1], String(PIORUNY.obrazenia));
assert.equal(wiersz('gromowladny', /Łańcuch/)![1], zakres([meleeDamage(min) * L.mnoznik ** L.skoki, meleeDamage(maks) * L.mnoznik]));
assert.deepEqual(dodatkiRows(item('gromowladny')!), [['Piorun', '+1–9', 'zyw-piorun']]);
assert.equal(wiersz('gromowladny', /Piorun( |$)/), undefined, 'żywioł raz, jako dodatek');
assert.equal(wiersz('gromowladny', /Łańcuch/)!.length, 2);
console.log('Gromowładny:', moceBroni(item('gromowladny')!));
gear.skills.magia = 0;
assert.equal(wiersz('gromowladny', /Łańcuch/)![2], 'brak', 'łańcuch uśpiony bez skupienia');

// Moc uśpiona: czerwona, z progiem.
ubierz({ bron: 'swietlisty' }, { miecz: 4 });
const swiatlo = () => dodatkiRows(item('swietlisty')!)[0];
assert.match(swiatlo()[0], /od krzepy 5/); assert.equal(swiatlo()[2], 'brak');
gear.skills.miecz = pointsForLevel(5);
assert.equal(swiatlo()[2], 'zyw-swiatlo');

// Esencje: mróz i ogień z zakresem; podpalenie = tyle tików, ile naprawdę zada magiaZywiolow.ts.
ubierz({ bron: 'stalowy' }, { miecz: 5 });
for (const z of ['mroz', 'ogien', 'piorun', 'swiatlo']) {
  gear.imbue.stalowy = { e: z, until: Date.now() + 60_000 };
  const w = moceBroni(item('stalowy')!);
  assert.equal(w[0][1], zakres([meleeDamage(min), meleeDamage(maks)]), z);
  assert(moceBroni(item('stalowy')!, 'buy').length === 0, 'nowa sztuka w sklepie nie ma esencji');
}
gear.imbue.stalowy = { e: 'ogien', until: Date.now() + 60_000 };
let tiki = 0; for (let t = M.ogien.tikMs; t <= M.ogien.paliMs; t += M.ogien.tikMs) tiki++;
assert.equal(wiersz('stalowy', /Podpalenie/)![1], '+' + zakres([meleeDamage(min) * M.ogien.tikCzesc * tiki, meleeDamage(maks) * M.ogien.tikCzesc * tiki]));
for (const e of ESENCJE.filter((q) => q.zywiol)) assert.match(opisFlakonu(e), /\d+–\d+/, e.id);
console.log('Esencja mrozu:', mocEsencji('mroz')); console.log('Esencja ognia:', mocEsencji('ogien'));

// Kołczan i kula: naprawdę dodane obrażenia, także zanim się je założy.
for (const [bron, id, u] of [['luk', 'kolczan_zloty', 'luk'], ['rozdzka', 'ksiega', 'magia']] as const) {
  ubierz({ bron }, { [u]: 4 });
  const bez = shotDamage(item(bron)!, min), karta = premiaWsparcia(item(id)!);
  gear.equip.dystans = id;
  assert.equal(Math.round(shotDamage(item(bron)!, min) - bez), karta, id);
  assert.equal(premiaWsparcia(item(id)!), karta, `${id} założone`);
}
ubierz({ bron: 'kijek' });
assert(premiaWsparcia(item('kula')!) > 0, 'bez różdżki też widać, ile da kula');

// Atak specjalny: zakres jednego trafienia.
ubierz({ bron: 'kostur_krysztalowy' }, { magia: 4 });
const K = item('kostur_krysztalowy')!;
assert.equal(opisSpecjalnego('lodowa_fala', K), 'Lodowa fala ' + zakres([shotDamage(K, min) * S.lodowaFala.mnoznik, shotDamage(K, maks) * S.lodowaFala.mnoznik]));
ubierz({ bron: 'luk' }, { luk: 1 });
assert.match(opisSpecjalnego('salwa', item('luk'), false, item('kolczan_zloty')), /^Salwa 5 × \d+–\d+$/);
console.log(opisSpecjalnego('salwa', item('luk'), false, item('kolczan_zloty')));

// Dwie bronie: żywioł tylko tej, która go niesie.
ubierz({ bron: 'stalowy', dystans: 'swietlisty' }, { miecz: 8 });
const druga = weaponRows(item('swietlisty')!, 'off').filter((r) => /Światło/.test(r[0]));
assert.equal(druga.length, 1); assert.match(druga[0][1], /^\+\d/); assert(Number(druga[0][1].slice(1).split('–')[0]) < 4, 'udział drugiej ręki');

// Żadna karta w katalogu nie ma pustej, zerowej ani zepsutej liczby.
for (const poziom of [1, 20]) for (const p of PRZEDMIOTY) {
  ubierz({ bron: 'kijek' }, { miecz: poziom, luk: poziom, magia: poziom });
  const rows = [...(p.miejsce === 'bron' ? [...weaponRows(p), ...weaponRows(p, 'buy')] : []), ...(shopItem(p, 0, 1).stats ?? [])];
  for (const r of rows) assert(r[0] && r[1] && !/NaN|undefined|Infinity|^\+?0$/.test(r[1]), `${p.id}: ${r}`);
}
console.log('PASS');
