// Temporary authority in the host tab. Only the two participants in this
// private playtest can affect the encounter. Nothing here is authoritative
// for real characters, their equipment, their loot or their journals.
import {Odstepy,promienM} from '../scenes/Odstepy.ts';
import {bazaHpFali, oporWarty, RANGI, ROLE, RODZINY} from '../balans/grupy/dane.ts';

// The pilot uses a small fixed set of weapon equivalents.
const armory={
  fists:{reach:8,cap:10,cooldown:210},
  kijek:{reach:10,cap:12,cooldown:220},
  miecz_rekruta:{reach:12,cap:14,cooldown:250},
  luk_rekruta:{reach:35,cap:13,cooldown:350,ranged:true},
  rozdzka_szkolna:{reach:30,cap:12,cooldown:320,ranged:true}
}
function strikeRules(c){
  if(c.ranged!==undefined&&typeof c.ranged!=='boolean'||c.offhand)return
  const key=c.weapon??'fists'
  if(typeof key!=='string'||!Object.hasOwn(armory,key))return
  const periodic=c.effect==='burn'||c.effect==='bleed',heavy=c.effect==='heavy'
  const w=armory[key]
  if(!periodic && (!!c.ranged!==!!w.ranged||c.effect==='sweep'&&w.ranged))return
  return {reach:periodic?45:w.reach,cap:periodic?Math.ceil(w.cap*.25):heavy?w.cap*1.6:w.cap,cooldown:heavy?w.cooldown*2:w.cooldown}
}

