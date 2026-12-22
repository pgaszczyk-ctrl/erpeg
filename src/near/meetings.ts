// The private pilot host owns just the paired avatars, never a copy of the map.
// Room state lives only until the host leaves. No external storage, audio or billing API.
import type { Person, Invite, Speech } from './types'
import type { Pose } from '../party/world'

type Payload = Record<string, unknown>
type Kind = 'party'|'voice'
type Position = Pose & { scope:'street', v:number[], activity?:string }
type Fight = {handle:(id:string,pos:Position|null,msg:Payload)=>unknown, disconnect?:(id:string)=>void}
type Pending = {id:string,kind:Kind,from:User,to:User,all:User[],votes:Set<User>,expires:number}
type Cache = {version:number,flags:number,pos:Position,from:Position,sent:number}
type User = Person & {
  send:(m:Payload)=>void, pos:Position|null, key:string, stamp:number, version:number,
  party?:Set<User>, voice?:Set<User>, request?:Pending, voiceEnabled:boolean, muted:boolean,
  blocked:Set<string>, seen:Map<string,Cache>, gone:Set<string>, nextInvite:number, nextCall:number,
  nextSpeech:number, nextLook:number, frame:string, lastSent:number
}
type Limits = {until:number,reset:number,no:number,miss:number}
const warsaw=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',
  day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function localMinutes(ms:number){
  const [y,m,d,h,min]=warsaw.format(ms).match(/\d+/g)!.map(Number)
  return Date.UTC(y,m-1,d,h,min)
}
export function resetAt(now:number,nextDay=false){
  const local=localMinutes(now)
  let target=Math.floor(local/86400000)*86400000+(4*60+23)*60000
  if(nextDay || local>=target)target+=86400000
  let utc=target
  for(let i=0;i<3;i++)utc+=target-localMinutes(utc)
  return utc
}
const key=(a:User,b:User)=>a.id+'>'+b.id
const blocked=(a:User,b:User)=>a.blocked.has(b.id)||b.blocked.has(a.id)
const rad=Math.PI/180, earth=6371008.8
const clean=(s:unknown)=>typeof s==='string'?s.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,120):''
const obj=(x:unknown):x is Payload=>!!x&&typeof x==='object'&&!Array.isArray(x)
const within=(x:unknown,n:number)=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=n
const ranges={say:80,whisper:10,shout:150,quick:80,emote:80,call:150}
function position(q:unknown):Position|null{
  if(!obj(q)||!within(q.lat,90)||!within(q.lon,180)||!within(q.angle,3.15)||!within(q.lift,128)||
     typeof q.walking!=='boolean'||(q.level!==0&&q.level!==1&&q.level!==-1))return null
  const p=q as Pose & {activity?:string}
  const a=p.lat*rad,b=p.lon*rad,r=earth*Math.cos(a)
  return {lat:p.lat,lon:p.lon,angle:p.angle,lift:p.lift,walking:p.walking,level:p.level,
    attack:p.attack,attackKind:p.attackKind,attackAngle:p.attackAngle,attacks:p.attacks,activity:p.activity,
    scope:'street',v:[r*Math.cos(b),r*Math.sin(b),earth*Math.sin(a)]}
}
function meters(a:Position|null,b:Position|null){
  if(!a||!b||(a.level===-1)!==(b.level===-1))return Infinity
  const [x,y,z]=a.v,[i,j,k]=b.v
  return 2*earth*Math.asin(Math.min(1,Math.hypot(x-i,y-j,z-k)/(2*earth)))
}
const cell=(p:Position)=>p.v.map(i=>Math.floor(i/500))
const fresh=(u:User,t:number)=>!!u.pos&&t-u.stamp<3000
const adjacent=(a:User,b:User,d:number,t:number)=>fresh(a,t)&&fresh(b,t)&&!blocked(a,b)&&meters(a.pos,b.pos)<=d
const profile=(u:User):Person=>({id:u.id,name:u.name,outfit:u.outfit,level:u.level,child:false})

