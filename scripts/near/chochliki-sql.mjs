// Node 24, PGlite in memory only. Rehearse on top of shared EXP distribution.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {ROLE,RODZINY} from '../../src/balans/grupy/dane.ts';
const {PGlite}=createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db=new PGlite();
const sql=n=>db.exec(readFileSync(new URL('../../docs/sql/'+n+'.sql', import.meta.url),'utf8'));
const scalar=async (q,...p)=>(await db.query(q,p)).rows[0].v;
try {
  await db.exec(`create role anon;create role authenticated;
    create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
    create function public._player_by_token(p_token text) returns public.players language sql as
    $$select p.* from public.players p where p.token=p_token$$;`);
  for (const f of ['party_d02','party_combat_d04','party_d05','party_spacing_d07']) await sql(f);
  await db.exec('alter table party_d02_private.combat_credit add column xp_weights jsonb');
  for (const f of ['monster_exp_147','chochliki_warta','chochliki_warta']) await sql(f);
  assert.deepEqual(await scalar("select data#>'{glut,warta}' v from party_d02_private.combat_rule where name='RODZINY'"),RODZINY.glut.warta);

  const a=crypto.randomUUID(),b=crypto.randomUUID();
  await db.query("insert into players(name,token) values('A',$1),('B',$2)",[a,b]);
  const party=async(token,cmd)=>(await scalar("select party_d02($1,'test',$2,$3) v",token,cmd,{level:1,outfit:{}})).party;
  const room=await party(a,{op:'create',goal:'walk'});
  await party(b,{op:'join',code:room.invite.code});
  const here={lat:51.25,lon:22.56};
  for(const id of [a,b])await party(id,{op:'sync',pose:{...here,level:0,lift:0,walking:false,angle:0}});
  const scope={partyId:room.id,groupKey:'ulica:guard'};
  const call=async(token,cmd)=>(await scalar("select party_frame_d05($1,'test',$2,$3::jsonb) v",token,room.id,JSON.stringify([{...scope,...cmd}])))[0];
  const move=async(token,metres)=>db.query(`update party_d02_private.members
    set pose=jsonb_set(pose,'{lat}',to_jsonb($1::float8)),moved=now()
    where player=(select id from players where token=$2)`,[here.lat+metres/111195,token]);
  const def=RODZINY.glut;
  assert.equal((await call(a,{op:'read',grate:true})).error,'invalid');
  for (let wave=1;wave<=5;wave++) {
    // Skip combat between assertions, not the server's roster validation or damage roll.
    await db.exec('update party_d02_private.combat_site set next_at=1;update party_d02_private.members set moved=now()');
    const enemies=(def.sklad[wave]??['bazowa']).map((_,i)=>({...here,kind:i===0&&wave===5?def.lider:'glut',slot:wave+'/'+i}));
    const start={op:'start',wave,...here,enemies};
    if(wave>1){
      for(const grate of [undefined,false,null,'true',1]){
        assert.equal((await call(a,{...start,grate})).error,'denied');
      }
      await move(b,12.1);
      // The other party member is in reach. Moving the submitted centre must not help B.
      assert.equal((await call(b,{...start,grate:true,lat:here.lat+8/111195})).error,'denied');
      assert.equal((await call(a,{op:'read'})).wave,wave-1);
      await move(a,11.9);
    }
    const info=await call(a,wave===1?start:{...start,grate:true});
    assert.equal(info.wave,wave,JSON.stringify(info));
    const replay=await call(b,start);
    assert.deepEqual(replay.enemies.map(e=>e.lifeId),info.enemies.map(e=>e.lifeId));
    await move(a,0);
    const peer=await call(b,{op:'read'});
    for(const e of info.enemies){
      const base=def.warta.hp[wave]??(wave===1?10:40);
      assert(Math.abs(e.maxHp-2*base*ROLE[e.role].hp)<1e-6);
      const other=peer.enemies.find(v=>v.lifeId===e.lifeId);
      assert.equal(other.maxHp,e.maxHp);
      assert.equal(other.resistance,e.resistance);
    }
    const guards=info.enemies.filter(e=>e.resistance==='fizyczny');
    assert.equal(guards.length,wave<3?0:1);
    if(wave>=3)assert.equal(guards[0].role,'dobosz');
    if(wave===3){
      const lifeId=guards[0].lifeId;
      for(const until of [Date.now()+500000,Date.now()-1,'bad',Date.now()+999999]){
        await db.query('update public.players set save=$1 where token=$2',[{equip:{bron:'miecz_rekruta'},nasycenia:{miecz_rekruta:{e:'mroz',until}}},a]);
        await db.exec('update party_d02_private.combat_clock set ready=0');
        const result=await call(a,{op:'hit',lifeId,actionId:crypto.randomUUID(),at:Date.now(),effect:'normal'});
        const dmg=result.ack?.damage;
        assert((until>Date.now()&&until-Date.now()<600000?[3,4.5]:[.1,.15]).includes(dmg),JSON.stringify(result));
      }
    }
  }
  await db.exec('update party_d02_private.combat_clock set opened=0');
  await move(b,35);
  for(const wave of [1,2]){
    const enemies=(RODZINY.bandyta.sklad[wave]??['bazowa']).map((_,i)=>({...here,kind:'bandyta',slot:wave+'/'+i}));
    const other=await call(b,{op:'start',wave,...here,groupKey:'ulica:other',enemies});
    assert.equal(other.wave,wave);
    await db.exec("update party_d02_private.combat_site set next_at=1 where site='ulica:other'");
  }
  await db.exec(`update party_d02_private.members set pose=jsonb_set(pose,'{lat}','51.26');`);
  const retreat=await call(a,{op:'reset'});
  assert.equal(retreat.rank,4);
  for(const e of retreat.enemies)assert(Math.abs(e.maxHp-2*116*ROLE[e.role].hp)<1e-6);
  assert.equal(retreat.enemies.filter(e=>e.resistance==='fizyczny').length,1);
  console.log('OK: D04/D05 + D07 + 1.147, two members, grate flag, 11.9/12.1 m, centre, duplicates, other family, all ranks, frost expiry, retreat, migration replay');
} finally { await db.close(); }
