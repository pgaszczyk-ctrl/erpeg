import assert from 'node:assert/strict';
import { renderuj } from '../../src/chibi/rysownik.ts';
import { NA_POSTACI } from '../../src/content/naPostaci.ts';
import { kadrKufra, pozaKufra } from '../../src/chibi/pokazKufra.ts';

for (const ms of [0, 100, 1200, 4980, 5000, 5600, 5975, 10000, 20000]) {
  assert(kadrKufra(ms, false) <= 5, 'no combat pose without a weapon');
  const atak = ms >= 5000 && ms % 5000 < 975;
  assert.equal(kadrKufra(ms, true) >= 6, atak);
}
assert.equal(kadrKufra(5975, true), 0);
const stroj = {
  styl:'A', rekrut:true, portret:true, calyStroj:true, podwiniete:1, bron:'miecz',
  kolory:{skora:'#edb481',wlosy:'#743623',mundur:'#ebd59d',spodnie:'#384673',szal:'#c64430'},
  fryz:'krotkie', fryzId:'rozczochrane',
};
const piksele = (o, yaw, n=0) => {
  const k = pozaKufra(o, n, yaw);
  return renderuj(k.o, yaw, k.faza, 54).px;
};
function roznica(a,b) {
  let n=0;
  for (let i=0;i<a.length;i+=4) if (a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2]) n++;
  return n;
}
for (const helm of ['zelazny_helm','skorzany_helm','kosciany_helm']) {
  for (const yaw of [-.38, Math.PI/2, Math.PI]) {
    const ile = fryz => {
      const o = {...stroj, fryz, fryzId:fryz, eq:{helm:NA_POSTACI[helm]}};
      return roznica(piksele(o,yaw),piksele({...o,kolory:{...o.kolory,wlosy:'#efc577'}},yaw));
    };
    const krotkie = ile('jez'), dlugie = ile('dlugie');
    assert(krotkie>2 && dlugie>krotkie, [helm,yaw,krotkie,dlugie].join(' '));
  }
}
for (const id of ['siekiera','topor_dwureczny','miecz_dwureczny','luk_rekruta','rozdzka','rope_dart']) {
  const o = {...stroj,eq:{bron:NA_POSTACI[id],helm:NA_POSTACI.zelazny_helm}};
  const spoczynek = piksele(o,-.38);
  assert(roznica(spoczynek,piksele(o,-.38,5))>10,id);
  assert(roznica(spoczynek,piksele(o,-.38,14))>70,id);
  assert.deepEqual(spoczynek,piksele(o,-.38,kadrKufra(5975,true)));
}
console.log('PASS: breathing, five-second preview, three helmets, visible hair and return to rest');
