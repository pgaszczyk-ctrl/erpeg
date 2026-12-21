import assert from 'node:assert/strict';
import {plan} from '../../src/astral/cave.ts';
const log=(...s)=>console.log(Date.now(),...s);
const sleep=t=>new Promise(r=>setTimeout(r,t));
const held=new Map();
async function steer(p,x,y,stop=1.5){
  const down=held.get(p)||[],want=[];
  if(Math.hypot(x,y)>stop){
    if(Math.abs(x)>Math.abs(y)*.42)want.push(x>0?'d':'a');
    if(Math.abs(y)>Math.abs(x)*.42)want.push(y>0?'s':'w');
  }
  for(const k of down)if(!want.includes(k))await p.keyboard.up(k);
  for(const k of want)if(!down.includes(k))await p.keyboard.down(k);
  held.set(p,want);
}
export async function testRift({a,b,pages,db,shot,pos,errors,network}){
  // Read only. SQL is the same RPC as the game.
  const read=async()=> {
    const data=await db.exec('reset role;select data from party_d02_private.rift;set role anon;');
    return data[1].rows[0]?.data;
  };
  log('party');
  for(const p of pages){
    await p.keyboard.press('i');await p.locator('.k-valve').waitFor();
    await p.locator('[data-strona=kufer],[data-strona=postac]').click();
  }
  await a.locator('#challenge-stone').waitFor();
  assert(!await b.locator('#challenge-stone').isVisible());
  await shot(a,'stone');await b.locator('.k-valve').click();
  await sleep(900);await a.locator('#challenge-stone').click();
  await a.locator('#rift-hud [data-op=close]').waitFor({timeout:30000});
  const gate=(await read()).gate;
  const g=await a.evaluate(g=>{
    const s=__game.scene.getScene('game'),p=s.city.fromLatLon(g.lat,g.lon),h=s.player;
    if(s.city.roadWithin(p.x,p.y,10*1.92))throw Error('close to road');
    if(s.city.buildingWithin(p.x,p.y,50*1.92))throw Error('close to buildings');
    return {x:p.x,y:p.y,d:Math.hypot(p.x-h.x,p.y-h.y)/1.92};
  },gate);
  assert(g.d>=50&&g.d<=500);log('gate',g);
  await Promise.all(pages.map(async(p,i)=>{
    for(let n=0;n<250;n++){
      const [,x,y]=await pos(p);
      if(n%22===0)log('walk gate',i,x,y);
      const dx=(g.x-x)/1.92,dy=(g.y-y)/1.92;
      if(Math.hypot(dx,dy)<(i?3:12)){await steer(p,0,0);return}
      await steer(p,dx,dy);await sleep(100);
    }
    throw Error('gate unreachable '+i);
  }));
  await sleep(2200);await shot(a,'gate');
  const before=await Promise.all(pages.map(pos));
  const xp=await Promise.all(pages.map(p=>p.evaluate(()=>__session.exp)));
  log('enter',before);
  await a.locator('[data-op=enter]').click();
  await b.locator('[data-op=yes]').waitFor();
  const ask=await read();assert.equal(ask.stage,'ask');assert(Math.abs(ask.end-Date.now()-15000)<2500);
  await shot(a,'countdown');await shot(b,'ask');await sleep(1650);await a.locator('[data-op=yes]').click();
  for(const p of pages)await p.locator('[data-op=leave]').waitFor({timeout:30000});
  const r=await read();
  console.log('boss roll',r.demon,r.seed);assert.equal(r.seed%4,r.demon==='Flor'?2:0);
  if(process.env.RIFT_CASE)assert.equal(r.demon,process.env.RIFT_CASE);
  for(const p of pages)assert.equal(await p.evaluate(()=>__game.scene.getScene('game').enemies.find(e=>e.astralBoss).getData('demon')),r.demon);
  assert(Date.now()>=ask.end);log('cave',r.seed,r.max,r.level,r.mobs);
  assert(r.mobs.length===6||r.mobs.length===7);assert.equal(r.stage,'run');assert.equal(Object.keys(r.squad).length,2);
  for(const p of pages){
    const ratio=await p.evaluate(()=>{const c=__game.scene.getScene('game').cameras.main;return c.zoomY/c.zoomX});
    assert(Math.abs(ratio-.62)<.001);assert.doesNotMatch(await p.locator('#rift-hud').innerText(),/Do Gryzla|To Grisel/);
  }
  await sleep(800);await shot(a,'start');await shot(b,'startMobile');
  const {fight}=await import('./gryzel-path.mjs');
  await fight({pages,log,sleep,shot,read,steer,path:plan(r.seed).path});
  const win=await read();
  assert.equal(win.stage,'win');assert.equal(win.hp,0);
  assert(Object.values(win.squad).every(h=>h.hits>0));
  for(let i=0;i<35&&network.saves<2;i++)await sleep(300);
  log('win',win.squad,win.absorbed,network.saves);
  await sleep(900);await shot(a,'win');await shot(b,'winMobile');assert.equal(network.saves,2);
  const {collect}=await import('./astral-scroll.mjs');
  await collect({pages,db,shot,network,id:r.demon,xp});
  await a.waitForTimeout(2100);await shot(a,'departure');
  for(const [i,p] of pages.entries()){
    await p.waitForFunction(()=>!__game.scene.getScene('game').city.loch);
    const after=await pos(p);log('return',after);assert(Math.hypot(after[1]-before[i][1],after[2]-before[i][2])<4);
  }
  assert(Date.now()-win.at>=5000);assert.equal(await read(),undefined);
  await sleep(1300);await a.keyboard.press('i');await a.locator('[data-strona=ksiega]').click();
  await a.getByText('Pamiętnik postaci').waitFor();
  await a.getByText(/legendarny schemat 1\/[37]/).waitFor();
  await shot(a,'journal');
  await sleep(2600);assert.deepEqual(errors,[]);log('Rift walk OK',r.demon);
}
