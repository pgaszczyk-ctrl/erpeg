// Run after npm run build or VITE_TEST=1 vite build --outDir dist-test.
// Requires Playwright and @electric-sql/pglite. Only login and non-party RPCs
// are fixtures. The two pages share the actual party migration in memory.
import {preview} from 'vite';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validCode} from '../../src/party/protocol.ts';
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {PGlite} = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const network={lose:false,lost:false,calls:0,bytes:0,saves:0};
await db.exec(`
create role anon;
create role authenticated;
create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,
  save jsonb,exp text default '0');
create function public._player_by_token(p_token text) returns public.players language sql as
$$select p.* from public.players p where p.token=p_token$$;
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
for (const name of ['Jam','Arceus']) {
  tokens.set(name,crypto.randomUUID());
  await db.query('insert into public.players(name,token) values($1,$2)',[name,tokens.get(name)]);
}
await db.exec(fs.readFileSync('docs/sql/party_d02.sql','utf8'));
for(const file of ['party_combat_d04','party_rewards_d06','party_d05'])
  await db.exec(fs.readFileSync('docs/sql/'+file+'.sql','utf8'));
await db.exec("update public.players set save='{\"swiat\":{\"generacja\":\"browser\",\"rew\":0}}'::jsonb");
await db.exec('set role anon');
const realm = process.env.PARTY_TEST ? 'test' : 'prod';
const port = Number(process.env.PORT ?? 4301);
const server = await preview({build:{outDir:process.env.OUT || (realm==='test'?'dist-test':'dist')},preview:{host:'127.0.0.1',port,strictPort:true}});
let traffic = 0;
async function party(body) {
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
  headless:true,args:['--disable-webgl']});
let calls = 0;
const host = 'http://127.0.0.1:' + (process.env.PORT || 4301);
const errors = [], pages = [];
const out = 'work/party-'+realm+'/';
fs.mkdirSync(out,{recursive:true});
const shot = (p,name) => p.screenshot({path:out+'party-'+name+'.png'});
async function login(name,url,mobile) {
  const ctx = await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},
    hasTouch:mobile,isMobile:mobile,locale:mobile?'en-US':'pl-PL',serviceWorkers:'block'});
  const p = await ctx.newPage();
  pages.push(p);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,500))});
  const language = mobile?'en':'pl';
  const player = {name,idik:crypto.randomUUID().slice(0,8).toUpperCase(),start_place:'Lublin',start_x:9476,start_y:12185,map_scale:1.92,
    exp:mobile?500:1500,age:12,dead:false,konto:true,
    save:{swiat:{generacja:'browser',rew:0,czas:Date.now(),dane:{},nr:0,ruchy:[],pozaWalka:0},language,wersjaExp:2,tu:{m:'lublin',x:mobile?13330:13293,y:4925,s:1.92},coins:20,
      story:{st:'koniec',walked:99},flagi:{samouczek:1,nabor:1},equip:mobile?{}:{bron:'zelazny',zbroja:'skorzana_zbroja'}}};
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
      if(fn==='party_save_d06')network.saves++;
      network.calls++;network.bytes+=JSON.stringify(json).length+JSON.stringify(q).length;
      if(network.lose && q.p_commands?.some(c=>c.op==='hit') && json?.some(s=>s.ack)){
        network.lose=false;network.lost=true;return r.abort();
      }
    }
    if (fn==='login') {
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
    return r.fulfill({json});
  });
  await p.goto(url);
  const openLogin = async () => {
    if (realm==='prod') await p.getByRole('button',{name:/^(Wczytaj postać|Load character)$/}).click();
  };
  await openLogin();
  const input = p.locator('#menu [name=username]');
  await input.waitFor({timeout:60000});
  assert(!logged && !new URL(p.url()).hash);
  if (mobile) {
    await p.reload(); await openLogin();
    await input.waitFor();
    assert(!logged);
  }
  await input.fill(name);
  await p.locator('#menu [name=password]').fill(player.idik);
  await p.locator('#menu button[type=submit]').click();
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
    await a.locator('.d-party input').fill('OOOOOO');
    await click(a,'Dołącz');
    await a.getByText('Nie ma takiego zaproszenia.').waitFor();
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
    await b.evaluate(async()=>{if(document.fullscreenElement) await document.exitFullscreen()});
    await b.waitForTimeout(300);
    await b.setViewportSize({width:390,height:844});
    await b.waitForTimeout(700);
    await shot(b,'pion');
    assert.equal(await b.evaluate(()=>new Set([...document.querySelectorAll('.k-tab')].map(e=>e.offsetTop)).size),1);
    await b.setViewportSize({width:844,height:390});
    await b.waitForTimeout(600);
    await close(a); await close(b);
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
    if(process.env.PARTY_COMBAT){
      await (await import('./party-combat-browser.mjs')).fight(a,b,shot,network);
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
  for (const [i,p] of pages.entries()) {
    await shot(p,'debug'+i);
    console.log(await p.evaluate(()=>[document.querySelector('.d-party')?.innerText,document.querySelector('.d-status')?.innerText,window.__game?.scene.getScene('ui')?.hasDialog]));
  }
  throw e;
} finally { await browser.close(); await server.close(); await db.close(); }
