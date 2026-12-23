// Dwóch graczy rozbija obie grupy na ulicy i staje przy wejściu. Uruchamia je party-browser.mjs:
// VITE_TEST=1 npx vite build --outDir dist-test && PARTY_TEST=1 PARTY_PODZIEMIA=1 node scripts/tests/party-browser.mjs
import assert from 'node:assert/strict';

export async function podziemia(a,b,shot,network,db) {
  const oba=[a,b];
  // Mocna postać po stronie serwera: walka ma być krótka.
  await db.exec(`reset role; update public.players set exp='242400',save=jsonb_set(jsonb_set(save,'{skills}','{"miecz":114020}'),'{equip}','{"bron":"rycerski"}'); set role anon`);
  const m=await a.evaluate(()=>{
    const s=__game.scene.getScene('game'),p=s.player;
    const l=[...s.streets.grupy.filter(g=>!g.wstrzymany).map(g=>g.grupa?.miejsce),...(s.scenki?.miejsca()??[])].filter(Boolean)
      .map(m=>({m,w:s.wejscieM(m),d:Math.hypot(m.x-p.x,m.y-p.y)})).sort((x,y)=>x.d-y.d)[0];
    return l&&{...l.m,d:l.d,w:{x:l.w.x,y:l.w.y,typ:l.w.typ}};
  });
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
  await Promise.all([ustaw(a,m.w.x-4,m.w.y+6),ustaw(b,m.w.x+4,m.w.y+6)]);
  await a.waitForTimeout(4000);
  const koniec=await Promise.all(oba.map(stan));
  await shot(a,'podziemia-3-PC');await shot(b,'podziemia-3-telefon');
  const dziennik=await Promise.all(oba.map(p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game'),w=s.wlazy.find(w=>w.miejsce);
    if(w)s.przyWlazie(w);
    return {okno:s.scene.isPaused(),fale:s.posilki.wlazy().length};
  })));
  console.log('koniec',koniec,dziennik);
  return {m,koniec,dziennik};
}
