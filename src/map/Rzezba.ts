import Phaser from 'phaser';
import type { Terrain } from './terrain';
import { rotate } from './obrot';
import { efektGorWlaczony } from '../ustawieniaGracza';

const W=97,H=73, NAME='FilterRzezba';
const shader=`
#pragma phaserTemplate(shaderName)
precision highp float;
uniform sampler2D uMainSampler;
uniform sampler2D uLookup;
varying vec2 outTexCoord;
#pragma phaserTemplate(fragmentHeader)
const vec2 size=vec2(${W}.0,${H}.0);
vec3 readCell(vec2 i){
  vec2 t=(i+0.5)/size;
  return texture2D(uLookup,vec2(t.x,1.0-t.y)).rgb;
}
void main(){
  vec2 uv=outTexCoord;
  vec2 g=vec2(uv.x,1.0-uv.y)*(size-1.0);
  vec2 i=floor(g), f=fract(g);
  vec3 lut=mix(mix(readCell(i),readCell(i+vec2(1.,0.)),f.x),
               mix(readCell(i+vec2(0.,1.)),readCell(i+vec2(1.)),f.x),f.y);
  float y=dot(lut.rg,vec2(65280.0,255.0))/65535.0;
  vec4 c=texture2D(uMainSampler,vec2(uv.x,1.0-y));
  gl_FragColor=vec4(mix(c.rgb,vec3(.62,.75,.86)*c.a,lut.b),c.a);
}`;
const registered=new WeakSet<Phaser.Renderer.WebGL.WebGLRenderer>();
function register(renderer:Phaser.Renderer.WebGL.WebGLRenderer) {
  if(registered.has(renderer))return;
  // Same Phaser 4 external filter API as GoryFiltr.
  class Node extends (Phaser.Renderer.WebGL.RenderNodes as any).BaseFilterShader {
    constructor(manager:unknown){super(NAME,manager,null,shader);}
    setupTextures(c:any,t:unknown[]){t[1]=c.glTexture;}
    setupUniforms(){this.programManager.setUniform('uLookup',1);}
  }
  (renderer as any).renderNodes.addNodeConstructor(NAME,Node);
  registered.add(renderer);
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const smooth=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
let serial=0;

/** One monotone inverse projection per column. No hidden paths behind a ridge.
 * Same lookup for the GPU, taps and quest pointers. Never moves simulation objects. */
export class Rzezba {
  private tex:Phaser.Textures.CanvasTexture;
  private pixels:ImageData;
  private ctl:Phaser.Filters.Controller;
  private fx=new Float32Array(W*H);
  private column=new Float32Array(H);
  private heights=new Float32Array(H);
  private last='';
  private lastRevision=-1;
  private field=new Map<number,number>();

  constructor(private scene:Phaser.Scene,private t:Terrain){
    const cam=scene.cameras.main;
    register(scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer);
    this.tex=scene.textures.createCanvas('relief-'+(++serial),W,H)!;
    this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.pixels=this.tex.getContext().createImageData(W,H);
    this.ctl=new (Phaser.Filters.Controller as any)(cam,NAME);
    (this.ctl as any).glTexture=scene.textures.getFrame(this.tex.key).glTexture;
    this.ctl.active=false;
    cam.filters.external.add(this.ctl);
    scene.events.once('shutdown',()=>{
      cam.filters?.external.remove(this.ctl,true);
      if(scene.textures.exists(this.tex.key))scene.textures.remove(this.tex);
    });
  }

  get active(){return this.ctl.active;}
  withoutRelief(draw:()=>void){
    const active=this.ctl.active;
    this.ctl.active=false;
    try{draw();} finally{this.ctl.active=active;}
  }
  private at(i:number,j:number){
    const key=i*1e7+j;
    let h=this.field.get(key);
    if(h===undefined){
      h=this.t.heightAt(i*5,j*5);
      this.field.set(key,h);
    }
    return h;
  }
  private z(x:number,y:number){
    const i=Math.floor(x/5),j=Math.floor(y/5),a=x/5-i,b=y/5-j;
    return (this.at(i,j)*(1-a)+this.at(i+1,j)*a)*(1-b)+(this.at(i,j+1)*(1-a)+this.at(i+1,j+1)*a)*b;
  }
  update(q:number,hx:number,hy:number){
    const cam=this.scene.cameras.main;
    const cx=cam.worldView.centerX,cy=cam.worldView.centerY;
    const w=cam.width/cam.zoomX,h=cam.height/cam.zoomY;
    if(!w||!h||!efektGorWlaczony()){
      this.ctl.active=false;this.last='';return;
    }
    const key=[Math.round(cx*2),Math.round(cy*2),Math.round(hx),Math.round(hy),w,h,q,this.t.revision].join(',');
    if(key===this.last)return;
    this.last=key;
    if(this.lastRevision!==this.t.revision||this.field.size>50000){
      this.field.clear();this.lastRevision=this.t.revision;
    }
    const hp=this.z(hx,hy);
    if(!Number.isFinite(hp)){this.ctl.active=false;return;}
    const pos=rotate(hx-cx,hy-cy,q);
    const step=h/(H-1),max=Math.min(h*.21,80),gain=hp>1000?2.45:6.5;
    const d=this.pixels.data,col=this.column,z=this.heights;
    const ex=rotate(1,0,-q),ey=rotate(0,1,-q);
    let extent=0;
    for(let i=0;i<W;i++){
      const x=(i/(W-1)-.5)*w;
      for(let j=0;j<H;j++){
        const y=j*step-h*.5;
        const a=this.z(cx+ex.x*x+ey.x*y,cy+ex.y*x+ey.y*y);
        const dv=Number.isFinite(a)?a-hp:0;
        z[j]=dv;
        // Flat around the feet, never distort the player or health bar.
        const radius=Math.hypot(x-pos.x,y-pos.y);
        const near=smooth((radius-14)/27);
        const edge=smooth(Math.min(j,H-1-j)/15);
        const limit=Math.max(0,(radius-14)*.59);
        const lift=Math.max(-limit,Math.min(limit,max*Math.tanh(gain*dv/max)*edge*near));
        const dest=j-lift/step;
        // Pin both ends. Limit slope in both directions so the inverse is single-valued.
        col[j]=j===0?0:Math.min(col[j-1]+2.25,Math.max(col[j-1]+.45,dest));
      }
      col[H-1]=H-1;
      for(let j=H-2;j>=0;j--)col[j]=Math.min(col[j+1]-.45,Math.max(col[j+1]-2.25,col[j]));
      let k=1;
      for(let j=0;j<H;j++){
        while(k<H-1 && col[k]<j)k++;
        const a=clamp((j-col[k-1])/(col[k]-col[k-1]));
        const y=(k-1+a)/(H-1),o=j*W+i;
        this.fx[o]=y;
        const dh=-z[k-1]*(1-a)-z[k]*a;
        const mist=.13*smooth((dh-2)/18)+.58*smooth((dh-12)/88);
        extent=Math.max(extent,Math.abs(y*h-j*step),mist*20);
        const v=Math.round(y*65535);
        d[o*4]=v>>8;d[o*4+1]=v&255;d[o*4+2]=Math.round(255*mist);d[o*4+3]=255;
      }
    }
    this.ctl.active=extent>.55;
    if(this.ctl.active){
      this.tex.getContext().putImageData(this.pixels,0,0);
      this.tex.refresh();
    }
  }
  source(x:number,y:number) {
    if(!this.ctl.active||y<0||y>1)return y;
    const u=clamp(x)*(W-1),v=y*(H-1),i=Math.min(W-2,Math.floor(u)),j=Math.min(H-2,Math.floor(v));
    const a=u-i,b=v-j,o=j*W+i,f=this.fx;
    return (f[o]*(1-a)+f[o+1]*a)*(1-b)+(f[o+W]*(1-a)+f[o+W+1]*a)*b;
  }
  destination(x:number,y:number) {
    if(!this.ctl.active||y<0||y>1)return y;
    let lo=0,hi=1;
    for(let j=0;j<14;j++){
      const mid=(lo+hi)*.5;
      if(this.source(x,mid)<y)lo=mid;else hi=mid;
    }
    return (lo+hi)*.5;
  }
}
