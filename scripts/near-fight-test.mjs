import assert from 'node:assert/strict';
import {xpShare} from '../src/party/combatRewards.ts';
import {createArena} from '../src/near/arena.js';
import {CombatReplica,combatHit} from '../src/party/combatProtocol.ts';

const id=()=>crypto.randomUUID();
const kinds={
  glut:{hp:10,chaseSpeed:38,scale:1,damage:1},
  wielki_glut:{hp:60,chaseSpeed:33,scale:2.2,damage:2}
};
for(const [city,lat,lon] of [['Lublin',51.25,22.56],['Ljubljana',46.05,14.51],['Dateline',1,179.99999]]){
  let t=100000;
  const host=createArena(kinds,()=>t);
  const scope={partyId:'near-open',groupKey:'spawn:test'};
  const center={lat,lon},p={...center,level:0,scope:'street'},far={...p,lat:lat+.004};
  const move=m=>({...p,lat:lat+m/111195});
  const read={op:'read',...scope};
  const post=(id0,msg,pose=p)=>host.handle(id0,pose,{type:'combat',rid:id(),...msg});
  const run=(c,cmd=read,pose=p)=>post(c,{commands:[cmd]},pose).results[0];
  const start={...scope,...center,op:'start',wave:1,enemies:[{...center,kind:'wielki_glut',slot:'1/0'}]};
  const foe=s=>s.enemies[0];
  const attack=(s,n)=>({...combatHit(s,foe(s).lifeId),amount:n,weapon:'kijek'});
  assert.equal(post('a',{commands:[start]},null).error,'denied');
  assert.equal(post('a',{commands:[start]},{...p,level:-1}).error,'denied');
  assert.equal(post('a',{commands:[start]},{...p,scope:'test'}).error,'denied');
  assert.equal(run('a',start,far).error,'denied');
  assert.equal(run('a',{...start,enemies:[...start.enemies,...start.enemies]}).error,'invalid');
  const x=run('a',start),life=foe(x).lifeId;
  assert.equal(post('b',{discover:true}).nearby[0].key,scope.groupKey);
  assert.equal(post('third',{discover:true}).error,'denied');
  assert.equal(foe(x).hp,120);assert.equal(foe(run('b')).lifeId,life);
  const first=attack(x,200),wound=run('a',first);
  assert.equal(foe(wound).hp,108);
  assert.equal(run('a',first).ack.duplicate,true);
  assert.equal(foe(run('b')).hp,108);
  assert.equal(run('a',attack(wound,20)).error,'cooldown');
  assert.equal(run('b',attack(wound,20),move(70)).error,'range');
  assert.equal(run('b',attack(wound,20),far).error,'denied');
  assert.equal(run('b',attack(wound,NaN)).error,'invalid');
  assert.equal(run('b',{...attack(wound,1),weapon:'fake'}).error,'denied');
  const r=new CombatReplica(scope);
  r.receive(wound,1);
  t+=300;
  const wind=run('b',attack(wound,15));
  assert.equal(foe(wind).state,'windup');
  assert.equal(foe(wind).target,1);
  r.receive(wind,1);
  t+=750;
  const strike=run('a');
  assert.equal(r.receive(strike,1).events.length,1);
  assert.equal(r.receive(strike,1).events.length,0);
  assert.equal(r.receive(wound,1).applied,false);
  let dead=strike,finish;
  for(let i=0;i<8;i++){
    t+=300;
    finish=attack(dead,20);
    dead=run(i%2?'b':'a',finish);
  }
  assert.equal(foe(dead).hp,0);assert(foe(dead).deathId);
  assert.equal(run('b',finish).ack.duplicate,true);
  assert.equal(run('a',attack(dead,100)).error,'dead');
  for(const name of ['a','b']){
    assert.equal(foe(run(name)).eligible,true);
    const claim={...foe(dead),attempt:id()};
    assert.equal(post(name,{claim:{...claim,enemyKey:'fake'}}).approved,false);
    const grant=post(name,{claim});
    assert.equal(grant.approved,true);
    assert.equal(xpShare(grant.split)(120),60);
    assert.equal(post(name,{claim:{...claim,attempt:id()}}).approved,false);
    assert.equal(post(name,{saved:claim}).approved,true);
    assert.equal(post(name,{claim}).approved,false);
  }
  t+=20001;
  const respawn=run('a',start);
  assert.notEqual(foe(respawn).lifeId,life);
  assert.equal(r.receive(respawn,1).applied,true);
  assert.equal(run('a',finish).error,'late');
  const grouped={...start,groupKey:'ulica:test',enemies:[{...center,kind:'glut',slot:'1/0'}]};
  const firstWave=run('a',grouped);
  run('b',attack(firstWave,25));
  host.disconnect('b');
  assert.equal(run('a',attack(firstWave,25)).nextAt,t+5000);
  const second={...grouped,wave:2,enemies:Array.from({length:4},(_,i)=>({...center,kind:'glut',slot:'2/'+i}))};
  assert.equal(run('a',second).error,'invalid');
  assert.equal(foe(run('b',grouped)).eligible,false);
  t+=5000;
  const next=run('a',second);
  assert.equal(next.enemies.length,4);assert.equal(next.wave,2);
  assert.equal(foe(run('b',grouped)).lifeId,foe(next).lifeId);
  const reset={...read,op:'reset',groupKey:grouped.groupKey};
  assert.equal(run('a',reset,far).error,'nearby');
  const retired=run('b',reset,far);
  assert.equal(retired.closed,true);assert.equal(retired.rank,1);
  host.close();
  assert.equal(run('a',read).error,'missing');
  console.log(city,'M37 shared HP, two seats, hit limits, receipts, disconnect, waves and reset OK');
}
