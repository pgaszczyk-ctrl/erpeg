import {ease,type Move,type motion,type Shape} from './motion';
import type {Brush,V} from './effects';
import type {Point} from './cave';
const {sin,cos,PI}=Math;
export const obyAttacks=[
  ['Nożyce','Pincer strike',5],['Oddech pieca','Furnace breath',4],
  ['Ciężki skok','Vaulting stomp',6],['Bazaltowe kły','Basalt fangs',4],
  ['Podmuch żużlu','Cinder gust',4],
] as const;
const offset=(p:Point,r:number,a:number)=>({x:p.x+r*cos(a),y:p.y+r*sin(a)});
const at=(p:Point,z=0):V=>[p.x,p.y,z];

// One shared contact time, independent routes, silhouettes and impact footprints.
export function obyMotion(m:Move,now:number):ReturnType<typeof motion>{
  const {attack:a,from:f,target:p,to:b}=m;
  const t=now-m.start,hit=t-2050;
  const u=a===2?ease((t-800)/1250):a===0?ease((t-640)/1180):ease(t/1250);
  const x=f.x+(b.x-f.x)*u,y=f.y+(b.y-f.y)*u;
  const facing=a===2?Math.atan2(b.y-f.y,b.x-f.x):Math.atan2(p.y-b.y,p.x-b.x);
  const lift=a===2?13*Math.max(0,4*u*(1-u)):0;
  const shapes:Shape[]=[];
  if(a===0)shapes.push({o:b,r:13,angle:facing,arc:1.08});
  if(a===1)shapes.push({o:b,r:30,angle:facing,arc:.51});
  if(a===2)shapes.push({o:b,r:12});
  if(a===3)for(let j=-2;j<=2;j++)shapes.push({o:offset(p,j*7,facing+PI/2),r:3.85});
  if(a===4)for(const d of [-.88,0,.88])shapes.push({o:b,r:3.3,angle:facing+d,length:32});
  const wind=ease((t-(a===2?90:880))/(a===2?560:940))*(1-ease((t-(a===2?700:1840))/230));
  const slam=ease((hit+180)/190)*(1-ease((hit-72)/455));
  return {x,y,lift,facing,hit,shapes,walk:a!==2&&u>0&&u<1,wind,slam,
    land:a===2?hit:Infinity,origin:f,weight:a===2?wind+slam:.46*wind+.22*slam};
}

export function obyEffects(g:Brush,front:Brush,p:ReturnType<typeof motion>,a:number){
  const {hit:h,wind:w,facing:f}=p;
  const spark=(point:Point,i:number,age:number,spread:number)=>{
    const u=(age-i%5*21)/620;
    if(u<0||u>=1)return;
    const r=offset(point,spread*(1-(1-u)**2),i*2.39996);
    const z=(3+i%6)*4*u*(1-u),v=at(r,z);
    front.line(v,at(offset(r,-.9,i*2.39996),z+.5),.38,0xff9634,1-u);
    front.dot(v,.47*(1-u),0xffed93,1-u);
  };
  if(w>0)for(let i=0;i<9;i++){
    const u=(h/450+i/9+7)%1;
    const q=offset(p,(1-u)*7+2,f+(i%2?1:-1)*.86);
    front.dot(at(q,4+u*5+p.lift),.32,0xffbd5e,w);
  }
  if(h< -185||h>950)return;
  const u=ease((h+175)/220),fade=1-ease(h/490);
  if(a===0){
    for(const side of [-1,1])for(let i=0;i<11;i++){
      const blade=(v:number)=>at(offset(p,11-v*2,f+side*(1.55-1.89*v)),9-6*v);
      front.line(blade(u*i/11),blade(u*(i+1)/11),.18+.085*i,i<7?0xff7924:0xffecab,fade);
    }
    for(let i=0;i<19;i++)spark(offset(p,8,f),i,h,6);
  }else if(a===1){
    for(let i=0;i<76;i++){
      const v=(i*.618+h/460+4)%1,t=(.07+.93*v)*u;
      const r=offset(p,4+t*26,f+.48*sin(i*8.83+h*.003));
      const q=at(r,8*(1-t)+1+2*sin(i*.36)**2);
      front.dot(q,1.3+1.4*t,0xee4821,fade*.56);
      front.dot(q,.75+.89*t,i%3?0xff941f:0xffef91,fade);
    }
  }else if(a===2&&h>=0){
    for(let i=0;i<34;i++){
      const b=i*2.4,r=offset(p,3+9*ease(h/230),b);
      g.dot(at(r),1.25,0xf6b464,fade*.76);
      spark(p,i,h,14);
    }
  }else if(a===3&&h>=0){
    for(const {o} of p.shapes){
      for(let j=0;j<3;j++){
        const q=offset(o,1.55,j*2.1),v=at(offset(q,1.5,f), (7+j*3)*ease(h/145)*(1-ease((h-345)/460)));
        const alpha=1-ease((h-400)/410);
        front.tri(at(offset(q,-1.8,0)),at(offset(q,1.8,0)),v,0x382739,alpha);
        front.tri(at(offset(q,-1.8,0)),at(q),v,0xfc7832,alpha);
      }
      for(let i=0;i<8;i++)spark(o,i,h,4);
    }
  }else if(a===4){
    for(const shape of p.shapes)for(let i=0;i<23;i++){
      const v=(i/23+h/480+4)%1,b=shape.angle!;
      const r=offset(offset(p,u*(4+v*28),b),Math.sin(i*19)*2.8,b+PI/2);
      const z=2.7+Math.sin(v*13)*2.1;
      front.line(at(r,z),at(offset(r,-2,b),z+.4),.6,i%2?0xffcc88:0xe37547,fade);
      front.dot(at(r,z),.7,0x452a36,fade);
    }
  }
}