// An in-memory estimate for a single pilot room. Thresholds never activate a paid relay.
class VoiceBudget {
  private limit:number
  private samples=new Map<string,number>()
  private estimated=0
  private measured=0
  private last=0
  private streams=0
  constructor(limit:number){
    if(!Number.isSafeInteger(limit)||limit<=0)throw Error('Invalid quota')
    this.limit=limit
  }
  observe(id:string,s:unknown,now:number){
    if(!obj(s)||typeof s.bytes!=='number'||!Number.isSafeInteger(s.bytes)||s.bytes<0||s.bytes>2**21||
      now-(this.samples.get(id)??-Infinity)<300)return
    this.samples.set(id,now)
    this.measured+=s.bytes
  }
  forget(id:string){this.samples.delete(id)}
  tick(streams:number,now:number){
    this.estimated+=Math.max(0,now-this.last)*8*this.streams
    this.last=now;this.streams=streams
    return this.state
  }
  get state(){
    const bytes=Math.max(this.estimated,this.measured),limit=this.limit
    const stage=[95,90,85,80,70,50].find(n=>bytes>=limit*n/100)??0
    return {bytes,limit,stage,quality:stage>=95?'off':stage>=80?'low':'normal',
      maxPeople:stage>=95?0:stage>=85?2:6,allowNew:stage<90}
  }
}

export class Meetings {
  readonly users=new Map<string,User>()
  readonly budget:VoiceBudget
  readonly reports=new Map<string,{time:number,reason:string}>()
  private blocked=new Map<string,Set<string>>()
  private limits=new Map<string,Limits>()
  private requests=new Set<Pending>()
  private absence=new Map<string,number>()
  private clock:()=>number
  private combat?:Fight

