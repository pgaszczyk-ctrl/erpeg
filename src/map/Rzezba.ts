import Phaser from 'phaser';
import type { Terrain } from './terrain';
import { rotate } from './obrot';
import { efektGorWlaczony } from '../ustawieniaGracza';

type Image = Phaser.GameObjects.Image;
type Context = Phaser.Renderer.WebGL.DrawingContext;
type Point = {x:number;y:number};
const PAD=64;

// Reduce steep gradients towards zero on both sides. A one-way clamp carries
// the previous point's displacement downhill and makes paths look elastic.
function limit(v:Float32Array,w:number,h:number,step:number){
  const max=.105*step;
  const bound=(a:number,b:number)=>a>0?Math.min(a,Math.max(0,b)+max):Math.max(a,Math.min(0,b)-max);
  for(let y=0;y<h;y++){
    const start=y*w,end=start+w;
    for(let i=start+1;i<end;i++)v[i]=bound(v[i],v[i-1]);
    for(let i=end-2;i>=start;i--)v[i]=bound(v[i],v[i+1]);
  }
  for(let i=w;i<w*h;i++)v[i]=bound(v[i],v[i-w]);
  for(let i=w*h-w-1;i>=0;i--)v[i]=bound(v[i],v[i+w]);
}

const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
// Phaser MULTIPLY_TWO mixes the existing colour with cool grey in the
// normal quad batch. No extra pass, noise animation or full-screen blur.
const multiply=new Uint32Array(256),grey=new Uint32Array(256);
for(let f=0;f<=255;f++){
  grey[f]=(Math.round(f*.67)<<16)|(Math.round(f*.69)<<8)|Math.round(f*.71);
  // Phaser 4.2 blends two endpoints by the source channel. Both contain
  // fog, and the difference between them is exactly the retained contrast.
  multiply[f]=grey[f]+(255-f)*0x010101;
}

// A first frame or a turn can precede the neighbouring chunk. Limit only the
// displacement that would pull its pixels into view. This smooth bound is a
// function of distance, independent of tile readiness, with no change on load.
// Its two partial derivatives sum to at most one, preserving the slope limit.
function contained(d:number,position:number,low:number,high:number){
  const room=.39*(d>0?position-low:high-position);
  return room>0 ? d*room/Math.sqrt(room*room+d*d) : 0;
}

/** A continuous terrain mesh shared by the visible chunks. The game still draws
 * the original textures in Phaser's ordinary quad batch, with no camera filter,
 * offscreen color buffer, per-pixel height lookup or per-frame texture upload. */
export class Rzezba {
  active=false;
  // Compare identical demo views without overwriting the user's saved preference.
  private readonly preview=(()=>{
    const query=new URLSearchParams(location.search);
    if(!['rury','kasprowy'].includes(query.get('makieta')??''))return;
    const value=query.get('paralaksa');
    return value==='1'?true:value==='0'?false:undefined;
  })();
  private step=16;
  private x0=0;
  private y0=0;
  private w=0;
  private h=0;
  private dx=new Float32Array(0);
  private dy=new Float32Array(0);
  private scale=new Float32Array(0);
  private haze=new Uint8Array(0);
  private rise=new Float32Array(0);
  private readonly faded:Image[]=[];
  private readonly tint={
    tintEffect:Phaser.TintModes.MULTIPLY_TWO,
    tintTopLeft:0,tintTopRight:0,tintBottomLeft:0,tintBottomRight:0,
    tint2TopLeft:0,tint2TopRight:0,tint2BottomLeft:0,tint2BottomRight:0
  };
  private field=new Map<number,number>();
  private revision=-1;
  private last='';
  private readonly uv={u0:0,v0:0,u1:1,v1:1};
  private readonly patch={quad:new Float32Array(8)};
  private readonly offset={x:0,y:0,scale:1,fog:0};
  private readonly original=new Map<Image,unknown>();

  constructor(private scene:Phaser.Scene,private t:Terrain){}

