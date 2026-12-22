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
  const floor=(seed,poziom)=>idLochu({kanal:true,rodzaj:'podziemia',seed,lat:50,lon:20,poziom});
  assert.equal(czytajIdLochu(floor(7,2)),null);
  for(let seed=0;seed<100;seed++)for(const n of [3,4,5]){
    const id=floor(seed,n),map=mapaLochu(id),p=map.loch;
    assert.equal(idPoziomu(floor(seed,3),n),id);
    assert(p.kanal&&!p.maSkrzynie&&!p.tutorial&&!!p.zejscie===(n<5));
    const plan=planGrupy({gatunek:'glut',fala:n,ziarno:seed});
    const points=wKomnatach(p,plan,plan.czlonkowie);
    assert.equal(points.length,new Set(points.map(q=>JSON.stringify(q.punkt))).size);
    const open=[p.start.y*p.w+p.start.x],seen=new Set(open);
    for(const a of open)for(const b of [a-1,a+1,a-p.w,a+p.w])if(!seen.has(b)&&p.siatka[b]){seen.add(b);open.push(b)}
    for(const {punkt:{x,y}} of points){
      assert(map.isFree(x,y,4,4));assert(seen.has(Math.floor(y/p.T)*p.w+Math.floor(x/p.T)));
    }
    if(p.zejscie)assert(seen.has(p.zejscie.y*p.w+p.zejscie.x));
  }
  console.log('300 floors, reachable enemies and exits, no extra chest');
  for(const dolOd of [3,4,5,6]){
    wczytajSwiat();
    const m={mapa:'local',zrodlo:'ulica',id:'w'+dolOd,x:1100,y:800,gatunek:'glut'};
    const k=punkt(m),seed=seedKanalu(m),nagrody=[],aktorzy=[],sygnaly=[];
    let nonce=dolOd;
    const host={
      ustaw:(m,plan,cs)=>cs.map(czlonek=>({czlonek,punkt:m})),
      maxHp:()=>10,stworz:(u,p,o)=>{const a={u,hp:o.hp};aktorzy.push(a);return a},
      usun:()=>{},sygnal:(_,p,z)=>sygnaly.push(z.typ),nagroda:(_,p)=>{nagrody.push(p.fala);return true}
    };
    const poziom=n=>new Posilki(nonce,n?floor(seed,n):m.mapa,M,host,n?{seed,poziom:n}:undefined);
    let f=poziom();
    assert(!f.wezwij(m,2,m));
    for(let i=0;i<3;i++)wyplata({k,kind:'glut',i,ile:3},200,()=>3);
    assert(f.poPierwszej(m,m));assert(!f.poPierwszej(m,m));assert(!f.trwa(m));
    assert.deepEqual(sygnaly,[]);
    const zabij=a=>{
      const {plan,czlonek}=a.u;
      assert(f.zabity(a.u,a));assert(!f.zabity(a.u,a));
      wyplata({k,i:plan.czlonkowie.indexOf(czlonek),ile:plan.czlonkowie.length,kind:czlonek.kind,fala:plan.fala},200,()=>3);
    };
    for(let n=2;n<=5;n++){
      f.krok(m,60000);assert.equal(aktorzy.length,0);
      if(n<dolOd){
        assert(!f.wezwij(m,n,{x:999,y:999}));assert(!f.wezwij(m,n+1,m));
        assert(f.wezwij(m,n,m));assert(!f.wezwij(m,n,m));
        f.krok(m,4999);assert.equal(aktorzy.length,0);f.krok(m,1);
      }else{
        if(n>dolOd)assert(f.moznaNizej);
        f.odloz();f=poziom(n);f.krok(m,16);
        assert(!f.moznaNizej);
      }
      assert.equal(aktorzy.length,n===2?4:n===3?5:6);
      if(n===dolOd){
        zabij(aktorzy.shift());aktorzy[0].hp=3;aktorzy.splice(1);
        f.krok(m,16);f.odloz();aktorzy.length=0;
        const zapis=zapiszSwiat();wczytajSwiat(zapis);nonce+=100;
        f=poziom();f.krok(m,60000);assert.equal(aktorzy.length,0);
        assert(f.wlazy()[0].m.podZiemia);assert(!f.wezwij(m,n,m));
        f.odloz();f=poziom(n);f.krok(m,16);assert.equal(aktorzy[0].hp,3);
      }
      for(const a of aktorzy.splice(0))zabij(a);
      f.krok(m,16);
    }
    assert.deepEqual(nagrody,[2,3,4,5]);assert(!f.moznaNizej);f.odloz();
    f=poziom();assert.equal(f.wlazy().length,0);assert(!f.wezwij(m,5,m));
    console.log('PASS',dolOd<=5?'enter at '+dolOd:'all outside');
  }
} finally { await vite.close(); }
