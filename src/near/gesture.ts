// The wire contains the existing emote index only. All joints are local model
// coordinates relative to the waist, never drawing instructions from a peer.
type Hand = [number, number, number];
type Data = Record<string, unknown>;
type Body = { przysiad?: number; przechyl?: number; pochyl?: number; glowaSkret?: number; wykrok?: number; unos?: number };
const rest: Hand = [-3.6, -1.4, .45];
const pose = (prawa: Hand, body: Body = {}, lewa = rest) => ({...body, poza:{typ:'gest', prawa, lewa}});
const both = ([x,y,z]: Hand, body: Body = {}) => pose([x,y,z], body, [-x,y,z]);
const clips = [
  // In the same order as gestures() in uiArt. Reuse poses across beats to
  // keep a wave or an applause down to three worker jobs even on a cold cache.
  ['0121210', pose([5,1,1]),pose([4.5,4.5,1.3],{przechyl:-.08}),pose([5.9,3,1.1],{przechyl:.07})], // wave
  ['0121210', both([2,0,2.5]),both([1.5,.4,2.7],{pochyl:-.12}),both([1.4,.4,2.9],{pochyl:.17,przysiad:.46})], // laugh
  ['012210', both([3,1,2.1],{przysiad:.5}),both([5,2.7,1],{unos:1.2}),both([3.2,2.5,2.9],{pochyl:-.11})], // surprise
  ['0121010', pose([3.4,0,2]),pose([3.1,1,2.5],{pochyl:.17}),pose([3,1,3],{pochyl:.28,przysiad:.2})], // agree
  ['0120120',both([4,-.7,1]),both([4,1,2],{przysiad:.4,pochyl:.15}),both([4.2,-1,1],{wykrok:.35,przysiad:.65})], // anger
  ['0122210',pose([3,0,2]),pose([2,1.4,3]),pose([.45,2.4,3.8],{pochyl:.08,przechyl:.07})], // quiet
  ['0122210',pose([3,.2,2]),pose([2,1.6,3],{pochyl:-.06},[-4,1,1]),pose([.9,2.6,3.8],{pochyl:-.18},[-5.2,3.5,1])], // yawn
  ['0122210',both([2,.4,2]),both([1,1,2.8],{pochyl:.21}),both([.75,1,2.8],{pochyl:.47,przysiad:.45})], // bow
  ['0121210',both([5,1,1],{przysiad:.55}),both([4.7,4.3,.7],{przechyl:.15,unos:.7}),both([5,3.6,1.5],{przechyl:-.15})], // help
  ['0122120',pose([3,0,1.5]),pose([3,1.3,2],{glowaSkret:.24}),pose([5.5,1.5,1.9],{glowaSkret:.5,przechyl:.1})], // direction
  ['0121210',both([3,1,2]),pose([2,1.6,3.5],{wykrok:.65},[-2,1.3,2]),pose([2,1.3,2],{wykrok:-.65},[-2,1.6,3.5])], // fight
  ['012101210',pose([3,1,2.8],{wykrok:.75,pochyl:.19},[-3,0,-2.5]),both([3,-.6,.5],{pochyl:.16,unos:.6}),pose([3,0,-2.5],{wykrok:-.75,pochyl:.19},[-3,1,2.8])], // run
  ['0121210',both([3.5,0,2]),both([3,1,2.7],{glowaSkret:-.5,przechyl:-.05}),both([3,1,2.7],{glowaSkret:.5,przechyl:.05})], // decline
  ['0122120',both([5,1,1],{przysiad:.4}),both([5.4,2.1,1]),both([4.7,3.9,1.1],{pochyl:-.08})], // strength
  ['012121210',both([2.8,0,2]),both([3.4,1.4,2.8]),both([.76,1.4,3],{przysiad:.16})], // applause
  ['0122120',pose([3,-.3,2]),pose([1,.8,2.8],{pochyl:.14}),pose([5,3.7,1.5],{przechyl:-.09,wykrok:.3})], // luck
] as const;

export class Gesture {
  readonly index: number;
  private since?: number;
  private requested: number;
  private base?: Data;
  private poses: Data[] = [];
  done = false;
  constructor(index: number, now = performance.now()) {
    this.index = index;
    this.requested = now;
    this.done = !Number.isInteger(index) || index < 0 || index >= clips.length;
  }

  sample<T>(base: Data, queue: (o:Data, priority:number) => T|undefined, own: boolean, now: number): T|undefined {
    if (this.done) return;
    const [score,...poses] = clips[this.index];
    const beat = this.since === undefined ? 0 : Math.floor((now-this.since)/170);
    if (beat >= score.length || now-this.requested >= 2400) { this.done = true; return; }
    if (this.base !== base) {
      this.base = base;
      const eq = {...base.eq as Data};
      delete eq.bron; delete eq.druga;
      const outfit: Data = {...base,eq};
      for (const k of ['oddech','bron','oburacz','tarcza','warstwaBroni']) delete outfit[k];
      this.poses = poses.map(p=>({...outfit,...p}));
    }
    const pr = own ? 43 : 29.6;
    const current = queue(this.poses[+score[beat]],pr);
    if (current && this.since === undefined) this.since = now;
    if (beat < 2) for (let i=beat+1; i<3; i++) queue(this.poses[i],pr-.05*i);
    return current;
  }
}
export let ownGesture: Gesture|undefined;
export function setOwnGesture(g?:Gesture) { ownGesture = g; }
