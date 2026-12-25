// Dwóch graczy rozbija obie grupy na ulicy i staje przy wejściu. Uruchamia je party-browser.mjs:
// VITE_TEST=1 npx vite build --outDir dist-test && PARTY_TEST=1 PARTY_PODZIEMIA=1 node scripts/tests/party-browser.mjs
import assert from 'node:assert/strict';

export async function podziemia(a,b,shot,network,db) {
  const oba=[a,b];
  // Mocna postać po stronie serwera: walka ma być krótka.
  await db.exec(`reset role; update public.players set exp='242400',save=jsonb_set(jsonb_set(save,'{skills}','{"miecz":114020}'),'{equip}','{"bron":"rycerski"}'); set role anon`);
  const gatunek=process.env.GATUNEK;
  if(gatunek){ // Najbliższa scenka tego gatunku w wczytanej okolicy.
    const c=await a.evaluate(g=>{const s=__game.scene.getScene('game'),p=s.player,typy={bandyta:['zaplecze','rog'],szczur:['studzienka'],wilk:['miedza','nora']}[g];
      return s.scenki.lista().filter(q=>typy.includes(q.typ)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).map(q=>({x:q.x,y:q.y,typ:q.typ}))[0]},gatunek);
    assert(c,'brak scenki '+gatunek+', podaj inne GDZIE');console.log('scenka',c);
    await Promise.all(oba.map(p=>p.evaluate(async c=>{const s=__game.scene.getScene('game');await s.city.ensure(c.x,c.y,1200);const q=s.city.reachableNear(c.x+20,c.y+20);s.player.setPosition(q.x,q.y);s.player.ochronaM=0;s.noHurtUntil=Infinity},c)));
    await a.waitForFunction(g=>__game.scene.getScene('game').scenki.miejsca().some(m=>m.gatunek===g),gatunek,{timeout:30000,polling:300});
    await a.waitForTimeout(2500);
  }
  const m=await a.evaluate(gatunek=>{
    const s=__game.scene.getScene('game'),p=s.player;
    const l=[...s.streets.grupy.filter(g=>!g.wstrzymany).map(g=>g.grupa?.miejsce),...(s.scenki?.miejsca()??[])].filter(m=>m&&(!gatunek||m.gatunek===gatunek))
      .map(m=>({m,w:s.wejscieM(m),d:Math.hypot(m.x-p.x,m.y-p.y)})).sort((x,y)=>x.d-y.d)[0];
    return l&&{...l.m,d:l.d,w:{x:l.w.x,y:l.w.y,typ:l.w.typ}};
  },gatunek);
  assert(m,'brak wydarzenia');console.log('wydarzenie',m);
  const ustaw=(p,x,y)=>p.evaluate(([x,y])=>{const s=__game.scene.getScene('game'),q=[...Array(200)].map((_,i)=>({x:x+Math.cos(i*2.4)*i*.12,y:y+Math.sin(i*2.4)*i*.12})).find(q=>s.freeFeet(q.x,q.y)&&s.city.isFree(q.x,q.y,3,3))??{x,y};
    s.player.setPosition(q.x,q.y);s.player.ochronaM=0;s.noHurtUntil=Infinity;s.player.heal(100)},[x,y]);
  await Promise.all([ustaw(a,m.x-8,m.y+4),ustaw(b,m.x+8,m.y+4)]);
  const stan=p=>p.evaluate(m=>{
    const s=__game.scene.getScene('game');
    const g=[...s.surface.groups.values()].find(g=>Math.hypot(g.x-m.x,g.y-m.y)<40),c=g?.replica.current;
    return {fala:c?.wave,klucz:g?.replica.scope.groupKey,zywi:c?.enemies.filter(e=>e.hp>0).length,dalej:!!c?.nextAt,
      wlaz:s.wlazy.find(w=>w.miejsce&&Math.hypot(w.miejsce.x-m.x,w.miejsce.y-m.y)<40)?.numer,
      wezwana:g?.wezwana,family:g?.family,odWejscia:Math.round(Math.hypot(s.player.x-m.w.x,s.player.y-m.w.y)),exp:__session.exp,mapa:s.city.id};
  },m);
  const bij=p=>p.evaluate(m=>{
    const s=__game.scene.getScene('game');
    const g=[...s.surface.groups.values()].find(g=>Math.hypot(g.x-m.x,g.y-m.y)<40);
    for(const {enemy:e} of g?.slots.values()??[])if(e.active&&!e.isDead&&!e.wychodzi){
      s.player.setPosition(e.x-5,e.y);e.hit(s.player,s.time.now,6,{bohater:true,rodzaj:'ostrze',zywiol:'fizyczny'});return true}
  },m);
  const fala=async n=>{
    let q;
    for(let i=0;i<120;i++){
      await Promise.all(oba.map(bij));await a.waitForTimeout(500);
      q=await Promise.all(oba.map(stan));
      if(i%10===0)console.log(n,JSON.stringify(q));
      if(q.every(x=>x.fala===n&&x.dalej))return q;
    }
    throw Error('fala '+n+' '+JSON.stringify(q));
  };
  await a.waitForTimeout(2500);
  console.log('start',await Promise.all(oba.map(stan)));
  await shot(a,'podziemia-1');
  console.log('po fali I',await fala(1));
  await Promise.all([ustaw(a,m.w.x-6,m.w.y+8),ustaw(b,m.w.x+6,m.w.y+8)]);
  for(let i=0;i<60&&(await stan(a)).fala!==2;i++)await a.waitForTimeout(400);
  await a.waitForTimeout(3500);await shot(a,'podziemia-2');
  console.log('po fali II',await fala(2));
  // Zejście: najpierw Jam, Arceus dołącza, gdy tamten już walczy.
  const wejdz=async p=>{
    await p.waitForFunction(()=>__game.scene.getScene('game').wlazy.some(w=>w.zejscie&&w.numer>=3),null,{timeout:20000});
    return p.evaluate(()=>{
      const s=__game.scene.getScene('game'),w=s.wlazy.find(w=>w.zejscie);
      s.player.setPosition(w.x,w.y+6);s.posilki.krok=()=>{};s.przyWlazie(w);
      const ui=__game.scene.getScene('ui');return {numer:w.numer,okno:!!ui.hasDialog};
    });
  };
  const tak=async p=>{await p.waitForTimeout(900);await p.evaluate(()=>{const ui=__game.scene.getScene('ui');const r=ui.dialogChoose;ui.closeDialog();r(0)})};
  const naDole=(p,n)=>p.waitForFunction(n=>{const s=__game?.scene.getScene('game');return s?.city.loch?.poziom===n&&__game.scene.isActive('game')&&s.surface?.poziomJamy.wczytany},n,{timeout:60000,polling:300});
  const jama=p=>p.evaluate(()=>{const s=__game.scene.getScene('game');
    return {mapa:s.city.id,...s.surface.poziomJamy,sklad:s.surface.sklad,maks:Object.fromEntries([...s.surface.bodies].map(([e,b])=>[b.life,e.stanZycia().hpMax])),wrogowie:s.enemies.filter(e=>!e.isDead).map(e=>[s.surface.bodies.get(e)?.life,Math.round(e.hp)]).sort(),
      kolega:s.children.list.filter(c=>c.name?.startsWith?.('party-hero:')&&c.visible).map(c=>c.name.slice(11)),exp:__session.exp,
      extra:__session.stats.kills,hud:s.activeQuests?.()[0]?.text}});
  console.log('Jam przy wejściu',await wejdz(a));await shot(a,'zejscie-okno');await tak(a);await naDole(a,3);
  await a.waitForTimeout(1500);const sam=await jama(a);console.log('Jam na dole',sam);assert.equal(sam.sklad,1,'jedna osoba: siła solo');
  console.log('Arceus przy wejściu',await wejdz(b));await tak(b);await naDole(b,3);
  const obok=async()=>{ // Arceus staje koło Jama
    const q=await a.evaluate(()=>{const p=__game.scene.getScene('game').player;return [p.x,p.y]});
    await b.evaluate(([x,y])=>{const s=__game.scene.getScene('game');const q=[[9,0],[-9,0],[0,9],[0,-9],[0,0]].map(([i,j])=>({x:x+i,y:y+j})).find(q=>s.city.isFree(q.x,q.y+3,3,3));s.player.setPosition(q.x,q.y);s.noHurtUntil=Infinity},q);
  };
  if(process.env.ODEJSCIE){
    // Arceus opuszcza drużynę pod ziemią: wraca na ulicę. Jam walczy dalej tymi samymi wrogami, a potem pada.
    await a.waitForTimeout(1500);const przed=await jama(a);
    await shot(b,'odejscie-przed');
    await b.evaluate(()=>{const e=__game.scene.getScene('game').surface;window.__s=e});
    await b.keyboard.press('i');await b.getByRole('button',{name:'Leave party',exact:true}).click({timeout:15000});
    await b.locator('.d-party input').waitFor();await b.locator('.k-valve').click(); // przy otwartym plecaku gra stoi
    await b.waitForFunction(()=>{const s=__game.scene.getScene('game');return !s.city.loch&&__game.scene.isActive('game')&&s.surface},null,{timeout:60000,polling:300});
    await b.waitForTimeout(2500);
    const u=await b.evaluate(m=>{const s=__game.scene.getScene('game');return {wlaz:s.wlazy.filter(w=>Math.hypot(w.miejsce.x-m.x,w.miejsce.y-m.y)<40).length,wrogowie:s.enemies.filter(e=>e.getData('partyOnly')).length}},m);
    console.log('Arceus na ulicy',u);assert.deepEqual(u,{wlaz:0,wrogowie:0});
    const po=await jama(a);assert(po.wczytany);assert.deepEqual(po.wrogowie.map(w=>w[0]),przed.wrogowie.map(w=>w[0]));
    assert.deepEqual(po.kolega,[]);
    await a.evaluate(()=>{const s=__game.scene.getScene('game');s.noHurtUntil=0;s.player.minHp=0;s.player.hp=0;s.player.isDead||(s.player.isDead=true);s.onPlayerDeath()});
    await a.waitForFunction(()=>{const s=__game.scene.getScene('game');return !s.city.loch&&__game.scene.isActive('game')&&s.surface&&!s.player.isDead},null,{timeout:90000,polling:300});
    console.log('Jam w szpitalu',await a.evaluate(()=>{const s=__game.scene.getScene('game');return [s.city.id,s.player.hp]}));
    for(let i=0;i<8;i++){await a.waitForTimeout(900);await a.evaluate(()=>{const ui=__game.scene.getScene('ui');if(ui.hasDialog){const r=ui.dialogChoose;ui.closeDialog();r?.(0)}})} // okno szpitala
    // Wraca sam pod to samo wejście: walka czeka, można zejść i dokończyć.
    await a.evaluate(async m=>{const s=__game.scene.getScene('game');await s.city.ensure(m.w.x,m.w.y,1200);s.noHurtUntil=Infinity},m);
    await ustaw(a,m.w.x-6,m.w.y+8);
    console.log('Jam znowu przy wejściu',await wejdz(a));await tak(a);await naDole(a,3);
    const znowu=await jama(a);console.log('Jam znowu na dole',znowu);
    assert.equal(znowu.mapa,przed.mapa);assert(znowu.zostalo>0&&znowu.wrogowie.length===znowu.zostalo);
    return;
  }
  for(let n=3;n<=5;n++){
    await obok();await a.waitForTimeout(2500);
    let [x,y]=await Promise.all(oba.map(jama));console.log('poziom',n,JSON.stringify([x,y]));
    assert.deepEqual([x.sklad,y.sklad],[2,2]);
    if(n===3)for(const [life,hp] of Object.entries(sam.maks))assert(Math.abs(x.maks[life]/hp-1.7)<.01,'dwie osoby: życie ×1,7 w trakcie walki');
    assert.equal(x.mapa,y.mapa,'to samo podziemie');assert(x.wrogowie.length>=5);
    assert.deepEqual(x.wrogowie.map(w=>w[0]),y.wrogowie.map(w=>w[0]),'ci sami wrogowie');
    assert.deepEqual([x.kolega,y.kolega],[['Arceus'],['Jam']],'widzą się nawzajem');
    // Do pierwszego wroga: zdjęcie walki obok siebie.
    const wal=p=>p.evaluate(()=>{const s=__game.scene.getScene('game');s.noHurtUntil=Infinity;s.player.heal(100);
      const e=s.enemies.filter(e=>!e.isDead&&s.surface.bodies.get(e)?.life).sort((a,b)=>s.surface.bodies.get(a).slot<s.surface.bodies.get(b).slot?-1:1)[0];if(!e)return 0;
      const k=__session.name==='Jam'?-1:1;const q=[[k*8,3],[k*6,6],[0,8],[0,-6],[0,2]].map(([i,j])=>({x:e.x+i,y:e.y+j})).find(q=>s.city.isFree(q.x,q.y+3,3,3))??e;
      s.player.setPosition(q.x,q.y);s.player.face(e.x-q.x,e.y-q.y);s.animateMelee(Math.atan2(e.y-q.y,e.x-q.x),false);
      e.hit(s.player,s.time.now,6,{bohater:true,rodzaj:'ostrze',zywiol:'fizyczny'});return s.enemies.length});
    await Promise.all(oba.map(wal));await a.waitForTimeout(700);await Promise.all(oba.map(wal));await a.waitForTimeout(250);
    await Promise.all([shot(a,'poziom-'+n+'-PC'),shot(b,'poziom-'+n+'-telefon')]);
    // Rozstawienie, wspólne rany i zdjęcia są sprawdzone. Resztę życia skracamy, żeby test trwał krótko.
    await db.exec(`reset role; update party_d02_private.combat_foe set hp=least(hp,25); update party_d02_private.combat_site set version=version+1; set role anon`);
    for(let i=0;i<150;i++){
      await Promise.all(oba.map(wal));await a.waitForTimeout(420);
      if(i%5===4&&(await Promise.all(oba.map(jama))).every(q=>!q.zostalo))break;
    }
    await a.waitForTimeout(1500);
    [x,y]=await Promise.all(oba.map(jama));console.log('po walce',n,JSON.stringify([x,y]));
    assert.equal(x.zostalo+y.zostalo,0);assert.equal(x.nizej&&y.nizej,n<5);
    if(n===5)break;
    // Arceus zostaje chwilę na pustym poziomie, potem idzie za Jamem.
    await a.evaluate(n=>__game.scene.getScene('game').przejdzPoziom(n),n+1);await naDole(a,n+1);
    assert((await jama(b)).nizej,'kto został wyżej, może iść dalej');
    await b.evaluate(n=>__game.scene.getScene('game').przejdzPoziom(n),n+1);await naDole(b,n+1);
  }
  await Promise.all(oba.map(p=>p.evaluate(()=>__game.scene.getScene('game').wyjdzZLochu())));
  for(const p of oba)await p.waitForFunction(()=>{const s=__game.scene.getScene('game');return !s.city.loch&&__game.scene.isActive('game')&&s.surface},null,{timeout:60000});
  await a.waitForTimeout(5000);
  const wejscie=await Promise.all(oba.map(p=>p.evaluate(m=>__game.scene.getScene('game').wlazy.filter(w=>Math.hypot(w.miejsce.x-m.x,w.miejsce.y-m.y)<40).length,m)));
  console.log('na górze, wejść:',wejscie);assert.deepEqual(wejscie,[0,0],'skończone wydarzenie znika');
  await shot(a,'po-wszystkim');
  // Za mały wkład (loot=false z serwera): licznik zabójstw rośnie, na ziemię nic nie wypada.
  const lup=await a.evaluate(()=>{const s=__game.scene.getScene('game');return [false,true].map(lup=>{
    const n=s.pickups.length,k=__session.stats.kills.szkielet??0;
    for(let i=0;i<30;i++){const e=s.spawnEnemy(s.player.x+60,s.player.y,undefined,'szkielet',true);e.temp=true;s.onEnemyKilled(e,false,undefined,lup);e.destroy()}
    return [s.pickups.length-n,__session.stats.kills.szkielet-k]})});
  console.log('łup bez udziału i z udziałem',lup);assert.deepEqual(lup[0],[0,30]);assert(lup[1][0]>0);assert.equal(lup[1][1],30);
}
