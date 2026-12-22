import type {Slime} from '../objects/Slime';
import type {Zywiol} from '../content/zywioly';
import type {RodzajWroga} from '../content/fabula';
import {celAktora,miejsca} from '../balans/pamiec';
import {planGrupy,czyGatunekGrupy} from '../balans/grupy';
import {combatParty} from './client';
import {loanWeapon} from '../near/encounter';
import {combatFrame,openCombat,discoverCombat} from '../near/combat';
import {localPose} from './world';
import {PX_PER_M as M, type CityMap} from '../map/CityMap';
import {session} from '../quests';
import {RPC} from '../api';
import {TEST} from '../version';
import {CombatReplica,combatGroupKey,combatHit,type CombatCommand,type CombatEnemy,type CombatResult,type CombatWave,type Effect} from './combatProtocol';

type Body = {
  solo:ReturnType<Slime['stanZycia']>; enemy:Slime; slot:string; life:string; driver:number; version:number;
  strikes:{effect:Effect;amount:number;ranged:boolean;cmd?:CombatCommand;confirm:(amount:number,krytyk?:boolean)=>void;sent:number}[];
  x:number; y:number;
};
type Group={
  replica:CombatReplica; slots:Map<string,Body>; x:number;y:number; due:number;
  reset:boolean; notified:number; wezwana?:number; family?:RodzajWroga;
};
type Host = {
  city:CityMap; player:{x:number;y:number}; time:{now:number};
  stopAI:(s:Slime)=>void; spawn:(x:number,y:number,kind:RodzajWroga)=>Slime & {grupaUliczna?:boolean};
  dead:(s:Slime,f:CombatEnemy)=>void; remove:(s:Slime)=>void;
  hurt:(s:Slime,amount:number)=>void; notify:(wave:number)=>void; wygrana?:()=>void;
};
// Short, stable site name even when an OSM source uses non-ASCII labels.
function siteKey(source:string){
  let a=2166136261,b=5381;
  for(let i=0;i<source.length;i++){
    a=Math.imul(a^source.charCodeAt(i),16777619);
    b=Math.imul(b,33)^source.charCodeAt(i);
  }
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}

// A recovered receipt may refer to a journaled target no longer on the map.
// Use the same slot and site projection as register() before spawning a body.
function alreadyPaid(e:CombatEnemy){
  const key=e.enemyKey.split('|').slice(3).join('|');
  const i=e.slot.split('/')[1];
  return miejsca().some(([k,state])=>{
    if(!Object.hasOwn(state.wyplaty,e.slot))return false;
    const origin=JSON.parse(k)[0];
    const grouped=origin==='ulica'||origin==='scenka';
    return combatGroupKey(grouped?origin:'spawn',siteKey(grouped?k:k+'/'+i))===key;
  });
}

export class SurfaceCombat {
  private bodies=new Map<Slime,Body>();
  private groups=new Map<string,Group>();
  private departed=new Map<Slime,Body>();
  private busy=false;
  private searchAt=0;
  private searching=false;
  private next=0;
  private retry=0;
  private closed=false;
  private room='';
  private lastContact=-Infinity;
  constructor(private h:Host) {}

  close() {
    this.closed=true;
    for(const s of this.bodies.keys()) s.partyHit=undefined;
    this.bodies.clear();this.groups.clear();
  }

  private bind(g:Group,slot:string,s:Slime){
    const b:Body={solo:s.stanZycia(),enemy:s,slot,life:'',version:-1,driver:0,strikes:[],x:s.x,y:s.y};
    this.bodies.set(s,b);g.slots.set(slot,b);
    this.h.stopAI(s);
    s.partyHit=(amount,fx,confirm)=>{
      if(b.strikes.length<8){
        const time=this.h.time.now;
        const effect=fx.rana?'bleed':fx.podpalenie?'burn':time===this.lastContact?'sweep':fx.mocny?'heavy':'normal';
        if(!fx.rana && !fx.podpalenie)this.lastContact=time;
        b.strikes.push({confirm,sent:performance.now(),effect,amount,ranged:fx.rodzaj==='strzala'||fx.rodzaj==='magia'});
        this.next=g.due=0;
      }
      return true;
    };
    return b;
  }

