import {ORIGIN_X} from '../../src/astral/cave.ts';
import assert from 'node:assert/strict';
async function view(p){
  return p.evaluate(ox=>{
    const s=__game.scene.getScene('game'),h=s.player,M=1.92;
    const pt=o=>({x:o.x/M-ox,y:o.y/M-150,hp:o.hp});
    const foes=s.enemies.filter(e=>e.active&&e.hp>0).map(e=>({...pt(e),boss:e.astralBoss,tad:e.getData('tadpole'),id:e.nazwaWalki,alpha:e.alpha,visible:e.visible,air:e.nietykalny,d:Math.hypot(e.x-h.x,e.y-h.y)/M})).sort((a,b)=>a.d-b.d);
    return {...pt(h),cave:s.city.loch?.astral,foes,fps:Math.round(s.game.loop.actualFps),q:s.kameraTerenu?.quarter||0};
  },ORIGIN_X);
}
export async function fight({pages,log,sleep,shot,read,steer,path}){
  // Aim for the centre of the passage. Long diagonal inputs can hit a wall.
  path=[path[0],...path.slice(1).flatMap((b,i)=>Array.from({length:5},(_,k)=>({
    x:path[i].x+(b.x-path[i].x)*(k+1)/5,y:path[i].y+(b.y-path[i].y)*(k+1)/5
  })))];
  const dodged=[0,0],club=[0,0];
  const indices=[1,1],last=[0,0],steps=[0,0],previous=[];
  let arena=false,n=0,roar=false;
  const waves=new Set(),gone=new Set();
  let flor=false;
  const traced=new Set();
  const start=Date.now();
  while(Date.now()-start<300000){
    const snap=await read();if(snap?.stage==='win')break;
    assert.equal(snap?.stage,'run');assert.equal(Object.keys(snap.squad).length,2);
    const v=await Promise.all(pages.map(view));
    if(snap.demon==='Flor'&&snap.boss){
      flor=true;
      const wave=snap.wave;
      if(snap.school){
        const ids=snap.school.flatMap((q,i)=>q?[wave*16+i]:[]);
        const lists=v.map(h=>h.foes.map(e=>e.tad).filter(Boolean).sort((a,b)=>a-b));
        if(lists.every(x=>JSON.stringify(x)===JSON.stringify(ids))){
          if(ids.length===13&&!waves.has(wave)){
            for(const h of v)assert(h.foes.filter(e=>e.tad).every(e=>e.visible&&e.alpha>.95),'Tadpoles must be visible at summon');
            waves.add(wave);log('wave',wave,ids,'both clients',snap.hp);
            if(wave===1)await Promise.all(pages.map((p,i)=>shot(p,'wave'+wave+'-'+i)));
          }
          if(ids.length<13&&waves.has(wave)&&!traced.has(ids.join(','))){
            traced.add(ids.join(','));gone.add(wave);log('both see survivors',wave,ids.length);
          }
        }
      }
    }
    if(n%22===0||snap.boss&&n%9===0)log('progress',v.map((h,i)=>[i,indices[i],Math.round(h.x),Math.round(h.y),h.hp,h.fps,h.foes[0]?.id,Math.round(h.foes[0]?.d)] .join(':')),snap.hp,snap.boss?.attack);
    if(!roar&&snap.roar&&Date.now()-snap.roar>1150){
      roar=true;assert(!snap.boss);log('opening roar',snap.roar);await shot(pages[0],'roar');
    }
    if(!arena&&snap.boss){assert(roar);assert(snap.boss.start-snap.roar>=2800);arena=true;log('boss',snap.hp,'approachSeconds',(Date.now()-start)/1000,'defeated',snap.mobs.filter(m=>m.hp===0).length,'of',snap.mobs.length);await shot(pages[0],'boss');await shot(pages[1],'bossMobile')}
    if(n===100)await shot(pages[0],'corridor');
    await Promise.all(pages.map(async(p,i)=>{
      const h=v[i];assert(h.cave);assert.equal(h.q,0);
      if(previous[i])steps[i]+=Math.hypot(h.x-previous[i].x,h.y-previous[i].y);previous[i]=h;
      const e=h.foes[0];let goal=path[indices[i]];
      while(indices[i]<path.length-1&&(Math.hypot(h.x-goal.x,h.y-goal.y)<5||h.x>goal.x+5))goal=path[++indices[i]];
      const chase=e&&(e.boss?arena:e.d<20);
      if(chase)goal=e;
      const wait=!chase&&h.x>v[1-i].x+34;
      if(flor){
        // Use the ordinary shortcuts. Let the first brood approach before
        // clearing it. Jam fights the boss, Arceus intercepts the swarm.
        const m=snap.boss,t=Date.now()-m.start;
        const boss=h.foes.find(v=>v.boss),tad=h.foes.find(v=>v.tad);
        if(!boss)return;
        const help=!!tad && (tad.d<5||i===1&&tad.d<11);
        const focus=help?tad:boss;
        if(t>1160&&t<1860){
          const a=Math.atan2(h.y-m.to.y,h.x-m.to.x);
          await steer(p,Math.cos(a)*10,Math.sin(a)*10);
          if(t>1410&&dodged[i]!==m.seq){dodged[i]=m.seq;await p.keyboard.press('Shift',{delay:60})}
          return;
        }
        if(t>3950&&t<4540&&boss.d<10){
          const a=Math.atan2(m.target.y-m.to.y,m.target.x-m.to.x)+Math.PI/2+i*Math.PI;
          await steer(p,Math.cos(a)*10,Math.sin(a)*10);
          if(t>4090&&club[i]!==m.seq){club[i]=m.seq;await p.keyboard.press('Shift',{delay:60})}
          return;
        }
        await steer(p,focus.x-h.x,focus.y-h.y,2);
        if(!focus.air&&focus.d<5.55&&Date.now()-last[i]>445){
          last[i]=Date.now();await p.keyboard.press('Space',{delay:88});
        }
        return;
      }
      if(arena&&e?.boss){
        const m=snap.boss, t=Date.now()-m.start;
        if(t>1160&&t<2120&&[0,1,2,6].includes(m.attack)){
          // Evade perpendicular to the rush, or run out of the landing area.
          const a=m.attack===1?Math.atan2(m.to.y-m.from.y,m.to.x-m.from.x)+Math.PI/2+i*Math.PI:
            Math.atan2(h.y-m.to.y,h.x-m.to.x);
          await steer(p,Math.cos(a)*10,Math.sin(a)*10);
          if(t>1400&&dodged[i]!==m.seq){dodged[i]=m.seq;await p.keyboard.press('Shift',{delay:60})}
          return;
        }
      }
      await steer(p,wait?0:goal.x-h.x,wait?0:goal.y-h.y,chase?2.45:3);
      if(chase&&!e.air&&e.d<5.4&&Date.now()-last[i]>425){
        last[i]=Date.now();await p.keyboard.press('Space',{delay:85});
      }
    }));
    n++;await sleep(84);
  }
  await Promise.all(pages.map(p=>steer(p,0,0)));log('distance',steps);
  if(flor){
    log('wave summary',[...waves],[...gone]);
    assert(waves.size>0&&gone.size>0,'Expected a shared wave and a confirmed tadpole kill');
    for(const p of pages)await p.waitForFunction(()=>!__game.scene.getScene('game').enemies.some(e=>e.getData('tadpole')));
  }
}