  update(q:number,hx:number,hy:number){
    const c=this.scene.cameras.main,v=c.worldView;
    if(!v.width || !v.height || !(this.preview??efektGorWlaczony())){
      this.active=false;this.last='';return;
    }
    // Both resolutions divide a 512 px chunk exactly. Work is bounded by the
    // viewport, not by the number of loaded or prefetched chunks.
    const step=v.width*v.height>330000?32:16;
    const x0=Math.floor((v.x-PAD)/step)*step,y0=Math.floor((v.y-PAD)/step)*step;
    const w=2+Math.ceil((v.width+2*PAD)/step),h=2+Math.ceil((v.height+2*PAD)/step);
    const key=[q,hx,hy,v.x,v.y,v.width,v.height,step,this.t.revision].join(',');
    if(key===this.last)return;
    this.last=key;
    if(this.revision!==this.t.revision || this.field.size>24000){
      this.field.clear();this.revision=this.t.revision;
    }
    const hp=this.t.heightAt(hx,hy);
    if(!Number.isFinite(hp)){this.active=false;return;}
    this.step=step;this.x0=x0;this.y0=y0;this.w=w;this.h=h;
    if(this.dx.length<w*h){
      this.dx=new Float32Array(w*h);this.dy=new Float32Array(w*h);this.scale=new Float32Array(w*h);
      this.haze=new Uint8Array(w*h);this.rise=new Float32Array(w*h);
    }
    const {dx,dy,scale,haze,rise}=this;
    const up=rotate(0,-1,-q);
    // A broad transition from lowland banks to the much steeper mountain profile.
    const alpine=Math.max(0,Math.min(1,(hp-500)/500)),range=12+26*alpine;
    const fogRange=8+18*alpine;
    let extent=0;
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
      const x=x0+i*step,y=y0+j*step,id=x*1e7+y;
      let a=this.field.get(id);
      if(a===undefined){a=this.t.heightAt(x,y);this.field.set(id,a);}
      rise[k]=Number.isFinite(a)?a-hp:0;
    }
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
      const rx=x0+i*step-hx,ry=y0+j*step-hy,z=rise[k];
      const r2=rx*rx+ry*ry;
      // All corners of the cell under the player stay neutral. This also
      // avoids moving the whole valley to compensate for sub-cell drift.
      const near=smooth((Math.sqrt(r2)-step*1.42)/(step+16));
      const drop=Math.max(0,-z-1.5);
      haze[k]=Math.round(115*near*drop*drop/(drop*drop+fogRange*fogRange));
      dx[k]=dy[k]=0;scale[k]=1;
      extent=Math.max(extent,haze[k]/8);
      if(z<=0 || !near)continue;
      // Keep every triangle that touches lower ground flat, including the
      // shared diagonal. Ease into the uphill effect over the first metres.
      const left=i?1:0,right=i<w-1?1:0,top=j?w:0,bottom=j<h-1?w:0;
      const low=Math.min(z,rise[k-left],rise[k+right],rise[k-top],rise[k+bottom],
        rise[k-top-left],rise[k+bottom+right]);
      if(low<=0)continue;
      const factor=Math.tanh(z/range)*near*smooth(low/3);
      const zoom=.078*factor,lift=(8+4*alpine)*factor;
      const shift=zoom/Math.sqrt(1+r2/18000);
      dx[k]=contained(rx*shift+up.x*lift,rx+hx,v.x,v.right);
      dy[k]=contained(ry*shift+up.y*lift,ry+hy,v.y,v.bottom);
      scale[k]=1+zoom;
      extent=Math.max(extent,Math.abs(dx[k]),Math.abs(dy[k]));
    }
    this.active=extent>.1;
    if(!this.active)return;
    limit(dx,w,h,step);limit(dy,w,h,step);
  }

  // Phaser's triangle strip joins top left to bottom right. Use the same
  // barycentric coordinates for props, combat labels, clicks and quest markers.
  delta(x:number,y:number){
    const out=this.offset;
    const u=(x-this.x0)/this.step,v=(y-this.y0)/this.step,i=Math.floor(u),j=Math.floor(v);
    if(!this.active || i<0 || j<0 || i>=this.w-1 || j>=this.h-1){
      out.x=out.y=0;out.scale=1;out.fog=0;return out;
    }
    const a=u-i,b=v-j,l=j*this.w+i,r=l+this.w+1,m=l+(a>b?1:this.w);
    const A=1-Math.max(a,b),B=Math.abs(a-b),C=Math.min(a,b);
    out.x=A*this.dx[l]+B*this.dx[m]+C*this.dx[r];
    out.y=A*this.dy[l]+B*this.dy[m]+C*this.dy[r];
    out.scale=A*this.scale[l]+B*this.scale[m]+C*this.scale[r];
    out.fog=Math.round(A*this.haze[l]+B*this.haze[m]+C*this.haze[r]);
    return out;
  }

  source(x:number,y:number):Point {
    let a=x,b=y;
    // The bounded gradient is a contraction. This runs only for pointer input.
    for(let n=0;this.active && n<42;n++){
      const d=this.delta(a,b),nx=x-d.x,ny=y-d.y;
      if(Math.abs(nx-a)+Math.abs(ny-b)<.0001)return {x:nx,y:ny};
      a=nx;b=ny;
    }
    return {x:a,y:b};
  }

  // Swap the submitter for this camera draw only. The underlying textures,
  // culling, visibility, blend state and draw order remain Phaser's.
  attach(im:Image){
    const nodes=im.customRenderNodes as Record<string,unknown>;
    this.original.set(im,nodes.Submitter);
    nodes.Submitter=this;
  }
  scenery(im:Image,fog:number){
    if(im.isTinted)return;
    im.setTint(multiply[fog]).setTint2(grey[fog]).setTintMode(Phaser.TintModes.MULTIPLY_TWO);
    this.faded.push(im);
  }
  restore(){
    for(const im of this.faded)im.clearTint();
    this.faded.length=0;
    for(const [im,old] of this.original){
      const nodes=im.customRenderNodes as Record<string,unknown>;
      if(old)nodes.Submitter=old;else delete nodes.Submitter;
    }
    this.original.clear();
  }

  run(ctx:Context,im:Image){
    const {x0,y0,step,w,h,dx,dy,uv,patch,tint,haze}=this;
    const m=ctx.camera!.getViewMatrix(!ctx.useCanvas);
    const submit=(im.defaultRenderNodes as Record<string,unknown>).Submitter as {
      run(ctx:Context,im:Image,parent:null,element:number,texture:object,transform:object,tinter?:object):void;
    };
    const texture={frame:im.frame,uvSource:uv};
    const width=im.displayWidth,height=im.displayHeight;
    // Phaser canvas frames have v0=1 and v1=0. Preserve the frame orientation.
    const {v0,v1,u0,u1}=im.frame;
    const view=ctx.camera!.worldView;
    const xmin=view.x,xmax=view.right,ymin=view.y,ymax=view.bottom;
    const tile=im.texture.key.startsWith('chunk-');
    // Night / fog textures have a moving origin. Extend their outer texel
    // through the margin so a shifted edge never uncovers a strip of ground.
    const l=tile?Math.max(0,(im.x-x0)/step):0,r=tile?Math.min(w-1,(im.x+width-x0)/step):w-1;
    const t=tile?Math.max(0,(im.y-y0)/step):0,b=tile?Math.min(h-1,(im.y+height-y0)/step):h-1;
    const quad=patch.quad;
    const vertex=(k:number,x:number,y:number,o:number)=>{
      x+=dx[k];y+=dy[k];
      quad[o]=m.a*x+m.c*y+m.e;quad[o+1]=m.b*x+m.d*y+m.f;
    };
    for(let j=t;j<b;j++){
      const y=y0+j*step;
      uv.v0=v0+(v1-v0)*Math.max(0,Math.min(1,(y-im.y)/height));
      uv.v1=v0+(v1-v0)*Math.max(0,Math.min(1,(y+step-im.y)/height));
      for(let i=l;i<r;i++){
        const x=x0+i*step,k=j*w+i;
        // Cull only after displacement. Adjacent cells share vertices even across textures.
        if(x+Math.max(dx[k+1],dx[k+w+1])+step<xmin || x+Math.min(dx[k],dx[k+w])>xmax ||
           y+Math.max(dy[k+w],dy[k+w+1])+step<ymin || y+Math.min(dy[k],dy[k+1])>ymax)continue;
        uv.u0=u0+(u1-u0)*Math.max(0,Math.min(1,(x-im.x)/width));
        uv.u1=u0+(u1-u0)*Math.max(0,Math.min(1,(x+step-im.x)/width));
        vertex(k,x,y,0);vertex(k+w,x,y+step,2);
        vertex(k+w+1,x+step,y+step,4);vertex(k+1,x+step,y,6);
        if(tile && (haze[k]|haze[k+1]|haze[k+w]|haze[k+w+1])){
          // SubmitterQuad expects packed primary alpha and plain secondary RGB.
          const a=haze[k],b=haze[k+1],c=haze[k+w],d=haze[k+w+1];
          tint.tintTopLeft=0xff000000|multiply[a];tint.tint2TopLeft=grey[a];
          tint.tintTopRight=0xff000000|multiply[b];tint.tint2TopRight=grey[b];
          tint.tintBottomLeft=0xff000000|multiply[c];tint.tint2BottomLeft=grey[c];
          tint.tintBottomRight=0xff000000|multiply[d];tint.tint2BottomRight=grey[d];
          submit.run(ctx,im,null,0,texture,patch,tint);
        }else submit.run(ctx,im,null,0,texture,patch);
      }
    }
  }
}
