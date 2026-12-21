import {bend,ease,thickness,type Shape} from './motion';
import type {Point} from './cave';
import type {Brush,V} from './effects';

const {cos,sin,PI}=Math;
const lerp=(a:V,b:V,t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const raise=(p:V,d:number):V=>[p[0],p[1],p[2]+d];
export function tendril(g:Brush,s:Shape,ms:number,right:Point,aspect:number){
  if(ms< -665||ms>=435)return;
  const a=s.angle!,i=s.strand!,phase=i*2.39,dx=cos(a),dy=sin(a);
  const coil=ease((ms+665)/410),open=ease((ms+224)/224),close=ease((ms-82)/353);
  const strength=coil*(1-close),length=(7+45*open)*(1-close);
  const lit=open*(1-ease((ms-15)/385));
  const flex=1-open+close,clock=ms*.009+phase;
  function spine(t:number):V{
    const x=length*t;
    const y=bend(s,x)+flex*t*4.4*sin(clock*.76+t*5.7);
    const z=4.2+7.6*(1-t)**4+1.53*sin(clock*.6+t*12)*sin(PI*t)+flex*t*(6+4*sin(clock+t*3));
    return [s.o.x+dx*x-dy*y,s.o.y+dy*x+dx*y,z];
  }
  const n=6+Math.round(24*open*(1-close)),spinePts:V[]=[];
  for(let k=0;k<=n;k++)spinePts.push(spine(k/n));
  // Weld tapered cross sections in the viewing plane. All layers share a spine.
  const normals=spinePts.map((p,k):V=>{
    const a=spinePts[Math.max(0,k-1)],b=spinePts[Math.min(n,k+1)];
    const x=b[0]-a[0],y=b[1]-a[1],h=x*right.x+y*right.y;
    const v=b[2]-a[2]-aspect*(y*right.x-x*right.y),d=Math.hypot(h,v)||1;
    return [-right.x*v/d,-right.y*v/d,h/d];
  });
  const point=(k:number,r:number):V=>{
    const p=spinePts[k],v=normals[k];
    return [p[0]+r*v[0],p[1]+r*v[1],p[2]+r*v[2]];
  };
  const outer:V[]=[],inner:V[]=[],vein:V[]=[];
  for(let k=0;k<=n;k++){
    const t=k/n;
    const pulse=.92+.13*cos(16*t-clock)+.09*sin(24*t+phase);
    const w=2.43*thickness(t)*pulse*strength;
    const l=point(k,-w),r=point(k,w),mid=point(k,w*(.12+.22*sin(t*16-clock)));
    if(k){
      const j=k-1;
      g.tri(outer[j],l,inner[j],0x620d35,1);
      g.tri(inner[j],l,r,0x620d35,1);
      g.tri(vein[j],mid,inner[j],0xe01645,1);
      g.tri(inner[j],mid,r,0xe01645,1);
      g.line(vein[j],mid,Math.max(.09,.31*w),0xff6677,.96);
      if(k%7<3)g.line(outer[j],l,.19,0xc353c1,.87);
    }
    outer.push(l);inner.push(r);vein.push(mid);
  }
  // Wisps peel off the main strand and trail the lash.
  for(const start of [.27,.63]){
    const side=sin(phase+start*6)>0?1:-1;
    let last=spine(start);
    for(let j=1;j<=7;j++){
      const u=j/7,k=Math.floor((start+u*.195)*n);
      const next=point(k,side*(3.25*sin(u*2.7)+.77*u)*open);
      g.line(last,next,(1.2-.15*j)*strength,j<4?0xb51748:0xff385e,lit);
      last=next;
    }
  }
  const tip=spinePts[n],size=(1.34+.42*cos(clock))*strength;
  g.dot(tip,size*2.1,0xc22389,.115);
  g.dot(tip,size*1.1,0xf91755,.22);
  const a1=n-2,b1=n-1;
  g.tri(spinePts[a1],point(b1,1.03*size),tip,0xe7164c,1);
  g.tri(spinePts[a1],point(b1,-.5*size),tip,0xff496a,1);
  g.line(spinePts[b1],tip,.35*strength,0xffbab8,1);
  for(let j=0;j<5;j++){
    const t=(j*.23+ms*.0014+2)%1,p=spine(t);
    const d=sin(j*3.6+clock)*2.65;
    g.dot([p[0]-dy*d,p[1]+dx*d,p[2]+3*cos(j*2.1+clock)],.17+.28*lit,0xff4961,strength*.93);
  }
}

export type Drain={seq:number;start:number;from:Point;before:number;after:number};
export function leechReport(d:Drain|undefined){
  if(!d)return undefined;
  return {seq:d.seq,...d.from,before:d.before,after:d.after};
}
export function recordDrain(seq:number,now:number,from:Point,hpBefore:number,hpAfter:number):Drain|undefined{
  if(hpAfter<hpBefore)return {seq,start:now,from:{x:from.x,y:from.y},before:hpBefore,after:Math.max(0,hpAfter)};
}
// Only the party ledger changes boss HP. The animation never applies a second heal.
export function droplets(g:Brush,from:Point,to:Point,age:number,right:Point={x:1,y:0}){
  if(age<0||age>1030)return;
  const source:V=[from.x,from.y,3.8],chest:V=[to.x,to.y,13.4];
  for(let j=0;j<7;j++){
    const t=(age-j*52)/650;
    if(t<0||t>=1)continue;
    const alpha=1-ease((t-.86)/.14),r=(.73+.31*cos(j*4.5))*alpha*ease(t/.065);
    function trace(u:number):V{
      const k=u*u*(2-u),p=lerp(source,chest,k);
      const d=sin(PI*u)*sin(j*2.4+u*3.2)*4;
      return [p[0]+d*right.x,p[1]+d*right.y,p[2]+(5+3*sin(j*2.4))*sin(PI*u)];
    }
    const p=trace(t),tail=trace(Math.max(0,t-.11));
    g.dot(p,r*2.2,0xf61560,.21*alpha);
    const rim:V=[right.x*r*.74,right.y*r*.74,0];
    const l:V=[p[0]-rim[0],p[1]-rim[1],p[2]+r*.69],h:V=[p[0]+rim[0],p[1]+rim[1],p[2]-r*.69];
    g.tri(tail,l,h,0xea1747,.88*alpha);
    g.dot(p,r*1.08,0x81032e,alpha);
    g.dot(raise(p,r*.14),r*.84,0xff1846,alpha);
    g.dot(raise(p,r*.5),r*.36,0xffcfbb,alpha);
  }
  const pulse=sin(PI*ease((age-490)/540));
  if(pulse>0){
    g.dot(chest,3.2*pulse,0xf70055,.25*pulse);
    g.dot(chest,1.48*pulse,0xff3054,.69*pulse);
    g.dot(chest,.75*pulse,0xffb3aa,.9*pulse);
  }
}
