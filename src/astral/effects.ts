import type {Point} from './cave';
import {ease,lashArc,lashReach,type motion} from './motion';
import {tendril} from './siphon';
import {rockfall} from './rockfall';

// Coordinates in metres. Only physical effects are painted. Collision shapes stay invisible.
export type V=[number,number,number];
export type Brush={
  dot(p:V,r:number,c:number,opacity:number):void;
  line(a:V,b:V,w:number,c:number,opacity:number):void;
  tri(a:V,b:V,c:V,color:number,opacity:number):void;
};
const {cos,sin,PI}=Math;
const polar=(p:Point,r:number,a:number,z:number):V=>[p.x+r*cos(a),p.y+r*sin(a),z];

function dust(g:Brush,p:Point,age:number,size:number,count:number,angle=0){
  if(age<0||age>780)return;
  for(let i=0;i<count;i++){
    const u=(age-i%4*29)/(570+i%3*44);
    if(u<0||u>=1)continue;
    const a=angle+i*2.39996,r=size*(.18+(1-(1-u)**3)*(.5+.18*(i%3)));
    const o=polar(p,r,a,size*(.045+u*(.21+.08*(i%3))));
    const k=size*(.07+.12*u),alpha=(1-u)*.74;
    g.dot(o,k*1.3,0x897281,alpha*.6);
    g.dot([o[0],o[1],o[2]+k*.5],k,i%2?0xe1bd9a:0xc2a79d,alpha);
    if(i%2===0&&u<.65)g.dot(polar(p,r*1.18,a,1.8*size*u*(.65-u)),.33,0xf5c491,alpha);
  }
}
export function effects(g:Brush,pose:ReturnType<typeof motion>,a:number,right:Point={x:1,y:0},aspect=1){
  const {hit,shapes,facing,land}=pose;
  if(hit>1030||hit< -2050)return;
  // Paired plumes push out from the planted hooves during compression.
  for(const s of [-1,1]){
    const foot=polar(pose,2.1,facing+s*PI/2,0),p={x:foot[0],y:foot[1]};
    if(a===2||a===3){
      dust(g,pose.origin,hit+1890,5.5,7,s);
      dust(g,p,land,a===2?10:5.6,11,s);
    }
    if(a!==2)dust(g,p,hit+(a===1?1160:610),a===1?7.8:5.7,10,s);
    if(a===1||a===4||a===6)dust(g,p,hit,8.5,12,s);
  }
  if(a===1&&hit> -610&&hit<500){
    // Leave the sprint trail behind the feet.
    const lane=shapes[0];
    for(let i=0;i<6;i++){
      const u=i/6,r=lane.length!*ease(u);
      const mark=polar(lane.o,r,facing,0);
      dust(g,{x:mark[0],y:mark[1]},hit+610*(1-u),4.6,5,i);
    }
  }
  if(a===5)shapes.forEach((s,i)=>{
    if(hit>=0&&hit<630){
      const f=hit/630;
      for(let j=0;j<8;j++){
        const d=polar(s.o,1.2+Math.sqrt(f)*(4+j%3),i*2.1+j*2.4,.4+2.9*f);
        g.dot(d,(1+2.1*f)*(1+.3*sin(i+j)),0xdabfa9,.24*(1-f));
        g.dot([d[0]-.74,d[1],d[2]+f],1.6+f,0x948594,.17*(1-f));
      }
    }
    rockfall(g,s.o,i,hit,right);
  });
  if(a===3)for(const s of shapes)tendril(g,s,hit,right,aspect);
  if(a===6&&hit> -226&&hit<268){
    for(let j=0;j<12;j++){
      const trace=(t:number)=>polar(pose,shapes[0].r*(.58+.42*lashReach(t)),facing+lashArc(t),3.7);
      const time=hit-j*5;
      g.line(trace(time),trace(time-5),.67-j*.052,0xe9b8cb,lashReach(hit)*(1-j/12)*.76);
    }
  }
  if(a===0&&hit> -148&&hit<330){
    const u=ease((hit+148)/478),r=shapes[0].r;
    const theta=facing+2.56*(u-.4);
    for(let j=0;j<15;j++){
      const h=6;
      g.line(polar(pose,r,theta-j*.071,h),polar(pose,r,theta-(j+1)*.071,h),.9-j*.04,
        0xffecca,Math.sin(PI*u)*(1-j/15));
    }
  }
  if(a===4&&hit>=0&&hit<460){
    const u=hit/460;
    for(let j=0;j<68;j++){
      const theta=j*PI*2/68,r=8+17*ease(Math.min(1,u*2))+sin(j*45);
      g.dot(polar(pose,r,theta,1+2.6*sin(PI*u)),1+j%3*.42,j%2?0xd59361:0xffe2a2,1-u);
    }
  }
}
