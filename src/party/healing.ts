import { offline, rpc } from '../api';
import { session } from '../quests';
import { TEST } from '../version';
import { tx } from '../i18n';
import { PLAYER, type Player } from '../objects/Player';
import { isBroken, poziomTeraz, rangedWeapon } from '../inventory';
import { zasoby, wydajMane, maxMany } from '../content/zasoby';
import { healPoint, hasNearbyPlayers } from './world';
import { wysysanieGracza, type Zamach } from '../content/afiksy';

type Wound = { life:string; seq:number; hp:number };
type Receipt = { id:string; amount:number; before:number; wounds:Wound[] };
type Reply = { sent?:number; links?:(string|null)[]; incoming?:{id:string; hp:number} };
type Cast = { id:string; weapon:string; mana:number; cost:number; cooldown:number; attempts:number };

// Only ordinary HP are recorded. Extra hearts never enter the wound ledger.
export function bindHealing(player:Player, notify:(text:string)=>void, changed:()=>void, active:()=>boolean, paid:()=>void) {
  const scene=player.scene, token=session.token;
  const wounds:Wound[]=[];
  let run:string|undefined, done=false, busy=false, next=0, ready=0, announced=false;
  let ack:Receipt|undefined, cast:Cast|undefined;
  const seen=new Set<string>();
  const consume=(hp:number)=>{
    const closed:Wound[]=[];
    while(hp>0 && wounds.length){
      const w=wounds[0], amount=Math.min(hp,w.hp);
      closed.push({...w,hp:amount});
      hp-=amount;w.hp-=amount;
      if(w.hp<=0)wounds.shift();
    }
    return closed;
  };
  let credited:Wound[]|undefined;
  const restored=(amount:number)=>{
    const parts=consume(amount);
    if(credited)credited.push(...parts);
  };
  const wound=(life:string,seq:number,hp:number)=>{
    if(hp>0 && !player.isDead){
      wounds.push({life,seq,hp});
      if(wounds.length>32)wounds.shift();
      next=0;
    }
  };
  type Locate=(link:string)=>{x:number;y:number}|undefined;
  let locate:Locate=healPoint;
  const instance=(id?:string,point:Locate=healPoint)=>{locate=point;run=id;wounds.length=0;ack=undefined;next=0};
  const sparkle=(amount:number)=>{
    const label=scene.add.text(player.x,player.y-28,'+'+Number(amount.toFixed(2))+' HP',{
      fontFamily:'Jersey Exp, sans-serif',fontSize:'14px',fontStyle:'bold',color:'#afffce',stroke:'#153b32',strokeThickness:4,
    }).setOrigin(.5).setDepth(999999);
    scene.tweens.add({targets:label,y:label.y-25,alpha:0,duration:1150,onComplete:()=>label.destroy()});
    changed();
  };
  const drain=wysysanieGracza();
  const leech=(swing:Zamach,damage:number)=>{
    const before=player.hp;
    const gain=drain(swing,damage,performance.now(),player.isDead?0:PLAYER.maxHp-before);
    if(gain){player.heal(gain);sparkle(player.hp-before)}
  };
  // Only draw to visible peers. No extra network requests, even for a full party.
  function connect(links:(string|null)[]){
    const g=scene.add.graphics().setDepth(999998).setName('healing-links');
    const scope=run;
    scene.tweens.addCounter({from:0,to:1,duration:740,onUpdate:tween=>{
      g.clear();
      if(done||scope!==run||player.isDead)return;
      const t=tween.getValue()??0, alpha=Math.min(1,t*8,(1-t)*3);
      const x=player.x,y=player.y-6;
      for(const key of links){
        const p=key&&locate(key);
        if(!p)continue;
        const endY=p.y-6;
        g.lineStyle(4,0x24e696,.27*alpha).lineBetween(x,y,p.x,endY);
        g.lineStyle(1,0x9cffca,.9*alpha).lineBetween(x,y,p.x,endY);
        g.fillStyle(0xeaffbb,alpha).fillCircle(x+(p.x-x)*t,y+(endY-y)*t,2.4);
      }
    },onComplete:()=>g.destroy()});
  }
  const alive=()=>!done && token===session.token && !!token && !offline.demo && !player.isDead && active();
  function use(){
    const weapon=rangedWeapon(), effect=weapon?.pomoc;
    if(!weapon||!effect||isBroken(weapon.id)||!alive()){
      notify(tx('Leczenie wymaga aktywnej postaci online.','Healing requires an active online character.'));return;
    }
    if(cast || ready>performance.now()){
      notify(tx('Odnowienie','Cooldown')+' · '+Math.max(1,Math.ceil((ready-performance.now())/1000))+' s');return;
    }
    const mana=zasoby.m;
    if(!wydajMane(effect.mana,poziomTeraz())){
      notify(tx('Za mało many','Not enough mana')+' · '+effect.mana);return;
    }
    cast={id:crypto.randomUUID(),weapon:weapon.id,cost:effect.mana,mana,cooldown:effect.sekundy*1000,attempts:0};
    next=0;void tick();
  }
  async function tick(){
    if(player.isDead)wounds.length=0;
    if(busy||!alive()||performance.now()<next)return;
    const injured=player.hp<PLAYER.maxHp;
    if(!cast&&!ack&&!announced&&(!injured||(!run&&!hasNearbyPlayers())))return;
    const sent=cast, receipt=ack, scope=run;
    busy=true;announced=injured;next=performance.now()+400;
    try{
      const data=await rpc<Reply>('healing_sync',{p_token:token,p_realm:TEST?'test':'prod',
        p_cmd:{hp:player.hp,max:PLAYER.maxHp,ack:receipt,run:scope,cast:sent?.id,weapon:sent?.weapon,mana:sent?.mana}},
        false,undefined,AbortSignal.timeout(2500));
      if(!data)throw Error('offline');
      if(done||token!==session.token)return;
      if(ack===receipt)ack=undefined;
      if(sent){
        if(!data.sent) refund(sent,tx('Brak rannych graczy w promieniu 50 m.','No injured players within 50 m.'));
        else{
          ready=performance.now()+sent.cooldown;cast=undefined;
          // Only a confirmed cast can exhaust the caster, never a refunded attempt.
          if(sent.mana-sent.cost<=0.5 && alive())paid();
          const links=data.links??[];
          if(links.length && scope===run && alive())connect(links);
          notify(tx('Uzdrowienie','Mend')+' ×'+links.length+' · '+sent.cooldown/1000+' s');changed();
        }
      }
      const msg=data.incoming;
      if(scope!==run||!alive()||!msg||seen.has(msg.id))return;
      seen.add(msg.id);
      if(seen.size>64)seen.delete(seen.values().next().value!);
      const before=player.hp;
      credited=[];
      player.heal(Math.max(0,msg.hp));
      const amount=player.hp-before;
      ack={id:msg.id,amount,before,wounds:credited};credited=undefined;
      if(amount>0)sparkle(amount);
      next=0;
    } catch(e) {
      if(!done&&sent&&token===session.token){
        const reason=(e as Error).message;
        if(reason==='equipment')refund(sent,tx('Sprawdź wyposażenie i zapis postaci.','Check your gear and save.'));
        else if(reason==='cooldown')refund(sent,tx('Czar jeszcze się odnawia.','Spell on cooldown.'));
        else if(++sent.attempts>=2)refund(sent,tx('Brak połączenia.','Connection lost.'));
      }
    } finally {busy=false}
  }
  function refund(request:Cast,text:string){
    cast=undefined;
    zasoby.m=Math.min(maxMany(poziomTeraz()),zasoby.m+request.cost);notify(text);changed();
  }
  const events=scene.events;
  events.on('aid-wound',wound).on('aid-run',instance).on('hp-restored',restored).on('direct-leech',leech);
  events.on('postupdate',tick);
  events.once('shutdown',()=>{
    done=true;
    events.off('aid-wound',wound).off('aid-run',instance).off('hp-restored',restored).off('direct-leech',leech);
    events.off('postupdate',tick);
  });
  return {use, remaining:()=>Math.max(0,(ready-performance.now())/1000)};
}
