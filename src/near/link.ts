import {rpc} from '../api'

export type Identity='Gniewko'|'Mira'
type Reply={ticket?:string;invite?:string;waiting?:boolean;slow?:boolean;seq:number;data:string;sent:number;ack:number;remaining:number;bytes:number}
export function exchange(op:string,ticket:string,seq=0,ack=0,data='',bearer?:string){
  return rpc<Reply|null>('near37_exchange',{p_op:op,p_ticket:ticket,p_seq:seq,p_ack:ack,p_data:data},false,bearer,AbortSignal.timeout(9000))
}
export const iceServers=[{urls:'stun:stun.cloudflare.com:3478'}]
const enc=new TextEncoder(),dec=new TextDecoder()
export const base64=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
export const binary=(s:string)=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),v=>v.charCodeAt(0))
type Frame=Record<string,unknown>
type Packet={ice?:RTCIceCandidateInit;sdp?:RTCSessionDescriptionInit;msg?:Frame;ping?:number;pong?:number}
type Channel={id:Identity;ticket:string;key:CryptoKey;expires:number}
export let active:Channel|undefined
export async function activate(id:Identity,ticket:string,secret:string){
  const key=await crypto.subtle.importKey('raw',binary(secret),'AES-GCM',false,['encrypt','decrypt'])
  active={id,ticket,key,expires:Date.now()+3600000}
}
// One encrypted, acknowledged mailbox in each direction during negotiation or
// network failure. The ordered data channel takes over once the mailboxes drain.
export function pairLink(room:Channel,onFrame:(m:Frame)=>void,stop:(reason:string)=>void,disconnect:()=>void){
  const host=room.id==='Gniewko', out:Packet[]=[],candidates:RTCIceCandidateInit[]=[]
  let pc:RTCPeerConnection|undefined,dc:RTCDataChannel|undefined
  let ended=false,until=0,heard=Date.now()+30000,waiting=false,lastPing=0,lastSync=0
  let seq=0,ack=0,relay='',due=0,failed=0
  const stats={id:room.id,transport:'HTTPS',sent:0,received:0,ping:0,voice:false,distance:null as number|null,pause:()=>{
    until=Date.now()+10000;lost()
  }}
  function close(){
    if(ended)return
    ended=true;clearTimeout(due);clearInterval(watch);dc?.close();pc?.close()
    window.removeEventListener('pagehide',leave)
  }
  function leave(){
    close()
    void rpc('near37_exchange',{p_op:'stop',p_ticket:room.ticket,p_seq:0,p_ack:0,p_data:''},true).catch(()=>{})
  }
  function finish(msg:string){close();stop(msg)}
  function lost(){
    if(waiting)return
    waiting=true;disconnect()
    out.length=0
    dc?.close();pc?.close();pc=undefined;dc=undefined
    stats.transport='Wznawianie…'
  }
  function drain(){
    if(dc?.readyState!=='open'||relay||out.some(p=>p.ice||p.sdp))return
    while(out.length&&dc.bufferedAmount<65536){
      const raw=JSON.stringify(out[0])
      try{dc.send(raw);stats.sent+=enc.encode(raw).length;out.shift()}catch{dc.close();break}
    }
  }
  function post(p:Packet){
    if(ended||Date.now()<until)return
    if(dc?.readyState==='open'&&!relay&&!out.length&&dc.bufferedAmount<65536&&!p.sdp&&!p.ice){
      const raw=JSON.stringify(p)
      try{dc.send(raw);stats.sent+=enc.encode(raw).length;return}catch{dc.close()}
    }
    if(out.length>=120)return finish('Zbyt wolne połączenie. Uruchom test ponownie.')
    if(p.msg?.type==='pose'){
      const prev=out.findIndex(x=>x.msg?.type==='pose')
      if(prev>=0)out.splice(prev,1)
    }
    out.push(p)
  }
  async function accept(p:Packet){
    if(ended||Date.now()<until)return
    heard=Date.now();waiting=false
    if(p.ping)post({pong:p.ping})
    if(p.pong)stats.ping=Math.max(0,Date.now()-p.pong)
    if(p.msg){onFrame(p.msg);return}
    const peer=pc
    if(!peer)return
    try{
      if(p.ice){
        if(!peer.remoteDescription)candidates.push(p.ice)
        else await peer.addIceCandidate(p.ice)
      }
      if(p.sdp){
        await peer.setRemoteDescription(p.sdp)
        for(const c of candidates.splice(0))await peer.addIceCandidate(c)
        if(p.sdp.type==='offer'){
          await peer.setLocalDescription(await peer.createAnswer())
          post({sdp:peer.localDescription!.toJSON()})
        }
      }
    }catch{ /* Data can still travel via the authenticated mailbox. */ }
  }
  function bind(channel:RTCDataChannel){
    dc=channel
    channel.onmessage=e=>{
      if(typeof e.data!=='string'||e.data.length>65536)return
      stats.received+=enc.encode(e.data).length
      try{void accept(JSON.parse(e.data))}catch{channel.close()}
    }
  }
  const check=async()=>{
    if(ended)return
    try{
      if(Date.now()<until)return
      const direct=dc?.readyState==='open'&&Date.now()-room.expires+3600000>45000
      drain()
      if(direct&&!out.length&&!relay&&Date.now()-lastSync<10000)return
      if(!relay&&out.length){
        const batch:Packet[]=[]
        let size=0
        while(out.length){
          const n=enc.encode(JSON.stringify(out[0])).length+1
          if(n>35000)return finish('Zbyt duża wiadomość testowa.')
          if(size+n>35000)break
          size+=n;batch.push(out.shift()!)
        }
        const iv=crypto.getRandomValues(new Uint8Array(12))
        const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},room.key,enc.encode(JSON.stringify(batch)))
        relay=base64(iv)+'.'+base64(new Uint8Array(body));seq++
      }
      lastSync=Date.now()
      const a=await exchange('sync',room.ticket,seq,ack,relay)
      if(ended)return
      if(!a)return finish('Sesja zakończona lub wyczerpano limit próby.')
      if(a.slow||a.waiting)return
      failed=0
      if(a.ack===seq&&relay){stats.sent+=relay.length;relay='';drain()}
      if(a.seq===ack+1&&a.data){
        const [iv,body]=a.data.split('.')
        const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:binary(iv)},room.key,binary(body))
        const messages:Packet[]=JSON.parse(dec.decode(raw))
        stats.received+=a.data.length
        ack=a.seq
        for(const m of messages)await accept(m)
      }
    }catch{
      failed++
      if(failed>8)return finish('Nie udało się odzyskać połączenia.')
    }finally{
      if(!ended)due=window.setTimeout(check,failed?Math.min(3000,failed*600):220)
    }
  }
  const watch=window.setInterval(()=>{
    if(ended)return
    const t=Date.now()
    if(t>=room.expires)return finish('Minęła godzina. Rozpocznij nową próbę.')
    if(t-heard>5500)lost()
    if(t<until)return
    if(!waiting)stats.transport=dc?.readyState==='open'?'WebRTC':'HTTPS'
    if(t-lastPing>1400){lastPing=t;post({ping:t})}
  },250)
  window.addEventListener('pagehide',leave)
  try{
    const peer=pc=new RTCPeerConnection({iceServers})
    peer.onicecandidate=e=>{if(e.candidate)post({ice:e.candidate.toJSON()})}
    if(host){
      bind(peer.createDataChannel('exp37'))
      void peer.createOffer().then(o=>peer.setLocalDescription(o)).then(()=>post({sdp:peer.localDescription!.toJSON()})).catch(()=>{})
    }else peer.ondatachannel=e=>bind(e.channel)
  }catch{ /* Browser disallows peer connections. */ }
  void check()
  return {send:(msg:Frame)=>post({msg}),close,leave,stats}
}
