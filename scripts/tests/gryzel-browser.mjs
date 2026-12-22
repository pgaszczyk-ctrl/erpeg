import {ORIGIN_X} from '../../src/astral/cave.ts';
import assert from 'node:assert/strict';
export async function testRift({a,b,pages,db,shot,pos,errors,network}){
  const read=async()=> {
    await db.exec('reset role');
    const data=(await db.query('select data from party_d02_private.rift')).rows[0]?.data;
    await db.exec('set role anon');return data;
  };
  const wait=ms=>a.waitForTimeout(ms);
  for(const p of pages){
    await p.keyboard.press('i');await p.locator('.k-valve').waitFor();
    await p.locator('[data-strona=kufer],[data-strona=postac]').click();
  }
  await a.locator('#challenge-stone').waitFor();
  assert(!await b.locator('#challenge-stone').isVisible());
  await shot(a,'stone');
  await b.locator('.k-valve').click();
  await a.locator('#challenge-stone').click();
  await a.locator('#rift-hud [data-op=close]').waitFor({timeout:30000});
  const gate=(await read()).gate;
  const d=await a.evaluate(g=>{
    const s=__game.scene.getScene('game'),p=s.city.fromLatLon(g.lat,g.lon),h=s.player;
    const dist=Math.hypot(p.x-h.x,p.y-h.y)/1.92;
    if(s.city.roadWithin(p.x,p.y,10*1.92))throw Error('close to road');
    if(s.city.buildingWithin(p.x,p.y,50*1.92))throw Error('close to buildings');
    h.setPosition(p.x,p.y+6);return dist;
  },gate);
  assert(d>=50&&d<=500);console.log('gate distance',d);
  await wait(1500);await shot(a,'gate');
  const before=await Promise.all(pages.map(pos));
  const xp=await Promise.all(pages.map(p=>p.evaluate(()=>__session.exp)));
  await a.locator('[data-op=enter]').click();
  await b.locator('[data-op=yes]').waitFor();
  await shot(b,'ask');
  await a.locator('[data-op=yes]').click();
  for(const p of pages)await p.locator('[data-op=leave]').waitFor({timeout:30000});
  console.log('auto-enter ok');
  await wait(1400);await shot(a,'start');await shot(b,'startMobile');
  const r=await read();
  console.log('boss roll',r.demon,r.seed);assert.equal(r.seed%4,r.demon==='Flor'?2:0);
  if(process.env.RIFT_CASE)assert.equal(r.demon,process.env.RIFT_CASE);
  for(const p of pages)assert.equal(await p.evaluate(()=>__game.scene.getScene('game').enemies.find(e=>e.astralBoss).getData('demon')),r.demon);

  for(const p of pages){
    const data=await p.evaluate(()=>{
      const s=__game.scene.getScene('game'),e=s.enemies.find(e=>e.astralBoss);
      return [s.city.loch.astral,s.scene.isPaused(),e.displayHeight*e.getData('gryzelSpan'),s.enemies.length,s.player.x,s.player.y,e.nazwaWalki];
    });console.log('scene',data);
    assert.deepEqual(data.slice(0,2),[true,false]);
    assert.equal(data[3],r.mobs.length+1);
    assert.equal(data[6],r.demon==='Flor'?(p===a?'Flor Nienaruszalny':'Flor the Unbroken'):r.demon==='Oby'?'Oby':p===a?'Gryzel':'Grisel');
    assert(Math.abs(data[2]/(12*Math.cos(32*Math.PI/180))-(r.demon==='Flor'?3.85:r.demon==='Oby'?3.5:4.25))<.001);
  }
  await a.keyboard.down('d');await wait(320);await a.keyboard.up('d');await wait(500);
  console.log('walk',(await read()).squad);
  // Move both actors straight to the chamber after testing the ordinary input.
  for(const [i,p] of pages.entries()){
    await p.evaluate(([i,ox])=>{
      const s=__game.scene.getScene('game');
      s.player.setPosition((ox+(i?9:-9))*1.92,155*1.92);s.player.ochronaM=0;
    },[i,ORIGIN_X]);
    Object.assign(Object.values(r.squad)[i],{x:i?9:-9,y:5});
  }
  async function set(state){
    await db.exec('reset role');await db.query('update party_d02_private.rift set data=$1',[state]);await db.exec('set role anon');
  }
  await set(r);await wait(1450);assert((await read()).roar);await shot(a,"roar");await wait(2600);
  await shot(a,'boss');await shot(b,'bossMobile');
  const current=await read();console.log('arena',current.boss);
  assert(current.boss);
  if(process.env.OBY_MOVES && r.demon==='Oby'){
    const deck=new Set();
    for(let i=0;i<120;i++){
      const move=(await read()).boss;
      if(move.seq>5)break;
      if(!deck.has(move.attack))console.log(move.start,'move',move.attack);
      deck.add(move.attack);
      await Promise.all(pages.map(p=>p.evaluate(()=>__game.scene.getScene('game').player.heal(100))));
      await wait(240);
    }
    assert.equal(deck.size,5);
  }
  if(r.demon==='Flor'){
    const school=p=>p.evaluate(()=>__game.scene.getScene('game').enemies.map(e=>e.getData('tadpole')).filter(Boolean));
    const live=()=>Promise.all(pages.map(school));
    for(let i=0;i<42;i++){
      await Promise.all(pages.map(p=>p.evaluate(()=>__game.scene.getScene('game').player.heal(100))));
      if((await live()).every(ids=>ids.length===13))break;
      await wait(240);
    }
    const ids=await live();
    assert.equal(ids[0].length,13);assert.deepEqual(ids[0],ids[1]);
    console.log('same 13 shared ids',ids);
    // The first leap overlaps the exposure window. The inherited flying
    // demon rule must never disable targeting Flor in midair.
    // Start measurements before screenshots or RPCs can miss the 870 ms leap.
    const measurement=Promise.all(pages.map(p=>p.evaluate(async()=>{
      const boss=__game.scene.getScene('game').enemies.find(v=>v.astralBoss);
      const start=performance.now();let low=Infinity,high=-Infinity,immune=false;
      while(performance.now()-start<2100){
        low=Math.min(low,boss.originY);high=Math.max(high,boss.originY);
        immune ||= boss.nietykalny;
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      return [high-low,immune];
    })));
    await a.evaluate(id=>{
      const s=__game.scene.getScene('game'),e=s.enemies.find(v=>v.getData('tadpole')===id);
      e.hit(s.player,s.time.now,1,{bohater:true,rodzaj:'magia',zywiol:'ogien'});
    },ids[0][0]);
    const jumping=await measurement;
    console.log('leap samples',jumping);
    for(const [rise,immune] of jumping){assert(rise>.01);assert(!immune)}
    console.log('targetable throughout exposed leap',jumping);
    for(const list of await live())assert.deepEqual(list,ids[0].slice(1));
    console.log('one magic hit, same 12 remaining on both clients');
    await Promise.all(pages.map((p,i)=>shot(p,'kijanki-'+i)));
  }
  // Drive the real weapon from the normal shortcut. Keep the fixture hero
  // in range during the contact frame even if the opening move is a dive.
  await a.evaluate(()=>{
    const s=__game.scene.getScene('game'),e=s.enemies.find(e=>e.astralBoss);
    window.positionForTest=setInterval(()=>{
      s.player.setPosition(e.x-7,e.y+1);s.player.facing.set(1,0);s.player.heal(100);
    },50);
  });
  for(let i=0;i<14;i++){
    await a.keyboard.down('Space');await wait(300);await a.keyboard.up('Space');await wait(280);
    if(Object.values((await read()).squad)[0].hits)break;
  }
  await a.evaluate(()=>clearInterval(window.positionForTest));
  console.log('sword',Object.values((await read()).squad)[0]);
  assert(Object.values((await read()).squad)[0].hits>0,'normal sword input');
  if(process.env.GRYZEL_VIDEO){
    const fs=await import('node:fs');fs.mkdirSync('../frames',{recursive:true});
    await a.evaluate(ox=>{const s=__game.scene.getScene('game');s.player.setPosition((ox-10)*1.92,159*1.92)},ORIGIN_X);
    await wait(1000);
    const begin=Date.now();
    while(Date.now()-begin<24800){
      await a.screenshot({path:'../frames/'+(Date.now()-begin)+'.jpg',quality:90});
      if(Date.now()-begin<8500){await a.keyboard.down('Space')}else await a.keyboard.up('Space');
      await a.evaluate(()=>__game.scene.getScene('game').player.heal(100));
      await b.evaluate(()=>__game.scene.getScene('game').player.heal(100));
    }
  }
  if(process.env.GRYZEL_DUEL){
    // Full HP. Test driver follows the boss to keep both weapons in range.
    // No calls to hit, no HP edits on the boss and no injected damage values.
    for(const [i,p] of pages.entries())await p.evaluate(i=>{
      const s=__game.scene.getScene('game'),e=s.enemies.find(e=>e.astralBoss);
      window.positionForTest=setInterval(()=>{
        if(!e.active)return;
        s.player.setPosition(e.x+(i?7:-7),e.y-2);s.player.facing.set(i?-1:1,0);s.player.heal(100);
      },45);
    },i);
    for(let i=0;i<140;i++){
      await Promise.all(pages.map(p=>p.keyboard.press('Space',{delay:80})));
      await wait(340);
      const q=await read();
      if(i%10===0||q.stage==='win')console.log('attacks',i,q.hp,Object.values(q.squad).map(p=>p.hits));
      if(q.stage==='win')break;
    }
    for(const p of pages)await p.evaluate(()=>clearInterval(window.positionForTest));
  }else{
  // Controlled contact using the same Slime.hit entry point as D04.
  const strike=(p,amount)=>p.evaluate(amount=>{
    const s=__game.scene.getScene('game'),e=s.enemies.find(e=>e.astralBoss);
    if(e&&!e.nietykalny)e.hit(s.player,s.time.now,amount,{bohater:true,rodzaj:'ostrze',zywiol:'fizyczny'});
  },amount);
  for(let i=0;i<15;i++){
    const rep=await read();
    if(Object.values(rep.squad).every(h=>h.hits))break;
    for(const [j,h] of Object.values(rep.squad).entries())if(!h.hits)await strike(pages[j],6);
    await wait(410);
  }
  const both=await read();console.log('contacts',both.hp,both.squad);assert(both.hp<r.hp);
  assert(Object.values(both.squad).every(h=>h.hits));
  for(let j=0;j<20&&(await read()).stage==='run';j++){await strike(a,180);await wait(350)}
  }
  for(let i=0;i<25&&network.saves<2;i++)await wait(400);
  console.log('win',(await read()).stage,'saves',network.saves);
  await shot(a,'win');assert.equal(network.saves,2);
  const {collect}=await import('./astral-scroll.mjs');
  await collect({pages,db,shot,network,id:r.demon,xp});
  await a.waitForTimeout(2100);await shot(a,'departure');
  for(const [i,p] of pages.entries()){
    await p.waitForFunction(()=>!__game.scene.getScene('game').city.loch);
    const after=await pos(p);
    console.log('return',i,before[i],after);
    assert.equal(after[0],before[i][0]);
    assert(Math.hypot(after[1]-before[i][1],after[2]-before[i][2])<4);
  }
  await wait(1000);await a.keyboard.press('i');await a.locator('[data-strona=ksiega]').click();
  await a.getByText('Pamiętnik postaci').waitFor();await shot(a,'journal');
  assert.deepEqual(errors,[]);console.log(r.demon,'browser OK');
}