  private register(s:Slime){
    const a=celAktora(s);
    const origin=a && JSON.parse(a.k)[0];
    const grouped=origin==='ulica'||origin==='scenka';
    const name=a ? a.k+(grouped?'':'/'+a.i) : JSON.stringify([this.h.city.id,
      s.getData('worldSlot')??s.getData('nightSlot')??[Math.round(s.home.x/M),Math.round(s.home.y/M),s.kindId]]);
    const key=combatGroupKey(grouped?origin:'spawn',siteKey(name));
    const slot='1/'+(a?.i??0);
    let g=this.groups.get(key);
    if(!g){
      const replica=new CombatReplica({partyId:this.room,groupKey:key});
      const center=grouped && s.leash || s.home;
      g={replica,slots:new Map(),x:center.x,y:center.y,due:0,reset:false,notified:0};
      this.groups.set(key,g);
    }
    const old=g.slots.get(slot);
    if(old && old.enemy.active && !old.enemy.isDead) {
      // The map streamer replaced an actor supplied by the replica.
      if(old.enemy.getData('partyOnly')){
        this.bodies.delete(old.enemy);this.h.remove(old.enemy);
      }else return;
    }
    this.bind(g,slot,s);
    g.due=0;
  }

  follow(s:Slime,dt:number){
    if(this.departed.has(s)){s.vel.set(0,0);s.setVisible(false);return true}
    const b=this.bodies.get(s);
    if(!b) return false;
    const dx=b.x-s.x,dy=b.y-s.y;
    const k=Math.hypot(dx,dy)>20*M?1:Math.min(1,dt*12);
    s.vel.set(dx,dy);
    s.setPosition(s.x+dx*k,s.y+dy*k);
    s.updateLook();
    s.setDepth(s.y+s.depthOff);
    return true;
  }

  wlazy(){
    const lista=[];
    for(const [key,g] of this.groups){
      const s=g.replica.current;
      if(g.family==='glut' && s?.nextAt && !s.closed && s.wave<5)
        lista.push({id:'party:'+key,x:g.x,y:g.y,wspolny:key,numer:s.wave+1,alarm:g.wezwana===s.wave+1});
    }
    return lista;
  }

  wezwij(key:string,numer:number){
    const g=this.groups.get(key),s=g?.replica.current,p=this.h.player;
    if(!g || g.family!=='glut' || !s?.nextAt || s.closed || s.wave+1!==numer ||
        g.wezwana===numer || Math.hypot(g.x-p.x,g.y-p.y)>9*M) return false;
    g.wezwana=numer;
    this.next=g.due=0;
    return true;
  }

