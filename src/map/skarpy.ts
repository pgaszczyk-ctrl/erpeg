import type { Terrain } from './terrain';

// A 512 px chunk uses a 67 × 67 grid, including a one-cell halo.
// The game uses 1.92 map pixels per metre and two generator pixels per map pixel.
export function profil(t:Terrain, x:number, y:number, size:number, scale:number) {
  const step=8, w=size/step+3, z=new Float32Array(w*w);
  let min=Infinity, max=-Infinity;
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const a=t.heightAt(x+(i-1)*step,y+(j-1)*step);
    z[j*w+i]=a;
    if(a<min)min=a;
    if(a>max)max=a;
  }
  return max-min>=2?{z,w,step,scale}:undefined;
}

const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function noise(x:number,y:number) {
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

function facet(x:number,y:number) {
  let a=10,b=10,q=0,vx=0,vy=0;
  const ix=Math.floor(x),iy=Math.floor(y);
  for(let i=ix-1;i<=ix+1;i++)for(let j=iy-1;j<=iy+1;j++){
    const dx=x-i-.14-.72*noise(i+627,j),dy=y-j-.14-.72*noise(i,j-226);
    const d=Math.max(Math.abs(dx)*.87,Math.abs(dy)*.87,(Math.abs(dx)+Math.abs(dy))*.67);
    if(d<a){b=a;a=d;q=noise(i+224,j+373);vx=dx;vy=dy;}else if(d<b)b=d;
  }
  return (b-a<.033?.48:vy<-.24&&b-a<.115?1.46:vy>.27?.71:vx<-.10?1.14:vx>.22?.8:1)*(.78+.46*q);
}

// World coordinates keep the cracks continuous across chunk seams.
function stone(x:number,y:number) {
  const u=x+.37*y+12*Math.sin(y*.022+x*.012)+4*Math.sin(.061*x+.025*y)+1.4*Math.sin(y*.33+x*.055);
  const v=y-.37*x+11*Math.sin(.038*x)+6*Math.sin(.075*x)+5*Math.sin(.052*y+.04*x);
  return .37*facet(u/48,v/66)+.2*facet((u+15)/14,(v-7)/11)+.43*facet((u+28)/97,(v-40)/110);
}

/** Worker pass on ground only, before structures, trunks, bridges and shadows. */
export function skarpy(p:NonNullable<ReturnType<typeof profil>>,px:Uint32Array,n:number,
  x0:number,y0:number,kind:(x:number,y:number)=>string|null) {
  const {w,z,step,scale}=p, d=step*2;
  const shade=new Float32Array(z.length).fill(1),cliff=new Float32Array(z.length);
  for(let j=1;j<w-1;j++)for(let i=1;i<w-1;i++){
    const k=j*w+i,h=z[k],a=z[k-1],b=z[k+1],c=z[k-w],e=z[k+w];
    if(!Number.isFinite(h+a+b+c+e))continue;
    const gx=(b-a)*scale/(step*2), gy=(e-c)*scale/(step*2);
    const slope=Math.hypot(gx,gy), high=h>1000;
    const ao=clamp(((a+b+c+e)*.25-h)/(high?1.8:1.05));
    const sun=(gx*.69+gy*.48)/Math.hypot(.32,slope);
    shade[k]=Math.max(.45,Math.min(1.32,1+sun*(1-.55*clamp(slope))-.29*ao));
    cliff[k]=clamp((slope-(high?.40:.245))/(high?.29:.19));
  }
  // Skip almost level blocks. Interpolate the lighting, never the material mask.
  for(let by=0;by<n;by+=d)for(let bx=0;bx<n;bx+=d){
    const k=(1+by/d)*w+1+bx/d;
    const raw=shade[k], right=shade[k+1], down=shade[k+w], diag=shade[k+w+1];
    if(Math.max(Math.abs(raw-1),Math.abs(right-1),Math.abs(down-1),Math.abs(diag-1))<.035 &&
       !(cliff[k]+cliff[k+1]+cliff[k+w]+cliff[k+w+1]))continue;
    const high=z[k]>1000;
    for(let j=0;j<d;j++){
      const v=j/d,f0=raw*(1-v)+down*v,df=(right*(1-v)+diag*v-f0)/d;
      const t0=cliff[k]*(1-v)+cliff[k+w]*v,dt=(cliff[k+1]*(1-v)+cliff[k+w+1]*v-t0)/d;
      const y=y0+by+j;
      for(let i=0;i<d;i++){
        const x=x0+bx+i,o=(by+j)*n+bx+i,c=px[o],r=kind(x,y);
        if(!r||r==='woda'||r==='plycizna')continue;
        let f=f0+df*i, mix=t0+dt*i,br=0;
        if(r!=='trawa'&&r!=='laka'&&r!=='park'&&r!=='las_lisciasty'&&r!=='las_iglasty'&&r!=='skala'&&r!=='zarosla'&&r!=='piasek'){
          mix=0;f=.68+.32*f;
        }
        if(mix>.02){
          const t=noise(x>>1,y>>1);
          br=stone(x,y)*(.86+.25*t)*(.44+.56*f);
          mix=clamp(1.34*mix+(t-.5)*.24);
        }else mix=0;
        const a=f*(1-mix),b=br*mix;
        const red=Math.min(255,(c&255)*a+b*(high?142:170));
        const green=Math.min(255,((c>>>8)&255)*a+b*(high?144:120));
        const blue=Math.min(255,((c>>>16)&255)*a+b*(high?153:71));
        px[o]=(c&0xff000000)|(blue<<16)|(green<<8)|red;
      }
    }
  }
}
