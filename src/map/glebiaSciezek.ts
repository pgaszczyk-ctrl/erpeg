import type { Line } from './CityMap';

// Local offsets in sixteenths of a map pixel. Each 16×16 tile with a bank
// has a 5×5 grid. Everything else keeps the coarse ground tessellation.
export const TILE=16, FINE=4;
const N=TILE/FINE+1;
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
const paths=new Set(['path','track','footway','pedestrian']);

export function pathField(lines:Line[],x0:number,y0:number,size:number,width:(l:Line)=>number){
  const stride=size/FINE+1, count=stride*stride;
  const best=new Float32Array(count).fill(Infinity);
  const x=new Int8Array(count), y=new Int8Array(count);
  const nodes=new Map<number,{u:number;v:number;n:number}>();
  for(const l of lines){
    if(!paths.has(l.kind) || l.bridge)continue;
    const r=width(l)/2, reach=r*1.72;
    for(let i=2;i<l.pts.length;i+=2){
      const u=l.pts[i-2]-x0,v=l.pts[i-1]-y0,a=l.pts[i]-x0,b=l.pts[i+1]-y0;
      const du=a-u,dv=b-v,len2=du*du+dv*dv;
      if(len2<.0001)continue;
      for(const [p,q] of [[u,v],[a,b]]){
        if(p< -16||q< -16||p>size+16||q>size+16)continue;
        const id=Math.round(p*5)*10000+Math.round(q*5);
        const j=nodes.get(id);
        if(j)j.n++;else nodes.set(id,{u:p,v:q,n:1});
      }
      const left=Math.max(1,Math.ceil((Math.min(u,a)-reach)/FINE));
      const right=Math.min(stride-2,Math.floor((Math.max(u,a)+reach)/FINE));
      const top=Math.max(1,Math.ceil((Math.min(v,b)-reach)/FINE));
      const bottom=Math.min(stride-2,Math.floor((Math.max(v,b)+reach)/FINE));
      for(let j=top;j<=bottom;j++)for(let k=left;k<=right;k++){
        const sx=k*FINE-u,sy=j*FINE-v,id=j*stride+k;
        const f=Math.max(0,Math.min(1,(sx*du+sy*dv)/len2));
        const dx=sx-du*f,dy=sy-dv*f,d2=dx*dx+dy*dy;
        if(d2>=best[id]||d2>=reach*reach)continue;
        best[id]=d2;
        const t=Math.sqrt(d2)/r;
        const weight=16*smooth((t-.2)/.55)*smooth((1.72-t)/.55);
        x[id]=Math.round(Math.max(-127,Math.min(127,weight*dx)));
        y[id]=Math.round(Math.max(-127,Math.min(127,weight*dy)));
      }
    }
  }
  // Fade to zero at shared junctions. Outer chunk edges are always zero.
  for(const {u,v,n} of nodes.values())if(n>=3){
    for(let j=Math.max(1,Math.ceil((v-15)/FINE));j<stride-1&&j*FINE<=v+15;j++)
      for(let k=Math.max(1,Math.ceil((u-15)/FINE));k<stride-1&&k*FINE<=u+15;k++){
        const id=j*stride+k,fade=smooth((Math.hypot(k*FINE-u,j*FINE-v)-6)/9);
        x[id]=Math.round(x[id]*fade);y[id]=Math.round(y[id]*fade);
      }
  }
  const tiles=new Array<Int8Array|undefined>((size/TILE)**2);
  for(let j=0;j<size/TILE;j++)for(let i=0;i<size/TILE;i++){
    let offsets:Int8Array|undefined;
    for(let b=0;b<N;b++)for(let a=0;a<N;a++){
      const id=(j*(N-1)+b)*stride+i*(N-1)+a;
      if(!x[id]&&!y[id])continue;
      offsets??=new Int8Array(2*N*N);
      offsets[2*(b*N+a)]=x[id];offsets[2*(b*N+a)+1]=y[id];
    }
    tiles[j*(size/TILE)+i]=offsets;
  }
  return tiles;
}

// The chunk pool reuses images. A repaint replaces the closure and its old field.
// Flat areas and players with the effect switched off never build the field.
export const pathFields=new WeakMap<object,()=>ReturnType<typeof pathField>>();
