// Łup (22.11.2026): zwierzęta bez złota i ekwipunku (też z panelu admina), rzadkość z jakości, grudki złota.
// Run: node scripts/tests/lup.mjs
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve('work/lup-modules');mkdirSync(root,{recursive:true});
const seen=new Set();
function compile(file){
 file=path.resolve(file);if(seen.has(file))return;seen.add(file);
 const src=readFileSync(file,'utf8');
 const js=stripTypeScriptTypes(src,{mode:'transform',disableExperimentalWarning:true});
 const out=js.replaceAll('import.meta.env.VITE_TEST', "'1'").replace(/(from\s*['"])(\.[^'"]+)(['"])/g,(_,a,b,c)=>{compile(path.resolve(path.dirname(file),b+'.ts'));return a+b+'.js'+c;});
 const dest=path.join(root,path.relative(path.resolve('src'),file)).replace(/\.ts$/,'.js');mkdirSync(path.dirname(dest),{recursive:true});writeFileSync(dest,out);
}
compile('src/content/stwory.ts');compile('src/content/rzadkosc.ts');
const {losujLup,ustawStwory,DOMYSLNY_LUP,ZWIERZETA}=await import(path.join(root,'content/stwory.js'));
const {rzadkoscPrzedmiotu,gwiazdkiPrzedmiotu}=await import(path.join(root,'content/rzadkosc.js'));
const {PRZEDMIOTY}=await import(path.join(root,'content/przedmioty.js'));
const sprzet=(co)=>co.startsWith('los_')||PRZEDMIOTY.some(p=>p.id===co);
// Defaults: animals carry neither gold nor gear; imps and bandits do carry gold.
for(const r of ZWIERZETA)for(const w of DOMYSLNY_LUP[r]??[])assert(w.co!=='zloto'&&!sprzet(w.co),`${r}: ${w.co}`);
assert(DOMYSLNY_LUP.glut.some(w=>w.co==='zloto'));assert(DOMYSLNY_LUP.bandyta.some(w=>w.co==='zloto'));
// Admin rows can't put gold or a sword on a wolf; the rest of the row list still counts.
ustawStwory({wilk:{lup:[{co:'zloto',ile:5,szansa:100},{co:'zelazny',ile:1,szansa:100},{co:'los_skorzana_zbroja',ile:1,szansa:100},{co:'kiel',ile:2,szansa:100}]},glut:{lup:[{co:'zloto',ile:5,szansa:100},{co:'zelazny',ile:1,szansa:100}]}});
assert.deepEqual(losujLup('wilk',()=>0),[{co:'kiel',ile:2}]);
assert.deepEqual(losujLup('glut',()=>0).map(x=>x.co),['zloto','zelazny']);
ustawStwory({});
for(let i=0;i<500;i++)for(const r of ['wilk','warg','koziol'])for(const x of losujLup(r)??[])assert(x.co!=='zloto'&&!sprzet(x.co));
// Colour = magic, stars = quality (22 Dec 2026).
assert.equal(rzadkoscPrzedmiotu('zelazny'),'zwykly');
for(let q=0;q<5;q++) for(const b of ['zelazny','skorzana_zbroja']){
  const id=q===1?b:`${b}_jakosc${q}`;
  assert.equal(rzadkoscPrzedmiotu(id),'zwykly');assert.equal(gwiazdkiPrzedmiotu(id),q+1);
  assert.match(PRZEDMIOTY.find(p=>p.id===id).nazwa,new RegExp(`[^★]★{${q+1}}$`));
}
assert.equal(gwiazdkiPrzedmiotu('szabla_hartowana'),2);
for(const id of ['swietlisty','excalibur','kocie_oko','paczek','kilof','miecz_rekruta']) assert.equal(gwiazdkiPrzedmiotu(id),null,id);
for(const id of ['kocie_oko','mlot_burzowy','buty_biegacza']) assert.equal(rzadkoscPrzedmiotu(id),'niepospolity',id);
assert.equal(PRZEDMIOTY.find(p=>p.id==='excalibur').nazwa,'Excaliboo');
assert.equal(rzadkoscPrzedmiotu('swietlisty'),'unikat');
assert.equal(rzadkoscPrzedmiotu('korona'),'unikat');
assert.equal(rzadkoscPrzedmiotu('paczek'),'zwykly');
console.log('lup: ok');

// A single, independent equipment roll per kill, including when a panel overrides the base loot.
const {losujSprzet,wolnoUpuscic}=await import(path.join(root,'content/stwory.js'));
const nowe=PRZEDMIOTY.filter(p=>p.gdzie==='lup');
assert.equal(nowe.length,7);
for(const p of nowe){
  assert.equal(rzadkoscPrzedmiotu(p.id),'zwykly');assert.equal(gwiazdkiPrzedmiotu(p.id),4);
  assert(!p.zywiol && !p.efekt);
  for(const r of ZWIERZETA) assert(!wolnoUpuscic(r,p.id));
}
for(const r of ZWIERZETA) for(const boss of [true,false]) assert.equal(losujSprzet(r,boss,()=>0),null);
for(const [r,n,bron] of [['bandyta',3,true],['rabus_zabijaka',3,true],['szkielet',2,false]]){
  const wyniki=new Set();
  for(let i=0;i<100;i++) for(let j=0;j<10;j++){
    const los=[(i+.5)/100,(j+.5)/10],id=losujSprzet(r,false,()=>los.shift());
    assert.equal(!!id,i<n);
    if(id) wyniki.add(id);
  }
  assert.deepEqual(wyniki,new Set(nowe.filter(p=>!!p.oburacz===bron).map(p=>p.id)));
}
for(const r of ['herszt','wielki_herszt','rabus_herszt','krasnolud_wodz','kajman_stary','upior','wielki_glut','rabus_dynamitard']){
  const rozklad={};
  for(let i=0;i<100;i++) for(let j=0;j<28;j++){
    const los=[(i+.5)/100,(j+.5)/28];
    const id=losujSprzet(r,['wielki_glut','rabus_dynamitard'].includes(r),()=>los.shift());
    assert(PRZEDMIOTY.some(p=>p.id===id),r);
    const k=gwiazdkiPrzedmiotu(id);assert.equal(rzadkoscPrzedmiotu(id),'zwykly');
    rozklad[k]=(rozklad[k]??0)+1;
  }
  assert.deepEqual(rozklad,{2:840,3:980,4:896,5:84});
}
console.log('PASS: rare gear, animal exclusion, guaranteed boss item and quality distribution.');
