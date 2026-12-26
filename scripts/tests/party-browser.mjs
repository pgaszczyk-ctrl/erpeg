// Run after npm run build or VITE_TEST=1 vite build --outDir dist-test.
// Requires Playwright and @electric-sql/pglite. Only login and non-party RPCs
// are fixtures. The two pages share the actual party migration in memory.
import {preview} from 'vite';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {wejdz,zapamietaj} from './wejscie.mjs';
import {validCode} from '../../src/party/protocol.ts';
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {PGlite} = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const spacing = !!process.env.PARTY_SPACING;
const update = process.env.UPDATE==='1', para = process.env.PARTY_PARA==='1';
const db = update ? (await (await import('../near/healing-db.mjs')).setupHealing([])).db : new PGlite();
assert(!para || update, 'PARTY_PARA wymaga UPDATE=1');
const astral=!!process.env.GRYZEL;
const walk=astral && !!process.env.GRYZEL_WALK;
const record=astral && process.env.GRYZEL_RECORD;
const network={lose:false,lost:false,calls:0,bytes:0,saves:0};
if(update)await db.exec("delete from party_d02_private.rooms;alter table public.players add column token text generated always as (token_hash) stored;alter table public.players alter column exp set default '0'");
else await db.exec(`
create role anon;
create role authenticated;
create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,
  save jsonb,exp text default '0');
create function public._player_by_token(p_token text) returns public.players language sql as
$$select p.* from public.players p where p.token=p_token$$;
`);
await db.exec(`
create schema exp1129;
create function exp1129.zablokuj_token(t text) returns public.players language plpgsql as $$
declare p public.players;
begin
 select * into p from public.players where token=t for update;
 if not found then raise exception 'Sesja wygasła'; end if;
 return p;
end $$;
-- Contract double: preserve revision and exact retry, simulate a failed write
-- after modifying players. D06 must roll back BOTH tables even on false.
create function public.save_game_v2(t text,s jsonb,x text) returns boolean language plpgsql as $$
declare p public.players;
begin
 p:=exp1129.zablokuj_token(t);
 if p.save=s and p.exp=x then return true; end if;
 if (s#>>'{swiat,rew}')::int <= (p.save#>>'{swiat,rew}')::int then raise exception 'stale'; end if;
 update public.players set save=s,exp=x where id=p.id;
 if s?'fail' then raise exception 'failed'; end if;
 return not (s?'refuse');
end $$;
`);
const tokens = new Map();
const attackMode = Number(process.env.PARTY_ATTACKS || 0);
assert([0,2,4].includes(attackMode), 'real RPC admits at most 4');
const attackNames = attackMode === 4 ? ['Jam','Arceus','D08A','D08B'] : ['Jam','Arceus'];
for (const name of attackNames) {
  tokens.set(name,crypto.randomUUID());
  await db.query(`insert into public.players(name,${update?'token_hash':'token'}) values($1,$2)`,[name,tokens.get(name)]);
}
if(update){
  for(const f of ['party_rewards_d06','party_podziemia_155','leczenie_podziemia_155'])await db.exec(fs.readFileSync('docs/sql/'+f+'.sql','utf8'));
  // D06 w wersji 1.155 dzieli nagrodę na PROD. Obie funkcje wczytujemy ze wspólnej migracji.
  const exp=fs.readFileSync('docs/sql/shared_exp_147.sql','utf8');
  await db.exec(`alter table party_d02_private.combat_receipt add column xp_split jsonb;
    do $patch$
    ${exp.slice(exp.indexOf('declare',exp.indexOf('do $migration$')),exp.indexOf('  validate regprocedure:'))}
    body text;
    begin
    ${exp.slice(exp.indexOf('  body:=pg_get_functiondef(inbox)'),exp.indexOf('  body:=pg_get_functiondef(move)'))}
    end $patch$;`);
  await (await import('./update-wspolny.mjs')).wgrajCalosc(db);
}else{
  await db.exec(fs.readFileSync('docs/sql/party_d02.sql','utf8'));
  for(const file of ['party_combat_d04','party_rewards_d06','party_d05','party_spacing_d07'])
    await db.exec(fs.readFileSync('docs/sql/'+file+'.sql','utf8'));
  // The server as deployed: shared EXP weights, the imp guard and 1.153's criticals, crushing blows and bosses' life.
  await db.exec("alter table party_d02_private.combat_credit add column if not exists xp_weights jsonb");
  await db.exec(`update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta}','{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}') where name='RODZINY'`);
  for(const file of ['party_combat_przed_153','party_krytyki_153'])
    await db.exec(fs.readFileSync('docs/sql/'+file+'.sql','utf8'));
}
// The four migrations of this release: with PARTY_ATAKI, PARTY_WROGOWIE, or NOWY=1 for any other run. PRZED=1 = without the last two, PRZED=2 = without the last.
const nowy=!!(update||process.env.NOWY||process.env.PARTY_ATAKI||process.env.PARTY_WROGOWIE), przed=update ? undefined : process.env.PRZED;
if(!update&&(process.env.PARTY_PODZIEMIA||nowy))await db.exec(fs.readFileSync('docs/sql/party_podziemia_155.sql','utf8'));
if(process.env.PARTY_PODZIEMIA&&!nowy)await db.exec(fs.readFileSync('docs/sql/party_sila_156.sql','utf8'));
const zapisy={};
const jakSolo=!!(process.env.PARTY_JAK_SOLO||nowy);
if(jakSolo&&!update){
  // This fixture lacks healing.sql, so the migration's check of exact versions is skipped here (party-jak-solo.mjs covers it).
  await db.exec('create table public.game_settings(k text primary key,v numeric)');
  if(nowy)await (await import('./update-wspolny.mjs')).przygotujArene(db);
  await db.exec(fs.readFileSync('docs/sql/party_zywioly.sql','utf8'));
  await db.exec(fs.readFileSync('docs/sql/party_jak_solo.sql','utf8').replace(/do \$check\$[\s\S]*?end \$check\$;/,''));
  const bezKontroli=f=>db.exec(fs.readFileSync('docs/sql/'+f+'.sql','utf8').replace(/do \$check\$[\s\S]*?end \$check\$;/,''));
  if(nowy && przed!=='1')await bezKontroli('party_ataki');
  if(nowy && !przed){
    await db.exec('create unlogged table party_d02_private.aid_strike(life uuid references party_d02_private.combat_foe(life) on delete cascade,seq bigint,seat bigint,amount numeric,at_time timestamptz,primary key(life,seq))');
    await bezKontroli('party_wrogowie');
  }
}
if(jakSolo)await db.exec('create view public.party_save_view as select name,save from public.players; grant select on public.party_save_view to anon');
await db.exec("update public.players set save='{\"swiat\":{\"generacja\":\"browser\",\"rew\":0}}'::jsonb");
if(astral)await db.exec('alter function public.save_game_v2(text,jsonb,text) security definer');
if(astral&&!update) await db.exec(fs.readFileSync('docs/sql/party_d07.sql','utf8'));
await db.exec('set role anon');
const realm = process.env.PARTY_TEST ? 'test' : 'prod';
const port = Number(process.env.PORT ?? 4301);
const server = await preview({build:{outDir:process.env.OUT || (realm==='test'?'dist-test':'dist')},preview:{host:'127.0.0.1',port,strictPort:true}});
let traffic = 0;
async function party(body) {
  if (attackMode && network.attackWire) await network.attackWire(body);
  const {p_token,p_realm,p_cmd,p_hero}=body;
  assert.equal(p_realm,realm);
  const r=await db.query('select public.party_d02($1,$2,$3::jsonb,$4::jsonb) as snap',
    [p_token,p_realm,JSON.stringify(p_cmd),JSON.stringify(p_hero)]);
  const snap=r.rows[0].snap;
  if (snap.error) console.log('RPC',p_cmd.op,snap.error);
  traffic+=JSON.stringify(snap).length;
  return snap;
}

