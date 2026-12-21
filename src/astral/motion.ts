import type {Point} from './cave';
export type Move={start:number;seq:number;attack:number;from:Point;target:Point;to:Point};
export const attacks=[
  ['Cięcie kosą','Scythe sweep',4],['Szarża rogami','Horn rush',5],['Pikowanie','Dive',6],
  ['Szkarłatne macki','Scarlet tendrils',3],['Fala z ziemi','Ground wave',4],['Grad skał','Rockfall',3],
  ['Uderzenie ogonem','Tail whip',3]
] as const;
export type Shape={o:Point;r:number;inner?:number;angle?:number;arc?:number;length?:number;strand?:number;anchor?:number};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export const ease=(v:number)=>{const u=clamp(v);return u*u*(3-2*u)};
const TAU=Math.PI*2;
export const arcDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
// Heading is the pelvis axis. The head, hands, wings and hooves advance
// on separate curves, with time for the weight transfer before rotation.
export type Pivot={u:number;delta:number;hip:number};
export function pivot(from:number,to:number,elapsed:number){
  const delta=arcDelta(from,to),u=clamp(elapsed/(480+156*Math.abs(delta)));
  const hip=delta*(.47*ease((u-.14)/.42)+.53*ease((u-.43)/.41));
  return {facing:from+hip,turn:{u,delta,hip}};
}
const pulse=(u:number,a:number,b:number,c:number)=>ease((u-a)/(b-a))*(1-ease((u-b)/(c-b)));
export function balance(turn:Pivot|undefined,whipTime?:number){
  const {u,delta}=turn??{u:0,delta:0};
  const power=Math.tanh(delta),strength=Math.abs(power);
  const load=pulse(u,0,.24,.63),reach=pulse(u,.1,.48,.88),catchStep=pulse(u,.46,.74,1);
  const t=whipTime??-2000;
  const coil=pulse(t,-810,-411,-100),swing=pulse(t,-431,-42,366),recover=pulse(t,7,320,799);
  const whip=.45*coil-.94*swing+.17*recover;
  return {
    whip,
    plant:strength*(load+.68*catchStep)+.61*coil+.42*swing+.24*recover,
    yaw:power*(.57*pulse(u,.04,.32,.71)-.22*catchStep)+.29*coil-.57*swing+.22*recover,
    gaze:power*(.73*pulse(u,0,.19,.56)-.17*catchStep)+.23*coil+.54*swing,
    lean:strength*(.24*load+.31*reach+.11*catchStep)+.34*swing+.13*recover,
    bank:power*(.12*load+.31*reach-.11*catchStep)-.2*swing+.1*coil,
    shift:power*(1.02*load-.94*reach+.46*catchStep)+.98*coil-1.1*swing,
    push:strength*(1.18*reach-.55*load)+1.2*swing-.54*coil,
    arm:power*(reach-.36*catchStep)-.58*coil+1.02*swing-.42*recover,
    wing:power*(pulse(u,.21,.56,.97)-.48*load)+.76*swing-.48*recover,
    tail:power*(pulse(u,.27,.68,1)-.37*load),
    brace:pulse(t,-670,-260,620)
  };
}
export function footwork(s:number,turn?:Pivot){
  if(!turn)return {yaw:0,rise:0};
  const {u,delta,hip}=turn,lead=s*delta<0;
  // Between steps the hoof keeps a fixed world-space yaw and contact point.
  const a=lead?ease((u-.105)/.215):ease((u-.33)/.205);
  const b=lead?ease((u-.54)/.21):ease((u-.765)/.205);
  const plant=(lead?.29:.69)*a+(lead?.71:.31)*b;
  return {yaw:plant*delta-hip,rise:Math.abs(Math.tanh(delta))*(Math.sin(Math.PI*a)+Math.sin(Math.PI*b))};
}
// At contact the tip crosses the attack axis. The hips only pivot part-way.
export const lashArc=(hit:number)=>2.37*Math.sin(Math.PI*(ease((hit+305)/610)-.5));
export const lashReach=(hit:number)=>pulse(hit,-358,-18,390);
export type Impact={kind:number;age:number};
export function reaction(impact?:Impact){
  const age=impact?.age??-1,kind=impact?.kind??0;
  const force=age<0?0:ease(age/83)*(1-ease((age-83)/(kind===3?450:270)));
  const side=kind===0?-force:kind===1?force:0;
  return {side,back:kind===2?force:0,low:kind===3?force:0};
}
// A curved centreline shared by the moving tendril and its contact test.
// Keep the first strike anchored to the target position sampled by the host.
export function bend(s:Shape,x:number){
  if(s.strand===undefined)return 0;
  const f=s.strand*2.39;
  const wave=Math.sin((x-(s.anchor??23))*.163)*(3.85+1.23*Math.cos(f+x*.29));
  const curl=6*ease((x-39)/13);
  return ease(x/9)*(s.strand%2?-1:1)*(wave+curl);
}
export const thickness=(u:number)=>Math.max(0,1-u)**.74;
export function motion(m:Move,now:number){
  const {attack:a,from:f,target:p,to:b}=m;
  const t=now-m.start,hit=t-2050;
  const fly=a===2||a===3;
  const u=clamp(a===1?(t-1440)/610:a===2?(t-325)/1725:a===3?(t-300)/1060:t/1290),v=ease(u);
  const x=f.x+(b.x-f.x)*v,y=f.y+(b.y-f.y)*v;
  const lift=fly?4*u*(1-u)*(a===2?11:6):0;
  const facing=a===1||a===2?Math.atan2(b.y-f.y,b.x-f.x):Math.atan2(p.y-b.y,p.x-b.x);
  const shapes:Shape[]=[];
  switch(a){
    case 0:shapes.push({o:b,r:14,angle:facing,arc:1.28});break;
    case 1:shapes.push({o:f,r:4.7,angle:facing,length:Math.hypot(b.x-f.x,b.y-f.y)});break;
    case 2:shapes.push({o:b,r:11});break;
    case 3:for(let i=0;i<7;i++)shapes.push({o:b,r:2.55,angle:facing+i*TAU/7,length:52,strand:i,anchor:i===0?Math.hypot(p.x-b.x,p.y-b.y):18+9*Math.sin(i*3.93+m.seq*.58)});break;
    case 4:shapes.push({o:b,r:25,inner:8});break;
    case 5:{
      shapes.push({o:p,r:5.25});
      for(let i=0;i<6;i++){
        const angle=facing+TAU*(i/6+m.seq/42);
        shapes.push({o:{x:p.x+15*Math.cos(angle),y:p.y+15*Math.sin(angle)},r:5.25});
      }
      break;
    }
    case 6:shapes.push({o:b,r:11});break;
  }
  // The hooves compress on takeoff, during a wind-up, and again on landing.
  const windStart=a===1?470:a===2?1300:1050,end=a===1?1440:2050;
  const wind=ease((t-windStart)/(end-windStart-170))*(1-ease((t-end+170)/210));
  const takeoff=fly?ease(t/210)*(1-ease((t-210)/175)):0;
  const land=fly?t-(a===2?2050:1360):Infinity;
  const sink=ease(land/95)*(1-ease((land-95)/350));
  const slam=ease((hit+180)/210)*(1-ease((hit-42)/420));
  const charge=(a===2?0:wind*(a===1?1.12:a===4?.94:.65));
  return {x,y,lift,facing,hit,shapes,walk:!fly&&u>0&&u<1&&Math.hypot(f.x-b.x,f.y-b.y)>1,
    wind,slam,land,origin:f,weight:Math.min(1.2,takeoff+sink+charge+(a===4?.96:a===1?.54:a===2?0:.15)*slam)};
}
export function danger(s:Shape,p:Point){
  const dx=p.x-s.o.x,dy=p.y-s.o.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-(s.angle??0);
  if(s.length!==undefined){
    const x=d*Math.cos(a);
    const reach=s.strand===undefined?s.r:.72+(s.r-.72)*thickness(x/s.length);
    return x>=0&&x<=s.length&&Math.abs(d*Math.sin(a)-bend(s,x))<=reach;
  }
  return d<=s.r&&d>=(s.inner??0)&&(!s.arc||Math.cos(a)>=Math.cos(s.arc));
}
