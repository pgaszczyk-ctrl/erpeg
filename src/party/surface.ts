import type {Slime} from '../objects/Slime';
import type {StworAI} from '../objects/StworAI';
import type {ProfilStwora} from '../content/lowiska';
import {profilDruzyny} from './profil';
import {planUlicy} from './ulica';
import type {Zywiol} from '../content/zywioly';
import type {RodzajWroga} from '../content/fabula';
import {celAktora,miejsca} from '../balans/pamiec';
import type {Miejsce} from '../balans/posilki';
import {planGrupy,czyGatunekGrupy} from '../balans/grupy';
import {punkt,CZASY} from '../balans/rozliczenie';
import {combatParty} from './client';
import {loanWeapon} from '../near/encounter';
import {combatFrame,openCombat,discoverCombat} from '../near/combat';
import {localPose} from './world';
import {PX_PER_M as M, type CityMap} from '../map/CityMap';
import {tenSamSwiat,wlasciciel} from '../map/sektory';
import {session} from '../quests';
import {esencja} from '../content/esencje';
import {RPC} from '../api';
import {TEST} from '../version';
import {planPoziomu,type Zejscie} from './jama';
import {idPoziomu} from '../loch/mapa';
import {CombatReplica,combatGroupKey,combatHit,type CombatCommand,type CombatEnemy,type CombatResult,type Effect,type EnemyAct,type FoeEffects,type PlanUlicy,type Special} from './combatProtocol';

