// Node 24. Count ordinary hit opportunities, without a renderer or a backend.
// Full HP, no misses, no stamina, no abilities. This is not a win probability.
import assert from 'node:assert/strict';
import {build} from 'rolldown';
import {createArena} from '../../src/near/arena.js';

const {output:[bundle]}=await build({
  input:'src/ui/shopData.ts',platform:'node',transform:{define:{'import.meta.env.VITE_TEST':'"1"'}},
  plugins:[{name:'combat-data',transform(src,id){
    if(id.endsWith('/walka/live.ts'))return 'export const live = () => true;';
    if(id.endsWith('/shopData.ts'))return `
      export * from '../inventory';
      export * from '../balans/grupy/index';
      export * from '../balans/grupy/dane';
      export * from '../balans/odpornosc/index';
      export * from '../balans/odpornosc/atak';
      export * from '../content/trudnosc';
      export * from '../content/zywioly';
      export * from '../content/esencje';`;
  }}],write:false,output:{format:'esm'}
});
const r=await import('data:text/javascript;base64,'+Buffer.from(bundle.code).toString('base64'));
const weather={trudnosc:r.TRUDNOSCI[r.DOMYSLNA_TRUDNOSC],pogoda:'czysto',gwiazdki:1};
const health=c=>r.parametryCzlonka(c,10,weather).maxHp;
const target=c=>({kindId:c.kind,poziomWroga:1,odpornosc:r.ODPORNOSCI[c.kind],obronaFali:r.profilObrony(c)});
const hit=(c,power,zywiol)=>r.rozliczAtak(target(c),power,{bohater:true,zywiol}).obrazenia;
const squads=[];
for (let seed=0;seed<100;seed++) {
  let prev=0;
  for(let wave=1;wave<=5;wave++) {
    for(const rank of wave>1?[wave,wave-1]:[wave]){
      const group=r.planGrupy({ziarno:seed,gatunek:'glut',fala:wave,ranga:rank});
      const all=group.czlonkowie;
      const guards=all.filter(c=>c.profilOdpornosci==='fizyczny');
      assert.equal(guards.length,rank<3?0:1);
      if(rank>=3){
        assert.equal(guards[0].rola,'dobosz');
        assert.equal(health(guards[0]),[0,0,0,376,508,640][rank]);
        assert.equal(hit(guards[0],100,'fizyczny'),5);
        assert.equal(target(guards[0]).obronaFali.chroniony,true);
      }else assert(!all.some(c=>c.profilOdpornosci));
      for(const c of all)assert.equal(hit(c,100,'mroz'),150);
      if(rank===wave){
        const hp=all.reduce((a,c)=>a+health(c),0);
        assert(hp>prev);
        prev=hp;
        if(wave===3)squads.push(all);
      }
    }
  }
}
for(const family of ['wilk','bandyta','szczur','kopacz'])assert.equal(r.bazaHpFali(family,3),74);
const frost=r.ESENCJE.find(e=>e.id==='mroz');
assert.equal(r.cenaEsencji(frost),90);
const median=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)];
const rows=[];
for(const [level,k,weapon] of [[2,1,'miecz_rekruta'],[2,1,'kijek'],[9,7,'stalowy'],[10,8,'stalowy']]){
  r.ustawPoziomBroni(()=>level,()=>true);
  r.gear.equip={bron:weapon,dystans:level>=9?'tarcza_drewniana':null};
  r.gear.skills={miecz:r.pointsForLevel(k),luk:0,magia:0};
  assert.equal(r.weaponRequirement(weapon),null);
  for(const cold of [false,true]){
    r.gear.imbue=cold?{[weapon]:{e:frost.id,until:Date.now()+600000}}:{};
    const element=r.zywiolBroni()??'fizyczny';
    assert.equal(element,cold?'mroz':'fizyczny');
    const source=r.losujAtak(undefined,undefined,()=>.5);
    const guard=target(squads[0][0]);
    const landed=r.rozliczAtak(guard,source.razem,{bohater:true,zrodla:source});
    assert.equal(landed.pierwsza.mnoznik,cold?1.5:.05);
    const hits=median(squads.map(group=>group.reduce((n,c)=>n+Math.ceil(health(c)/hit(c,r.meleeDamage(),element)),0)));
    rows.push({level,k,weapon,element,hits});
    if(level===2)assert(hits>100);
    if(level>=9&&cold)assert(hits<65);
  }
}
console.table(rows);

// Near pilot uses its own spawn and retreat rules. Exercise real slots through the host.
for(const last of [3,4,5]){
  let now=1000;
  const kind={scale:1,hp:10,chaseSpeed:38,damage:1};
  const arena=createArena({glut:kind,wielki_glut:{...kind,scale:2.2}},()=>now);
  const pos={lat:46.05,lon:14.51};
  const call=(cmd,p=pos)=>arena.handle('a',{...p,level:0,scope:'street'},{type:'combat',rid:crypto.randomUUID(),
    commands:[{...cmd,groupKey:'ulica:guard',partyId:'near-open'}]}).results[0];
  for(let wave=1;wave<=last;wave++){
    const enemies=(r.RODZINY.glut.sklad[wave]??['bazowa']).map((_,i)=>({...pos,kind:i===0&&wave===5?'wielki_glut':'glut',slot:wave+'/'+i}));
    const start={...pos,op:'start',wave,enemies};
    if(wave>1){
      assert(call(start).error);
      assert(call({...start,grate:true},{...pos,lat:pos.lat+.00014}).error);
    }
    let state=call(wave===1?start:{...start,grate:true});
    assert.equal(state.wave,wave);
    const guards=state.enemies.filter(e=>e.resistance==='fizyczny');
    assert.equal(guards.length,wave<3?0:1);
    if(wave>=3)assert.equal(guards[0].maxHp,[0,0,0,376,508,640][wave]);
    if(wave===last)break;
    for(let i=0;!state.nextAt&&i<500;i++){
      const target=state.enemies.find(e=>e.hp);
      now+=550;
      state=call({op:'hit',lifeId:target.lifeId,actionId:crypto.randomUUID(),effect:'heavy',amount:22,at:now,weapon:'miecz_rekruta'},target);
      assert(state.ack,JSON.stringify(state.error));
    }
    assert(state.nextAt);
    now=state.nextAt+1;
  }
  const reset=call({op:'reset'},{...pos,lat:pos.lat+.005});
  assert.equal(reset.rank,last-1);
  assert.equal(reset.enemies.filter(e=>e.resistance==='fizyczny').length,last===3?0:1);
  arena.close();
}
console.log('OK: 100 seeds, ranks 1–5, retreat, loadouts and Near');
