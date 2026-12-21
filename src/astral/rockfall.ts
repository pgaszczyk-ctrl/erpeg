import {ease} from './motion';
import type {Point} from './cave';
import type {V,Brush} from './effects';

const {sin,cos,PI}=Math;
const rand=(i:number)=>{const a=sin(177.132*i+37.47)*43758.5453;return a-Math.floor(a)};
type Face=[number,number,number];
const palette=[0x302339,0x443347,0x594252,0x705568,0x876b78,0xa38887,0xbca39b,0xdac3a5];
// Each boulder has three uneven strata. Connect opposing edges of adjacent
// strata and vary the position of the caps, fracture, profile and spin.
function stone(seed:number){
  const pts:V[]=[],faces:Face[]=[];
  const n=6+seed%3,w=.87+.31*rand(seed),h=.73+.52*rand(seed+73);
  for(let level=0;level<3;level++){
    const r=[.68,1,.62][level],d=seed*117+level*21;
    for(let i=0;i<n;i++){
      const a=i*PI*2/n+.35*rand(d+i),k=r*(.72+.47*rand(d+i+8));
      pts.push([cos(a)*w*k+.34*(rand(d+89)-.5),((level-1)*.7+.35*(rand(d+i+16)-.5))*h,sin(a)*k]);
      const j=level*n+i,l=level*n+(i+1)%n;
      if(level<2)faces.push([j,j+n,l],[l,j+n,l+n]);
      if(level===0)faces.push([l,3*n,j]);
      if(level===2)faces.push([j,3*n+1,l]);
    }
  }
  pts.push([-.18,-.91*h,0],[.09,1.02*h,.21]);
  return {pts,faces};
}
const stones=Array.from({length:7},(_,i)=>stone(i+1));
type Project=(x:number,y:number)=>V;
function boulder(g:Brush,i:number,u:number,at:Project){
  const {pts,faces}=stones[i],angle=i*1.9+(i%2?1:-1)*u*(1.9+.43*(i%3)),b=.83*i-1.6*u;
  const r=4.28+i%3*.26,ca=cos(angle),sa=sin(angle),cb=cos(b),sb=sin(b);
  const local=pts.map(([x,y,z]):V=>{
    const a=ca*x+sa*z,d=ca*z-sa*x;
    return [r*a,r*(cb*y-sb*d),r*(sb*y+cb*d)];
  });
  const points=local.map(([x,y])=>at(x,y));
  // Orthographic projection and flat normals in camera space.
  const visible:{depth:number;tri:Face;color:number;light:number}[]=[];
  for(const tri of faces){
    const [j,k,l]=tri,[x,y,z]=local[j],v=local[k],w=local[l];
    const ax=v[0]-x,ay=v[1]-y,az=v[2]-z,bx=w[0]-x,by=w[1]-y,bz=w[2]-z;
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    if(nz<=0)continue;
    const light=(-.52*nx+.78*ny+.35*nz)/Math.hypot(nx,ny,nz);
    const color=palette[Math.min(7,Math.max(0,Math.floor(3.1+light*4.6+rand(i+j)*.5)))];
    visible.push({depth:z+v[2]+w[2],tri,color,light});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  for(const {tri:[j,k,l],color,light} of visible){
    g.tri(points[j],points[k],points[l],color,1);
    if(light>.7)g.line(points[j],points[k],.17,0xf2cfab,.73);
    if((j+2*k+i)%5===0)g.line(points[k],points[l],.21,0x2a1c33,.69);
  }
}
// Irregular triangular slabs split along a lighter cleavage plane.
function chip(g:Brush,at:Project,r:number,a:number,alpha:number){
  const c=cos(a)*r,s=sin(a)*r;
  const p=at(-1.03*c,-1.03*s),q=at(.17*c-.83*s,.17*s+.83*c);
  const t=at(c+.2*s,s-.2*c),v=at(-.24*c+.52*s,-.24*s-.52*c);
  const e=at(-.68*c-.53*s,-.68*s+.53*c),b=at(.15*c-.16*s,.15*s+.16*c);
  g.tri(p,e,b,0x806778,alpha);
  g.tri(e,q,b,cos(a)>.2?0xc1a692:0x967582,alpha);
  g.tri(b,q,t,0x755765,alpha);
  g.tri(b,t,v,0x51384b,alpha);
  g.tri(p,b,v,0x38283c,alpha);
}
export function rockfall(g:Brush,p:Point,i:number,hit:number,right:Point){
  if(hit< -960||hit>1030)return;
  const u=Math.min(1,(hit+960)/960),h=3.36+(1-u*u)*(37+rand(i+91)*6);
  const at=(x:number,z:number):V=>[p.x+x*right.x,p.y+x*right.y,z];
  const seed=239*i;
  if(hit<0){
    // Falling chips detach, rotate and trail the parent in the air.
    for(let j=0;j<9;j++){
      const d=seed+11*j,f=(u*1.8+rand(d))%1;
      const x=(j%2?1:-1)*(2.2+rand(d+2)*3.2+f*2.7),z=h+f*(7+11*rand(d+4))-1.3;
      chip(g,(dx,dz)=>at(x+dx,z+dz),.3+rand(d+1)*.81,2*j+f*5,(1-f*f)*ease(u*8));
    }
    boulder(g,i,u,(x,z)=>at(x,z+h));
    return;
  }
  const fade=1-ease((hit-658)/372);
  // Individual ballistic fragments, one damped bounce, then settling rubbly chips.
  for(let j=0;j<13;j++){
    const id=seed+j*10,theta=j*2.39996+i*.91,speed=rand(id+1),life=300+rand(id+2)*330;
    const age=hit/life,air=Math.min(age,1),bounce=Math.max(0,Math.min(1,(age-1)/.42));
    const radius=(j<5?1.25+rand(id+5)*1.03:.32+.54*rand(id+6));
    const reach=1+(4+speed*5)*(air+.23*bounce);
    const z=radius*.58+(4+7*rand(id+4))*(4*air*(1-air)+.68*bounce*(1-bounce));
    const centre:V=[p.x+cos(theta)*reach,p.y+sin(theta)*reach,z];
    const map:Project=(x,y)=>[centre[0]+right.x*x,centre[1]+right.y*x,centre[2]+y];
    chip(g,map,radius,theta+(air+.22*bounce)*(j%2?-6:5),fade);
    if(age<.88&&j%2===0)g.dot(map(-.42,.84),.21,0xffd498,1-age);
  }
}
