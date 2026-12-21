import {drawFlor,florPose,florFrame} from './flor';
import {ease,danger,type Move,type Impact,type Shape} from './motion';
import type {Brush} from './effects';
import {tx} from '../i18n';
import type {Point,Run} from './cave';

// The movement and attack windows share the epoch of the room's current wave.
export function florMotion(m:Move,now:number) {
  const age=now-m.start,from=m.from,to=m.to;
  const u=ease((age-960)/870),lift=12*4*u*(1-u);
  const x=from.x+(to.x-from.x)*u,y=from.y+(to.y-from.y)*u;
  const facing=Math.atan2(m.target.y-to.y,m.target.x-to.x);
  return {x,y,lift,facing,land:age-1830,origin:from,weight:0,walk:false,wind:0,slam:0,hit:age-1830,shapes:[] as Shape[]};
}
let image:ImageData|undefined;
export function paintFlor(c:CanvasRenderingContext2D,r:Run,now:number,facing:number,impact?:Impact){
  const age=now-(r.florAt??now),cycle=age%7000;
  const pose=florPose(r.florAt===undefined?now/1000:age/1000,facing);
  if(!r.boss){
    const t=r.roar===undefined?-1:now-r.roar;
    pose.croak=pose.strike=pose.wind=pose.slash=pose.knock=pose.stride=pose.breath=0;
    pose.guard=.94;pose.weight=.14;
    if(t>=0){
      pose.breath=ease(t/1190)*(1-ease((t-1210)/360));
      pose.croak=ease((t-1150)/300)*(1-ease((t-1750)/660));
      pose.guard=1-pose.croak;pose.weight=pose.breath-.47*pose.croak;
    }
  }else{
    if(age<1000){pose.croak=pose.breath=0;pose.weight=0;pose.guard=1-ease((age-440)/550)}
    // The branch snaps back across the same arc after a brief hold.
    const lash=ease((cycle-1990)/480)*(1-ease((cycle-2730)/640));
    pose.weight+=(lash-pose.slash)*.35;pose.slash=lash;
    pose.strike=ease((cycle-4130)/440)*(1-ease((cycle-4820)/550));
    const preload=ease((cycle-580)/340)*(1-ease((cycle-920)/220));
    pose.weight+=.85*preload+.67*Math.max(0,1-Math.abs(cycle-1830)/183);
    if(impact)pose.weight+=.29*Math.sin(Math.min(1,impact.age/315)*Math.PI);
  }
  const pixels=drawFlor(pose);
  image??=new ImageData(pixels,florFrame.w,florFrame.h);
  c.putImageData(image,0,0);
}

export function florAttacks(){
  let last=0;
  return (g:Brush,m:Move,now:number,player:Point,hurt:(damage:number)=>void)=>{
    const t=now-m.start,o=m.to,a=Math.atan2(m.target.y-o.y,m.target.x-o.x);
    const open=m.seq>1&&t<5000;
    const splash=(age:number,x:number,y:number,n:number)=>{
      if(age<0||age>570)return;
      const u=age/570;
      for(let j=0;j<n;j++){
        const d=j*2.4,r=(1-(1-u)**2)*(5+j%6);
        const v=4*u*(1-u)*(3+j%7);
        g.dot([x+r*Math.cos(d),y+r*Math.sin(d),v],.35+(j%3)*.17,j%2?0xa2ffe0:0x50c9e6,1-u);
      }
    };
    if(m.seq>1)splash(t,m.from.x,m.from.y,28);
    splash(t-1830,o.x,o.y,24);
    const tip={x:o.x+Math.cos(a)*5,y:o.y+Math.sin(a)*5};
    splash(t-4550,tip.x,tip.y,19);
    for(const [k,contact] of [2380,3080].entries()){
      const u=(t-contact)/240;
      if(u<0||u>1)continue;
      for(let j=0;j<12;j++){
        const d=a+(k?-1:1)*(u*2-j*.092-.48),r=9.7;
        g.line([o.x+Math.cos(d)*r,o.y+Math.sin(d)*r,2.4],
          [o.x+Math.cos(d+.095)*r,o.y+Math.sin(d+.095)*r,2.4],.54,0xc0fab5,(1-u)*.74);
      }
    }
    for(const [i,ms] of [1830,2420,3120,4550].entries()){
      const age=t-ms,key=m.seq*4+i;
      if(age<0||last>=key)continue;
      last=key;
      const shape=i===0?{o,r:8}:i<3?{o,r:12,angle:a,arc:1.55}:{o:tip,r:7};
      if(age<380&&danger(shape,player))hurt([2,1,1,3][i]);
    }
    const move=t<940?(m.seq>1?tx('Przyzwanie','Summon'):tx('Osłona','Guard')):
      t<1970?tx('Skok','Leap'):t<3400?tx('Witka','Switch'):t<5000?tx('Konar','Club'):tx('Osłona','Guard');
    return move+' · '+(open?tx('Odsłonięty','Exposed')+' '+Math.ceil((5000-t)/1000)+' s':tx('Odporność 80%','80% resistance'));
  };
}