  private command(g:Group):CombatCommand|undefined {
    const {scope,current}=g.replica;
    const {city,player}=this.h;
    const d=Math.hypot(g.x-player.x,g.y-player.y)/M;
    if(g.family==='glut' && d>12) g.wezwana=undefined;
    if(d>200) {
      if(current && !g.reset) return {...scope,op:'reset'};
      return;
    }
    g.reset=false;
    const center=city.toLatLon(g.x,g.y);
    if(!current){
      if(d>175) return;
      // A late joiner may have no local spawn for this registered site.
      if(!g.slots.size)return {...scope,op:'read'};
      const enemies=Array.from(g.slots.values(),({slot,enemy:s})=>{
        const dx=s.home.x-g.x,dy=s.home.y-g.y;
        const k=Math.min(1,58*M/Math.max(1,Math.hypot(dx,dy)));
        return {slot,kind:s.kindId,...city.toLatLon(g.x+k*dx,g.y+k*dy)};
      });
      return {...scope,op:'start',wave:1,...center,enemies};
    }
    for(const b of [...g.slots.values()].sort((a,b)=>(a.strikes[0]?.sent??Infinity)-(b.strikes[0]?.sent??Infinity))){
      while(b.strikes.length && performance.now()-b.strikes[0].sent>4000) b.strikes.shift();
      const hit=b.strikes[0];
      if(b.life && hit){
        const cmd=hit.cmd??=combatHit(current,b.life,crypto.randomUUID(),hit.effect);
        // Only the isolated simulator accepts a bounded local damage roll.
        return openCombat(session.token)?Object.assign({},cmd,{amount:hit.amount,ranged:hit.ranged,weapon:loanWeapon(hit.ranged)}):cmd;
      }
    }
    if(d>175)return {...scope,op:'read'};
    if(current.nextAt && current.now>=current.nextAt &&
       (g.family!=='glut' || g.wezwana===current.wave+1) && g.family && czyGatunekGrupy(g.family)){
      const wave=(current.wave+1) as CombatWave;
      const plan=planGrupy({ziarno:this.room+scope.groupKey,gatunek:g.family,fala:wave});
      const enemies=plan.czlonkowie.map((c,i)=>{
        const angle=i*2*Math.PI/plan.czlonkowie.length;
        let x=g.x,y=g.y;
        for(let r=16;r>0;r-=2){
          const xx=x+r*M*Math.cos(angle),yy=y+r*M*Math.sin(angle);
          if(city.isFree(xx,yy,4,4)){x=xx;y=yy;break}
        }
        return {kind:c.kind,slot:wave+'/'+i,...city.toLatLon(x,y)};
      });
      return {...scope,op:'start',wave,...center,enemies,
        ...(g.family==='glut' ? {grate:true as const} : {})};
    }
    if(current.closed && !g.slots.size) return;
    return {...scope,op:'read'};
  }

