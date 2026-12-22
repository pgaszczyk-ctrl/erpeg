import assert from 'node:assert/strict';

// Reuse the isolated offline P01 game and local OSM sample, including input and collisions.
export async function sprawdz(p,dir) {
  const droga=await p.evaluate(()=>{
    const list=[];
    for(const l of g.city.lines){
      if(l.elevated || !['path','track','pedestrian'].includes(l.kind))continue;
      const pts=l.pts;
      for(let i=0;i+3<pts.length;i+=2){
        const dx=pts[i+2]-pts[i],dy=pts[i+3]-pts[i+1],len=Math.hypot(dx,dy);
        if(len<42||Math.abs(dy/dx)<.27||Math.abs(dy/dx)>.92)continue;
        const ux=-Math.abs(dx)/len,uy=ux*dy/dx;
        const x=(pts[i]+pts[i+2])/2-ux*15, y=(pts[i+1]+pts[i+3])/2-uy*15;
        if(!Array.from({length:36},(_,s)=>g.tryFeet(x+s*ux,y+s*uy,false)).every(Boolean))continue;
        const d=Math.hypot(x-g.player.x,y-g.player.y);
        list.push({x,y,ux,uy,kind:l.kind,len,d,score:d+(uy<0?150:0)+(l.kind==='path'?0:80)});
      }
    }
    const a=list.sort((a,b)=>a.score-b.score)[0];
    if(!a)throw Error('No clear diagonal');
    g.game.loop.sleep();
    window.clock=g.game.loop.time;
    window.step=()=>g.game.step(clock+=40,40);
    window.reset=typ=>{
      r.wybierz(typ||undefined);
      g.player.setPosition(a.x,a.y-5);
      g.cameras.main.centerOn(a.x,a.y-5);
      g.naped.stop();
    };
    reset(null);
    return a;
  });
  console.log('path', droga);
  for(const typ of [null,'rower','hulajnoga']){
    await p.evaluate(t=>{reset(t); step()},typ);
    const key=typ==='hulajnoga'?'a':'ArrowLeft';
    await p.keyboard.down(key);
    const move=await p.evaluate(a=>{
      let max=0,dist=0;
      for(let i=0;i<32 && dist<18;i++){
        step();
        const dx=g.player.x-a.x,dy=g.player.y+5-a.y;
        max=Math.max(max,Math.abs(dx*a.uy-dy*a.ux));
        dist=dx*a.ux+dy*a.uy;
      }
      return {max,dist,mode:g.pojazd,combat:g.musicState()?.combat,angle:g.kameraTerenu?.quarter};
    },droga);
    console.log(typ??'pieszo', move);
    assert.equal(move.mode??null,typ);
    assert.ok(move.max<1 && move.dist>=18);
    await p.screenshot({path:dir+'/'+(typ??'pieszo')+'.png'});
    await p.keyboard.down('ArrowUp');
    const manual=await p.evaluate(()=>{
      step();
      return [g.player.facing.x,g.player.facing.y];
    });
    await p.keyboard.up('ArrowUp');
    const free=await p.evaluate(()=>{step();return [g.player.facing.x,g.player.facing.y]});
    console.log('manual',manual,'released',free);
    assert.ok(manual[0]<-.6 && manual[1]<-.6 && free[0]<-.99 && Math.abs(free[1])<.001);
    await p.keyboard.up(key);
    await p.evaluate(()=>step());
  }
  await p.evaluate(()=>reset(null));
  await p.keyboard.down('ArrowLeft');
  await p.keyboard.press('ArrowUp');
  assert.equal(await p.evaluate(()=>{step();return g.player.facing.y}),0);
  await p.keyboard.up('ArrowLeft');
  // A fast frame can carry the hero clear of the narrow lane. Start on its axis again.
  await p.evaluate(()=>reset(null));
  await p.keyboard.down('ArrowLeft');
  assert.ok(await p.evaluate(()=>{step();return Math.abs(g.player.facing.y)>.15}));
  await p.keyboard.up('ArrowLeft');
  console.log('PASS exit between frames, re-enable after releasing both');
}
