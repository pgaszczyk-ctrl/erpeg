import assert from 'node:assert/strict';
const sleep=t=>new Promise(r=>setTimeout(r,t));
export async function collect({pages,db,shot,network,id,xp}){
  await Promise.all(pages.map(p=>p.waitForFunction(()=>!!__game.scene.getScene('game').astralScroll,null,{timeout:10000})));
  const saves=async()=>(await db.exec('reset role;select name,save from public.players;set role anon;'))[1].rows;
  for(const {save} of await saves()){
    assert.equal(save.stats.kills[id],1);
    assert.equal(save.flagi.gryzelOstatni,0);
    assert(!save.bag.some(Boolean));
  }
  await sleep(1750);await shot(pages[0],'paper');
  await Promise.all(pages.map(async(p,i)=>{
    const step=async()=>p.evaluate(()=>{
      const s=__game.scene.getScene('game'),h=s.player,q=s.astralScroll;
      return q?[q.x-h.x,q.y-h.y,s.interactionSelection.id]:null;
    });
    let pressed=[];
    for(let n=0;n<100;n++){
      const delta=await step();if(!delta)break;
      const [x,y,selected]=delta;
      if(n%12===0)console.log(Date.now(),'scroll',i,delta);
      const keys=[];
      if(Math.hypot(x,y)>12){
        if(Math.abs(x)>Math.abs(y)*.44)keys.push(x>0?'d':'a');
        if(Math.abs(y)>Math.abs(x)*.44)keys.push(y>0?'s':'w');
      }
      for(const k of pressed)if(!keys.includes(k))await p.keyboard.up(k);
      for(const k of keys)if(!pressed.includes(k))await p.keyboard.down(k);
      pressed=keys;
      if(!keys.length&&selected==='astral-scroll'){
        await sleep(430);await p.keyboard.press('e',{delay:120});
        await sleep(300);
      }
      await sleep(98);
    }
    for(const k of pressed)await p.keyboard.up(k);
    const drop=await p.locator('#rift-hud[data-stage=drop]').innerText({timeout:4000});
    assert.doesNotMatch(drop,/1050/);assert.match(drop,/1\/[37]/);
    console.log(Date.now(),'learned',i,drop);
    const s=await p.evaluate(k=>[__session.exp,__session.stats.kills[k],__session.flagi.gryzel],id);
    assert.equal(s[0]-xp[i],1050);assert.equal(s[1],1);assert(s[2]);
    console.log(Date.now(),'reward',i,xp[i],s);
  }));
  assert.equal(network.saves,2);
  for(const {name,save} of await saves()){
    console.log('saved',name,id,save.flagi.gryzelOstatni,'items',save.bag.filter(Boolean).length);
    assert.equal(save.flagi.gryzelBiom,id==='Flor'?2:0);assert.equal(save.flagi.gryzelFlor,Number(id==='Flor'));assert(!save.bag.some(Boolean));
    const k=save.flagi.gryzelOstatni;
    assert((id==='Flor'?[10,11]:id==='Oby'?[4,7,8,9]:[1,2,3,5,6]).includes(k));
  }
}