  constructor({combat,clock=Date.now,limit=1_000_000_000}:{combat?:Fight,clock?:()=>number,limit?:number}={}){
    this.combat=combat;this.clock=clock;this.budget=new VoiceBudget(limit)
  }
  open({id,name=id,child=false}:{id:string,name?:string,child?:boolean},send:User['send']):User{
    if(!id||id.includes('>')||this.users.has(id)||!clean(name))throw Error('Invalid or occupied player')
    const banned=this.blocked.get(id)??new Set<string>()
    this.blocked.set(id,banned)
    const p:User={id,name:clean(name).slice(0,24),child,send,blocked:banned,voiceEnabled:false,muted:false,
      outfit:{},level:1,version:0,pos:null,key:'',stamp:0,seen:new Map(),gone:new Set(),nextSpeech:0,
      nextCall:0,nextInvite:0,nextLook:0,frame:'',lastSent:0}
    this.users.set(id,p)
    return p
  }
  close(p:User){
    if(this.users.get(p.id)!==p)return
    this.leave(p,'voice');this.leave(p,'party')
    this.budget.forget(p.id);this.combat?.disconnect?.(p.id)
    p.pos=null;p.seen.clear();p.gone.clear();p.voiceEnabled=false
    this.users.delete(p.id)
    for(const other of this.users.values())if(other.seen.delete(p.id))other.gone.add(p.id)
  }
  private cancel(r:Pending){
    if(!this.requests.delete(r))return
    for(const m of r.all)if(m.request===r)m.request=undefined
  }
  private leave(p:User,kind:Kind){
    if(p.request?.kind===kind)this.cancel(p.request)
    const group=p[kind]
    if(!group)return
    group.delete(p);p[kind]=undefined
    if(kind==='voice')for(const q of group){
      this.absence.delete(key(p,q));this.absence.delete(key(q,p))
    }
    if(group.size===1)this.leave([...group][0],kind)
  }
  private allowed(a:User,b:User,t:number){
    return a!==b && !!a.voice?.has(b) && a.voiceEnabled && b.voiceEnabled &&
      adjacent(a,b,500,t) && this.budget.state.quality!=='off' &&
      t-(this.absence.get(key(a,b))??t)<30000
  }
  private eligible(r:Pending,t:number){
    const {from,to,kind,all}=r
    if(!adjacent(from,to,200,t)||to[kind]||all.some(m=>this.users.get(m.id)!==m))return false
    if(kind==='party')return all.length<=4&&all.every(m=>!blocked(m,to))
    const b=this.budget.state
    return b.allowNew&&all.length<=b.maxPeople&&all.every(m=>m.voiceEnabled&&(m===to||adjacent(m,to,200,t)))
  }
  private ask(a:User,b:User,kind:Kind,t:number){
    if(a===b||a.nextInvite>t)return
    const all=[...a[kind]??[a],b]
    const r:Pending={id:crypto.randomUUID(),kind,all,from:a,to:b,expires:t+15000,
      votes:new Set(kind==='party'?[b]:all.filter(m=>m!==a))}
    if(!this.eligible(r,t)||all.some(m=>m.request))
      return a.send({type:'notice',pl:'Zaproszenie teraz niedostępne.',en:'Invitation unavailable.'})
    const pause=Math.ceil(Math.max(0,...[...r.votes].map(m=>(this.limits.get(key(a,m))?.until??0)-t))/1000)
    if(pause)return a.send({type:'notice',pl:'Przerwa przed zaproszeniem. '+pause+' s',en:'Invitation cooldown. '+pause+' s'})
    a.nextInvite=t+1000
    this.requests.add(r)
    for(const m of all)m.request=r
  }
  private refusal(a:User,b:User,t:number,missed:boolean){
    const k=key(a,b),old=this.limits.get(k)
    const row=old&&old.reset>t?old:{no:0,miss:0,reset:0,until:0}
    const n=missed?++row.miss:++row.no
    row.until=n>=5?resetAt(t,true):t+(n>=3?300000:30000)
    row.reset=Math.max(row.until,resetAt(t))
    this.limits.set(k,row)
  }
  private expire(r:Pending,t:number){
    if(t>=r.expires)for(const m of r.votes)this.refusal(r.from,m,t,true)
    this.cancel(r)
  }
  private answer(p:User,msg:Payload,t:number){
    const r=p.request
    if(!r||r.id!==msg.id||!r.votes.has(p)||typeof msg.yes!=='boolean')return
    if(t>=r.expires||!this.eligible(r,t))return this.expire(r,t)
    if(!msg.yes){this.refusal(r.from,p,t,false);return this.cancel(r)}
    r.votes.delete(p)
    if(r.votes.size)return
    this.cancel(r)
    const group=new Set(r.all)
    for(const m of group)m[r.kind]=group
    if(r.kind==='voice'){
      this.limits.delete(key(r.from,r.to))
      this.limits.delete(key(r.to,r.from))
    }
  }
  private speak(p:User,msg:Payload,t:number){
    if(typeof msg.mode!=='string'||!Object.hasOwn(ranges,msg.mode)||t<p.nextSpeech||!fresh(p,t))return
    const mode=msg.mode as Speech['mode'],fixed=mode==='emote'||mode==='quick',call=mode==='call'
    const text=call?'':clean(msg.text)
    if(fixed?!/^(?:[0-9]|1[0-5])$/.test(text):p.child||(!call&&!text))return
    if(call){
      const b=typeof msg.to==='string'&&this.users.get(msg.to)
      if(!b||b===p||b.child||t<p.nextCall||!adjacent(p,b,150,t))return
      p.nextCall=t+15000
    }
    p.nextSpeech=t+(mode==='shout'?3500:1200)
    for(const q of this.users.values())if((fixed||!q.child)&&adjacent(p,q,ranges[mode],t)&&(!call||q===p||q.id===msg.to))
      q.send({type:'speech',id:p.id,mode,text})
  }
  handle(p:User,msg:unknown){
    if(this.users.get(p.id)!==p||!obj(msg))return
    const t=this.clock(),b=typeof msg.to==='string'?this.users.get(msg.to):undefined
    switch(msg.type){
      case 'look':
        if(t<p.nextLook||!Number.isInteger(msg.level)||!obj(msg.outfit)||JSON.stringify(msg.outfit).length>4096)return
        p.nextLook=t+500;p.level=Math.min(999,Math.max(1,Number(msg.level)));p.outfit=msg.outfit;p.version++
        break
      case 'pose': {
        const pos=position(msg.pose),k=pos?JSON.stringify(pos):''
        if(!pos||k.length>2048){
          if(p.pos)this.combat?.disconnect?.(p.id)
          p.pos=null
        }else if(!p.pos||p.key!==k){
          p.key=k;p.pos=pos
        }
        p.stamp=t
        break
      }
      case 'invite': if(b&&(msg.kind==='voice'||msg.kind==='party'))this.ask(p,b,msg.kind,t);break
      case 'answer':this.answer(p,msg,t);break
      case 'leave': if(msg.kind==='party'||msg.kind==='voice')this.leave(p,msg.kind);break
      case 'speech':this.speak(p,msg,t);break
      case 'mute':p.muted=msg.value===true;break
      case 'voice':
        p.voiceEnabled=!p.child&&msg.value===true
        if(!p.voiceEnabled)this.leave(p,'voice')
        break
      case 'audioStats':if(p.voice)this.budget.observe(p.id,msg.sample,t);break
      case 'signal':
        if(b&&this.allowed(p,b,t)&&obj(msg.data)&&JSON.stringify(msg.data).length<=16384)
          b.send({type:'signal',from:p.id,data:msg.data})
        break
      case 'report':
        if(b&&b!==p&&adjacent(p,b,500,t)){
          const reason=msg.reason==='spam'||msg.reason==='abuse'?msg.reason:'other'
          this.reports.set(key(p,b),{time:t,reason})
          p.send({type:'notice',pl:'Zgłoszenie zachowane do końca próby.',en:'Report kept for this test session.'})
        }
        break
      case 'block':
        if(b&&b!==p){
          p.blocked.add(b.id)
          if(p.request?.all.includes(b))this.cancel(p.request)
          for(const k of ['voice','party'] as const)if(p[k]?.has(b))this.leave(p,k)
        }
        break
      case 'unblock':if(typeof msg.to==='string')p.blocked.delete(msg.to);break
      case 'combat':
        if(this.combat){
          const reply=this.combat.handle(p.id,fresh(p,t)?p.pos:null,msg)
          if(obj(reply))p.send(reply)
        }
    }
  }
  tick(){
    const t=this.clock(),cells=new Map<string,User[]>()
    if(!this.users.size){this.budget.tick(0,t);return}
    for(const p of this.users.values()){
      if(!fresh(p,t)&&p.pos){this.combat?.disconnect?.(p.id);p.pos=null}
      if(!p.pos)continue
      const k=cell(p.pos).join(',')
      let group=cells.get(k)
      if(!group)cells.set(k,group=[])
      group.push(p)
    }
    for(const r of this.requests)if(t>=r.expires||!this.eligible(r,t))this.expire(r,t)
    let streams=0
    for(const a of this.users.values()){
      if(!a.voice)continue
      let any=false
      for(const b of a.voice){
        if(a===b)continue
        const k=key(a,b)
        if(!adjacent(a,b,500,t)&&!this.absence.has(k))this.absence.set(k,t)
        if(t-(this.absence.get(k)??t)>=30000)continue
        if(this.allowed(a,b,t)){this.absence.delete(k);streams++}
        any=true
      }
      if(!any)this.leave(a,'voice')
    }
    const budget=this.budget.tick(streams,t)
    for(const p of this.users.values()){
      if(budget.quality==='off')this.leave(p,'voice')
      const peers:Payload[]=[],seen=new Set<string>()
      if(p.pos){
        // Earth-centred grid covers neighbouring cells even at the poles and ±180°.
        const [i,j,k]=cell(p.pos)
        for(let x=i-1;x<=i+1;x++)for(let y=j-1;y<=j+1;y++)for(let z=k-1;z<=k+1;z++){
          const group=cells.get([x,y,z].join(','))
          if(!group)continue
          for(const q of group){
            if(q===p||!q.pos||blocked(p,q))continue
            const d=meters(p.pos,q.pos)
            if(d>500)continue
            seen.add(q.id)
            const info=p.seen.get(q.id),cached=info?.version===q.version?info:null
            const voice=this.allowed(p,q,t),party=!!p.party?.has(q)
            const canVoice=!p.child&&q.voiceEnabled&&budget.allowNew&&d<=200
            const flags=Number(voice)+2*Number(party)+4*Number(canVoice)
            const changed=!cached||cached.flags!==flags||cached.pos!==q.pos||
              cached.from.lat!==p.pos.lat||cached.from.lon!==p.pos.lon
            const period=d<=100?0:d<=200?500:1000
            const due=!cached||cached.flags!==flags||voice||party||t-cached.sent>=
              (p.seen.size>24&&d>36?Math.max(period,480):period)
            if(!changed||!due)continue
            const {v,scope,...pose}=q.pos
            if(d>100){delete pose.attacks;delete pose.attack;delete pose.attackKind;delete pose.attackAngle}
            peers.push({...(cached?{id:q.id}:profile(q)),distance:d,pose,voice,party,canVoice})
            p.seen.set(q.id,{version:q.version,from:p.pos,pos:q.pos,flags,sent:t})
          }
        }
      }
      for(const id of p.seen.keys())if(!seen.has(id)){p.gone.add(id);p.seen.delete(id)}
      const r=p.request
      const invite:Invite|undefined=r?.votes.has(p)?{id:r.id,from:profile(r.from),kind:p===r.to?r.kind:'approve',
        expires:r.expires,size:r.all.length-1,candidate:p===r.to?undefined:profile(r.to)}:undefined
      const circle=[...p.voice??[]].map(profile),party=[...p.party??[]].map(profile)
      const frame=JSON.stringify([p.version,budget.quality,invite?.id,p.voiceEnabled,p.muted,[...p.blocked],circle,party])
      if(!peers.length&&!p.gone.size&&frame===p.frame&&t-p.lastSent<1000)continue
      p.frame=frame;p.lastSent=t
      const gone=[...p.gone];p.gone.clear()
      p.send({type:'state',quality:budget.quality,now:t,peers,gone,self:{...profile(p),child:p.child},
        voiceEnabled:p.voiceEnabled,muted:p.muted,blocked:[...p.blocked],invite,circle,party})
    }
  }
}
