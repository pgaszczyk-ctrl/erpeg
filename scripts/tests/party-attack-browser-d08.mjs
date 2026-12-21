// Called by party-browser.mjs with PARTY_ATTACKS=2 or 4. Real browser clients,
// local PGlite RPC, cosmetic wire fixtures (not a test of input/weapon cooldown).
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function checkAttackSeries(pages,names,tokens,network){
  const n=pages.length;assert.equal(n,names.length);assert([2,4].includes(n));
  const index=new Map(names.map((name,i)=>[tokens.get(name),i]));
  const streams=names.map((_,i)=>(i+1).toString(16).padStart(16,'0'));
  const kinds=['cios','mocny','luk','czar'];const angles=[3.1416,1.5708,0,-1.5708];
  const expected=(s,start=1,count=4)=>Array.from({length:count},(_,i)=>({id:streams[s]+':'+(start+i),kind:kinds[(start-1+i+s)%4],angle:angles[(start-1+i+s)%4]}));
  const allVisible=()=>Promise.all(pages.map((p,i)=>p.waitForFunction(other=>{
    const scene=__game.scene.getScene('game');
    return other.every(name=>scene.children.list.some(c=>c.name==='party-hero:'+name&&c.visible));
  },names.filter((_,s)=>s!==i),{timeout:30000})));
  await allVisible();
  // Half of the observers look in another camera direction.
  for(let i=1;i<n;i+=2)await pages[i].evaluate(()=>__game.scene.getScene('game').kameraTerenu?.turn());
  await sleep(900);
  await Promise.all(pages.map(p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game'), records={}, last={};
    window.__d08records=records;
    s.events.on('postupdate',()=>{
      const ll=s.city.toLatLon(0,0), southPoint=s.city.fromLatLon(ll.lat-.0001,ll.lon);
      const south=Math.atan2(southPoint.x,southPoint.y), quarter=s.cameras.main.quarter??0;
      for(const actor of s.children.list){
        if(!actor.name?.startsWith('party-hero:')||!actor.visible)continue;
        const name=actor.name.slice('party-hero:'.length),id=actor.getData('partyAtakId');
        if(!id||last[name]===id)continue;
        last[name]=id;(records[name]??=[]).push({id,kind:actor.getData('partyAtak'),angle:actor.getData('partyAtakKat'),dir:actor.getData('partyAtakDir'),south,quarter});
      }
    });
  })));
  const read=()=>Promise.all(pages.map(p=>p.evaluate(()=>window.__d08records)));
  let phase=1, start=Date.now();const dropped=new Set(), delayed=new Set();let offline=-1;
  network.attackDrop=body=>{
    const i=index.get(body.p_token);if(i===undefined||body.p_cmd.op!=='sync')return false;
    if(i===offline)return true;
    if(phase===1&&body.p_cmd.pose&&!dropped.has(i)){dropped.add(i);return true;}
    return false;
  };
  network.attackWire=async body=>{
    const i=index.get(body.p_token),p=body.p_cmd.pose;
    if(i===undefined||body.p_cmd.op!=='sync'||!p)return;
    delete p.attacks;delete p.attack;delete p.attackKind;delete p.attackAngle;
    if(phase===1&&!delayed.has(i)){delayed.add(i);await sleep(i%2?300:80);}
    const t=Date.now()-start;
    if(phase===1&&t<2820)p.attacks={stream:streams[i],events:expected(i).map((e,j)=>[j+1,e.kind,e.angle,t+(3-j)*60])};
    if(phase===2&&t<3000){const e=expected(i,5,1)[0];p.attacks={stream:streams[i],events:[[5,e.kind,e.angle,t]]};}
    if(phase===3&&t<3000){const e=expected(i,6,1)[0];p.attacks={stream:streams[i],events:[[6,e.kind,e.angle,t]]};}
  };
  async function waitCount(count){
    const until=Date.now()+14000;
    for(;;){const r=await read();if(r.every((v,i)=>names.every((name,s)=>s===i||(v[name]?.length??0)>=count)))return r;
      if(Date.now()>until)throw Error('Missing animations: '+JSON.stringify(r));await sleep(100);}
  }
  function checkRows(rows,i,s,seq){
    assert.deepEqual(rows.map(({id,kind,angle})=>({id,kind,angle})),seq,`observer ${i}, sender ${s}`);
    for(const e of rows){const d=((Math.round((e.angle+e.south-e.quarter*Math.PI/2)*8/Math.PI)%16)+16)%16;assert.equal(e.dir,d);}
  }
  try{
    let rows=await waitCount(4);await sleep(1000);rows=await read();
    for(let i=0;i<n;i++)for(let s=0;s<n;s++)if(i!==s)checkRows(rows[i][names[s]],i,s,expected(s));
    assert.equal(dropped.size,n);assert.equal(delayed.size,n);
    // Observer zero loses connection long enough that its peer actors expire.
    offline=0;phase=2;start=Date.now();await sleep(7000);
    offline=-1;phase=0;await allVisible();await sleep(1000);
    rows=await read();for(let s=1;s<n;s++)checkRows(rows[0][names[s]],0,s,expected(s));
    // A genuinely new hit after reconnection must render once, not the missed old hit.
    phase=3;start=Date.now();const deadline=Date.now()+12000;
    for(;;){rows=await read();if(names.slice(1).every(name=>rows[0][name]?.some(e=>e.id.endsWith(':6'))))break;
      if(Date.now()>deadline)throw Error('No fresh attack after reconnect: '+JSON.stringify(rows));await sleep(100);}
    for(let s=1;s<n;s++)checkRows(rows[0][names[s]],0,s,[...expected(s),...expected(s,6,1)]);
    console.log(`D08 browser ${n}: mixed types, directions, duplicate snapshots, dropped poll, delay, reconnect OK`);
  }finally{delete network.attackWire;delete network.attackDrop;}
}
