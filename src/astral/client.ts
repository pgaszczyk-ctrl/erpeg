import {lang,tx} from '../i18n';
import {parchment} from './parchment';
import {GRYZEL_XP,LEGACY_RIFT_XP,lastPlan,remember,drawPlan,freezeLegacy} from './memory';
import {session,saveNow} from '../quests';
import {rpc} from '../api';
import {TEST} from '../version';
import {extraExp} from '../balans/pamiec';
import {rewards} from '../party/rewardClient';
import {astralParty} from '../party/client';
import {closeCharacter} from '../ui/character';
import {PX_PER_M} from '../map/CityMap';
import type {GameScene} from '../scenes/GameScene';
import {findGate} from './gate';
import {dist,type Run} from './cave';
import {portal,PORTAL_W,PORTAL_H,TEAR_MS} from './portal';
import {surfaceHud} from './riftHud';
import './rift.css';
import {battle} from './battle';

export const astral:{inside:boolean;stage?:Run['stage']}={inside:false};
export function bindRift(game:GameScene,ready:()=>boolean){
  let closed=false,flight=false,room='',token='',next=0,tick=0,stamp=0,paid='',paying=false;
  let run:Run|null=null,view:ReturnType<typeof battle>|undefined;
  let cmd:Record<string,unknown>|undefined,notice='',until=0;
  let appeared=0,departure=0,leaving=false;
  let dropTitle='',dropDetail='';
  // Preserve the server's allocation if a save acknowledgement needs retrying.
  let allocation:{id:string,amount:number}|undefined;
  let removeScroll:(()=>void)|undefined,scrollUntil=0,staged=false;
  let marker:Phaser.GameObjects.Image|undefined;
  const inside=!!game.city.loch?.astral;
  astral.inside=inside;
  astral.stage=undefined;
  const panel=surfaceHud(queue),{hud}=panel;
  document.body.append(hud);
  const retreat=()=>{if(!paying&&!leaving&&run?.stage!=='win')queue({op:'leave'})};
  game.events.on('astral-retreat',retreat);
  function queue(c:Record<string,unknown>){cmd={...c,id:run?.id};next=0}
  function say(text:string){notice=text;until=performance.now()+4000}
  function stop(){
    removeScroll?.();removeScroll=undefined;staged=false;scrollUntil=0;
    if(view){view.close();view=undefined;}
    marker?.destroy();marker=undefined;hud.hidden=true;appeared=departure=0;leaving=false;
  }
  async function open(){
    const party=astralParty();
    if(inside||!party?.members[0].self||party.members.length<2||!ready()||game.player.level!==0){
      say(tx('Użyj kamienia na powierzchni.','Use the stone on the surface.'));return;
    }
    if(run){say(tx('Wyzwanie już trwa.','A challenge is already active.'));return}
    const origin={x:game.player.x,y:game.player.y};
    say(tx('Szukam wolnego terenu…','Looking for open ground…'));
    try{
      const gate=await findGate(game.city,origin,PX_PER_M);
      if(closed||party.id!==astralParty()?.id)return;
      if(!gate)throw Error();
      if(dist(origin,game.player)>PX_PER_M*2){say(tx('Zatrzymaj się i użyj kamienia ponownie.','Stand still and try again.'));return}
      until=0;queue({op:'open',gate});
    }catch{say(tx('Brak dostępnego miejsca w promieniu 500 m. Spróbuj dalej.','No clear spot within 500 m. Try elsewhere.'))}
  }
  function drop(title:string,detail=''){
    dropTitle=title;dropDetail=detail;
    departure=performance.now()+5000;
    view?.drop(title,detail,5);
  }
  async function award(r:Run,seat:string){
    if(paying||paid===r.id)return;
    const screen=view,id=r.demon??'Gryzel';
    if(!r.squad[seat]?.hits&&!r.squad[seat]?.assisted){paid=r.id;drop(tx('Zadaj obrażenia lub ulecz sojusznika, żeby zdobyć EXP.','Deal damage or heal an ally to earn XP.'));return}
    paying=true;
    screen?.status(tx('Zapisuję wyprawę…','Saving…'));
    try{
      const state=await rewards.settle({deathId:r.id,enemyKey:id+'|1|0|'+r.id},id,'extra',share=>{
        if(closed||r.id!==run?.id||screen!==view)return false;
        const earned=share ? share(GRYZEL_XP) : LEGACY_RIFT_XP;
        allocation={id:r.id,amount:earned};
        session.exp+=extraExp(earned,'wrog',id);
        const kills=session.stats.kills as Record<string,number>;
        freezeLegacy(session.flagi,kills.Gryzel??0);
        kills[id]=(kills[id]??0)+1;
        session.flagi.gryzelFlor=Number(id==='Flor');
        session.flagi.gryzelOby=Number(id==='Oby');
        session.flagi.gryzel=r.at;
        session.flagi.gryzelBiom=r.seed%4;
        session.flagi.gryzelMapa=2;
        return true;
      });
      if(state==='skipped')return;
      if(state!=='unavailable'&&!await saveNow(game.player.hp))throw Error();
      if(closed||r.id!==run?.id||screen!==view)return;
      paid=r.id;
      if(state==='unavailable'){drop(tx('Brak nowej nagrody.','No new reward.'));return}
      if(allocation?.id===r.id)game.astralNotice('+'+allocation.amount+tx(' EXP',' XP'),true);
      const prize=drawPlan(session.flagi,session.stats.kills.Gryzel??0,r.seed,id);
      if(prize===undefined||!screen){drop(tx('Wszystkie schematy poznane','All blueprints known'));return}
      scrollUntil=performance.now()+60000;
      screen.scroll(tx('Podnieś pergamin','Pick up the scroll'));
      removeScroll=parchment(game,screen.death(),async()=>{
        if(paying||!removeScroll||closed||r.id!==run?.id||screen!==view)return;
        paying=true;
        try{
          if(!staged){
            remember(session.flagi,session.stats.kills.Gryzel??0,prize);
            staged=true;
          }
          if(!await saveNow(game.player.hp))throw Error();
          if(closed||r.id!==run?.id||screen!==view)return;
          removeScroll?.();removeScroll=undefined;
          const plan=lastPlan(session.flagi,session.stats.kills.Gryzel,lang)!;
          game.astralNotice(tx('Zapamiętano','Remembered'));
          drop(plan.title+'  '+plan.progress,plan.latest![0]);
        }catch{
          if(!closed&&screen===view)screen.scroll(tx('Ponów podniesienie','Retry pickup'));
        }finally{paying=false}
      });
    }catch{screen?.status(tx('Ponawiam zapis…','Retrying save…'))}
    finally{paying=false}
  }
  function display(t:number){
    if(removeScroll&&!paying&&!staged&&t>=scrollUntil){
      removeScroll();removeScroll=undefined;
      drop(tx('Pergamin zniknął','The scroll faded'));
    }
    const returning=inside&&run?.stage==='win'&&!!departure;
    if(inside&&!returning)return;
    const party=astralParty(),seat=String(party?.members.find(m=>m.self)?.seat);
    const r=run,ask=r?.stage==='ask'&&!!r.squad[seat],gate=r?.stage==='gate';
    if(returning){
      const left=Math.max(0,departure-t);
      view?.drop(dropTitle,dropDetail,Math.ceil(left/1000));
      if(left<=2400)drawGate(t,game.player,2400-left,true);
      if(!left&&!leaving){leaving=true;queue({op:'leave'})}
      return;
    }
    if(!party||!r||!gate)marker?.setVisible(false);
    if(!party||!r||(!ask&&!gate)){
      if(view||t>=until)hud.hidden=true;
      else panel.notice(notice);
      return;
    }
    if(ask){
      panel.ask(r,seat,r.end-r.now-t+stamp);
    }else{
      const p=game.city.fromLatLon(r.gate.lat,r.gate.lon),player=game.player;
      const d=dist(p,player)/PX_PER_M,q=game.kameraTerenu?.quarter??0;
      // Distant portals can be several screens away. Start the tear when
      // this player can actually see it, once for each rift.
      const bounds=game.cameras.main.worldView;
      const visible=p.x>bounds.x+16&&p.x<bounds.right-16&&p.y>bounds.y+41&&p.y<bounds.bottom-6;
      if(!appeared&&ready()&&(visible||d<=14))appeared=t;
      panel.gate(p.x-player.x,p.y-player.y,d,q,party.members[0].self,d<=14&&ready()&&appeared>0&&t-appeared>=TEAR_MS);
      if(appeared&&ready())drawGate(t,p,t-appeared,false);
      else marker?.setVisible(false);
    }
  }
  function drawGate(t:number,p:{x:number;y:number},age:number,exit:boolean){
    const key='gryzel-portal';
    const img=(game.textures.exists(key)?game.textures.get(key):game.textures.createCanvas(key,PORTAL_W,PORTAL_H)) as Phaser.Textures.CanvasTexture;
    if(!marker)marker=game.add.image(p.x,p.y,key).setOrigin(.5,38/PORTAL_H);
    const cover=exit&&age>TEAR_MS;
    const scale=exit?1+Math.min(1,Math.max(0,(age-TEAR_MS)/750))*.55:1;
    marker.setDisplaySize(30*scale,42*scale).setDepth(exit?(cover?999900:p.y-2):p.y+1)
      .setPosition(p.x,p.y+(exit?5:0)).setVisible(true);
    if(t-tick>65){tick=t;portal(img.context,t,age);img.refresh()}
  }
  async function poll(){
    if(closed||document.hidden)return;
    const party=astralParty(),now=performance.now();
    const stone=document.getElementById('challenge-stone');
    if(stone)stone.hidden=inside||!party?.members[0].self||party.members.length<2;
    if(room!==(party?.id??'')||token!==session.token){
      stop();room=party?.id??'';token=session.token;run=null;next=0;cmd=undefined;
    }
    if(inside&&!party){game.gryzelExit();return}
    display(now);
    if(flight||!party||now<next||(!run&&party.members.length<2))return;
    const seat=String(party.members.find(m=>m.self)?.seat),before=token;
    const action:Record<string,unknown>=cmd?{...cmd,leech:cmd.op==='leave'?view?.report():undefined}:{id:run?.id,...(view?view.command():{op:'read'})};
    cmd=undefined;flight=true;
    try{
      const r=await rpc<Run|null>('party_d07',{p_token:before,p_realm:TEST?'test':'prod',p_room:room,p_cmd:action},false,undefined,AbortSignal.timeout(4500));
      if(closed||before!==session.token||party.id!==astralParty()?.id)return;
      if(r?.id!==run?.id)stop();
      run=r;stamp=performance.now();
      if(inside)astral.stage=r?.stage;
      if(!r&&action.op==='open')say(tx('Nie udało się otworzyć szczeliny. Spróbuj jeszcze raz.','Could not open rift. Try again.'));
      if(r&&['run','win','lost'].includes(r.stage)&&r.squad[seat]){
        if(!inside){
          if(ready()){closeCharacter();game.gryzelEnter(r.seed,r.squad[seat])}
          return;
        }
        if(!view)view=battle(game,r,seat,hud,retreat);
        view.update(r);
        if(r.stage==='win')void award(r,seat);
        if(r.stage==='lost')view.status(tx('Wróć i użyj kamienia ponownie.','Return and try the stone again.'));
      }else if(inside){stop();game.gryzelExit()}
      next=cmd?0:now+(view&&r?.stage==='run'?200:r?550:1800);
    }catch{
      if(action.op==='no'||action.op==='leave')cmd=action;
      next=now+1200;say(tx('Brak połączenia ze szczeliną.','Rift connection lost.'));
    }finally{flight=false}
  }
  const timer=setInterval(poll,100);
  window.addEventListener('challenge-stone',open);
  game.events.once('shutdown',()=>{
    closed=true;stop();clearInterval(timer);window.removeEventListener('challenge-stone',open);
    game.events.off('astral-retreat',retreat);hud.remove();
  });
}
