import type {GameScene} from '../scenes/GameScene'
import type {Action,Nearby,Speech,Snapshot,Point} from './types'
import {active,pairLink} from './link'
import {ended as showEnd} from './pair'
import {diagnostics} from './diagnostics'
import {Meetings} from './meetings'
import {createCombat} from './fight'
import {unpack,motionDecoder} from './wire'
import {voiceMix} from '../music'
import {NearUI} from './ui'
import {NearAudio} from './audio'
import {configureCombat,receiveCombat,clearCombat} from './combat'
import {gestureNear,nearLabel,receivePoses,localPose,safeOutfit} from '../party/world'
import {gear} from '../inventory'
import {session} from '../quests'
import {poziomPostaci} from '../content/historia'
import {strojPostaci} from '../chibi/LudzikChibi'
import {PX_PER_M} from '../map/CityMap'
import {OSTROSC} from '../screen'
import {tx} from '../i18n'

// This opt-in, two-device room has no access to persistent game rewards.
export function connect(game:GameScene,signal:AbortSignal){
  const room=active
  if(!room||signal.aborted||session.token!=='pilot:'+room.id)return
  const id=room.id, decode=motionDecoder()
  const host=id==='Gniewko'
  const meetings=host?new Meetings({combat:createCombat()}):undefined
  const life=new AbortController()
  let timer=0,ended=false,look='',next=0,serial=0,previous='',sentAt=0
  const local=meetings?.open({id},m=>queueMicrotask(()=>receive(m)))
  const remote=meetings?.open({id:'Mira'},m=>link.send(m))
  function reset(){
    audio.update([]);voiceMix(false)
    if(meetings&&remote){
      meetings.handle(remote,{type:'pose',pose:null})
      meetings.handle(remote,{type:'leave',kind:'voice'})
      remote.seen.clear()
    }else{
      peers.clear();seats.clear();speaking.clear();receivePoses([],[],0,true)
      look='';next=0;send({type:'leave',kind:'voice'})
    }
  }
  const link=pairLink(room,m=>{
    if(ended)return
    if(meetings&&remote)meetings.handle(remote,m)
    else receive(m)
  },reason=>{finish();showEnd(reason)},reset)
  let anchor:{x:number;y:number}|undefined, lastSpawn=0
  async function move(d:number){
    const base=anchor
    if(!base||!game.scene.isActive()||game.city.loch||game.player.level!==0)return false
    const radius=(d===200||d===300?d-1:d)*PX_PER_M
    await game.city.ensure(base.x,base.y,radius+120)
    if(ended||!game.scene.isActive())return false
    for(let i=0;i<96;i++){
      const a=i*Math.PI/48,x=base.x+radius*Math.cos(a),y=base.y+radius*Math.sin(a)
      if(!game.city.isFree(x,y+5,5,5))continue
      game.player.setPosition(x,y);pose();return true
    }
    throw Error('No safe tile')
  }
  function spawn(){
    if(!host||!game.scene.isActive()||Date.now()-lastSpawn<20000||game.player.level!==0||
        link.stats.distance===null||link.stats.distance>75)return false
    const p=game.city.freeNear(game.player.x+9*PX_PER_M,game.player.y)
    const e=game.spawnEnemy(p.x,p.y,undefined,'wielki_glut',true)
    e.grupaUliczna=true;e.setData('worldSlot',['pilot',crypto.randomUUID()])
    lastSpawn=Date.now();return true
  }
  diagnostics(game,life.signal,()=>({...link.stats,move,spawn}))
  const send=(msg:unknown)=>{
    if(ended)return
    if(meetings&&local)meetings.handle(local,msg)
    else link.send(msg as Record<string,unknown>)
  }
  const peers=new Map<string,Nearby>(),seats=new Map<string,number>()
  const speaking=new Map<string,Speech & {end:number}>()
  function point(uid:string):Point|null{
    if(uid===id){
      const p=game.partyHeroAnchor()
      return p&&{x:p.x,y:p.y-p.height*.5}
    }
    const label=nearLabel(seats.get(uid)??-1)
    if(!label||!game.scene.isActive())return null
    const cam=game.cameras.main
    return game.kameraTerenu?.worldToScreen(label.x,label.y)??{
      x:(label.x-cam.worldView.x)*cam.zoomX/OSTROSC,y:(label.y-cam.worldView.y)*cam.zoomY/OSTROSC}
  }
  const action=(a:Action)=>{
    if(a.type==='mutePeer')audio.mutePeer(a.to,a.value)
    if(a.type==='mute')audio.mute(a.value)
    if((a.type==='leave'&&a.kind==='voice')||(a.type==='voice'&&!a.value)||a.type==='block')audio.update([])
    send(a)
  }
  const ui=new NearUI(action,point,()=>audio.unlock())
  ui.onFeedback=()=>game.game.events.emit('near-feedback')
  const audio=new NearAudio(id,(to,data)=>send({type:'signal',to,data}),s=>ui.notify(s),(from,on)=>ui.talking(from,on),undefined,sample=>send({type:'audioStats',sample}))
  audio.bindMap(game.city,game.player)
  function pose(){
    if(ended)return
    if(performance.now()>=next){
      const body=JSON.stringify({name:session.name,level:poziomPostaci(session.exp),outfit:safeOutfit(strojPostaci(session.look,session.name,gear.equip))})
      if(look!==body){look=body;send({type:'look',...JSON.parse(body)})}
      next=performance.now()+2000
    }
    const p=game.city.loch?null:localPose()
    const packet=p&&{...p,activity:game.pojazd?'bike':document.getElementById('shop')?'shop':document.querySelector('.k-valve')?'bag':undefined}
    const key=JSON.stringify(packet),now=performance.now()
    const gap=key===previous?1500:p?.attack||p?.attacks?120:game.pojazd?190:p?.walking?235:0
    if(now-sentAt<gap&&previous&&!!p===(previous!=='null'))return
    sentAt=now;previous=key;send({type:'pose',pose:packet})
  }
  function apply(m:Snapshot & {gone:string[],quality:'normal'|'low'|'off'}){
    const now=performance.now()
    for(const k of m.gone){peers.delete(k);seats.delete(k);speaking.delete(k)}
    for(const packet of m.peers){
      const q=unpack(decode(packet),peers)
      if(!seats.has(q.id))seats.set(q.id,++serial)
      peers.set(q.id,q)
    }
    const all=[...peers.values()].sort((a,b)=>a.distance-b.distance)
    const actors=all.map(p=>({...p,seat:seats.get(p.id)!,self:false}))
    if(!game.city.loch)receivePoses(actors.map(({seat,pose})=>({seat,pose,ageMs:0})),[...actors,{...m.self,seat:0,self:true}],0,true)
    ui.update({...m,peers:all})
    if(all[0])anchor=game.city.fromLatLon(all[0].pose.lat,all[0].pose.lon)
    link.stats.distance=all[0]?.distance??null
    link.stats.voice=all.some(p=>p.voice)
    voiceMix(link.stats.voice)
    audio.update(all.map(p=>{
      const s=speaking.get(p.id),talking=!!s&&s.end>now
      const a=point(p.id),w=game.cameras.main.width/OSTROSC
      const pos=game.city.fromLatLon(p.pose.lat,p.pose.lon)
      const ground=p.pose.walking&&p.distance<60&&game.city.roadWithin(pos.x,pos.y,3)?'stone' as const:'soft' as const
      return {id:p.id,distance:p.distance,voice:p.voice,walking:p.pose.walking,ground,position:{x:pos.x,y:pos.y,level:p.pose.level},pan:a?Math.max(-1,Math.min(1,2*a.x/w-1)):0,
        speaking:talking,attacking:!!p.pose.attack,activity:talking&&s.mode==='emote'?
          ({'0':'wave','1':'laugh','8':'help'} as const)[s.text as '0'|'1'|'8']:
          (p.pose as {activity?:'bike'|'bag'|'shop'}).activity}
    }),m.quality)
  }
  function receive(m:any){
    if(ended)return
    switch(m.type){
      case 'state':apply(m);break
      case 'combat':receiveCombat(m);break
      case 'signal':audio.signal(m.from,m.data);break
      case 'speech':if(m.mode==='emote')gestureNear(m.id===id?0:seats.get(m.id),Number(m.text));speaking.set(m.id,{...m,end:performance.now()+1200});ui.speech(m);break
      case 'notice':ui.notify(tx(m.pl,m.en));break
    }
  }
  const unlock=()=>audio.unlock()
  const tick=window.setInterval(()=>meetings?.tick(),240)
  const finish=()=>{
    if(ended)return
    ended=true
    life.abort();link.close();clearInterval(tick)
    if(local)meetings?.close(local)
    if(remote)meetings?.close(remote)
    clearInterval(timer);clearCombat();voiceMix(false);receivePoses([],[],0,true);ui.close();audio.close()
    window.removeEventListener('pointerdown',unlock,true)
    document.removeEventListener('visibilitychange',pose)
    window.removeEventListener('pagehide',finish)
    signal.removeEventListener('abort',finish)

  }
  window.addEventListener('pointerdown',unlock,true)
  document.addEventListener('visibilitychange',pose)
  window.addEventListener('pagehide',finish)
  signal.addEventListener('abort',finish,{once:true})
  configureCombat(id,send);pose();timer=window.setInterval(pose,60)
}
