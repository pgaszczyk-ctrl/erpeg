// Node 24. Check the actual geometry used by a standing and a moving hero.
import assert from 'node:assert/strict';
import { renderuj } from '../../src/chibi/rysownik.ts';
import { NA_POSTACI } from '../../src/content/naPostaci.ts';
const postac = {
  styl:'A', rekrut:true, podwiniete:1, fryz:'krotkie',
  kolory:{skora:'#edb481',wlosy:'#743623',mundur:'#ebd59d',spodnie:'#384673',szal:'#c64430'},
};
function klatka(id, extra={}) {
  const bron=NA_POSTACI[id];
  const o={...postac, bron:bron.ksztalt==='luk'?'luk':'miecz', eq:{bron}, ...extra};
  return renderuj(o,0,0,extra.portret ? 60 : 24);
}
function stopy(f) {
  // At ankle height, the gap is the transparent span between the two boots.
  const y=f.oy-2, x=Math.round(f.ox);
  const alpha=i=>f.px[4*(y*f.w+i)+3];
  let n=0;
  while(n<x && !alpha(x+n) && !alpha(x-1-n))n++;
  assert(n<x,'both feet inside the frame');
  return n;
}
const portret={portret:true,calyStroj:true};
const mapa={detalBohatera:true,warstwaBroni:'test'};
const zwykla=klatka('zelazny',mapa).baza.ty;
const luz=stopy(klatka('zelazny',portret));
for(const id of ['miecz_dwureczny','topor_dwureczny','mlot_dwureczny','buzdygan','rope_dart','luk_rekruta','kusza','karabin_trybunal']) {
  const wys=klatka(id,mapa).baza.ty;
  assert(zwykla-wys>.3 && zwykla-wys<.9,id+' slight crouch');
  assert(stopy(klatka(id,portret))>luz,id+' wider feet');
}
for (const id of ['miecz_rekruta','siekiera','rozdzka_szkolna']) {
  assert.equal(klatka(id,mapa).baza.ty,zwykla,id);
}
for (const ruch of [{chod:1},{bieg:1},{przysiad:1}]) {
  const stan={...mapa,...ruch};
  assert.equal(klatka('mlot_dwureczny',stan).baza.ty,klatka('zelazny',stan).baza.ty);
}
console.log('PASS: two-handed stance, boots, one-handed weapons, walk, run, crouch');
