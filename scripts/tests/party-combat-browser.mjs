import assert from 'node:assert/strict';

// Two separate browser contexts. Spawn the same fixed surface slot in each
// renderer, let normal updates discover it, strike via the engine hit path.
export async function fight(a,b,shot,network) {
  const spawn=async (p,id=1)=>p.evaluate(id=>{
    const s=__game.scene.getScene('game');
    const x=13311,y=4925;
    s.player.setPosition(x-5,y);
    s.player.ochronaM=0;
    s.player.heal(100);
    const e=s.spawnEnemy(x,y,undefined,'wielki_glut',true);
    e.grupaUliczna=true;
    e.setData('worldSlot',['fixture',id]);
    window.foe=e;
    window.beforeExp=__session.exp;
    window.kills=__session.stats.kills[e.kindId]??0;
  },id);
  const hit=p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game'),e=window.foe;
    if(!e.active || e.isDead) return false;
    s.player.setPosition(e.x-5,e.y);
    return e.hit(s.player,s.time.now,6,{bohater:true,rodzaj:'ostrze',zywiol:'fizyczny'});
  });
  const state=p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game'),e=window.foe;
    const body=s.surface.bodies.get(e);
    return {life:body?.life,hp:e.hp,driver:body?.driver,version:body?.version,
      pending:body?.strikes.length, dead:e.isDead,exp:__session.exp-beforeExp,
      kills:(__session.stats.kills[e.kindId]??0)-kills,fps:Math.round(__game.loop.actualFps)};
  });
  const pair=()=>Promise.all([a,b].map(state));
  const until=async (check,label)=>{
    let v;
    for(let i=0;i<80;i++){
      v=await pair();
      if(check(...v)) return v;
      await a.waitForTimeout(150);
    }
    throw Error(label+' '+JSON.stringify(v.map(({life,...rest})=>rest)));
  };
  await Promise.all([a,b].map(p=>spawn(p)));
  const [initial]=await until((x,y)=>x.life&&x.life===y.life&&x.driver&&x.driver===y.driver&&x.hp===y.hp,'shared spawn');
  let hp=initial.hp;
  for(const p of [a,b]){
    if(p===a)network.lose=true;
    assert.equal(await hit(p),false);
    const [x,y]=await until((x,y)=>x.hp<hp&&x.hp===y.hp&&!x.pending&&!y.pending,'confirmed hit');
    assert.equal(x.life,initial.life);
    console.log('shared hit',hp,x.hp,x.fps,y.fps);
    hp=x.hp;
    await p.waitForTimeout(1000);
  }
  assert(network.lost);
  await shot(a,'combat-PC');await shot(b,'combat-phone');
  for(let i=0;i<35 && hp>0;i++){
    await Promise.all([a,b].map(hit));
    await a.waitForTimeout(1050);
    hp=(await state(a)).hp;
  }
  const both=await until((x,y)=>x.dead&&y.dead&&x.kills===1&&y.kills===1&&x.exp>0&&y.exp>0,'reward');
  await a.waitForTimeout(1500);
  assert.deepEqual((await pair()).map(x=>[x.exp,x.kills]),both.map(x=>[x.exp,1]));
  assert.deepEqual(both.map(x=>x.exp),[40,40]);
  await Promise.all([a,b].map(p=>spawn(p,2)));
  const [fresh]=await until((x,y)=>x.life&&x.life===y.life&&x.driver===initial.driver,'second spawn');
  await hit(b);
  const [wounded]=await until((x,y)=>x.hp<fresh.hp&&x.hp===y.hp,'handover wound');
  await a.keyboard.press('i');
  await a.getByRole('button',{name:'Opuść drużynę',exact:true}).click({timeout:8000});
  await a.locator('.d-party input').waitFor();
  await until((x,y)=>y.driver&&y.driver!==fresh.driver&&y.life===fresh.life&&y.hp===wounded.hp,'handover');
  await b.waitForTimeout(1000);
  await hit(b);
  await until((x,y)=>y.life===fresh.life&&y.hp<wounded.hp,'new leader hit');
  console.log('leader left, same life and HP, successor can hit');
  console.log('combat OK',network,both.map(x=>[x.exp,x.kills]));
}