type Body = {
  solo:ReturnType<Slime['stanZycia']>; enemy:Slime; slot:string; life:string; driver:number; version:number;
  /** Kiedy skończy się ogłuszenie, które już widać (zegar serwera). */
  daze?:number;
  /** Pokazuje ataki wybrane przez serwer (party_wrogowie.sql) i sprawdza, czy trafiły tego bohatera. */
  ai?:StworAI; pow?:number; seq?:number;
  strikes:{effect:Effect;special?:Special;power?:number;amount:number;ranged:boolean;cmd?:CombatCommand;confirm:(amount:number,krytyk?:boolean)=>void;sent:number}[];
  x:number; y:number;
};
type Group={
  replica:CombatReplica; slots:Map<string,Body>; x:number;y:number; due:number;
  /** Odszukana po powrocie na ulicę, zanim serwer potwierdził, że walka trwa. */
  szukana?:boolean; reset:boolean; notified:number; odebrano?:number; wezwana?:number; odKiedy?:number; ulica?:Generator<undefined,PlanUlicy>; plan?:PlanUlicy; zegar?:number; family?:RodzajWroga; miejsce?:Miejsce;
};
type Host = {
  city:CityMap; player:{x:number;y:number}; time:{now:number};
  stopAI:(s:Slime)=>void; spawn:(x:number,y:number,kind:RodzajWroga)=>Slime & {grupaUliczna?:boolean};
  dead:(s:Slime,f:CombatEnemy)=>void; remove:(s:Slime)=>void;
  hurt:(s:Slime,amount:number,life:string,seq:number)=>void; notify:(wave:number)=>void; wygrana?:()=>void;
  /** Mocny mróz albo piorun z serwera: pokaż wybuch szronu, wyładowanie. */
  blysk?:(s:Slime,co:'mroz'|'piorun')=>void;
  /** Płonie podpalony przez towarzysza: do kiedy (zegar sceny). */
  plonie?:(s:Slime,doMs:number)=>void;
  /** Ten sam mózg co solo, ale bez własnych decyzji. `cios` = siła i numer trwającego ataku. */
  umysl?:(s:Slime,profil:ProfilStwora,oslab:number,cios:()=>{pow:number;life:string;seq:number})=>StworAI;
  sciana?:(x:number,y:number)=>boolean;
  /** Łowca wziął na cel tego gracza. */ lowca?:(s:Slime)=>void;
  rozstaw:(m:Miejsce,ile:number)=>{x:number;y:number}[]|null;
  przyWejsciu:(m:Miejsce)=>boolean;
  wychodz:(s:Slime,m:Miejsce,i:number,cel:{x:number;y:number})=>void;
  /** Miejsca widoczne w tej okolicy, także te, w których ta postać jeszcze nie walczyła. */
  znane?:()=>(Miejsce|undefined)[];
  /** Wspólne podziemie zamiast ulicy (fale III–V). */
  jama?:Zejscie & {
    poziom:3|4|5;
    /** Rozstawienie fali w komnatach. */
    komnaty:(plan:ReturnType<typeof planGrupy>)=>{x:number;y:number}[];
    pokonana:(plan:ReturnType<typeof planGrupy>,lup:boolean)=>void;
    /** Ktoś zszedł pierwszy innym wejściem: obowiązuje jego podziemie. */
    przejdz:(mapa:string)=>void;
    /** Zeszło nas więcej: wrogowie właśnie dostali więcej życia. */
    wzmocnieni:(ile:number)=>void;
    /** Nie ma już drużyny albo tego wydarzenia. */
    koniec:()=>void;
  };
};
/** Wydarzenia skończone przez drużynę albo porzucone w trakcie. Klucz grupy → do kiedy nie pokazywać wejścia. */
const zamkniete=new Map<string,number>();
export const zamknieteWDruzynie=(m:Miejsce)=>(zamkniete.get(combatGroupKey(m.zrodlo,siteKey(punkt(m))))??0)>Date.now();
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
  private pytane=new Map<string,number>();
  private searching=false;
  private next=0;
  private retry=0;
  private closed=false;
  private room='';
  private lastContact=-Infinity;
  /** Ostatnia zgodna odpowiedź o wspólnym podziemiu. */
  private jamaOk=performance.now();
  /** Serwer sprzed party_ataki.sql: ataki specjalne idą po staremu (heavy i sweep). */
  private staraWersja=false;
  /** Serwer sprzed party_wrogowie.sql nie zna planu ulicy. */
  private bezUlicy=false;
  /** Skład na tym poziomie podziemia, o którym gracz już wie. */
  private sklad=1;
  constructor(private h:Host) {}

  /** Walka idzie na serwerze: cios liczy się z ostatniego zapisu postaci. */
  get wDruzynie(){return !!this.room && !openCombat(session.token)}

  close() {
    this.closed=true;
    for(const s of this.bodies.keys()){s.partyHit=undefined;s.skutkiSerwera=false;this.bezMozgu(s)}
    this.bodies.clear();this.groups.clear();
  }

  /** Koniec prowadzenia przez serwer: znikają zapowiedzi, pociski i strefy, a zakopany wychodzi. */
  private bezMozgu(s:Slime){
    const b=this.bodies.get(s);
    b?.ai?.destroy();
    if(b)b.ai=undefined;
  }

  private bind(g:Group,slot:string,s:Slime){
    const b:Body={solo:s.stanZycia(),enemy:s,slot,life:'',version:-1,driver:0,strikes:[],x:s.x,y:s.y};
    this.bodies.set(s,b);g.slots.set(slot,b);
    this.h.stopAI(s);
    s.partyHit=(amount,fx,confirm)=>{
      if(b.strikes.length<8){
        const time=this.h.time.now;
        const tick=fx.rana||fx.podpalenie;
        const effect=fx.rana?'bleed':fx.podpalenie?'burn':time===this.lastContact?'sweep':fx.mocny?'heavy':'normal';
        const special=!tick && fx.specjal?.rzut ? {skill:fx.specjal.id,cast:fx.specjal.rzut,...(fx.specjal.czesc?{part:fx.specjal.czesc}:{})} : undefined;
        if(!tick)this.lastContact=time;
        const power=effect==='normal'&&fx.udzial!==undefined&&fx.udzial<1?Math.max(.1,Math.round(fx.udzial*1e4)/1e4):undefined;
        b.strikes.push({confirm,sent:performance.now(),effect,special,power,amount,ranged:fx.rodzaj==='strzala'||fx.rodzaj==='magia'});
        this.next=g.due=0;
      }
      return true;
    };
    return b;
  }

  private register(s:Slime){
    const a=celAktora(s), dom=wlasciciel(this.h.city,s.home.x,s.home.y);
    const origin=a && JSON.parse(a.k)[0];
    const grouped=origin==='ulica'||origin==='scenka';
    const name=a ? a.k+(grouped?'':'/'+a.i) : JSON.stringify([dom.id,
      s.getData('worldSlot')??s.getData('nightSlot')??[Math.round(dom.x/M),Math.round(dom.y/M),s.kindId]]);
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
        this.bezMozgu(old.enemy);this.bodies.delete(old.enemy);this.h.remove(old.enemy);
      }else return;
    }
    this.bind(g,slot,s);
    g.due=0;
  }

  follow(s:Slime,dt:number){
    if(this.departed.has(s)){s.vel.set(0,0);s.setVisible(false);return true}
    const b=this.bodies.get(s);
    if(!b) return false;
    const time=this.h.time.now;
    b.ai?.update(time,dt);
    const bieg=b.ai?.miejsceAtaku(time);
    if(bieg){
      if(b.ai!.biegnie)s.vel.set((bieg.x-s.x)/Math.max(dt,.001),(bieg.y-s.y)/Math.max(dt,.001));
      else s.vel.set(0,0);
      s.setPosition(bieg.x,bieg.y);s.updateLook();s.setDepth(s.y+s.depthOff);
      return true;
    }
    const dx=b.x-s.x,dy=b.y-s.y;
    const k=Math.hypot(dx,dy)>20*M?1:Math.min(1,dt*12);
    s.vel.set(dx,dy);
    s.setPosition(s.x+dx*k,s.y+dy*k);
    s.updateLook();
    s.setDepth(s.y+s.depthOff);
    return true;
  }

  /** Miejsce z klucza grupy: rejestr nagród zna je, gdy ta postać brała udział. Bez wpisu – sam punkt. */
  private miejsce(g:Group):Miejsce|undefined {
    if(g.miejsce)return g.miejsce;
    if(!g.family || !czyGatunekGrupy(g.family))return;
    const key=g.replica.scope.groupKey;
    for(const m of this.h.znane?.()??[])
      if(m && combatGroupKey(m.zrodlo,siteKey(punkt(m)))===key)return g.miejsce=m;
    for(const [k] of miejsca()){
      const [zrodlo,mapa,id]=JSON.parse(k);
      if((zrodlo==='ulica'||zrodlo==='scenka') && tenSamSwiat(mapa,this.h.city.id) && combatGroupKey(zrodlo,siteKey(k))===key)
        return g.miejsce={zrodlo,mapa,id,x:g.x,y:g.y,gatunek:g.family};
    }
    const zrodlo=key.startsWith('scenka:')?'scenka':'ulica';
    return {zrodlo,mapa:wlasciciel(this.h.city,g.x,g.y).id,id:key,x:g.x,y:g.y,gatunek:g.family};
  }

  /** Wejścia wspólnych walk. Numer od 3 = fala II rozbita, drużyna schodzi na ten poziom. */
  wlazy(){
    const lista:{miejsce?:Miejsce;numer:number;alarm:boolean;zejscie?:Zejscie & {mapa?:string}}[]=[];
    for(const g of this.groups.values()){
      const s=g.replica.current;
      if(s && !s.closed && (s.wave===2 || (s.wave===1 && s.nextAt)))
        lista.push({miejsce:this.miejsce(g),numer:s.wave===2 && s.nextAt ? s.cave?.level??3 : s.nextAt?s.wave+1:1,alarm:g.wezwana===s.wave+1,
          ...(s.wave===2 && s.nextAt && g.family && czyGatunekGrupy(g.family) ? {zejscie:{klucz:s.groupKey,gatunek:g.family,mapa:s.cave?.map}} : {})});
    }
    return lista;
  }

  /** Wspólne podziemie: ilu zostało na tym poziomie i czy można iść dalej. */
  get poziomJamy(){
    const s=this.h.jama && [...this.groups.values()][0]?.replica.current;
    const tu=!!s && s.wave===this.h.jama!.poziom;
    const zostalo=tu?s.enemies.filter(e=>e.hp>0).length:0;
    return {wczytany:tu,zostalo,nizej:tu && !zostalo && s.wave<5 && !!s.nextAt};
  }

  private zamknij(g:Group){
    const s=g.replica.current,key=g.replica.scope.groupKey;
    if(!s || key.startsWith('spawn:') || !(s.wave>1 || s.nextAt || s.closed))return;
    zamkniete.set(key,Date.now()+CZASY[key.startsWith('scenka:')?'scenka':'ulica']*60000);
  }

  private rozkazJamy(g:Group):CombatCommand {
    const {scope,current}=g.replica, {city,player,jama}=this.h, fala=jama!.poziom;
    if(current && current.wave===fala-1 && current.nextAt && !current.closed &&
       current.now+performance.now()-g.odebrano!>=current.nextAt){
      const plan=this.planJamy(scope.groupKey);
      const punkty=jama!.komnaty(plan);
      return {...scope,op:'start',wave:fala,...city.toLatLon(player.x,player.y),cave:planPoziomu(city),
        enemies:plan.czlonkowie.map((c,i)=>({kind:c.kind,slot:fala+'/'+i,...city.toLatLon(punkty[i].x,punkty[i].y)}))};
    }
    return {...scope,op:'read'};
  }
  private planJamy(key:string){
    const {gatunek,poziom}=this.h.jama!;
    return planGrupy({ziarno:this.room+key,gatunek,fala:poziom});
  }

  /** Pierwsze czekające trafienie każdego wroga tej grupy, od najstarszego. Atak obszarowy idzie w jednej paczce. */
  private hits(g:Group):CombatCommand[] {
    const {current}=g.replica, lista:{cmd:CombatCommand;sent:number}[]=[], open=openCombat(session.token);
    if(!current)return [];
    for(const b of g.slots.values()){
      while(b.strikes.length && performance.now()-b.strikes[0].sent>4000) b.strikes.shift();
      const hit=b.strikes[0];
      if(!b.life || !hit)continue;
      const nowy=!open && !this.staraWersja;
      const cmd=hit.cmd??=nowy && hit.special ? combatHit(current,b.life,crypto.randomUUID(),'special',hit.special)
        : combatHit(current,b.life,crypto.randomUUID(),hit.effect,nowy && hit.power ? {power:hit.power} : {});
      // Only the isolated simulator accepts a bounded local damage roll.
      lista.push({sent:hit.sent,cmd:open?Object.assign({},cmd,{amount:hit.amount,ranged:hit.ranged,weapon:loanWeapon(hit.ranged)}):cmd});
    }
    return lista.sort((a,b)=>a.sent-b.sent).slice(0,open?1:6).map(x=>x.cmd);
  }

  private command(g:Group):CombatCommand|undefined {
    const {scope,current}=g.replica;
    const {city,player}=this.h;
    const d=this.h.jama?0:Math.hypot(g.x-player.x,g.y-player.y)/M;
    if(d>200) {
      if(current && !g.reset) return {...scope,op:'reset'};
      return;
    }
    g.reset=false;
    const center=city.toLatLon(g.x,g.y);
    if(!current){
      if(this.h.jama)return {...scope,op:'read'};
      if(d>175) return;
      // A late joiner may have no local spawn for this registered site.
      if(!g.slots.size)return {...scope,op:'read'};
      const enemies=Array.from(g.slots.values(),({slot,enemy:s})=>{
        const dx=s.home.x-g.x,dy=s.home.y-g.y;
        const k=Math.min(1,58*M/Math.max(1,Math.hypot(dx,dy)));
        return {slot,kind:s.kindId,...city.toLatLon(g.x+k*dx,g.y+k*dy)};
      });
      if(!openCombat(session.token) && !this.bezUlicy && this.h.sciana && !g.plan){
        // Budynki wokół: serwer nie wpuści tam wrogów i nie pozwoli im bić przez ścianę. Liczone po kawałku, bez przycięcia.
        g.ulica??=planUlicy(city,g.x,g.y,this.h.sciana);
        const koniec=performance.now()+5;
        while(performance.now()<koniec){const r=g.ulica.next();if(r.done){g.plan=r.value;break}}
        if(!g.plan)return;
      }
      return {...scope,op:'start',wave:1,...center,enemies,...(g.plan && !this.bezUlicy?{walls:g.plan}:{})};
    }
    if(this.h.jama)return this.rozkazJamy(g);
    if(d>175)return {...scope,op:'read'};
    // Na powierzchni są dwie fale. Drugą budzi podejście do wejścia, od trzeciej walczy się w podziemiu.
    const m=current.nextAt && current.wave===1 ? this.miejsce(g) : undefined;
    if(m && g.family && czyGatunekGrupy(g.family)){
      g.odKiedy??=performance.now();
      if(!g.wezwana && performance.now()-g.odKiedy>2500 && this.h.przyWejsciu(m))g.wezwana=2;
      if(g.wezwana===2 && current.now>=current.nextAt! && d<=(g.family==='glut'?12:30)){
        const plan=planGrupy({ziarno:this.room+scope.groupKey,gatunek:g.family,fala:2});
        const cele=this.h.rozstaw(m,plan.czlonkowie.length);
        const enemies=plan.czlonkowie.map((c,i)=>{
          const p=cele?.[i]??g;
          return {kind:c.kind,slot:'2/'+i,...city.toLatLon(p.x,p.y)};
        });
        return {...scope,op:'start',wave:2,...center,enemies,...(g.family==='glut' ? {grate:true as const} : {})};
      }
    }
    if(current.closed && !g.slots.size) return;
    return {...scope,op:'read'};
  }

  private accept(g:Group,cmd:CombatCommand,r:CombatResult,seat:number){
    const now=performance.now();
    g.due=now+450;
    if(!r||!('version' in r)){
      if(r?.error==='invalid' && cmd.op==='start' && cmd.walls){this.bezUlicy=true;g.due=0;return}
      if(r?.error==='invalid' && cmd.op==='hit' && (cmd.skill||cmd.power)){
        if(!this.staraWersja)for(const b of this.bodies.values())for(const hit of b.strikes)hit.cmd=undefined;
        this.staraWersja=true;g.due=0;
        return;
      }
      if(this.h.jama){this.wJamie(now);return}
      if(cmd.op==='start')g.wezwana=undefined;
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
    g.odebrano=now;
    if(this.h.jama){
      if(r.cave && idPoziomu(r.cave.map,this.h.jama.poziom)!==this.h.city.id){this.h.jama.przejdz(r.cave.map);return}
      // Fala II w zamkniętym wydarzeniu: wszyscy odeszli, zanim ktokolwiek zszedł.
      if(r.wave<this.h.jama.poziom-1 || (r.closed && r.wave<this.h.jama.poziom)){this.wJamie(now);return}
      this.jamaOk=now;
      const ile=r.wave===this.h.jama.poziom ? r.cave?.crew??1 : 1;
      if(ile>this.sklad){this.sklad=ile;this.h.jama.wzmocnieni(ile)}
    }
    if(cmd.op==='reset'){
      g.reset=!r.error;
      if(g.reset)g.due=now+2000;
      return;
    }
    g.reset=false;
    // A repeated snapshot or joining an already cleared street is not a win.
    if(przed?.wave===r.wave && przed.enemies.some(e=>e.hp>0) && r.enemies.length &&
       r.enemies.every(e=>e.deathId) && r.enemies.some(e=>e.eligible) &&
       (r.wave>1 || !r.groupKey.startsWith('spawn:'))){
      this.h.wygrana?.();
      if(this.h.jama && r.wave===this.h.jama.poziom)
        this.h.jama.pokonana(this.planJamy(r.groupKey),r.enemies.some(e=>e.eligible && e.loot!==false));
    }
    if(g.szukana && r.closed){this.groups.delete(r.groupKey);return}
    g.szukana=false;
    if(r.closed)this.zamknij(g);
    g.family=r.family as RodzajWroga;
    const nowaFala=przed?.wave===1 && r.wave===2;
    for(const [slot,b] of g.slots){
      if(!r.enemies.some(e=>e.slot===slot && e.kind===b.enemy.kindId)){
        this.bezMozgu(b.enemy);this.h.remove(b.enemy);this.bodies.delete(b.enemy);g.slots.delete(slot);
      }
    }
    let active=false;
    for(const e of r.enemies){
      if(this.h.jama && r.wave!==this.h.jama.poziom)continue;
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
      active ||= s.chasing || !!e.fx?.mimic && Math.hypot(x-this.h.player.x,y-this.h.player.y)<15*M;
      if(e.hp<s.hp)s.modelHitAt=time;
      s.ustawZycieFali(e.hp,e.maxHp);
      if(openCombat(session.token) && r.wave>1 && s.getData('partyOnly')){
        s.obronaFali={chroniony:e.role==='dowodca'||!!e.resistance,profilOdpornosci:(e.resistance??undefined) as Zywiol|undefined};
      }
      if(s.chasing||e.hp<e.maxHp)s.walkaDo=time+5000;
      const stare=cmd.op==='hit' && cmd.lifeId===e.lifeId && b.strikes[0];
      // „gear”: zapis nowej broni jest jeszcze w drodze. Spróbuj znowu przez chwilę.
      if(stare && stare.cmd?.op==='hit' && stare.cmd.actionId===cmd.actionId && (r.ack?.actionId===cmd.actionId ||
         (r.error && !(r.error==='gear' && now-stare.sent<1500)))){
        b.strikes.shift()?.confirm(r.ack?.damage??0,!!r.ack?.special);
        if(r.ack?.stun && !r.ack.duplicate && !e.fx){s.modelAttack=undefined;s.daze(time,esencja('dab')!.ms)}
      }
      if(b.strikes.length) this.next=0;
      if(e.fx)this.skutki(b,e.fx,r.now,time);
      if(e.act!==undefined && !e.deathId)this.prowadz(g,b,e,e.act,r,time);
      const target=e.target===seat;
      const m=nowaFala && !e.deathId ? this.miejsce(g) : undefined;
      if(m)this.h.wychodz(s,m,Number(e.slot.split('/')[1])||0,{x,y});
      if(target && e.hunter && s.chasing && s.getData('partyTarget')!==e.target)this.h.lowca?.(s);
      s.setData('partyTarget',e.target);
      s.setData('partyPhase',e.phase);
      if(b.ai){/* zapowiedź i cios pokazuje mózg */}
      else if(e.attackAt){
        const contact=time+Math.max(0,e.attackAt-r.now);
        if(!s.modelAttack || s.modelAttack.end<time){
          s.modelAttack={clip:'attack',start:contact-700,contact,end:contact+250,
            aim:Math.atan2(this.h.player.y-y,this.h.player.x-x)};
          s.scene.events.emit('party-warning',s,target);
        }else if(e.fx?.shock && Math.abs(s.modelAttack.contact-contact)>60 && contact>time){
          // Porażony piorunem bierze zamach dłużej.
          const o=contact-s.modelAttack.contact;s.modelAttack.contact+=o;s.modelAttack.end+=o;
        }
      } else if(s.modelAttack && time>s.modelAttack.end)s.modelAttack=undefined;
      if(e.strike && !b.ai && events.includes(e.strike)) this.h.hurt(s,e.strike.damage,e.lifeId,e.strike.seq);
      if(e.hp===0 && e.deathId){
        this.bezMozgu(s);g.slots.delete(e.slot);this.bodies.delete(s);
        s.awaitingCredit=e.eligible;
        s.finishDeath(time);
        this.h.dead(s,e);
      }
    }
    g.due=now+(active||(r.nextAt && g.wezwana===r.wave+1)?205:850);
    if([...g.slots.values()].some(b=>b.strikes.length))g.due=0;
  }

  /** Atak wybrany przez serwer pokazuje kod gry solo. Czas serwera przeliczamy przez najszybszą z ostatnich odpowiedzi. */
  private prowadz(g:Group,b:Body,e:CombatEnemy,act:EnemyAct|null,r:{now:number;wave:number},time:number){
    const s=b.enemy, fx=e.fx??{}, teraz=time-r.now;
    g.zegar=g.zegar===undefined || Math.abs(teraz-g.zegar)>1500 ? teraz : Math.min(g.zegar+3,teraz);
    if(!b.ai){
      if(!this.h.umysl)return;
      const {profil,oslab}=profilDruzyny(s.kindId,s.kind.damage,r.wave>1?e.role:undefined);
      b.ai=this.h.umysl(s,profil,oslab,()=>({pow:b.pow??1,life:b.life,seq:b.seq??0}));
      s.modelAttack=undefined;
    }
    const scena=(t:number)=>t+g.zegar!, na=(lat:number,lon:number)=>this.h.city.fromLatLon(lat,lon);
    if(act){b.pow=act.pow;b.seq=act.seq}
    b.ai.serwer(act && {seq:act.seq,a:act.a,od:scena(act.at),cios:scena(act.hit),...na(act.lat,act.lon),cel:na(act.aLat,act.aLon),
      ...(act.tLat!==undefined?{meta:na(act.tLat,act.tLon!)}:{}),przerwany:!!act.cut},
      {walczy:s.chasing,pod:!!fx.under,kopiec:!!fx.mimic,pancerzDo:fx.shell?scena(fx.shell):0,pancerzKat:fx.shellAt??0,hpMax:e.maxHp});
    s.odslonietyDo=fx.open?scena(fx.open):0;
    if(fx.burn)this.h.plonie?.(s,scena(fx.burn));
  }

  /** Spowolnienie, lód, porażenie i ogłuszenie widzą wszyscy w drużynie, nie tylko ten, kto trafił. */
  private skutki(b:Body,fx:FoeEffects,serwer:number,time:number){
    const s=b.enemy, za=(t?:number)=>t?time+Math.max(0,t-serwer):0;
    s.skutkiSerwera=true;
    const lod=!!fx.root && time>=s.unieruchomionyDo;
    s.unieruchomionyDo=za(fx.root);
    s.ruchDo=za(fx.slow);s.ruchMnoz=fx.slowBy??1;
    s.atakDo=za(fx.shock);s.atakMnoz=fx.shockBy??1;
    if(lod)this.h.blysk?.(s,'mroz');
    if(fx.held)s.modelAttack=undefined;
    if(fx.daze && fx.daze!==b.daze){
      b.daze=fx.daze;
      s.daze(time,fx.daze-serwer,fx.mark??undefined,fx.mark==='❄'?0xbfe8ff:fx.mark==='☀'?0xfff3c4:fx.mark==='💨'?0xe8ecef:undefined);
      if(fx.mark==='⚡')this.h.blysk?.(s,'piorun');
    }
  }

  /** Brak zgody serwera zaraz po zejściu jest zwykły: pozycja dopiero tam dociera. */
  private wJamie(now:number){
    if(now-this.jamaOk<15000 || this.closed)return;
    this.closed=true;
    for(const g of this.groups.values())this.zamknij(g); // na ulicy to miejsce jest już zajęte
    this.h.jama!.koniec();
  }

  /**
   * Powrót na ulicę (wyjście, porażka, wczytanie gry) w trakcie wspólnego wydarzenia: pierwsza grupa już nie żyje,
   * więc nie ma kogo zgłosić. Pytamy serwer o miejsca w pobliżu, żeby wejście pod ziemię wciąż działało.
   */
  private odszukaj(enemies:Slime[],now:number){
    for(const m of this.h.znane?.()??[]){
      if(!m || Math.hypot(m.x-this.h.player.x,m.y-this.h.player.y)>60*M || zamknieteWDruzynie(m))continue;
      const k=punkt(m),key=combatGroupKey(m.zrodlo,siteKey(k));
      if(this.groups.has(key) || (this.pytane.get(key)??-Infinity)>now-8000 || enemies.some(s=>s.active && !s.isDead && celAktora(s)?.k===k))continue;
      this.pytane.set(key,now);
      this.groups.set(key,{replica:new CombatReplica({partyId:this.room,groupKey:key}),slots:new Map(),x:m.x,y:m.y,due:0,szukana:true,reset:false,notified:0});
    }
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
    if(this.h.jama && (!party || (this.room && party.room!==this.room))){this.jamaOk=-Infinity;this.wJamie(performance.now());return}
    if(!party&&!this.room)return;
    if((party?.room??'')!==this.room){
      for(const s of this.bodies.keys()){
        s.partyHit=undefined;s.modelAttack=undefined;s.skutkiSerwera=false;s.mimikra=false;s.odslonietyDo=0;this.bezMozgu(s);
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
      for(const g of this.groups.values())this.zamknij(g);
      this.bodies.clear();this.groups.clear();this.room=party?.room??'';
      if(this.h.jama){
        const key=this.h.jama.klucz;
        this.groups.set(key,{replica:new CombatReplica({partyId:this.room,groupKey:key}),slots:new Map(),
          x:this.h.player.x,y:this.h.player.y,due:0,reset:false,notified:0,family:this.h.jama.gatunek});
      }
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
      this.bezMozgu(s);
      this.bodies.delete(s);
      b.strikes.length=0;
    }
    if(party.size>1 && !this.h.jama)for(const s of enemies){
      if(!s.active||s.isDead||this.departed.has(s)||this.bodies.has(s)||!eligible(s))continue;
      if(Math.hypot(s.x-this.h.player.x,s.y-this.h.player.y)<140*M || s.chasing)this.register(s);
    }
    if(!open && !this.h.jama)this.odszukaj(enemies,now);
    const batch:{g:Group;cmd:CombatCommand}[]=[];
    for(const g of this.groups.values()){
      if(g.due>now)continue;
      if(g.replica.current?.closed && !g.slots.size && !this.h.jama){
        this.groups.delete(g.replica.scope.groupKey);
        continue;
      }
      // Trafienia tylko z miejsca, które ta postać już widzi; poza nim command() pyta serwer albo zamyka grupę.
      const blisko=!!this.h.jama || Math.hypot(g.x-this.h.player.x,g.y-this.h.player.y)<=200*M;
      const hits=blisko?this.hits(g):[];
      if(hits.length){g.reset=false;batch.push(...hits.map(cmd=>({g,cmd})));continue}
      const cmd=this.command(g);
      if(cmd)batch.push({g,cmd});
      else if(g.ulica && !g.plan)this.next=0; // plan ulicy liczy się dalej w następnej klatce
      else g.due=now+700;

    }
    if(!batch.length)return;
    const priority=(c:CombatCommand)=>c.op==='hit'?(c.effect==='sweep'||c.skill==='lancuch'?1:0):2;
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