const uid=()=>crypto.randomUUID();
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const isUuid=v=>typeof v==='string'&&uuid.test(v);
const room='near-open';
const denied={error:'denied'}, invalid={error:'invalid'};
const round=n=>Math.round(n*1000)/1000;
const point=p=>Number.isFinite(p?.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180;
const pos=p=>({lat:p.lat,lon:p.lon});
const delta=(a,b)=>((b.lon-a.lon+540)%360)-180;
const dist=(a,b)=>111195*Math.hypot(a.lat-b.lat,delta(a,b)*Math.cos((a.lat+b.lat)*Math.PI/360));
function move(a,b,m){
  const k=Math.min(1,m/Math.max(.00001,dist(a,b)));
  a.lat+=k*(b.lat-a.lat);
  a.lon=(a.lon+k*delta(a,b)+540)%360-180;
}
export function createArena(kinds,clock=Date.now){
  const catalog=new Map(Object.entries(kinds).map(([kind,t])=>
    [kind,{radius:promienM(t.scale),hp:t.hp,speed:t.chaseSpeed/1.92,dmg:t.damage}]));
  const sites=new Map(),actors=new Map(),grants=new Map();
  let nextSeat=0,clean=-Infinity;
  function spread(g,heroes,spawn){
    const east=111195*Math.cos(g.lat*Math.PI/180);
    if(east<.01)return;
    const xy=p=>({x:east*delta(g,p),y:111195*(p.lat-g.lat)});
    const live=g.foes.filter(f=>!f.enemy.deathId);
    if(live.length<2&&!heroes.length)return;
    const gap=new Odstepy(1);
    const pts=live.map(f=>({...xy(f.enemy),f}));
    for(const a of heroes)gap.dodaj(xy(a),0,0);
    for(const p of pts){
      const e=p.f.enemy;
      gap.dodaj(p,catalog.get(e.kind).radius,e.attackAt?0:spawn?12:2);
    }
    gap.rozsun((p,x,y)=>{
      if(Math.abs(g.lat+y/111195)>90)return false;
      p.x=x;p.y=y;return true;
    });
    for(const {x,y,f} of pts){
      f.enemy.lat=g.lat+y/111195;f.enemy.lon=(g.lon+x/east+540)%360-180;
      if(spawn)f.home=pos(f.enemy);
    }
  }
  function start(g,c,now){
    const def=RODZINY[g.family],roles=def?.sklad[c.wave],tier=RANGI[c.wave];
    if(c.wave>1 && (!roles || roles.length!==c.enemies.length ||
      c.enemies.some((e,i)=>e.slot!==c.wave+'/'+i || e.kind!==(c.wave===5&&!i?def.lider:g.family))))return false;
    g.foes=c.enemies.map((s,i)=>{
      const choice=roles?.[i]??'bazowa', role=Array.isArray(choice)?choice[i%2]:choice;
      const maxHp=round((bazaHpFali(s.kind,c.wave)??catalog.get(s.kind).hp)*ROLE[role].hp*2);
      const resistance=g.family==='glut' && c.wave>=3
        ? oporWarty(c.wave,c.wave,i,i===0&&Math.random()<tier.drugiOpor,Math.random())??null
        : def&&i===0&&Math.random()<tier.opor?def.opory[Math.floor(Math.random()*3)]:null;
      const enemy={...pos(s),slot:s.slot,kind:s.kind,role,maxHp,hp:maxHp,resistance,
        lifeId:uid(),enemyKey:[s.kind,c.wave,s.slot,c.groupKey].join('|'),
        state:'idle',attackAt:null,target:null,strike:null,deathId:null};
      return {enemy,home:pos(s),ready:now+350*i,contributions:new Map(),credits:new Set()};
    });
    spread(g,[],true);
    g.wave=g.rank=c.wave;g.nextAt=null;g.tick=now;g.version++;
    return true;
  }
  function advance(g,near,now){
    if(now-g.tick<160)return;
    const dt=Math.min(.5,(now-g.tick)/1000),tier=RANGI[g.rank];
    g.tick=now;
    for(const f of g.foes){
      const e=f.enemy;
      if(e.deathId)continue;
      const stats=catalog.get(e.kind),role=ROLE[e.role];
      const range=['kusznik','miotacz'].includes(e.role)?22:6;
      // Lock the warning target until the blow, otherwise prefer a recent attacker.
      let target=null,score=Infinity;
      for(const a of near){
        if(e.attackAt && a.seat!==e.target || dist(a,f.home)>role.poscigM+range)continue;
        const hit=f.contributions.get(a.id);
        const n=hit && now-hit.at<5000 ? hit.at*-1 : dist(a,e);
        if(n<score){target=a;score=n}
      }
      const d=target?dist(e,target):Infinity;
      if(e.attackAt){
        if(now<e.attackAt)continue;
        if(target && d<=range+1 && now-e.attackAt<1000)
          e.strike={seq:(e.strike?.seq??0)+1,seat:target.seat,at:now,damage:round(stats.dmg*tier.cios*role.cios)};
        f.ready=now+1200*tier.odpoczynek;e.attackAt=null;e.state='recover';
      }else if(!target){
        e.state='idle';move(e,f.home,6*dt);
      }else if(d>range){
        e.state='chase';move(e,target,Math.min(d-range+.25,dt*stats.speed*role.tempo*tier.tempo));
      }else if(now>=f.ready){
        e.state='windup';e.attackAt=now+700;
      }
      e.target=target?.seat??null;
    }
    spread(g,near,false);
    g.version++;
  }
  function hit(g,a,c,near,now,grants){
    if(!isUuid(c.actionId)||!isUuid(c.lifeId)||!Number.isFinite(c.at))return invalid;
    const f=g.foes.find(f=>f.enemy.lifeId===c.lifeId);
    if(!f)return {error:'late'};
    const e=f.enemy,seen=a.actions.get(c.actionId);
    if(seen)return seen.ack.lifeId===e.lifeId?{ack:{...seen.ack,duplicate:true}}:{error:'conflict'};
    if(e.deathId)return {error:'dead'};
    if(c.at>now||now-c.at>4000)return {error:'late'};
    // M26 applies server-side limits to the game roll before resolving the hit.
    if(!Number.isFinite(c.amount)||c.amount<=0||!['normal','heavy','sweep','burn','bleed'].includes(c.effect))return invalid;
    const tick=c.effect==='burn'||c.effect==='bleed',sweep=c.effect==='sweep';
    const rules=strikeRules(c);
    if(!rules)return denied;
    if(dist(e,a)>rules.reach)return {error:'range'};
    const previous=f.contributions.get(a.id);
    if(tick && (!previous||now-previous.direct>3500||now-previous.at<300) ||
      sweep && (!a.last||now-a.last>550||previous?.at>=a.last) ||
      !tick&&!sweep && a.ready>now)return {error:'cooldown'};
    if(!tick&&!sweep){a.last=now;a.ready=now+rules.cooldown}
    const damage=round(Math.min(e.hp,Math.max(.001,c.amount),rules.cap));
    const ack={lifeId:e.lifeId,actionId:c.actionId,damage,duplicate:false};
    a.actions.set(c.actionId,{ack,at:now});
    f.contributions.set(a.id,{damage:round(damage+(previous?.damage??0)),at:now,direct:tick?previous.direct:now});
    g.version++;e.hp=round(e.hp-damage);
    if(!e.hp){
      e.deathId=uid();e.state='dead';e.target=e.attackAt=null;
      // D06 policy. A passerby, even one standing directly beside the enemy,
      // is never entitled to loot. The last attacker has no special privilege.
      const owed=new Map();
      for(const p of near){
        if(!(f.contributions.get(p.id)?.damage>0)||dist(p,e)>200)continue;
        f.credits.add(p.id);owed.set(p.id,null);
      }
      const contributors=[...f.contributions].filter(([,v])=>v.damage>0);
      if(e.deathId[0]<'8')contributors.reverse();
      const weights=contributors.map(([,v])=>String(Math.round(v.damage*1e6)));
      const splits=new Map(contributors.map(([id],index)=>[id,{weights,index}]));
      grants.set(e.deathId,{splits,key:e.enemyKey,scope:g.scope,owed,at:now,enemy:{...e,eligible:true,phase:0},saved:new Set()});
      if(g.foes.every(v=>v.enemy.deathId)){
        if(g.wave<5&&RODZINY[g.family]&&!g.key.startsWith('spawn:')&&!g.closed)g.nextAt=now+5000;
        else {g.closed=true;g.died=now}
      }
    }
    return {ack};
  }
  function sweep(now){
    if(now-clean<5000)return;
    clean=now;
    for(const [key,g] of sites)if(now-g.updated>1800000){sites.delete(key)}
    for(const [id,p] of actors)if(now-p.at>60000){actors.delete(id)}
    for(const [id,g] of grants)if(now-g.at>(g.saved.size===g.owed.size?300000:1800000)){
      grants.delete(id);
    }
  }
  function frame(a,c,now){
    if(!c||c.partyId!==room||typeof c.groupKey!=='string'||
      !/^(?:spawn|ulica|scenka):[a-zA-Z0-9._:,/|+-]{1,140}$/.test(c.groupKey)||
      !['start','read','hit','reset'].includes(c.op))return invalid;
    const key=JSON.stringify([a.scope,c.groupKey]);
    let g=sites.get(key);
    if(c.op==='start'){
      const rs=c.enemies;
      if(!point(c)||!Number.isInteger(c.wave)||c.wave<1||c.wave>5||
        !Array.isArray(rs)||!rs.length||rs.length>12||
        rs.some(e=>!point(e)||!catalog.has(e.kind)||['smok','elzet'].includes(e.kind)||
          typeof e.slot!=='string'||!/^\d\/\d{1,4}$/.test(e.slot)||dist(e,c)>60)||
        new Set(rs.map(e=>e.slot)).size!==rs.length)return invalid;
      if(dist(c,a)>180||g&&dist(c,g)>65)return denied;
      if(g?.family==='glut' && c.wave>g.wave && (c.grate!==true || dist(a,g)>12))return denied;
      // Fixed spawns may respawn after 20s in GameScene. Journal encounters
      // retain their tombstone for the map's own expiry window.
      if(g?.died&&c.groupKey.startsWith('spawn:')&&now-g.died>=20000)g=null;
      if(!g){
        if(c.wave!==1)return invalid;
        if(sites.size>=512)return {error:'limit'};
        const kinds=rs.map(e=>e.kind);
        const count=k=>kinds.filter(t=>t===k).length;
        const family=kinds.sort((x,y)=>count(y)-count(x)||x.localeCompare(y))[0];
        // A tab may resume after it missed a death and a full respawn.
        g={...pos(c),scope:a.scope,key:c.groupKey,family,version:now,nextAt:null,closed:false};
        start(g,c,now);sites.set(key,g);
      }else if(c.wave>g.wave && !(c.wave===g.wave+1 && g.nextAt && now>=g.nextAt&&start(g,c,now)))return invalid;
    }
    if(!g)return {error:'missing'};
    if(c.op!=='reset' && dist(a,g)>200)return denied;
    g.updated=now;
    const near=Array.from(actors.values()).filter(p=>!p.offline&&p.scope===g.scope&&now-p.at<2500&&dist(p,g)<=200);
    let status={};
    if(c.op==='reset'){
      if(near.length)status.error='nearby';
      else if(!g.closed&&(g.wave>1||g.nextAt)){
        g.closed=true;g.nextAt=null;g.version++;g.rank=Math.max(1,g.rank-1);
        for(const {enemy:e,home} of g.foes){
          if(e.deathId)continue;
          const hp=round((bazaHpFali(e.kind,g.rank)??catalog.get(e.kind).hp)*2*ROLE[e.role].hp);
          Object.assign(e,home,{hp:Math.max(.001,round(e.hp*hp/e.maxHp)),maxHp:hp,
            state:'idle',target:null,attackAt:null,
            resistance:g.family==='glut' && g.rank>=3 && (e.resistance==='fizyczny'||g.rank>=4)?e.resistance:null});
        }
      }
    }else{
      advance(g,near,now);
      if(c.op==='hit')status=hit(g,a,c,near,now,grants);
    }
    return {partyId:room,groupKey:g.key,family:g.family,now,version:g.version,wave:g.wave,rank:g.rank,
      driver:near[0]?.seat??null,nextAt:g.nextAt,closed:g.closed,ack:null,...status,
      enemies:g.foes.map(({enemy:e,credits})=>({...e,eligible:credits.has(a.id),
        phase:e.hp===0?0:e.hp*4<=e.maxHp?3:e.hp*2<=e.maxHp?2:1}))};
  }
  // The host supplies authenticated identity and current in-game position.
  // Never infer either from a combat command. No client can address another seat.
  function handle(id,pose,msg){
    const response={type:'combat',rid:msg?.rid};
    if(!id||msg?.type!=='combat'||!isUuid(msg.rid))return {...response,error:'denied'};
    if(!point(pose)||pose.level!==0||
      pose.scope!=='street')return {...response,error:'denied'};
    const now=clock();
    sweep(now);
    let a=actors.get(id);
    if(!a && actors.size>=2)return {...response,error:'denied'};
    if(!a){a={id,seat:++nextSeat,actions:new Map()};actors.set(id,a)}
    Object.assign(a,pos(pose),{scope:pose.scope,at:now,offline:false});
    for(const [key,v] of a.actions)if(now-v.at>8000)a.actions.delete(key);
    response.seat=a.seat;
    if(msg.discover){
      // A client missing an entire site can join via the same read protocol.
      const nearby=[...sites.values()].filter(g=>g.scope===a.scope&&dist(g,a)<140&&
        (!g.closed||g.foes.some(f=>!f.enemy.deathId)))
        .sort((g,h)=>dist(g,a)-dist(h,a)).slice(0,64)
        .map(g=>({key:g.key,...pos(g)}));
      const unpaid=[];
      for(const g of grants.values()){
        if(unpaid.length>=12)break;
        if(g.scope===a.scope && g.owed.has(id) && !g.saved.has(id) && now-g.at>=3500 &&
           (!g.owed.get(id)||g.owed.get(id)===msg.holder) && dist(g.enemy,a)<200)
          unpaid.push(g.enemy);
      }
      return {...response,nearby,unpaid};
    }
    if(msg.saved){
      const {deathId,attempt}=msg.saved,g=grants.get(deathId);
      const approved=!!(g&&g.scope===a.scope&&isUuid(attempt)&&g.owed.get(id)===attempt);
      if(approved)g.saved.add(id)
      return {...response,approved};
    }
    if(msg.claim){
      const {deathId,attempt,enemyKey}=msg.claim,g=grants.get(deathId);
      const approved=!!(g&&g.scope===a.scope&&g.key===enemyKey&&g.owed.has(id)&&!g.saved.has(id)&&
        isUuid(attempt)&&(!g.owed.get(id)||g.owed.get(id)===attempt));
      if(approved)g.owed.set(id,attempt)
      return {...response,approved,split:approved?g.splits.get(id):undefined};
    }
    if(!Array.isArray(msg.commands)||!msg.commands.length||msg.commands.length>12)return {...response,error:'invalid'};
    return {...response,results:msg.commands.map(c=>frame(a,c,now))};
  }
  return {
    handle,
    disconnect(id){const a=actors.get(id);if(a)a.offline=true},
    close(){sites.clear();actors.clear();grants.clear()}
  };
}
