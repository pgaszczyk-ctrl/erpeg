import assert from 'node:assert/strict';

// Two separate browser contexts. Spawn the same fixed surface slot in each
// renderer, let normal updates discover it, strike via the engine hit path.
export async function fight(a,b,shot,network,db) {
  const spawn=async (p,id=1,kind='wielki_glut')=>p.evaluate(([id,kind])=>{
    const s=__game.scene.getScene('game');
    const x=13311,y=4925;
    s.player.setPosition(x-5,y);
    s.player.ochronaM=0;
    s.player.heal(100);
    // The boss fights back (party_wrogowie.sql); this test is about hits and credit, so nobody may end up in the hospital.
    if(!window.zdrowy){window.zdrowy=true;const h=s.player.hurt.bind(s.player);s.player.hurt=(...r)=>{s.player.heal(1000);return h(...r)}}
    const e=s.spawnEnemy(x,y,undefined,kind,true);
    e.grupaUliczna=true;
    e.setData('worldSlot',['fixture',id]);
    window.foe=e;
    window.beforeExp=__session.exp;
    window.kills=__session.stats.kills[e.kindId]??0;
  },[id,kind]);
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
  await Promise.all([a,b].map(p=>p.evaluate(()=>{window.S0=()=>__game.scene.getScene('game')})));
  const until=async (check,label)=>{
    let v;
    for(let i=0;i<80;i++){
      v=await pair();
      if(check(...v)) return v;
      await a.waitForTimeout(150);
    }
    console.log('stan',await Promise.all([a,b].map(p=>p.evaluate(()=>({paused:__game.scene.isPaused('game'),loop:__game.loop.running,hidden:document.hidden,hp:S0().player.hp,due:[...S0().surface.groups.values()].map(g=>Math.round(g.due-performance.now())),busy:S0().surface.busy,retry:Math.round(S0().surface.retry-performance.now()),okna:[...document.body.children].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(e=>e.id+'|'+(e.innerText||'').slice(0,90)).join(' ; ')})))));
    await shot(a,'blad-PC').catch(()=>{});await shot(b,'blad-phone').catch(()=>{});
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
  // 1.153: a boss has the life the strongest member needs, and the server's criticals show as such on the hitter's screen.
  await db.exec(`reset role; update public.players set exp='242400',save=jsonb_set(jsonb_set(save,'{skills}','{"luk":114020}'),'{equip}',
    '{"bron":"karabin_trybunal","dystans":"kolczan_zloty","zbroja":"kaftan_lowcy_jakosc4","helm":"skorzany_helm_jakosc4","buty":"skorzane_buty_jakosc4"}') where name='Arceus'; set role anon`);
  await Promise.all([a,b].map(p=>spawn(p,3,'koziol')));
  const [boss]=await until((x,y)=>x.life&&x.life===y.life&&x.hp===y.hp&&!x.dead,'boss spawn');
  assert.equal(boss.hp,1200);
  await b.evaluate(()=>{window.ciosy=[];__game.scene.getScene('game').events.on('trafienie',t=>{if(t.cel===foe&&t.fx.bohater)ciosy.push([+t.ile.toFixed(1),!!t.fx.krytyk])})});
  for(let i=0;i<60 && !(await state(b)).dead;i++){await hit(b);await b.waitForTimeout(500);if(i===4)await shot(b,'boss-phone')}
  const [,koniec]=await until((x,y)=>x.dead&&y.dead,'boss beaten');
  const ciosy=await b.evaluate(()=>ciosy), sumy=k=>ciosy.filter(c=>c[1]===k).map(c=>c[0]);
  console.log('boss',boss.hp,'zwykłe',sumy(false),'krytyczne',sumy(true));
  assert(sumy(true).length>0);assert(Math.max(...sumy(true))>Math.max(0,...sumy(false))*1.5);assert(koniec.kills>=1);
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
