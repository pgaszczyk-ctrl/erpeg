import Phaser from 'phaser';
import type { Terrain } from './terrain';
import { efektGorWlaczony } from '../ustawieniaGracza';
import { FINE, TILE, pathFields } from './glebiaSciezek';
import { depthShader } from './glebiaShader';
import { OSTROSC } from '../screen';

type Image = Phaser.GameObjects.Image;
type Prop = Image | Phaser.GameObjects.Sprite;
type Context = Phaser.Renderer.WebGL.DrawingContext;
const PAD=64, N=TILE/FINE+1;
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
const grey=new Uint32Array(256);
for(let f=0;f<=255;f++){
  grey[f]=(Math.round(f*.67)<<16)|(Math.round(f*.69)<<8)|Math.round(f*.71);
}
const encode=(size:number)=>Math.max(1,Math.min(255,Math.round(6000/size)));

/** The ground stays at its original XY. The height field only drives local
 * contrast, softness and size. No camera movement, including at the edges. */
export class Rzezba {
  active=false;
  private readonly preview=(()=>{
    const query=new URLSearchParams(location.search);
    if(!['rury','kasprowy'].includes(query.get('makieta')??''))return;
    const value=query.get('paralaksa');
    return value==='1'?true:value==='0'?false:undefined;
  })();
  private readonly shader:boolean;
  private x0=0;
  private y0=0;
  private w=0;
  private h=0;
  private haze=new Uint8Array(0);
  private strength=new Float32Array(0);
  private readonly faded:Prop[]=[];
  private readonly tint={
    tintEffect:Phaser.TintModes.SCREEN,
    tintTopLeft:0,tintTopRight:0,tintBottomLeft:0,tintBottomRight:0,
    tint2TopLeft:0,tint2TopRight:0,tint2BottomLeft:0,tint2BottomRight:0
  };
  private field=new Map<number,number>();
  private revision=-1;
  private last='';
  private readonly uv={u0:0,v0:0,u1:1,v1:1};
  private readonly colors=new Uint32Array(N*N);
  private readonly effects=new Uint32Array(N*N);
  private readonly patch={quad:new Float32Array(8)};
  private readonly offset={x:0,y:0,scale:1,fog:0,amount:0};
  private readonly original=new Map<Image,unknown>();

  /** Strength of the height haze (0..1): lighter in the tropics and at a great waterfall, where it hid the whole view. */
  moc=1;

  constructor(private scene:Phaser.Scene,private t:Terrain){
    this.shader=depthShader(scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer);
  }