  private accept(g:Group,cmd:CombatCommand,r:CombatResult,seat:number){
    const now=performance.now();
    g.due=now+450;
    if(!r||!('version' in r)){
      if(cmd.op==='start' && g.family==='glut')g.wezwana=undefined;
      if(r?.error==='missing') {
        if(!g.slots.size){this.groups.delete(g.replica.scope.groupKey);return}
        g.replica=new CombatReplica(g.replica.scope);
        for(const b of g.slots.values()){b.life='';b.strikes=[]}
      }
      if(r?.error==='denied' && cmd.op==='reset')g.due=now+3000;
      return;
    }
    const przed=g.replica.current;
    const {events,applied}=g.replica.receive(r,seat);
    if(!applied)return;
    if(cmd.op==='reset'){
      g.reset=!r.error;
      if(g.reset)g.due=now+2000;
      return;
    }
    g.reset=false;
    // A repeated snapshot or joining an already cleared street is not a win.
    if(przed?.wave===r.wave && przed.enemies.some(e=>e.hp>0) && r.enemies.length &&
       r.enemies.every(e=>e.deathId) && r.enemies.some(e=>e.eligible) &&
       (r.wave>1 || !r.groupKey.startsWith('spawn:')))this.h.wygrana?.();
    g.family=r.family as RodzajWroga;
    if(r.family!=='glut' && r.nextAt && g.notified!==r.wave){g.notified=r.wave;this.h.notify(r.wave+1)}
    for(const [slot,b] of g.slots){
      if(!r.enemies.some(e=>e.slot===slot && e.kind===b.enemy.kindId)){
        this.h.remove(b.enemy);this.bodies.delete(b.enemy);g.slots.delete(slot);
      }
    }
    let active=false;
    for(const e of r.enemies){
      const {x,y}=this.h.city.fromLatLon(e.lat,e.lon);
      let b=g.slots.get(e.slot);
      if(!b || !b.enemy.active){
        if(e.deathId){g.slots.delete(e.slot);continue}
        const actor=this.h.spawn(x,y,e.kind as RodzajWroga);
        // Keep a replicated street mob subject to the same arrival-zone rules
        // as a generated one. Otherwise clearHomeArea fades it out every tick.
        if(openCombat(session.token))actor.grupaUliczna=true;
        b=this.bind(g,e.slot,actor);
      }
      if(b.life && b.life!==e.lifeId){
        if(!openCombat(session.token))continue;
        // A suspended client can miss the whole respawn interval. Old inputs
        // must never be replayed against the new occupant of this slot.
        b.strikes.length=0;b.life='';b.enemy.modelAttack=undefined;
      }
      const s=b.enemy,time=this.h.time.now;
      if(r.wave>1 || !r.groupKey.startsWith('spawn:')) s.setData('gwiazdyGrupy',r.rank);
      // The first authoritative layout replaces provisional local spawns.
      // Interpolating from a shared centre would briefly stack the whole party's foes.
      if (!b.life && !e.deathId) s.setPosition(x,y).setDepth(y+s.depthOff);
      b.life=e.lifeId;b.version=r.version;b.driver=r.driver??0;
      b.x=x;b.y=y;
      s.chasing=e.state!=='idle'&&e.state!=='dead';
      active ||= s.chasing;
      if(e.hp<s.hp)s.modelHitAt=time;
      s.ustawZycieFali(e.hp,e.maxHp);
      if(openCombat(session.token) && r.wave>1 && s.getData('partyOnly')){
        s.obronaFali={chroniony:e.role==='dowodca'||!!e.resistance,profilOdpornosci:(e.resistance??undefined) as Zywiol|undefined};
      }
      if(s.chasing||e.hp<e.maxHp)s.walkaDo=time+5000;
      if(cmd.op==='hit' && cmd.lifeId===e.lifeId && (r.error||r.ack?.actionId===cmd.actionId)){
        b.strikes.shift()?.confirm(r.ack?.damage??0,!!r.ack?.special);
      }
      if(b.strikes.length) this.next=0;
      const target=e.target===seat;
      s.setData('partyTarget',e.target);
      s.setData('partyPhase',e.phase);
      if(e.attackAt){
        const contact=time+Math.max(0,e.attackAt-r.now);
        if(!s.modelAttack || s.modelAttack.end<time){
          s.modelAttack={clip:'attack',start:contact-700,contact,end:contact+250,
            aim:Math.atan2(this.h.player.y-y,this.h.player.x-x)};
          s.scene.events.emit('party-warning',s,target);
        }
      } else if(s.modelAttack && time>s.modelAttack.end)s.modelAttack=undefined;
      if(e.strike && events.includes(e.strike)) this.h.hurt(s,e.strike.damage);
      if(e.hp===0 && e.deathId){
        g.slots.delete(e.slot);this.bodies.delete(s);
        s.awaitingCredit=e.eligible;
        s.finishDeath(time);
        this.h.dead(s,e);
      }
    }
    g.due=now+(active||(r.nextAt && (r.family!=='glut'||g.wezwana===r.wave+1))?205:850);
    if([...g.slots.values()].some(b=>b.strikes.length))g.due=0;
  }

