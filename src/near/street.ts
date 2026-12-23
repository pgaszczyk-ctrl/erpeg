import {odcinek} from '../odcinki'
import type {GameScene} from '../scenes/GameScene'
import type {Action,Nearby,Point,Person,Speech,Snapshot} from './types'
import {gestureNear,nearLabel,receiveStreet,localPose,safeOutfit} from '../party/world'
import {refreshStreetParty,request} from '../party/client'
import {gear} from '../inventory'
import {session} from '../quests'
import {poziomPostaci} from '../content/historia'
import {strojPostaci} from '../chibi/LudzikChibi'
import {OSTROSC} from '../screen'
import {tx} from '../i18n'
import {rpc} from '../api'
import {voiceMix} from '../music'
import {NearUI} from './ui'
import {NearAudio} from './audio'

type Cmd=Action|{type:'signal',to:string,data:unknown}
type Peer=Nearby & {v:string,ageMs:number,partySeat:number|null}
type Reply=Omit<Snapshot,'peers'> & {
  slow?:boolean,limited?:boolean,hero?:boolean,peers:Peer[],notice?:string,partyId:string|null,
  members:string[],contacts:string[],blockedUsers:{id:string,name:string}[],
  speeches:(Speech & {key:string})[],signals:{from:string,data:unknown}[]
}
const setting='exp-street-hidden'
// Keep only a local opt-in. Never store a login code, session token, peer or call.
async function voiceKey(character:string){
  if(!character)return '';
  try{
    const bytes=new TextEncoder().encode('exp-voice-v1:'+character);
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    return 'exp-voice-v1:'+Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
  }catch{return ''}
}
const notices:Record<string,()=>string>={
  sent:()=>tx('Wysłano zaproszenie.','Invitation sent.'),
  joined:()=>tx('Dołączono do drużyny.','Joined the party.'),
  party:()=>tx('Sprawdź skład drużyny i jej lidera.','Check the party roster and leader.'),
  gone:()=>tx('Zaproszenie wygasło lub gracz jest za daleko.','Invitation expired or player too far away.'),
  busy:()=>tx('Ten gracz jest teraz zajęty.','This player is busy.'),
  wait:()=>tx('Odczekaj przed kolejną próbą.','Wait before trying again.'),
  reported:()=>tx('Zapisano zgłoszenie.','Report received.')
}
export function connectStreet(game:GameScene,signal:AbortSignal){
  if(signal.aborted||!session.token)return
  const token=session.token
  const keyPromise=voiceKey(session.idik)
  let key='',optIn=false,restored='',stalePair=false
  let restoring:Cmd|undefined
  function saveReady(value:boolean){
    optIn=value
    if(!key)return
    try{if(value)localStorage.setItem(key,'1');else localStorage.removeItem(key)}catch{}
  }
  let id='',serial=0,hidden=false,closed=false,online=false,busy=false,timer=0,last=0,errors=0
  let look='',checkLook=0,audio:NearAudio|undefined,generation=0
  try{hidden=localStorage.getItem(setting)==='1'}catch{}
  const queue:Cmd[]=[],seats=new Map<string,number>(),seen=new Set<string>()
  const profiles=new Map<string,Peer>(),speaking=new Map<string,number>()
  function point(uid:string):Point|null{
    if(uid===id){
      const p=game.partyHeroAnchor()
      return p&&{x:p.x,y:p.y-p.height*.5}
    }
    const label=nearLabel(seats.get(uid)??0)
    if(!label||!game.scene.isActive())return null
    const cam=game.cameras.main
    return game.kameraTerenu?.worldToScreen(label.x,label.y)??{
      x:(label.x-cam.worldView.x)*cam.zoomX/OSTROSC,y:(label.y-cam.worldView.y)*cam.zoomY/OSTROSC}
  }
  const schedule=(ms:number)=>{
    if(closed)return
    clearTimeout(timer)
    timer=window.setTimeout(poll,Math.max(ms,last+150-performance.now()))
  }
  function send(a:Cmd){
    if(closed||hidden||!online)return
    if(a.type==='voice'){
      // Store an opt-out immediately, even when the network drops on this request.
      if(!a.value)saveReady(false)
      for(let i=queue.length-1;i>=0;i--)if(queue[i].type==='voice')queue.splice(i,1)
    }
    if(a.type==='mutePeer'){audio?.mutePeer(a.to,a.value);return}
    if(a.type==='mute')audio?.mute(a.value)
    if(a.type==='leave'&&a.kind==='party'){
      void request({op:'leave'}).catch(()=>ui.notify(notices.party()))
      return
    }
    if(a.type==='block'||a.type==='leave'||(a.type==='voice'&&!a.value))audio?.update([])
    if(queue.length<18)queue.push(a)
    if(!busy)schedule(0)
  }
  const unlock=()=>audio?.unlock()
  const ui=new NearUI(send,point,unlock,{active:()=>!hidden,toggle:()=>{
    hidden=!hidden
    try{localStorage.setItem(setting,hidden?'1':'0')}catch{}
    if(hidden)withdraw()
    else schedule(0)
    ui.notify(hidden?tx('Spotkania na mapie wyłączone. Drużyna działa osobno.','Nearby players off. Parties work separately.'):tx('Spotkania na mapie włączone.','Nearby players on.'))
  }},token)
  ui.onFeedback=()=>game.game.events.emit('near-feedback')
  function empty(){
    const self:Person={id:'local',name:session.name,level:1,outfit:{},child:true}
    ui.update({self,circle:[],party:[],peers:[],blocked:[],now:Date.now(),voiceEnabled:false,muted:false})
  }
  function reset(){
    audio?.close();audio=undefined;voiceMix(false)
    profiles.clear();seats.clear();speaking.clear();queue.length=0
    receiveStreet([],[]);look='';checkLook=0;id=''
    if(!closed)empty()
  }
  function withdraw(){
    generation++
    if(online){
      online=false
      void rpc('street_sync',{p_token:token,p_pose:null,p_hero:{},p_cmd:null},true).catch(()=>{})
    }
    reset()
  }
  function apply(m:Reply,outfit:Record<string,unknown>,rtt:number,command:Cmd|null){
    // A refresh may land inside the server's 5 s presence window. Never resume a pair.
    if(restored!==m.self.id){
      restored=m.self.id
      stalePair=m.contacts.length>0
      if(stalePair)send({type:'leave',kind:'voice'})
      if(m.friendVoice&&!m.quiet&&optIn!==m.voiceEnabled&&command?.type!=='voice'&&!queue.some(a=>a.type==='voice'))
        send(restoring={type:'voice',value:optIn})
    }
    if(!m.contacts.length)stalePair=false
    if(stalePair){
      m.contacts=[];m.signals=[]
      for(const peer of m.peers)peer.voice=false
    }
    if(command?.type==='voice'&&!queue.some(a=>a.type==='voice')&&command.value===m.voiceEnabled){
      if(m.voiceEnabled&&m.friendVoice&&!m.quiet)saveReady(true)
      if(command!==restoring)ui.notify(m.voiceEnabled
        ?tx('Gotowość włączona. Zaproś gracza w zakładce „Obok”.','Ready. Invite a player under Nearby.')
        :tx('Gotowość wyłączona.','Voice invitations off.'))
    }
    if(m.self.id!==id){
      id=m.self.id
      audio?.close()
      audio=new NearAudio(id,(to,data)=>send({type:'signal',to,data}),s=>ui.notify(s),(from,on)=>ui.talking(from,on))
      audio.bindMap(game.city,game.player)
    }
    m.self.outfit=outfit
    const active=new Set(m.peers.map(p=>p.id))
    for(const k of profiles.keys())if(!active.has(k)){profiles.delete(k);seats.delete(k);speaking.delete(k)}
    const all:Peer[]=[]
    for(const p of m.peers){
      const prev=profiles.get(p.id)
      if(!p.name&&p.v!==prev?.v)continue
      const next={...prev,...p}
      profiles.set(p.id,next)
      if(!seats.has(p.id))seats.set(p.id,--serial)
      all.push(next)
    }
    const actors=all.map(p=>({...p,seat:seats.get(p.id)!,self:false}))
    receiveStreet(actors.map(({seat,pose,ageMs})=>({seat,pose,ageMs})),actors,rtt)
    const circle=all.filter(p=>m.contacts.includes(p.id)),party=all.filter(p=>m.members.includes(p.id))
    ui.blockedNames(m.blockedUsers)
    ui.update({...m,peers:all,circle,party,blocked:m.blockedUsers.map(b=>b.id)})
    if(m.notice&&notices[m.notice])ui.notify(notices[m.notice]())
    void refreshStreetParty(m.partyId).catch(()=>{})
    for(const msg of m.speeches){
      if(seen.has(msg.key))continue
      if(seen.size>256)seen.delete(seen.values().next().value!)
      seen.add(msg.key)
      if(msg.mode==='emote')gestureNear(msg.id===id?0:seats.get(msg.id),Number(msg.text))
      speaking.set(msg.id,performance.now()+1200);ui.speech(msg)
    }
    voiceMix(circle.length>0)
    audio?.update(all.map(p=>{
      const pos=game.city.fromLatLon(p.pose.lat,p.pose.lon),anchor=point(p.id)
      return {id:p.id,distance:p.distance,voice:p.voice,walking:p.pose.walking,position:{...pos,level:p.pose.level},
        pan:anchor?Math.max(-1,Math.min(1,2*anchor.x*OSTROSC/game.cameras.main.width-1)):0,
        speaking:(speaking.get(p.id)??0)>performance.now(),attacking:!!p.pose.attack}
    }))
    for(const s of m.signals)audio?.signal(s.from,s.data)
  }
  let hero:{level:number,outfit:Record<string,unknown>}
  async function poll(){
    if(closed||busy||token!==session.token||hidden||document.hidden)return
    const pose=localPose()
    if(!pose){if(online)withdraw();schedule(600);return}
    const attempt=generation
    busy=online=true
    last=performance.now()
    const command=queue.shift()??null
    let delay=1400
    try{
      if(!hero||last>=checkLook){
        hero={level:poziomPostaci(session.exp),outfit:safeOutfit(strojPostaci(session.look,session.name,gear.equip))}
        checkLook=last+2500
      }
      const ver=JSON.stringify(hero)
      const m=await rpc<Reply|null>('street_sync',{p_token:token,p_pose:pose,p_hero:ver===look?{}:hero,
        p_cmd:command,p_known:Object.fromEntries([...profiles].map(([k,p])=>[k,p.v]))},false,undefined,AbortSignal.timeout(4600))
      if(closed||attempt!==generation||session.token!==token)return
      if(!m)throw Error()
      if(m.slow||m.hero){if(command)queue.unshift(command);if(m.hero)look='';delay=200;return}
      if(m.limited){reset();online=false;ui.notify(tx('Limit spotkań na dziś. Gra solo pozostaje dostępna.','Daily nearby limit reached. Solo play stays available.'));delay=300000;return}
      if(!localPose()){withdraw();return}
      look=ver;errors=0
      odcinek('spotkania',()=>apply(m,hero.outfit,performance.now()-last,command))
      const moving=pose.walking||pose.attack||m.peers.some(p=>p.pose.walking||p.pose.attack)
      delay=m.peers.length?(moving?260:m.contacts.length?440:670):pose.walking?900:1800
    }catch{
      if(attempt!==generation||closed)return
      if(++errors>=2)reset()
      if(errors===2)ui.notify(tx('Brak połączenia z graczami. Ponawiam…','Nearby players offline. Retrying…'))
      delay=Math.min(30000,650*2**Math.min(6,errors))
    }finally{
      busy=false
      if(!closed&&!hidden&&!document.hidden)schedule(attempt!==generation||queue.length?0:delay)
    }
  }
  const hide=()=>{clearTimeout(timer);withdraw()}
  const visible=()=>document.hidden?hide():schedule(0)
  window.addEventListener('pointerdown',unlock,{signal,capture:true})
  window.addEventListener('pagehide',hide,{signal})
  window.addEventListener('pageshow',visible,{signal})
  document.addEventListener('visibilitychange',visible,{signal})
  signal.addEventListener('abort',()=>{
    closed=true;clearTimeout(timer);withdraw();ui.close()
  },{once:true})
  if(hidden)empty()
  void keyPromise.then(k=>{
    if(closed||session.token!==token)return
    key=k
    try{optIn=!!key&&localStorage.getItem(key)==='1'}catch{}
    if(!hidden)schedule(0)
  })
}
