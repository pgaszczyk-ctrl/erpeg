import {pathSound,clearPath,PathFilter,type Ear,type AcousticMap} from './audio-map'
import {RelayLink,type RelayRPC,type AudioSample} from './audio-relay'
import {tx} from '../i18n'
import {NearAmbience, type SoundPeer} from './audio-ambient'

export type Quality='normal'|'low'|'off'
export const voiceGain=(d:number)=>Number.isFinite(d)&&d>=0&&d<=500?(d<=300?1:.7):0
type Link={
  pc:RTCPeerConnection; mine:string; theirs?:string; started:number; lastReady:number
  volume:number; gain:GainNode; meter:AnalyserNode; stream?:MediaStreamAudioSourceNode
  sender?:RTCRtpSender; talking:boolean; pending:boolean; configured?:Quality
  sink?:HTMLAudioElement;filter:PathFilter;relay?:RelayLink
  counters?:{bytes:number,lost:number,received:number};disconnectAt?:number
}
const freshId=()=>crypto.getRandomValues(new Uint32Array(2)).join('-')
const isDescription=(s:string)=>s.length<15000 && (s.match(/^m=/gm)||[]).length===1 && /^m=audio /m.test(s)

// Paired test devices. Exchange signaling only for a consented, proximate pair.
// STUN for direct negotiation, without a paid TURN service or recording.
export class NearAudio {
  private id:string
  private send:(to:string,data:unknown)=>void
  private notify:(message:string)=>void
  private onTalking?:(id:string,talking:boolean)=>void
  private ctx?:AudioContext
  private ambience?:NearAmbience
  private links=new Map<string,Link>()
  private quiet=new Set<string>()
  private mic?:MediaStreamTrack
  private micMeter?:AnalyserNode
  private micSource?:MediaStreamAudioSourceNode
  private speaking=false
  private pendingMic=false
  private denied=false
  private muted=false
  private closed=false
  private unlocked=false
  private generation=0
  private expiry?:number
  private quality:Quality='normal'
  private samples=new Uint8Array(512)
  private map?:AcousticMap
  private ear?:Ear
  private relay?:RelayRPC
  private lastState=-Infinity
  private report?:(s:AudioSample)=>void
  private nextReport=0
  private reporting=false
  private reconnects=0
  bindMap(map:AcousticMap,ear:Ear){this.map=map;this.ear=ear}

