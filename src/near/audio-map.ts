/** Map coordinates in game pixels. Terrain heights are in metres. No GPS. */
export type Ear={x:number;y:number;level:number}
export type AcousticMap={buildingAt(x:number,y:number):unknown;terrain?:{heightAt(x:number,y:number):number}|null}
export type PathSound={level:number;cutoff:number;echo:number}
export const clearPath:PathSound={level:1,cutoff:20000,echo:0}

export function pathSound(map:AcousticMap,ear:Ear,source:Ear,distance:number):PathSound {
  if((ear.level===-1)!==(source.level===-1))return {level:0,cutoff:400,echo:0}
  if(ear.level===-1)return {level:1,cutoff:7800,echo:.14}
  if(!Number.isFinite(distance)||distance<2)return clearPath
  const {terrain}=map
  const h0=terrain?.heightAt(ear.x,ear.y)??NaN,h1=terrain?.heightAt(source.x,source.y)??NaN
  const n=Math.max(2,Math.min(96,Math.ceil(distance/2)))
  let ridge=false
  for(let i=1;i<n;i++){
    const t=i/n,x=ear.x+(source.x-ear.x)*t,y=ear.y+(source.y-ear.y)*t
    if(map.buildingAt(x,y))return {level:.30,cutoff:1100,echo:0}
    if(!ridge&&terrain&&Number.isFinite(h0+h1)&&terrain.heightAt(x,y)>h0+(h1-h0)*t+4)ridge=true
  }
  return ridge?{level:.60,cutoff:2500,echo:0}:clearPath
}

/** One direct path and one quiet delayed reflection in a shared tunnel. */
export class PathFilter{
  private low:BiquadFilterNode
  private volume:GainNode
  private delay:DelayNode
  private wet:GainNode
  private pan:StereoPannerNode
  private now:()=>number
  constructor(c:AudioContext,src:AudioNode,out:AudioNode){
    this.now=()=>c.currentTime
    this.low=c.createBiquadFilter();this.low.type='lowpass';this.low.frequency.value=20000
    this.low.Q.value=-4
    this.volume=c.createGain();this.pan=c.createStereoPanner()
    this.delay=c.createDelay(.1);this.delay.delayTime.value=.06
    this.wet=c.createGain();this.wet.gain.value=0
    src.connect(this.low).connect(this.volume).connect(this.pan).connect(out)
    this.volume.connect(this.delay).connect(this.wet).connect(this.pan)
  }
  update(path:PathSound,pan:number){
    const t=this.now()
    this.volume.gain.setTargetAtTime(path.level,t,.05)
    this.low.frequency.setTargetAtTime(path.cutoff,t,.05)
    this.wet.gain.setTargetAtTime(path.echo,t,.05)
    this.pan.pan.setTargetAtTime(Math.min(1,Math.max(-1,pan)),t,.05)
  }
  close(){
    for(const node of [this.low,this.volume,this.delay,this.wet,this.pan])node.disconnect()
  }
}
