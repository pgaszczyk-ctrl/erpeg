import assert from 'node:assert/strict';
import { NA_POSTACI } from '../../src/content/naPostaci.ts';
import { renderuj } from '../../src/chibi/rysownik.ts';
import { TWARZE, LICZBA_TWARZY, numerTwarzy, numerZarostu } from '../../src/chibi/twarze.ts';
import { pozaKufra } from '../../src/chibi/pokazKufra.ts';

for (const id of [-1, 3, 4, '2', null, undefined, 1.5, NaN]) assert.equal(numerTwarzy(id), 0);
assert.equal(LICZBA_TWARZY,3);
for (const id of [-1, 3, '1', null, undefined, 1.5, NaN]) assert.equal(numerZarostu('m',id),0);
for (const plec of ['m', 'k']) {
  assert.equal(TWARZE[plec].length, LICZBA_TWARZY);
  const look = { styl:'A', plec, rekrut:true, portret:true, calyStroj:true, fryz:'krotkie',
    kolory:{ skora:'#edb481', wlosy:'#743623', mundur:'#ebd59d', spodnie:'#384673', szal:'#c64430' } };
  const frame = (twarzId, mina='', yaw=0) =>
    Buffer.from(renderuj({...look, twarzId, mina}, yaw, 0, 68).px).toString('base64');
  for (const yaw of [0, -.55, .55]) {
    const faces = TWARZE[plec].map((_, i) => frame(i, '', yaw));
    assert.equal(new Set(faces).size, LICZBA_TWARZY);
  }
  for (let i=0; i<LICZBA_TWARZY; i++) {
    assert.equal(numerTwarzy(i),i);
    assert.equal(new Set(['','usmiech','zlosc'].map(m=>frame(i,m))).size,3);
  }
  for (const yaw of [0, -.62, 1.57]) {
    const styles = new Set([0,1,2].map(zarost => Buffer.from(renderuj({...look,twarzId:0,zarost},yaw,0,68).px).toString('base64')));
    assert.equal(styles.size,plec==='m'?3:1);
  }
  if (plec==='m') {
    // In a front view at H=68 the moustache sits below the nasal guard.
    // The lip underneath must remain clear even when the hair colour changes.
    for (let twarzId=0; twarzId<LICZBA_TWARZY; twarzId++) {
      const portrait = wlosy => renderuj({...look,twarzId,zarost:2,
        eq:{helm:NA_POSTACI.zelazny_helm},kolory:{...look.kolory,wlosy}},0,0,68);
      const dark = portrait('#1f1a1a'), blond = portrait('#d9b66a');
      const band = (r,y) => {
        const i=((r.oy-y)*r.w+r.ox-3)*4;
        return [...r.px.slice(i,i+6*4)];
      };
      assert.notDeepEqual(band(dark,34),band(blond,34),'moustache follows hair colour');
      assert.deepEqual(band(dark,33),band(blond,33),'lip clear');
    }
    // At the chin, hair colour must affect both styles even with a helmet.
    for (const zarost of [1,2]) {
      const chin = wlosy => {
        const r=renderuj({...look,twarzId:1,zarost,helm:1,helmTyp:'kopula',kolory:{...look.kolory,wlosy}},0,0,68);
        const start=((r.oy-29)*r.w+r.ox-6)*4;
        return [...r.px.slice(start,start+12*4)];
      };
      assert.notDeepEqual(chin('#1f1a1a'),chin('#d9b66a'));
    }
  }
  assert.equal(pozaKufra(look,5).o.mina,'usmiech');
  assert.equal(pozaKufra({...look,bron:'miecz'},12).o.mina,'zlosc');
  assert.equal(pozaKufra(look,0).o.mina,undefined);
}
console.log('PASS: three faces, beard styles, colour matching, three expressions, old saves and preview timing');
