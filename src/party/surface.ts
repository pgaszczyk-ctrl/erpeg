import type {Slime} from '../objects/Slime';
import type {RodzajWroga} from '../content/fabula';
import {celAktora} from '../balans/pamiec';
import {planGrupy,czyGatunekGrupy} from '../balans/grupy';
import {combatParty} from './client';
import {localPose} from './world';
import {PX_PER_M as M, type CityMap} from '../map/CityMap';
import {session} from '../quests';
import {RPC} from '../api';
import {TEST} from '../version';
import {CombatReplica,combatGroupKey,combatHit,type CombatCommand,type CombatEnemy,type CombatResult,type CombatWave,type Effect} from './combatProtocol';

type Body = {
  solo:ReturnType<Slime['stanZycia']>; enemy:Slime; slot:string; life:string; driver:number; version:number;
  strikes:{effect:Effect;cmd?:CombatCommand;confirm:(amount:number)=>void;sent:number}[];
  x:number; y:number;
};
type Group={
  replica:CombatReplica; slots:Map<string,Body>; x:number;y:number; due:number;
  reset:boolean; notified:number; family?:RodzajWroga;
};
type Host = {
  city:CityMap; player:{x:number;y:number}; time:{now:number};
  stopAI:(s:Slime)=>void; spawn:(x:number,y:number,kind:RodzajWroga)=>Slime;
  dead:(s:Slime,f:CombatEnemy)=>void; remove:(s:Slime)=>void;
  hurt:(s:Slime,amount:number)=>void; notify:(wave:number)=>void;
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

export class SurfaceCombat {
  private bodies=new Map<Slime,Body>();
  private groups=new Map<string,Group>();
  private departed=new Map<Slime,Body>();
  private busy=false;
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
    s.partyHit=(_amount,fx,confirm)=>{
      if(b.strikes.length<8){
        const time=this.h.time.now;
        const effect=fx.rana?'bleed':fx.podpalenie?'burn':time===this.lastContact?'sweep':fx.mocny?'heavy':'normal';
        if(!fx.rana && !fx.podpalenie)this.lastContact=time;
        b.strikes.push({confirm,sent:performance.now(),effect});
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

  private command(g:Group):CombatCommand|undefined {
    const {scope,current}=g.replica;
    const {city,player}=this.h;
    const d=Math.hypot(g.x-player.x,g.y-player.y)/M;
    if(d>200) {
      if(current && !g.reset) return {...scope,op:'reset'};
      return;
    }
    g.reset=false;
    const center=city.toLatLon(g.x,g.y);
    if(!current){
      if(d>175) return;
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
      if(b.life && hit) return hit.cmd??=combatHit(current,b.life,crypto.randomUUID(),hit.effect);
    }
    if(d>175)return {...scope,op:'read'};
    if(current.nextAt && current.now>=current.nextAt && g.family && czyGatunekGrupy(g.family)){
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
      return {...scope,op:'start',wave,...center,enemies};
    }
    if(current.closed && !g.slots.size) return;
    return {...scope,op:'read'};
  }

  private accept(g:Group,cmd:CombatCommand,r:CombatResult,seat:number){
    const now=performance.now();
    g.due=now+450;
    if(!r||!('version' in r)){
      if(r?.error==='missing') {
        g.replica=new CombatReplica(g.replica.scope);
        for(const b of g.slots.values()){b.life='';b.strikes=[]}
      }
      if(r?.error==='denied' && cmd.op==='reset')g.due=now+3000;
      return;
    }
    const {events,applied}=g.replica.receive(r,seat);
    if(!applied)return;
    if(cmd.op==='reset'){
      g.reset=!r.error;
      if(g.reset)g.due=now+2000;
      return;
    }
    g.reset=false;
    g.family=r.family as RodzajWroga;
    if(r.nextAt && g.notified!==r.wave){g.notified=r.wave;this.h.notify(r.wave+1)}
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
        b=this.bind(g,e.slot,this.h.spawn(x,y,e.kind as RodzajWroga));
      }
      if(b.life && b.life!==e.lifeId)continue;
      const s=b.enemy,time=this.h.time.now;
      // The first authoritative layout replaces provisional local spawns.
      // Interpolating from a shared centre would briefly stack the whole party's foes.
      if (!b.life && !e.deathId) s.setPosition(x,y).setDepth(y+s.depthOff);
      b.life=e.lifeId;b.version=r.version;b.driver=r.driver??0;
      b.x=x;b.y=y;
      s.chasing=e.state!=='idle'&&e.state!=='dead';
      active ||= s.chasing;
      if(e.hp<s.hp)s.modelHitAt=time;
      s.ustawZycieFali(e.hp,e.maxHp);
      if(s.chasing||e.hp<e.maxHp)s.walkaDo=time+5000;
      if(cmd.op==='hit' && cmd.lifeId===e.lifeId && (r.error||r.ack?.actionId===cmd.actionId)){
        b.strikes.shift()?.confirm(r.ack?.damage??0);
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
    g.due=now+(active||r.nextAt?205:850);
    if([...g.slots.values()].some(b=>b.strikes.length))g.due=0;
  }

  tick<T extends Slime>(enemies:T[],eligible:(s:T)=>boolean){
    const party=combatParty();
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
    void fetch(RPC.url+'party_frame_d05',{method:'POST',credentials:'omit',headers:RPC.headers,
      signal:AbortSignal.timeout(3500),referrerPolicy:'no-referrer',
      body:JSON.stringify({p_token:token,p_realm:TEST?'test':'prod',p_room:party.room,p_commands:batch.map(x=>x.cmd)})
    }).then(async res=>{
      if(!res.ok)throw Error();
      const replies=await res.json();
      if(this.closed||token!==session.token||party.room!==combatParty()?.room)return;
      if(!Array.isArray(replies)||replies.length!==batch.length)throw Error();
      this.retry=0;
      batch.forEach(({g,cmd},i)=>this.accept(g,cmd,replies[i],party.seat));
    }).catch(()=>{
      if(!this.closed){if(!this.retry)this.h.notify(0);this.retry=performance.now()+800}
    }).finally(()=>{this.busy=false});
  }
}