  tick<T extends Slime>(enemies:T[],eligible:(s:T)=>boolean){
    const open=openCombat(session.token), party=open??combatParty();
    if(this.closed)return;
    for(const [s,b] of this.departed){
      if(!s.active){this.departed.delete(s);continue}
      if((party && party.size>1) || Math.hypot(s.home.x-this.h.player.x,s.home.y-this.h.player.y)>200*M){
        s.odtworzZycie(b.solo);
        s.nietykalny=false;s.setVisible(true);s.setPosition(s.home.x,s.home.y);
        this.departed.delete(s);
      }
    }
    if(!party&&!this.room)return;
    if((party?.room??'')!==this.room){
      for(const s of this.bodies.keys()){
        s.partyHit=undefined;s.modelAttack=undefined;
        if(!s.active)continue;
        if(s.getData('partyOnly'))this.h.remove(s);
        else {
          // A confirmed leave cannot turn a wounded party creature into a
          // second, locally payable kill. Restore solo only after disengaging.
          const b=this.bodies.get(s)!;
          if(s.chasing || s.hp<s.stanZycia().hpMax || b.strikes.length){
            s.nietykalny=true;s.chasing=false;s.setVisible(false);
            this.departed.set(s,b);
          }else s.odtworzZycie(b.solo);
        }
      }
      this.bodies.clear();this.groups.clear();this.room=party?.room??'';
    }
    const now=performance.now();
    if(!party||this.busy||now<this.next||now<this.retry||!localPose())return;
    this.next=now+110;
    if(open&&!this.searching&&now>=this.searchAt){
      this.searchAt=now+1200;this.searching=true;
      const token=session.token;
      void discoverCombat(open,token,alreadyPaid).then(({sites,unpaid})=>{
        if(this.closed||token!==session.token||openCombat(token)!==open)return;
        for(const site of sites){
          if(this.groups.has(site.key))continue;
          const {x,y}=this.h.city.fromLatLon(site.lat,site.lon);
          const replica=new CombatReplica({partyId:this.room,groupKey:site.key});
          this.groups.set(site.key,{replica,slots:new Map(),x,y,due:0,reset:false,notified:0});
        }
        for(const e of unpaid){
          if([...this.bodies.values()].some(b=>b.life===e.lifeId))continue;
          const {x,y}=this.h.city.fromLatLon(e.lat,e.lon);
          const s=this.h.spawn(x,y,e.kind as RodzajWroga);
          s.ustawZycieFali(0,e.maxHp);
          s.awaitingCredit=true;
          s.finishDeath(this.h.time.now);
          this.h.dead(s,e);
        }
      }).catch(()=>{this.searchAt=performance.now()+2400}).finally(()=>{this.searching=false});
    }
    for(const [s,b] of this.bodies) if(!s.active){
      this.bodies.delete(s);
      b.strikes.length=0;
    }
    if(party.size>1)for(const s of enemies){
      if(!s.active||s.isDead||this.departed.has(s)||this.bodies.has(s)||!eligible(s))continue;
      if(Math.hypot(s.x-this.h.player.x,s.y-this.h.player.y)<140*M || s.chasing)this.register(s);
    }
    const batch:{g:Group;cmd:CombatCommand}[]=[];
    for(const g of this.groups.values()){
      if(g.due>now)continue;
      if(g.replica.current?.closed && !g.slots.size){
        this.groups.delete(g.replica.scope.groupKey);
        continue;
      }
      const cmd=this.command(g);
      if(cmd)batch.push({g,cmd});
      else g.due=now+700;

    }
    if(!batch.length)return;
    const priority=(c:CombatCommand)=>c.op==='hit'?(c.effect==='sweep'?1:0):2;
    batch.sort((a,b)=>priority(a.cmd)-priority(b.cmd)||a.g.due-b.g.due);
    batch.splice(12);
    const token=session.token;
    this.busy=true;
    const commands=batch.map(x=>x.cmd);
    const request=open?combatFrame(open,commands):fetch(RPC.url+'party_frame_d05',{method:'POST',credentials:'omit',headers:RPC.headers,
      signal:AbortSignal.timeout(3500),referrerPolicy:'no-referrer',
      body:JSON.stringify({p_token:token,p_realm:TEST?'test':'prod',p_room:party.room,p_commands:commands})
    }).then(res=>{
      if(!res.ok)throw Error();
      return res.json();
    });
    void request.then(replies=>{
      if(this.closed||token!==session.token||(open&&open!==openCombat(token))||party.room!==(openCombat(token)??combatParty())?.room)return;
      if(!Array.isArray(replies)||replies.length!==batch.length)throw Error();
      this.retry=0;
      batch.forEach(({g,cmd},i)=>this.accept(g,cmd,replies[i],party.seat));
    }).catch(()=>{
      if(!this.closed){if(!this.retry)this.h.notify(0);this.retry=performance.now()+800}
    }).finally(()=>{this.busy=false});
  }
}
