// The caller supplies an authenticated channel to the game's authority. A browser
// never receives relay secrets. No channel means direct local WebRTC only.
export type RelayRequest = {op:'publish'|'subscribe'|'answer'|'stop',peer:string,mid?:string,desc?:RTCSessionDescriptionInit}
export type RelayRPC=(msg:RelayRequest)=>Promise<RTCSessionDescriptionInit|null>
export type AudioSample={bytes:number,received:number,lost:number,jitter:number,rtt:number,links:number,reconnects:number}
function singleAudio(desc:RTCSessionDescriptionInit|null,expected:RTCSdpType):RTCSessionDescriptionInit{
  if(!desc?.sdp||desc.type!==expected||desc.sdp.length>=32000||desc.sdp.match(/^m=/gm)?.length!==1||!/^m=audio /m.test(desc.sdp))throw Error('Missing relay audio')
  return desc
}
async function local(pc:RTCPeerConnection,desc:RTCSessionDescriptionInit){
  await pc.setLocalDescription(desc)
  if(pc.iceGatheringState!=='complete'){
    await new Promise<void>(resolve=>{
      const end=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()}
      const timer=window.setTimeout(end,2300)
      pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')end()}
    })
  }
  if(!pc.localDescription||pc.signalingState==='closed')throw Error('Closed')
  return pc.localDescription.toJSON()
}
const pcOptions:RTCConfiguration={bundlePolicy:'max-bundle',iceServers:[]}

// Separate publisher and subscriber permit one-way mute and independent revocation.
export class RelayLink{
  private rpc:RelayRPC
  private id:string
  private rx:RTCPeerConnection
  private tx?:RTCPeerConnection
  private stopped=false
  private waiting=false
  private retry=0
  private fail:()=>void
  constructor(id:string,rx:RTCPeerConnection,rpc:RelayRPC,fail:()=>void){
    this.id=id;this.rx=rx;this.rpc=rpc;this.fail=fail
  }
  start(mic:MediaStreamTrack|undefined,onSender:(s?:RTCRtpSender)=>void){
    if(this.stopped)return
    if(!mic && this.tx){
      this.unpublish();onSender(undefined)
    }
    if(mic&&!this.tx){
      const pc=this.tx=new RTCPeerConnection(pcOptions)
      void this.publish(pc,mic,onSender).catch(()=>{if(!this.stopped&&this.tx===pc)this.fail()})
    }
    if(!this.waiting&&!this.rx.remoteDescription&&performance.now()>=this.retry){
      this.waiting=true
      void this.pull().catch(()=>{if(!this.stopped)this.fail()}).finally(()=>{
        this.waiting=false;this.retry=performance.now()+800
      })
    }
  }
  private async publish(pc:RTCPeerConnection,mic:MediaStreamTrack,onSender:(s?:RTCRtpSender)=>void){
    const tr=pc.addTransceiver('audio',{direction:'sendonly'})
    const desc=await local(pc,await pc.createOffer())
    if(this.tx!==pc||!tr.mid||mic.readyState!=='live')return
    const reply=await this.rpc({op:'publish',peer:this.id,mid:tr.mid,desc})
    if(this.tx!==pc)return
    await pc.setRemoteDescription(singleAudio(reply,'answer'))
    // No outgoing samples until the authority confirms permission.
    if(this.tx===pc && mic.readyState==='live')onSender(tr.sender)
  }
  private async pull(){
    const offer=await this.rpc({op:'subscribe',peer:this.id})
    if(this.stopped||!offer)return
    await this.rx.setRemoteDescription(singleAudio(offer,'offer'))
    const desc=await local(this.rx,await this.rx.createAnswer())
    if(!this.stopped)await this.rpc({op:'answer',peer:this.id,desc})
  }
  private unpublish(){
    if(!this.tx)return
    this.tx.close();this.tx=undefined
    void this.rpc({op:'stop',peer:this.id}).catch(()=>{})
  }
  close(){
    if(this.stopped)return
    this.stopped=true;this.unpublish();this.rx.close()
  }
}
