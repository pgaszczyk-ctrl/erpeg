// Krytyki strzałów (22.12.2026): 5% każdy łuk, do 15 z wprawy, sprzęt 2–10; ok. 40% koło 10. poziomu, najlepszy zestaw 67%, talizmany bez krytyka.
// Run: node scripts/tests/krytyk.mjs
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve('work/krytyk-modules');const seen=new Set();
function compile(file){
 file=path.resolve(file);if(seen.has(file))return;seen.add(file);
 const js=stripTypeScriptTypes(readFileSync(file,'utf8'),{mode:'transform',disableExperimentalWarning:true});
 const out=js.replaceAll('import.meta.env.VITE_TEST', "'1'").replace(/(from\s*['"])(\.[^'"]+)(['"])/g,(_,a,b,c)=>{compile(path.resolve(path.dirname(file),b+'.ts'));return a+b+'.js'+c;});
 const dest=path.join(root,path.relative(path.resolve('src'),file)).replace(/\.ts$/,'.js');mkdirSync(path.dirname(dest),{recursive:true});writeFileSync(dest,out);
}
compile('src/inventory.ts');compile('src/content/bossowie.ts');
const inv=await import(path.join(root,'inventory.js'));
const {PRZEDMIOTY}=await import(path.join(root,'content/przedmioty.js'));
for(const p of PRZEDMIOTY) if(p.krytyk!==undefined) assert(p.krytyk>=2&&p.krytyk<=10,p.id);
const licz=(poziom,equip)=>{inv.loadGear({equip:{bron:'luk',...equip}});inv.gear.skills.luk=inv.pointsForLevel(poziom);return Math.round(inv.szansaKrytyku()*100);};
const start=licz(1,{});assert.equal(start,5);
const sredni=licz(8,{bron:'dlugi_luk',dystans:'kolczan_lowcy',zbroja:'kaftan_lowcy_jakosc2',helm:'skorzany_helm_jakosc2',buty:'skorzane_buty_jakosc2',talizman:'kocie_oko'});
const sredniZloty=licz(10,{bron:'dlugi_luk',dystans:'kolczan_zloty',zbroja:'kaftan_lowcy_jakosc2',helm:'skorzany_helm_jakosc2',buty:'skorzane_buty_jakosc2',talizman:'kocie_oko'});
const maks={bron:'karabin_trybunal',dystans:'kolczan_zloty',zbroja:'kaftan_lowcy_jakosc4',helm:'skorzany_helm_jakosc4',buty:'skorzane_buty_jakosc4',talizman:'zegarek_czeladnika',talizman2:'zlota_pilka',talizman3:'pioro_trybunalu'};
const best=licz(20,maks), metal=licz(20,{...maks,helm:'zelazny_helm'});
console.log({start,sredni,sredniZloty,best,metal});
assert(sredni>=33&&sredniZloty>=37&&sredniZloty<=42);assert.equal(best,67);
assert(!PRZEDMIOTY.some(p=>p.miejsce==='talizman'&&p.krytyk));
assert.deepEqual(PRZEDMIOTY.filter(p=>p.miejsce==='bron'&&inv.miazdzaca(p)).map(p=>p.baza??p.id).filter((x,i,a)=>a.indexOf(x)===i).sort(),['buzdygan','mlot_burzowy','mlot_dwureczny','mlot_kowalski','topor_drwalski','topor_dwureczny']);assert.equal(metal,30);
// Every item's name and description can be read (1.151: the hunter's jerkin's description called itself and hung every shop).
for(const p of PRZEDMIOTY) assert(typeof p.nazwa==='string'&&p.nazwa&&(p.opis===undefined||typeof p.opis==='string'),p.id);
console.log('PASS');
