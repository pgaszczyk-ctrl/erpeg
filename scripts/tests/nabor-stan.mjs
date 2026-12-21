// node --experimental-strip-types scripts/tests/nabor-stan.mjs – pure rules of „Nabór do straży”.
import assert from 'node:assert/strict';
import { drugiSlot, dokumentGotowy, lukCwiczenieZaliczone, mozeZaczac, napraw, nowyNabor, przejdz, razem } from '../../src/nabor/stan.ts';

const t = (hh, mm) => Date.UTC(2026, 11, 6, hh, mm);
assert.equal(drugiSlot(t(9, 20)), t(10, 0));
assert.equal(drugiSlot(t(9, 31)), t(10, 30));
assert.equal(drugiSlot(t(9, 30)), t(10, 30));
assert.equal(drugiSlot(t(9, 59) + 59_000), t(10, 30));

const O = { dokumentS: 60, dokumentKrzepa: 2, dokumentMaksS: 300 };
assert.equal(dokumentGotowy(undefined, 0, 5, O), false);
assert.equal(dokumentGotowy(0, 59_000, 5, O), false);
assert.equal(dokumentGotowy(0, 60_000, 2, O), true);
assert.equal(dokumentGotowy(0, 200_000, 1, O), false);
assert.equal(dokumentGotowy(0, 300_000, 1, O), true);

assert.equal(lukCwiczenieZaliczone(3, 3, 20, 0, 5), false);
assert.equal(lukCwiczenieZaliczone(3, 4, 20, 0, 5), true);
assert.equal(lukCwiczenieZaliczone(20, 20, 20, 4, 5), false);
assert.equal(lukCwiczenieZaliczone(20, 20, 20, 5, 5), true);

// Old saves: a completed first duty never restarts; an active/skipped one may join.
assert.equal(mozeZaczac(undefined, { status: 'completed' }, undefined), false);
assert.equal(mozeZaczac(undefined, undefined, 'done'), false);
assert.equal(mozeZaczac(undefined, { status: 'skipped' }, 'active'), true);
assert.equal(mozeZaczac(undefined, { status: 'active' }, 'active'), true);
const s = nowyNabor();
assert.equal(mozeZaczac(s, undefined, undefined), true);
s.status = 'odmowa';
assert.equal(mozeZaczac(s, undefined, undefined), true);
s.status = 'rezygnacja';
assert.equal(mozeZaczac(s, undefined, undefined), false);

// One-time rewards and forward-only stages.
const a = nowyNabor();
a.status = 'aktywny'; a.etap = 'dostawa';
let ile = 0;
assert.equal(razem(a, 'x', () => ile++), true);
assert.equal(razem(a, 'x', () => ile++), false);
assert.equal(ile, 1);
assert.equal(przejdz(a, 'trener', 'kukla'), false);
assert.equal(przejdz(a, 'dostawa', 'trener'), true);
a.etap = 'luk_dokument';
assert.equal(przejdz(a, 'luk_dokument', 'koniec'), true);
assert.equal(a.status, 'ukonczony');

// A damaged save is repaired without losing fields.
const r = napraw({ status: 'aktywny', etap: 'nieznany', kuklaMiecz: 7, nagrody: null });
assert.equal(r.etap, 'oferta');
assert.equal(r.kuklaMiecz, 7);
assert.deepEqual(r.nagrody, []);
assert.equal(napraw(undefined), undefined);
console.log('nabor-stan: OK');

import {przerwijNabor,doWznowienia,wznowNabor} from '../../src/nabor/stan.ts'
const pause={...nowyNabor(),status:'aktywny',etap:'decyzja',galezie:['B'],nagrody:['zestaw','b_nagroda'],pozyczone:['miecz_rekruta','tarcza_drewniana'],oczekujace:['tarcza_drewniana','zelazny_jakosc2']}
assert(przerwijNabor(pause,1000))
const loaded=napraw(JSON.parse(JSON.stringify(pause)))
assert.deepEqual(loaded.oczekujace,['zelazny_jakosc2'])
const issued=[],issue=id=>{issued.push(id);loaded.pozyczone.push(id)}
assert.equal(doWznowienia(loaded,60999),1)
assert(!wznowNabor(loaded,60999,issue))
assert(wznowNabor(loaded,61000,issue))
assert(!wznowNabor(loaded,61000,issue))
assert.deepEqual(issued,['miecz_rekruta','tarcza_drewniana'])
assert.equal(loaded.etap,'decyzja')
assert.deepEqual(loaded.galezie,['B'])
assert(przerwijNabor(loaded,62000))
assert(!wznowNabor(loaded,121999,issue))
assert(wznowNabor(loaded,122000,issue))
assert.deepEqual(loaded.papiery,['dokument'])
assert(wznowNabor(s,0,()=>{}))
console.log('S05: OK')
