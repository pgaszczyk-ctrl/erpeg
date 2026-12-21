// Orthographic software raster for the animated boss. No second WebGL context.
// Same coordinates, north-west light, camera elevation, ink and ramps as rysownik.
import {E,rampa} from '../chibi/rysownik';
export type V=[number,number,number];
export type Pose={roar?:number;walk:boolean;lift:number;wind:number;slam:number;facing:number;hit?:number;weight?:number;turn?:import('./motion').Pivot;impact?:import('./motion').Impact};
export const frame={w:288,h:250,feet:169,height:120};
const {w:W}=frame,unit=5,ce=Math.cos(E),se=Math.sin(E);
const ink=0xff241a1e;
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a:V,s:number):V=>[s*a[0],s*a[1],s*a[2]];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=(a:V)=>mul(a,1/(Math.sqrt(a[0]**2+a[1]**2+a[2]**2)||1));
export const mix=(a:V,b:V,t:number):V=>add(a,mul(sub(b,a),t));
const palette=new Map<string,number[]>();
function ramp(h:string){
  let list=palette.get(h);
  if(!list){
    const glow=h.startsWith('+');
    list=(rampa(glow?h.slice(1):h) as number[][]).map(([r,g,b])=>(255<<24)|(b<<16)|(g<<8)|r);
    if(glow)list=[list[2],list[2],list[3],list[3]];
    palette.set(h,list);
  }
  return list;
}
const circle=Array.from({length:32},(_,n)=>Array.from({length:n},(_,i)=>[Math.cos(2*Math.PI*i/n),Math.sin(2*Math.PI*i/n)]));
export class Raster {
  private depth:Float32Array;
  private rgba:Uint8ClampedArray<ArrayBuffer>;
  private pixels:Uint32Array;
  constructor(private view=frame){
    const count=W*view.h;
    this.depth=new Float32Array(count);
    this.rgba=new Uint8ClampedArray(count*4);
    this.pixels=new Uint32Array(this.rgba.buffer);
  }
  private sn=0;
  private cs=1;
  begin(facing:number){
    this.sn=Math.cos(facing);this.cs=Math.sin(facing);
    this.depth.fill(-1000);this.pixels.fill(0);
  }
  // Local yaw, pitch and roll above an anchored pelvis.
  private joint?: (p:V)=>V;
  articulate(yaw=0,pitch=0,roll=0,hip=0,shift=0,push=0){
    if(!(yaw||pitch||roll||shift||push)){this.joint=undefined;return}
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
    this.joint=([x,y,z])=>{
      const a=cy*x-sy*z,b=sy*x+cy*z,h=(y-hip)*cp-b*sp;
      return [shift+a*cr-h*sr,hip+a*sr+h*cr,push+b*cp+(y-hip)*sp];
    };
  }
  private project(p:V):V{
    if(this.joint)p=this.joint(p);
    const x=p[0]*this.cs+p[2]*this.sn,z=p[2]*this.cs-p[0]*this.sn;
    return [W/2+x*unit,this.view.feet+(z*se-p[1]*ce)*unit,(p[1]*se+z*ce)*unit];
  }
  private tri(a:V,b:V,c:V,color:number[]){
    const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],z=b[2]-a[2],k=c[2]-a[2];
    const det=u*t-v*s;
    if(Math.abs(det)<.001)return;
    const dx=(z*t-v*k)/det,dy=(u*k-z*s)/det;
    // The visible normal has positive camera depth, even on a two-sided wing.
    const l=(.5*dx+(.62*ce-.6*se)*dy+.62*se+.6*ce)/Math.sqrt(1+dx*dx+dy*dy);
    const rgb=color[l<-.15?0:l<.30?1:l<.72?2:3];
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
    const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(this.view.h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
    const sign=det<0?-1:1;
    for(let y=y0;y<=y1;y++){
      const ry=y+.5-a[1];
      for(let x=x0;x<=x1;x++){
        const rx=x+.5-a[0],p=(rx*t-ry*s)*sign,q=(ry*u-rx*v)*sign;
        if(p<0||q<0||p+q>det*sign+.0001)continue;
        const d=a[2]+dx*rx+dy*ry,i=y*W+x;
        if(d>this.depth[i]){this.depth[i]=d;this.pixels[i]=rgb}
      }
    }
  }
  face(a:V,b:V,c:V,h:string){this.tri(this.project(a),this.project(b),this.project(c),ramp(h))}
  private strip(a:V[],b:V[],h:string){
    const col=ramp(h);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      this.tri(a[i],b[i],b[j],col);this.tri(a[i],b[j],a[j],col);
    }
  }
  ball(p:V,r:V,h:string,tilt=0,n=12){
    const st=Math.sin(tilt),ct=Math.cos(tilt),steps=n/2;
    let last:V[]=[];
    for(let k=0;k<=steps;k++){
      const f=Math.PI*(k/steps-.5),q=Math.cos(f),y=r[1]*Math.sin(f);
      const row=circle[n].map(([a,b])=>{
        const x=r[0]*a*q;
        return this.project([p[0]+x*ct-y*st,p[1]+x*st+y*ct,p[2]+b*q*r[2]]);
      });
      if(k)this.strip(last,row,h);
      last=row;
    }
  }
  // Parallel transport keeps a swept horn's ridges and metal bands continuous.
  tube(points:V[],radii:number[],h:string|string[],n=8){
    let last:V[]=[],side:V=[0,0,1];
    for(let k=0;k<points.length;k++){
      const p=points[k],t=norm(sub(points[k+1]??p,points[k-1]??p));
      if(Math.abs(t[0]*side[0]+t[1]*side[1]+t[2]*side[2])>.98)side=Math.abs(t[1])>.8?[1,0,0]:[0,1,0];
      const up=norm(cross(t,side));side=cross(up,t);
      const r=radii[k],row=circle[n].map(([a,b])=>this.project([
        p[0]+r*(a*side[0]+b*up[0]),p[1]+r*(a*side[1]+b*up[1]),p[2]+r*(a*side[2]+b*up[2])
      ]));
      if(k)this.strip(last,row,typeof h==='string'?h:h[k-1]);
      last=row;
    }
  }
  end(){
    const d=this.depth,px=this.pixels;
    for(let y=1;y<this.view.h-1;y++)for(let i=y*W+1;i<(y+1)*W-1;i++){
      const near=Math.max(d[i-1],d[i+1],d[i-W],d[i+W]);
      if(near<-900)continue;
      if(d[i]<-900)px[i]=ink;
      else if(near-d[i]>unit*1.52)px[i]=0xff000000|((px[i]>>>1)&0x7f7f7f);
    }
    return this.rgba;
  }
}