  constructor(selfId:string,send:(to:string,data:unknown)=>void,notify:(message:string)=>void,onTalking?:(id:string,talking:boolean)=>void,relay?:RelayRPC,report?:(s:AudioSample)=>void){
    this.id=selfId; this.send=send; this.notify=notify; this.onTalking=onTalking
    this.relay=relay;this.report=report
    document.addEventListener('visibilitychange',this.hidden)
    navigator.mediaDevices?.addEventListener?.('devicechange',this.deviceChange)
    window.addEventListener('offline',this.reset)
    document.addEventListener('freeze',this.reset)
    window.addEventListener('pagehide',this.reset)
  }
  private hidden=()=>{if(document.hidden)this.reset()}
  private deviceChange=()=>{
    this.nextReport=0
    const mic=this.mic
    if(!mic)return
    const id=mic.getSettings()?.deviceId
    // Never switch to a different physical microphone without an explicit action.
    void navigator.mediaDevices.enumerateDevices().then(devices=>{
      if(this.mic!==mic)return
      if(mic.readyState==='ended'||!id||!devices.some(d=>d.kind==='audioinput'&&d.deviceId===id))this.deviceLost()
    }).catch(()=>{if(this.mic===mic)this.deviceLost()})
  }
  private deviceLost(){
    this.stopMic();this.denied=true
    for(const link of this.links.values())void link.sender?.replaceTrack(null).catch(()=>{})
    this.notify(tx('Mikrofon odłączony. Wycisz i włącz ponownie, aby zmienić urządzenie.','Microphone disconnected. Mute and unmute to select a new device.'))
  }
  private current(){return this.unlocked&&!document.hidden&&!this.closed&&performance.now()-this.lastState<4000}
  // Native gesture unlocks playback only. getUserMedia is gated on an accepted pair below.
  unlock(){
    if(this.closed||document.hidden)return
    try{
      this.ctx??=new AudioContext()
      this.ambience??=new NearAmbience(this.ctx)
      if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{})
      this.unlocked=true
    }catch{this.unlocked=false}
  }
  private reset=()=>{
    this.unlocked=false;this.lastState=-Infinity
    window.clearTimeout(this.expiry)
    this.ambience?.silence()
    for(const id of this.links.keys())this.drop(id)
    this.stopMic()
  }
  close(){
    if(this.closed)return
    this.closed=true
    this.reset()
    this.ambience?.close()
    document.removeEventListener('visibilitychange',this.hidden)
    navigator.mediaDevices?.removeEventListener?.('devicechange',this.deviceChange)
    window.removeEventListener('offline',this.reset)
    document.removeEventListener('freeze',this.reset)
    window.removeEventListener('pagehide',this.reset)
    void this.ctx?.close().catch(()=>{})
  }
  private stopMic(){
    this.generation++
    this.mic?.stop()
    this.mic=undefined
    this.micSource?.disconnect();this.micSource=undefined;this.micMeter=undefined
    this.pendingMic=false;this.denied=false
    if(this.speaking){this.speaking=false;this.onTalking?.(this.id,false)}
  }
  private capture(){
    if(!this.current()||!this.ctx||this.mic||this.pendingMic||this.denied||this.muted||!this.links.size)return
    if(!navigator.mediaDevices?.getUserMedia){
      this.denied=true;this.notify(tx('Mikrofon wymaga bezpiecznego połączenia.','The microphone needs a secure connection.'));return
    }
    const token=++this.generation
    this.pendingMic=true
    void navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})
    .then(stream=>{
      if(token!==this.generation||!this.ctx||!this.current()||this.muted||!this.links.size){
        stream.getTracks().forEach(t=>t.stop());return
      }
      this.mic=stream.getAudioTracks()[0]
      this.mic.onended=()=>{
        if(this.generation!==token)return
        this.deviceLost()
      }
      this.micMeter=this.ctx.createAnalyser()
      this.micMeter.fftSize=512
      this.micSource=this.ctx.createMediaStreamSource(stream)
      this.micSource.connect(this.micMeter)
      for(const link of this.links.values())this.attach(link)
    }).catch(()=>{
      if(token!==this.generation)return
      this.stopMic();this.denied=true
      this.notify(tx('Mikrofon niedostępny. Możesz słuchać.','Microphone unavailable. You can listen.'))
    }).finally(()=>{if(token===this.generation)this.pendingMic=false})
  }
  mute(muted:boolean){
    this.muted=muted
    if(muted){
      this.stopMic()
      for(const link of this.links.values())void link.sender?.replaceTrack(null).catch(()=>{})
    }else this.capture()
  }
  mutePeer(id:string,muted:boolean){
    if(muted)this.quiet.add(id);else this.quiet.delete(id)
    const link=this.links.get(id)
    if(link)link.gain.gain.value=muted?0:link.volume
  }
  private attach(link:Link){
    const sender=link.sender
    if(!sender)return
    if(this.mic&&sender.track!==this.mic)void sender.replaceTrack(this.mic).catch(()=>{})
    if(link.configured===this.quality||link.pc.signalingState!=='stable')return
    const params=sender.getParameters()
    if(!params.encodings?.length)return
    params.encodings[0].maxBitrate=this.quality==='low'?14000:32000
    link.configured=this.quality
    void sender.setParameters(params).catch(()=>{link.configured=undefined})
  }
  private drop(id:string){
    const link=this.links.get(id)
    if(!link)return
    this.links.delete(id)
    link.gain.gain.value=0
    link.stream?.disconnect();link.meter.disconnect();link.gain.disconnect()
    if(link.sink)link.sink.srcObject=null
    link.filter.close();link.relay?.close()
    link.pc.ontrack=null;link.pc.close()
    if(link.talking)this.onTalking?.(id,false)
  }
  private create(id:string, volume:number){
    const c=this.ctx!
    const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'})
    const gain=c.createGain(),meter=c.createAnalyser()
    gain.gain.value=this.quiet.has(id)?0:volume
    meter.fftSize=512
    const filter=new PathFilter(c,gain,meter)
    meter.connect(c.destination)
    const link:Link={pc,filter,gain,meter,volume,talking:false,pending:false,mine:freshId(),started:performance.now(),lastReady:-Infinity}
    this.links.set(id,link)
    if(this.relay)link.relay=new RelayLink(id,pc,this.relay,()=>{
      if(this.links.get(id)===link){this.drop(id);this.reconnects++}
    })
    pc.ontrack=event=>{
      if(this.links.get(id)!==link||event.track.kind!=='audio')return
      const stream=new MediaStream([event.track])
      // A detached, muted element keeps remote WebRTC delivery active for Chromium Web Audio.
      const sink=link.sink??=document.createElement('audio')
      sink.muted=true;sink.autoplay=true;sink.srcObject=stream
      void sink.play().catch(()=>{})
      link.stream?.disconnect()
      link.stream=c.createMediaStreamSource(stream)
      link.stream.connect(gain)
    }
    return link
  }
  private audible(meter:AnalyserNode){
    meter.getByteTimeDomainData(this.samples)
    return this.samples.some(v=>Math.abs(v-128)>5)
  }
  // The host calls update only on fresh server packets. A dead socket cannot leave a
  // direct media channel or the physical microphone active indefinitely.
  update(peers:SoundPeer[], quality:Quality='normal'){
    if(this.closed||!this.ctx||!this.unlocked||document.hidden)return
    if(this.lastState!==-Infinity&&!this.current()){this.reset();return}
    this.lastState=performance.now()
    window.clearTimeout(this.expiry)
    this.expiry=window.setTimeout(this.reset,4000)
    this.quality=quality
    const allowed=new Map<string,number>()
    if(quality!=='off'&&typeof RTCPeerConnection!=='undefined'){
      for(const p of peers)if(p.voice===true && p.id!==this.id && voiceGain(p.distance) && allowed.size<5)allowed.set(p.id,voiceGain(p.distance))
    }
    const now=performance.now()
    if(this.map&&this.ear){
      // Three individual cues plus up to five conversation peers. Bound map
      // queries even in a crowded market. The shared noise uses the nearest paths.
      let cues=0
      peers=peers.map(p=>{
        if(!p.position || (!allowed.has(p.id)&&(p.distance>170||cues++>=3)))return p
        return {...p,path:pathSound(this.map!,this.ear!,p.position,p.distance)}
      })
    }
    for(const [id,link] of this.links){
      if(!allowed.has(id)){this.drop(id);continue}
      const state=link.pc.connectionState
      if(state==='disconnected')link.disconnectAt??=now
      else link.disconnectAt=undefined
      if(state==='failed'||state==='closed'||(link.disconnectAt!==undefined&&now-link.disconnectAt>2400)||
          (state==='connecting'||state==='new'&&!link.relay)&&now-link.started>14000){
        this.drop(id);this.reconnects++
      }
    }
    for(const [id,volume] of allowed){
      const link=this.links.get(id)??this.create(id,volume)
      const source=peers.find(p=>p.id===id)
      link.filter.update(source?.path??clearPath,source?.pan??0)
      link.volume=volume
      link.gain.gain.value=this.quiet.has(id)?0:volume
      const talking=this.audible(link.meter)
      if(talking!==link.talking){link.talking=talking;this.onTalking?.(id,talking)}
      this.attach(link)
      if(link.relay){
        link.relay.start(this.mic,sender=>{
          if(this.links.get(id)!==link)return
          link.sender=sender;link.configured=undefined
          this.attach(link)
        })
      }else if(!link.theirs && now-link.lastReady>1000){
        link.lastReady=now
        this.send(id,{kind:'ready',id:link.mine})
      }
    }
    if(this.report&&this.links.size&&!this.reporting&&now>=this.nextReport){
      this.nextReport=now+1000
      void this.measure()
    }
    if(this.links.size)this.capture()
    else if(this.mic||this.pendingMic||this.denied)this.stopMic()
    const talking=!!this.micMeter&&this.audible(this.micMeter)
    if(talking!==this.speaking){this.speaking=talking;this.onTalking?.(this.id,talking)}
    if(new URLSearchParams(location.search).get('dzwieki')!=='0'){
      this.ambience?.update(peers.filter(p=>!this.quiet.has(p.id)),this.links.size>0)
    }
  }
  private async measure(){
    this.reporting=true
    const s:AudioSample={bytes:0,received:0,lost:0,rtt:0,jitter:0,links:0,reconnects:this.reconnects}
    try{
      await Promise.all([...this.links].map(async([id,link])=>{
        const reports=await link.pc.getStats()
        if(this.links.get(id)!==link)return
        s.links++
        const counters={bytes:0,received:0,lost:0}
        reports.forEach(stat=>{
          if(stat.type==='candidate-pair'&&stat.nominated)s.rtt=Math.max(s.rtt,Math.round((stat.currentRoundTripTime||0)*1000))
          if(stat.type!=='inbound-rtp')return
          s.jitter=Math.max(s.jitter,Math.round((stat.jitter||0)*1000))
          counters.bytes+=(stat.bytesReceived||0)+(stat.headerBytesReceived||0)
          counters.received+=stat.packetsReceived||0
          counters.lost+=Math.max(0,stat.packetsLost||0)
        })
        for(const k of ['bytes','received','lost'] as const)s[k]+=Math.max(0,counters[k]-(link.counters?.[k]??0))
        link.counters=counters
      }))
      if(this.current()&&s.links)this.report?.(s)
    }catch{ /* an in-flight connection may already have closed */ }
    finally{this.reporting=false}
  }
  signal(from:string,data:unknown){
    if(this.relay||!this.current())return
    if(!data||typeof data!=='object'||!this.links.has(from)||document.hidden)return
    const packet=data as Record<string,unknown>
    if(typeof packet.id!=='string'||!/^\d{1,10}-\d{1,10}$/.test(packet.id))return
    let link=this.links.get(from)!
    const initiator=this.id<from
    if(packet.kind==='ready'){
      if(packet.id===link.theirs)return
      if(link.theirs){
        this.drop(from);link=this.create(from,link.volume)
      }
      link.theirs=packet.id
      this.send(from,{kind:'ready',id:link.mine})
      if(!initiator)return
    }else{
      if(packet.to!==link.mine || packet.id!==link.theirs || typeof packet.sdp!=='string'||!isDescription(packet.sdp))return
      if(initiator?(packet.kind!=='answer'||link.pc.signalingState!=='have-local-offer'):
        (packet.kind!=='offer'||link.pc.remoteDescription))return
    }
    if(link.pending)return
    link.pending=true
    void this.negotiate(from,link,packet).catch(()=>{
      if(this.links.get(from)===link){this.drop(from);this.notify(tx('Nie udało się połączyć głosu.','Voice connection failed.'))}
    }).finally(()=>{link.pending=false})
  }
  private async negotiate(from:string,link:Link,p:Record<string,unknown>){
    const pc=link.pc
    if(p.kind==='ready'){
      link.sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender
      await pc.setLocalDescription(await pc.createOffer())
    }else{
      await pc.setRemoteDescription({type:p.kind==='answer'?'answer':'offer',sdp:String(p.sdp)})
      if(p.kind==='answer'){this.attach(link);return}
      const first=pc.getTransceivers()[0]
      first.direction='sendrecv'
      link.sender=first.sender
      await pc.setLocalDescription(await pc.createAnswer())
      this.attach(link)
    }
    // Send a single complete description per direction; no candidate queue or global signaling room.
    if(pc.iceGatheringState!=='complete'){
      await new Promise<void>(resolve=>{
        const finish=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()}
        const timer=window.setTimeout(finish,2300)
        pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')finish()}
      })
    }
    if(this.links.get(from)!==link||!pc.localDescription)return
    const {type,sdp}=pc.localDescription
    this.send(from,{kind:type,id:link.mine,to:link.theirs,sdp})
  }
}
