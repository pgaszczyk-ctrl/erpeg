// Po zbudowaniu gry: OUT=dist PARTY_TEST=1 UPDATE=1 PARTY_PARA=1 node scripts/tests/party-browser.mjs
// Dwie osobne sesje i jedna walka. Obserwuj odpowiedzi serwera, bez zmieniania życia wroga i zegarów.
import assert from 'node:assert/strict';
import {wczytaj} from './balans-glebokosci.mjs';

export async function walkaPary(a,b,shot,network,db){
  const para=[a,b], obie=f=>Promise.all(para.map(f));
  const {poziomPostaci,premiaBroni,bazaBroni,item}=await wczytaj();
  const czekaj=async(f,opis)=>{
    const limit=Date.now()+45000;
    do{
      const wynik=await f();
      if(wynik)return wynik;
      await a.waitForTimeout(220);
    }while(Date.now()<limit);
    throw Error(opis+' '+JSON.stringify(await stan()));
  };
  const stan=()=>obie(p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game'),e=window.celPary,b=s.surface?.bodies.get(e);
    return {grupa:!!s.surface?.wDruzynie,inna:s.children.list.some(c=>c.name?.startsWith('party-hero:')&&c.visible),
      id:b?.life,ai:!!b?.ai,czeka:b?.strikes.length,hp:e?.hp,martwy:e?.isDead,exp:__session.exp,zabici:__session.stats.kills.wielki_glut??0};
  }));
  await obie(p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game');
    __game.scene.getScene('ui').closeDialog(); s.witam=false; s.scene.resume(); s.game.sound.mute=true;
    s.player.setPosition(13311+(__session.name==='Jam'?-5:5),4925); s.player.ochronaM=0; s.noHurtUntil=Infinity;
    __gear.equip.bron='zelazny';
    if(__session.name==='Jam')__gear.imbue.zelazny={e:'mroz',until:Date.now()+540000};
    s.applySkill();
  }));
  await czekaj(async()=>(await stan()).every(x=>x.grupa&&x.inna),'Bohaterowie nie widzą się');
  await czekaj(async()=>{
    const r=(await db.query("select name,save from party_save_view order by name")).rows;
    return r.length===2 && r.every(x=>x.save.equip?.bron==='zelazny' && x.save.skills?.miecz===114020 &&
      (x.name!=='Jam'||x.save.nasycenia?.zelazny?.e==='mroz'));
  },'Serwer nie dostał wyposażenia obu postaci');
  const ataki=new Map(), zgon=new Map(), mroz=new Set();
  network.ramka=(kto,klatki)=>{
    for(const r of klatki??[])for(const e of r.enemies??[]){
      if(e.kind!=='wielki_glut')continue;
      if(e.act){
        const klucz=[e.lifeId,e.act.seq,e.act.a].join('/');
        if(!ataki.has(klucz))ataki.set(klucz,new Set());
        ataki.get(klucz).add(kto);
      }
      if(e.fx?.slow)mroz.add(e.lifeId);
      if(e.deathId)zgon.set(kto,e);
    }
  };
  await obie(p=>p.evaluate(()=>{
    const e=__game.scene.getScene('game').spawnEnemy(13311,4925,undefined,'wielki_glut',true);
    e.grupaUliczna=true; e.setData('worldSlot',['para',1]); window.celPary=e;
  }));
  const start=await czekaj(async()=>{
    const [x,y]=await stan();
    return x.id&&x.id===y.id&&x.hp===y.hp&&x.ai&&y.ai&&[x,y];
  },'Różne cele lub brak sterowania wrogiem przez serwer');
  const {id}=start[0];
  const atak=await czekaj(()=>[...ataki].find(([k,set])=>k.startsWith(id+'/')&&set.size===2),'Brak wspólnego ataku wroga');
  console.log('Atak wroga na obu ekranach',atak[0].split('/').slice(1));
  const bij=p=>p.evaluate(()=>{
    const s=__game.scene.getScene('game'),e=window.celPary, b=s.surface.bodies.get(e);
    if(!b||b.strikes.length||e.isDead)return;
    const dx=__session.name==='Jam'?-5:5;
    s.player.setPosition(e.x+dx,e.y); s.player.face(-dx,0);
    s.animateMelee(dx<0?0:Math.PI,false);
    e.hit(s.player,s.time.now,6,{bohater:true,rodzaj:'ostrze',zywiol:dx<0?'mroz':'fizyczny'});
  });
  let hp=start[0].hp;
  // Każdy po kolei rani tego samego wroga. Czekamy na obie gry, także przy powolnym renderowaniu.
  for(const [i,p] of para.entries()){
    let nastepny=0;
    const nowe=await czekaj(async()=>{
      const [x,y]=await stan();
      if(x.hp<hp&&x.hp===y.hp&&!x.czeka&&!y.czeka)return x.hp;
      if(x.hp===hp&&y.hp===hp&&Date.now()>=nastepny){await bij(p);nastepny=Date.now()+1800}
    },'Brak wspólnej rany');
    const k=premiaBroni(poziomPostaci(start[i].exp),20).mnoznik*(i===0?1.5:1);
    const [od,doIlu]=bazaBroni(item('zelazny'));
    const rzut=(hp-nowe)/k;
    assert(Math.abs(rzut-Math.round(rzut))<.001&&Math.round(rzut)>=od&&Math.round(rzut)<=doIlu,'Cios różny od solo: '+JSON.stringify({hp,nowe,k,rzut}));
    console.log('Obaj widzą zmianę życia',hp,nowe,'rzut',Math.round(rzut));
    hp=nowe;
  }
  assert(mroz.has(id),'Brak spowolnienia po mrozie');
  await obie((p,i)=>shot(p,i?'para-telefon':'para-PC'));
  let kolejny=0;
  const koniec=await czekaj(async()=>{
    const st=await stan();
    if(st.every((x,i)=>x.martwy&&x.zabici===start[i].zabici+1&&x.exp>start[i].exp)&&network.saves>=2)return st;
    if(Date.now()>=kolejny){await obie(bij);kolejny=Date.now()+950}
  },'Brak zwycięstwa, EXP lub zapisu obu graczy');
  assert.equal(zgon.size,2);
  assert.equal(zgon.get('Jam').deathId,zgon.get('Arceus').deathId);
  for(const e of zgon.values())assert(e.lifeId===id && e.eligible && e.loot===true,'Brak wspólnego łupu');
  const kwity=await db.transaction(async tx=>{
    await tx.exec('set local role none');
    return (await tx.query(`select name,death_id,xp_split,party_d02_private.part147(40,xp_split)::int xp
        from party_d02_private.combat_receipt r join public.players p on p.id=r.player where death_id=$1`,
      [zgon.get('Jam').deathId])).rows;
  });
  assert.deepEqual(kwity.map(x=>x.name).sort(),['Arceus','Jam']);
  if(!process.env.PARTY_TEST){
    for(const [i,name] of ['Jam','Arceus'].entries()){
      const {xp_split,xp}=kwity.find(x=>x.name===name);
      assert.equal(xp_split.weights.length,2);
      assert.equal(koniec[i].exp-start[i].exp,xp);
    }
    assert.equal(koniec.reduce((s,x,i)=>s+x.exp-start[i].exp,0),40);
  }
  console.log('PASS wspólna walka, mróz, dwa zapisy i łup. Przyrost EXP',koniec.map((x,i)=>x.exp-start[i].exp));
}