const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,
  headless:!(astral&&process.env.GRYZEL_PLAY),args:['--disable-webgl','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
let calls = 0;
const host = 'http://127.0.0.1:' + (process.env.PORT || 4301);
const errors = [], pages = [];
const out = 'work/party-'+(walk?'walk-'+process.env.PORT+'-':'')+realm+(process.env.RIFT_CASE||'')+(process.env.KATALOG||'')+'/';
fs.mkdirSync(out,{recursive:true});
const shot = (p,name) => p.screenshot({path:out+'party-'+name+'.png'});
async function login(name,url,mobile) {
  const viewport=mobile?{width:844,height:390}:walk?{width:1024,height:640}:{width:1280,height:800};
  const ctx = await browser.newContext({viewport,
    ...(record?{recordVideo:{dir:record+'/'+name,size:viewport}}:{}),
    hasTouch:mobile,isMobile:mobile,locale:mobile?'en-US':'pl-PL',serviceWorkers:'block'});
  await ctx.addInitScript(()=>localStorage.setItem('exp-instalacja-proponowana','1'));
  const p = await ctx.newPage();
  pages.push(p);if(walk)console.log('start',name,Date.now());
  if(astral)p.on('crash',()=>console.error('crash',name));
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,500))});
  const language = mobile?'en':'pl';
  const player = {name,idik:crypto.randomUUID().slice(0,8).toUpperCase(),start_place:'Lublin',start_x:9476,start_y:12185,map_scale:1.92,
    exp:mobile?500:1500,age:12,dead:false,konto:true,
    save:{swiat:{generacja:'browser',rew:0,czas:Date.now(),dane:{},nr:0,ruchy:[],pozaWalka:0},language,wersjaExp:2,...(astral?{swordSkill:2}:{}),tu:{m:'lublin',x:mobile?13330:13293,y:4925,s:1.92},coins:20,
      story:{st:'koniec',walked:99},flagi:{samouczek:1,nabor:1},equip:mobile?(astral?{bron:'zelazny'}:{}):{bron:'zelazny',zbroja:'skorzana_zbroja'},
      ...(jakSolo?{skills:{miecz:114020,luk:114020,magia:114020},magic:true}:{})}};
  // The full-map spawn falls outside most --bbox extracts. Only adjust
  // the two initial test saves, never reposition a connected character.
  if((attackMode===2 || (astral && !walk)) && process.env.PARTY_SPAWN){
    const coords=process.env.PARTY_SPAWN.split(',').map(Number);
    assert(coords.length===4 && coords.every(Number.isFinite),'PARTY_SPAWN=x1,y1,x2,y2');
    const [x,y]=coords.slice(mobile?2:0);
    player.save.tu={m:'lublin',x,y,s:1.92};
  }
  if(walk){
    // Place the two test saves near open ground. The walk script uses direct
    // keyboard input, not a city route planner or a position change mid-run.
    player.save.tu={m:'lublin',x:mobile?13130:13101,y:5316,s:1.92};
    player.exp=14500;
    player.save.swordSkill=5;
    player.save.equip={bron:'rycerski',zbroja:'kolczuga',helm:mobile?'skorzany_helm':'zelazny_helm',dystans:'tarcza_okuta'};
  }
  await zapamietaj(ctx,name,player.idik);
  await ctx.addInitScript(n=>localStorage.setItem('exp-wyglad-pokazany:'+n.toLowerCase(),'1'),name);
  let logged = false;
  await ctx.route('**/*',async r=>{
    const u = new URL(r.request().url()), fn = u.pathname.split('/').pop();
    if (u.origin===host) return r.continue();
    if (!u.hostname.endsWith('.supabase.co')) return r.abort();
    let json = null;
    if (fn==='party_d02') {
      calls++;
      const body=r.request().postDataJSON();
      assert.equal(body.p_token,tokens.get(name));
      if (attackMode && network.attackDrop?.(body)) return r.abort();
      json=await party(body);
    }
    if (['party_frame_d05','party_rewards_d06','party_save_d06'].includes(fn)){
      const q=r.request().postDataJSON();
      assert.equal(q.p_token,tokens.get(name));assert.equal(q.p_realm,realm);
      const params=fn==='party_frame_d05'?[q.p_room,JSON.stringify(q.p_commands)]:
        fn==='party_rewards_d06'?[q.p_death,q.p_after]:[JSON.stringify(q.p_claims),JSON.stringify(q.p_save),q.p_exp];
      const signature=fn==='party_frame_d05'?'$3::uuid,$4::jsonb':fn==='party_rewards_d06'?'$3::uuid,$4::jsonb':'$3::jsonb,$4::jsonb,$5::text';
      const result=await db.query('select public.'+fn+'($1,$2,'+signature+') as snap',[q.p_token,realm,...params]);
      json=result.rows[0].snap;
      if(process.env.PARTY_PODZIEMIA && fn==='party_frame_d05')q.p_commands.forEach((c,i)=>{if(c.op==='start'||c.op==='reset')console.log(name,c.op,c.wave,c.groupKey,json?.[i]?.error??'ok',c.enemies?.length)});
      if(fn==='party_save_d06')network.saves++;
      if(para && fn==='party_frame_d05')network.ramka?.(name,json);
      if(astral&&fn!=='party_frame_d05') console.log(fn,name);
      network.calls++;network.bytes+=JSON.stringify(json).length+JSON.stringify(q).length;
      if(network.lose && q.p_commands?.some(c=>c.op==='hit') && json?.some(s=>s.ack)){
        network.lose=false;network.lost=true;return r.abort();
      }
    }
    if (astral&&fn==='party_d07') {
      const q=r.request().postDataJSON();
      assert.equal(q.p_token,tokens.get(name));assert.equal(q.p_realm,realm);
      // Reproducible RNG, only inside this disposable PGlite. The game still rolls the boss.
      if(q.p_cmd.op==='open'&&process.env.RIFT_CASE){
        const want=process.env.RIFT_CASE;
        for(let i=1;i<=20;i++){
          await db.query('select setseed($1)',[i/23]);
          const draw=(await db.query("select (array['Oby','Gryzel','Flor'])[1+floor(random()*3)::int] as id")).rows[0].id;
          if(draw===want){await db.query('select setseed($1)',[i/23]);break}
        }
      }
      json=(await db.query('select public.party_d07($1,$2,$3,$4) as a',[q.p_token,realm,q.p_room,q.p_cmd])).rows[0].a;
      if(!['step','read','strike'].includes(q.p_cmd.op)) console.log(name,q.p_cmd.op,json?.stage);
    }
    if (fn==='login') {
      if(spacing) console.log('login',name);
      const data = r.request().postDataJSON();
      assert.equal(data.p_name,name);
      assert.equal(data.p_idik,player.idik);
      logged = true;
      json = {token:tokens.get(name),player};
    }
    if (['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn)) json=[];
    if (fn==='game_settings') json={};
    if (fn==='server_now') json=new Date().toISOString();
    if (['heartbeat','logout','log_error','save_game_v2'].includes(fn)) json=true;
    if(jakSolo&&fn==='save_game_v2'){
      const q=r.request().postDataJSON();zapisy[name]=(zapisy[name]??0)+1;
      await db.exec('reset role');await db.query('update public.players set save=$2,exp=$3 where token=$1',[q.p_token,JSON.stringify(q.p_save),nowy&&!process.env.PARTY_JAK_SOLO?String(q.p_exp):'0']);await db.exec('set role anon');
    }
    if(astral&&fn==='save_game_v2'){
      const q=r.request().postDataJSON();
      if(q.p_save?.flagi?.gryzelOstatni){
        assert.equal(q.p_token,tokens.get(name));
        const rs=await db.query('select public.save_game_v2($1,$2,$3) as ok',[q.p_token,JSON.stringify(q.p_save),q.p_exp]);
        assert(rs.rows[0].ok);console.log('saved scroll',name,q.p_save.flagi.gryzelOstatni);
      }
    }
    return r.fulfill({json});
  });
  if(spacing){
    await p.goto(url+'#postac='+name+'&kod='+player.idik);
    await p.waitForFunction(()=>window.__game?.scene.isActive('game') && document.querySelector('#loading-map')?.hidden,null,{timeout:100000}).catch(async e=>{
      console.log(await p.evaluate(()=>document.body.innerText.slice(-400)));throw e;
    });
    assert(logged);
    console.log("ready",name);
    await p.evaluate(()=>{const s=__game.scene.getScene('game');__game.scene.getScene('ui').closeDialog();s.witam=false;s.scene.resume();s.game.sound.mute=true;s.player.ochronaM=0});
    return p;
  }
  // Since 1.148 the device remembers the character: no code form (wejscie.mjs).
  await p.goto(url);
  await wejdz(p,name);
  await p.waitForFunction(()=>window.__game?.scene.isActive('game') && document.querySelector('#loading-map')?.hidden,null,{timeout:120000});
  assert(logged);
  assert.equal(await p.evaluate(()=>__session.name),name);
  console.log('login',name);
  return p;
}
const pos = p=>p.evaluate(()=>{const s=__game.scene.getScene('game');return [s.city.id,s.player.x,s.player.y]});
const click = (p,name)=>p.getByRole('button',{name,exact:true}).click({timeout:8000});
const close = async p=>{await p.locator('.k-valve').click();await p.waitForTimeout(300)};
const board = async (p,i)=>{
  await p.evaluate(i=>{const s=__game.scene.getScene('game');__game.scene.getScene('ui').openTablica(s.city.tablice[i])},i);
  if (!i || p===pages[0]) await shot(p,'ogloszenia');
  await p.locator('.d-pin').click({timeout:6000});
};
async function check() {
  if(spacing||para){
    const hero={level:5,outfit:{}};
    const team=(name,p_cmd)=>party({p_token:tokens.get(name),p_realm:realm,p_cmd,p_hero:hero});
    const {party:room}=await team('Jam',{op:'create',goal:'walk'});
    await team('Arceus',{op:'join',code:room.invite.code});
    const url=host+'/?lang=pl&wysokoscSlonca=40&pogoda=czysto&scenki=0&lowiska=0&ostrosc=1';
    if(para){
      const a=await login('Jam',url,false), b=await login('Arceus',url,true);
      await (await import('./party-para-browser.mjs')).walkaPary(a,b,shot,network,db);
      assert.deepEqual(errors,[]);
      return;
    }
    const pair=await Promise.all([login('Jam',url,false),login('Arceus',url,true)]);
    await (await import('./party-spacing-browser.mjs')).checkSpacing(pair,shot);
    assert.deepEqual(errors,[]);
    return;
  }
  const a = await login('Jam',host+'/?lang=pl&wysokoscSlonca=40&pogoda=czysto',false);
  if(process.env.PARTY_COMBAT){
    assert(await a.evaluate(()=>{
      const s=__game.scene.getScene('game'),p=s.player;
      const e=s.spawnEnemy(p.x+5,p.y,undefined,'glut',true);
      e.grupaUliczna=true;
      const hp=e.hp;
      e.hit(p,s.time.now,1,{bohater:true,rodzaj:'ostrze'});
      const ok=e.hp<hp && !e.partyHit;
      s.enemies=s.enemies.filter(x=>x!==e);e.destroy();
      return ok;
    }));
    assert.equal(network.calls,0);
  }
  await a.keyboard.press('i');
  {
    await a.locator('.k-valve').waitFor();
    await a.waitForTimeout(1800);
    assert(calls<=1,'solo should have no polling');
    await a.locator('[data-strona=party]').click({timeout:10000});
    await a.locator('.d-party input').waitFor();
    await shot(a,'solo');
    if(!walk){
      await a.locator('.d-party input').fill('OOOOOO');
      await click(a,'Dołącz');
      await a.getByText('Nie ma takiego zaproszenia.').waitFor();
    }
    await a.selectOption('.d-party select','rift');
    await click(a,'Zwołaj drużynę');
    const url = await a.locator('.d-invite a').getAttribute('href');
    assert(url.startsWith(host+'/#party=') && validCode(url.split('=')[1]));
    await a.waitForTimeout(300);
    await shot(a,'kod');
    const b = await login('Arceus',url,true);
    await b.getByRole('button',{name:'Accept',exact:true}).waitFor({timeout:15000});
    await shot(b,'zaproszenie');
    const before = await Promise.all([pos(a),pos(b)]);
    assert.notDeepEqual(...before);
    if (process.env.PARTY_CODE) {
      await click(b,'Decline');
      await b.locator('.d-party input').fill(url.split('=')[1]);
      await click(b,'Join');
    }
    await click(b,'Accept');
    for (const p of pages) await p.locator('.d-member canvas').nth(1).waitFor({timeout:8000});
    assert.deepEqual(await Promise.all([pos(a),pos(b)]),before);
    console.log('two members, unchanged',before);
    await shot(a,'PC');
    await shot(b,'telefon');
    if(!walk){
      await b.evaluate(async()=>{if(document.fullscreenElement) await document.exitFullscreen()});
      await b.waitForTimeout(300);
      await b.setViewportSize({width:390,height:844});
      await b.waitForTimeout(700);
      await shot(b,'pion');
      assert.equal(await b.evaluate(()=>new Set([...document.querySelectorAll('.k-tab')].map(e=>e.offsetTop)).size),1);
      await b.setViewportSize({width:844,height:390});
      await b.waitForTimeout(600);
    }
    await close(a); await close(b);
    if (attackMode) {
      for (const name of attackNames.slice(2)) {
        const p = await login(name,url,true);
        await click(p,'Accept');
        await p.locator('.d-member canvas').nth(1).waitFor({timeout:8000});
        await close(p);
      }
      await (await import('./party-attack-browser-d08.mjs')).checkAttackSeries(pages, attackNames, tokens, network);
      assert.deepEqual(errors,[]);
      return;
    }
    if(astral && process.env.GRYZEL_PLAY){
      console.log('Drużyna gotowa. W plecaku Jam wybierz Kamień wyzwania. Zamknij okno, aby zakończyć.');
      await a.bringToFront();
      await Promise.race(pages.map(page=>page.waitForEvent('close',{timeout:0})));
      return;
    }
    if(astral) {
      const {testRift}=await import(walk?'./gryzel-walk.mjs':'./gryzel-browser.mjs');
      return testRift({a,b,pages,db,shot,pos,errors,network});
    }
    const peer = (p,name) => p.evaluate(name=>{
      const s=__game.scene.getScene('game');
      const o=s.children.list.find(c=>c.name==='party-hero:'+name);
      return o?.visible ? [o.x,o.y] : null;
    },name);
    const waitPeer = async (p,name,previous=null) => {
      for (let k=0;k<50;k++) {
        const xy=await peer(p,name);
        if (xy && (!previous || Math.hypot(xy[0]-previous[0],xy[1]-previous[1])>1)) return xy;
        await p.waitForTimeout(200);
      }
      throw Error('missing peer or motion '+name);
    };
    const [remoteB,remoteA]=await Promise.all([waitPeer(a,'Arceus'),waitPeer(b,'Jam')]);
    console.log('visible',remoteB,remoteA);
    await shot(a,'world-PC'); await shot(b,'world-phone');
    if(process.env.PARTY_PODZIEMIA){
      await (await import('./party-podziemia-browser.mjs')).podziemia(a,b,shot,network,db);
      assert.deepEqual(errors,[]);
      return;
    }
    if(process.env.PARTY_ATAKI){
      await (await import('./party-ataki-browser.mjs')).ataki(a,b,shot,db,przed==='1');
      assert.deepEqual(errors,[]);
      return;
    }
    if(process.env.PARTY_WROGOWIE){
      await (await import('./party-wrogowie-browser.mjs')).wrogowie(a,b,shot,db,przed);
      assert.deepEqual(errors,[]);
      return;
    }
    if(process.env.PARTY_JAK_SOLO){
      await (await import('./party-jak-solo-browser.mjs')).jakSolo(a,b,shot,db,zapisy);
      assert.deepEqual(errors,[]);
      return;
    }
    if(process.env.PARTY_COMBAT){
      await (await import('./party-combat-browser.mjs')).fight(a,b,shot,network,db);
      assert(network.saves>=2);
      assert.deepEqual(errors,[]);
      return;
    }
    const trigger = p=>p.locator('.d-hero-tap');
    const choices = p=>p.locator('.d-signal-menu [data-signal=wait]');
    const attack = p=>p.evaluate(()=>__game.scene.getScene('game').player.ostatniCios);
    const anchorCheck = async p=>p.waitForFunction(()=>{
      const a=__game.scene.getScene('game').partyHeroAnchor();
      const r=document.querySelector('.d-hero-tap').getBoundingClientRect();
      return a && Math.abs(r.x+r.width/2-a.x)<3 && Math.abs(r.y+r.height/2-a.y)<3;
    },null,{timeout:5000});
    for (const p of pages) {await trigger(p).waitFor({timeout:8000}); await anchorCheck(p)}
    const oldAttack = await attack(a);
    const oldPos = await pos(a);
    await trigger(a).click();
    await choices(a).waitFor();
    assert.equal(await attack(a),oldAttack);
    assert.deepEqual(await pos(a),oldPos);
    await shot(a,'sygnaly-bohater-PC');
    // Actual touch input on the second client. A slide on the hero is not a tap.
    const tb = await trigger(b).boundingBox();
    const cdp=await b.context().newCDPSession(b);
    const pt=(dx,dy)=>[{x:tb.x+tb.width/2+dx,y:tb.y+tb.height/2+dy}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt(0,0)});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pt(35,0)});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert(await choices(b).isHidden());
    const touchAttack = await attack(b);
    await trigger(b).tap();
    await choices(b).waitFor();
    assert.equal(await attack(b),touchAttack);
    await shot(b,'sygnaly-bohater-telefon');
    await trigger(b).tap();
    assert(await choices(b).isHidden());
    const received = b.waitForResponse(async r=>r.url().endsWith('/party_d02') && (await r.json()).party?.ping?.signal==='wait');
    await click(a,'Poczekaj!');
    await received;
    await b.locator('.d-signal-bubble').filter({hasText:'Jam · Wait!'}).waitFor({timeout:6000});
    await a.locator('.d-signal-bubble').filter({hasText:'Jam · Poczekaj!'}).waitFor({timeout:6000});
    await shot(b,'sygnaly-dymek-telefon');
    // Touch the actual joystick with the signal menu open. It must close and
    // movement must remain available, without sending an extra signal.
    await trigger(b).tap();
    const joy = await b.evaluate(()=>{
      const ui=__game.scene.getScene('ui');
      return {x:Math.round(ui.joyHome.x),y:Math.round(ui.joyHome.y)};
    });
    const bp = await pos(b);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joy]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:joy.x+40,y:joy.y}]});
    await b.waitForFunction(x=>Math.abs(__game.scene.getScene('game').player.x-x)>1,bp[1],{timeout:8000});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert(await choices(b).isHidden());
    console.log('remote movement after touch',await waitPeer(a,'Arceus',remoteB));
    await a.keyboard.down('d');
    await a.waitForTimeout(640);
    await a.keyboard.up('d');
    console.log('remote movement after keyboard',await waitPeer(b,'Jam',remoteA));
    await shot(b,'walk-phone');
    // The remote copy moves its legs while walking (frames change), soon after the walk starts.
    const remote = (p,name,key)=>p.evaluate(([n,k])=>__game.scene.getScene('game').children.list
      .find(c=>c.name==='party-hero:'+n)?.getData(k)??null,[name,key]);
    const k0 = await remote(b,'Jam','partyKlatki');
    const walkStart = Date.now();
    await a.keyboard.down('a');
    await b.waitForFunction(k0=>(__game.scene.getScene('game').children.list
      .find(c=>c.name==='party-hero:Jam')?.getData('partyKlatki')??0)>=k0+3,k0,{timeout:8000,polling:30});
    console.log('remote legs moving after',Date.now()-walkStart,'ms');
    await a.waitForTimeout(1200);
    await a.keyboard.up('a');
    const k1 = await remote(b,'Jam','partyKlatki');
    assert(k1-k0>=6,'remote legs barely moved: '+(k1-k0)+' frames');
    // An attack is shown on the other client (the counter travels with the pose). Arceus swings the
    // stick (Jam's training sword needs more skill than the fixture has, so it cannot swing).
    await b.waitForTimeout(900);
    const seenAttack = a.waitForFunction(()=>__game.scene.getScene('game').children.list
      .find(c=>c.name==='party-hero:Arceus')?.getData('partyAtak'),null,{timeout:8000,polling:20});
    const attackStart = Date.now();
    const swungAt = await attack(b);
    await b.keyboard.press('Space');
    const kind = await (await seenAttack).jsonValue();
    assert.notEqual(await attack(b),swungAt);
    console.log('remote attack',kind,'after',Date.now()-attackStart,'ms');
    assert(['cios','mocny'].includes(kind));
    await a.waitForTimeout(120);
    await shot(a,'atak-PC');
    await b.evaluate(async()=>{if(document.fullscreenElement) await document.exitFullscreen()});
    await b.waitForTimeout(300);
    // The trigger follows the hero after movement and quarter-turn.
    await anchorCheck(b);
    await a.evaluate(()=>__game.scene.getScene('game').kameraTerenu?.turn());
    await a.waitForTimeout(850);
    await anchorCheck(a);
    await shot(a,'rotated');
    await b.evaluate(async()=>{if(document.fullscreenElement) await document.exitFullscreen()});
    await b.waitForTimeout(300);
    await b.setViewportSize({width:390,height:844});
    await b.waitForTimeout(700);
    await trigger(b).tap();
    await choices(b).waitFor({timeout:8000});
    await shot(b,'sygnaly-bohater-pion');
    await trigger(b).tap();
    await b.evaluate(async()=>{if(document.fullscreenElement) await document.exitFullscreen()});
    await b.waitForTimeout(300);
    await b.setViewportSize({width:844,height:390});
    await b.waitForTimeout(600);
    console.log('D01 hero tap, touch drag, joystick, signal bubble, rotation OK');
    const first = await a.evaluate(()=>{
      const s=__game.scene.getScene('game');
      return Math.max(0,s.city.tablice.findIndex(t=>!!s.kartkaNaTablicy(t)));
    });
    await board(a,first);
    await a.getByText('Na tym słupie nie ma ogłoszeń.').waitFor();
    await a.locator('.d-board>.k-plate').click();
    await a.locator('.tb-gora button').click();
    for (const p of [b,a]) {
      await p.keyboard.press('i');
      await click(p,p===a?'Opuść drużynę':'Leave party');
      await p.locator('.d-party input').waitFor();
      await close(p);
    }
    for (const p of pages) assert.equal(await peer(p,p===a?'Arceus':'Jam'),null);
    await board(a,first);
    await click(a,'Zwołaj drużynę');
    await a.locator('.d-notice').waitFor();
    await shot(a,'slup');
    await board(b,first===0?1:0);
    await b.getByText('No listings on this board.').waitFor();
    await b.locator('.d-board>.k-plate').click();
    await b.locator('.tb-gora button').click();
    await board(b,first);
    await b.locator('.d-notice').waitFor();
    await shot(b,'tablica');
    await click(b,'Join');
    await b.getByText('Free slots: 2').waitFor();
    assert.deepEqual(errors,[]);
    console.log('Party browser OK',realm,calls,traffic);
  }
}
try { await check(); } catch (e) {
  if(astral)console.error('D07',e);
  for (const [i,p] of pages.entries()) {
    if(!await shot(p,'debug'+i).catch(()=>null))continue;
    console.log(await p.evaluate(()=>[document.querySelector('.d-party')?.innerText,document.querySelector('.d-status')?.innerText,window.__game?.scene.getScene('ui')?.hasDialog]));
  }
  throw e;
} finally {
  if(record)await Promise.all(pages.map(p=>p.context().close()));
  await browser.close(); await server.close(); await db.close();
}
