/** Local, invented syllables. No strings, recordings, player speech, or microphone input. */
import type {Ear,PathSound} from './audio-map'
export type SoundPeer = {
  position?:Ear;path?:PathSound
  id:string; distance:number; pan?:number; walking?:boolean; attacking?:boolean; speaking?:boolean; voice?:boolean
  activity?:'horse'|'bike'|'shop'|'bag'|'wave'|'laugh'|'help'
  ground?:'soft'|'stone'
}
type Cue='step'|'soft'|'metal'|'cloth'|'murmur'|'crowd'|'horse'|'bike'|'coins'|'wave'|'laugh'|'help'
const length:Record<Cue,number>={step:.13,soft:.18,metal:.34,cloth:.3,murmur:.96,crowd:1.75,horse:.23,bike:.25,coins:.45,wave:.7,laugh:.83,help:.56}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const rate=16000

// Cheap two-formant glottal voice, with per-syllable pitch movement and breath noise.
function syllable(samples:Float32Array, start:number,duration:number,base:number, inflection:number, volume:number, variant:number){
  const [a,b]=[[390,1010],[620,1370],[340,1890],[480,1560],[680,1150]][variant%5]
  let phase=0
  for(let i=0,offset=Math.floor(start*rate);i<rate*duration && i+offset<samples.length;i++){
    const u=i/(rate*duration), f=base*(1+inflection*(u-.5)+.055*Math.sin(5*u))
    phase=(phase+f/rate)%1
    const t=phase/f
    const voice=(Math.sin(2*Math.PI*a*t)+.38*Math.sin(2*Math.PI*b*t))*Math.exp(-460*t)
    samples[i+offset]+=volume*Math.sin(Math.PI*u)*(voice+(Math.random()-.5)*.045)
  }
}
function clip(context:AudioContext,kind:Cue,v:number) {
  const b=context.createBuffer(1,Math.floor(rate*length[kind]),rate)
  const data=b.getChannelData(0)
  if(['murmur','crowd','wave','laugh','help'].includes(kind)){
    const crowd=kind==='crowd'
    for(let i=0;i<(crowd?9:1);i++){
      const pitch=(kind==='help'?225:kind==='laugh'?178:112)+((v+3*i)%9)*10
      const start=crowd?.95*Math.random():.01
      const n=kind==='help'||kind==='wave'?2:kind==='laugh'?4:3+v%2
      for(let j=0;j<n;j++){
        const d=kind==='laugh'?.15:kind==='wave'?.27:.2
        syllable(data,start+j*(d+.023),d,pitch*(1+.11*Math.cos(j+v)),
          kind==='wave'?.36:kind==='laugh'?-.26:((j+v)%2?.13:-.19),crowd?.15:.64, v+j+i)
      }
    }
  } else {
    let low=0
    for(let i=0;i<data.length;i++){
      const t=i/rate,n=Math.random()*2-1,u=i/data.length
      low+=.2*(n-low)
      let s=0
      switch(kind){
        case 'coins': case 'metal':{
          const f=(kind==='metal'?740:1730)+v*33
          const x=kind==='coins'?t%.118:t
          s=(.23*Math.sin(6.283*f*x)+.12*Math.sin(6.283*f*2.15*x)+n*.06)*Math.exp(-x*16)
          break
        }
        case 'soft': case 'cloth': s=(n-low)*Math.sin(u*3.14)*(kind==='soft'?.19:.25)*(1+.3*Math.cos(t*112)); break
        case 'bike': s=(n-low)*.27*Math.exp(-(t%.045)*200); break
        default:{
          const x=kind==='horse'?t%.107:t
          s=(low+.46*Math.sin(6.283*(kind==='horse'?300:86)*x))*Math.exp(-x*39)
        }
      }
      data[i]=s*Math.min(1,t*500,(1-u)*7)
    }
  }
  return b
}
export class NearAmbience {
  private cache=new Map<string,AudioBuffer>()
  private playing=new Set<AudioBufferSourceNode>()
  private due=new Map<string,number>()
  private bus:GainNode
  private context:AudioContext
  constructor(context:AudioContext){
    this.context=context
    this.bus=context.createGain()
    this.bus.gain.value=.8
    this.bus.connect(context.destination)
  }
  get active(){return this.playing.size}
  private play(key:string, kind:Cue, interval:number, distance:number, pan:number, gain:number, path?:PathSound){
    const c=this.context, now=c.currentTime
    if(this.playing.size>=6 || (this.due.get(key)??0)>now) return
    this.due.set(key,now+interval)
    const v=Math.floor(Math.random()*(kind==='crowd'?3:kind==='murmur'?16:5))
    const sample=kind+v
    let b=this.cache.get(sample)
    if(!b){b=clip(c,kind,v);this.cache.set(sample,b)}
    const s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner()
    s.buffer=b
    s.playbackRate.value=.9+Math.random()*.2
    g.gain.value=gain*(path?.level??1)/(1+(distance/55)**1.6)
    p.pan.value=clamp(pan,-1,1)
    const filter=path&&path.cutoff<20000?c.createBiquadFilter():null
    if(filter){
      filter.type='lowpass';filter.frequency.value=path!.cutoff
      s.connect(filter).connect(g)
    }else s.connect(g)
    g.connect(p).connect(this.bus)
    s.onended=()=>{s.disconnect();filter?.disconnect();g.disconnect();p.disconnect();this.playing.delete(s)}
    this.playing.add(s)
    s.start()
  }
  update(peers:SoundPeer[], talking:boolean){
    const c=this.context
    if(c.state!=='running')return
    const list=peers.filter(p=>p.distance<=170 && p.distance>=0).sort((a,b)=>a.distance-b.distance)
    this.bus.gain.setTargetAtTime(talking?.24:.8,c.currentTime,.12)
    if(!list.length){this.silence();return}
    const crowd=list.filter(p=>!p.voice)
    if(crowd.length>=5){
      const pan=crowd.reduce((s,p)=>s+(p.pan??0),0)/crowd.length
      const n=crowd.length
      this.play('group','crowd',n>=50?.57:n>=20?.8:n>=10?1.13:1.53,crowd[1].distance,pan,n>=20?.22:.18,crowd[1].path)
    }
    for(const p of list.slice(0,3)){
      const {id,distance,pan=0,activity:a,path}=p
      if(p.attacking)this.play(id+'/fight','metal',.78,distance,pan,.32,path)
      else if(a==='horse'||a==='bike')this.play(id+'/ride',a,.31,distance,pan,.16,path)
      else if(a==='shop'||a==='bag')this.play(id+'/item',a==='shop'?'coins':'cloth',1.8,distance,pan,.19,path)
      else if(!p.voice && (a==='wave'||a==='laugh'||a==='help'))this.play(id+'/emote',a,1.9,distance,pan,.17,path)
      else if(p.walking)this.play(id+'/step',p.ground==='soft'?'soft':'step',.36,distance,pan,.15,path)
      if(!p.voice && !a && (p.speaking||(!p.walking && !p.attacking && list.length<5))){
        const key=id+'/words'
        if(!p.speaking && !this.due.has(key))this.due.set(key,c.currentTime+1+Math.random()*3)
        this.play(p.speaking?id+'/speech':key,'murmur',p.speaking?1.6:(list.length>1?4:9)+Math.random()*5,distance,pan,p.speaking?.18:.09,path)
      }
    }
    for(const [id,t] of this.due)if(t<c.currentTime-20)this.due.delete(id)
  }
  silence(){
    for(const s of this.playing)s.stop()
    this.playing.clear()
    this.due.clear()
  }
  close(){ this.silence();this.cache.clear();this.bus.disconnect() }
}
