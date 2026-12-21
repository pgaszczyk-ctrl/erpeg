import assert from 'node:assert/strict';
// Two isolated renderers using one PostgreSQL database through the batch RPC.
// Include separate surface slots, which would bypass a same-group-only rule.
export async function checkSpacing(pages,shot){
  const each=(fn,arg)=>Promise.all(pages.map(p=>p.evaluate(fn,arg)));
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.__game.scene.getScene('game')?.surface?.room,null,{timeout:60000})));
  console.log('party restored');
  const spots=await each(()=>{
    const s=__game.scene.getScene('game');
    return [s.city.id,s.player.x,s.player.y,s.streets.grupy.filter(g=>g.grupa).length];
  });
  console.log('positions',spots);
  await Promise.all(pages.map((page,k)=>page.evaluate(offset=>{
    const s=__game.scene.getScene('game');
    s.player.setPosition(13311+offset,4925);s.player.heal(100);s.player.ochronaM=0;
    s.noHurtUntil=Infinity;
    window.pack=Array.from({length:6},(_,i)=>{
      const e=s.spawnEnemy(13311,4925-38,undefined,'bandyta',true);
      e.grupaUliczna=true;
      e.setData('worldSlot',['spacing',i]);
      return e;
    });
  },k?4:-4)));
  const snapshot=()=>each(()=>{
    const s=__game.scene.getScene('game');
    return window.pack.map(e=>{
      const b=s.surface.bodies.get(e);
      return b?.life?[b.life,e.hp,b.x,b.y,e.x,e.y,b.version,b.strikes.length]:null;
    });
  });
  const check=async(test,label)=>{
    let v;
    for(let i=0;i<120;i++){
      v=await snapshot();
      if(v.every(a=>a.every(Boolean))&&test(...v))return v;
      await pages[0].waitForTimeout(200);
    }
    throw Error(label+JSON.stringify(v.map(r=>r.map(e=>e?.slice(1)))));
  };
  const same=(a,b)=>a.every((e,i)=>e[0]===b[i][0]&&e[1]===b[i][1]&&Math.hypot(e[2]-b[i][2],e[3]-b[i][3])<.01);
  const min=(row,j)=>Math.min(...row.flatMap((e,i)=>row.slice(i+1).map(f=>Math.hypot(e[j]-f[j],e[j+1]-f[j+1])/1.92)));
  const settled=(a,b)=>same(a,b)&&[a,b].every(row=>min(row,4)>3.9&&row.every(e=>Math.hypot(e[2]-e[4],e[3]-e[5])<.25));
  const [a,b]=await check(settled,'shared positions');
  console.log('minimum m',min(a,4),min(b,4),'unique lives',new Set(a.map(e=>e[0])).size);
  assert.equal(new Set(a.map(e=>e[0])).size,6);
  assert(min(a,2)>4.4 && min(a,2)<20);
  assert(Math.abs(min(a,4)-min(b,4))<.2);
  assert(a.every(e=>Math.hypot(e[2]-13311,e[3]-4925)<25*1.92));
  await Promise.all(pages.map((p,i)=>shot(p,'spacing-'+i)));
  const target=a.map(e=>Math.hypot(e[2]-13311,e[3]-4925));
  const index=target.indexOf(Math.min(...target));
  let hp=a[index][1];
  for(const p of pages){
    await p.evaluate(i=>{
      const s=__game.scene.getScene('game'),e=window.pack[i];
      s.player.setPosition(e.x-3,e.y);
    },index);
    await p.waitForTimeout(1300);
    await p.evaluate(i=>{
      const s=__game.scene.getScene('game');
      window.pack[i].hit(s.player,s.time.now,6,{bohater:true,rodzaj:'ostrze',zywiol:'fizyczny'});
    },index);
    const [x,y]=await check((x,y)=>x[index][1]<hp&&x[index][1]===y[index][1]&&x[index][7]+y[index][7]===0,'synchronized hp');
    assert.equal(x[index][0],a[index][0]);assert.equal(y[index][0],a[index][0]);
    hp=x[index][1];console.log('shared HP',hp);
  }
  console.log('D07 browser OK');
}