  update(hx:number,hy:number){
    const v=this.scene.cameras.main.worldView;
    if(!v.width || !v.height || !(this.preview??efektGorWlaczony())){
      this.active=false;this.last='';return;
    }
    const x0=Math.floor((v.x-PAD)/TILE)*TILE,y0=Math.floor((v.y-PAD)/TILE)*TILE;
    const w=2+Math.ceil((v.width+2*PAD)/TILE),h=2+Math.ceil((v.height+2*PAD)/TILE);
    const key=[hx,hy,x0,y0,w,h,this.t.revision,this.moc].join(',');
    if(key===this.last)return;
    this.last=key;
    if(this.revision!==this.t.revision || this.field.size>24000){
      this.field.clear();this.revision=this.t.revision;
    }
    const hp=this.t.heightAt(hx,hy);
    if(!Number.isFinite(hp)){this.active=false;return;}
    this.x0=x0;this.y0=y0;this.w=w;this.h=h;
    if(this.strength.length<w*h){
      this.haze=new Uint8Array(w*h);this.strength=new Float32Array(w*h);
    }
    // A longer falloff on steep mountains keeps the immediate trail legible.
    const range=8.5+18*smooth((hp-500)/500);
    this.active=false;
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
      const x=x0+i*TILE,y=y0+j*TILE,id=x*1e7+y;
      let a=this.field.get(id);
      if(a===undefined){a=this.t.heightAt(x,y);this.field.set(id,a);}
      const dz=Number.isFinite(a)?a-hp:0;
      const focus=smooth((Math.sqrt((x-hx)**2+(y-hy)**2)-TILE*Math.SQRT2)/TILE);
      const f=focus*smooth((Math.abs(dz)-1.5)/range);
      this.strength[k]=dz<0?-f:f;
      this.haze[k]=Math.round((dz<0?122:84)*f*this.moc);
      if(this.haze[k])this.active=true;
    }
  }

  delta(x:number,y:number){
    const out=this.offset;
    const u=(x-this.x0)/TILE,v=(y-this.y0)/TILE,i=Math.floor(u),j=Math.floor(v);
    if(!this.active || i<0 || j<0 || i>=this.w-1 || j>=this.h-1){
      out.scale=1;out.fog=out.amount=0;return out;
    }
    const a=u-i,b=v-j,l=j*this.w+i,r=l+this.w+1,m=l+(a>b?1:this.w);
    const A=1-Math.max(a,b),B=Math.abs(a-b),C=Math.min(a,b);
    out.amount=A*this.strength[l]+B*this.strength[m]+C*this.strength[r];
    out.scale=1+.18*out.amount;
    out.fog=Math.round(A*this.haze[l]+B*this.haze[m]+C*this.haze[r]);
    return out;
  }

  attach(im:Image){
    const nodes=im.customRenderNodes as Record<string,unknown>;
    this.original.set(im,nodes.Submitter);
    nodes.Submitter=this;
  }

  scenery(im:Prop,fog:number,blur:number){
    // Leave combat flashes, special colours and effects intact.
    if(im.isTinted || !fog)return;
    im.setTint(grey[fog]).setTintMode(Phaser.TintModes.SCREEN);
    if(this.shader && blur>0){
      const source=im.frame.source, zoom=this.scene.cameras.main.zoom/OSTROSC;
      const u=encode(source.width*Math.abs(im.scaleX)*zoom);
      const v=encode(source.height*Math.abs(im.scaleY)*zoom);
      im.setTint2((u<<16)|(v<<8)|Math.round(blur));
    }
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
    const {x0,y0,w,h,uv,patch,tint,haze,strength}=this;
    const m=ctx.camera!.getViewMatrix(!ctx.useCanvas);
    const submit=(im.defaultRenderNodes as Record<string,unknown>).Submitter as {
      run(ctx:Context,im:Image,parent:null,element:number,texture:object,transform:object,tinter?:object):void;
    };
    const texture={frame:im.frame,uvSource:uv};
    const width=im.displayWidth,height=im.displayHeight;
    const {v0,v1,u0,u1}=im.frame;
    const view=ctx.camera!.worldView;
    const l=Math.max(0,(im.x-x0)/TILE,Math.floor((view.x-x0)/TILE));
    const r=Math.min(w-1,(im.x+width-x0)/TILE,Math.ceil((view.right-x0)/TILE));
    const t=Math.max(0,(im.y-y0)/TILE,Math.floor((view.y-y0)/TILE));
    const b=Math.min(h-1,(im.y+height-y0)/TILE,Math.ceil((view.bottom-y0)/TILE));
    const quad=patch.quad;
    const vertex=(x:number,y:number,o:number)=>{
      quad[o]=m.a*x+m.c*y+m.e;quad[o+1]=m.b*x+m.d*y+m.f;
    };
    const draw=(x:number,y:number,s:number)=>{
      uv.u0=u0+(u1-u0)*(x-im.x)/width;uv.u1=u0+(u1-u0)*(x+s-im.x)/width;
      uv.v0=v0+(v1-v0)*(y-im.y)/height;uv.v1=v0+(v1-v0)*(y+s-im.y)/height;
      vertex(x,y,0);vertex(x,y+s,2);vertex(x+s,y+s,4);vertex(x+s,y,6);
      submit.run(ctx,im,null,0,texture,patch,tint);
    };
    // Subdivide only near paths. Shared border vertices sample the same field.
    const {colors,effects}=this;
    let paths:(Int8Array|undefined)[]|undefined;
    for(let j=t;j<b;j++)for(let i=l;i<r;i++){
      const x=x0+i*TILE,y=y0+j*TILE,k=j*w+i;
      const localX=x-im.x,localY=y-im.y;
      if(!(haze[k]|haze[k+1]|haze[k+w]|haze[k+w+1])){
        tint.tintTopLeft=tint.tintTopRight=tint.tintBottomLeft=tint.tintBottomRight=0xff000000;
        tint.tint2TopLeft=tint.tint2TopRight=tint.tint2BottomLeft=tint.tint2BottomRight=0;
        draw(x,y,TILE);
        continue;
      }
      if(this.shader && !paths)paths=pathFields.get(im)?.();
      const offsets=paths?.[(localY/TILE)*(width/TILE)+localX/TILE];
      const step=offsets?FINE:TILE;
      for(let v=0;v<=TILE;v+=step)for(let u=0;u<=TILE;u+=step){
        const id=(v*N+u)/FINE;
        const A=1-Math.max(u,v)/TILE,B=Math.abs(u-v)/TILE,C=Math.min(u,v)/TILE;
        const p=k+(u>v?1:w),q=k+w+1;
        colors[id]=0xff000000|grey[Math.round(A*haze[k]+B*haze[p]+C*haze[q])];
        const f=A*strength[k]+B*strength[p]+C*strength[q];
        const edge=localX+u===0 || localY+v===0 || localX+u===width || localY+v===height;
        const shift=4*(1/(1+.135*f)-1);
        const dx=offsets?Math.round(offsets[2*id]*shift):0;
        const dy=offsets?Math.round(offsets[2*id+1]*shift):0;
        effects[id]=((128+dx)<<16)|((128+dy)<<8)|(128+(edge?0:Math.round(118*Math.abs(f))));
      }
      const d=step/FINE;
      for(let v=0;v<TILE;v+=step)for(let u=0;u<TILE;u+=step){
        const a=(v*N+u)/FINE,c=a+N*d;
        tint.tintTopLeft=colors[a];tint.tintTopRight=colors[a+d];
        tint.tintBottomLeft=colors[c];tint.tintBottomRight=colors[c+d];
        tint.tint2TopLeft=effects[a];tint.tint2TopRight=effects[a+d];
        tint.tint2BottomLeft=effects[c];tint.tint2BottomRight=effects[c+d];
        draw(x+u,y+v,step);
      }
    }
  }
}
