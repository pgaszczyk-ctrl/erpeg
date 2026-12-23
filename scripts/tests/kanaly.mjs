import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},
  plugins:[{name:'test-live',transform(_,id){if(id.endsWith('/walka/live.ts'))return 'export const live=()=>true;'}}]});
try {
  const load=p=>vite.ssrLoadModule('/src/'+p+'.ts');
  const {Posilki,seedKanalu}=await load('balans/posilki');
  const {naJezdni,wKomnatach}=await load('balans/kanaly');
  const {idLochu,idPoziomu,mapaLochu,czytajIdLochu}=await load('loch/mapa');
  const {PX_PER_M:M}=await load('map/CityMap');
  const {wczytajSwiat,wyplata,zapiszSwiat}=await load('balans/pamiec');
  const {punkt}=await load('balans/rozliczenie');
  const {planGrupy}=await load('balans/grupy/index');
  const {worldMap,useWorldSource}=await load('map/world');
  const {stanowisko,ustawPosilki,przygotujKierunek}=await load('balans/miejsca');
  for(const [name,lat,lon] of [['lublin',51.2483,22.5633],['berlin',52.52,13.405]]) {
    const data=readFileSync('data/world-sample/'+name+'.pmtiles');
    useWorldSource({getKey:()=>name,getBytes:async(o,n)=>({data:data.buffer.slice(data.byteOffset+o,data.byteOffset+o+n)})});
    const city=worldMap(lat,lon);city.terrain=null;await city.ensure(0,0,350*M);
    let ile=0;
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      const p=naJezdni(city,{x:i*30*M,y:j*30*M},(x,y)=>stanowisko(city,x,y));
      if(!p)continue;
      assert(city.roadAt(p.x,p.y));
      const m={...p,mapa:city.id,zrodlo:'ulica',id:name+i+'-'+j,gatunek:'glut'};
      const h={city,gracz:p,przyNpc:()=>false,zajete:()=>false,wolne:()=>true};
      const plan=planGrupy({ziarno:m.id,gatunek:'glut',fala:5});
      przygotujKierunek(h,m,plan);
      if(ustawPosilki(h,m,plan,plan.czlonkowie))ile++;
    }
    console.log(name,ile,'road grates with room for a full five-star group');assert(ile>=10);
  }
  // Każdy gatunek ma własne wejście i 3–6 osobnych, osiągalnych miejsc wokół niego.
  const {wejscie,rozstawWyjscie,PODZIEMIE}=await load('balans/wejscia');
  const {RODZAJ_PODZIEMIA}=await load('loch/mapa');
  {
    const data=readFileSync('data/world-sample/lublin.pmtiles');
    useWorldSource({getKey:()=>'lublin2',getBytes:async(o,n)=>({data:data.buffer.slice(data.byteOffset+o,data.byteOffset+o+n)})});
    const city=worldMap(51.2483,22.5633);city.terrain=null;await city.ensure(0,0,350*M);
    const typy={},dookola=[0,0];
    for(const gatunek of ['glut','bandyta','kopacz','wilk','szczur'])for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      const p={x:i*30*M,y:j*30*M};
      if(!city.isFree(p.x,p.y,4,4))continue;
      const m={...p,zrodlo:'scenka',gatunek},w=wejscie(city,m);
      assert.deepEqual(wejscie(city,m),w);
      if(w.typ!=='drzwi')assert(Math.hypot(w.x-m.x,w.y-m.y)<10*M);
      for(const ile of [3,6]){
        const q=rozstawWyjscie(w,ile,gatunek+i+'|'+j,(x,y)=>city.isFree(x,y,3,3));
        if(!q)continue;
        (typy[w.typ]??=[0,0])[1]++;
        assert.equal(q.length,ile);
        for(const a of q){assert(city.isFree(a.x,a.y,3,3));for(const b of q)assert(a===b||Math.hypot(a.x-b.x,a.y-b.y)>=1.6*M)}
        if(w.kat===undefined&&ile===6){
          const k=q.map(a=>Math.atan2(a.y-w.y,a.x-w.x)).sort((a,b)=>a-b);
          const luka=Math.max(...k.map((a,i)=>(k[i+1]??k[0]+2*Math.PI)-a));
          dookola[luka<Math.PI*4/3?0:1]++;
        }
      }
      (typy[w.typ]??=[0,0])[0]++;
    }
    console.log('wejścia (miejsca, ustawienia):',typy);
    for(const t of ['norka','tunel','jama','krata','drzwi'])assert(typy[t]?.[1]>0,t);
    console.log('rozstawieni dookoła / z jednej strony:',dookola);assert(dookola[0]>dookola[1]*5);
  }
  const floor=(seed,poziom,kanal='kanal')=>idLochu({kanal,rodzaj:RODZAJ_PODZIEMIA[kanal],seed,lat:50,lon:20,poziom});
  assert.equal(czytajIdLochu(floor(7,2)),null);
  let pieter=0;
  for(const [kanal,gatunek] of [['kanal','glut'],['kanal','szczur'],['norka','glut'],['tunel','kopacz'],['jama','wilk'],['melina','bandyta']])
  for(let seed=0;seed<40;seed++)for(const n of [3,4,5]){
    const id=floor(seed,n,kanal),map=mapaLochu(id),p=map.loch,co=kanal+' '+seed+' '+n;
    pieter++;
    assert.equal(idPoziomu(floor(seed,3,kanal),n),id);
    assert.equal(p.seed,seed,co);
    assert(p.kanal===kanal&&!p.maSkrzynie&&!p.tutorial&&!!p.zejscie===(n<5),co);
    const plan=planGrupy({gatunek,fala:n,ziarno:seed});
    const points=wKomnatach(p,plan,plan.czlonkowie);
    assert.equal(points.length,new Set(points.map(q=>JSON.stringify(q.punkt))).size,co);
    const open=[p.start.y*p.w+p.start.x],seen=new Set(open);
    for(const a of open)for(const b of [a-1,a+1,a-p.w,a+p.w])if(!seen.has(b)&&p.siatka[b]){seen.add(b);open.push(b)}
    for(const {punkt:{x,y}} of points){
      assert(map.isFree(x,y,4,4),co);assert(seen.has(Math.floor(y/p.T)*p.w+Math.floor(x/p.T)),co);
    }
    if(p.zejscie)assert(seen.has(p.zejscie.y*p.w+p.zejscie.x),co);
    assert(seen.has(p.schody.y*p.w+p.schody.x),co);
  }
  console.log(pieter+' pięter pięciu podziemi: wrogowie i zejścia osiągalne, bez dodatkowej skrzyni');
  for(const gatunek of ['glut','bandyta','kopacz','wilk','szczur']){
    wczytajSwiat();
    const m={mapa:'local',zrodlo:'ulica',id:'w-'+gatunek,x:1100,y:800,gatunek};
    const k=punkt(m),seed=seedKanalu(m),nagrody=[],aktorzy=[],sygnaly=[];
    let nonce=gatunek.length*7,blisko=false;
    const host={
      ustaw:(m,plan,cs)=>cs.map(czlonek=>({czlonek,punkt:m})),przyWejsciu:()=>blisko,
      maxHp:()=>10,stworz:(u,p,o,nowa)=>{const a={u,hp:o.hp,nowa};aktorzy.push(a);return a},
      usun:()=>{},sygnal:(_,p,z)=>sygnaly.push(z.typ),nagroda:(_,p)=>{nagrody.push(p.fala);return true}
    };
    const poziom=n=>new Posilki(nonce,n?floor(seed,n):m.mapa,M,host,n?{seed,poziom:n}:undefined);
    let f=poziom();
    for(let i=0;i<3;i++)wyplata({k,kind:gatunek,i,ile:3},200,()=>3);
    assert(!f.trwa(m));assert(f.poPierwszej(m,m));assert(!f.poPierwszej(m,m));assert(f.trwa(m));
    const zabij=a=>{
      const {plan,czlonek}=a.u;
      assert(f.zabity(a.u,a));assert(!f.zabity(a.u,a));
      wyplata({k,i:plan.czlonkowie.indexOf(czlonek),ile:plan.czlonkowie.length,kind:czlonek.kind,fala:plan.fala},200,()=>3);
    };
    // II: bez podejścia nic się nie dzieje, po podejściu chwila drżenia i wychodzą.
    f.krok(m,60000);assert.equal(aktorzy.length,0);
    blisko=true;f.krok(m,16);assert.deepEqual(sygnaly,['zapowiedz']);
    f.krok(m,1000);assert.equal(aktorzy.length,0);f.krok(m,300);
    const ile=aktorzy.length;assert(ile>=3&&ile<=6);assert(aktorzy.every(a=>a.nowa));
    // Rana i wyjście z gry w połowie: ten sam skład, bez ponownego wyskakiwania.
    zabij(aktorzy.shift());aktorzy[0].hp=4;f.krok(m,16);f.odloz();aktorzy.length=0;
    wczytajSwiat(zapiszSwiat());nonce+=100;f=poziom();f.krok(m,16);
    assert.equal(aktorzy.length,ile-1);assert(aktorzy.every(a=>!a.nowa));assert(aktorzy.some(a=>a.hp===4));
    for(const a of aktorzy.splice(0))zabij(a);f.krok(m,16);
    // III–V: na powierzchni nigdy nie przyjdą.
    for(let i=0;i<20;i++)f.krok(m,60000);
    assert.equal(aktorzy.length,0);assert.equal(f.wlazy()[0].numer,3);
    for(let n=3;n<=5;n++){
      f.odloz();f=poziom(n);f.krok(m,16);
      assert(!f.moznaNizej);assert.equal(aktorzy.length,n===3?5:6);assert(aktorzy.every(a=>!a.nowa));
      for(const a of aktorzy.splice(0))zabij(a);
      f.krok(m,16);if(n<5)assert(f.moznaNizej);
    }
    assert.deepEqual(nagrody,[2,3,4,5]);f.odloz();
    f=poziom();assert.equal(f.wlazy().length,0);assert(!f.trwa(m));assert(f.skonczone(m));
    // Drużyna: po wspólnej fali II każdy schodzi u siebie od trzeciej.
    const d={...m,id:'party-'+gatunek};
    assert(f.przejmij(d));assert(!f.przejmij(d));assert.equal(f.wlazy()[0].numer,3);f.krok(d,60000);assert.equal(aktorzy.length,0);
    console.log('PASS',gatunek,ile);
  }
} finally { await vite.close(); }
